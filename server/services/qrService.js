import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import PDFDocument from 'pdfkit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEMPLATES_DIR = path.resolve(__dirname, '../assets/qr-templates');

export const QR_PALETTE = {
  orangeStart: '#F76E06',
  orangeMid: '#E35604',
  orangeEnd: '#CD4402',
  creamBg: '#FAF4EC',
};

export const QR_STAND_TEMPLATES = {
  menu: {
    id: 'menu',
    name: 'Menu Stand Design',
    svgFile: 'menu-stand.svg',
    bgPngFile: 'menu-stand-bg.png',
    viewBoxWidth: 900,
    viewBoxHeight: 1350,
    qrX: 342,
    qrY: 492,
    qrSize: 350,
  },
  review: {
    id: 'review',
    name: 'Review Stand Design',
    svgFile: 'review-stand.svg',
    bgPngFile: 'review-stand-bg.png',
    viewBoxWidth: 900,
    viewBoxHeight: 1350,
    qrX: 310.5,
    qrY: 722,
    qrSize: 278,
  },
};

const templateCache = new Map();

function readTemplateAsset(fileName, encoding = null) {
  const cacheKey = `${fileName}:${encoding || 'buf'}`;
  if (templateCache.has(cacheKey)) {
    return templateCache.get(cacheKey);
  }
  const filePath = path.join(TEMPLATES_DIR, fileName);
  const content = encoding ? fs.readFileSync(filePath, encoding) : fs.readFileSync(filePath);
  templateCache.set(cacheKey, content);
  return content;
}

/**
 * Resolve which custom stand template applies for a QR code.
 */
export function resolveStandTemplate({ id = '', slug = '', label = '', destination = '', template = '' } = {}) {
  const explicit = String(template || '').trim().toLowerCase();
  if (explicit === 'menu' || explicit === 'review') {
    return explicit;
  }
  const haystack = `${id} ${slug} ${label} ${destination}`.toLowerCase();
  if (/(review|feedback|rate|rating|google|star)/i.test(haystack)) {
    return 'review';
  }
  return 'menu';
}

function isInsideFinderZone(row, col, size) {
  if (row < 7 && col < 7) return true;
  if (row < 7 && col >= size - 7) return true;
  if (row >= size - 7 && col < 7) return true;
  return false;
}

/**
 * Build deterministic matrix + decorative corner eye specifications from QRCode.create().
 * Keeps ISO/IEC 18004 1:1:3:1:1 finder contrast ratios intact for instant mobile scanning.
 */
function buildStyledQrModel(url) {
  const qr = QRCode.create(url, { errorCorrectionLevel: 'Q' });
  const size = qr.modules.size;
  const dataModules = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (isInsideFinderZone(row, col, size)) continue;
      if (qr.modules.get(row, col)) {
        dataModules.push({ row, col });
      }
    }
  }

  // Asymmetric hospitality leaf-squircle corner radii per finder eye (inward corner slightly crisper)
  const finders = [
    {
      name: 'top-left',
      row: 0,
      col: 0,
      outerRadii: [2.15, 1.75, 0.45, 1.75],
      innerHoleRadii: [1.3, 1.0, 0.25, 1.0],
      pupilRadii: [1.05, 0.85, 0.3, 0.85],
    },
    {
      name: 'top-right',
      row: 0,
      col: size - 7,
      outerRadii: [1.75, 2.15, 1.75, 0.45],
      innerHoleRadii: [1.0, 1.3, 1.0, 0.25],
      pupilRadii: [0.85, 1.05, 0.85, 0.3],
    },
    {
      name: 'bottom-left',
      row: size - 7,
      col: 0,
      outerRadii: [1.75, 0.45, 1.75, 2.15],
      innerHoleRadii: [1.0, 0.25, 1.0, 1.3],
      pupilRadii: [0.85, 0.3, 0.85, 1.05],
    },
  ];

  return { size, dataModules, finders };
}

function fmt(n) {
  return Number(n).toFixed(3).replace(/\.?0+$/, '');
}

/**
 * SVG path for a rectangle with per-corner quadratic radii [tl, tr, br, bl].
 */
function roundedRectSvgPath(x, y, w, h, [tl, tr, br, bl]) {
  return [
    `M${fmt(x + tl)},${fmt(y)}`,
    `L${fmt(x + w - tr)},${fmt(y)}`,
    tr > 0 ? `Q${fmt(x + w)},${fmt(y)} ${fmt(x + w)},${fmt(y + tr)}` : '',
    `L${fmt(x + w)},${fmt(y + h - br)}`,
    br > 0 ? `Q${fmt(x + w)},${fmt(y + h)} ${fmt(x + w - br)},${fmt(y + h)}` : '',
    `L${fmt(x + bl)},${fmt(y + h)}`,
    bl > 0 ? `Q${fmt(x)},${fmt(y + h)} ${fmt(x)},${fmt(y + h - bl)}` : '',
    `L${fmt(x)},${fmt(y + tl)}`,
    tl > 0 ? `Q${fmt(x)},${fmt(y)} ${fmt(x + tl)},${fmt(y)}` : '',
    'Z',
  ]
    .filter(Boolean)
    .join(' ');
}

