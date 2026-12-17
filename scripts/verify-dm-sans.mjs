import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import opentype from 'opentype.js';

const require = createRequire(import.meta.url);
const wawoff2 = require('wawoff2');

const fontPath = path.resolve('public/fonts/dm-sans-latin-wght-normal.woff2');
const oflPath = path.resolve('public/fonts/OFL.txt');

async function main() {
  if (!fs.existsSync(fontPath)) {
    console.error(`Missing font file: ${fontPath}`);
    process.exitCode = 1;
    return;
  }
  if (!fs.existsSync(oflPath)) {
    console.error(`Missing license file: ${oflPath}`);
    process.exitCode = 1;
    return;
  }

  const oflText = fs.readFileSync(oflPath, 'utf8');
  if (!oflText.includes('SIL OPEN FONT LICENSE Version 1.1')) {
    console.error('OFL.txt does not contain SIL OPEN FONT LICENSE Version 1.1');
    process.exitCode = 1;
    return;
  }

  const woff2Buf = fs.readFileSync(fontPath);
  const ttfBytes = await wawoff2.decompress(woff2Buf);
  const arrayBuf = ttfBytes.buffer.slice(
    ttfBytes.byteOffset,
    ttfBytes.byteOffset + ttfBytes.byteLength,
  );
  const font = opentype.parse(arrayBuf);

  const requiredChars = [
    ...'0123456789',
    ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    ...'abcdefghijklmnopqrstuvwxyz',
    ...' !"%&\'()+,-./:;=?[]_',
    '\u2013', // en dash
    '\u00B7', // middle dot
    '\u2212', // minus sign
    '\u00D7', // multiplication sign
    '\u2018',
    '\u2019',
    '\u201C',
    '\u201D',
    '\u2026', // ellipsis
  ];

  const missing = [];
  for (const ch of requiredChars) {
    if (font.charToGlyphIndex(ch) === 0) {
      missing.push(`${ch} (U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')})`);
    }
  }

  const wghtAxis = font.tables.fvar?.axes?.find((a) => a.tag === 'wght');
  const hhea = font.tables.hhea;
  const os2 = font.tables.os2;
  const gsub = font.tables.gsub;
  const gsubTags = [...new Set((gsub?.features ?? []).map((f) => f.tag))];

  console.log(`Font file: public/fonts/dm-sans-latin-wght-normal.woff2 (${woff2Buf.length} bytes)`);
  console.log(
    `wght axis: ${wghtAxis ? `${wghtAxis.minValue}..${wghtAxis.maxValue} (default ${wghtAxis.defaultValue})` : 'missing'}`,
  );
  console.log(
    `Metrics: unitsPerEm=${font.unitsPerEm}, hhea=(${hhea.ascender}, ${hhea.descender}, ${hhea.lineGap}), os2Typo=(${os2.sTypoAscender}, ${os2.sTypoDescender}, ${os2.sTypoLineGap}), xAvgCharWidth=${os2.xAvgCharWidth}`,
  );
  console.log(`Required glyph coverage (${requiredChars.length} chars): ${missing.length === 0 ? 'PASS' : `MISSING ${missing.join(', ')}`}`);
  console.log(`GSUB features: ${gsubTags.join(', ')}`);

  const digitWidths = [...'0123456789'].map((d) => `${d}:${font.charToGlyph(d).advanceWidth}`);
  console.log(`Default digit advanceWidths (/${font.unitsPerEm}): ${digitWidths.join(' ')}`);

  if (missing.length > 0 || !wghtAxis || wghtAxis.minValue > 400 || wghtAxis.maxValue < 700) {
    process.exitCode = 1;
    return;
  }

  const tnumFeatureEntries = (gsub?.features ?? []).filter((f) => f.tag === 'tnum');
  if (tnumFeatureEntries.length === 0) {
    console.error(
      'FAIL: OpenType tnum feature is missing from DM Sans WOFF2 GSUB. Flag to Affan per 3.4/6B before substitution.',
    );
    process.exitCode = 1;
    return;
  }

  function getCoverageGlyphs(coverage) {
    if (!coverage) return [];
    if (coverage.format === 1) return coverage.glyphs;
    if (coverage.format === 2) {
      const out = [];
      for (const range of coverage.ranges) {
        for (let g = range.start; g <= range.end; g += 1) {
          out.push(g);
        }
      }
      return out;
    }
    return [];
  }

  const tnumMap = new Map();
  for (const featureEntry of tnumFeatureEntries) {
    for (const lookupIndex of featureEntry.feature.lookupListIndexes) {
      const lookup = gsub.lookups[lookupIndex];
      if (!lookup || lookup.lookupType !== 1) continue;
      for (const subtable of lookup.subtables) {
        const covered = getCoverageGlyphs(subtable.coverage);
        if (subtable.substFormat === 1) {
          for (const gid of covered) {
            tnumMap.set(gid, gid + subtable.deltaGlyphId);
          }
        } else if (subtable.substFormat === 2) {
          covered.forEach((gid, idx) => {
            tnumMap.set(gid, subtable.substitute[idx]);
          });
        }
      }
    }
  }

  const digitResults = [...'0123456789'].map((digit) => {
    const defaultGid = font.charToGlyphIndex(digit);
    const tnumGid = tnumMap.get(defaultGid);
    const tnumWidth = tnumGid !== undefined ? font.glyphs.get(tnumGid).advanceWidth : null;
    return { digit, tnumGid, tnumWidth };
  });

  const uniqueTnumWidths = new Set(digitResults.map((r) => r.tnumWidth));
  if (digitResults.some((r) => r.tnumWidth === null) || uniqueTnumWidths.size !== 1) {
    console.error('FAIL: tnum digit advanceWidths are missing or unequal:', digitResults);
    process.exitCode = 1;
    return;
  }

  console.log(`PASS tnum verified for 0-9: advanceWidth=${[...uniqueTnumWidths][0]} / ${font.unitsPerEm}`);
}

await main();
