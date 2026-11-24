# KeepSpace

> **India-first peer-to-peer and commercial storage rental marketplace.**  
> Connecting people and businesses in need of storage space with verified hosts who have idle physical capacity.

---

## 1. Technology Architecture

| Layer | Technology |
| :--- | :--- |
| **Monorepo Engine** | `pnpm` Workspaces |
| **Web Application** | React 18, Vite, TypeScript, Tailwind CSS, `shadcn/ui`, React Router 6 |
| **Mobile Application** | React Native, Expo (SDK 52), Expo Router, TypeScript |
| **Backend & Auth** | Supabase Platform, Supabase Auth, Supabase Edge Functions |
| **Database & GIS** | PostgreSQL 15, PostGIS extension, Row Level Security (RLS) |
| **Object Storage** | Supabase Storage (Public & Private buckets) |
| **Payments** | Razorpay (Future Integration) |
| **Notifications** | Firebase Cloud Messaging (Future Integration) |
| **Maps** | MapLibre GL, OpenStreetMap (Future Integration) |
| **Hosting & CI** | Cloudflare Pages, GitHub Actions |

---

## 2. Monorepo Structure

```text
keepspace/
├── apps/
│   ├── web/                     # React + Vite responsive web application
│   │   ├── src/                 # Application source code
│   │   ├── vite.config.ts       # Vite build configuration
│   │   └── package.json
│   └── mobile/                  # React Native + Expo Android application
│       ├── app/                 # Expo Router file-based screens
│       ├── app.json             # Expo application manifest
│       └── package.json
├── packages/
│   └── shared/                  # Shared domain types, constants, schemas & utils
│       ├── src/
│       └── package.json
├── supabase/                    # Supabase backend local environment
│   ├── migrations/              # SQL migrations (PostGIS enabled)
│   ├── functions/               # Edge Functions
│   ├── seed.sql                 # Local development database seed data
│   └── config.toml              # Supabase CLI configuration
├── docs/                        # Project architecture & engineering documentation
├── .github/workflows/           # GitHub Actions CI workflow
├── antigravity.md               # Master AI agent engineering rules & specifications
├── package.json                 # Monorepo root scripts & dev tools
├── pnpm-workspace.yaml          # pnpm workspace definition
└── tsconfig.base.json           # Root TypeScript configuration
```

---

## 3. Prerequisites

Before installing, ensure the following are available on your system:
- **Node.js**: v20+ LTS or v22+ LTS (`node -v`)
- **pnpm**: v9+ or v10+ (`pnpm -v`)
- **Docker Desktop**: Required to run the local Supabase emulator (`docker --version`)
- **Git**: (`git --version`)
- **Android Studio**: (For Android emulator development)

---

## 4. Getting Started

### 4.1 Install Dependencies
```bash
# Clone the repository
git clone https://github.com/keepspace/keepspace.git
cd keepspace

# Install workspace dependencies
pnpm install
```

### 4.2 Start Local Supabase
Ensure Docker Desktop is running, then execute:
```bash
# Start PostgreSQL, PostGIS, Auth, and Storage
pnpm supabase:start

# Check service status & retrieve local API keys
pnpm supabase:status
```
- **Supabase Studio:** [http://localhost:54323](http://localhost:54323)
- **Email Testing (Inbucket):** [http://localhost:54324](http://localhost:54324)
- **API URL:** `http://127.0.0.1:54321`

### 4.3 Configure Environment Variables
Copy the environment variable templates:
```bash
# Web application
cp apps/web/.env.example apps/web/.env.local

# Mobile application
cp apps/mobile/.env.example apps/mobile/.env.local
```

### 4.4 Start Development Servers
```bash
# Start Web application (Vite)
pnpm dev:web

# Start Mobile application (Expo)
pnpm dev:mobile
```

---

## 5. Development Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev:web` | Start the Vite web development server at `http://localhost:5173` |
| `pnpm dev:mobile` | Start the Expo mobile development server with Metro bundler |
| `pnpm build:web` | Compile and bundle the web application for production |
| `pnpm typecheck` | Run TypeScript compiler type checks across all monorepo packages |
| `pnpm lint` | Run ESLint across all packages |
| `pnpm format` | Auto-format codebase using Prettier |
| `pnpm format:check`| Verify code formatting without writing changes |
| `pnpm test` | Run automated unit tests using Vitest |
| `pnpm test:e2e` | Run end-to-end browser tests using Playwright |
| `pnpm supabase:start`| Launch local Supabase Docker containers |
| `pnpm supabase:stop` | Shut down local Supabase containers |
| `pnpm supabase:status`| Show local Supabase connection strings, ports, and keys |
| `pnpm supabase:reset` | Reset local database, apply migrations, and run seed data |

---

## 6. Troubleshooting

### Docker Daemon Not Running
If `pnpm supabase:start` fails with `Cannot connect to the Docker daemon`:
- Launch Docker Desktop on Windows/macOS.
- Verify Docker is running via `docker info`.
- Rerun `pnpm supabase:start`.

### Port Conflicts
If default ports (54321, 54322, 54323, 5173) are already bound:
- Adjust ports in `supabase/config.toml` or `apps/web/vite.config.ts`.
- Ensure no older PostgreSQL instances are running on port 54322.

### Android Emulator Network Access
When testing the Android app against local Supabase:
- Use `http://10.0.2.2:54321` in `apps/mobile/.env.local` to reach your host workstation from the Android emulator.
- For physical Android devices, use your machine's local network IP address (e.g., `http://192.168.1.X:54321`).

---

## 7. License & Compliance
Proprietary & Confidential. Copyright © KeepSpace. All rights reserved.
See [`antigravity.md`](./antigravity.md) for master engineering standards and agent execution rules.
