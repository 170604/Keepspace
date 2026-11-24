/**
 * KeepSpace Marketplace UI Validation & Screenshot Suite
 * Runs headless Chrome via Playwright against Vite dev server.
 * Validates responsive viewports (320px to 1280px), search, category filters, empty state, and listing detail.
 */

import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const artifactDir = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\42248e81-2709-476c-a915-e2a0b762dd2b';

const VIEWPORTS = [
  { name: 'Mobile 320px', width: 320, height: 640 },
  { name: 'Mobile 360px', width: 360, height: 740 },
  { name: 'Mobile 375px', width: 375, height: 667 },
  { name: 'Mobile 390px', width: 390, height: 844 },
  { name: 'Mobile 414px', width: 414, height: 896 },
  { name: 'Mobile 430px', width: 430, height: 932 },
  { name: 'Tablet 768px', width: 768, height: 1024 },
  { name: 'Desktop 1024px', width: 1024, height: 768 },
  { name: 'Desktop 1280px', width: 1280, height: 800 },
];

async function main() {
  console.log('🧪 [Marketplace UI Validation] Starting test suite...');

  // Ensure artifact output directory exists
  if (!fs.existsSync(artifactDir)) {
    fs.mkdirSync(artifactDir, { recursive: true });
  }

  // 1. Boot Vite dev server programmatically from apps/web directory
  console.log('⚡ Booting local Vite dev server on port 5188...');
  const webDir = path.join(rootDir, 'apps', 'web');
  process.chdir(webDir);

  const vitePath = path.join(webDir, 'node_modules', 'vite', 'dist', 'node', 'index.js');
  const viteModule = await import(pathToFileURL(vitePath).href);
  const viteServer = await viteModule.createServer({
    configFile: path.join(webDir, 'vite.config.ts'),
    root: webDir,
    server: { port: 5188 },
  });
  await viteServer.listen();
  const baseUrl = 'http://localhost:5188';
  console.log(`✅ Vite server active at: ${baseUrl}`);

  // 2. Launch system Chrome via Playwright
  console.log('🌐 Launching Chrome in headless mode...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
  });

  const results: Record<string, boolean> = {};

  try {
    const context = await browser.newContext();
    const page = await context.newPage();

    // -------------------------------------------------------------
    // TEST 1: Responsive Viewport Checks across 9 Viewports
    // -------------------------------------------------------------
    console.log('\n📱 Testing responsive viewports:');
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${baseUrl}/browse`, { waitUntil: 'networkidle' });
      await page.waitForSelector('h1', { timeout: 10000 });

      // Verify no horizontal overflow
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
      const hasHorizontalScroll = scrollWidth > clientWidth;

      console.log(`  ✓ ${vp.name} (${vp.width}x${vp.height}): rendered, overflow=${hasHorizontalScroll ? 'YES (warning)' : 'NO (clean)'}`);
      results[`viewport_${vp.width}`] = !hasHorizontalScroll;
    }

    // -------------------------------------------------------------
    // SCREENSHOT 1: Mobile Browse Spaces (390px)
    // -------------------------------------------------------------
    console.log('\n📸 Capturing Screenshot 1: mobile-browse-spaces.png (390x844)...');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/browse`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const mobilePath = path.join(artifactDir, 'mobile-browse-spaces.png');
    await page.screenshot({ path: mobilePath, fullPage: false });
    console.log(`  ✓ Saved: ${mobilePath}`);
    results['screenshot_mobile_browse'] = fs.existsSync(mobilePath);

    // -------------------------------------------------------------
    // SCREENSHOT 2: Desktop Browse Spaces (1280px)
    // -------------------------------------------------------------
    console.log('\n📸 Capturing Screenshot 2: desktop-browse-spaces.png (1280x800)...');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/browse`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // Verify 12 listings cards exist
    const cardLinks = await page.$$('a[href^="/listings/d0000000-"]');
    console.log(`  ✓ Found ${cardLinks.length} demo listing cards on desktop browse page`);
    results['twelve_cards_rendered'] = cardLinks.length === 12;

    const desktopPath = path.join(artifactDir, 'desktop-browse-spaces.png');
    await page.screenshot({ path: desktopPath, fullPage: false });
    console.log(`  ✓ Saved: ${desktopPath}`);
    results['screenshot_desktop_browse'] = fs.existsSync(desktopPath);

    // -------------------------------------------------------------
    // SCREENSHOT 3: Search Results After Filtering (Keyword search)
    // -------------------------------------------------------------
    console.log('\n📸 Capturing Screenshot 3: search-results-filtered.png (Search "Whitefield")...');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/browse`, { waitUntil: 'networkidle' });
    await page.waitForSelector('input[placeholder*="Search by keywords"]');

    // Type "Whitefield" into the search bar and submit
    await page.fill('input[placeholder*="Search by keywords"]', 'Whitefield');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);

    const whitefieldCards = await page.$$('a[href^="/listings/d0000000-"]');
    console.log(`  ✓ Found ${whitefieldCards.length} listings matching "Whitefield"`);
    results['whitefield_search_filtered'] = whitefieldCards.length === 2;

    const searchPath = path.join(artifactDir, 'search-results-filtered.png');
    await page.screenshot({ path: searchPath, fullPage: false });
    console.log(`  ✓ Saved: ${searchPath}`);
    results['screenshot_search_filtered'] = fs.existsSync(searchPath);

    // -------------------------------------------------------------
    // SCREENSHOT 4: Category Filtered Results ("Warehouse Storage")
    // -------------------------------------------------------------
    console.log('\n📸 Capturing Screenshot 4: category-filtered-results.png (Storage Type "Warehouse")...');
    await page.goto(`${baseUrl}/browse`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);

    // Select Warehouse in the storage type select dropdown
    const selectHandles = await page.$$('select');
    // The storage type select is the second select (index 1)
    if (selectHandles.length >= 2) {
      await selectHandles[1].selectOption('warehouse');
    }
    await page.waitForTimeout(500);

    const warehouseCards = await page.$$('a[href^="/listings/d0000000-"]');
    console.log(`  ✓ Found ${warehouseCards.length} listings in "Warehouse Storage"`);
    results['warehouse_filter_works'] = warehouseCards.length === 3;

    const categoryPath = path.join(artifactDir, 'category-filtered-results.png');
    await page.screenshot({ path: categoryPath, fullPage: false });
    console.log(`  ✓ Saved: ${categoryPath}`);
    results['screenshot_category_filtered'] = fs.existsSync(categoryPath);

    // -------------------------------------------------------------
    // SCREENSHOT 5: Listing Detail Page
    // -------------------------------------------------------------
    console.log('\n📸 Capturing Screenshot 5: listing-detail-page.png...');
    const detailListingId = 'd0000000-0000-4000-8000-000000000001';
    await page.goto(`${baseUrl}/listings/${detailListingId}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('h1', { timeout: 10000 });
    await page.waitForTimeout(500);

    const detailTitle = await page.$eval('h1', (el) => el.textContent?.trim());
    console.log(`  ✓ Detail Title: "${detailTitle}"`);
    results['detail_title_matches'] = detailTitle === 'Secure Box Storage Unit';

    // Verify host name Priya Sharma is rendered
    const pageText = await page.content();
    results['detail_host_rendered'] = pageText.includes('Priya Sharma');
    results['detail_price_rendered'] = pageText.includes('1,499') || pageText.includes('1499');

    const detailPath = path.join(artifactDir, 'listing-detail-page.png');
    await page.screenshot({ path: detailPath, fullPage: false });
    console.log(`  ✓ Saved: ${detailPath}`);
    results['screenshot_listing_detail'] = fs.existsSync(detailPath);

    // -------------------------------------------------------------
    // SCREENSHOT 6: Empty-Result State
    // -------------------------------------------------------------
    console.log('\n📸 Capturing Screenshot 6: empty-result-state.png (Query "NonExistentPlace999")...');
    await page.goto(`${baseUrl}/browse`, { waitUntil: 'networkidle' });
    await page.waitForSelector('input[placeholder*="Search by keywords"]');

    await page.fill('input[placeholder*="Search by keywords"]', 'NonExistentPlace999');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);

    const emptyCards = await page.$$('a[href^="/listings/d0000000-"]');
    const emptyStateText = await page.content();
    const hasEmptyState = emptyStateText.includes('No storage spaces published in this view');
    console.log(`  ✓ Empty state detected: ${hasEmptyState}, cards count: ${emptyCards.length}`);
    results['empty_state_rendered'] = hasEmptyState && emptyCards.length === 0;

    const emptyPath = path.join(artifactDir, 'empty-result-state.png');
    await page.screenshot({ path: emptyPath, fullPage: false });
    console.log(`  ✓ Saved: ${emptyPath}`);
    results['screenshot_empty_result'] = fs.existsSync(emptyPath);

  } finally {
    await browser.close();
    await viteServer.close();
    console.log('\n🛑 Browser and Vite dev server shut down gracefully.');
  }

  console.log('\n📊 Test Results Summary:');
  let allPassed = true;
  for (const [key, passed] of Object.entries(results)) {
    console.log(`  ${passed ? '✅' : '❌'} ${key}`);
    if (!passed) allPassed = false;
  }

  if (!allPassed) {
    console.error('\n❌ Some UI validation checks failed.');
    process.exit(1);
  }

  console.log('\n🎉 ALL 6 SCREENSHOTS AND UI VALIDATION CHECKS PASSED PERFECTLY!');
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
