import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const mobileDistDir = path.resolve(rootDir, 'apps/mobile/dist');
const webDistDir = path.resolve(rootDir, 'apps/web/dist');
const outputDir = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\eb365292-05d6-46f1-bab9-65b0d3a6f661\\screenshots';

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

const mobileRouteToFile = {
  '/': 'index.html',
  '/landing': 'index.html',
  '/login': 'login.html',
  '/register': 'register.html',
  '/forgot-password': 'forgot-password.html',
  '/confirm-email': 'confirm-email.html',
  '/browse': '(tabs)/index.html',
  '/marketplace': '(tabs)/index.html',
  '/bookings': 'bookings.html',
  '/host': 'host.html',
  '/profile': 'profile.html',
  '/host/onboarding': 'host/onboarding.html',
  '/host/create-listing': 'host/create-listing.html',
  '/listing': 'listing/[id].html',
  '/listing/[id]': 'listing/[id].html',
  '/booking': 'booking/[id].html',
  '/booking/[id]': 'booking/[id].html',
  '/booking/detail': 'booking/detail/[id].html',
  '/booking/detail/[id]': 'booking/detail/[id].html',
  '/inventory': 'inventory/[bookingId].html',
  '/inventory/[bookingId]': 'inventory/[bookingId].html',
  '/handover': 'handover/[bookingId].html',
  '/handover/[bookingId]': 'handover/[bookingId].html',
};

function createMobileServer() {
  return http.createServer((req, res) => {
    let cleanUrl = req.url.split('?')[0].split('#')[0];
    try {
      cleanUrl = decodeURIComponent(cleanUrl);
    } catch {
      // ignore
    }

    // Direct static asset
    let directPath = path.join(mobileDistDir, cleanUrl);
    if (fs.existsSync(directPath) && fs.statSync(directPath).isFile()) {
      const ext = path.extname(directPath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': contentType });
      fs.createReadStream(directPath).pipe(res);
      return;
    }

    // Route lookup
    const mappedRel = mobileRouteToFile[cleanUrl] || (cleanUrl.endsWith('/') ? mobileRouteToFile[cleanUrl.slice(0, -1)] : null);
    if (mappedRel) {
      const htmlPath = path.join(mobileDistDir, mappedRel);
      if (fs.existsSync(htmlPath)) {
        let content = fs.readFileSync(htmlPath, 'utf8');
        // Prevent router client unmounting during static snapshot
        content = content.replace(/<script[\s\S]*?<\/script>/gi, '');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(content);
        return;
      }
    }

    // Try .html direct
    if (fs.existsSync(directPath + '.html') && fs.statSync(directPath + '.html').isFile()) {
      let content = fs.readFileSync(directPath + '.html', 'utf8');
      content = content.replace(/<script[\s\S]*?<\/script>/gi, '');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(content);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  });
}

function createWebServer() {
  return http.createServer((req, res) => {
    let cleanUrl = req.url.split('?')[0].split('#')[0];
    try {
      cleanUrl = decodeURIComponent(cleanUrl);
    } catch {
      // ignore
    }

    let filePath = path.join(webDistDir, cleanUrl);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': contentType });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    // SPA fallback
    const fallback = path.join(webDistDir, 'index.html');
    if (fs.existsSync(fallback)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(fallback).pipe(res);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  });
}

async function main() {
  console.log('Starting static servers...');
  const mobileServer = createMobileServer();
  const webServer = createWebServer();

  await new Promise(resolve => mobileServer.listen(8089, resolve));
  await new Promise(resolve => webServer.listen(8090, resolve));

  console.log('Mobile server on http://localhost:8089');
  console.log('Web server on http://localhost:8090');

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  // Mobile Context (Pixel 7 / Android standard: 412x915)
  const mobileContext = await browser.newContext({
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });

  const mobilePage = await mobileContext.newPage();

  const mobileScreens = [
    { name: '01_welcome_landing.png', path: '/' },
    { name: '02_login.png', path: '/login' },
    { name: '03_register.png', path: '/register' },
    { name: '04_forgot_password.png', path: '/forgot-password' },
    { name: '05_confirm_email.png', path: '/confirm-email' },
    { name: '06_marketplace_browse.png', path: '/browse' },
    { name: '07_storage_details.png', path: '/listing' },
    { name: '08_booking_checkout.png', path: '/booking' },
    { name: '09_booking_detail.png', path: '/booking/detail' },
    { name: '10_customer_bookings.png', path: '/bookings' },
    { name: '11_host_hub.png', path: '/host' },
    { name: '12_host_kyc_onboarding.png', path: '/host/onboarding' },
    { name: '13_host_create_listing.png', path: '/host/create-listing' },
    { name: '14_profile_settings.png', path: '/profile' },
    { name: '15_inventory_manifest.png', path: '/inventory' },
    { name: '16_handover_verification.png', path: '/handover' },
  ];

  console.log('\n--- Capturing Android Mobile Screens (412x915) ---');
  for (const screen of mobileScreens) {
    try {
      const url = `http://localhost:8089${screen.path}`;
      console.log(`Navigating to ${url}...`);
      await mobilePage.goto(url, { waitUntil: 'load', timeout: 15000 });
      await mobilePage.waitForTimeout(500);
      const dest = path.join(outputDir, screen.name);
      await mobilePage.screenshot({ path: dest, fullPage: false });
      console.log(`Saved screenshot: ${screen.name}`);
    } catch (err) {
      console.error(`Error capturing ${screen.name}:`, err.message);
    }
  }

  // Web Context (Desktop 1280x800)
  const webContext = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.5,
  });

  const webPage = await webContext.newPage();

  const webScreens = [
    { name: 'web_01_landing_marketplace.png', path: '/' },
    { name: 'web_02_login.png', path: '/login' },
    { name: 'web_03_register.png', path: '/register' },
    { name: 'web_04_forgot_password.png', path: '/forgot-password' },
    { name: 'web_05_listing_detail.png', path: '/listings/1' },
    { name: 'web_06_bookings.png', path: '/bookings' },
    { name: 'web_07_host_dashboard.png', path: '/host/dashboard' },
    { name: 'web_08_host_onboarding.png', path: '/host/onboarding' },
    { name: 'web_09_create_listing.png', path: '/host/listings/new' },
    { name: 'web_10_profile.png', path: '/profile' },
  ];

  console.log('\n--- Capturing Web App Source of Truth Screens (1280x800) ---');
  for (const screen of webScreens) {
    try {
      const url = `http://localhost:8090${screen.path}`;
      console.log(`Navigating to ${url}...`);
      await webPage.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
      await webPage.waitForTimeout(500);
      const dest = path.join(outputDir, screen.name);
      await webPage.screenshot({ path: dest, fullPage: false });
      console.log(`Saved web screenshot: ${screen.name}`);
    } catch (err) {
      console.error(`Error capturing ${screen.name}:`, err.message);
    }
  }

  await browser.close();
  mobileServer.close();
  webServer.close();
  console.log('\nScreenshots capture complete! All files saved in:\n' + outputDir);
}

main().catch(err => {
  console.error('Fatal error in capture script:', err);
  process.exit(1);
});
