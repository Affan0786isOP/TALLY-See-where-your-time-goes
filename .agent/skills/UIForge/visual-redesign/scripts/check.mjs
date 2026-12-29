#!/usr/bin/env node
/**
 * deliberate — static checker for inherited-default frontend patterns.
 *
 * Reads source, never renders. Every rule is a text-decidable check, and each one
 * is tuned so that a committed choice in either direction passes: only the
 * un-decided middle fires. Rules with real false-positive rates are `advisory`
 * and never fail a run without --strict.
 *
 * Usage:
 *   node check.mjs <paths...> [--json] [--strict] [--only=cat,cat] [--list-rules]
 *
 * Suppress a checked-and-accepted finding on the line above or the same line:
 *   // deliberate-ignore rule-id
 *   <!-- deliberate-ignore rule-id -->
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';

const EXT = new Set(['.html', '.htm', '.jsx', '.tsx', '.js', '.ts', '.mjs',
                     '.vue', '.svelte', '.astro', '.css', '.scss', '.sass']);
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'out',
                      'coverage', 'vendor', '.svelte-kit', '.astro', '.venv']);

/* ---------- color helpers ---------- */
const hex2rgb = h => {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
};
const chroma = rgb => Math.max(...rgb) - Math.min(...rgb);
const isCream = rgb => {
  const [r, g, b] = rgb;
  return Math.min(r, g, b) >= 209 && r >= g && g >= b && (r - b) >= 6 && (r - b) <= 48;
};
const srgb = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = rgb => 0.2126 * srgb(rgb[0]) + 0.7152 * srgb(rgb[1]) + 0.0722 * srgb(rgb[2]);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

/* ---------- literal tables ---------- */
const AI_HEX = ['7c3aed','8b5cf6','a855f7','9333ea','7e22ce','6d28d9','6366f1','764ba2','667eea'];
const CHART_HEX = { '8884d8':'Recharts series 1','82ca9d':'Recharts series 2','1f77b4':'matplotlib C0','636efa':'Plotly colorway 1','ef553b':'Plotly colorway 2' };
const FRAMEWORK_HEX = { '0d6efd':'Bootstrap 5 primary','1976d2':'Material UI primary','319795':'Chakra teal-500','1890ff':'Ant Design v4','1677ff':'Ant Design v5','00d1b2':'Bulma primary','646cff':'Vite starter' };
const OVERUSED_FONTS = ['inter','roboto','open sans','lato','montserrat','fraunces','instrument sans','instrument serif','geist','geist sans','geist mono','mona sans','plus jakarta sans','space grotesk','recoleta'];
// Default -500 colors from Tailwind CSS v3.4.17.
// https://github.com/tailwindlabs/tailwindcss/blob/v3.4.17/src/public/colors.js
const FILL_500 = {
  indigo: '#6366f1',
  violet: '#8b5cf6',
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  emerald: '#10b981',
  cyan: '#06b6d4',
  teal: '#14b8a6',
  purple: '#a855f7',
  fuchsia: '#d946ef',
  pink: '#ec4899',
  rose: '#f43f5e',
  orange: '#f97316',
  amber: '#f59e0b',
  yellow: '#eab308',
  lime: '#84cc16',
  sky: '#0ea5e9',
};
const WHITE = [255, 255, 255];
const WHITE_ON_500 = Object.entries(FILL_500).map(([hue, hex]) => [hue, ratio(hex2rgb(hex), WHITE)]);
const PLACEHOLDER_HOSTS = ['placehold.co','via.placeholder.com','placeholder.com','source.unsplash.com/random','i.pravatar.cc','api.dicebear.com','github.com/shadcn.png','picsum.photos/200','loremflickr.com'];
const INVENTED_BRANDS = ['acme','techflow','cloudbase','datasync','innovatech','smartflow','cloudly','nexustech'];
const TW_SIZE = { 'text-xs':12,'text-sm':14,'text-base':16,'text-lg':18,'text-xl':20,'text-2xl':24,'text-3xl':30,'text-4xl':36,'text-5xl':48,'text-6xl':60,'text-7xl':72,'text-8xl':96,'text-9xl':128 };
const DISPLAY_SIZES = ['text-5xl','text-6xl','text-7xl','text-8xl','text-9xl'];

