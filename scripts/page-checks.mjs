import fs from 'node:fs';
import path from 'node:path';
import GithubSlugger from 'github-slugger';

export const MARKS = {
  ko: ['실측', '바닐라', '작동팩', '코드', '코드(소스)', '코드(바이너리)', '추론', '미검증', '충돌', '설치본', '확인', '문서', '기록', '실측 필요', '커뮤니티 확인', '단일 보고'],
  en: ['measured', 'vanilla', 'working pack', 'code', 'code (source)', 'code (binary)', 'inferred', 'unverified', 'conflict', 'installed', 'verified', 'docs', 'record', 'needs measurement', 'community confirmed', 'single report'],
};

const RULE_PREFIX = '(?:FILE|MOD|LAY|BND|EXP|COL|INP|TXT|ANI|HOST|PAT|ALT|DBG|C|D|NB|RV|R)';
const REF_RE = new RegExp(`(?<![\\w-])(${RULE_PREFIX}-\\d{2,3})(?![\\w-])`, 'g');

export function stripCode(text) {
  return text.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '').replace(/`[^`\n]*`/g, '');
}

export function markerErrors(text, lang) {
  const allowed = new Set(MARKS[lang]);
  const word = lang === 'ko' ? /^[가-힣() ]+$/ : /^[a-z() ]+$/;
  const errs = [];
  for (const m of text.matchAll(/`(?:\{|&#123;)([^`{}]*?)(?:\}|&#125;)`/g)) {
    const toks = m[1].split(/,\s*/).map((t) => t.trim());
    if (!toks.every((t) => word.test(t)) || !toks.some((t) => allowed.has(t))) continue;
    for (const t of toks) if (!allowed.has(t) && !(lang === 'en' && /^(?:once|twice|once each|\d+ times)$/.test(t))) errs.push(`level mark "${t}" is not in the legend`);
  }
  return errs;
}

