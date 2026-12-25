'use strict';
// Revision rules: general taste learned from edit feedback, checked automatically on exported SVGs.
// Zero-dependency Node.js implementation ported from FigureAtlas rules.py, extended to detect
// AtlasPrecision compound arrows (<g><path data-name="... Shaft"/><path data-name="... Head"/></g>).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const rootDir = path.resolve(__dirname, '..', '..');

const KINDS = {
  no_gray_text: {
    label: '文字用深色，不用灰色',
    pattern: /灰(色)?(的)?(字|文字|字体)|字(体)?\S{0,4}灰|gr[ae]y\s*text/i,
    fix: 'Use dark ink (#112233 / #1E293B) with full opacity instead of faded mid-gray text.',
  },
  no_hairline: {
    label: '不画细线，不用灰色分隔线',
    pattern: /细线|横线|竖线|线(条)?(太|很|非常)*细|分[隔割]线|hairline/i,
    fix: 'Remove gray horizontal/vertical dividers or thicken deliberate strokes to >= 1.5px.',
  },
  bold_arrows: {
    label: '箭头加粗',
    pattern: /箭头\S{0,6}(粗|细|好看)|arrow/i,
    fix: 'Increase arrow stroke width (sw >= 2.5px) or use sculpted blockArrow / curvedArrow.',
  },
  no_pale_blue_fill: {
    label: '框内不用浅蓝底色',
    pattern: /浅蓝|淡蓝|pale\s*blue|light\s*blue/i,
    fix: 'Replace pale-blue box fills with clean white (#FFFFFF) or warm/neutral low-chroma surfaces.',
  },
  no_box_border: {
    label: '色块不加描边',
    pattern: /边框|描边|\bborder|\boutline/i,
    fix: 'Remove borders from filled panels/cards (stroke: "none", sw: 0) and separate layers by soft fills.',
  },
  min_font_size: {
    label: '字号不低于下限',
    pattern: /字(太|很|有点)*小|字号|font\s*size/i,
    fix: 'Increase font size to >= 12px at export scale so labels stay legible when printed.',
  },
};

const LIMITS = { hairline: 1.5, arrow: 2.5, font: 12.0, panel: [120, 48] };

const NAMED = {
  black: '#000000', white: '#ffffff', gray: '#808080', grey: '#808080',
  silver: '#c0c0c0', darkgray: '#a9a9a9', darkgrey: '#a9a9a9', lightgray: '#d3d3d3',
  lightgrey: '#d3d3d3', dimgray: '#696969', dimgrey: '#696969', gainsboro: '#dcdcdc',
  lightblue: '#add8e6', aliceblue: '#f0f8ff', lightsteelblue: '#b0c4de',
  powderblue: '#b0e0e6', lightcyan: '#e0ffff', red: '#ff0000', blue: '#0000ff',
  green: '#008000', orange: '#ffa500',
};

const INHERITED = [
  'fill', 'stroke', 'stroke-width', 'font-size', 'color',
  'fill-opacity', 'stroke-opacity', 'visibility', 'display',
];
const SHAPES = new Set(['rect', 'path', 'line', 'polyline', 'polygon', 'circle', 'ellipse']);
const SKIP_TAGS = new Set([
  'defs', 'marker', 'clipPath', 'mask', 'pattern', 'symbol',
  'style', 'title', 'desc', 'metadata',
]);

function resolveFile(opts = {}) {
  if (typeof opts === 'string') return path.resolve(opts);
  if (opts && opts.file) return path.resolve(opts.file);
  if (process.env.FIGUREATLAS_RULES_FILE) return path.resolve(process.env.FIGUREATLAS_RULES_FILE);
  return path.join(rootDir, '.private', 'rules.json');
}

function load(opts = {}) {
  const file = resolveFile(opts);
  if (!fs.existsSync(file)) return [];
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!data || typeof data !== 'object' || !Array.isArray(data.rules)) {
    throw Error('Invalid rules file');
  }
  return data.rules.filter(r => r && typeof r === 'object' && r.active !== false);
}

