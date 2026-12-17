import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const distDir = path.resolve('dist');
const indexPath = path.join(distDir, 'index.html');

const BUDGETS = {
  js: 100 * 1024,
  css: 20 * 1024,
  fonts: 100 * 1024,
};

if (!fs.existsSync(indexPath)) {
  console.error(`Missing build output: ${indexPath}`);
  process.exit(1);
}

const html = fs.readFileSync(indexPath, 'utf8');

function extractRefs(pattern) {
  const refs = new Set();
  for (const match of html.matchAll(pattern)) {
    const raw = match[1]?.split(/[?#]/)[0]?.replace(/^\/+/, '');
    if (raw) refs.add(raw);
  }
  return [...refs];
}

function collectFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function measureGzip(filePaths) {
  let totalGzip = 0;
  let totalRaw = 0;
  const items = [];
  for (const filePath of filePaths) {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Referenced asset missing in dist: ${filePath}`);
    }
    const buf = fs.readFileSync(filePath);
    const gz = gzipSync(buf).length;
    totalRaw += buf.length;
    totalGzip += gz;
    items.push({ file: path.relative(distDir, filePath), raw: buf.length, gzip: gz });
  }
  return { totalRaw, totalGzip, items };
}

const jsRefs = [
  ...extractRefs(/<script\b[^>]*\bsrc=["']([^"']+\.js)["']/gi),
  ...extractRefs(/<link\b[^>]*\brel=["']modulepreload["'][^>]*\bhref=["']([^"']+\.js)["']/gi),
];
const cssRefs = extractRefs(/<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["']([^"']+\.css)["']/gi);

const uniqueJsFiles = [...new Set(jsRefs)].map((rel) => path.join(distDir, rel));
const uniqueCssFiles = [...new Set(cssRefs)].map((rel) => path.join(distDir, rel));
const fontFiles = collectFiles(distDir).filter((file) => /\.(woff2?|ttf|otf)$/i.test(file));

const results = {
  js: measureGzip(uniqueJsFiles),
  css: measureGzip(uniqueCssFiles),
  fonts: measureGzip(fontFiles),
};

let failed = false;
for (const [kind, limit] of Object.entries(BUDGETS)) {
  const { totalGzip, totalRaw, items } = results[kind];
  const ok = totalGzip <= limit && (kind === 'js' ? items.length > 0 : true);
  const kib = (bytes) => `${(bytes / 1024).toFixed(2)} KiB`;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${kind.toUpperCase()}: ${kib(totalGzip)} gzip (${kib(totalRaw)} raw) / limit ${kib(limit)} [${items.length} file(s)]`,
  );
  for (const item of items) {
    console.log(`  - ${item.file}: ${kib(item.gzip)} gzip (${kib(item.raw)} raw)`);
  }
  if (!ok) failed = true;
}

if (failed) {
  process.exit(1);
}
