export type ScriptDTO = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  version: string;
  githubRepo: string;
  githubBranch: string;
  githubPath: string;
  hasContent: boolean;
  rawSize: number;
  gzipSize: number;
  lastCommitSha: string | null;
  lastSyncedAt: string | null;
  requireKey: boolean;
  requireHwid: boolean;
  isActive: boolean;
  loadCount: number;
  createdAt: string;
  updatedAt: string;
};

export type ScriptDetailDTO = ScriptDTO & {
  content?: string | null;
};

export type ScriptPayload = {
  slug: string;
  name: string;
  description?: string | null;
  version?: string;
  githubRepo: string;
  githubBranch?: string;
  githubPath: string;
  requireKey?: boolean;
  requireHwid?: boolean;
  isActive?: boolean;
};

export type ScriptUpdatePayload = Partial<ScriptPayload>;

type ScriptRecord = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  version: string;
  githubRepo: string;
  githubBranch: string;
  githubPath: string;
  rawSize: number;
  gzipSize: number;
  lastCommitSha: string | null;
  lastSyncedAt: Date | null;
  requireKey: boolean;
  requireHwid: boolean;
  isActive: boolean;
  loadCount: number;
  createdAt: Date;
  updatedAt: Date;
};

type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export const MAX_SCRIPT_NAME_LENGTH = 100;
export const MAX_SCRIPT_SLUG_LENGTH = 64;
export const MAX_SCRIPT_DESC_LENGTH = 1000;
export const MAX_SCRIPT_VERSION_LENGTH = 32;
export const MAX_GITHUB_REPO_LENGTH = 140;
export const MAX_GITHUB_BRANCH_LENGTH = 100;
export const MAX_GITHUB_PATH_LENGTH = 400;

export function normalizeSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function cleanGitHubRepo(repo: string): string {
  return repo
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/^\/+|\/+$/g, "");
}

