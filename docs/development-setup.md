# KeepSpace Local Development Setup Guide

This guide provides end-to-end instructions for configuring your local development workstation across Windows, macOS, and Linux.

---

## 1. Prerequisites

Before setting up the repository, ensure the following core tools are installed on your machine:

| Requirement | Recommended Version | Verification Command | Notes |
| :--- | :--- | :--- | :--- |
| **Node.js** | 20 LTS or 22 LTS | `node -v` | Active LTS recommended |
| **pnpm** | 9.x or 10.x | `pnpm -v` | Corepack or npm global install |
| **Git** | 2.40+ | `git --version` | Configured with LF line endings |
| **Docker Desktop** | Latest | `docker --version` | Required for local Supabase emulator |
| **Supabase CLI** | 1.150+ / 2.x | `pnpm supabase --version` | Provided via project devDependencies |
| **Android Studio** | Hedgehog+ | `adb version` | Required for Android emulator development |

---

## 2. Platform-Specific Setup

### Windows 11 / 10
1. **Node.js & pnpm:**
   - Install Node.js LTS via official installer or `winget install OpenJS.NodeJS.LTS`.
   - Install `pnpm` globally: `npm install -g pnpm`.
2. **Docker Desktop:**
   - Install Docker Desktop with WSL2 backend enabled.
   - Ensure Docker Desktop is launched and the Linux container engine is running before starting Supabase.
3. **Android Studio:**
   - Install Android Studio with the Android SDK (Platform 34/35) and Android Emulator.
   - Set environment variable `ANDROID_HOME`: `%LOCALAPPDATA%\Android\Sdk`.
   - Add `%ANDROID_HOME%\platform-tools` and `%ANDROID_HOME%\emulator` to `PATH`.

### macOS (Apple Silicon / Intel)
1. **Node.js & pnpm:**
   - `brew install node@20 pnpm`
2. **Docker Desktop / OrbStack:**
   - `brew install --cask docker` or `brew install --cask orbstack`
3. **Android Studio:**
   - `brew install --cask android-studio`
   - Configure `ANDROID_HOME` in `~/.zshrc`:
     ```bash
     export ANDROID_HOME=$HOME/Library/Android/sdk
     export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools
     ```

### Linux (Ubuntu / Debian)
1. **Node.js & pnpm:**
   - Use NodeSource repository or `nvm` to install Node.js 20 LTS.
   - `corepack enable && corepack prepare pnpm@latest --activate`
2. **Docker:**
   - Install Docker Engine: `sudo apt-get install docker-ce docker-compose-plugin`.
   - Add user to docker group: `sudo usermod -aG docker $USER`.
3. **Android SDK:**
   - Install Android Studio via Snap or tarball, set `ANDROID_HOME`.

---

## 3. Repository Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/keepspace/keepspace.git
   cd keepspace
   ```

2. **Install all dependencies across the monorepo:**
   ```bash
   pnpm install
   ```

---

## 4. Local Supabase Environment Setup

1. **Start Docker Desktop.**
2. **Start Supabase local services:**
   ```bash
   pnpm supabase:start
   ```
   *This command starts PostgreSQL, PostGIS, Supabase Auth, Storage, Edge Runtime, and Supabase Studio.*
3. **Inspect running services:**
   ```bash
   pnpm supabase:status
   ```
4. **Access the local management dashboards:**
   - **Supabase Studio:** [http://localhost:54323](http://localhost:54323)
   - **Inbucket (Email Testing):** [http://localhost:54324](http://localhost:54324)
   - **API Gateway:** [http://localhost:54321](http://localhost:54321)
   - **Postgres Database:** `postgresql://postgres:postgres@localhost:54322/postgres`

---

## 5. Running the Applications

### Running Web Application
```bash
# Start Vite development server
pnpm dev:web
```
Access the application at [http://localhost:5173](http://localhost:5173).

### Running Android Mobile Application
```bash
# Start Expo development server
pnpm dev:mobile

# Or directly target Android emulator
pnpm --filter @keepspace/mobile android
```
- Press `a` in the terminal to launch the Android emulator.
- Or scan the QR code using Expo Go on a physical Android device connected to the same Wi-Fi network.

---

## 6. Development Verification Commands

Run these commands to verify code quality before pushing commits:

```bash
# Type check all packages in monorepo
pnpm typecheck

# Lint all source code
pnpm lint

# Check code formatting
pnpm format:check

# Format all files
pnpm format

# Production build test for web
pnpm build:web
```