function traceCustomRoundedRectPdf(doc, x, y, w, h, [tl, tr, br, bl]) {
  doc.moveTo(x + tl, y);
  doc.lineTo(x + w - tr, y);
  if (tr > 0) doc.quadraticCurveTo(x + w, y, x + w, y + tr);
  doc.lineTo(x + w, y + h - br);
  if (br > 0) doc.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  doc.lineTo(x + bl, y + h);
  if (bl > 0) doc.quadraticCurveTo(x, y + h, x, y + h - bl);
  doc.lineTo(x, y + tl);
  if (tl > 0) doc.quadraticCurveTo(x, y, x + tl, y);
  doc.closePath();
}

/**
 * Build a pure vector SVG <g> containing the orange styled QR code positioned at (x, y, size).
 */
export function buildStyledQrSvgFragment({
  url,
  x = 0,
  y = 0,
  size = 1024,
  gradientId = 'amolQrOrangeGrad',
}) {
  const model = buildStyledQrModel(url);
  const cell = size / model.size;
  const modSize = cell * 0.88;
  const modOffset = (cell - modSize) / 2;
  const modRadius = cell * 0.28;

  const moduleRects = model.dataModules
    .map(({ row, col }) => {
      const mx = x + col * cell + modOffset;
      const my = y + row * cell + modOffset;
      return `<rect x="${fmt(mx)}" y="${fmt(my)}" width="${fmt(modSize)}" height="${fmt(modSize)}" rx="${fmt(modRadius)}" ry="${fmt(modRadius)}"/>`;
    })
    .join('');

  const finderPaths = model.finders
    .map((f) => {
      const fx = x + f.col * cell;
      const fy = y + f.row * cell;
      const frameSize = 7 * cell;
      const holeOffset = 1 * cell;
      const holeSize = 5 * cell;
      const pupilOffset = 2 * cell;
      const pupilSize = 3 * cell;

      const outerD = roundedRectSvgPath(
        fx,
        fy,
        frameSize,
        frameSize,
        f.outerRadii.map((r) => r * cell)
      );
      const innerHoleD = roundedRectSvgPath(
        fx + holeOffset,
        fy + holeOffset,
        holeSize,
        holeSize,
        f.innerHoleRadii.map((r) => r * cell)
      );
      const pupilD = roundedRectSvgPath(
        fx + pupilOffset,
        fy + pupilOffset,
        pupilSize,
        pupilSize,
        f.pupilRadii.map((r) => r * cell)
      );

      return `<path fill-rule="evenodd" d="${outerD} ${innerHoleD}"/><path d="${pupilD}"/>`;
    })
    .join('');

  return `<g id="amol-styled-qr">
  <defs>
    <linearGradient id="${gradientId}" x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(x + size)}" y2="${fmt(y + size)}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${QR_PALETTE.orangeStart}"/>
      <stop offset="55%" stop-color="${QR_PALETTE.orangeMid}"/>
      <stop offset="100%" stop-color="${QR_PALETTE.orangeEnd}"/>
    </linearGradient>
  </defs>
  <g fill="url(#${gradientId})">${finderPaths}${moduleRects}</g>
</g>`;
}

// ============================================================================
// Pure-Node PNG Encoder + Supersampled Orange Rounded QR Rasterizer
// Zero native binary dependencies — runs identically on Windows and Vercel Linux
// ============================================================================
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodeRgbaToPng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mixRgb(c1, c2, t) {
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * t),
    Math.round(c1[1] + (c2[1] - c1[1]) * t),
    Math.round(c1[2] + (c2[2] - c1[2]) * t),
  ];
}

/**
 * Signed distance from a rounded rectangle with per-corner radii [tl, tr, br, bl].
 */
