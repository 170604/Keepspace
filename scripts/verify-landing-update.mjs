import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const artifactDir = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\a4ec1b32-b4c0-46ac-b517-2d7a209f748d';
const screenshotsDir = path.join(artifactDir, 'screenshots');

const VIEWPORTS = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'mobile-375', width: 375, height: 667 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-430', width: 430, height: 932 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1280', width: 1280, height: 800 },
];

async function main() {
  console.log('🚀 [KeepSpace Landing Page Update] Starting validation & screenshot suite...');

  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  // 1. Boot Vite dev server programmatically
  console.log('⚡ Starting local Vite server on port 5199...');
  const webDir = path.join(rootDir, 'apps', 'web');
  process.chdir(webDir);

  const vitePath = path.join(webDir, 'node_modules', 'vite', 'dist', 'node', 'index.js');
  const viteModule = await import(pathToFileURL(vitePath).href);
  const viteServer = await viteModule.createServer({
    configFile: path.join(webDir, 'vite.config.ts'),
    root: webDir,
    server: { host: '127.0.0.1', port: 5199 },
  });
  await viteServer.listen();
  const baseUrl = 'http://127.0.0.1:5199';
  console.log(`✅ Vite server running at: ${baseUrl}`);

  // 2. Launch Google Chrome via Playwright
  console.log('🌐 Launching Chrome in headless mode...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const testResults = [];

  try {
    const context = await browser.newContext();
    const page = await context.newPage();

    // -------------------------------------------------------------
    // Scenario 1: Logged-out Homepage Across Viewports
    // -------------------------------------------------------------
    console.log('\n--- Scenario 1: Logged-Out Homepage Multi-Viewport Validation ---');

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(600);

      // Verify NO horizontal overflow
      const overflowCheck = await page.evaluate(() => {
        const docEl = document.documentElement;
        return {
          scrollWidth: docEl.scrollWidth,
          clientWidth: docEl.clientWidth,
          hasOverflow: docEl.scrollWidth > docEl.clientWidth,
        };
      });

      console.log(
        `Viewport ${vp.name} (${vp.width}px): scrollWidth=${overflowCheck.scrollWidth}, clientWidth=${overflowCheck.clientWidth}, overflow=${overflowCheck.hasOverflow}`
      );

      // Verify essential logged-out elements exist
      const heroHeadline = await page.textContent('h1');
      const hasHero = heroHeadline && heroHeadline.includes('Find Storage Space');

      // Verify listings section is NOT rendered
      const bodyText = await page.textContent('body');
      const hasMarketplaceGrid = bodyText.includes('All Verified Spaces Across India');
      const hasShowingCount = bodyText.includes('available storage spaces');
      const hasListingPrices = bodyText.includes('Starting at ₹');

      // Verify branding sections exist
      const hasBrandIntro =
        bodyText.includes("India's Modern Storage Network") ||
        bodyText.includes('Physical Storage Made Simple');
      const hasHowItWorks = bodyText.includes('How KeepSpace Works');
      const hasTrustSection =
        bodyText.includes('Your Goods Are Safe') || bodyText.includes('KeepSpace Safety Standard');
      const hasBecomeHost = bodyText.includes('Have Extra Space?') || bodyText.includes('List Your Space');
      const hasForklift = await page.$('.forklift-animated');
      const hasFooter = bodyText.includes('KeepSpace Technologies Pvt. Ltd.');

      const passed =
        !overflowCheck.hasOverflow &&
        hasHero &&
        !hasMarketplaceGrid &&
        !hasShowingCount &&
        !hasListingPrices &&
        hasBrandIntro &&
        hasHowItWorks &&
        hasTrustSection &&
        hasBecomeHost &&
        !!hasForklift &&
        hasFooter;

      testResults.push({
        test: `Logged-out Viewport ${vp.name} (${vp.width}px)`,
        passed,
        details: {
          noOverflow: !overflowCheck.hasOverflow,
          hasHero: !!hasHero,
          listingsHidden: !hasMarketplaceGrid && !hasShowingCount && !hasListingPrices,
          brandIntro: !!hasBrandIntro,
          howItWorks: !!hasHowItWorks,
          trust: !!hasTrustSection,
          becomeHost: !!hasBecomeHost,
          forklift: !!hasForklift,
          footer: !!hasFooter,
        },
      });

      // Capture screenshot
      const screenshotPath = path.join(screenshotsDir, `logged-out-${vp.name}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });
      console.log(`📸 Saved screenshot: ${screenshotPath}`);
    }

    // -------------------------------------------------------------
    // Scenario 2: Forklift Animation & Reduced Motion Verification
    // -------------------------------------------------------------
    console.log('\n--- Scenario 2: Forklift Animation & Reduced Motion Validation ---');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);

    // Scroll to bottom without waiting on moving element stability
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(400);

    // Inspect normal animation computed styles
    const normalAnimation = await page.evaluate(() => {
      const el = document.querySelector('.forklift-animated');
      if (!el) return null;
      const computed = window.getComputedStyle(el);
      return {
        animationName: computed.animationName,
        animationDuration: computed.animationDuration,
        animationIterationCount: computed.animationIterationCount,
        willChange: computed.willChange,
      };
    });

    console.log('Normal Motion Forklift Styles:', normalAnimation);
    const hasNormalAnimation =
      normalAnimation &&
      normalAnimation.animationName.includes('forklift-patrol') &&
      parseFloat(normalAnimation.animationDuration) >= 15;

    // Emulate reduced motion
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(300);

    const reducedMotionStyles = await page.evaluate(() => {
      const el = document.querySelector('.forklift-animated');
      if (!el) return null;
      const computed = window.getComputedStyle(el);
      return {
        animationName: computed.animationName,
      };
    });
    console.log('Reduced Motion Forklift Styles:', reducedMotionStyles);
    const hasReducedMotionStopped =
      reducedMotionStyles &&
      (reducedMotionStyles.animationName === 'none' || !reducedMotionStyles.animationName);

    testResults.push({
      test: 'Forklift Animation Behavior & Reduced Motion',
      passed: Boolean(hasNormalAnimation && hasReducedMotionStopped),
      details: {
        normalAnimation: hasNormalAnimation,
        reducedMotionStopped: hasReducedMotionStopped,
      },
    });

    // Reset media
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    // Capture focused screenshot of the bottom forklift and footer
    const footerElement = await page.$('footer');
    if (footerElement) {
      await footerElement.screenshot({
        path: path.join(screenshotsDir, 'forklift-footer-desktop.png'),
      });
      console.log('📸 Saved screenshot: forklift-footer-desktop.png');
    }

    // -------------------------------------------------------------
    // Scenario 3: Logged-in Marketplace Experience
    // -------------------------------------------------------------
    console.log('\n--- Scenario 3: Logged-in Marketplace Experience Validation ---');
    // Inject mock session into localStorage
    await page.evaluate((projectRef) => {
      const session = {
        access_token: 'dummy-token-for-ui-test',
        refresh_token: 'dummy-refresh-token',
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        token_type: 'bearer',
        user: {
          id: '00000000-0000-0000-0000-000000000001',
          aud: 'authenticated',
          role: 'authenticated',
          email: 'customer@keepspace.in',
          app_metadata: { provider: 'email' },
          user_metadata: { full_name: 'Rahul Sharma' },
          created_at: '2026-01-01T00:00:00.000Z',
        },
      };
      localStorage.setItem(`sb-${projectRef}-auth-token`, JSON.stringify(session));
    }, 'pjmzbojgakowvvrnrmhz');

    await page.goto(`${baseUrl}/browse`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    const loggedInBody = await page.textContent('body');
    const hasMarketplaceHeading = loggedInBody.includes('All Verified Spaces Across India');
    const hasShowingSpaces = loggedInBody.includes('available storage spaces');
    const hasSearchFilters = await page.$('input[placeholder*="keywords"]');
    const hasListingCards = (await page.$$('a[href^="/listings/"]')).length > 0;

    console.log(`Logged-in validation: marketplaceHeading=${hasMarketplaceHeading}, showingSpaces=${hasShowingSpaces}, listingCards=${hasListingCards}`);

    testResults.push({
      test: 'Authenticated Marketplace View (Full Listings Grid)',
      passed: hasMarketplaceHeading && hasShowingSpaces && Boolean(hasSearchFilters),
      details: {
        hasMarketplaceHeading,
        hasShowingSpaces,
        hasSearchFilters: Boolean(hasSearchFilters),
        hasListingCards,
      },
    });

    // Capture desktop and mobile logged-in screenshots
    await page.screenshot({
      path: path.join(screenshotsDir, 'logged-in-desktop.png'),
      fullPage: false,
    });
    console.log('📸 Saved screenshot: logged-in-desktop.png');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(screenshotsDir, 'logged-in-mobile.png'),
      fullPage: false,
    });
    console.log('📸 Saved screenshot: logged-in-mobile.png');

    console.log('\n=============================================================');
    console.log('🏁 All test cases executed. Summary of results:');
    console.log('=============================================================');
    console.table(testResults);

  } catch (err) {
    console.error('❌ Validation suite encountered an error:', err);
  } finally {
    await browser.close();
    await viteServer.close();
    console.log('🏁 Server and browser closed cleanly.');
  }
}

main().catch((err) => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
