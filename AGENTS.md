<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## Required Skills (Always Active)

On every conversation and every user request in this workspace, you MUST enforce and apply the following skills without skipping:

1. **Caveman (`caveman`)**:
   - Always read and follow `C:\Users\pepot\.agents\skills\caveman\SKILL.md` for every response (default level: `full` — terse, zero fluff, keep technical accuracy and match the user's language).
   - Stay in caveman mode for the entire session unless the user explicitly says `stop caveman` or `normal mode` (or when Auto-Clarity applies for security warnings, destructive confirmations, or ambiguity).

2. **Superpowers (`using-superpowers`)**:
   - Always read and follow `C:\Users\pepot\.gemini\config\plugins\superpowers\skills\using-superpowers\SKILL.md` BEFORE taking action or responding.
   - Whenever a Superpowers skill has even a 1% chance of applying, you MUST read and follow it:
     - Creative work, new features, UI/behavior changes: `brainstorming` first
     - Multi-step implementation: `writing-plans` / `executing-plans`
     - Bugs, test failures, unexpected behavior: `systematic-debugging` first
     - Feature/bugfix implementation: `test-driven-development`
     - Before claiming work is done, fixed, or passing: `verification-before-completion`

3. **Frontend Design (`frontend-design`)**:
   - Whenever building new UI, pages, or components, ALWAYS read and follow `C:\Users\pepot\.agents\skills\frontend-design\SKILL.md` to ensure distinctive, intentional visual design with zero generic AI slop.

4. **Redesign Existing Projects (`redesign-existing-projects`)**:
   - Whenever improving, auditing, or restyling existing pages or UI, ALWAYS read and follow `C:\Users\pepot\.agents\skills\redesign-existing-projects\SKILL.md` to remove generic AI patterns without breaking functionality.

5. **Modern Web Guidance (`modern-web-guidance`)**:
   - Whenever writing HTML, CSS, or client-side DOM/JS code, ALWAYS read and follow `C:\Users\pepot\.gemini\config\plugins\modern-web-guidance-plugin\skills\modern-web-guidance\SKILL.md` first.
