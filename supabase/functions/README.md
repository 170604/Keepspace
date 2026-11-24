# Supabase Edge Functions

This directory contains serverless TypeScript functions running on the Deno runtime.

### Planned Functions
- `razorpay-create-order`: Secure server-side calculation and creation of Razorpay payment orders.
- `razorpay-webhook`: Cryptographic HMAC-SHA256 signature verification and idempotent order processing.
- `send-fcm-notification`: Transactional push notifications via Firebase Cloud Messaging.
- `kyc-verification`: Server-side document verification handling.

### Development
```bash
# Serve edge functions locally
pnpm supabase functions serve
```
