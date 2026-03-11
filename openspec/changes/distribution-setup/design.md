## Context

The `agent-browser` skill is fully implemented (`src/`, `skill.md`, `package.json`) and tested, but the project has no git history, no license, and no documentation aimed at external users. There is currently no established path for someone to take this code and install the skill into their own Claude Code project.

Claude Code skills are distributed as directories containing a `skill.md` file (with YAML frontmatter declaring the MCP server) plus the supporting code the MCP server runs. There is no centralized skill registry — distribution is currently file-based (copy or clone).

## Goals / Non-Goals

**Goals:**
- Establish legal open-source terms (MIT License)
- Create a git repository with a clean initial commit
- Write a README that serves two audiences: users who want to use the skill, and developers who want to contribute or fork it
- Document the currently-supported distribution method clearly and honestly

**Non-Goals:**
- Publishing to npm or any package registry (no npm publish workflow in this change)
- Creating a one-command installer script
- Setting up CI/CD or automated releases
- Supporting other installation methods beyond the manual copy approach

## Decisions

### 1. License: MIT

**Decision:** Use the MIT License.

**Rationale:** MIT is the most permissive and widely recognized open-source license — it allows anyone to use, copy, modify, and distribute the code with minimal friction. No copyleft concerns for downstream users embedding the skill in their Claude projects. Playwright (the core dependency) is also MIT-licensed, keeping the license stack consistent.

**Alternative considered:** Apache 2.0 — adds patent grant language, but the added complexity isn't warranted for a tool this small.

---

### 2. Distribution Method: Manual copy of `skill.md` + `src/` + `package.json`

**Decision:** Document manual file copying as the primary distribution method, with `git clone` as the recommended developer path.

**Rationale:** Claude Code has no centralized skill registry today. The `skill.md` frontmatter declares the MCP server entrypoint (`node src/index.js`) using a relative path — which means the skill directory must live somewhere the user's Claude Code can resolve it. The simplest, most reliable approach is to clone or copy the project into a local directory and point Claude Code's skill config at it.

Two documented paths:
1. **Clone into `~/.claude/skills/agent-browser/`** — Claude Code can auto-discover skills placed in `~/.claude/skills/`. This is the recommended approach.
2. **Manual reference** — Copy the project anywhere and add it to Claude Code settings as a skill path.

**Alternative considered:** npm package with a `postinstall` script that registers the skill — rejected because it adds npm publish overhead and the skill path registration still requires manual steps.

---

### 3. README structure: Quick Start first, then reference

**Decision:** Lead the README with a Quick Start section (prerequisites + 3-step install), followed by a full reference section covering the tool API.

**Rationale:** The primary reader is someone who found this project and wants to get it working. They should be able to read the first screen and have a working skill. The tool reference (step types, output schema) belongs below the fold.

---

### 4. .gitignore: node_modules + OS/editor artifacts

**Decision:** Ignore `node_modules/`, `.DS_Store`, `.env`, and common editor directories (`/.idea`, `/.vscode`).

**Rationale:** `node_modules/` should never be committed — users run `npm install` themselves. OS and editor files are machine-specific and irrelevant to the project.

**Note:** The Playwright browser binary (`~/.cache/ms-playwright/`) is installed globally by Playwright, not in the project directory, so it does not need to be gitignored here.

## Risks / Trade-offs

- **Relative paths in `skill.md`** → The MCP server is launched with `node src/index.js`. This means the skill must be invoked from the project root, or Claude Code must set the working directory correctly. Mitigation: document this clearly in the README and recommend the `~/.claude/skills/` install path where Claude Code handles CWD.

- **No auto-update mechanism** → Users who clone the repo get a point-in-time snapshot. Future updates require a `git pull`. Mitigation: mention this in the README; acceptable for v1.

- **Chromium binary not included in git** → Users must run `npx playwright install chromium` after cloning. Mitigation: make this a clearly numbered prerequisite step in the README Quick Start.

## Open Questions

- Should the README mention a recommended location for the skill directory (e.g., `~/.claude/skills/agent-browser/`), or leave the install location up to the user?
  - **Current decision:** Recommend `~/.claude/skills/agent-browser/` as the default.
