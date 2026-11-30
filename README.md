# BOOKIFY — Parcel | Courier | Logistics
### Modular Monorepo Architecture & End-to-End Implementation

**Business:** Bookify — Parcel | Courier | Logistics  
**Location:** Udaipur, Rajasthan, India  
**Architecture:** Modular Monorepo, Modular Monolith, Microservice-ready  
**Frontend:** React 19 + Next.js (SSR / SEO) + TypeScript + Tailwind CSS  
**Backend:** Node.js + Express.js + TypeScript  
**Database:** MongoDB Atlas + Mongoose  
**Integrations:** Google Sheets API, WhatsApp Click-to-Chat (`9571612594`, `9166882968`), Approved Courier Adapters  
**Languages:** English + हिन्दी  
**Design:** Bookify Maroon–Beige–Gold Theme + Claymorphism  

---

## 1. Directory Structure

```text
Bookify-website/
├── apps/
│   ├── api/                    # Express.js REST API & Modular Monolith
│   │   ├── src/
│   │   │   ├── config/         # Environment, Database, Logger
│   │   │   ├── middleware/     # Auth (JWT), RBAC, Validation, Error Handling, Rate Limiter
│   │   │   ├── modules/
│   │   │   │   ├── auth/       # Admin & staff login, session tokens
│   │   │   │   ├── users/      # RBAC user models and roles
│   │   │   │   ├── bookings/   # Public booking submit, status workflow, ID generation
│   │   │   │   ├── pricing/    # [ADMIN ONLY] Retail Rate Chart & Volumetric Calculator
│   │   │   │   ├── leads/      # Connect With Us enquiries, visitor popup leads
│   │   │   │   ├── documents/  # Business credentials (GST, Udyam, Licenses)
│   │   │   │   ├── blogs/      # Bilingual SEO articles CMS
│   │   │   │   ├── carriers/   # Carrier adapters (India Post, Railway, Private Courier)
│   │   │   │   ├── sheets/     # Google Sheets asynchronous sync & job queue
│   │   │   │   └── audit/      # System audit trail logs
│   │   │   ├── app.ts          # Express setup with Helmet, CORS, Morgan
│   │   │   └── server.ts       # Server bootstrap & graceful shutdown
│   │   ├── .env.example
│   │   └── .env
│   │
│   └── web/                    # Next.js App Router (Public & Admin UI)
│       ├── app/
│       │   ├── (public)/       # SSR public pages (Home, About, Services, Booking, Contact, etc.)
│       │   ├── admin/          # Protected Admin Console (Dashboard, Bookings, Pricing, Leads)
│       │   ├── sitemap.ts      # Automated XML Sitemap for SEO
│       │   └── robots.ts       # Robots indexing directives
│       ├── components/
│       │   ├── ui/             # Claymorphism design system (ClayCard, ClayButton, ClayModal, etc.)
│       │   ├── common/         # Navbar, Footer, WhatsAppModal, LanguageSwitcher, VisitorLeadPopup
│       │   └── forms/          # BookingForm, ConnectForm
│       ├── i18n/               # Language Context & bilingual dictionaries
│       ├── lib/                # API client
│       ├── .env.example
│       └── .env.local
│
├── packages/
│   ├── shared-types/           # Common TypeScript domain types and interfaces
│   ├── validation/             # Zod validation schemas
│   └── translations/           # English and Hindi dictionary content
│
├── infrastructure/
│   └── docker/                 # Production Dockerfiles and docker-compose.yml
│
├── docs/
│   ├── architecture/           # Architecture Decision Records (ADRs) & Audit
│   └── credentials/            # [CRITICAL] Step-by-Step Credentials & .env Setup Manual
│
├── .env.example                # Root environment blueprint
├── .env                        # Active local environment
├── package.json                # Master Monorepo Workspaces package.json
└── README.md
```

---

## 2. Core Architectural Highlights

1. **Admin-Only Pricing Engine:**
   - The retail rate chart, volumetric calculator, and retail price calculator are strictly **hidden from public visitors**.
   - Accessible only to authorized staff via RBAC permissions (`pricing.view`, `pricing.calculate`, `pricing.create`).
   - Formula: `Volumetric Weight (kg) = (Length × Width × Height) / Divisor` (configurable, default 5000). Chargeable weight is `Math.max(actualWeight, volumetricWeight)`.

2. **Booking Workflow:**
   - Customer submits booking request online.
   - Express API generates a unique, collision-resistant reference: `BKF-YYYYMMDD-XXXXXX`.
   - Saved with status `PENDING_REVIEW` in MongoDB.
   - Asynchronous Google Sheets background sync job queued.
   - Operations staff reviews, approves, or rejects in the Admin Console.

3. **Google Sheets Asynchronous Integration:**
   - MongoDB remains the primary source of truth.
   - Google Sheets operates as an operational reporting replica.
   - Failures in Google Sheets never invalidate or block MongoDB bookings.
   - Tabs: `Bookings`, `Customers`, `Website Leads`, `Business Enquiries`, `Pickup Requests`, `Payments`, `Daily Reports`.

