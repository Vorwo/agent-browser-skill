## Why

The `agent-browser` skill is fully implemented and tested but has no distribution story — there is no license, no README, no git history, and no documented path for other developers to install it into their Claude projects. This blocks sharing and adoption.

## What Changes

- Add `LICENSE` (MIT) to establish open-source terms
- Initialize a git repository with an initial commit covering all project files
- Add `README.md` documenting what the skill does, how to install it, and how to use `browser_session`
- Document the canonical distribution method: installing the skill into another person's Claude Code project via `skill.md`

## Capabilities

### New Capabilities
- `distribution`: Project packaging — LICENSE file, README, .gitignore, git initialization, and documented skill installation instructions for end users

### Modified Capabilities
<!-- None — no existing spec requirements are changing -->

## Impact

- **New files**: `LICENSE`, `README.md`, `.gitignore`
- **New**: git repository initialized at project root with initial commit
- **No code changes** — documentation and packaging only
- **Skill file**: `skill.md` already exists; README will reference it as the distribution artifact
