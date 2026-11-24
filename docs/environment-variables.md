# KeepSpace Environment Variables Reference

This document catalogs all environment variables used across KeepSpace applications and services.

---

## 1. Web Application (`apps/web/.env.example`)

These variables are consumed by the Vite web application. Any variable accessible to the browser client **must** be prefixed with `VITE_`.

| Variable Name | Description | Client-Safe? | Where to Obtain |
| :--- | :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Supabase project API URL. Used for Auth, DB queries, and Storage. | **Yes** (Public) | Local: `http://127.0.0.1:54321`<br>Cloud: Supabase Dashboard > Settings > API |
| `VITE_SUPABASE_ANON_KEY` | Supabase Anonymous Key. Subject to Row Level Security (RLS). | **Yes** (Public) | Local: Run `pnpm supabase:status`<br>Cloud: Supabase Dashboard > Settings > API |

---

## 2. Android / Mobile Application (`apps/mobile/.env.example`)

These variables are consumed by the Expo / React Native application. Variables exposed to the mobile bundle **must** be prefixed with `EXPO_PUBLIC_`.

| Variable Name | Description | Client-Safe? | Where to Obtain |
| :--- | :--- | :--- | :--- |
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase API endpoint. For local Android emulator, use `http://10.0.2.2:54321`. For physical devices, use workstation LAN IP. | **Yes** (Public) | Local emulator: `http://10.0.2.2:54321`<br>Cloud: Supabase Dashboard > Settings > API |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase Anonymous Key for client-side authentication and queries. | **Yes** (Public) | Local: Run `pnpm supabase:status`<br>Cloud: Supabase Dashboard > Settings > API |

---

## 3. Backend & Edge Functions (Supabase Secrets)

These variables are strictly private and **must never** be exposed to frontend or mobile clients. They are configured in Supabase Cloud via CLI / Dashboard secrets.

| Secret Name | Description | Client-Safe? | Where to Obtain |
| :--- | :--- | :--- | :--- |
| `SUPABASE_SERVICE_ROLE_KEY` | Superuser key bypassing RLS. For trusted server-side edge functions only. | **NO (STRICTLY PRIVATE)** | Supabase Dashboard > Project Settings > API |
| `RAZORPAY_KEY_ID` | Razorpay API Key ID for merchant transactions. | **Yes** (Public to client checkout) | Razorpay Dashboard > Settings > API Keys |
| `RAZORPAY_KEY_SECRET` | Razorpay Secret for server-side order creation and webhook verification. | **NO (STRICTLY PRIVATE)** | Razorpay Dashboard > Settings > API Keys |
| `RAZORPAY_WEBHOOK_SECRET` | Secret used to cryptographically verify incoming Razorpay webhook HMAC signatures. | **NO (STRICTLY PRIVATE)** | Razorpay Dashboard > Webhooks |
| `FCM_SERVICE_ACCOUNT_KEY` | Google Firebase service account JSON credentials for dispatching push notifications. | **NO (STRICTLY PRIVATE)** | Firebase Console > Project Settings > Service Accounts |

---

## 4. Security Rules Regarding Secrets
1. **Never commit `.env` or `.env.local` files.** Only commit `.env.example` templates.
2. **Never expose `service_role` keys** in `apps/web` or `apps/mobile`.
3. If any secret is accidentally committed to Git, immediately revoke and rotate the secret, and scrub Git history.
