# AGENTS.md

## Cursor Cloud specific instructions

**Solo Tiger** is a client-side-only Phaser 3 roguelike browser game (TypeScript + Vite). There is no backend, database, or API server.

### Dev commands

| Task | Command |
|------|---------|
| Dev server | `npm run dev` (port 8080, serves at `/solo-tiger/`) |
| Build | `npm run build` |
| Type check | `npx tsc --noEmit` |
| Preview prod build | `npm run preview` |

### Notes

- The `canvas` npm devDependency requires native C libraries (`libcairo2-dev`, `libpango1.0-dev`, `libpixman-1-dev`, `python3`, `make`, `g++`). These are pre-installed in the VM snapshot. If `npm ci` fails on `canvas`, install them with `sudo apt-get install -y python3 make g++ pkg-config libpixman-1-dev libcairo2-dev libpango1.0-dev`.
- No ESLint config exists in the repo; `npx tsc --noEmit` is the primary lint/check command.
- Vite's `base` is set to `/solo-tiger/` in `vite.config.ts`, so the dev server URL is `http://localhost:8080/solo-tiger/`.
- No automated test framework is configured in the project.
