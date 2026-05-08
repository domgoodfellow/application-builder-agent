# Changelog

All notable changes to the AI App Builder project are documented here.

## Format

This changelog follows [Keep a Changelog](https://keepachangelog.com/) conventions with semantic versioning.

### Structure

```markdown
## [X.Y.Z] - YYYY-MM-DD

### Added
- New features

### Changed
- Changes in existing functionality

### Fixed
- Bug fixes

### Deprecated
- Features marked for removal

### Removed
- Removed features

### Security
- Security patches
```

### Conventions

**Section order**: Always use sections in this order: Added, Changed, Fixed, Deprecated, Removed, Security

**Per-line format**: 
- Start with verb in past tense (added, fixed, changed, removed, deprecated)
- Include the component or layer affected in parentheses
- Be concise but specific
- Link to related files or issues when relevant

**Examples**:
```markdown
### Added
- Added streaming response support in ChatPanel (Frontend)
- Added `use()` hook pattern for async component params ([src/app/builder/[id]/page.tsx](src/app/builder/[id]/page.tsx))

### Changed
- Changed file size limit from 2MB to 1MB ([backend/file_tools.py](backend/file_tools.py))
- Updated React to 19.2.4, Next.js to 16.2.5

### Fixed
- Fixed memory leak in FileTree component (missing cleanup in useEffect)
- Fixed tool call parsing when response contains newlines (increased STREAM_TAIL_GUARD to 240 chars)

### Deprecated
- Deprecated `useCallback()` in new code (React 19 compiler auto-memoizes)

### Removed
- Removed Redux integration (simplified to local state)
- Removed authentication checks (local development only)

### Security
- Updated dependencies to patch XSS vulnerability in postinstall scripts
```

### When to Update

Update the changelog when:
- ✅ Adding a new feature or endpoint
- ✅ Fixing a bug (especially if reproducible)
- ✅ Changing existing behavior or default config
- ✅ Deprecating an API or pattern
- ✅ Removing code or features
- ✅ Updating dependencies with breaking changes

Skip the changelog for:
- ❌ Typo fixes in comments or docstrings
- ❌ Internal refactoring with no user impact
- ❌ Documentation improvements (unless they explain breaking changes)
- ❌ Adding unit tests or test coverage

### Version Scheme

Use [Semantic Versioning](https://semver.org/):
- **MAJOR.MINOR.PATCH** (e.g., `1.2.3`)
- **MAJOR**: Breaking changes to APIs, project structure, or dependencies
- **MINOR**: New features, non-breaking changes
- **PATCH**: Bug fixes, documentation updates

Example progression:
```
0.1.0  → Initial release
0.2.0  → Added streaming responses (minor feature)
0.2.1  → Fixed memory leak (patch)
1.0.0  → First stable release
1.1.0  → Added file export (new feature)
2.0.0  → Rewrote to use new architecture (breaking)
```

### Release Process (When Ready)

1. **Update changelog** with all changes since last version
2. **Set version** in [package.json](package.json) and [backend/main.py](backend/main.py)
3. **Commit** with message `chore: release v1.2.3`
4. **Tag** with `v1.2.3`

---

## Unreleased

Work in progress, not yet released.

### Added
- Created FRONTEND_SKILL.md with React 19, Next.js 16, streaming patterns guidance
- Added comprehensive AGENTS.md for full-stack developer guidance
- Created CHANGELOG.md with versioning and documentation conventions

### Changed
- Expanded documentation references in AGENTS.md to include skills and changelog

---

## [0.1.0] - 2026-05-07

### Added
- Initial release: Full-stack AI app builder
- Next.js frontend with React 19 components (ChatPanel, FileTree, PreviewPanel)
- FastAPI backend with agent system and file tools
- Ollama integration (local and cloud providers)
- Project management (create, list, export as ZIP)
- Streaming chat responses with tool calling
- File operations (list, read, write, patch) with project isolation
- Tailwind CSS styling with responsive layout
- TypeScript strict mode throughout
