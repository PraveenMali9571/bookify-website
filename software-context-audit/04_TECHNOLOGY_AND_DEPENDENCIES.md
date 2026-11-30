# 04 — Technology & Dependencies

## 1. Runtime & Tooling (`VERIFIED_SOURCE`)
- **Node.js:** v22 (`node:22-alpine` in Dockerfiles; `v22.22.0` observed locally)
- **Package Manager:** `pnpm` (`pnpm-lock.yaml`, `pnpm-workspace.yaml`) / `npm` scripts
- **Language:** TypeScript `^5.7.0` (strict mode enabled across all `tsconfig.json` files)

## 2. Backend Dependencies (`apps/api/package.json`)
| Package | Declared Version | Purpose | Verified Import |
| :--- | :--- | :--- | :--- |
| `express` | `^4.21.1` | REST HTTP server & routing | `app.ts`, all `*.routes.ts` |
| `mongoose` | `^8.8.2` | MongoDB ODM | `database.ts`, all `*.model.ts` |
| `socket.io` | `^4.8.4` | Real-time admin WebSocket server | `socket.server.ts` |
| `googleapis` | `^144.0.0` | Google Sheets v4 API client | `sheets.service.ts` |
| `jsonwebtoken` | `^9.0.2` | Admin & Customer JWT sign/verify | `auth.service.ts`, `customer.service.ts`, middlewares |
| `bcryptjs` | `^2.4.3` | Password hashing & comparison | `user.model.ts`, `customer.model.ts`, services |
| `zod` | `^3.23.8` | Schema validation | `validate.middleware.ts`, `@bookify/validation` |
| `helmet` | `^8.0.0` | Security headers | `app.ts` |
| `cors` | `^2.8.5` | Cross-origin resource sharing | `app.ts` |
| `morgan` | `^1.10.0` | HTTP request logging (non-test) | `app.ts` |
| `dotenv` | `^16.4.5` | `.env` loader | `config/env.ts` |

## 3. Frontend Dependencies (`apps/web/package.json`)
| Package | Declared Version | Purpose | Verified Import |
| :--- | :--- | :--- | :--- |
| `next` | `^15.0.3` | React SSR/App Router framework | `apps/web/app/*` |
| `react` / `react-dom` | `^19.0.0` | UI runtime | All `.tsx` files |
| `embla-carousel` / `embla-carousel-react` | `8.6.0` | Responsive scale carousel | `ScaleCarousel.tsx` |
| `motion` | `^14.14.0` | Spring physics card stack | `Stack.tsx` |
| `lucide-react` | `^0.460.0` | SVG icons | Site & UI components |
| `socket.io-client` | `^4.8.4` | Admin real-time notification client | `AdminNotificationCenter.tsx` |
| `tailwindcss` | `^3.4.15` | Utility CSS framework | `globals.css`, `tailwind.config.ts` |

## 4. Shared Workspace Packages
- `@bookify/shared-types`: Zero external runtime deps.
- `@bookify/translations`: Zero external runtime deps.
- `@bookify/validation`: Depends on `zod ^3.23.8` and `@bookify/shared-types`.
