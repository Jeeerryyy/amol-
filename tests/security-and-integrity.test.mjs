import test, { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'amol-sec-test-'));
const tempDbPath = path.join(tempDir, 'test.db');

// Configure isolated test environment BEFORE dynamically importing server modules
process.env.SQLITE_DB_PATH = tempDbPath;
process.env.DISABLE_AUTO_LISTEN = '1';
process.env.DATABASE_URL = '';
process.env.NODE_ENV = 'test';
process.env.PORT = '0';
process.env.ALLOWED_ORIGIN = 'http://localhost:5173';
process.env.SITE_URL = 'https://amolvegresto.in';
process.env.ADMIN_EMAIL = 'testowner@amolvegresto.in';
process.env.ADMIN_INITIAL_PASSWORD = 'TestOwnerPass@2026';

describe('Security, Database & API Integrity Suite', () => {
  let server;
  let baseUrl;
  let query;
  let translateSqlToSqlite;
  let closeDb;
  let escapeCsvCell;
  let exportScansCsv;
  let recalculateAllNonOverriddenPrices;

  before(async () => {
    const conn = await import('../server/db/connection.js');
    query = conn.query;
    translateSqlToSqlite = conn.translateSqlToSqlite;
    closeDb = conn.closeDb;

    const exp = await import('../server/services/exportService.js');
    escapeCsvCell = exp.escapeCsvCell;
    exportScansCsv = exp.exportScansCsv;

    const pricing = await import('../server/services/pricingService.js');
    recalculateAllNonOverriddenPrices = pricing.recalculateAllNonOverriddenPrices;

    const srvMod = await import('../server/index.js');
    await srvMod.dbReadyPromise;

    await new Promise((resolve) => {
      server = srvMod.default.listen(0, '127.0.0.1', () => {
        server.keepAliveTimeout = 60000;
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (closeDb) {
      await closeDb();
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('expands reused PostgreSQL $N positional parameters safely for SQLite', async () => {
    const res = translateSqlToSqlite(
      "SELECT * FROM dishes WHERE (LOWER(name) LIKE $1 OR LOWER(description) LIKE $1) AND scope = $2 AND note != '$1'",
      ['%dosa%', 'both']
    );
    assert.equal(
      res.sqliteSql,
      "SELECT * FROM dishes WHERE (LOWER(name) LIKE ? OR LOWER(description) LIKE ?) AND scope = ? AND note != '$1'"
    );
    assert.deepEqual(res.sqliteParams, ['%dosa%', '%dosa%', 'both']);

    const rows = await query('SELECT * FROM qr_codes WHERE id = $1 OR slug = $1', ['menu']);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].slug, 'menu');
  });

  it('prevents CSV formula injection and validates export date query params', async () => {
    assert.equal(escapeCsvCell('=CMD()'), `"'=CMD()"`);
    assert.equal(escapeCsvCell('+1+2'), `"'+1+2"`);
    assert.equal(escapeCsvCell('-SUM(A1)'), `"'-SUM(A1)"`);
    assert.equal(escapeCsvCell('@cmd'), `"'@cmd"`);
    assert.equal(escapeCsvCell('\t=1'), `"'\t=1"`);
    assert.equal(escapeCsvCell('say "hi"'), `"say ""hi"""`);

    await assert.rejects(
      () => exportScansCsv({ from: 'not-a-real-date' }),
      (err) => err.statusCode === 400
    );
  });

  it('recalculates both-scope variant prices (including 0% markup) without mutating special_only variants', async () => {
    const now = new Date().toISOString();
    await query("UPDATE settings SET value = '0' WHERE key = 'special_markup_percent'");

    const [cat] = await query('SELECT id FROM categories LIMIT 1');
    const spDishId = `dish_special_only_test_${Date.now()}`;
    const spVarId = `${spDishId}_var_0`;

    await query(
      `INSERT INTO dishes (id, name, description, category_id, price_type, base_price, special_price, is_available, is_visible, scope, sort_order, created_at, updated_at)
       VALUES ($1, 'Test Special Platter', '', $2, 'variants', 250, 250, 1, 1, 'special_only', 999, $3, $4)`,
      [spDishId, cat.id, now, now]
    );
    await query(
      `INSERT INTO dish_variants (id, dish_id, label, base_price, special_price, special_price_override, sort_order, created_at)
       VALUES ($1, $2, 'Half', 150, 299, NULL, 0, $3)`,
      [spVarId, spDishId, now]
    );

    await recalculateAllNonOverriddenPrices();

    const [spVarAfter] = await query('SELECT special_price FROM dish_variants WHERE id = $1', [spVarId]);
    assert.equal(spVarAfter.special_price, 299, 'special_only variant special_price must not be overwritten');

    const [bothDish] = await query("SELECT base_price, special_price FROM dishes WHERE scope = 'both' AND price_type = 'single' AND special_price_override IS NULL LIMIT 1");
    assert.equal(bothDish.special_price, bothDish.base_price, '0% markup should yield base_price === special_price');
  });

  it('enforces CORS allowlist and rejects untrusted third-party *.vercel.app origins', async () => {
    const badRes = await fetch(`${baseUrl}/api/public/site`, {
      headers: { Origin: 'https://evil-attacker.vercel.app' },
    });
    assert.equal(badRes.headers.get('access-control-allow-origin'), null);

    const goodRes = await fetch(`${baseUrl}/api/public/site`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(goodRes.status, 200);
    assert.equal(goodRes.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  });

  it('blocks LIKE wildcard session wipe attacks, requires auth on QR download, and validates inputs', async () => {
    // 1. Login legitimate Session A & Session B
    const loginA = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_INITIAL_PASSWORD }),
    });
    assert.equal(loginA.status, 200);
    const dataA = await loginA.json();
    const cookieA = loginA.headers.get('set-cookie').split(';')[0];

    const loginB = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_INITIAL_PASSWORD }),
    });
    assert.equal(loginB.status, 200);
    const cookieB = loginB.headers.get('set-cookie').split(';')[0];

    // 2. Attacker sends wildcard cookie '%' to logout & me endpoints
    const wildcardMe = await fetch(`${baseUrl}/api/admin/auth/me`, {
      headers: { Cookie: 'amol_admin_session=%' },
    });
    assert.equal(wildcardMe.status, 401);

    await fetch(`${baseUrl}/api/admin/auth/logout`, {
      method: 'POST',
      headers: { Cookie: 'amol_admin_session=%' },
    });

    // Legitimate Session A must remain intact!
    const meA = await fetch(`${baseUrl}/api/admin/auth/me`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(meA.status, 200, 'Wildcard logout cookie must not terminate valid admin sessions');

    // 3. Unauthenticated QR download is denied (401), authenticated succeeds (200)
    const unauthQr = await fetch(`${baseUrl}/api/admin/qr-codes/menu/download?format=png`);
    assert.equal(unauthQr.status, 401);

    const authQr = await fetch(`${baseUrl}/api/admin/qr-codes/menu/download?format=png`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(authQr.status, 200);
    assert.equal(authQr.headers.get('content-type'), 'image/png');

    // 4. Unsafe javascript: URLs rejected on QR codes and Menu Buttons
    const badQr = await fetch(`${baseUrl}/api/admin/qr-codes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieA,
        'X-CSRF-Token': dataA.csrfToken,
      },
      body: JSON.stringify({ label: 'XSS QR', slug: 'xss-qr', destination: 'javascript:alert(1)' }),
    });
    assert.equal(badQr.status, 400);

    const badBtn = await fetch(`${baseUrl}/api/admin/menu-buttons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieA,
        'X-CSRF-Token': dataA.csrfToken,
      },
      body: JSON.stringify({ type: 'custom', label: 'XSS Btn', url: 'javascript:alert(1)' }),
    });
    assert.equal(badBtn.status, 400);

    // 5. Dish special_price_override = 0 is preserved cleanly
    const [cat] = await query('SELECT id FROM categories LIMIT 1');
    const dishRes = await fetch(`${baseUrl}/api/admin/dishes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieA,
        'X-CSRF-Token': dataA.csrfToken,
      },
      body: JSON.stringify({
        name: 'Zero Promo Test Dish',
        category_id: cat.id,
        price_type: 'single',
        base_price: 120,
        special_price_override: 0,
        scope: 'both',
      }),
    });
    assert.equal(dishRes.status, 200);
    const dishJson = await dishRes.json();
    const [savedDish] = await query('SELECT special_price, special_price_override FROM dishes WHERE id = $1', [dishJson.id]);
    assert.equal(savedDish.special_price, 0);
    assert.equal(savedDish.special_price_override, 0);
    await fetch(`${baseUrl}/api/admin/dishes/${dishJson.id}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
    });
    await fetch(`${baseUrl}/api/admin/dishes/${dishJson.id}/permanent`, {
      method: 'DELETE',
      headers: { Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
    });

    // 6. Dashboard numeric types + SEO page_name
    const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(dashRes.status, 200);
    const dash = await dashRes.json();
    assert.equal(typeof dash.menuHealth.specialMenuCount, 'number');

    const seoRes = await fetch(`${baseUrl}/api/admin/seo-pages`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(seoRes.status, 200);
    const seoPages = await seoRes.json();
    assert.ok(seoPages.length > 0 && typeof seoPages[0].page_name === 'string' && seoPages[0].page_name.length > 0);

    // 7. Public Contact inquiry form is retired (returns 404); legacy Admin Inquiries history & CRUD remain functional
    const retiredContactRes = await fetch(`${baseUrl}/api/public/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ananya',
        phone: '+91 9876543210',
        email: 'guest@example.com',
        message: 'Table booking for 4 at 8 PM',
      }),
    });
    assert.equal(retiredContactRes.status, 404, 'Removed /api/public/contact form route must no longer accept submissions');

    await query(
      'INSERT INTO contact_inquiries (id, name, phone, email, message, status, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [
        'inq_legacy_test_1',
        'Ananya',
        '+91 9876543210',
        'guest@example.com',
        'Legacy archived inquiry record',
        'new',
        new Date().toISOString(),
      ]
    );

    const inqRes = await fetch(`${baseUrl}/api/admin/inquiries`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(inqRes.status, 200);
    const inquiries = await inqRes.json();
    assert.equal(inquiries.length, 1);
    assert.equal(inquiries[0].id, 'inq_legacy_test_1');

    // 8. Legal API returns content_html
    const legalRes = await fetch(`${baseUrl}/api/public/legal/privacy-policy`);
    assert.equal(legalRes.status, 200);
    const legalData = await legalRes.json();
    assert.ok(typeof legalData.content_html === 'string' && legalData.content_html.length > 0);

    // 8b. Dashboard invalid date rejection + Today IST range
    const badDashRes = await fetch(`${baseUrl}/api/admin/dashboard?range=Custom&from=not-a-date`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(badDashRes.status, 400);

    const todayDashRes = await fetch(`${baseUrl}/api/admin/dashboard?range=Today`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(todayDashRes.status, 200);
    const todayDash = await todayDashRes.json();
    assert.equal(todayDash.reviews.averageStars, '0.0', 'Empty review stars should report 0.0, not 5.0');

    // 8c. Partial PUT /reviews/options/:id toggle must preserve label and return 200
    const optListRes = await fetch(`${baseUrl}/api/admin/reviews/options`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(optListRes.status, 200);
    const optList = await optListRes.json();
    assert.ok(Array.isArray(optList) && optList.length >= 4);
    const firstOptId = optList[0].id;
    const hideOptRes = await fetch(`${baseUrl}/api/admin/reviews/options/${firstOptId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({ is_visible: false }),
    });
    assert.equal(hideOptRes.status, 200);
    const showOptRes = await fetch(`${baseUrl}/api/admin/reviews/options/${firstOptId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({ is_visible: true }),
    });
    assert.equal(showOptRes.status, 200);

    // 8d. Reject negative settings markup via Zod validation
    const badSettingsRes = await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({ special_markup_percent: -10 }),
    });
    assert.equal(badSettingsRes.status, 400);

    // 8e. Block javascript: XSS URLs on gallery & menu video endpoints
    const badGalleryRes = await fetch(`${baseUrl}/api/admin/gallery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({ url: 'javascript:alert(1)', alt_text: 'XSS test', category: 'food' }),
    });
    assert.equal(badGalleryRes.status, 400);

    const badMenuVideoRes = await fetch(`${baseUrl}/api/admin/menus/main`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({ video_url: 'javascript:alert(1)' }),
    });
    assert.equal(badMenuVideoRes.status, 400);

    // 8f. QR codes list returns numeric aggregated scanCount & recommended stand templates
    const qrListRes = await fetch(`${baseUrl}/api/admin/qr-codes`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(qrListRes.status, 200);
    const qrList = await qrListRes.json();
    assert.ok(Array.isArray(qrList) && qrList.length >= 3);
    assert.equal(typeof qrList[0].scanCount, 'number');

    const menuQrItem = qrList.find((q) => q.id === 'menu');
    const specialQrItem = qrList.find((q) => q.id === 'special');
    const reviewQrItem = qrList.find((q) => q.id === 'review');
    assert.equal(menuQrItem?.recommendedTemplate, 'menu');
    assert.equal(specialQrItem?.recommendedTemplate, 'menu');
    assert.equal(reviewQrItem?.recommendedTemplate, 'review');

    // 8g. Custom orange designed QR + Stand SVG/PDF downloads
    const menuStandSvgRes = await fetch(`${baseUrl}/api/admin/qr-codes/menu/download?format=stand-svg`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(menuStandSvgRes.status, 200);
    assert.ok(menuStandSvgRes.headers.get('content-type')?.includes('image/svg+xml'));
    const menuStandSvgText = await menuStandSvgRes.text();
    assert.ok(menuStandSvgText.includes('id="amol-styled-qr"') && menuStandSvgText.includes('#F76E06'));

    const reviewStandSvgRes = await fetch(`${baseUrl}/api/admin/qr-codes/review/download?format=stand-svg`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(reviewStandSvgRes.status, 200);
    const reviewStandSvgText = await reviewStandSvgRes.text();
    assert.ok(reviewStandSvgText.includes('id="amol-styled-qr"') && reviewStandSvgText.includes('amolStandQrGrad_review'));

    const menuStandPdfRes = await fetch(`${baseUrl}/api/admin/qr-codes/menu/download?format=stand-pdf`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(menuStandPdfRes.status, 200);
    assert.equal(menuStandPdfRes.headers.get('content-type'), 'application/pdf');
    const menuPdfBytes = Buffer.from(await menuStandPdfRes.arrayBuffer());
    assert.ok(menuPdfBytes.subarray(0, 5).toString() === '%PDF-' && menuPdfBytes.length > 50000);

    const reviewPdfRes = await fetch(`${baseUrl}/api/admin/qr-codes/review/download?format=pdf`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(reviewPdfRes.status, 200);
    const reviewPdfBytes = Buffer.from(await reviewPdfRes.arrayBuffer());
    assert.ok(reviewPdfBytes.subarray(0, 5).toString() === '%PDF-' && reviewPdfBytes.length > 50000);
    const adminCsp = reviewPdfRes.headers.get('content-security-policy') || '';
    assert.ok(adminCsp.includes('blob:'), 'Admin CSP must allow blob: URLs for stand preview and PNG rasterization');

    // 8h. Editable Website Content sections (home_showcase, pure_veg_banner, about_hero, about_story)
    const unauthSitePut = await fetch(`${baseUrl}/api/admin/site-content/home_showcase`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ heading: 'Hacked' }),
    });
    assert.equal(unauthSitePut.status, 401, 'Unauthenticated site-content update must be rejected');

    const signWebsiteRes = await fetch(`${baseUrl}/api/admin/cloudinary-sign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({ folder: 'amol-veg-resto/website', resourceType: 'image' }),
    });
    assert.equal(signWebsiteRes.status, 200, 'Cloudinary sign endpoint must allow amol-veg-resto/website');

    const badShowcaseRes = await fetch(`${baseUrl}/api/admin/site-content/home_showcase`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({
        badge: 'Dine-In',
        heading: 'Test Showcase',
        buttonText: 'Gallery',
        buttonLink: 'javascript:alert(1)',
        items: [],
      }),
    });
    assert.equal(badShowcaseRes.status, 400, 'Unsafe buttonLink protocol must be rejected on home_showcase');

    const badHeroIntervalRes = await fetch(`${baseUrl}/api/admin/site-content/about_hero`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({ intervalMs: 250, slides: [] }),
    });
    assert.equal(badHeroIntervalRes.status, 400, 'Out-of-range slider interval must be rejected');

    const emptyShowcasePut = await fetch(`${baseUrl}/api/admin/site-content/home_showcase`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({
        badge: 'Custom Badge',
        heading: 'Custom Showcase Heading',
        subtext: 'Custom subtext',
        buttonText: 'Explore Photos',
        buttonLink: '/gallery',
        items: [],
      }),
    });
    assert.equal(emptyShowcasePut.status, 200);

    const customBannerPut = await fetch(`${baseUrl}/api/admin/site-content/pure_veg_banner`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({
        eyebrow: 'Heritage Dining',
        headingLine1: 'Pure Veg Dining',
        headingLine2Prefix: 'in',
        headingHighlight: 'Solapur',
        description: 'Custom banner description',
        buttonText: 'Explore Menu',
        buttonLink: '/menu/',
        fallbackImageUrl: '/images/hero-dish-card.jpg',
        images: [
          {
            id: 'pv-test-1',
            url: '/images/hero-dish-card.jpg',
            public_id: 'amol-veg-resto/website/pv_test_ref_1',
            alt_text: 'Custom slide 1',
          },
          {
            id: 'pv-test-2',
            url: '/images/hero-storefront.jpg',
            public_id: null,
            alt_text: 'Custom slide 2',
          },
        ],
      }),
    });
    assert.equal(customBannerPut.status, 200);

    const customStoryPut = await fetch(`${baseUrl}/api/admin/site-content/about_story`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({
        eyebrow: 'Story Eyebrow',
        headingPrefix: 'Our',
        headingHighlight: 'Journey',
        narrative: 'Custom story narrative for testing.',
        quote: 'Always fresh.',
        author: 'Amol',
        authorRole: 'Founder',
        image_url: '',
        image_public_id: null,
        alt_text: 'Story alt',
        fallbackImageUrl: '/images/hero-dish-card.jpg',
      }),
    });
    assert.equal(customStoryPut.status, 200);

    const badNavExplorePut = await fetch(`${baseUrl}/api/admin/site-content/nav_explore`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({
        badgeLeft: 'Pure Veg',
        heading: 'Explore Card',
        buttonText: 'Explore',
        buttonLink: 'javascript:alert(1)',
      }),
    });
    assert.equal(badNavExplorePut.status, 400, 'Unsafe buttonLink protocol must be rejected on nav_explore');

    const customNavExplorePut = await fetch(`${baseUrl}/api/admin/site-content/nav_explore`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({
        badgeLeft: 'Pure Veg Kitchen',
        badgeRight: 'Solapur Classic',
        image_url: '/images/hero-storefront.jpg',
        image_public_id: 'amol-veg-resto/website/nav_explore_ref_1',
        alt_text: 'Updated spotlight alt',
        fallbackImageUrl: '/images/hero-dish-card.jpg',
        heading: 'Custom Family Dining',
        address: 'Karnik Nagar Road, Solapur',
        buttonText: 'Browse Menu',
        buttonLink: '/menu/',
        phone: '+91 98230 11223',
      }),
    });
    assert.equal(customNavExplorePut.status, 200);

    const publicSiteRes = await fetch(`${baseUrl}/api/public/site`);
    assert.equal(publicSiteRes.status, 200);
    const publicSiteJson = await publicSiteRes.json();
    assert.equal(publicSiteJson.content.home_showcase.heading, 'Custom Showcase Heading');
    assert.deepEqual(publicSiteJson.content.home_showcase.items, [], 'Empty showcase items array must stay empty');
    assert.equal(publicSiteJson.content.pure_veg_banner.images.length, 2);
    assert.equal(publicSiteJson.content.about_hero.slides.length, 3, 'Pre-seeded 3 branch slides must be present');
    assert.equal(publicSiteJson.content.about_story.image_url, '', 'Cleared story image preserves empty string so UI renders fallback');
    assert.equal(publicSiteJson.content.nav_explore.heading, 'Custom Family Dining');
    assert.equal(publicSiteJson.content.nav_explore.buttonText, 'Browse Menu');

    const { getReferencedPublicIds } = await import('../server/services/mediaService.js');
    const refIds = await getReferencedPublicIds([
      'amol-veg-resto/website/pv_test_ref_1',
      'amol-veg-resto/website/nav_explore_ref_1',
      'amol-veg-resto/website/unreferenced_999',
    ]);
    assert.ok(refIds.has('amol-veg-resto/website/pv_test_ref_1'), 'mediaService must detect public_ids stored inside site_content JSON');
    assert.ok(refIds.has('amol-veg-resto/website/nav_explore_ref_1'), 'mediaService must detect nav_explore public_ids');
    assert.ok(!refIds.has('amol-veg-resto/website/unreferenced_999'));

    // Restore clean defaults for downstream tests
    const webCfg = await import('../websiteContent.config.js');
    for (const [k, def] of [
      ['home_showcase', webCfg.DEFAULT_HOME_SHOWCASE],
      ['pure_veg_banner', webCfg.DEFAULT_PURE_VEG_BANNER],
      ['about_story', webCfg.DEFAULT_ABOUT_STORY],
      ['nav_explore', webCfg.DEFAULT_NAV_EXPLORE],
    ]) {
      const restoreRes = await fetch(`${baseUrl}/api/admin/site-content/${k}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
        body: JSON.stringify(def),
      });
      assert.equal(restoreRes.status, 200);
    }

    const resolveInqRes = await fetch(`${baseUrl}/api/admin/inquiries/${inquiries[0].id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': dataA.csrfToken },
      body: JSON.stringify({ status: 'resolved' }),
    });
    assert.equal(resolveInqRes.status, 200);

    // 9. Password change validates input and invalidates other active sessions (Session B)
    const credUpdate = await fetch(`${baseUrl}/api/admin/auth/credentials`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieA,
        'X-CSRF-Token': dataA.csrfToken,
      },
      body: JSON.stringify({
        currentPassword: process.env.ADMIN_INITIAL_PASSWORD,
        newPassword: 'NewUpdatedPassword@2026',
      }),
    });
    assert.equal(credUpdate.status, 200);

    const checkSessionB = await fetch(`${baseUrl}/api/admin/auth/me`, {
      headers: { Cookie: cookieB },
    });
    assert.equal(checkSessionB.status, 401, 'Other admin sessions must be invalidated on password update');

    const checkSessionA = await fetch(`${baseUrl}/api/admin/auth/me`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(checkSessionA.status, 200, 'Current updater session stays valid');
  });

  it('verifies generated HTML shells contain no TODO placeholders or unescaped script tokens', () => {
    const rootHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
    assert.ok(!rootHtml.includes('GOOGLE_SEARCH_CONSOLE_VERIFICATION_TOKEN'));
    assert.ok(!rootHtml.includes('BING_WEBMASTER_VERIFICATION_TOKEN'));

    const menuHtml = fs.readFileSync(path.resolve('public/menu/index.html'), 'utf8');
    assert.ok(menuHtml.includes('escapeHtml('), 'Menu template must include escapeHtml XSS guard');
    assert.ok(menuHtml.includes('escapeHtml(cat)'), 'Menu category headings must be escaped');

    const vercelConfig = fs.readFileSync(path.resolve('vercel.json'), 'utf8');
    assert.ok(vercelConfig.includes('"/faq"'), 'Vercel config must include /faq SPA rewrite');
  });

  it('extracts human-readable errors from Vercel object error payloads without [object Object]', async () => {
    const esbuild = await import('esbuild');
    const bundled = await esbuild.build({
      entryPoints: [path.resolve('src/admin/adminApi.ts')],
      bundle: true,
      write: false,
      format: 'esm',
    });
    const modUrl = `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`;
    const {
      extractErrorMessage,
      ADMIN_IMAGE_ACCEPT,
      isAllowedAdminImageFile,
      toWebSafeCloudinaryUrl,
    } = await import(modUrl);

    assert.equal(
      extractErrorMessage({ error: { code: 'FUNCTION_INVOCATION_FAILED', message: 'A server error has occurred' } }),
      'A server error has occurred (FUNCTION_INVOCATION_FAILED)'
    );
    assert.equal(extractErrorMessage({ error: 'Invalid email or password.' }), 'Invalid email or password.');
    assert.equal(extractErrorMessage({ message: 'Gateway timeout' }), 'Gateway timeout');
    assert.ok(!extractErrorMessage({ error: { code: 'ERR' } }).includes('[object Object]'));

    // HEIC / HEIF support across accept filter, MIME quirks, and web-safe delivery URL normalization
    assert.ok(ADMIN_IMAGE_ACCEPT.includes('image/heic') && ADMIN_IMAGE_ACCEPT.includes('.heic'));
    assert.ok(ADMIN_IMAGE_ACCEPT.includes('image/heif') && ADMIN_IMAGE_ACCEPT.includes('.heif'));
    assert.equal(isAllowedAdminImageFile({ name: 'IMG_001.HEIC', type: 'image/heic' }), true);
    assert.equal(isAllowedAdminImageFile({ name: 'IMG_002.heif', type: 'image/heif' }), true);
    assert.equal(isAllowedAdminImageFile({ name: 'IMG_003.heic', type: '' }), true);
    assert.equal(isAllowedAdminImageFile({ name: 'IMG_004.heic', type: 'application/octet-stream' }), true);
    assert.equal(isAllowedAdminImageFile({ name: 'notes.txt', type: 'text/plain' }), false);
    assert.equal(isAllowedAdminImageFile({ name: 'doc.pdf', type: 'application/pdf' }), false);

    assert.equal(
      toWebSafeCloudinaryUrl('https://res.cloudinary.com/dl7ysqefj/image/upload/v1796/amol-veg-resto/website/shot.HEIC'),
      'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796/amol-veg-resto/website/shot.webp'
    );
    assert.equal(
      toWebSafeCloudinaryUrl('https://res.cloudinary.com/dl7ysqefj/image/upload/v1796/amol-veg-resto/website/shot.heif?v=1'),
      'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796/amol-veg-resto/website/shot.webp?v=1'
    );

    const netBundle = await esbuild.build({
      entryPoints: [path.resolve('src/utils/network.ts')],
      bundle: true,
      write: false,
      format: 'esm',
    });
    const netUrl = `data:text/javascript;base64,${Buffer.from(netBundle.outputFiles[0].text).toString('base64')}`;
    const { optimizeImageUrl } = await import(netUrl);

    assert.equal(
      optimizeImageUrl('https://res.cloudinary.com/dl7ysqefj/image/upload/v1796/amol-veg-resto/website/hero.webp', null),
      'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796/amol-veg-resto/website/hero.webp',
      'Passing null optimizeWidth must keep full original Cloudinary resolution'
    );
    assert.equal(
      optimizeImageUrl('https://res.cloudinary.com/dl7ysqefj/image/upload/v1796/amol-veg-resto/website/hero.heic', null),
      'https://res.cloudinary.com/dl7ysqefj/image/upload/f_auto,q_auto:best/v1796/amol-veg-resto/website/hero.heic',
      'Raw HEIC URL with null optimizeWidth still adds f_auto without width downscaling'
    );
  });

  it('counts genuine QR scans only and ignores admin tests, HEAD requests, prefetches, and bots/previewers', async () => {
    const { count: beforeCount } = (
      await query("SELECT COUNT(*) as count FROM scans WHERE qr_id = 'menu'")
    )[0];

    const nonScanRequests = [
      {
        label: 'Admin Test query (?test=1)',
        url: `${baseUrl}/qr/menu?test=1`,
        options: {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
          },
        },
      },
      {
        label: 'HTTP HEAD probe',
        url: `${baseUrl}/qr/menu`,
        options: {
          method: 'HEAD',
          redirect: 'manual',
          headers: {
            'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
          },
        },
      },
      {
        label: 'Browser prefetch header',
        url: `${baseUrl}/qr/menu`,
        options: {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
            'Sec-Purpose': 'prefetch',
          },
        },
      },
      {
        label: 'Non-document programmatic fetch',
        url: `${baseUrl}/qr/menu`,
        options: {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
            'Sec-Fetch-Dest': 'empty',
          },
        },
      },
      {
        label: 'Admin referer click',
        url: `${baseUrl}/qr/menu`,
        options: {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
            Referer: 'http://localhost:5173/admin/qr-codes',
          },
        },
      },
      {
        label: 'WhatsApp link previewer',
        url: `${baseUrl}/qr/menu`,
        options: {
          method: 'GET',
          redirect: 'manual',
          headers: { 'User-Agent': 'WhatsApp/2.23.20.0 A' },
        },
      },
      {
        label: 'Search crawler (Googlebot)',
        url: `${baseUrl}/qr/menu`,
        options: {
          method: 'GET',
          redirect: 'manual',
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' },
        },
      },
      {
        label: 'CLI tool (curl)',
        url: `${baseUrl}/qr/menu`,
        options: {
          method: 'GET',
          redirect: 'manual',
          headers: { 'User-Agent': 'curl/8.7.1' },
        },
      },
      {
        label: 'Default Node fetch UA',
        url: `${baseUrl}/qr/menu`,
        options: {
          method: 'GET',
          redirect: 'manual',
        },
      },
    ];

    for (const tc of nonScanRequests) {
      const res = await fetch(tc.url, tc.options);
      await res.arrayBuffer();
      assert.equal(res.status, 302, `${tc.label} should still return 302 redirect`);
    }

    await new Promise((r) => setTimeout(r, 150));
    const { count: midCount } = (
      await query("SELECT COUNT(*) as count FROM scans WHERE qr_id = 'menu'")
    )[0];
    assert.equal(Number(midCount), Number(beforeCount), 'Non-scan requests must NOT increment scan count');

    const genuineRes = await fetch(`${baseUrl}/qr/menu`, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
        'Sec-Fetch-Dest': 'document',
      },
    });
    await genuineRes.arrayBuffer();
    assert.equal(genuineRes.status, 302, 'Genuine QR scan should return 302 redirect');
    assert.equal(genuineRes.headers.get('location'), '/menu/');

    await new Promise((r) => setTimeout(r, 150));
    const { count: afterCount } = (
      await query("SELECT COUNT(*) as count FROM scans WHERE qr_id = 'menu'")
    )[0];
    assert.equal(Number(afterCount), Number(beforeCount) + 1, 'Genuine mobile QR scan must increment scan count by 1');
  });

  it('fails fast in production without DATABASE_URL unless ALLOW_EPHEMERAL_SQLITE is set, and runs api/index.js cleanly when opted in', async () => {
    const { execFileSync } = await import('node:child_process');
    const vercelTestDir = fs.mkdtempSync(path.join(os.tmpdir(), 'amol-vercel-sim-'));
    try {
      const failFastScript = `
        import assert from 'node:assert/strict';
        import app, { dbReadyPromise } from './server/index.js';
        await dbReadyPromise;
        const srv = app.listen(0, '127.0.0.1');
        await new Promise((r) => srv.once('listening', r));
        const port = srv.address().port;
        try {
          const healthRes = await fetch('http://127.0.0.1:' + port + '/api/health');
          assert.equal(healthRes.status, 503, 'Production runtime without DATABASE_URL must report 503 degraded instead of opening ephemeral SQLite');
          const body = await healthRes.json();
          assert.equal(body.storage, 'unavailable');
        } finally {
          srv.close();
          const { closeDb } = await import('./server/db/connection.js');
          await closeDb();
        }
      `;
      execFileSync(process.execPath, ['--input-type=module', '-e', failFastScript], {
        cwd: process.cwd(),
        env: {
          ...process.env,
          VERCEL: '1',
          NODE_ENV: 'production',
          DATABASE_URL: '',
          SQLITE_DB_PATH: '',
          ALLOW_EPHEMERAL_SQLITE: '',
          TEMP: vercelTestDir,
          TMP: vercelTestDir,
          TMPDIR: vercelTestDir,
          ALLOWED_ORIGIN: 'https://amolvegresto.in',
          SITE_URL: 'https://amolvegresto.in',
        },
        stdio: 'pipe',
      });

      const script = `
        import assert from 'node:assert/strict';
        import http from 'node:http';
        import app, { dbReadyPromise } from './server/index.js';
        import apiHandler, { app as apiApp } from './api/index.js';
        assert.equal(typeof apiHandler, 'function');
        assert.equal(apiApp, app);
        await dbReadyPromise;
        const srv = http.createServer(apiHandler);
        srv.listen(0, '127.0.0.1');
        await new Promise((r) => srv.once('listening', r));
        const port = srv.address().port;
        try {
          const loginRes = await fetch('http://127.0.0.1:' + port + '/api/admin/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Host: 'amol-preview.vercel.app',
              Origin: 'https://amol-preview.vercel.app',
              'X-Forwarded-Host': 'amol-preview.vercel.app',
              'X-Forwarded-Proto': 'https'
            },
            body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_INITIAL_PASSWORD })
          });
          assert.equal(loginRes.status, 200);
          const body = await loginRes.json();
          assert.equal(body.success, true);
          assert.ok(body.csrfToken);
          assert.equal(loginRes.headers.get('access-control-allow-origin'), 'https://amol-preview.vercel.app');

          const setCookie = loginRes.headers.get('set-cookie') || '';
          const sessionCookie = setCookie.split(';')[0];
          assert.ok(sessionCookie.includes('amol_admin_session='));

          const dashRes = await fetch('http://127.0.0.1:' + port + '/api/admin/dashboard?range=7D', {
            headers: {
              Cookie: sessionCookie,
              Host: 'amol-preview.vercel.app',
              'X-Forwarded-Host': 'amol-preview.vercel.app',
              'X-Forwarded-Proto': 'https'
            }
          });
          assert.equal(dashRes.status, 200);
          const dashBody = await dashRes.json();
          assert.ok(dashBody.kpis && dashBody.menuHealth);

          // Verify Remember Me sets persistent 30-day Max-Age while unchecked omits Max-Age
          const rememberLogin = await fetch('http://127.0.0.1:' + port + '/api/admin/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Host: 'amol-preview.vercel.app',
              Origin: 'https://amol-preview.vercel.app',
              'X-Forwarded-Host': 'amol-preview.vercel.app',
              'X-Forwarded-Proto': 'https'
            },
            body: JSON.stringify({
              email: process.env.ADMIN_EMAIL,
              password: process.env.ADMIN_INITIAL_PASSWORD,
              rememberMe: true,
            })
          });
          assert.equal(rememberLogin.status, 200);
          const rememberCookie = rememberLogin.headers.get('set-cookie') || '';
          assert.ok(/Max-Age=2592000/i.test(rememberCookie), 'Expected 30-day Max-Age cookie when rememberMe is true');
          assert.equal(/Max-Age=/i.test(setCookie), false, 'Expected session cookie without Max-Age when rememberMe is omitted/false');
        } finally {
          srv.close();
          const { closeDb } = await import('./server/db/connection.js');
          await closeDb();
        }
      `;
      execFileSync(process.execPath, ['--input-type=module', '-e', script], {
        cwd: process.cwd(),
        env: {
          ...process.env,
          VERCEL: '1',
          NODE_ENV: 'production',
          DATABASE_URL: '',
          SQLITE_DB_PATH: '',
          ALLOW_EPHEMERAL_SQLITE: '1',
          TEMP: vercelTestDir,
          TMP: vercelTestDir,
          TMPDIR: vercelTestDir,
          ALLOWED_ORIGIN: 'https://amolvegresto.in',
          SITE_URL: 'https://amolvegresto.in',
          ADMIN_EMAIL: 'verceltest@amolvegresto.in',
          ADMIN_INITIAL_PASSWORD: 'VercelTestPassword@2026',
        },
        stdio: 'pipe',
      });
    } finally {
      fs.rmSync(vercelTestDir, { recursive: true, force: true });
    }
  });

  it('F1–F15 Regression: media refcounting, QR burst 302s, no default password, post-auth cache wipe, SQL analytics & retention, full backup, shared AI quota, CSPs, and integrity', async () => {
    // Helper: retry once if an idle pooled socket resets immediately after execFileSync blocks event loop
    const safeFetch = async (url, options) => {
      try {
        return await fetch(url, options);
      } catch (err) {
        if (err?.cause?.code === 'ECONNRESET') {
          return await fetch(url, options);
        }
        throw err;
      }
    };

    // Helper: log in with current updated owner password ('NewUpdatedPassword@2026' set in earlier session test)
    const loginRes = await safeFetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.ADMIN_EMAIL,
        password: 'NewUpdatedPassword@2026',
      }),
    });
    assert.equal(loginRes.status, 200);
    const cookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];
    const { csrfToken } = await loginRes.json();
    const authHeaders = { 'Content-Type': 'application/json', Cookie: cookie, 'X-CSRF-Token': csrfToken };

    // F1: Reference-counted Cloudinary asset deletion (duplicate dish must not wipe original photo)
    const { getReferencedPublicIds, deleteUnreferencedAssets } = await import('../server/services/mediaService.js');
    const sharedPublicId = 'amol-veg-resto/dishes/shared-paneer-tikka-test';
    const [cat] = await query('SELECT id FROM categories ORDER BY sort_order ASC LIMIT 1');
    const createDishRes = await fetch(`${baseUrl}/api/admin/dishes`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        category_id: cat.id,
        name: 'Regression Paneer Test Dish',
        description: 'Testing reference counted media deletion',
        price_type: 'single',
        base_price: 220,
        images: [{ url: 'https://res.cloudinary.com/dl7ysqefj/image/upload/shared-paneer.jpg', public_id: sharedPublicId }],
      }),
    });
    assert.equal(createDishRes.status, 200);
    const createdDish = await createDishRes.json();

    const dupRes = await fetch(`${baseUrl}/api/admin/dishes/${createdDish.id}/duplicate`, {
      method: 'POST',
      headers: authHeaders,
    });
    assert.equal(dupRes.status, 200);
    const duplicatedDish = await dupRes.json();

    const refsBeforeDelete = await getReferencedPublicIds([sharedPublicId]);
    assert.ok(refsBeforeDelete.has(sharedPublicId));

    const deletedSpyCalls = [];
    const blockedDelete = await deleteUnreferencedAssets([sharedPublicId], 'image', async (id) => {
      deletedSpyCalls.push(id);
      return true;
    });
    assert.equal(blockedDelete.length, 0);
    assert.equal(deletedSpyCalls.length, 0, 'Referenced public_id must not be deleted');

    const softDelDup = await fetch(`${baseUrl}/api/admin/dishes/${duplicatedDish.newId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(softDelDup.status, 200);
    const permDelDup = await fetch(`${baseUrl}/api/admin/dishes/${duplicatedDish.newId}/permanent`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(permDelDup.status, 200);

    const origImgs = await query('SELECT public_id FROM dish_images WHERE dish_id = $1', [createdDish.id]);
    assert.equal(origImgs.length, 1);
    assert.equal(origImgs[0].public_id, sharedPublicId, 'Original dish image row must stay intact after duplicate deletion');

    await fetch(`${baseUrl}/api/admin/dishes/${createdDish.id}`, { method: 'DELETE', headers: authHeaders });
    await fetch(`${baseUrl}/api/admin/dishes/${createdDish.id}/permanent`, { method: 'DELETE', headers: authHeaders });

    await deleteUnreferencedAssets([sharedPublicId], 'image', async (id) => {
      deletedSpyCalls.push(id);
      return true;
    });
    assert.deepEqual(deletedSpyCalls, [sharedPublicId], 'Asset is deleted only after zero DB references remain');

    // F2: QR bursts never 429 on redirect; telemetry stops logging past QR_SCANS_PER_MIN (30)
    const { count: scansBeforeBurst } = (await query("SELECT COUNT(*) AS count FROM scans WHERE qr_id = 'menu'"))[0];
    const burstPromises = Array.from({ length: 40 }, () =>
      fetch(`${baseUrl}/q/menu`, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36',
          'Sec-Fetch-Dest': 'document',
        },
      }).then(async (r) => {
        await r.arrayBuffer();
        return { status: r.status, location: r.headers.get('location') };
      })
    );
    const burstResults = await Promise.all(burstPromises);
    assert.ok(burstResults.every((r) => r.status === 302 && r.location === '/menu/'), 'All 40 burst QR requests must return 302');
    await new Promise((r) => setTimeout(r, 200));
    const { count: scansAfterBurst } = (await query("SELECT COUNT(*) AS count FROM scans WHERE qr_id = 'menu'"))[0];
    const burstDelta = Number(scansAfterBurst) - Number(scansBeforeBurst);
    assert.ok(burstDelta > 0 && burstDelta <= 30, `Scan logging capped at <=30 during burst (got ${burstDelta})`);

    // F3: Ephemeral production mode does NOT fall back to hardcoded Admin@nirvanaa26 password
    const { execFileSync } = await import('node:child_process');
    const ephemeralNoPassDir = fs.mkdtempSync(path.join(os.tmpdir(), 'amol-f3-test-'));
    try {
      const f3Script = `
        import assert from 'node:assert/strict';
        const { env } = await import('./server/config/env.js');
        assert.equal(env.adminInitialPassword, '');
        assert.ok(!JSON.stringify(env).includes('Admin@nirvanaa26'));
        const { runMigrations } = await import('./server/db/migrations.js');
        const { seedDatabase } = await import('./server/db/seed.js');
        const { closeDb } = await import('./server/db/connection.js');
        await runMigrations();
        await assert.rejects(() => seedDatabase({ skipMigrations: true }), /ADMIN_INITIAL_PASSWORD/);
        await closeDb();
      `;
      execFileSync(process.execPath, ['--input-type=module', '-e', f3Script], {
        cwd: process.cwd(),
        env: {
          ...process.env,
          NODE_ENV: 'production',
          DATABASE_URL: '',
          ALLOW_EPHEMERAL_SQLITE: '1',
          SQLITE_DB_PATH: path.join(ephemeralNoPassDir, 'empty.db'),
          ADMIN_INITIAL_PASSWORD: '',
          ADMIN_EMAIL: 'no-fallback@amolvegresto.in',
        },
        stdio: 'pipe',
      });
    } finally {
      fs.rmSync(ephemeralNoPassDir, { recursive: true, force: true });
    }

    // F4: Public cache cannot be invalidated by unauthenticated / failed requests
    const { getCached } = await import('../server/lib/publicCache.js');
    const warmSiteRes = await fetch(`${baseUrl}/api/public/site`);
    assert.equal(warmSiteRes.status, 200);
    assert.ok(getCached('site_content'), 'Public cache must be warm after /api/public/site');

    await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: 'WrongPassword!123' }),
    });
    await fetch(`${baseUrl}/api/admin/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'UnauthCat' }),
    });
    assert.ok(getCached('site_content'), 'Unauthenticated or failed requests must leave public cache warm');

    const fail404Del = await fetch(`${baseUrl}/api/admin/categories/non-existent-category-id`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(fail404Del.status, 404);
    assert.ok(getCached('site_content'), '404 mutation must not clear public cache');

    const createCatRes = await fetch(`${baseUrl}/api/admin/categories`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Cache Invalidation Test Cat' }),
    });
    assert.equal(createCatRes.status, 200);
    const createdCat = await createCatRes.json();
    assert.equal(getCached('site_content'), null, 'Authenticated 2xx mutation must invalidate public cache');
    await fetch(`${baseUrl}/api/admin/categories/${createdCat.id}`, { method: 'DELETE', headers: authHeaders });

    // F5: URL-encoded beacon review events, optionIds validation, and bounded rate limiter
    const formEventRes = await fetch(`${baseUrl}/api/public/review-events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ type: 'submitted', stars: '5', optionIds: 'opt-1,opt-2' }).toString(),
    });
    assert.equal(formEventRes.status, 200);

    const oversizeOptionRes = await fetch(`${baseUrl}/api/public/review-events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'started', stars: 5, optionIds: ['a'.repeat(65)] }),
    });
    assert.equal(oversizeOptionRes.status, 400);

    const { checkReviewEventsRateLimit, checkAiRateLimit } = await import('../server/middleware/rateLimiter.js');
    for (let i = 0; i < 30; i++) {
      assert.equal(checkReviewEventsRateLimit('198.51.100.42'), true);
    }
    assert.equal(checkReviewEventsRateLimit('198.51.100.42'), false, '31st review event must be rate-limited');

    // F6: SQL analytics aggregation + 150 cap + 400-day retention pruning
    const { aggregateScanAnalytics, pruneAnalytics } = await import('../server/services/analyticsService.js');
    const staleDate = new Date(Date.now() - 405 * 24 * 60 * 60 * 1000).toISOString();
    const freshDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    await query(
      `INSERT INTO scans (id, qr_id, device_type, os, browser, ip_hash, created_at)
       VALUES ('scan-stale-f6', 'menu', 'Android', 'Android', 'Chrome', 'f6stale', $1)`,
      [staleDate]
    );
    await query(
      `INSERT INTO scans (id, qr_id, device_type, os, browser, ip_hash, created_at)
       VALUES ('scan-fresh-f6', 'special', 'iOS', 'iOS', 'Safari', 'f6fresh', $1)`,
      [freshDate]
    );

    const dashRes = await fetch(`${baseUrl}/api/admin/dashboard?range=all`, {
      headers: { Cookie: cookie },
    });
    assert.equal(dashRes.status, 200);
    const dashData = await dashRes.json();
    assert.ok(dashData.scansList.length <= 150, 'Dashboard scansList must never exceed 150 rows');

    const sqlAgg = await aggregateScanAnalytics({ startDate: new Date(0).toISOString() });
    const peakSum = sqlAgg.peakHours.reduce((sum, h) => sum + h.total, 0);
    assert.ok(
      sqlAgg.totalRangeScans >= 2 &&
        Array.isArray(sqlAgg.peakHours) &&
        sqlAgg.peakHours.length === 24 &&
        peakSum === sqlAgg.totalRangeScans
    );

    await pruneAnalytics();
    const staleLeft = await query("SELECT id FROM scans WHERE id = 'scan-stale-f6'");
    const freshLeft = await query("SELECT id FROM scans WHERE id = 'scan-fresh-f6'");
    assert.equal(staleLeft.length, 0, 'Scans older than 400 days must be pruned');
    assert.equal(freshLeft.length, 1, 'Recent scans must be preserved after retention prune');
    await query("DELETE FROM scans WHERE id = 'scan-fresh-f6'");

    // F8: Complete backup payload & includeAnalytics=false opt-out & clean CSV column projection
    const fullBackupRes = await fetch(`${baseUrl}/api/admin/export/content`, { headers: { Cookie: cookie } });
    assert.equal(fullBackupRes.status, 200);
    const fullBackup = await fullBackupRes.json();
    for (const key of ['meta', 'settings', 'menus', 'menuButtons', 'qrCodes', 'reviewSettings', 'contactInquiries', 'trashedDishes', 'ingredients', 'scans', 'reviewEvents']) {
      assert.ok(key in fullBackup, `Full backup must include ${key}`);
    }
    assert.equal(fullBackup.meta.secretsExcluded, true);
    assert.ok(!('owner' in fullBackup) && !('sessions' in fullBackup) && !('login_attempts' in fullBackup));

    const optOutBackupRes = await fetch(`${baseUrl}/api/admin/export/content?includeAnalytics=false`, {
      headers: { Cookie: cookie },
    });
    const optOutBackup = await optOutBackupRes.json();
    assert.equal(optOutBackup.meta.analyticsIncluded, false);
    assert.ok(!('scans' in optOutBackup) && !('reviewEvents' in optOutBackup));

    const { exportReviewsCsv } = await import('../server/services/exportService.js');
    const scansCsv = await exportScansCsv({});
    const reviewsCsv = await exportReviewsCsv({});
    assert.ok(!scansCsv.split('\n')[0].toLowerCase().includes('ip_hash'));
    assert.ok(!reviewsCsv.split('\n')[0].toLowerCase().includes('ip_hash'));

    // F11: Contextual FAQPage builder & clean index.html
    const rootIndex = fs.readFileSync(path.resolve('index.html'), 'utf8');
    assert.ok(!rootIndex.includes('"FAQPage"'), 'Root index.html must not embed global FAQPage schema');
    assert.ok(!rootIndex.includes('onload="this.media='), 'index.html must not contain inline onload script handlers');
    const esbuild = await import('esbuild');
    const sdBundle = await esbuild.build({
      entryPoints: [path.resolve('src/lib/structuredData.ts')],
      bundle: true,
      write: false,
      format: 'esm',
    });
    const sdUrl = `data:text/javascript;base64,${Buffer.from(sdBundle.outputFiles[0].text).toString('base64')}`;
    const { buildFaqJsonLd } = await import(sdUrl);
    const faqSchema = buildFaqJsonLd([{ question: 'Pure veg?', answer: 'Yes, 100%.' }]);
    assert.equal(faqSchema['@type'], 'FAQPage');
    assert.equal(faqSchema.mainEntity[0]['@type'], 'Question');

    // F12: Shared DB-backed AI rate limit (counts persist & do not inflate on rejected retries)
    const { env } = await import('../server/config/env.js');
    const testAiIp = '198.51.100.88';
    for (let i = 0; i < env.rateLimitPerMin; i++) {
      const r = await checkAiRateLimit(testAiIp);
      assert.equal(r.allowed, true);
    }
    const denied1 = await checkAiRateLimit(testAiIp);
    const denied2 = await checkAiRateLimit(testAiIp);
    assert.equal(denied1.allowed, false);
    assert.equal(denied2.allowed, false);
    const [aiUsageRow] = await query('SELECT minute_count, day_count FROM ai_usage ORDER BY minute_start DESC LIMIT 1');
    assert.equal(Number(aiUsageRow.minute_count), env.rateLimitPerMin, 'Blocked retries must not inflate ai_usage count past limit');
    await query('DELETE FROM ai_usage');

    // F14: Route-scoped security headers (CSP_PUBLIC, CSP_ADMIN, CSP_MENU & X-Frame-Options: DENY)
    assert.equal(warmSiteRes.headers.get('x-frame-options'), 'DENY');
    assert.equal(warmSiteRes.headers.get('x-xss-protection'), null);
    assert.equal(warmSiteRes.headers.get('content-security-policy-report-only'), null);
    const pubCsp = warmSiteRes.headers.get('content-security-policy') || '';
    const scriptDirective = pubCsp.split(';').find((d) => d.trim().startsWith('script-src')) || '';
    assert.ok(!scriptDirective.includes('unsafe-inline'), 'Public API CSP script-src must not allow unsafe-inline');

    const { securityHeadersMiddleware } = await import('../server/middleware/securityHeaders.js');
    const captureHeaders = (reqPath) => {
      const headers = {};
      securityHeadersMiddleware({ path: reqPath }, { setHeader: (k, v) => (headers[k.toLowerCase()] = v) }, () => {});
      return headers;
    };
    const hAdmin = captureHeaders('/admin/menus');
    const hMenu = captureHeaders('/menu/');
    assert.ok(!hAdmin['content-security-policy'].includes("script-src 'self' 'unsafe-inline'"));
    assert.ok(hAdmin['content-security-policy-report-only'].includes('require-trusted-types-for'));
    assert.ok(hMenu['content-security-policy'].includes('script-src') && hMenu['content-security-policy'].includes('unsafe-inline'));

    // F15: Catalog integrity validation, trashed timestamp preservation & safe JSON fallback
    const { parseJsonArray } = await import('../server/lib/json.js');
    assert.deepEqual(parseJsonArray('{broken-json', ['safe']), ['safe']);

    const catF15Res = await fetch(`${baseUrl}/api/admin/categories`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Integrity Category Test' }),
    });
    assert.equal(catF15Res.status, 200);
    const catF15 = await catF15Res.json();

    const dishF15Res = await fetch(`${baseUrl}/api/admin/dishes`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        category_id: catF15.id,
        name: 'Integrity Trashed Dish Test',
        price_type: 'single',
        base_price: 150,
      }),
    });
    assert.equal(dishF15Res.status, 200);
    const dishF15 = await dishF15Res.json();

    const dishF15ActiveRes = await fetch(`${baseUrl}/api/admin/dishes`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        category_id: catF15.id,
        name: 'Integrity Active Dish Test',
        price_type: 'single',
        base_price: 180,
      }),
    });
    assert.equal(dishF15ActiveRes.status, 200);
    const dishF15Active = await dishF15ActiveRes.json();

    const badCatUpdate = await fetch(`${baseUrl}/api/admin/dishes/${dishF15.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ category_id: 'category-does-not-exist' }),
    });
    assert.equal(badCatUpdate.status, 400, 'PUT /dishes/:id must reject unknown category_id with 400');

    // Soft-delete dishF15 with fixed older timestamp, then delete its category with deleteDishes=true
    const fixedTrashTs = '2025-01-01T00:00:00.000Z';
    await query('UPDATE dishes SET deleted_at = $1 WHERE id = $2', [fixedTrashTs, dishF15.id]);
    const delCatRes = await fetch(`${baseUrl}/api/admin/categories/${catF15.id}?deleteDishes=true`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delCatRes.status, 200);
    const [trashedRow] = await query('SELECT deleted_at FROM dishes WHERE id = $1', [dishF15.id]);
    const [nowTrashedRow] = await query('SELECT deleted_at FROM dishes WHERE id = $1', [dishF15Active.id]);
    assert.equal(trashedRow.deleted_at, fixedTrashTs, 'Category delete must preserve existing trashed dish timestamps');
    assert.ok(nowTrashedRow.deleted_at && nowTrashedRow.deleted_at !== fixedTrashTs, 'Active sibling dish should be soft-deleted');
    await fetch(`${baseUrl}/api/admin/dishes/${dishF15.id}/permanent`, { method: 'DELETE', headers: authHeaders });
    await fetch(`${baseUrl}/api/admin/dishes/${dishF15Active.id}/permanent`, { method: 'DELETE', headers: authHeaders });

    // Edge CDN caching headers & AI humanization prompt verification
    const pubMenuRes = await fetch(`${baseUrl}/api/public/menu/main`);
    assert.equal(pubMenuRes.status, 200);
    const pubMenuCache = pubMenuRes.headers.get('cache-control') || '';
    assert.ok(pubMenuCache.includes('s-maxage=5') && pubMenuCache.includes('stale-while-revalidate=15'));

    const pubButtonsRes = await fetch(`${baseUrl}/api/public/menu-buttons`);
    assert.equal(pubButtonsRes.status, 200);
    const pubButtonsCache = pubButtonsRes.headers.get('cache-control') || '';
    assert.ok(pubButtonsCache.includes('s-maxage=180') && pubButtonsCache.includes('stale-while-revalidate=86400'));
    assert.ok(getCached('menu_buttons'), 'menu_buttons should warm server cache');

    const { buildSystemPrompt, buildUserPrompt, postProcessReviewText } = await import('../server/services/aiService.js');
    const sysPrompt = buildSystemPrompt();
    assert.ok(sysPrompt.includes('WITHOUT copying chip labels verbatim'));
    assert.ok(sysPrompt.includes('contractions'));
    assert.equal(postProcessReviewText('**"Tasty food** and fast service!"'), 'Tasty food and fast service!');
    const userPrompt = buildUserPrompt({ stars: 5, optionLabels: ['Food taste'], seed: 42 });
    assert.ok(userPrompt.includes('aspects: Food taste'));

    // Dec 7 Client Update: Master ingredients, custom ingredient creation, dish ingredients, 22 categories, and imageless menu cards/modal
    const ingListRes = await fetch(`${baseUrl}/api/admin/ingredients`, { headers: { Cookie: cookie } });
    assert.equal(ingListRes.status, 200);
    const ingList = await ingListRes.json();
    assert.equal(ingList.length, 150, '150 master ingredients must be seeded');

    const createIngRes = await fetch(`${baseUrl}/api/admin/ingredients`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Truffle Butter Oil', group_name: 'Dairy & Cheese' }),
    });
    assert.equal(createIngRes.status, 201);
    const createdIngJson = await createIngRes.json();
    assert.equal(createdIngJson.ingredient.name, 'Truffle Butter Oil');
    assert.equal(Number(createdIngJson.ingredient.is_custom), 1);

    const dupIngRes = await fetch(`${baseUrl}/api/admin/ingredients`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: '  truffle butter oil  ', group_name: 'Dairy & Cheese' }),
    });
    assert.equal(dupIngRes.status, 200);
    const dupIngJson = await dupIngRes.json();
    assert.equal(dupIngJson.duplicate, true);

    const createCatV2Res = await fetch(`${baseUrl}/api/admin/categories`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Test 22 Category',
        image_url: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1/amol-veg-resto/categories/amol-v2-pizza.png',
        image_public_id: 'amol-veg-resto/categories/test-temp-cat',
        visible: true,
      }),
    });
    assert.equal(createCatV2Res.status, 200);
    const createdCatV2 = await createCatV2Res.json();

    const createDishV2Res = await fetch(`${baseUrl}/api/admin/dishes`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        category_id: createdCatV2.id,
        name: 'Ingredients Test Pizza',
        price_type: 'single',
        base_price: 220,
        show_image: 1,
        ingredients: ['Pizza base', 'Mozzarella cheese', 'Truffle Butter Oil'],
        ingredient_note: 'Stone-baked crust brushed with truffle oil.',
        tags: ['veg', 'Overloaded Cheese', 'Crunchy'],
      }),
    });
    assert.equal(createDishV2Res.status, 200);
    const createdDishV2 = await createDishV2Res.json();

    const pubMenuV2Res = await fetch(`${baseUrl}/api/public/menu/main`);
    assert.equal(pubMenuV2Res.status, 200);
    const pubMenuV2 = await pubMenuV2Res.json();
    assert.equal(pubMenuV2.dish_images_mode, 'off', 'Public menu must default dish_images_mode to off');
    const foundCatV2 = pubMenuV2.categories.find((c) => c.id === createdCatV2.id);
    const foundDishV2 = pubMenuV2.dishes.find((d) => d.id === createdDishV2.id);
    assert.ok(foundCatV2?.image_url?.includes('amol-v2-pizza.png'), 'Public menu category must include Cloudinary image_url');
    assert.equal(Number(foundDishV2?.show_image), 1);
    assert.deepEqual(foundDishV2?.ingredients, ['Pizza base', 'Mozzarella cheese', 'Truffle Butter Oil']);
    assert.equal(foundDishV2?.ingredient_note, 'Stone-baked crust brushed with truffle oil.');

    // Option A Mode Toggle: 'off' -> 'selected' -> 'all' -> 'off' + bulk set_show_image
    const modeSelRes = await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ dish_images_mode: 'selected' }),
    });
    assert.equal(modeSelRes.status, 200);
    const pubMenuSelected = await (await fetch(`${baseUrl}/api/public/menu/main`)).json();
    assert.equal(pubMenuSelected.dish_images_mode, 'selected');

    const bulkImgOffRes = await fetch(`${baseUrl}/api/admin/dishes/bulk`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ action: 'set_show_image', dishIds: [createdDishV2.id], value: false }),
    });
    assert.equal(bulkImgOffRes.status, 200);
    const pubMenuBulkOff = await (await fetch(`${baseUrl}/api/public/menu/main`)).json();
    const updatedDishV2 = pubMenuBulkOff.dishes.find((d) => d.id === createdDishV2.id);
    assert.equal(Number(updatedDishV2?.show_image), 0);

    await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ dish_images_mode: 'off' }),
    });

    // 10b. Verify Master Tags CRUD, gravy_type, main_ingredient, spice_level sync & public /menu filters
    const tagsRes = await fetch(`${baseUrl}/api/admin/tags`, { headers: authHeaders });
    assert.equal(tagsRes.status, 200);
    const tagList = await tagsRes.json();
    assert.ok(Array.isArray(tagList) && tagList.some((t) => t.name === 'Sweet') && tagList.some((t) => t.name === 'Crunchy'));

    const customTagRes = await fetch(`${baseUrl}/api/admin/tags`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Chef Filter Special' }),
    });
    assert.equal(customTagRes.status, 201);
    const createdTagJson = await customTagRes.json();
    assert.equal(createdTagJson.tag.name, 'Chef Filter Special');

    const attrDishRes = await fetch(`${baseUrl}/api/admin/dishes`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        category_id: createdCatV2.id,
        name: 'Smoked Paneer Masala Filter Test',
        price_type: 'single',
        base_price: 260,
        gravy_type: 'gravy',
        spice_level: 'spicy',
        main_ingredient: 'Paneer',
        ingredients: ['Paneer', 'Tomato', 'Onion'],
        tags: ['Chef Filter Special'],
      }),
    });
    assert.equal(attrDishRes.status, 200);
    const createdAttrDish = await attrDishRes.json();

    const pubAttrRes = await fetch(`${baseUrl}/api/public/menu/main`);
    assert.equal(pubAttrRes.status, 200);
    const pubAttrMenu = await pubAttrRes.json();
    const foundAttrDish = pubAttrMenu.dishes.find((d) => d.id === createdAttrDish.id);
    assert.equal(foundAttrDish?.gravy_type, 'gravy');
    assert.equal(foundAttrDish?.spice_level, 'spicy');
    assert.equal(foundAttrDish?.main_ingredient, 'Paneer');
    assert.ok(foundAttrDish?.tags?.includes('Spicy'), 'Spicy spice_level must sync Spicy tag automatically');
    assert.ok(foundAttrDish?.tags?.includes('Chef Filter Special'), 'Custom tag must persist on dish');
    assert.ok(pubAttrMenu.master_tags?.some((t) => t.name === 'Chef Filter Special'), 'Custom tag must appear in public master_tags');

    await fetch(`${baseUrl}/api/admin/dishes/${createdAttrDish.id}`, { method: 'DELETE', headers: authHeaders });
    await fetch(`${baseUrl}/api/admin/dishes/${createdAttrDish.id}/permanent`, { method: 'DELETE', headers: authHeaders });
    const delCustomTagRes = await fetch(`${baseUrl}/api/admin/tags/${createdTagJson.tag.id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delCustomTagRes.status, 200);
    const delBuiltInTagRes = await fetch(`${baseUrl}/api/admin/tags/${tagList[0].id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delBuiltInTagRes.status, 400);

    await fetch(`${baseUrl}/api/admin/dishes/${createdDishV2.id}`, { method: 'DELETE', headers: authHeaders });
    await fetch(`${baseUrl}/api/admin/dishes/${createdDishV2.id}/permanent`, { method: 'DELETE', headers: authHeaders });
    await fetch(`${baseUrl}/api/admin/categories/${createdCatV2.id}`, { method: 'DELETE', headers: authHeaders });
    const delCustomIngRes = await fetch(`${baseUrl}/api/admin/ingredients/${createdIngJson.ingredient.id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delCustomIngRes.status, 200);
    const delMasterIngRes = await fetch(`${baseUrl}/api/admin/ingredients/${ingList[0].id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delMasterIngRes.status, 400);

    const menuDataRaw = JSON.parse(fs.readFileSync(path.resolve('public/menu/restaurant_menu_data.json'), 'utf8'));
    assert.equal(menuDataRaw.categories.length, 24, 'Menu JSON must have 24 sections');
    assert.equal(menuDataRaw.dishes.length, 273, 'Menu JSON must have 273 dishes');
    const jsonCatIds = new Set(menuDataRaw.categories.map((c) => c.id));
    const jsonDishIds = new Set(menuDataRaw.dishes.map((d) => d.id));
    assert.equal(jsonCatIds.size, 24, 'Every category ID must be unique');
    assert.equal(jsonDishIds.size, 273, 'Every dish ID must be unique (no duplicates)');
    assert.ok(menuDataRaw.dishes.every((d) => jsonCatIds.has(d.category_id)), 'Every dish must belong to a valid category');
    assert.equal(menuDataRaw.categories[0]?.id, 'grill-sandwich', 'Section #1 must be Grill Sandwich');
    assert.equal(menuDataRaw.categories[23]?.id, 'ice-cream', 'Section #24 must be Ice Cream');
    const validTabGroups = new Set(['main_course', 'starters', 'fast_food']);
    assert.ok(menuDataRaw.categories.every((c) => validTabGroups.has(c.group_id)), 'Every category must belong to exactly one main tab');

    const countByCat = (catId) => menuDataRaw.dishes.filter((d) => d.category_id === catId);
    assert.equal(countByCat('grill-sandwich').length, 8, 'Grill Sandwich must contain 8 dishes');
    assert.equal(countByCat('french-fries').length, 3, 'French Fries must contain 3 dishes');
    assert.equal(countByCat('cold-coffee').length, 4, 'Cold Coffee must contain 4 dishes');
    assert.equal(countByCat('brownie').length, 1, 'Brownie must contain 1 dish');
    assert.equal(countByCat('pizza').length, 7, 'Pizza must contain 7 dishes');
    assert.equal(countByCat('burger').length, 7, 'Burger must contain 7 dishes');
    assert.equal(countByCat('milk-shake').length, 8, 'Milk Shake must contain 8 dishes');
    assert.equal(countByCat('starter').length, 17, 'Starter must contain 17 dishes');
    assert.equal(countByCat('paneer-starter').length, 16, 'Paneer Starter must contain 16 dishes');
    assert.equal(countByCat('chinese').length, 22, 'Chinese must contain 22 dishes');
    assert.equal(countByCat('tandoori').length, 7, 'Tandoori must contain 7 dishes');
    assert.equal(countByCat('soup').length, 8, 'Soup must contain 8 dishes');
    assert.equal(countByCat('chinese-rice').length, 13, 'Chinese Rice must contain 13 dishes');
    assert.equal(countByCat('noodles').length, 9, 'Noodles must contain 9 dishes');
    assert.equal(countByCat('main-course').length, 29, 'Main Course must contain 29 dishes');
    assert.equal(countByCat('panjabi-dishes').length, 35, 'Panjabi Dishes must contain 35 dishes');
    assert.equal(countByCat('paneer-main-course').length, 22, 'Paneer Main Course must contain 22 dishes');
    assert.equal(countByCat('kaju-special').length, 8, 'Kaju Special must contain 8 dishes');
    assert.equal(countByCat('amol-special-dishes').length, 14, 'Amol Special Dishes must contain 14 dishes');
    assert.equal(countByCat('rice').length, 12, 'Rice must contain 12 dishes');
    assert.equal(countByCat('raita').length, 3, 'Raita must contain 3 dishes');
    assert.equal(countByCat('bhartiya-roti').length, 2, 'Bhartiya Roti must contain 2 dishes');
    assert.equal(countByCat('tandoori-roti').length, 14, 'Tandoori Roti must contain 14 dishes');
    assert.equal(countByCat('ice-cream').length, 4, 'Ice Cream must contain 4 dishes');

    for (const cat of menuDataRaw.categories) {
      const catNames = countByCat(cat.id).map((d) => d.name);
      const sortedNames = [...catNames].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
      assert.deepEqual(catNames, sortedNames, `Dishes in ${cat.name} must be sorted alphabetically`);
    }

    const placeholderCats = new Set(['cold-coffee', 'milk-shake', 'rice', 'bhartiya-roti']);
    assert.ok(menuDataRaw.categories.every((c) => (placeholderCats.has(c.id) ? c.image_url === '/images/dish-placeholder.svg' : String(c.image_url || '').includes('cloudinary.com'))));
    assert.ok(menuDataRaw.dishes.every((d) => Array.isArray(d.ingredients) && d.ingredients.length > 0));
    assert.ok(menuDataRaw.dishes.every((d) => typeof d.gravy_type === 'string' && typeof d.main_ingredient === 'string' && d.main_ingredient.length > 0));

    // Verify seeded API / DB contains all 24 categories & 273 dishes cleanly (after cleanup)
    const cleanPubRes = await fetch(`${baseUrl}/api/public/menu/main`);
    assert.equal(cleanPubRes.status, 200);
    const cleanPubMenu = await cleanPubRes.json();
    assert.equal(cleanPubMenu.categories.length, 24, 'Seeded public menu API must return 24 sections');
    assert.equal(cleanPubMenu.dishes.length, 273, 'Seeded public menu API must return 273 dishes');
    assert.ok(cleanPubMenu.menu_disclaimer.includes('A/C 10% extra charge'));
    assert.ok(cleanPubMenu.menu_disclaimer.includes('All items made in refined oil'));
    assert.equal(cleanPubMenu.dish_custom_order_saved, false, 'Default dish ordering must start in alphabetical mode');
    assert.ok(cleanPubMenu.categories.every((c) => validTabGroups.has(c.group_id)), 'Every public API category must include a valid group_id');
    assert.equal(cleanPubMenu.categories.find((c) => c.id === 'cold-coffee')?.group_id, 'fast_food');
    assert.equal(cleanPubMenu.categories.find((c) => c.id === 'starter')?.group_id, 'starters');
    assert.equal(cleanPubMenu.categories.find((c) => c.id === 'raita')?.group_id, 'main_course');
    assert.equal(cleanPubMenu.categories.find((c) => c.id === 'chinese-rice')?.group_id, 'starters');
    assert.equal(cleanPubMenu.categories.find((c) => c.id === 'rice')?.group_id, 'main_course');
    assert.equal(cleanPubMenu.categories.find((c) => c.id === 'tandoori-roti')?.group_id, 'main_course');
    const dbExtraGravy = cleanPubMenu.dishes.find((d) => d.name === 'Extra Gravy');
    assert.equal(dbExtraGravy?.price, 90);
    const dbColdCoffeeNames = cleanPubMenu.dishes.filter((d) => d.category_id === 'cold-coffee').map((d) => d.name);
    assert.deepEqual(
      dbColdCoffeeNames,
      [...dbColdCoffeeNames].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })),
      'Public API must return dishes sorted alphabetically when custom dish order is not saved'
    );
    assert.deepEqual(
      cleanPubMenu.menu_tabs_order,
      ['main_course', 'starters', 'fast_food', 'all'],
      'Default menu_tabs_order must preserve Main Course -> Starter -> Fast Food -> All'
    );

    // Reject invalid group_id and verify group_id persistence in admin category CRUD
    const invalidGroupRes = await fetch(`${baseUrl}/api/admin/categories`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Bad Group Cat', group_id: 'invalid_tab' }),
    });
    assert.equal(invalidGroupRes.status, 400, 'Invalid category group_id must fail validation');

    const createGroupCatRes = await fetch(`${baseUrl}/api/admin/categories`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Test Tab Group Cat', group_id: 'fast_food' }),
    });
    assert.equal(createGroupCatRes.status, 200);
    const createdGroupCat = await createGroupCatRes.json();
    assert.equal(createdGroupCat.group_id, 'fast_food');

    const updateGroupCatRes = await fetch(`${baseUrl}/api/admin/categories/${createdGroupCat.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ group_id: 'starters' }),
    });
    assert.equal(updateGroupCatRes.status, 200);
    const updatedGroupCat = await updateGroupCatRes.json();
    assert.equal(updatedGroupCat.success, true);

    const adminCatsAfterUpdate = await (await fetch(`${baseUrl}/api/admin/categories`, { headers: authHeaders })).json();
    const persistedCat = adminCatsAfterUpdate.find((c) => c.id === createdGroupCat.id);
    assert.equal(persistedCat?.group_id, 'starters');

    const delGroupCatRes = await fetch(`${baseUrl}/api/admin/categories/${createdGroupCat.id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delGroupCatRes.status, 200);

    // Reject duplicate, missing, or unknown tab IDs
    for (const invalidOrder of [
      ['main_course', 'starters', 'fast_food'],
      ['main_course', 'starters', 'fast_food', 'fast_food'],
      ['all', 'fast_food', 'starters', 'desserts'],
    ]) {
      const invalidTabRes = await fetch(`${baseUrl}/api/admin/settings`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ menu_tabs_order: invalidOrder }),
      });
      assert.equal(invalidTabRes.status, 400, `Invalid menu_tabs_order ${JSON.stringify(invalidOrder)} must fail validation`);
    }

    // Reorder tabs -> immediately reflected in both /main and /special public endpoints
    const customTabOrder = ['all', 'fast_food', 'starters', 'main_course'];
    const saveTabOrderRes = await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ menu_tabs_order: customTabOrder }),
    });
    assert.equal(saveTabOrderRes.status, 200);
    const mainReordered = await (await fetch(`${baseUrl}/api/public/menu/main`)).json();
    const specialReordered = await (await fetch(`${baseUrl}/api/public/menu/special`)).json();
    assert.deepEqual(mainReordered.menu_tabs_order, customTabOrder);
    assert.deepEqual(specialReordered.menu_tabs_order, customTabOrder);

    // Reset tab order back to default
    const resetTabRes = await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ menu_tabs_order: ['main_course', 'starters', 'fast_food', 'all'] }),
    });
    assert.equal(resetTabRes.status, 200);
    const mainReset = await (await fetch(`${baseUrl}/api/public/menu/main`)).json();
    assert.deepEqual(mainReset.menu_tabs_order, ['main_course', 'starters', 'fast_food', 'all']);

    // Dynamic Custom Menu Tabs CRUD: Create -> Assign Categories -> Edit -> Reorder -> Delete w/ Reassign -> Remove/Re-add All -> Reset
    const adminTabsInit = await (await fetch(`${baseUrl}/api/admin/menu-tabs`, { headers: authHeaders })).json();
    assert.equal(adminTabsInit.tabs.length, 4);

    const createTabRes = await fetch(`${baseUrl}/api/admin/menu-tabs`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        label: 'Desserts & Drinks',
        description: 'Cold beverages, shakes and ice cream',
        icon: 'icecream',
        kind: 'group',
        category_ids: ['cold-coffee', 'ice-cream'],
      }),
    });
    assert.equal(createTabRes.status, 201, 'POST /api/admin/menu-tabs must create a new custom tab');
    const createdTabBody = await createTabRes.json();
    const customTabId = createdTabBody.tab.id;
    assert.equal(customTabId, 'desserts_drinks');
    assert.equal(createdTabBody.tabs.length, 5);

    // Public endpoints reflect new custom tab + reassigned categories immediately
    const pubAfterCreate = await (await fetch(`${baseUrl}/api/public/menu/main`)).json();
    const specialAfterCreate = await (await fetch(`${baseUrl}/api/public/menu/special`)).json();
    assert.ok(pubAfterCreate.menu_tabs.some((t) => t.id === customTabId && t.label === 'Desserts & Drinks' && t.icon === 'icecream'));
    assert.ok(specialAfterCreate.menu_tabs.some((t) => t.id === customTabId));
    assert.equal(pubAfterCreate.categories.find((c) => c.id === 'cold-coffee')?.group_id, customTabId);
    assert.equal(pubAfterCreate.categories.find((c) => c.id === 'ice-cream')?.group_id, customTabId);

    // Reject duplicate tab label
    const dupTabRes = await fetch(`${baseUrl}/api/admin/menu-tabs`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ label: 'desserts & drinks', icon: 'coffee', kind: 'group' }),
    });
    assert.equal(dupTabRes.status, 400);

    // Edit tab label, icon, and category assignment
    const editTabRes = await fetch(`${baseUrl}/api/admin/menu-tabs/${customTabId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        label: 'Desserts',
        icon: 'sparkles',
        category_ids: ['cold-coffee', 'ice-cream', 'brownie'],
      }),
    });
    assert.equal(editTabRes.status, 200);
    const pubAfterEdit = await (await fetch(`${baseUrl}/api/public/menu/main`)).json();
    const editedPubTab = pubAfterEdit.menu_tabs.find((t) => t.id === customTabId);
    assert.equal(editedPubTab?.label, 'Desserts');
    assert.equal(editedPubTab?.icon, 'sparkles');
    assert.equal(pubAfterEdit.categories.find((c) => c.id === 'brownie')?.group_id, customTabId);

    // Reorder including custom tab #1
    const fiveTabOrder = [customTabId, 'main_course', 'starters', 'fast_food', 'all'];
    const reorderFiveRes = await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ menu_tabs_order: fiveTabOrder }),
    });
    assert.equal(reorderFiveRes.status, 200);
    const pubAfterReorder = await (await fetch(`${baseUrl}/api/public/menu/main`)).json();
    assert.deepEqual(pubAfterReorder.menu_tabs_order, fiveTabOrder);
    assert.equal(pubAfterReorder.menu_tabs[0]?.id, customTabId);

    // Deleting tab with categories requires reassignToTabId
    const delNoReassignRes = await fetch(`${baseUrl}/api/admin/menu-tabs/${customTabId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delNoReassignRes.status, 400);
    const delNoReassignJson = await delNoReassignRes.json();
    assert.equal(delNoReassignJson.requiresChoice, true);
    assert.equal(delNoReassignJson.categoryCount, 3);

    // Deleting tab with reassignToTabId=fast_food moves categories back and removes tab live
    const delWithReassignRes = await fetch(
      `${baseUrl}/api/admin/menu-tabs/${customTabId}?reassignToTabId=fast_food`,
      { method: 'DELETE', headers: authHeaders }
    );
    assert.equal(delWithReassignRes.status, 200);
    const pubAfterDel = await (await fetch(`${baseUrl}/api/public/menu/main`)).json();
    assert.ok(!pubAfterDel.menu_tabs.some((t) => t.id === customTabId));
    assert.equal(pubAfterDel.categories.find((c) => c.id === 'cold-coffee')?.group_id, 'fast_food');
    assert.equal(pubAfterDel.categories.find((c) => c.id === 'brownie')?.group_id, 'fast_food');

    // Removing and re-adding the "All" tab works seamlessly
    const delAllRes = await fetch(`${baseUrl}/api/admin/menu-tabs/all`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delAllRes.status, 200);
    const pubWithoutAll = await (await fetch(`${baseUrl}/api/public/menu/main`)).json();
    assert.ok(!pubWithoutAll.menu_tabs.some((t) => t.id === 'all' || t.kind === 'all'));

    const addAllBackRes = await fetch(`${baseUrl}/api/admin/menu-tabs`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ label: 'All Menu', icon: 'grid', kind: 'all' }),
    });
    assert.equal(addAllBackRes.status, 201);

    // Reset tabs to factory default
    const factoryResetRes = await fetch(`${baseUrl}/api/admin/menu-tabs/reset`, {
      method: 'POST',
      headers: authHeaders,
    });
    assert.equal(factoryResetRes.status, 200);
    const pubFactoryReset = await (await fetch(`${baseUrl}/api/public/menu/main`)).json();
    assert.deepEqual(pubFactoryReset.menu_tabs_order, ['main_course', 'starters', 'fast_food', 'all']);

    // Verify PUT /api/admin/dishes/:id happy path updates dish cleanly without ReferenceError
    const tempDishRes = await fetch(`${baseUrl}/api/admin/dishes`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Temp Dish Put Verify',
        category_id: 'main-course',
        price_type: 'single',
        base_price: 150,
        scope: 'both',
        is_available: 1,
      }),
    });
    assert.equal(tempDishRes.status, 200);
    const tempDishJson = await tempDishRes.json();
    const putDishRes = await fetch(`${baseUrl}/api/admin/dishes/${tempDishJson.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Temp Dish Put Updated',
        category_id: 'main-course',
        price_type: 'single',
        base_price: 175,
        scope: 'both',
        is_available: 0,
      }),
    });
    assert.equal(putDishRes.status, 200);
    const adminDishesAfterPut = await (await fetch(`${baseUrl}/api/admin/dishes`, { headers: authHeaders })).json();
    const updatedDishRow = adminDishesAfterPut.find((d) => d.id === tempDishJson.id);
    assert.equal(updatedDishRow?.name, 'Temp Dish Put Updated');
    assert.equal(updatedDishRow?.base_price, 175);
    assert.equal(updatedDishRow?.is_available, 0);
    await fetch(`${baseUrl}/api/admin/dishes/${tempDishJson.id}`, { method: 'DELETE', headers: authHeaders });
    await fetch(`${baseUrl}/api/admin/dishes/${tempDishJson.id}/permanent`, { method: 'DELETE', headers: authHeaders });

    const prerenderedHtml = fs.readFileSync(path.resolve('public/menu/index.html'), 'utf8');
    assert.ok(prerenderedHtml.includes('--ds-primary: #3A2118;'), 'Menu page must use Maroon-Brown primary token');
    assert.ok(prerenderedHtml.includes('--ds-accent: #F58220;'), 'Menu page must use Logo Orange accent token');
    assert.ok(prerenderedHtml.includes('id="filterToggleBtn"') && prerenderedHtml.includes('id="menuFilterPanel"'), 'Menu page must include filter trigger and multi-group filter panel');
    assert.ok(prerenderedHtml.includes('id="cat-group-grill-sandwich"'), 'Prerendered menu must include Grill Sandwich section');
    assert.ok(prerenderedHtml.includes('id="cat-group-panjabi-dishes"'), 'Prerendered menu must include Panjabi Dishes section');
    assert.ok(prerenderedHtml.includes('id="cat-group-bhartiya-roti"'), 'Prerendered menu must include Bhartiya Roti section');
    assert.ok(prerenderedHtml.includes('id="cat-group-tandoori-roti"'), 'Prerendered menu must include Tandoori Roti section');
    assert.ok(prerenderedHtml.includes('id="cat-group-raita"'), 'Prerendered menu must include Raita section');
    assert.ok(prerenderedHtml.includes('id="cat-group-chinese-rice"'), 'Prerendered menu must include Chinese Rice section');
    assert.ok(prerenderedHtml.includes('id="starter-chinese-group"'), 'Prerendered menu must include Chinese subgroup heading under Starter');
    assert.ok(prerenderedHtml.includes('A/C 10% extra charge'));
    assert.ok(prerenderedHtml.includes('All items made in refined oil'));
    assert.ok(prerenderedHtml.includes('id="modalIngredientsBox"'));
    assert.ok(!prerenderedHtml.includes('id="modalIngredientsCount"'), 'Ingredients count pill must not be rendered');
    assert.ok(prerenderedHtml.includes("let dishImagesMode = 'off'"), 'Default dish image mode must be off');
    assert.ok(prerenderedHtml.includes('id="modalMainImg"') && prerenderedHtml.includes('id="fullscreenImgViewer"'), 'Dynamic photo modal and lightbox markup must be available when toggled on');
    assert.ok(prerenderedHtml.includes('dish-text-card'));
    const dishCardsSection = prerenderedHtml.split('id="cat-group-')[1] || '';
    assert.ok(dishCardsSection.length > 0 && !dishCardsSection.includes('<img '), 'Dish cards in subcategories must remain imageless by default');
    assert.ok(prerenderedHtml.includes('/haptics.js'), 'Menu page must include shared /haptics.js helper');
    assert.ok(prerenderedHtml.includes('id="menuSoundToggleBtn"'), 'Menu header must include sound mute/unmute toggle');
    assert.ok(prerenderedHtml.includes("orientation.lock('landscape')"), 'Menu hero video must attempt landscape lock on fullscreen enter');
    assert.ok(prerenderedHtml.includes('webkitEnterFullscreen'), 'Menu hero video must fallback to native iOS video fullscreen');
    assert.ok(prerenderedHtml.includes('grid-template-columns: repeat(3, minmax(0, 1fr));') && prerenderedHtml.includes('flex-wrap: nowrap;'), 'Mobile menu must configure 3-column grid and non-wrapping category tabs');
    assert.ok(prerenderedHtml.includes('window.history.pushState') && prerenderedHtml.includes("window.addEventListener('popstate'") && prerenderedHtml.includes("history.scrollRestoration = 'manual'"), 'Menu page must wire category navigation to pushState, popstate, and manual scroll restoration');
    assert.ok(!/sakhar[\s-]*peth/i.test(prerenderedHtml), 'Menu page must not contain Sakhar Peth references');
    assert.ok(prerenderedHtml.includes('"addressLocality": "Solapur"'), 'Menu JSON-LD addressLocality must be Solapur');
  });

  it('validates rebuilt haptics & Web Audio helper (Android patterns, iOS Select/Success-only switch, Off-by-default MP3 preload, 60ms cooldown, reduced motion) and fast HeroScroll', async () => {
    const hapticsCode = fs.readFileSync(path.resolve('public/haptics.js'), 'utf8');
    const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
    const heroScrollTsx = fs.readFileSync(path.resolve('src/components/HeroScroll/HeroScroll.tsx'), 'utf8');

    assert.ok(indexHtml.includes('/haptics.js'), 'index.html must load /haptics.js');
    assert.ok(!/sakhar[\s-]*peth/i.test(indexHtml), 'index.html must not contain Sakhar Peth references');
    assert.ok(indexHtml.includes('"addressLocality": "Solapur"'), 'index.html JSON-LD addressLocality must be Solapur');
    assert.ok(indexHtml.includes('/hero-frames/ezgif-frame-001.webp'), 'index.html must preload frame 001 WebP');
    assert.ok(heroScrollTsx.includes('h-[225vh]'), 'HeroScroll container must restore smooth 225vh scroll distance');
    assert.ok(heroScrollTsx.includes('useSpring('), 'HeroScroll must use damped spring scrub smoothing');
    assert.ok(heroScrollTsx.includes('/ 0.92'), 'HeroScroll must spread 153-frame reveal smoothly across 92% scroll progress');
    assert.ok(heroScrollTsx.includes('const TOTAL_FRAMES = 153;') && heroScrollTsx.includes('.webp'), 'HeroScroll must target 153 WebP frames');

    const heroFramesDir = path.resolve('public/hero-frames');
    const heroFiles = fs.readdirSync(heroFramesDir).sort();
    assert.equal(heroFiles.length, 153, `Expected 153 frames in public/hero-frames, found ${heroFiles.length}`);
    assert.equal(heroFiles.filter((f) => f.endsWith('.jpg')).length, 0, 'No legacy .jpg frames may remain in public/hero-frames');
    for (let i = 1; i <= 153; i++) {
      const expected = `ezgif-frame-${String(i).padStart(3, '0')}.webp`;
      assert.ok(heroFiles.includes(expected), `Missing frame ${expected}`);
    }

    for (const mp3 of ['select.mp3', 'toggle.mp3', 'star.mp3', 'success.mp3']) {
      const p = path.resolve('public/sounds', mp3);
      assert.ok(fs.existsSync(p), `Missing sound file ${mp3}`);
      const size = fs.statSync(p).size;
      assert.ok(size > 500 && size < 30720, `Sound ${mp3} must be under 30KB (got ${size} bytes)`);
    }
    assert.ok(fs.existsSync(path.resolve('public/sounds/CREDITS.md')), 'Audio license credits file must exist');

    function loadHapticsMock({
      ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      platform = 'Win32',
      maxTouchPoints = 0,
      coarse = false,
      reducedMotion = false,
      hasVibrate = true,
      pathname = '/',
    } = {}) {
      let nowMs = 10000;
      const vibrateCalls = [];
      const fetchedUrls = [];
      const playedBuffers = [];
      let audioCtxCount = 0;
      const store = new Map();
      const createdElements = [];
      const labelClicks = [];
      const docListeners = {};

      function makeEl(tag) {
        const attrs = {};
        const children = [];
        const el = {
          tagName: tag.toUpperCase(),
          id: '',
          type: '',
          style: {},
          tabIndex: 0,
          disabled: false,
          children,
          setAttribute: (k, v) => { attrs[k] = String(v); },
          getAttribute: (k) => (attrs[k] !== undefined ? attrs[k] : null),
          appendChild: (c) => { children.push(c); return c; },
          addEventListener: () => {},
          click: () => {
            if (tag.toLowerCase() === 'label') labelClicks.push(attrs.for || el.id || 'label');
          },
        };
        createdElements.push(el);
        return el;
      }

      const mockDoc = {
        readyState: 'complete',
        body: {
          contains: (el) => createdElements.includes(el),
          appendChild: (el) => el,
        },
        createElement: makeEl,
        getElementById: (id) => createdElements.find((e) => e.id === id) || null,
        querySelectorAll: () => [],
        addEventListener: (ev, fn) => { docListeners[ev] = fn; },
      };

      function MockAudioContext() {
        audioCtxCount += 1;
        this.currentTime = 1.0;
        this.state = 'running';
        this.destination = {};
        this.resume = () => Promise.resolve();
        this.decodeAudioData = async (arr) => ({ mockDecodedBytes: arr.byteLength });
        this.createBufferSource = () => {
          const src = {
            buffer: null,
            playbackRate: { value: 1.0 },
            connect: () => {},
            start: () => {
              playedBuffers.push({
                url: src.buffer?.url || 'cached',
                rate: src.playbackRate.value,
                gain: src._gainVal,
              });
            },
          };
          src._linkGain = (g) => { src._gainVal = g; };
          return src;
        };
        this.createGain = () => {
          const node = {
            _val: 1,
            gain: { setValueAtTime: (v) => { node._val = v; } },
            connect: () => {},
          };
          return node;
        };
      }

      // Wrap createBufferSource + connect cleanly so playedBuffers records resolved URL & gain
      const origAudioCtx = MockAudioContext;
      function TrackedAudioContext() {
        origAudioCtx.call(this);
        this.decodeAudioData = async (arr) => ({ _url: arr._url || 'unknown' });
        this.createBufferSource = () => {
          const src = {
            buffer: null,
            playbackRate: { value: 1.0 },
            _connectedGain: null,
            connect: (dest) => { src._connectedGain = dest; },
            start: () => {
              playedBuffers.push({
                url: src.buffer?._url || 'unknown',
                rate: src.playbackRate.value,
                gain: src._connectedGain?._val ?? null,
              });
            },
          };
          return src;
        };
      }

      const MockDate = class extends Date {
        static now() { return nowMs; }
      };

      const sandbox = {
        window: null,
        globalThis: null,
        document: mockDoc,
        navigator: {
          userAgent: ua,
          platform,
          maxTouchPoints,
          vibrate: hasVibrate ? (pattern) => { vibrateCalls.push(pattern); return true; } : undefined,
        },
        location: { pathname, hash: '' },
        localStorage: {
          getItem: (k) => (store.has(k) ? store.get(k) : null),
          setItem: (k, v) => { store.set(k, String(v)); },
        },
        fetch: async (url) => {
          fetchedUrls.push(url);
          const ab = new ArrayBuffer(128);
          ab._url = url;
          return { ok: true, arrayBuffer: async () => ab };
        },
        matchMedia: (q) => ({
          matches: q.includes('prefers-reduced-motion') ? reducedMotion : q.includes('pointer: coarse') ? coarse : false,
        }),
        AudioContext: TrackedAudioContext,
        CustomEvent: class { constructor(name, opts) { this.type = name; this.detail = opts?.detail; } },
        Promise,
        Date: MockDate,
        addEventListener: () => {},
        dispatchEvent: () => {},
      };
      sandbox.window = sandbox;
      sandbox.globalThis = sandbox;
      vm.runInNewContext(hapticsCode, sandbox);
      return {
        api: sandbox.AmolHaptics,
        vibrateCalls,
        fetchedUrls,
        playedBuffers,
        labelClicks,
        createdElements,
        store,
        docListeners,
        getAudioCtxCount: () => audioCtxCount,
        advanceMs: (ms) => { nowMs += ms; },
      };
    }

    // 1. Desktop & Sound Off by default: zero global click hooks, zero haptics, zero audio download while muted
    const desktopMock = loadHapticsMock({ coarse: false, hasVibrate: true });
    assert.equal(desktopMock.api.isSoundEnabled(), false, 'UI sound must stay Off by default');
    assert.equal(desktopMock.docListeners.click, undefined, 'Global catch-all click listener must not exist');
    assert.equal(desktopMock.fetchedUrls.length, 0, 'Muted visitors must download 0 audio files');
    assert.equal(desktopMock.getAudioCtxCount(), 0);
    const deskRes = desktopMock.api.success();
    assert.equal(deskRes.haptics, false, 'Desktop must not trigger haptics');
    assert.equal(desktopMock.vibrateCalls.length, 0);

    // 2. Android patterns ([8], [10,30,12], [12,40,12,40,24]), 60ms cooldown & preloaded MP3 Web Audio
    const androidMock = loadHapticsMock({
      ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/126.0 Mobile Safari/537.36',
      coarse: true,
      maxTouchPoints: 5,
    });
    androidMock.api.select();
    assert.equal(androidMock.api.success().skipped, 'cooldown', 'Calls inside 60ms cooldown must be dropped');
    androidMock.advanceMs(70);
    androidMock.api.toggle();
    androidMock.advanceMs(70);
    androidMock.api.star(3);
    androidMock.advanceMs(70);
    androidMock.api.success();
    assert.equal(androidMock.vibrateCalls.length, 4);
    assert.deepEqual(Array.from(androidMock.vibrateCalls[0]), [8]);
    assert.deepEqual(Array.from(androidMock.vibrateCalls[1]), [10, 30, 12]);
    assert.deepEqual(Array.from(androidMock.vibrateCalls[2]), [12, 40, 12, 40, 24]);
    assert.deepEqual(Array.from(androidMock.vibrateCalls[3]), [12, 40, 12, 40, 24]);
    assert.equal(androidMock.fetchedUrls.length, 0, 'Muted Android session does not fetch MP3s');

    // Unmute triggers preload & capped Web Audio playback + rising star pitch
    androidMock.api.setSoundEnabled(true);
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(androidMock.store.get('amol_ui_sound'), '1');
    assert.equal(androidMock.fetchedUrls.length, 4, 'All 4 MP3s preload on unmute');
    androidMock.advanceMs(70);
    androidMock.api.select();
    androidMock.advanceMs(70);
    androidMock.api.star(1);
    androidMock.advanceMs(70);
    androidMock.api.star(5);
    assert.ok(androidMock.playedBuffers.length >= 3);
    assert.ok(androidMock.playedBuffers.every((p) => p.gain >= 0.25 && p.gain <= 0.35), 'Playback gain must stay capped in 0.25-0.35');
    const starPlays = androidMock.playedBuffers.filter((p) => p.url.includes('star.mp3'));
    assert.ok(starPlays.length === 2 && starPlays[1].rate > starPlays[0].rate, 'Star 5 pitch must rise higher than Star 1');

    // 3. iPhone Safari: single switch tick ONLY for Select and Success/Star (silent on Toggle)
    const iosMock = loadHapticsMock({
      ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
      platform: 'iPhone',
      maxTouchPoints: 5,
      coarse: true,
      hasVibrate: false,
    });
    assert.equal(iosMock.api.select().haptics, true, 'iPhone Select must trigger single switch tick');
    assert.equal(iosMock.labelClicks.length, 1);
    iosMock.advanceMs(70);
    assert.equal(iosMock.api.toggle().haptics, false, 'iPhone Toggle must NOT vibrate');
    assert.equal(iosMock.labelClicks.length, 1);
    iosMock.advanceMs(70);
    assert.equal(iosMock.api.success().haptics, true, 'iPhone Success must trigger single switch tick');
    assert.equal(iosMock.labelClicks.length, 2);

    // 4. prefers-reduced-motion disables both haptics and sound
    const reducedMock = loadHapticsMock({
      ua: 'Mozilla/5.0 (Linux; Android 14)',
      coarse: true,
      reducedMotion: true,
    });
    reducedMock.api.setSoundEnabled(true);
    const redRes = reducedMock.api.success();
    assert.equal(redRes.skipped, 'reduced-motion');
    assert.equal(reducedMock.vibrateCalls.length, 0);
    assert.equal(reducedMock.fetchedUrls.length, 0);
  });

  it('copies review synchronously before window.open and exposes clipboard failure fallback UI', () => {
    const reviewPageTsx = fs.readFileSync(path.resolve('src/pages/ReviewPage/ReviewPage.tsx'), 'utf8');
    const submitStart = reviewPageTsx.indexOf('const handleSubmit = async () => {');
    const submitEnd = reviewPageTsx.indexOf('const availableOptions:', submitStart);
    assert.ok(submitStart !== -1 && submitEnd > submitStart, 'ReviewPage must define handleSubmit');

    const submitBody = reviewPageTsx.slice(submitStart, submitEnd);
    const copyCallPos = submitBody.indexOf('startClipboardCopy(textToSubmit)');
    const openCallPos = submitBody.indexOf('window.open(reviewConfigData.googleReviewUrl');
    const hapticCallPos = submitBody.indexOf('window.AmolHaptics?.success()');

    assert.ok(copyCallPos !== -1, 'handleSubmit must call startClipboardCopy(textToSubmit)');
    assert.ok(openCallPos !== -1, 'handleSubmit must open Google Review URL');
    assert.ok(copyCallPos < openCallPos, 'Auto-copy must initiate before window.open() steals document focus');
    assert.ok(copyCallPos < hapticCallPos, 'Auto-copy must initiate before iOS haptics switch click');

    assert.ok(
      reviewPageTsx.includes("document.execCommand('copy')") &&
        reviewPageTsx.includes('navigator.clipboard?.writeText'),
      'Clipboard helper must combine synchronous execCommand copy with Async Clipboard API'
    );
    assert.ok(
      reviewPageTsx.includes('setCopyFailed') && reviewPageTsx.includes('Copy your review'),
      'Confirmation state must display an honest manual copy fallback when clipboard access is blocked'
    );
    assert.ok(
      reviewPageTsx.includes('btn-submit-review') && reviewPageTsx.includes('review-success-card'),
      'ReviewPage must preserve audit test selector hooks'
    );
  });
});