4. **Multi-Coordinator WhatsApp Click-to-Chat:**
   - Integrated with Bookify's two official Udaipur logistics phone numbers:
     - **Coordinator 1:** `+91 9571612594`
     - **Coordinator 2:** `+91 9166882968`
   - Interactive modal allows customers to pick their preferred coordinator.

5. **Carrier Adapters & Sandbox Verification:**
   - Pluggable carrier adapters under `carriers/adapters/` (India Post, Railway, Private Courier).
   - India Post and Railway adapters stay strictly disabled (`ENABLE_INDIA_POST_INTEGRATION=false`) until official written authorizations and API credentials are verified.

6. **Bookify Claymorphism Design System:**
   - Palette: Deep Maroon (`#800020`), Warm Cream (`#FFF5E6`), Gold (`#D6A84B`), Dark Brown (`#351B1B`), White (`#FFFFFF`).
   - Tactile soft-raised cards, rounded clay corners (`rounded-clay`), gentle inner and outer shadows, maroon primary buttons, and gold accents.

---

## 3. Quick Start & Execution

### 1. Configure Environment Credentials
Please read the comprehensive bilingual guide at:
👉 **[docs/credentials/CREDENTIALS_SETUP_GUIDE.md](file:///home/praveenmali/Documents/postofficefranchise/Bookify-website/docs/credentials/CREDENTIALS_SETUP_GUIDE.md)**

Review or update `.env` (already created with safe development defaults):
```bash
cp .env.example .env
```

### 2. Start Services
```bash
# Start backend API (Port 5000)
npm run dev:api

# Start frontend application (Port 3000)
npm run dev:web
```

### 3. Default Administrative Access
- **Admin Login:** [http://localhost:3000/admin/login](http://localhost:3000/admin/login)
- **Email:** `admin@bookify.in`
- **Password:** `BookifyAdmin@2026`
- **Public Portal:** [http://localhost:3000](http://localhost:3000)
- **Parcel Booking Form:** [http://localhost:3000/booking](http://localhost:3000/booking)
- **API Health Check:** [http://localhost:5000/health](http://localhost:5000/health)

---

## 4. Development Performance & File Watching (`inotify`)

### Issue & Root Cause
Previously, hardcoded Webpack file polling (`poll: 800` in `apps/web/next.config.mjs`) was active during local development. File polling forces Watchpack/Webpack to actively scan the filesystem tree every 800 milliseconds checking file modification timestamps. This introduced severe drawbacks:
- Constant background CPU consumption (preventing CPU idle states and draining laptop batteries).
- Unnecessary continuous disk I/O thrashing.
- Sluggish Fast Refresh and delayed route compilation during development.

### Resolution
All polling logic (`poll: 800`, `config.watchOptions`, and `WATCHPACK_POLLING` conditionals) has been **100% removed** from `apps/web/next.config.mjs` and the main codebase.
Standard server startup (`npm run dev` or `npm run dev:web`) now strictly relies on native operating system kernel file event watchers:
- **Linux:** Native `inotify` kernel events (instantaneous change detection, near-zero idle CPU).
- **macOS:** Native `fsevents`.
- **Windows:** Native `ReadDirectoryChangesW`.

### Docker & WSL Opt-In Polling Script
In certain virtualized environments—such as Docker containers with bind mounts or WSL2 accessing drives across the Windows boundary (`/mnt/c/...`)—OS-level kernel file notifications do not propagate across the filesystem boundary.

For those environments, an **isolated, opt-in helper script** is provided at `scripts/dev-polling.sh`:
```bash
# Run full development stack with polling enabled (Docker / WSL):
./scripts/dev-polling.sh

# Or run frontend only with polling:
./scripts/dev-polling.sh npm run dev:web
```

This script sets `WATCHPACK_POLLING=true` and `CHOKIDAR_USEPOLLING=true` strictly for that execution without introducing any polling code into the main Next.js configuration or affecting standard development workflows.

### Linux `inotify` & Dual-Boot Troubleshooting

1. **Verify Kernel Watcher Limits:**
   Large monorepos and modern web projects monitor many files and directories. Check your system's current limit:
   ```bash
   cat /proc/sys/fs/inotify/max_user_watches
   ```
   If the value is below `524288` (which can cause `ENOSPC: System limit for number of file watchers reached`), raise the limit:
   - **Temporary (active immediately until reboot):**
     ```bash
     sudo sysctl fs.inotify.max_user_watches=524288
     ```
   - **Permanent:**
     ```bash
     echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.d/60-max-user-watches.conf
     sudo sysctl -p /etc/sysctl.d/60-max-user-watches.conf
     ```

2. **Filesystem Mount in Dual-Boot Environments:**
   Always clone and run the repository on a native Linux filesystem partition (`ext4`, `btrfs`, `xfs` under `/home/...`).
   - Run `df -T .` to verify your filesystem type.
   - If the project is placed on a Windows NTFS partition mounted under `/mnt/...` (via NTFS-3G or WSL), `inotify` events will not trigger reliably, necessitating fallback polling. Storing the project on `ext4` ensures native, lightning-fast file watching.


# bookify-website
