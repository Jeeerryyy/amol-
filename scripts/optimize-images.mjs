import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const TARGET_FILES = [];

function walkWebp(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walkWebp(full);
    } else if (/\.(webp|jpg|jpeg|png)$/i.test(ent.name)) {
      TARGET_FILES.push(full);
    }
  }
}

walkWebp(path.resolve('public/images'));

const RULES = [
  {
    match: (p) => p.includes(`${path.sep}dishes${path.sep}`),
    maxDim: 640,
    quality: 0.80,
    minBytes: 48 * 1024,
  },
  {
    match: (p) => path.basename(p) === 'hero-storefront.jpg',
    maxDim: 1280,
    quality: 0.80,
    minBytes: 120 * 1024,
  },
  {
    match: (p) => path.basename(p) === 'solapur-map.jpg',
    maxDim: 960,
    quality: 0.78,
    minBytes: 100 * 1024,
  },
  {
    match: (p) => path.basename(p) === 'hero-feast-poster.webp',
    maxDim: 960,
    quality: 0.80,
    minBytes: 70 * 1024,
  },
  {
    match: (p) => path.basename(p).startsWith('cutout-') && p.endsWith('.webp'),
    maxDim: 640,
    quality: 0.80,
    minBytes: 60 * 1024,
  },
];

// Also optimize oversized brand logos safely
for (const extra of ['public/logo-96.png', 'public/logo-96.webp', 'public/logo-512.webp', 'public/logo.webp']) {
  const full = path.resolve(extra);
  if (fs.existsSync(full)) TARGET_FILES.push(full);
}

RULES.push(
  {
    match: (p) => path.basename(p) === 'logo-96.webp',
    maxDim: 192,
    quality: 0.82,
    minBytes: 16 * 1024,
  },
  {
    match: (p) => path.basename(p) === 'logo-96.png',
    maxDim: 192,
    quality: 0.88,
    minBytes: 25 * 1024,
  },
  {
    match: (p) => path.basename(p) === 'logo-512.webp',
    maxDim: 512,
    quality: 0.82,
    minBytes: 45 * 1024,
  },
  {
    match: (p) => path.basename(p) === 'logo.webp',
    maxDim: 512,
    quality: 0.82,
    minBytes: 80 * 1024,
  }
);

async function run() {
  const candidates = [];
  for (const filePath of TARGET_FILES) {
    const rule = RULES.find((r) => r.match(filePath));
    if (!rule) continue;
    const size = fs.statSync(filePath).size;
    if (size <= rule.minBytes) continue;
    candidates.push({ filePath, size, rule });
  }

  console.log(`Found ${candidates.length} candidate images to inspect/optimize...`);
  if (candidates.length === 0) return;

  const browser = await chromium.launch();
  const page = await browser.newPage();

  let optimizedCount = 0;
  let totalBefore = 0;
  let totalAfter = 0;

  for (const { filePath, size, rule } of candidates) {
    const ext = path.extname(filePath).toLowerCase();
    const mime =
      ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : 'image/jpeg';
    const b64 = fs.readFileSync(filePath).toString('base64');
    const dataUri = `data:${mime};base64,${b64}`;

    const encoded = await page.evaluate(
      async ({ uri, maxDim, outMime, quality }) => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const w = img.naturalWidth;
            const h = img.naturalHeight;
            if (!w || !h) return resolve(null);
            const scale = Math.min(1, maxDim / Math.max(w, h));
            const outW = Math.max(1, Math.round(w * scale));
            const outH = Math.max(1, Math.round(h * scale));
            const canvas = document.createElement('canvas');
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, outW, outH);
            resolve({
              dataUrl: canvas.toDataURL(outMime, quality),
              outW,
              outH,
              origW: w,
              origH: h,
            });
          };
          img.onerror = () => resolve(null);
          img.src = uri;
        });
      },
      { uri: dataUri, maxDim: rule.maxDim, outMime: mime, quality: rule.quality }
    );

    if (!encoded?.dataUrl) continue;
    const prefix = `data:${mime};base64,`;
    if (!encoded.dataUrl.startsWith(prefix)) continue;

    const outBuf = Buffer.from(encoded.dataUrl.slice(prefix.length), 'base64');
    totalBefore += size;

    if (outBuf.length > 0 && outBuf.length < size * 0.9) {
      fs.writeFileSync(filePath, outBuf);
      totalAfter += outBuf.length;
      optimizedCount++;
    } else {
      totalAfter += size;
    }
  }

  await browser.close();

  const savedMb = ((totalBefore - totalAfter) / (1024 * 1024)).toFixed(2);
  console.log(
    `Optimized ${optimizedCount}/${candidates.length} images: ${(totalBefore / (1024 * 1024)).toFixed(2)} MB -> ${(totalAfter / (1024 * 1024)).toFixed(2)} MB (saved ${savedMb} MB).`
  );
}

run().catch((err) => {
  console.error('[Image Optimization Error]', err);
  process.exit(1);
});