function store(opts, mutate) {
  const file = resolveFile(opts);
  const dir = path.dirname(file);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const data = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, 'utf8'))
    : { version: 1, rules: [] };
  if (!data || !Array.isArray(data.rules)) throw Error('Invalid rules file');
  const result = mutate(data.rules);
  const tmp = path.join(dir, `.rules-${process.pid}-${crypto.randomBytes(6).toString('hex')}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(tmp, file);
  return result;
}

function classify(text) {
  const str = String(text || '');
  return Object.entries(KINDS)
    .filter(([, spec]) => spec.pattern.test(str))
    .map(([kind]) => kind);
}

function add(text, opts = {}) {
  const clean = String(text || '').trim().replace(/\s+/g, ' ');
  if (clean.length < 1 || clean.length > 300) {
    throw Error('Rule text must be 1-300 characters');
  }
  const rawKinds = Array.isArray(opts.kinds) && opts.kinds.length ? opts.kinds : classify(clean);
  const kinds = [...new Set(rawKinds)];
  for (const kind of kinds) {
    if (!Object.hasOwn(KINDS, kind) && kind !== 'free') {
      throw Error(`Unknown rule kind: ${kind}`);
    }
  }
  const activeKinds = kinds.filter(k => k !== 'free');
  const project = opts.project ?? null;
  if (project !== null && !/^[\w-]{1,72}$/.test(String(project))) {
    throw Error('Use letters, numbers, underscores or hyphens for project names');
  }

  return store(opts, rules => {
    for (const r of rules) {
      if (r.active !== false && r.text === clean && (r.project ?? null) === project) {
        return r;
      }
    }
    let maxNum = 0;
    for (const r of rules) {
      const m = /^r(\d+)$/.exec(String(r.id || ''));
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    const rule = {
      id: `r${maxNum + 1}`,
      text: clean,
      kinds: activeKinds,
      project,
      added: new Date().toISOString().slice(0, 10),
      active: true,
    };
    rules.push(rule);
    return rule;
  });
}

function remove(ruleId, opts = {}) {
  return store(opts, rules => {
    for (const r of rules) {
      if (r.id === ruleId && r.active !== false) {
        r.active = false;
        return r;
      }
    }
    throw Error(`No active rule ${ruleId}`);
  });
}

function brief(opts = {}) {
  const project = opts.project ?? null;
  const rules = load(opts).filter(r => r.project == null || r.project === project);
  const kindSet = new Set();
  for (const r of rules) {
    for (const k of r.kinds || []) {
      if (Object.hasOwn(KINDS, k)) kindSet.add(k);
    }
  }
  const checks = [...kindSet].map(kind => ({ kind, label: KINDS[kind].label }));
  return {
    count: rules.length,
    checks,
    limits: { ...LIMITS, panel: [...LIMITS.panel] },
    rules: rules.map(r => ({
      id: r.id,
      text: r.text,
      kinds: r.kinds || [],
      project: r.project ?? null,
    })),
  };
}

// ---------- Lightweight zero-dependency SVG XML parser ----------

function decodeEntities(s) {
  return String(s || '').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (full, ent) => {
    const low = ent.toLowerCase();
    if (low === 'amp') return '&';
    if (low === 'lt') return '<';
    if (low === 'gt') return '>';
    if (low === 'quot') return '"';
    if (low === 'apos') return "'";
    if (low.startsWith('#x')) return String.fromCodePoint(parseInt(low.slice(2), 16));
    if (low.startsWith('#')) return String.fromCodePoint(parseInt(low.slice(1), 10));
    return full;
  });
}

function localName(name) {
  const idx = name.lastIndexOf(':');
  return idx >= 0 ? name.slice(idx + 1) : name;
}

function parseAttrs(raw) {
  const attrs = Object.create(null);
  const re = /([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(raw))) {
    attrs[localName(m[1])] = decodeEntities(m[2] !== undefined ? m[2] : m[3]);
  }
  return attrs;
}

function parseSvgXml(source) {
  const text = String(source || '');
  const rootWrapper = { tag: '#root', attrs: Object.create(null), children: [], text: '' };
  const stack = [rootWrapper];
  let i = 0;
  const len = text.length;

  while (i < len) {
    const lt = text.indexOf('<', i);
    if (lt < 0) {
      stack[stack.length - 1].text += decodeEntities(text.slice(i));
      break;
    }
    if (lt > i) {
      stack[stack.length - 1].text += decodeEntities(text.slice(i, lt));
    }
    if (text.startsWith('<!--', lt)) {
      const end = text.indexOf('-->', lt + 4);
      if (end < 0) throw Error('Malformed SVG comment');
      i = end + 3;
      continue;
    }
    if (text.startsWith('<![CDATA[', lt)) {
      const end = text.indexOf(']]>', lt + 9);
      if (end < 0) throw Error('Malformed SVG CDATA');
      stack[stack.length - 1].text += text.slice(lt + 9, end);
      i = end + 3;
      continue;
    }
    if (text.startsWith('<?', lt)) {
      const end = text.indexOf('?>', lt + 2);
      if (end < 0) throw Error('Malformed XML processing instruction');
      i = end + 2;
      continue;
    }
    if (text.startsWith('<!', lt)) {
      const end = text.indexOf('>', lt + 2);
      if (end < 0) throw Error('Malformed XML declaration');
      i = end + 1;
      continue;
    }
    if (text.startsWith('</', lt)) {
      const end = text.indexOf('>', lt + 2);
      if (end < 0) throw Error('Malformed closing SVG tag');
      const closeTag = localName(text.slice(lt + 2, end).trim());
      if (stack.length <= 1 || stack[stack.length - 1].tag !== closeTag) {
        throw Error(`Mismatched closing tag </${closeTag}>`);
      }
      stack.pop();
      i = end + 1;
      continue;
    }

    // Opening or self-closing tag — find matching '>' outside quotes
    let j = lt + 1;
    let quote = null;
    while (j < len) {
      const ch = text[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        break;
      }
      j++;
    }
    if (j >= len) throw Error('Unclosed SVG tag');
    const inner = text.slice(lt + 1, j);
    const selfClosing = inner.endsWith('/');
    const body = (selfClosing ? inner.slice(0, -1) : inner).trim();
    const tagMatch = /^([A-Za-z_][\w:.-]*)/.exec(body);
    if (!tagMatch) throw Error('Invalid SVG tag name');
    const tag = localName(tagMatch[1]);
    const attrs = parseAttrs(body.slice(tagMatch[1].length));
    const node = { tag, attrs, children: [], text: '' };
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) stack.push(node);
    i = j + 1;
  }

  if (stack.length !== 1) {
    throw Error(`Unclosed SVG element <${stack[stack.length - 1].tag}>`);
  }
  const svg = rootWrapper.children.find(c => c.tag === 'svg');
  if (!svg) throw Error('Not an SVG file');
  return svg;
}

function iterText(node) {
  let out = node.text || '';
  for (const child of node.children) out += iterText(child);
  return out;
}

// ---------- CSS & Geometry Helpers ----------

function parseNumber(value, fallback = null) {
  if (value === undefined || value === null) return fallback;
  const m = /^\s*(-?[\d.]+(?:e-?\d+)?)\s*(px|pt)?/i.exec(String(value));
  if (!m) return fallback;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return fallback;
  return m[2] && m[2].toLowerCase() === 'pt' ? (n * 4) / 3 : n;
}

function parseColor(value, current = null) {
  if (value === undefined || value === null) return null;
  let v = String(value).trim().toLowerCase();
  if (!v || v === 'none' || v === 'transparent' || v.startsWith('url(')) return null;
  if (v === 'currentcolor') return parseColor(current);
  if (Object.hasOwn(NAMED, v)) v = NAMED[v];

  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})([0-9a-f]{2})?$/i.exec(v);
  if (m) {
    if (m[2] && parseInt(m[2], 16) === 0) return null;
    const hex = m[1].length === 6 ? m[1] : m[1].split('').map(c => c + c).join('');
    return [
      parseInt(hex.slice(0, 2), 16) / 255,
      parseInt(hex.slice(2, 4), 16) / 255,
      parseInt(hex.slice(4, 6), 16) / 255,
    ];
  }
  m = /^rgba?\(([^)]*)\)$/.exec(v);
  if (m) {
    const parts = m[1].split(/[,\s/]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length >= 3) {
      const ch = parts.slice(0, 3).map(p => (p.endsWith('%') ? parseFloat(p) / 100 : parseFloat(p) / 255));
      if (ch.some(c => !Number.isFinite(c))) return null;
      if (parts.length > 3) {
        const a = parseFloat(parts[3].replace('%', ''));
        if (a === 0) return null;
      }
      return ch.map(c => Math.min(1, Math.max(0, c)));
    }
  }
  return null;
}

function rgbHex(rgb) {
  return '#' + rgb.map(c => Math.round(c * 255).toString(16).padStart(2, '0')).join('');
}

function colorsEqual(a, b) {
  if (!a || !b) return false;
  return Math.abs(a[0] - b[0]) < 1e-4 && Math.abs(a[1] - b[1]) < 1e-4 && Math.abs(a[2] - b[2]) < 1e-4;
}

function luminance(rgb) {
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function rgbToHls(r, g, b) {
  const maxc = Math.max(r, g, b);
  const minc = Math.min(r, g, b);
  const sumc = maxc + minc;
  const rangec = maxc - minc;
  const l = sumc / 2;
  if (minc === maxc) return [0, l, 0];
  const s = l <= 0.5 ? rangec / sumc : rangec / (2 - sumc);
  const rc = (maxc - r) / rangec;
  const gc = (maxc - g) / rangec;
  const bc = (maxc - b) / rangec;
  let h;
  if (r === maxc) h = bc - gc;
  else if (g === maxc) h = 2 + rc - bc;
  else h = 4 + gc - rc;
  h = ((h / 6) % 1 + 1) % 1;
  return [h, l, s];
}

function isGrayText(rgb) {
  const spread = Math.max(...rgb) - Math.min(...rgb);
  const lum = luminance(rgb);
  return spread <= 0.12 && lum > 0.28 && lum < 0.9;
}

function isGrayLine(rgb) {
  const spread = Math.max(...rgb) - Math.min(...rgb);
  return spread <= 0.12 && luminance(rgb) > 0.4;
}

function isPaleBlue(rgb) {
  const [hue, light, sat] = rgbToHls(rgb[0], rgb[1], rgb[2]);
  const deg = hue * 360;
  return deg >= 175 && deg <= 250 && light >= 0.78 && sat >= 0.15 && light < 0.985;
}

function parseDeclarations(text) {
  const out = Object.create(null);
  for (const part of String(text || '').split(';')) {
    const idx = part.indexOf(':');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim().toLowerCase();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = val;
  }
  return out;
}

function collectStyles(root) {
  const sheet = Object.create(null);
  function walk(node) {
    if (node.tag === 'style') {
      const css = iterText(node).replace(/\/\*[\s\S]*?\*\//g, '');
      const re = /([^{}]+)\{([^}]*)\}/g;
      let m;
      while ((m = re.exec(css))) {
        const decls = parseDeclarations(m[2]);
        for (const rawSel of m[1].split(',')) {
          const sel = rawSel.trim();
          if (/^[.#]?[\w-]+$/.test(sel)) {
            sheet[sel] = { ...(sheet[sel] || {}), ...decls };
          }
        }
      }
    }
    for (const c of node.children) walk(c);
  }
  walk(root);
  return sheet;
}

function ownStyle(node, sheet) {
  const own = Object.create(null);
  if (sheet[node.tag]) Object.assign(own, sheet[node.tag]);
  for (const cls of String(node.attrs.class || '').split(/\s+/).filter(Boolean)) {
    if (sheet['.' + cls]) Object.assign(own, sheet['.' + cls]);
  }
  if (node.attrs.id && sheet['#' + node.attrs.id]) {
    Object.assign(own, sheet['#' + node.attrs.id]);
  }
  for (const [k, v] of Object.entries(node.attrs)) {
    if (!['style', 'class', 'id', 'd', 'transform'].includes(k)) {
      own[k.toLowerCase()] = v;
    }
  }
  if (node.attrs.style) Object.assign(own, parseDeclarations(node.attrs.style));
  return own;
}

function parseTransformScale(transform) {
  let scale = 1.0;
  const re = /(\w+)\s*\(([^)]*)\)/g;
  let m;
  while ((m = re.exec(String(transform || '')))) {
    const name = m[1];
    const nums = (m[2].match(/-?[\d.]+(?:e-?\d+)?/gi) || []).map(Number);
    if (name === 'scale' && nums.length) {
      const sx = nums[0];
      const sy = nums.length > 1 ? nums[1] : nums[0];
      scale *= Math.sqrt(Math.abs(sx * sy));
    } else if (name === 'matrix' && nums.length >= 4) {
      scale *= Math.sqrt(Math.abs(nums[0] * nums[3] - nums[1] * nums[2]));
    }
  }
  return scale;
}

function isAxisLine(node) {
  const tag = node.tag;
  if (tag === 'line') {
    const x1 = parseNumber(node.attrs.x1, 0);
    const y1 = parseNumber(node.attrs.y1, 0);
    const x2 = parseNumber(node.attrs.x2, 0);
    const y2 = parseNumber(node.attrs.y2, 0);
    return (Math.abs(x1 - x2) < 0.5) !== (Math.abs(y1 - y2) < 0.5);
  }
  if (tag === 'path' || tag === 'polyline') {
    const data = node.attrs.d || node.attrs.points || '';
    if (tag === 'path' && /[CcSsQqTtAaZz]/.test(data)) return false;
    const nums = (data.match(/-?[\d.]+(?:e-?\d+)?/gi) || []).map(Number);
    const letters = data.match(/[A-Za-z]/g) || [];
    if (tag === 'path' && letters.length === 2 && 'HVhv'.includes(letters[1]) && nums.length === 3) {
      return true;
    }
    if (nums.length === 4 && letters.every(l => 'MLml'.includes(l))) {
      let [x1, y1, x2, y2] = nums;
      if (letters[letters.length - 1] === 'l') {
        x2 += x1;
        y2 += y1;
      }
      return (Math.abs(x1 - x2) < 0.5) !== (Math.abs(y1 - y2) < 0.5);
    }
  }
  return false;
}

function extent(node) {
  const tag = node.tag;
  if (tag === 'rect') {
    return [parseNumber(node.attrs.width, 0), parseNumber(node.attrs.height, 0)];
  }
  if (tag === 'circle') {
    const r = parseNumber(node.attrs.r, 0);
    return [2 * r, 2 * r];
  }
  if (tag === 'ellipse') {
    return [2 * parseNumber(node.attrs.rx, 0), 2 * parseNumber(node.attrs.ry, 0)];
  }
  const data = tag === 'path' ? node.attrs.d : node.attrs.points;
  if (!data || /[a-y]/.test(data.replace(/e-/gi, '').replace(/e/gi, ''))) return null;
  if (/[HV]/.test(data)) return null;
  const nums = (data.match(/-?[\d.]+(?:e-?\d+)?/gi) || []).map(Number);
  if (nums.length < 4) return null;
  const xs = [];
  const ys = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    xs.push(nums[i]);
    ys.push(nums[i + 1]);
  }
  return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
}

function isPanel(node, scale, limits) {
  const sz = extent(node);
  if (sz === null) return true;
  const w = sz[0] * scale;
  const h = sz[1] * scale;
  return w >= limits.panel[0] && h >= limits.panel[1];
}

function canvasScale(svg, width) {
  const box = String(svg.attrs.viewBox || '').trim().split(/[\s,]+/).filter(Boolean).map(Number);
  if (width && box.length === 4 && box[2] > 0) return width / box[2];
  const rawW = svg.attrs.width;
  const native = parseNumber(rawW, null);
  if (native && box.length === 4 && box[2] > 0 && !String(rawW || '').trim().endsWith('%')) {
    return native / box[2];
  }
  return 1.0;
}

function elementLabel(node) {
  const name = node.attrs['data-name'] || node.attrs.id || '';
  const text = (node.tag === 'text' || node.tag === 'tspan')
    ? iterText(node).trim().slice(0, 24)
    : '';
  return (name ? `${node.tag}#${name}` : node.tag) + (text ? ` “${text}”` : '');
}

