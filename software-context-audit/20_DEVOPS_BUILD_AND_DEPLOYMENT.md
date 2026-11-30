# 20 — DevOps, Build & Deployment

## 1. Local Development Scripts (`VERIFIED_SOURCE`)
- `npm run dev` / `npm run dev:all` -> `node scripts/dev.mjs` (spawns `apps/api` `tsx watch src/server.ts` + `apps/web` `next dev`).
- `./scripts/dev-polling.sh` -> Opt-in `WATCHPACK_POLLING=true` / `CHOKIDAR_USEPOLLING=true` for Docker/WSL2.
- `npm run build` -> `npm run build --workspaces` (`tsc -b` for packages, `tsc` for API, `next build` for Web).

## 2. Docker Configuration (`infrastructure/docker/`)
- `Dockerfile.api`: `node:22-alpine`, builds workspaces, exposes `5000`, runs `npm run --prefix apps/api start`.
- `Dockerfile.web`: `node:22-alpine`, runs `next build`, exposes `3000`, runs `npm run --prefix apps/web start`.
- `docker-compose.yml`: Defines `mongodb` (`mongo:7.0`, port `27017`, `mongo_data` volume), `api` (`5000`), `web` (`3000`).
- **Configured vs. Verified:** Dockerfiles and compose are `CONFIGURED` (not executed in this audit). Note that `Dockerfile.api` and `Dockerfile.web` use `npm install` rather than `pnpm` despite `pnpm-lock.yaml` being the root lockfile.
