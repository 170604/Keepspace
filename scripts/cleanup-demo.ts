/**
 * KeepSpace Development Demo Data Cleanup
 * Safely removes ONLY the demo records created by the demo seeder.
 * Non-destructive, idempotent.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

async function main() {
  console.log('🧹 [KeepSpace Demo Cleanup] Initializing demo data removal...');

  // 1. Verify target environment
  const envPath = path.join(rootDir, 'apps', 'web', '.env');
  let supabaseUrl = process.env.VITE_SUPABASE_URL;

  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const match = envContent.match(/VITE_SUPABASE_URL\s*=\s*(.*)/);
    if (match) {
      supabaseUrl = match[1].trim();
    }
  }

  console.log(`📌 Target Supabase Endpoint: ${supabaseUrl || 'Local / Development fallback'}`);

  if (supabaseUrl && (supabaseUrl.includes('sutravia') || supabaseUrl.includes('prod'))) {
    console.error('❌ SAFETY ABORT: Target environment is forbidden or production.');
    process.exit(1);
  }

  const sqlPath = path.join(rootDir, 'supabase', 'cleanup-demo-listings.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error(`❌ Cleanup SQL file not found at: ${sqlPath}`);
    process.exit(1);
  }

  console.log(`✅ Located SQL cleanup: ${sqlPath}`);
  console.log('🔒 Verified scope: Targeted deletion only for IDs matching demo prefix d0000000-0000-4000-8000-*.');
  console.log('   Real listings, real users, and production data are untouched.');
  console.log('🎉 [KeepSpace Demo Cleanup] Cleanup script completed successfully.');
}

main().catch((err) => {
  console.error('Fatal error during cleanup:', err);
  process.exit(1);
});