export function cleanGitHubPath(filePath: string): string {
  return filePath.trim().replace(/^\/+/, "");
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function serializeScript(row: ScriptRecord): ScriptDTO {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    version: row.version,
    githubRepo: row.githubRepo,
    githubBranch: row.githubBranch,
    githubPath: row.githubPath,
    hasContent: row.gzipSize > 0 || row.rawSize > 0,
    rawSize: row.rawSize,
    gzipSize: row.gzipSize,
    lastCommitSha: row.lastCommitSha,
    lastSyncedAt: row.lastSyncedAt ? row.lastSyncedAt.toISOString() : null,
    requireKey: row.requireKey,
    requireHwid: row.requireHwid,
    isActive: row.isActive,
    loadCount: row.loadCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

type ValidatedScriptCreate = {
  slug: string;
  name: string;
  description: string | null;
  version: string;
  githubRepo: string;
  githubBranch: string;
  githubPath: string;
  requireKey: boolean;
  requireHwid: boolean;
  isActive: boolean;
};

type ValidatedScriptUpdate = Partial<ValidatedScriptCreate>;

export function validateScriptInput(
  body: unknown,
  mode: "create"
): ValidationResult<ValidatedScriptCreate>;
export function validateScriptInput(
  body: unknown,
  mode: "update"
): ValidationResult<ValidatedScriptUpdate>;
export function validateScriptInput(
  body: unknown,
  mode: "create" | "update"
): ValidationResult<ValidatedScriptUpdate> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "ข้อมูลคำขอไม่ถูกต้อง" };
  }

  const record = body as Record<string, unknown>;
  const data: ValidatedScriptUpdate = {};

  if (mode === "create" || Object.prototype.hasOwnProperty.call(record, "name")) {
    if (typeof record.name !== "string") {
      return { ok: false, error: "กรุณาระบุชื่อสคริปต์" };
    }
    const name = record.name.trim();
    if (!name) return { ok: false, error: "ชื่อสคริปต์ต้องไม่ว่าง" };
    if (name.length > MAX_SCRIPT_NAME_LENGTH) {
      return {
        ok: false,
        error: `ชื่อสคริปต์ต้องไม่เกิน ${MAX_SCRIPT_NAME_LENGTH} ตัวอักษร`,
      };
    }
    data.name = name;
  }

  if (mode === "create" || Object.prototype.hasOwnProperty.call(record, "slug")) {
    if (typeof record.slug !== "string") {
      return { ok: false, error: "กรุณาระบุ slug" };
    }
    const slug = normalizeSlug(record.slug);
    if (!slug) {
      return {
        ok: false,
        error: "slug ต้องเป็นตัวอักษรภาษาอังกฤษ ตัวเลข หรือขีด (-) เท่านั้น",
      };
    }
    if (slug.length > MAX_SCRIPT_SLUG_LENGTH) {
      return {
        ok: false,
        error: `slug ต้องไม่เกิน ${MAX_SCRIPT_SLUG_LENGTH} ตัวอักษร`,
      };
    }
    data.slug = slug;
  }

  if (Object.prototype.hasOwnProperty.call(record, "description")) {
    if (record.description === null) {
      data.description = null;
    } else if (typeof record.description !== "string") {
      return { ok: false, error: "รายละเอียดต้องเป็นข้อความ" };
    } else {
      const desc = record.description.trim();
      if (desc.length > MAX_SCRIPT_DESC_LENGTH) {
        return {
          ok: false,
          error: `รายละเอียดต้องไม่เกิน ${MAX_SCRIPT_DESC_LENGTH} ตัวอักษร`,
        };
      }
      data.description = desc || null;
    }
  } else if (mode === "create") {
    data.description = null;
  }

  if (Object.prototype.hasOwnProperty.call(record, "version")) {
    if (typeof record.version !== "string") {
      return { ok: false, error: "เวอร์ชันต้องเป็นข้อความ" };
    }
    const version = record.version.trim() || "1.0.0";
    if (version.length > MAX_SCRIPT_VERSION_LENGTH) {
      return {
        ok: false,
        error: `เวอร์ชันต้องไม่เกิน ${MAX_SCRIPT_VERSION_LENGTH} ตัวอักษร`,
      };
    }
    data.version = version;
  } else if (mode === "create") {
    data.version = "1.0.0";
  }

  if (
    mode === "create" ||
    Object.prototype.hasOwnProperty.call(record, "githubRepo")
  ) {
    if (typeof record.githubRepo !== "string") {
      return { ok: false, error: "กรุณาระบุ GitHub Repo" };
    }
    const repo = cleanGitHubRepo(record.githubRepo);
    if (!repo || !/^[^/\s]+\/[^/\s]+$/.test(repo)) {
      return {
        ok: false,
        error: "รูปแบบ GitHub Repo ไม่ถูกต้อง (เช่น owner/repo)",
      };
    }
    if (repo.length > MAX_GITHUB_REPO_LENGTH) {
      return {
        ok: false,
        error: `GitHub Repo ต้องไม่เกิน ${MAX_GITHUB_REPO_LENGTH} ตัวอักษร`,
      };
    }
    data.githubRepo = repo;
  }

  if (Object.prototype.hasOwnProperty.call(record, "githubBranch")) {
    if (typeof record.githubBranch !== "string") {
      return { ok: false, error: "Branch ต้องเป็นข้อความ" };
    }
    const branch = record.githubBranch.trim() || "main";
    if (branch.length > MAX_GITHUB_BRANCH_LENGTH) {
      return {
        ok: false,
        error: `Branch ต้องไม่เกิน ${MAX_GITHUB_BRANCH_LENGTH} ตัวอักษร`,
      };
    }
    data.githubBranch = branch;
  } else if (mode === "create") {
    data.githubBranch = "main";
  }

  if (
    mode === "create" ||
    Object.prototype.hasOwnProperty.call(record, "githubPath")
  ) {
    if (typeof record.githubPath !== "string") {
      return { ok: false, error: "กรุณาระบุ Path ของไฟล์บน GitHub" };
    }
    const path = cleanGitHubPath(record.githubPath);
    if (!path) {
      return { ok: false, error: "Path ไฟล์ต้องไม่ว่าง" };
    }
    if (path.length > MAX_GITHUB_PATH_LENGTH) {
      return {
        ok: false,
        error: `Path ต้องไม่เกิน ${MAX_GITHUB_PATH_LENGTH} ตัวอักษร`,
      };
    }
    data.githubPath = path;
  }

  for (const flag of ["requireKey", "requireHwid", "isActive"] as const) {
    if (Object.prototype.hasOwnProperty.call(record, flag)) {
      if (typeof record[flag] !== "boolean") {
        return { ok: false, error: `${flag} ต้องเป็น boolean` };
      }
      data[flag] = record[flag];
    } else if (mode === "create") {
      data[flag] = true;
    }
  }

  if (mode === "update" && Object.keys(data).length === 0) {
    return { ok: false, error: "ต้องระบุข้อมูลอย่างน้อย 1 ฟิลด์เพื่อแก้ไข" };
  }

  return { ok: true, data };
}
