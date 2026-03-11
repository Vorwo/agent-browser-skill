## ADDED Requirements

### Requirement: Project has an MIT License
The repository SHALL include a `LICENSE` file at the project root containing the standard MIT License text with the copyright holder set to the project author and the current year.

#### Scenario: LICENSE file exists at root
- **WHEN** a user clones or downloads the project
- **THEN** a `LICENSE` file SHALL be present at the repository root with MIT License text

#### Scenario: Copyright year and holder are set
- **WHEN** the LICENSE file is read
- **THEN** it SHALL contain a copyright line with the current year and author name

---

### Requirement: Project has a .gitignore
The repository SHALL include a `.gitignore` file that prevents committing `node_modules/`, OS metadata files, and editor artifacts.

#### Scenario: node_modules is ignored
- **WHEN** a developer runs `npm install`
- **THEN** `node_modules/` SHALL NOT appear as an untracked file in `git status`

#### Scenario: Common OS and editor files are ignored
- **WHEN** macOS or common editors create metadata files (e.g., `.DS_Store`, `.env`)
- **THEN** those files SHALL NOT appear as untracked in `git status`

---

### Requirement: Project is a git repository with an initial commit
The project directory SHALL be initialized as a git repository. All project files (excluding gitignored paths) SHALL be captured in an initial commit.

#### Scenario: Git repository is initialized
- **WHEN** a user runs `git status` in the project directory
- **THEN** the command SHALL succeed and report a valid git repository

#### Scenario: Initial commit includes all relevant files
- **WHEN** a user runs `git log --oneline`
- **THEN** at least one commit SHALL exist containing `package.json`, `src/`, `skill.md`, `LICENSE`, and `README.md`

---

### Requirement: Project has a README documenting the skill
The repository SHALL include a `README.md` at the project root that explains what `agent-browser` does, how to install it into a Claude project, and how to invoke the `browser_session` tool.

#### Scenario: README explains the purpose
- **WHEN** a user reads the README
- **THEN** it SHALL describe that `agent-browser` is a Claude Code skill providing a headless browser via MCP

#### Scenario: README includes installation instructions
- **WHEN** a user wants to add the skill to their Claude project
- **THEN** the README SHALL provide clear step-by-step instructions for doing so

#### Scenario: README documents the browser_session tool
- **WHEN** a user reads the README
- **THEN** it SHALL document the `browser_session` tool's input parameters (`url`, `steps`, `captureResponseBodies`) and available step types

#### Scenario: README includes a usage example
- **WHEN** a user reads the README
- **THEN** it SHALL include at least one concrete JSON example of a `browser_session` call

---

### Requirement: README documents the canonical distribution method
The README SHALL document how to distribute the skill to other Claude Code users, covering both the manual copy approach and any streamlined installation path.

#### Scenario: Manual installation path is documented
- **WHEN** a user wants to install the skill manually
- **THEN** the README SHALL explain that they must copy `skill.md` and `src/` into their Claude project and configure the MCP server

#### Scenario: Prerequisites are documented
- **WHEN** a user reads the installation section
- **THEN** the README SHALL list required prerequisites: Node.js version, and running `npm install` + `npx playwright install chromium`