/* ---------- rule registry ---------- */
const RULES = [];
const rule = (id, category, severity, why, fix) => { const r = { id, category, severity, why, fix }; RULES.push(r); return r; };

// color
rule('ai-palette-hex','color','advisory','A canonical generated-palette literal. It may be an inherited default, but the source scan cannot know whether it is an approved brand color or a deliberate subject-derived choice.','Verify the brief and brand. Keep it when intentional; otherwise derive the accent from the subject and build a ramp for it.');
rule('ai-palette-utility','color','advisory','Purple/violet-to-blue gradient utilities on display type is the signature combination.','Solid color; get emphasis from weight or size.');
rule('gradient-text','color','advisory','Gradient text is often decorative and can have inconsistent legibility, but a deliberate brand treatment may be valid.','Check the brief, contrast across the full gradient and the actual rendered text; prefer solid color when the gradient has no clear role.');
rule('cream-ground','color','advisory','A timid warm tint on the page ground. Pure white passes and a committed warm color passes; only the undecided middle between them fires.','Commit: true white, a cool neutral, or a warm ground with r-b well past 48.');
rule('colored-glow','color','advisory','A colored halo can imply a light source rather than surface elevation. It may be appropriate for a genuine emitter or an intentional product-specific effect.','Inspect the rendered role. Use neutral elevation for surfaces; retain the glow only when it communicates a real or deliberate light source.');
rule('contrast-500-white','color','warn','This Tailwind -500 fill is below 4.5:1 with white text, so normal-size text would fail AA. Large text and non-text UI have different thresholds; the source scan cannot infer the actual rendered role.','Verify the actual size and contrast. Use a darker fill for normal text, or adjust foreground/background tokens to meet the applicable threshold.');
rule('chart-default-color','assets','advisory','This literal matches a common chart-library default. The source scan cannot tell whether it was inherited or deliberately selected for the data and brand.','Verify the chart palette and legend semantics; keep it when intentional, otherwise map series to the product palette.');
rule('framework-default-color','assets','advisory','A starter-template default color.','Theme it, or confirm this is intentional brand use.');
// type
rule('overused-font','type','advisory','A monoculture face. The rule is share-and-context, not the name, so this needs your judgement: is it doing the display work of a page whose brief never asked for it?','A system stack for body is fine. Pick a display face derived from the subject.');
rule('leading-tight-display','type','advisory','An explicit leading utility on display text may widen the framework default, but the correct value depends on the typeface, line breaks and composition.','Inspect the rendered heading and set leading from the chosen face; do not assume the utility default or a fixed ratio is always right.');
rule('tracking-crushed','type','advisory','Tracking at or past -0.05em costs legibility. Note this is exactly Tailwind tracking-tighter, so the framework default lands on the trigger.','Tighten optically at the shipping size, around -0.02em.');
rule('flat-type-scale','type','advisory','Many type sizes span a narrow range. This can flatten hierarchy, but dense interfaces and constrained components may legitimately use a compact range.','Inspect the rendered hierarchy; increase contrast between roles only when the current scale makes them hard to distinguish.');
// space / surface
rule('border-plus-shadow','space','advisory','A hairline with a wide shadow can be an inherited pairing, but some components deliberately use both for separate edge-definition and elevation roles. Inspect the rendered purpose before changing it.','Keep both only when each has a distinct role; otherwise prefer the project\'s primary elevation method.');
rule('monotonous-rhythm','space','advisory','Repeated section padding may indicate inherited rhythm, but source scanning cannot tell section spacing from component spacing or judge whether repetition supports continuity.','Inspect rendered page regions; vary rhythm only when it clarifies a real change of register.');
rule('padding-conflict','meta','error','Two different utilities target the same padding axis in one responsive/state group. The emitted stylesheet order, not class-string order, determines the winner.','Keep one utility per exact axis; intentional shorthand plus axis overrides (for example p-4 with px-2) are valid and are not flagged.');
rule('display-conflict','meta','error','Two display/position utilities on one element. Same reasoning as above.','Remove one.');
rule('size-conflict','meta','error','Two font-size utilities on one element.','Remove one.');
rule('invalid-class','meta','warn','This utility is not in the checker\'s known default subset. A project theme, plugin or framework version may define it.','Verify against the installed Tailwind version and project theme before replacing it.');
// states
rule('no-active-state','states','advisory','The source scan sees hover styling but no :active rule anywhere in this file. It cannot tell whether feedback is inherited or defined in another stylesheet, nor whether every control is covered.','Inspect the corresponding controls in the rendered interface; add :active feedback where a press has no visible response.');
rule('outline-none','states','advisory','The source scan sees an outline removal but no :focus-visible rule in this file. A shared focus style may live elsewhere, so verify the resolved cascade before treating this as a defect.','Ensure the rendered control has a clearly visible keyboard focus indicator with sufficient contrast.');
rule('transition-all','motion','warn','transition-all animates properties you did not choose, including layout properties.','List the properties explicitly.');
rule('layout-animation','motion','advisory','This property can trigger layout during animation; grid-template-rows is also layout-driven, not a compositor shortcut. A required size transition may still be valid.','Ask Motion Engineering to verify the technique and performance. Prefer transform and opacity for continuous movement.');
rule('div-onclick','states','advisory','A div is not natively interactive. A role, tabindex and keyboard handler may exist elsewhere, but a semantic control is usually safer.','Prefer <button> for actions and <a> for navigation; if a custom role is necessary, verify keyboard and focus behavior.');
rule('redundant-aria','states','advisory','ARIA that duplicates a native role is a no-op — it signals accessibility without adding any.','Remove it; the native element already carries the role.');
// motion
rule('decorative-motion','motion','advisory','Motion applied because a page should feel alive rather than because something changed.','Give each animation a named purpose, or delete it.');
rule('material-default-ease','motion','advisory','cubic-bezier(0.4, 0, 0.2, 1) is a common framework default and may be inherited rather than chosen for this product.','Have Motion Engineering review it in context; reuse the established motion system rather than creating a competing curve in the design plan.');
rule('ease-in-ui','motion','advisory','ease-in can make entering or feedback motion feel slow, but may be appropriate for an exit or a specific motion system.','Have Motion Engineering review the transition direction and purpose rather than banning the curve by name.');
// assets
rule('placeholder-image','assets','error','A placeholder host. These are the most identifiable artifacts in generated work — shadcn.png in particular is one person\'s face on thousands of unrelated products.','Real screenshot, real photography, generated asset, or an honest empty state.');
rule('placeholder-identity','assets','warn','Placeholder contact data presented as real. 555 is the reserved fictional exchange.','Real details, or omit the block.');
rule('invented-brand','assets','advisory','A logo-cloud name built from glued tech morphemes with no domain behind it.','Real customers, or drop the section.');
rule('round-stat','assets','advisory','A stat band where every figure is suspiciously round.','Real numbers with real precision, or remove the band.');
// meta
rule('frozen-copyright','meta','warn','A copyright year earlier than now. The cheapest check available, and it dates the generator rather than the site.','Render the year, or update it.');
rule('missing-lang','meta','warn','<html> has no lang attribute. Screen readers and translation need it.','Add lang.');
rule('dead-legal-link','meta','warn','A legal link pointing at "#". Full design polish with no operational surface is a composite signature.','Real URL, or remove the link.');
rule('em-dash-saturation','meta','advisory','Em-dash saturation. Fires only on two gates together: 8 or more, at roughly one per 500 characters. Do NOT "fix" this by using hyphens where en dashes are correct.','Vary sentence construction. Keep punctuation typographically correct.');