function nodeIdent(node) {
  return [node.attrs.id, node.attrs.class, node.attrs['data-name']].filter(Boolean).join(' ').toLowerCase();
}

function hasSiblingArrowHead(parent, node) {
  if (!parent || parent.tag !== 'g') return false;
  return parent.children.some(sib => {
    if (sib === node) return false;
    const dn = String(sib.attrs['data-name'] || sib.attrs.id || '');
    return /\bhead$/i.test(dn.trim()) || dn.includes('箭头');
  });
}

function checkSvgString(svgContent, kinds, opts = {}) {
  const limits = { ...LIMITS, ...(opts.limits || {}) };
  const kindSet = new Set(kinds && kinds.length ? kinds : Object.keys(KINDS));
  const svg = parseSvgXml(svgContent);
  const sheet = collectStyles(svg);
  const base = canvasScale(svg, opts.width || null);
  const problems = [];
  let texts = 0;

  function report(kind, node, detail) {
    problems.push({
      kind,
      label: KINDS[kind].label,
      element: elementLabel(node),
      detail,
      fix: KINDS[kind].fix,
    });
  }

  function visit(node, parent, inherited, scale, opacity, skipText, ancestorIsArrow) {
    const tag = node.tag;
    if (SKIP_TAGS.has(tag)) return;
    const own = ownStyle(node, sheet);
    const style = { ...inherited };
    for (const k of INHERITED) {
      if (own[k] !== undefined) style[k] = own[k];
    }
    const nextScale = scale * parseTransformScale(node.attrs.transform);
    const nextOpacity = opacity * parseNumber(own.opacity, 1);
    const hidden = style.display === 'none' || style.visibility === 'hidden' || nextOpacity <= 0.02;
    if (hidden) return;

    const ident = nodeIdent(node);
    const isNamedArrow = /arrow|箭头/i.test(ident);

    if ((tag === 'text' || tag === 'tspan') && !skipText) {
      texts += 1;
      const fill = parseColor(style.fill !== undefined ? style.fill : 'black', style.color);
      const alpha = nextOpacity * parseNumber(style['fill-opacity'], 1);
      const content = iterText(node).trim();
      if (content && fill !== null) {
        if (kindSet.has('no_gray_text') && (isGrayText(fill) || (alpha < 0.75 && luminance(fill) < 0.5))) {
          const hex = rgbHex(fill);
          report('no_gray_text', node, `文字颜色 ${hex}` + (alpha < 0.75 ? `，透明度 ${alpha.toFixed(2)}` : ''));
        }
        const size = parseNumber(style['font-size'], 16) * nextScale * base;
        if (kindSet.has('min_font_size') && size < limits.font - 1e-6) {
          report('min_font_size', node, `字号 ${size.toFixed(1)}px，下限 ${limits.font}px`);
        }
      }
      for (const child of node.children) {
        visit(child, node, style, nextScale, nextOpacity, true, ancestorIsArrow || isNamedArrow);
      }
      return;
    }

    if (SHAPES.has(tag)) {
      const stroke = parseColor(style.stroke, style.color);
      const fill = parseColor(style.fill !== undefined ? style.fill : 'black', style.color);
      const strokeAlpha = nextOpacity * parseNumber(style['stroke-opacity'], 1);
      const fillAlpha = nextOpacity * parseNumber(style['fill-opacity'], 1);
      const widthPx = parseNumber(style['stroke-width'], 1) * nextScale * base;
      const hasMarker = ['marker-end', 'marker-start', 'marker-mid'].some(
        k => own[k] && own[k] !== 'none'
      );
      const siblingHead = (tag === 'path' || tag === 'line' || tag === 'polyline') && hasSiblingArrowHead(parent, node);
      const isArrow = hasMarker || isNamedArrow || ancestorIsArrow || siblingHead;

      if (stroke !== null && strokeAlpha > 0.05 && widthPx > 0) {
        if (kindSet.has('no_hairline') && !isArrow) {
          if (widthPx < limits.hairline - 1e-6) {
            report('no_hairline', node, `线宽 ${widthPx.toFixed(2)}px，下限 ${limits.hairline}px`);
          } else if (isGrayLine(stroke) && isAxisLine(node)) {
            report('no_hairline', node, '灰色横竖分隔线');
          }
        }
        if (kindSet.has('bold_arrows') && isArrow && widthPx < limits.arrow - 1e-6) {
          report('bold_arrows', node, `箭头线宽 ${widthPx.toFixed(2)}px，下限 ${limits.arrow}px`);
        }
        if (
          kindSet.has('no_box_border') &&
          tag === 'rect' &&
          fill !== null &&
          fillAlpha > 0.05 &&
          !colorsEqual(stroke, fill) &&
          isPanel(node, nextScale * base, limits)
        ) {
          report('no_box_border', node, '填色方框带描边');
        }
      }
      if (
        kindSet.has('no_pale_blue_fill') &&
        fill !== null &&
        fillAlpha > 0.05 &&
        tag !== 'line' &&
        isPaleBlue(fill) &&
        isPanel(node, nextScale * base, limits)
      ) {
        report('no_pale_blue_fill', node, `浅蓝底色 ${rgbHex(fill)}`);
      }
    }

    for (const child of node.children) {
      visit(child, node, style, nextScale, nextOpacity, skipText, ancestorIsArrow || isNamedArrow);
    }
  }

  visit(svg, null, Object.create(null), 1.0, 1.0, false, false);
  const counts = Object.create(null);
  for (const item of problems) {
    counts[item.kind] = (counts[item.kind] || 0) + 1;
  }
  const notes = [];
  if (texts === 0 && (kindSet.has('no_gray_text') || kindSet.has('min_font_size'))) {
    notes.push('文件里没有可读文字。请在导出 SVG 时关闭“文字转轮廓”，否则无法检查文字。');
  }
  return {
    file: opts.filePath || '<inline>',
    checked: [...kindSet].sort(),
    passed: problems.length === 0,
    counts: { ...counts },
    violations: problems,
    notes,
  };
}

function check(svgFile, kinds, opts = {}) {
  const abs = path.resolve(svgFile);
  const content = fs.readFileSync(abs, 'utf8');
  return checkSvgString(content, kinds, { ...opts, filePath: abs });
}

module.exports = {
  KINDS,
  LIMITS,
  resolveFile,
  load,
  classify,
  add,
  remove,
  brief,
  check,
  checkSvgString,
  parseColor,
  isGrayText,
  isGrayLine,
  isPaleBlue,
};
