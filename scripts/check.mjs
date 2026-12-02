#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRegistry, checkPage, walk, missingTranslations } from './lib.mjs';
import { loadRuleData, validateRuleData, plan, stale, REPO } from './gen-rules.mjs';
import { loadRules } from './rules.mjs';
import matter from 'gray-matter';
import { markerErrors, anchorErrors, unknownIdErrors, parityErrors, integerDivisions, parseLegend, markerLegendHits, bracketMarkerHits, inlineSourceHits, countClaimHits, jsonFenceHits } from './page-checks.mjs';
import { sidebarCollisions, orphanPages, communityDateHits, staleEnglishHits } from './site-checks.mjs';

// Severity of the newer checks. 'warn' prints WARN lines and does not fail; 'error' prints ERR and fails.
// Promote a check to 'error' once the docs are clean for it.
const SEVERITY = {
  'marker-legend': 'warn', // Korean `{…}` marker part not in the docs/index.mdx legend
  'marker-bracket': 'warn', // [실측]-style marker instead of `{실측}`
  'inline-source': 'warn', // "(출처: id)" not in sources/*.json or not in the page's frontmatter sources
  'sidebar-position': 'warn', // two items in one folder share sidebar_position / _category_.json position
  'orphan-page': 'warn', // no other docs page links to the page
  'count-claim': 'warn', // "(N개)" heading or "세 가지다." line disagrees with the list/table below
  'community-date': 'warn', // index 기준 "커뮤니티 조사" end date is older than dates in community pages
  'json-fence': 'warn', // ```json / ```jsonc fence that does not parse
  'stale-english': 'warn', // the Korean page has a later commit than its English twin
};

const here = path.dirname(fileURLToPath(import.meta.url));
const docs = path.resolve(here, '../docs');
const enDocs = path.resolve(here, '../i18n/en/docusaurus-plugin-content-docs/current');
const { sources, errors } = loadRegistry(path.resolve(here, '../sources'));
const lines = errors.map((e) => `ERR sources: ${e}`);
const warnings = [];
const report = (check, where, msg) => (SEVERITY[check] === 'error' ? lines : warnings).push(`${SEVERITY[check] === 'error' ? 'ERR' : 'WARN'} ${where}: [${check}] ${msg}`);
const legend = parseLegend(fs.readFileSync(path.join(docs, 'index.mdx'), 'utf8'));
if (!legend) lines.push('ERR docs/index.mdx: no 검증 수준 표기 legend table found');
const args = process.argv.slice(2);
const full = args.length === 0;
if (full) {
  args.push(docs, enDocs);
  for (const rel of missingTranslations(docs, enDocs)) lines.push(`ERR ${rel}: missing English translation`);
  const chapters = loadRuleData();
  const planned = plan(chapters);
  for (const e of [...validateRuleData(chapters), ...planned.errors]) lines.push(`ERR rules: ${e}`);
  for (const f of stale(planned)) lines.push(`ERR ${path.relative(REPO, f)}: out of date, run npm run gen-rules`);
}
const anchorCache = new Map();
const knownIds = { [docs]: loadRules(docs), [enDocs]: loadRules(enDocs) };
let n = 0;
for (const a of args) {
  const root = path.resolve(a).startsWith(enDocs) ? enDocs : docs;
  const lang = root === enDocs ? 'en' : 'ko';
  for (const f of walk(a)) {
    n++;
    const text = fs.readFileSync(f, 'utf8');
    const errs = [...checkPage(f, sources), ...markerErrors(text, lang), ...anchorErrors(f, text, anchorCache), ...unknownIdErrors(text, knownIds[root])];
    if (lang === 'ko') {
      const en = path.join(enDocs, path.relative(docs, f));
      if (fs.existsSync(en)) errs.push(...parityErrors(text, fs.readFileSync(en, 'utf8')));
    }
    for (const e of errs) lines.push(`ERR ${f}: ${e}`);
    const rel = path.relative(REPO, f);
    const at = (h) => `${rel}:${h.line}`;
    if (lang === 'ko' && legend) {
      for (const h of markerLegendHits(text, legend)) if (!h.legacy) report('marker-legend', at(h), h.msg);
      for (const h of bracketMarkerHits(text, legend)) report('marker-bracket', at(h), h.msg);
      let fmSources = [];
      try {
        fmSources = matter(text).data.sources;
      } catch {}
      for (const h of inlineSourceHits(text, fmSources, sources)) report('inline-source', at(h), h.msg);
      for (const h of countClaimHits(text)) report('count-claim', at(h), h.msg);
    }
    // content/reference holds verbatim MS Learn excerpts; their JSON is quoted as published, so it is not checked.
    if (!/(^|\/)content\/reference\//.test(rel)) for (const h of jsonFenceHits(text)) report('json-fence', at(h), h.msg);
  }
}
if (full) {
  const relDocs = (h) => path.join('docs', h.file) + (h.line ? `:${h.line}` : '');
  for (const h of sidebarCollisions(docs)) report('sidebar-position', relDocs(h), h.msg);
  for (const h of orphanPages(docs)) report('orphan-page', relDocs(h), h.msg);
  for (const h of communityDateHits(docs)) report('community-date', relDocs(h), h.msg);
  for (const h of staleEnglishHits(path.resolve(here, '..'))) report('stale-english', relDocs(h), h.msg);
}
const jsonFiles = (p) => (fs.statSync(p).isFile() ? (p.endsWith('.json') ? [p] : []) : fs.readdirSync(p).sort().flatMap((x) => jsonFiles(path.join(p, x))));
if (full) {
  for (const f of jsonFiles(path.join(REPO, 'addons'))) for (const h of integerDivisions(fs.readFileSync(f, 'utf8'))) warnings.push(`WARN ${path.relative(REPO, f)}:${h.line}: integer division ${h.expr} truncates (EXP-18); use * .01 style when a fraction is wanted`);
}
if (warnings.length) console.log(warnings.join('\n'));
if (lines.length) {
  console.log(lines.join('\n'));
  process.exit(1);
}
console.log(`OK ${n} pages`);