const byId = Object.fromEntries(RULES.map(r => [r.id, r]));

/* ---------- scanning ---------- */
const findings = [];
const add = (file, line, id, detail) => {
  const r = byId[id];
  findings.push({ file, line, rule: id, category: r.category, severity: r.severity, detail, why: r.why, fix: r.fix });
};

const suppressed = (lines, i, id) => {
  const here = lines[i] || '', prev = lines[i - 1] || '';
  const re = new RegExp(`deliberate-ignore\\s+([\\w,\\s-]*\\b${id}\\b|\\*)`);
  return re.test(here) || re.test(prev);
};

const classStrings = line => {
  const out = [];
  const re = /(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{`([^`]*)`\})/g;
  let m; while ((m = re.exec(line))) out.push(m[1] ?? m[2] ?? m[3] ?? '');
  return out;
};
// group tokens by responsive/state prefix so md:flex never conflicts with block
const groupTokens = cls => {
  const g = {};
  for (const t of cls.split(/\s+/).filter(Boolean)) {
    const i = t.lastIndexOf(':');
    const pre = i === -1 ? '' : t.slice(0, i);
    (g[pre] ||= []).push(i === -1 ? t : t.slice(i + 1));
  }
  return g;
};

function scanFile(path, root) {
  const src = readFileSync(path, 'utf8');
  const rel = relative(root, path) || path;
  const lines = src.split('\n');
  const ext = extname(path);
  const isStyle = ['.css', '.scss', '.sass'].includes(ext);
  const lower = src.toLowerCase();
  const F = (i, id, detail) => { if (!suppressed(lines, i, id)) add(rel, i + 1, id, detail); };

  // ---- file-level state rules ----
  const hasHover = /hover:|:hover/.test(src);
  const hasActive = /active:|:active/.test(src);
  const hasFocusVis = /focus-visible|:focus-visible/.test(src);
  if (hasHover && !hasActive) {
    const i = lines.findIndex(l => /hover:|:hover/.test(l));
    F(i < 0 ? 0 : i, 'no-active-state', 'file styles :hover but never :active');
  }

  // ---- file-level type scale ----
  const sizes = new Set();
  for (const l of lines) for (const k of Object.keys(TW_SIZE)) {
    if (new RegExp(`(?:^|[\\s"'\`:])${k}(?![\\w-])`).test(l)) sizes.add(TW_SIZE[k]);
  }
  if (sizes.size >= 3) {
    const a = [...sizes].sort((x, y) => x - y);
    const r = a[a.length - 1] / a[0];
    if (r < 2.0) {
      const i = lines.findIndex(l => /text-(xs|sm|base|lg|xl|\dxl)/.test(l));
      F(i < 0 ? 0 : i, 'flat-type-scale', `${sizes.size} sizes spanning ${a[0]}-${a[a.length-1]}px, ratio ${r.toFixed(2)} (< 2.0)`);
    }
  }

  // ---- file-level section rhythm ----
  const rhythm = {};
  for (const l of lines) for (const m of l.matchAll(/\bpy-(16|20|24|28|32)\b/g)) rhythm[m[1]] = (rhythm[m[1]] || 0) + 1;
  for (const [v, n] of Object.entries(rhythm)) if (n >= 4) {
    const i = lines.findIndex(l => new RegExp(`\\bpy-${v}\\b`).test(l));
    F(i, 'monotonous-rhythm', `py-${v} used ${n}x as section padding`);
  }

  // ---- em-dash saturation: both gates ----
  const dashes = (src.match(/—/g) || []).length;
  const textLen = src.replace(/<[^>]*>/g, '').length;
  if (dashes >= 8 && textLen > 0 && (textLen / dashes) <= 500) {
    const i = lines.findIndex(l => l.includes('—'));
    F(i, 'em-dash-saturation', `${dashes} em-dashes, ~1 per ${Math.round(textLen / dashes)} chars`);
  }

  // ---- html-only ----
  if (['.html', '.htm'].includes(ext)) {
    const htmlTag = src.match(/<html\b[^>]*>/i);
    if (htmlTag && !/\blang\s*=/i.test(htmlTag[0])) {
      const hi = src.slice(0, htmlTag.index).split('\n').length - 1;
      F(hi, 'missing-lang', '<html> without lang');
    }
  }

  /* ---- per-line ---- */
  lines.forEach((line, i) => {
    const L = line.toLowerCase();

    // color literals
    for (const h of AI_HEX) if (L.includes('#' + h)) F(i, 'ai-palette-hex', `#${h}`);
    for (const [h, name] of Object.entries(CHART_HEX)) if (L.includes('#' + h)) F(i, 'chart-default-color', `#${h} (${name})`);
    for (const [h, name] of Object.entries(FRAMEWORK_HEX)) if (L.includes('#' + h)) F(i, 'framework-default-color', `#${h} (${name})`);
    if (/rgba?\(\s*75\s*,\s*192\s*,\s*192/.test(L)) F(i, 'chart-default-color', 'rgba(75,192,192) — Chart.js default');

    // gradient utilities / gradient text
    if (/from-(purple|violet|indigo|fuchsia)-\d+/.test(L) && /to-(blue|purple|violet|indigo|pink|cyan|fuchsia)-\d+/.test(L))
      F(i, 'ai-palette-utility', line.trim().slice(0, 80));
    if ((/bg-clip-text/.test(L) && /text-transparent/.test(L)) ||
        (/background-clip\s*:\s*text/.test(L) && /gradient/.test(L)))
      F(i, 'gradient-text', 'background-clip:text over a gradient');

    // cream ground
    if (/(?:^|[^-\w])(?:body|html|:root)\b/.test(L) || /\bbg-\[#/.test(L)) {
      for (const m of line.matchAll(/#([0-9a-fA-F]{6})\b/g)) {
        const rgb = hex2rgb(m[1]);
        if (isCream(rgb) && /background|bg-\[/.test(L)) F(i, 'cream-ground', `#${m[1]} (warmth ${rgb[0]-rgb[2]})`);
      }
    }

    // colored glow
    for (const m of line.matchAll(/(?:box-shadow|text-shadow)\s*:\s*([^;]+)/gi)) {
      const decl = m[1];
      const nums = [...decl.matchAll(/(-?[\d.]+)px/g)].map(x => parseFloat(x[1]));
      const hexes = [...decl.matchAll(/#([0-9a-fA-F]{6})\b/g)].map(x => hex2rgb(x[1]));
      const rgbs = [...decl.matchAll(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/g)].map(x => [+x[1], +x[2], +x[3]]);
      const cols = [...hexes, ...rgbs];
      if (nums.length >= 3 && nums[2] > 4 && cols.some(c => chroma(c) >= 30)) {
        if (nums[0] === 0 && nums[1] === 0) F(i, 'colored-glow', `zero-offset chromatic shadow, blur ${nums[2]}px`);
      }
    }
    if (/shadow-(purple|violet|indigo|blue|pink|fuchsia|cyan)-\d+\/\d+/.test(L))
      F(i, 'colored-glow', 'accent-hued shadow (emission, not occlusion)');

    // white on -500
    for (const [hue, r] of WHITE_ON_500) {
      if (new RegExp(`bg-${hue}-500\\b`).test(L) && /text-white\b/.test(L) && r < 4.5)
        F(i, 'contrast-500-white', `bg-${hue}-500 + text-white = ${r.toFixed(2)}:1 (needs 4.5)`);
    }

    // fonts
    for (const m of line.matchAll(/font-family\s*:\s*([^;}\n]+)/gi)) {
      const first = m[1].split(',')[0].trim().replace(/['"]/g, '').toLowerCase();
      if (OVERUSED_FONTS.includes(first)) F(i, 'overused-font', `${first} as first family`);
    }
    for (const m of line.matchAll(/fonts\.googleapis\.com\/css2\?family=([^&"'\s]+)/gi)) {
      const fam = decodeURIComponent(m[1].split(':')[0]).replace(/\+/g, ' ').toLowerCase();
      if (OVERUSED_FONTS.includes(fam)) F(i, 'overused-font', `${fam} via Google Fonts`);
    }

    // display leading inversion + tracking
    if (DISPLAY_SIZES.some(s => new RegExp(`(?:^|[\\s"'\`:])${s}(?![\\w-])`).test(line)) && /\bleading-(tight|snug|normal|relaxed)\b/.test(L))
      F(i, 'leading-tight-display', 'display size with an explicit leading utility; compare against the face and framework default');
    if (/\btracking-tighter\b/.test(L)) F(i, 'tracking-crushed', 'tracking-tighter = -0.05em');
    for (const m of line.matchAll(/letter-spacing\s*:\s*(-[\d.]+)em/gi))
      if (parseFloat(m[1]) <= -0.05) F(i, 'tracking-crushed', `letter-spacing ${m[1]}em`);

    // border + shadow
    for (const cls of classStrings(line)) {
      const g = groupTokens(cls);
      for (const [pre, toks] of Object.entries(g)) {
        const t = new Set(toks);
        const hasBorder = toks.some(x => /^border(-[trblxy])?$/.test(x) || /^border-\d+$/.test(x));
        const bigShadow = toks.some(x => /^shadow-(lg|xl|2xl)$/.test(x));
        if (hasBorder && bigShadow) F(i, 'border-plus-shadow', `${pre ? pre + ':' : ''}border + shadow`);

        // conflicts
        const disp = toks.filter(x => ['flex','block','grid','inline','inline-flex','inline-block','hidden','contents'].includes(x));
        if (disp.length > 1) F(i, 'display-conflict', disp.join(' + '));
        const pos = toks.filter(x => ['absolute','relative','fixed','sticky','static'].includes(x));
        if (pos.length > 1) F(i, 'display-conflict', pos.join(' + '));
        const ts = toks.filter(x => TW_SIZE[x] !== undefined);
        if (ts.length > 1) F(i, 'size-conflict', ts.join(' + '));
        const paddingByAxis = new Map();
        const paddingConflicts = [];
        for (const token of toks) {
          const match = /^(p|px|py|pt|pr|pb|pl|ps|pe)-(.+)$/.exec(token);
          if (!match) continue;
          const axis = match[1];
          if (paddingByAxis.has(axis) && paddingByAxis.get(axis) !== token) paddingConflicts.push(token);
          else paddingByAxis.set(axis, token);
        }
        if (paddingConflicts.length) F(i, 'padding-conflict', [...paddingByAxis.values(), ...paddingConflicts].join(' + '));

        // invalid utilities
        for (const x of toks) {
          if (/^(text|bg|border)-(gray|slate|zinc|neutral|stone)-1000$/.test(x)) F(i, 'invalid-class', x);
          if (/^shadow-([3-9]xl)$/.test(x)) F(i, 'invalid-class', x);
          if (/^rounded-([5-9]xl)$/.test(x)) F(i, 'invalid-class', x);
          if (/^text-(1[0-9])xl$/.test(x)) F(i, 'invalid-class', x);
        }
      }
    }

    // states / motion
    if (/transition-all|transition\s*:\s*all\b/.test(L)) F(i, 'transition-all', 'transition-all');
    if (/(?:transition|animation)[^;]*\b(width|height|top|left|right|bottom|margin|padding|min-width|min-height|max-width|max-height|flex-basis|grid-template-columns|grid-template-rows)\b/.test(L))
      F(i, 'layout-animation', line.trim().slice(0, 70));
    if (/outline\s*:\s*none|outline-none/.test(L) && !hasFocusVis) F(i, 'outline-none', 'outline removed, no :focus-visible in file');
    if (/<div[^>]*\bonclick/i.test(L) || /<div[^>]*\bonClick=/.test(line)) F(i, 'div-onclick', '<div> with click handler');
    if (/<button[^>]*role\s*=\s*["']button["']/i.test(L)) F(i, 'redundant-aria', 'role="button" on <button>');
    if (/cubic-bezier\(\s*0?\.4\s*,\s*0\s*,\s*0?\.2\s*,\s*1\s*\)/.test(L)) F(i, 'material-default-ease', 'Material default curve');
    if (/timing-function\s*:\s*ease-in\b(?!-out)/.test(L)) F(i, 'ease-in-ui', 'ease-in timing function');
    else if (/(?:^|[\s"'`:])ease-in(?![\w-])/.test(line)) F(i, 'ease-in-ui', 'ease-in utility');
    if (/hover:scale-1\d\d|animate-(bounce|pulse)\b/.test(L)) F(i, 'decorative-motion', line.trim().slice(0, 60).replace(/\s+/g, ' '));

    // assets
    for (const h of PLACEHOLDER_HOSTS) if (L.includes(h)) F(i, 'placeholder-image', h);
    if (/\b\(?555\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/.test(line)) F(i, 'placeholder-identity', '555 reserved fictional number');
    if (/@(example|company|yourcompany|domain)\.com\b/i.test(L)) F(i, 'placeholder-identity', line.match(/[\w.]+@[\w.]+/)?.[0] || 'placeholder email');
    if (/123\s+main\s+st/i.test(L)) F(i, 'placeholder-identity', '123 Main St');
    for (const b of INVENTED_BRANDS) if (new RegExp(`["'>\\s]${b}\\b`, 'i').test(line)) F(i, 'invented-brand', b);
    const ROUND = /(?:^|[\s>"'(])(99\.9+%|100%|24\/7|10,?000\+|1,?000\+|500\+|100\+|1M\+|5x|10x)(?=[\s<"').,!]|$)/;
    { const m = line.match(ROUND); if (m) F(i, 'round-stat', m[1]); }

    // meta
    for (const m of line.matchAll(/(?:©|&copy;|copyright)\s*(\d{4})/gi)) {
      const y = +m[1], now = new Date().getFullYear();
      if (y < now) F(i, 'frozen-copyright', `© ${y}, current year is ${now}`);
    }
    if (/href\s*=\s*["']#["']/.test(line) && /privacy|terms|legal|cookie/i.test(line))
      F(i, 'dead-legal-link', 'legal link href="#"');
  });
}

/* ---------- walk ---------- */
function walk(p, out) {
  const st = statSync(p);
  if (st.isDirectory()) {
    for (const e of readdirSync(p)) { if (!SKIP.has(e) && !e.startsWith('.')) walk(join(p, e), out); }
  } else if (st.isFile() && EXT.has(extname(p))) out.push(p);
}

/* ---------- main ---------- */
const argv = process.argv.slice(2);
const flags = new Set(argv.filter(a => a.startsWith('--')));
const only = (argv.find(a => a.startsWith('--only=')) || '').replace('--only=', '').split(',').filter(Boolean);
const paths = argv.filter(a => !a.startsWith('--'));

if (flags.has('--list-rules')) {
  const w = Math.max(...RULES.map(r => r.id.length));
  for (const c of [...new Set(RULES.map(r => r.category))]) {
    console.log(`\n${c}`);
    for (const r of RULES.filter(x => x.category === c))
      console.log(`  ${r.id.padEnd(w)}  ${r.severity.padEnd(9)} ${r.why.slice(0, 76)}`);
  }
  process.exit(0);
}
if (!paths.length) {
  console.error('usage: node check.mjs <paths...> [--json] [--strict] [--only=cat] [--list-rules]');
  process.exit(2);
}

const root = process.cwd();
const errors = [];
const candidates = [];
for (const path of paths) {
  const files = [];
  try {
    walk(path, files);
    if (!files.length) errors.push(`No supported source files in ${path}`);
    candidates.push(...files);
  } catch (error) {
    errors.push(`Cannot scan ${path}: ${error.message}`);
  }
}

let scanned = 0;
for (const file of candidates) {
  try {
    scanFile(file, root);
    scanned++;
  } catch (error) {
    errors.push(`Cannot read ${file}: ${error.message}`);
  }
}

const out = only.length ? findings.filter(f => only.includes(f.category)) : findings;

if (flags.has('--json')) {
  const result = { files: scanned, findings: out };
  if (errors.length) result.errors = errors;
  console.log(JSON.stringify(result, null, 2));
} else {
  const C = { error: '\x1b[31m', warn: '\x1b[33m', advisory: '\x1b[90m', dim: '\x1b[90m', b: '\x1b[1m', r: '\x1b[0m' };
  const byFile = {};
  for (const f of out) (byFile[f.file] ||= []).push(f);
  for (const [file, fs_] of Object.entries(byFile)) {
    console.log(`\n${C.b}${file}${C.r}`);
    for (const f of fs_.sort((a, b) => a.line - b.line)) {
      console.log(`  ${C[f.severity]}${String(f.line).padStart(4)}  ${f.severity.padEnd(8)} ${f.rule}${C.r}  ${f.detail}`);
      console.log(`        ${C.dim}${f.why}${C.r}`);
      console.log(`        ${C.dim}→ ${f.fix}${C.r}`);
    }
  }
  const n = s => out.filter(f => f.severity === s).length;
  console.log(`\n${C.b}${scanned} files${C.r}  ${C.error}${n('error')} error${C.r}  ${C.warn}${n('warn')} warn${C.r}  ${C.advisory}${n('advisory')} advisory${C.r}`);
  for (const error of errors) console.error(error);
  if (!out.length && !errors.length) console.log(`${C.dim}No inherited defaults detected. This checks source text only — it cannot see rendering, spacing rhythm, or whether your choices suit the subject.${C.r}`);
  else console.log(`${C.dim}Static source checks only. Absence of findings is not evidence of good design.${C.r}`);
}

const strict = flags.has('--strict');
const fail = out.some(f => f.severity === 'error') || (strict && out.length > 0);
process.exit(errors.length || !scanned ? 2 : fail ? 1 : 0);