function headingText(md) {
  return md
    .replace(/\s*\{#[^}]+\}\s*$/, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .trim();
}

export function anchorsOf(text) {
  const slugger = new GithubSlugger();
  const ids = new Set();
  let fence = null;
  for (const line of text.split('\n')) {
    const f = line.match(/^(```|~~~)/);
    if (f) fence = fence === f[1] ? null : fence ?? f[1];
    if (fence) continue;
    const h = line.match(/^#{1,6}\s+(.*)$/);
    if (h) {
      const custom = h[1].match(/\{#([^}]+)\}\s*$/);
      ids.add(custom ? custom[1] : slugger.slug(headingText(h[1])));
    }
    const row = line.match(/^\| ([A-Z]{1,5}-\d{2,3}) \|/);
    if (row) ids.add(row[1].toLowerCase());
  }
  return ids;
}

export function anchorErrors(file, text, cache = new Map()) {
  const errs = [];
  for (const m of stripCode(text).matchAll(/\]\(\s*<?((?![a-z][a-z0-9+.-]*:|\/)[^)\s>#]*)#([^)\s>]+)>?\)/gi)) {
    const target = m[1] ? path.resolve(path.dirname(file), m[1]) : file;
    if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) continue;
    if (!cache.has(target)) cache.set(target, anchorsOf(fs.readFileSync(target, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '')));
    let anchor = m[2];
    try {
      anchor = decodeURIComponent(anchor);
    } catch {}
    if (!cache.get(target).has(anchor)) errs.push(`missing anchor ${m[1] || ''}#${m[2]}`);
  }
  return errs;
}

export const idsIn = (text) => new Set([...stripCode(text).matchAll(REF_RE)].map((m) => m[1]));

export function unknownIdErrors(text, known) {
  return [...idsIn(text)].filter((id) => !(id in known)).map((id) => `unknown id ${id}`);
}

export function parityErrors(koText, enText) {
  const ko = idsIn(koText);
  const en = idsIn(enText);
  const onlyKo = [...ko].filter((x) => !en.has(x));
  const onlyEn = [...en].filter((x) => !ko.has(x));
  const errs = [];
  if (onlyKo.length) errs.push(`ids only in Korean: ${onlyKo.join(', ')}`);
  if (onlyEn.length) errs.push(`ids only in English: ${onlyEn.join(', ')}`);
  return errs;
}

export function integerDivisions(source) {
  const hits = [];
  source.split('\n').forEach((line, i) => {
    for (const s of line.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
      if (!/[#$]/.test(s[1])) continue;
      for (const m of s[1].matchAll(/\/\s*\d+(?![\d.])/g)) hits.push({ line: i + 1, expr: m[0].trim() });
    }
  });
  return hits;
}

// ---------------------------------------------------------------------------
// Line-aware helpers for the WARN-level checks below. Hits are { line, msg } with 1-based line numbers.

const FENCE_OPEN = /^(\s*)(`{3,}|~{3,})(.*)$/;

// Fenced code blocks at any indentation (fences inside list items are indented).
export function fencesOf(text) {
  const lines = text.split('\n');
  const out = [];
  let i = frontmatterEnd(lines);
  for (; i < lines.length; i++) {
    const o = lines[i].match(FENCE_OPEN);
    if (!o) continue;
    const [, indent, mark, info] = o;
    const close = new RegExp(`^\\s*${mark[0] === '`' ? '`' : '~'}{${mark.length},}\\s*$`);
    let j = i + 1;
    while (j < lines.length && !close.test(lines[j])) j++;
    const body = lines.slice(i + 1, j).map((l) => (l.startsWith(indent) ? l.slice(indent.length) : l.trimStart()));
    out.push({ line: i + 1, end: j + 1, lang: info.trim().split(/\s+/)[0] ?? '', body: body.join('\n') });
    i = j;
  }
  return out;
}

function frontmatterEnd(lines) {
  if (lines[0] !== '---') return 0;
  const e = lines.indexOf('---', 1);
  return e < 0 ? 0 : e + 1;
}

// Lines outside frontmatter and fenced code: [{ n, line }]. Inline code is kept.
export function proseLines(text) {
  const lines = text.split('\n');
  const skip = new Set();
  for (let i = 0; i < frontmatterEnd(lines); i++) skip.add(i);
  for (const f of fencesOf(text)) for (let i = f.line - 1; i < f.end; i++) skip.add(i);
  return lines.map((line, i) => ({ n: i + 1, line })).filter((x) => !skip.has(x.n - 1));
}

const dropInlineCode = (line) => line.replace(/`[^`\n]*`/g, (m) => ' '.repeat(m.length));

// Legend tokens from the "검증 수준 표기" table of docs/index.mdx (first column, `{...}` items).
export function parseLegend(indexText) {
  const sec = indexText.split(/^## /m).find((s) => s.startsWith('검증 수준 표기'));
  if (!sec) return null;
  const tokens = new Set();
  for (const row of sec.split('\n').filter((l) => l.startsWith('|'))) {
    const first = row.split('|')[1] ?? '';
    for (const m of first.matchAll(/`\{([^`{}]+)\}`/g)) tokens.add(m[1].trim());
  }
  return tokens.size ? tokens : null;
}

// `{...}` in inline code that reads as a Korean level marker (has Hangul, no JSON/code punctuation).
const MARKER_RE = /`(?:\{|&#123;)([^`{}]*?)(?:\}|&#125;)`/g;
const looksLikeMarker = (s) => /[가-힣]/.test(s) && !/["':<>[\]=#$*|]/.test(s);

// Qualifiers allowed after a legend token: dates, builds/versions, platforms with a build, counts ("1회", "각 3회").
export const MARKER_QUALIFIER = /^(?:20\d{2}-\d{2}(?:-\d{2})?|(?:(?:Windows|Android|iOS|BDS|Switch|Xbox|PS[45]?|Linux)\s+)?\d+\.\d+(?:\.\d+){0,2}|(?:각\s*)?\d+회|(?:Windows|Android|iOS|BDS|Linux|모바일|PC))$/;
const isQualifier = (t) => MARKER_QUALIFIER.test(t);

// Every Korean marker part must be a legend token or a qualifier after one. `legacy` marks hits that markerErrors() already reports as ERR.
export function markerLegendHits(text, legend) {
  const hits = [];
  const word = /^[가-힣() ]+$/;
  for (const { n, line } of proseLines(text)) {
    for (const m of line.matchAll(MARKER_RE)) {
      if (!looksLikeMarker(m[1])) continue;
      const toks = m[1].split(/,\s*/).map((t) => t.trim());
      const legacy = toks.every((t) => word.test(t)) && toks.some((t) => MARKS.ko.includes(t));
      const hasLegend = toks.some((t) => legend.has(t));
      for (const t of toks) if (!legend.has(t) && !(hasLegend && isQualifier(t))) hits.push({ line: n, msg: `level mark "${t}" in \`{${m[1]}}\` is not in the legend`, legacy });
    }
  }
  return hits;
}

// `[실측]`, `[코드, 추론]`: legend token in square brackets that is not a link.
export function bracketMarkerHits(text, legend) {
  const hits = [];
  for (const { n, line } of proseLines(text)) {
    for (const m of dropInlineCode(line).matchAll(/(?<![\]!\\])\[([^\]\n]+)\](?!\((?!\[)|[[:])/g)) {
      const first = m[1].split(/,\s*/)[0].trim();
      if (legend.has(first)) hits.push({ line: n, msg: `bracket marker [${m[1]}]; write \`{${m[1]}}\`` });
    }
  }
  return hits;
}

// "(출처: a, b)" / "출처: a." in body text. The first item is always a citation (an id or a source title);
// later items are citations only when they are registry ids, since many are page names ("bedrock-wiki, fonts").
export function inlineSourceHits(text, fmSources, registry) {
  const ids = new Set(Array.isArray(fmSources) ? fmSources : []);
  const byTitle = new Map(Object.entries(registry).map(([id, e]) => [e.title, id]));
  const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const hits = [];
  for (const { n, line } of proseLines(text)) {
    for (const m of dropInlineCode(line).matchAll(/출처:\s*([^)\n]*?)(?:\)|\.(?:\s|$)|$)/g)) {
      m[1].split(/[,;]/).map((p) => p.trim().replace(/[.)]+$/, '')).forEach((p, i) => {
        let id = null;
        if (byTitle.has(p)) id = byTitle.get(p);
        else if (ID.test(p) && (i === 0 || registry[p])) id = p;
        if (!id) return;
        if (!registry[id]) hits.push({ line: n, msg: `inline citation "출처: ${p}" is not in sources/*.json` });
        else if (!ids.has(id)) hits.push({ line: n, msg: `inline citation "출처: ${p}"${id === p ? "" : ` (${id})`} is not in frontmatter sources` });
      });
    }
  }
  return hits;
}

const LIST_ITEM = /^(\s*)(?:[-*+]|\d+[.)])\s+/;
const indentOf = (l) => l.match(/^\s*/)[0].length;

// Top-level items of the list starting at lines[j].
function countList(lines, j) {
  const indent = indentOf(lines[j]);
  let count = 0;
  for (let k = j; k < lines.length; k++) {
    const l = lines[k];
    if (!l.trim()) continue;
    const ind = indentOf(l);
    if (ind === indent && LIST_ITEM.test(l)) count++;
    else if (ind <= indent) break;
  }
  return count;
}

function countTable(lines, j) {
  let k = j;
  while (k < lines.length && lines[k].trimStart().startsWith('|')) k++;
  const rows = lines.slice(j, k);
  return rows.length >= 2 && /^\s*\|[\s:|-]+\|\s*$/.test(rows[1]) ? rows.length - 2 : null;
}

const NUM_WORDS = { 한: 1, 하나: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 네: 4, 넷: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };
const NUM_WORD_RE = new RegExp(`(?<![가-힣])(${Object.keys(NUM_WORDS).join('|')}) ?(개|가지)(?![가-힣]*\\s*(?:중|씩|마다|더|째))`, 'g');

// Count claims, conservatively:
//  - a heading with "(N개)" / "(N가지)" followed directly by a list or table;
//  - a paragraph line whose last sentence ends in ":" or "다." with one Korean number word + 개/가지, followed by a list.
export function countClaimHits(text) {
  const all = text.split('\n');
  const prose = new Set(proseLines(text).map((x) => x.n - 1));
  const lines = all.map((l, i) => (prose.has(i) ? l : ''));
  const next = (i) => {
    let j = i + 1;
    while (j < lines.length && !lines[j].trim() && prose.has(j)) j++;
    return j < lines.length && prose.has(j) ? j : -1;
  };
  const hits = [];
  lines.forEach((l, i) => {
    if (!prose.has(i)) return;
    const h = l.match(/^#{1,6}\s+.*\((\d+)(?:개|가지)\)\s*(?:\{#[^}]+\})?\s*$/);
    if (h) {
      const j = next(i);
      if (j < 0) return;
      const got = LIST_ITEM.test(lines[j]) ? countList(lines, j) : lines[j].trimStart().startsWith('|') ? countTable(lines, j) : null;
      if (got !== null && got !== Number(h[1])) hits.push({ line: i + 1, msg: `heading says ${h[1]} but the ${LIST_ITEM.test(lines[j]) ? 'list' : 'table'} below has ${got}` });
      return;
    }
    if (!l.trim() || /^\s*(#|\||>|<|:::)/.test(l) || LIST_ITEM.test(l)) return;
    const last = dropInlineCode(l).trim().split(/(?<=[.!?:])\s+/).pop();
    if (!/(?:다\.|:)$/.test(last)) return;
    const ms = [...last.matchAll(NUM_WORD_RE)];
    // The count must be the predicate: at most two words between it and the sentence end ("세 가지를 다룬다.").
    if (ms.length !== 1 || !/^[가-힣]*(?:\s+[가-힣]+){0,2}\s*[.:]$/.test(last.slice(ms[0].index + ms[0][0].length))) return;
    const j = next(i);
    if (j < 0 || !LIST_ITEM.test(lines[j]) || indentOf(lines[j]) > indentOf(l) + 3) return;
    const want = NUM_WORDS[ms[0][1]];
    const got = countList(lines, j);
    if (got !== want) hits.push({ line: i + 1, msg: `"${ms[0][0]}" but the list below has ${got} items` });
  });
  return hits;
}

// Remove // and /* */ comments outside strings.
export function stripJsonComments(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') {
      let j = i + 1;
      while (j < s.length && s[j] !== '"' && s[j] !== '\n') j += s[j] === '\\' ? 2 : 1;
      out += s.slice(i, j + 1);
      i = j;
    } else if (c === '/' && s[i + 1] === '/') {
      while (i < s.length && s[i] !== '\n') i++;
      out += '\n';
    } else if (c === '/' && s[i + 1] === '*') {
      const e = s.indexOf('*/', i + 2);
      out += s.slice(i, e < 0 ? s.length : e + 2).replace(/[^\n]/g, ' ');
      i = e < 0 ? s.length : e + 1;
    } else out += c;
  }
  return out;
}

const parses = (s) => {
  try {
    JSON.parse(s);
    return null;
  } catch (e) {
    return e.message;
  }
};
const jsonOrFragment = (s) => (parses(s) === null || parses(`{${s}}`) === null || parses(`[${s}]`) === null ? null : parses(s));

// ```json must be strict JSON, a key-value fragment valid inside `{ }` or a list of items valid inside `[ ]`; ```jsonc may also have comments.
export function jsonFenceHits(text) {
  const hits = [];
  for (const f of fencesOf(text)) {
    if (f.lang !== 'json' && f.lang !== 'jsonc') continue;
    if (!f.body.trim()) continue;
    const err = jsonOrFragment(f.lang === 'jsonc' ? stripJsonComments(f.body) : f.body);
    if (err === null) continue;
    if (f.lang === 'json' && jsonOrFragment(stripJsonComments(f.body)) === null) hits.push({ line: f.line, msg: '```json fence has comments; label it ```jsonc' });
    else hits.push({ line: f.line, msg: `\`\`\`${f.lang} fence is not valid JSON or a { } fragment (${err.split('\n')[0]})` });
  }
  return hits;
}
