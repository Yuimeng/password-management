# AGENTS.md

## Project Overview

Electron + React password manager. Stores encrypted credentials in SQLite, syncs via WebDAV, provides a quick-panel for auto-fill (Ctrl+Shift+Space).

## Commands

```bash
pnpm dev              # Start dev server (electron-vite)
pnpm build            # Build for current platform
pnpm test             # Run all tests (vitest)
pnpm test -- --watch  # Watch mode
pnpm rebuild:electron # Rebuild native deps (better-sqlite3, argon2)
pnpm rebuild:node     # Manual node-gyp rebuild if electron-rebuild fails
```

Build for specific platform: `pnpm build:win`, `pnpm build:mac`, `pnpm build:linux`

## Architecture

```
src/
├── main/              # Electron main process
│   ├── index.ts       # Rollup entry #1: app, window/tray, API server on :18945
│   ├── native-host.ts # Rollup entry #2: stdin/stdout native messaging host
│   ├── database.ts    # better-sqlite3 wrapper (WAL mode)
│   ├── vault.ts       # VaultManager: encrypt/decrypt entries, lock/unlock lifecycle
│   ├── crypto.ts      # Argon2id KDF + AES-256-GCM encryption
│   ├── ipc.ts         # IPC handlers for vault & entry CRUD
│   ├── sync.ts        # WebDAV sync (upload/download DB file)
│   ├── sync-ipc.ts    # IPC handlers for sync operations
│   ├── fill.ts        # Clipboard + SendKeys auto-fill (Win/Mac)
│   ├── quick-panel.ts # Frameless popup window for quick access
│   └── native-host.py # Extra resource bundled into build (not compiled)
├── preload/           # contextBridge → exposes window.api (auto entry)
├── renderer/          # React SPA (HashRouter)
│   ├── App.tsx        # Root: status check → Unlock or routes
│   ├── pages/         # Unlock, VaultList, EntryDetail, Settings, QuickPanel
│   ├── lib/api.ts     # Typed wrapper around window.api
│   └── env.d.ts       # Window type augmentation
└── shared/            # Types & IPC channel constants (importable everywhere)
```

## Key Patterns

- **IPC contract**: All channel names and API types defined in `src/shared/types.ts` (`IPC` const + `PasswordManagerAPI` interface). Preload duplicates the `IPC` const—keep in sync.
- **Encryption**: Each entry encrypted with unique nonce. Vault locked = `derivedKey` is null. All entry operations call `assertUnlocked()`.
- **Path aliases**: `@shared` → `src/shared`, `@renderer` → `src/renderer/src` (configured in `electron.vite.config.ts` and `tsconfig.json`). Renderer currently uses relative paths; `@shared` is used in main process imports.
- **Native deps**: `better-sqlite3` and `argon2` are externalized in Vite config and require `electron-rebuild` after install.
- **Tests**: Unit tests in `tests/` use `:memory:` SQLite. WebDAV sync tests require `JIANGUO_USERNAME` and `JIANGUO_APP_PASSWORD` env vars (skip in CI).
- **Renderer type safety**: `window.api` typed via `env.d.ts` augmentation; renderer imports from `./lib/api` (relative, not alias).
- **UI**: Tailwind CSS v4 via Vite plugin. Dark theme (gray-900 background).
- **Locale**: UI strings are in Chinese (e.g., tray menu labels).

## Build & Packaging

- Output: `out/` (Vite build), `release/` (electron-builder packages)
- Main process has two rollup entry points: `index.ts` (app) and `native-host.ts` (messaging host); both output as CJS to `out/main/`
- `postinstall` runs `electron-builder install-app-deps`
- `.npmrc`: `shamefully-hoist=true`, Electron mirror set to npmmirror.com
- `pnpm-workspace.yaml`: explicit `onlyBuiltDependencies` for native modules