function signedDistRoundedBox(px, py, rx, ry, rw, rh, [rTL, rTR, rBR, rBL]) {
  const cx = rx + rw / 2;
  const cy = ry + rh / 2;
  const hx = rw / 2;
  const hy = rh / 2;
  const dx = px - cx;
  const dy = py - cy;

  let r;
  if (dx < 0 && dy < 0) r = rTL;
  else if (dx >= 0 && dy < 0) r = rTR;
  else if (dx >= 0 && dy >= 0) r = rBR;
  else r = rBL;

  const qx = Math.abs(dx) - hx + r;
  const qy = Math.abs(dy) - hy + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function renderStyledQrPngBuffer(url, outSize = 1024) {
  const model = buildStyledQrModel(url);
  const marginModules = 4;
  const totalModules = model.size + marginModules * 2;
  const cell = outSize / totalModules;
  const qrStart = marginModules * cell;
  const qrSpan = model.size * cell;

  const bgRgb = hexToRgb(QR_PALETTE.creamBg);
  const startRgb = hexToRgb(QR_PALETTE.orangeStart);
  const midRgb = hexToRgb(QR_PALETTE.orangeMid);
  const endRgb = hexToRgb(QR_PALETTE.orangeEnd);

  const rgba = Buffer.alloc(outSize * outSize * 4);
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = bgRgb[0];
    rgba[i + 1] = bgRgb[1];
    rgba[i + 2] = bgRgb[2];
    rgba[i + 3] = 255;
  }

  function blendPixel(px, py, coverage) {
    if (coverage <= 0 || px < 0 || py < 0 || px >= outSize || py >= outSize) return;
    const tRaw = ((px - qrStart) + (py - qrStart)) / (2 * qrSpan);
    const t = Math.max(0, Math.min(1, tRaw));
    const fg = t < 0.55 ? mixRgb(startRgb, midRgb, t / 0.55) : mixRgb(midRgb, endRgb, (t - 0.55) / 0.45);
    const idx = (py * outSize + px) * 4;
    const alpha = Math.max(0, Math.min(1, coverage));
    rgba[idx] = Math.round(bgRgb[0] * (1 - alpha) + fg[0] * alpha);
    rgba[idx + 1] = Math.round(bgRgb[1] * (1 - alpha) + fg[1] * alpha);
    rgba[idx + 2] = Math.round(bgRgb[2] * (1 - alpha) + fg[2] * alpha);
    rgba[idx + 3] = 255;
  }

  function paintRoundedBox(rx, ry, rw, rh, radii, isSubtract = false, outerTest = null) {
    const x0 = Math.max(0, Math.floor(rx) - 2);
    const y0 = Math.max(0, Math.floor(ry) - 2);
    const x1 = Math.min(outSize - 1, Math.ceil(rx + rw) + 2);
    const y1 = Math.min(outSize - 1, Math.ceil(ry + rh) + 2);
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const dist = signedDistRoundedBox(px + 0.5, py + 0.5, rx, ry, rw, rh, radii);
        let cov = Math.max(0, Math.min(1, 0.5 - dist));
        if (outerTest) {
          const innerDist = outerTest(px + 0.5, py + 0.5);
          const innerCov = Math.max(0, Math.min(1, 0.5 - innerDist));
          cov = Math.max(0, cov - innerCov);
        }
        if (cov > 0 && !isSubtract) {
          blendPixel(px, py, cov);
        }
      }
    }
  }

  // Paint 3 designed finder eyes
  for (const f of model.finders) {
    const fx = qrStart + f.col * cell;
    const fy = qrStart + f.row * cell;
    const outerW = 7 * cell;
    const holeOff = 1 * cell;
    const holeW = 5 * cell;
    const pupilOff = 2 * cell;
    const pupilW = 3 * cell;

    const outerRadii = f.outerRadii.map((r) => r * cell);
    const holeRadii = f.innerHoleRadii.map((r) => r * cell);
    const pupilRadii = f.pupilRadii.map((r) => r * cell);

    paintRoundedBox(fx, fy, outerW, outerW, outerRadii, false, (sx, sy) =>
      signedDistRoundedBox(sx, sy, fx + holeOff, fy + holeOff, holeW, holeW, holeRadii)
    );
    paintRoundedBox(fx + pupilOff, fy + pupilOff, pupilW, pupilW, pupilRadii);
  }

  // Paint rounded squircle data modules
  const modSize = cell * 0.88;
  const modOffset = (cell - modSize) / 2;
  const modRadius = cell * 0.28;
  const modRadii = [modRadius, modRadius, modRadius, modRadius];
  for (const { row, col } of model.dataModules) {
    const mx = qrStart + col * cell + modOffset;
    const my = qrStart + row * cell + modOffset;
    paintRoundedBox(mx, my, modSize, modSize, modRadii);
  }

  return encodeRgbaToPng(outSize, outSize, rgba);
}

/**
 * Generate standalone styled orange QR code in PNG (1024px) or SVG.
 */
