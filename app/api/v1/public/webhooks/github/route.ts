import { NextRequest, NextResponse } from "next/server";
import {
  fetchAndCompressScriptFromGitHub,
  verifyGitHubWebhookSignature,
} from "@/lib/githubScript";
import { prisma } from "@/lib/prisma";
import { cleanGitHubPath, cleanGitHubRepo } from "@/lib/script";

type GitHubPushPayload = {
  ref?: string;
  repository?: {
    full_name?: string;
  };
  commits?: Array<{
    added?: string[];
    modified?: string[];
  }>;
};

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyGitHubWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 401 }
    );
  }

  const event = request.headers.get("x-github-event");
  if (event === "ping") {
    return NextResponse.json({ ok: true, event: "ping" });
  }
  if (event !== "push") {
    return NextResponse.json({ ok: true, ignored: true, event });
  }

  let payload: GitHubPushPayload;
  try {
    payload = JSON.parse(rawBody) as GitHubPushPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const fullName = payload.repository?.full_name;
  const ref = payload.ref;
  if (!fullName || !ref || !ref.startsWith("refs/heads/")) {
    return NextResponse.json({ ok: true, synced: 0 });
  }

  const repo = cleanGitHubRepo(fullName);
  const branch = ref.replace(/^refs\/heads\//, "");

  const changedPaths = new Set<string>();
  for (const commit of payload.commits ?? []) {
    for (const p of commit.added ?? []) changedPaths.add(cleanGitHubPath(p));
    for (const p of commit.modified ?? []) changedPaths.add(cleanGitHubPath(p));
  }

  if (changedPaths.size === 0) {
    return NextResponse.json({ ok: true, synced: 0 });
  }

  try {
    const candidates = await prisma.script.findMany({
      where: {
        githubRepo: { equals: repo, mode: "insensitive" },
        githubBranch: branch,
      },
      select: {
        id: true,
        slug: true,
        githubRepo: true,
        githubBranch: true,
        githubPath: true,
      },
    });

    const targets = candidates.filter((s) =>
      changedPaths.has(cleanGitHubPath(s.githubPath))
    );

    const results: Array<{ slug: string; ok: boolean; error?: string }> = [];

    for (const target of targets) {
      try {
        const synced = await fetchAndCompressScriptFromGitHub({
          repo: target.githubRepo,
          branch: target.githubBranch,
          path: target.githubPath,
        });

        await prisma.script.update({
          where: { id: target.id },
          data: {
            contentGzip: synced.contentGzip,
            rawSize: synced.rawSize,
            gzipSize: synced.gzipSize,
            lastCommitSha: synced.sha || null,
            lastSyncedAt: new Date(),
          },
        });
        results.push({ slug: target.slug, ok: true });
      } catch (err) {
        results.push({
          slug: target.slug,
          ok: false,
          error: err instanceof Error ? err.message : "Sync failed",
        });
      }
    }

    return NextResponse.json({
      ok: true,
      synced: results.filter((r) => r.ok).length,
      results,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process GitHub webhook." },
      { status: 500 }
    );
  }
}