export async function generateQRCode(url, format = 'png') {
  if (format === 'svg') {
    const size = 1024;
    const margin = 112;
    const innerSize = size - margin * 2;
    const fragment = buildStyledQrSvgFragment({
      url,
      x: margin,
      y: margin,
      size: innerSize,
      gradientId: 'amolStandaloneQrGrad',
    });

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Amol Veg Resto QR Code">
  <rect width="${size}" height="${size}" rx="48" fill="${QR_PALETTE.creamBg}"/>
  ${fragment}
</svg>`;
  }

  return renderStyledQrPngBuffer(url, 1024);
}

/**
 * Generate the full printable Stand SVG by embedding the styled orange vector QR
 * directly inside the selected custom SVG design template ('menu' or 'review').
 */
export async function generateStandSVG({ qrUrl, id = '', slug = '', label = '', destination = '', template = '' }) {
  const tplKey = resolveStandTemplate({ id, slug, label, destination, template });
  const tpl = QR_STAND_TEMPLATES[tplKey];
  const baseSvg = readTemplateAsset(tpl.svgFile, 'utf8');

  const qrFragment = buildStyledQrSvgFragment({
    url: qrUrl,
    x: tpl.qrX,
    y: tpl.qrY,
    size: tpl.qrSize,
    gradientId: `amolStandQrGrad_${tpl.id}`,
  });

  const closingIdx = baseSvg.lastIndexOf('</svg>');
  if (closingIdx === -1) {
    throw new Error(`Invalid SVG template (${tpl.svgFile}): missing closing </svg> tag`);
  }

  return `${baseSvg.slice(0, closingIdx)}${qrFragment}</svg>`;
}

/**
 * Generate print-ready Stand PDF using the custom SVG template backdrop (300 DPI for 6x9 in)
 * overlaid with pure vector PDF orange designed QR & leaf-squircle corner eyes.
 */
export async function generateTableTentPDF({
  qrUrl,
  label = '',
  id = '',
  slug = '',
  destination = '',
  template = '',
  restaurantName = 'Amol Veg Resto',
}) {
  const tplKey = resolveStandTemplate({ id, slug, label, destination, template });
  const tpl = QR_STAND_TEMPLATES[tplKey];
  const bgBuffer = readTemplateAsset(tpl.bgPngFile);
  const model = buildStyledQrModel(qrUrl);

  // Exact 2:3 print stand dimensions (6 x 9 inches = 432 x 648 pt) matching 900x1350 SVG viewBox
  const pageWidth = 432;
  const pageHeight = 648;
  const scale = pageWidth / tpl.viewBoxWidth;

  const qrX = tpl.qrX * scale;
  const qrY = tpl.qrY * scale;
  const qrSize = tpl.qrSize * scale;
  const cell = qrSize / model.size;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: [pageWidth, pageHeight],
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      info: {
        Title: `${restaurantName} - ${label || tpl.name} Printable Stand`,
        Author: restaurantName,
      },
    });

    const buffers = [];
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    // 1. Custom Stand Design Backdrop (1800x2700 PNG = 300 DPI at 6x9 inches)
    doc.image(bgBuffer, 0, 0, { width: pageWidth, height: pageHeight });

    // 2. Vector Orange Gradient matching Menu/Review Accent Palette
    const orangeGrad = doc
      .linearGradient(qrX, qrY, qrX + qrSize, qrY + qrSize)
      .stop(0, QR_PALETTE.orangeStart)
      .stop(0.55, QR_PALETTE.orangeMid)
      .stop(1, QR_PALETTE.orangeEnd);

    // 3. Draw 3 Designed Leaf-Squircle Finder Eyes (Pure PDF Vectors)
    for (const f of model.finders) {
      const fx = qrX + f.col * cell;
      const fy = qrY + f.row * cell;
      const outerW = 7 * cell;
      const holeOff = 1 * cell;
      const holeW = 5 * cell;
      const pupilOff = 2 * cell;
      const pupilW = 3 * cell;

      traceCustomRoundedRectPdf(
        doc,
        fx,
        fy,
        outerW,
        outerW,
        f.outerRadii.map((r) => r * cell)
      );
      traceCustomRoundedRectPdf(
        doc,
        fx + holeOff,
        fy + holeOff,
        holeW,
        holeW,
        f.innerHoleRadii.map((r) => r * cell)
      );
      doc.fill(orangeGrad, 'even-odd');

      traceCustomRoundedRectPdf(
        doc,
        fx + pupilOff,
        fy + pupilOff,
        pupilW,
        pupilW,
        f.pupilRadii.map((r) => r * cell)
      );
      doc.fill(orangeGrad);
    }

    // 4. Draw Rounded Squircle Data Modules (Pure PDF Vectors)
    const modSize = cell * 0.88;
    const modOffset = (cell - modSize) / 2;
    const modRadius = cell * 0.28;

    for (const { row, col } of model.dataModules) {
      const mx = qrX + col * cell + modOffset;
      const my = qrY + row * cell + modOffset;
      doc.roundedRect(mx, my, modSize, modSize, modRadius);
    }
    doc.fill(orangeGrad);

    doc.end();
  });
}
