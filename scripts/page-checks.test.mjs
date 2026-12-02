import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  parseLegend, markerLegendHits, bracketMarkerHits, inlineSourceHits, countClaimHits, jsonFenceHits, fencesOf, proseLines, anchorErrors, stripJsonComments,
} from './page-checks.mjs';

const INDEX = `# 위키

## 검증 수준 표기

규칙과 사실 끝의 \`{…}\`는 근거의 종류다.

| 표기 | 뜻 |
| --- | --- |
| \`{실측}\` | 측정 |
| \`{코드}\` | 코드 |
| \`{코드(소스)}\` | 소스 |
| \`{설치본}\`, \`{확인}\` | 파일 |
| \`{실측 필요}\` | 미확인 |
| \`{추론}\` | 판단 |

## 기준 버전

| \`{가짜}\` | 다른 표 |
`;
const legend = parseLegend(INDEX);
const msgs = (hits) => hits.map((h) => `${h.line}: ${h.msg}`);

test('legend is parsed from the 검증 수준 표기 table only', () => {
  assert.deepEqual([...legend].sort(), ['코드', '코드(소스)', '설치본', '실측', '실측 필요', '추론', '확인'].sort());
  assert.equal(parseLegend('# no legend\n'), null);
});

test('legend parses from the real index page', () => {
  const real = parseLegend(fs.readFileSync(new URL('../docs/index.mdx', import.meta.url), 'utf8'));
  for (const t of ['실측', '코드(바이너리)', '단일 보고', '커뮤니티 확인']) assert.ok(real.has(t), t);
});

test('markers: legend tokens and combinations pass', () => {
  assert.deepEqual(markerLegendHits('a `{실측}` b `{코드, 추론}` c `{코드(소스), 실측 필요}`\n', legend), []);
});

test('markers: unknown, digit and partial tokens are reported', () => {
  const hits = markerLegendHits('x `{레포 주장}`\ny `{실측, 2026-10-29}`\nz `{실측 일부}`\nw `&#123;중국판&#125;`\n', legend);
  assert.deepEqual(msgs(hits), [
    '1: level mark "레포 주장" in `{레포 주장}` is not in the legend',
    '3: level mark "실측 일부" in `{실측 일부}` is not in the legend',
    '4: level mark "중국판" in `{중국판}` is not in the legend',
  ]);
  assert.deepEqual(hits.map((h) => h.legacy), [false, false, false]);
});

test('markers: builds, dates and counts after a legend token are allowed qualifiers', () => {
  const ok = '`{실측, Windows 1.26.65.1, 2026-11-24}` `{실측, 1회}` `{코드, 1.26.52}` `{실측, 각 3회}`\n';
  assert.deepEqual(markerLegendHits(ok, legend), []);
  assert.equal(markerLegendHits('`{미정, 2026-11-24}`\n', legend).length, 2);
});

test('markers: hits the old markerErrors already reports are flagged legacy', () => {
  const [h] = markerLegendHits('`{실측, 단일 보고}`\n', legend);
  assert.equal(h.legacy, true);
});

test('markers: code-like braces, fenced code and frontmatter are ignored', () => {
  const text = '---\ntitle: "`{가짜}`"\n---\n\n`{ 번호: 글자 }` `{"type": "<주소>"}` `{min, max}` `{…}`\n\n```md\n`{레포 주장}`\n```\n\n  ~~~\n  `{중국판}`\n  ~~~\n';
  assert.deepEqual(markerLegendHits(text, legend), []);
});

test('bracket markers are reported, links and other brackets are not', () => {
  const text = '측정했다 [실측].\n[코드, 게임 확인 전]\n[실측](./a.mdx) [링크][실측] [x]: y\n`[추론]` [노트] - [x] 할 일\n[실측]([실측 기록](./a.mdx))\n';
  assert.deepEqual(msgs(bracketMarkerHits(text, legend)), [
    '1: bracket marker [실측]; write `{실측}`',
    '2: bracket marker [코드, 게임 확인 전]; write `{코드, 게임 확인 전}`',
    '5: bracket marker [실측]; write `{실측}`',
  ]);
});

const REG = { 'ms-learn': { title: 'MS Learn' }, 'private-research': { title: '비공개 조사' }, 'bedrock-wiki': { title: 'Bedrock Wiki' } };

test('inline citations must be registered and in frontmatter', () => {
  const text = [
    '---', 'sources:', '  - ms-learn', '---',
    '값이다(출처: ms-learn).',
    '값이다 (출처: 비공개 조사)',
    '값이다 (출처: bedrock-wiki, fonts)',
    '값이다 (출처: cs-asajs)',
    '출처: ms-learn, `creator/x.md`',
    '(출처: ms-learn, private-research)',
    '(출처: MIT 라이선스 원문)',
  ].join('\n');
  assert.deepEqual(msgs(inlineSourceHits(text, ['ms-learn'], REG)), [
    '6: inline citation "출처: 비공개 조사" (private-research) is not in frontmatter sources',
    '7: inline citation "출처: bedrock-wiki" is not in frontmatter sources',
    '8: inline citation "출처: cs-asajs" is not in sources/*.json',
    '10: inline citation "출처: private-research" is not in frontmatter sources',
  ]);
});

test('inline citations in code are ignored', () => {
  assert.deepEqual(inlineSourceHits('`(출처: nope)`\n\n```\n(출처: nope)\n```\n', [], REG), []);
});

test('count claim: (N개) heading with a table or list', () => {
  const ok = '## 목표 (2개)\n\n| ID | 설명 |\n| --- | --- |\n| a | b |\n| c | d |\n\n## 항목 (2개)\n\n- a\n  - 하위\n- b\n';
  assert.deepEqual(countClaimHits(ok), []);
  const bad = '## 목표 (3개)\n\n| ID | 설명 |\n| --- | --- |\n| a | b |\n\n## 항목 (1개)\n\n- a\n\n- b\n\n문단\n';
  assert.deepEqual(msgs(countClaimHits(bad)), ['1: heading says 3 but the table below has 1', '7: heading says 1 but the list below has 2']);
});

test('count claim: Korean number word right before a list', () => {
  assert.deepEqual(countClaimHits('핵심은 두 가지다.\n\n1. a\n2. b\n'), []);
  assert.deepEqual(msgs(countClaimHits('입력 컨트롤은 세 가지를 다룬다.\n\n- a\n- b\n')), ['1: "세 가지" but the list below has 2 items']);
  assert.deepEqual(msgs(countClaimHits('막대에는 네 가지 조건이 있다:\n- a\n')), ['1: "네 가지" but the list below has 1 items']);
});

test('count claim: conservative, no false positives', () => {
  const text = [
    '조합법 다섯 개(가, 나)를 넘기고 재료 수가 나온다.', '', '- 확인한 것', '',
    '버튼은 70개다.', '', '- a', '',
    '그중 두 개씩 묶는다.', '', '- a', '',
    '## 흔한 실수 5가지', '', '- a', '',
    '두 가지다.', '', '본문', '',
    '```', '## 코드 (9개)', '- a', '```',
  ].join('\n');
  assert.deepEqual(countClaimHits(text), []);
});

test('json fences: strict JSON and { } fragments pass', () => {
  const text = '```json\n{"a": 1}\n```\n\n```json title="x"\n"a": 1,\n"b": [2]\n```\n\n```jsonc\n// c\n{"a": "http://x"} /* d */\n```\n\n- 목록\n\n  ```json\n  [1, 2]\n  ```\n\n```json\n```\n';
  assert.deepEqual(jsonFenceHits(text), []);
});

test('json fences: comments in ```json and broken JSON are reported with the fence line', () => {
  const text = '문단\n\n```json\n{"a": 1} // 주석\n```\n\n```jsonc\n{"a": 1,}\n```\n\n```json\n"a": 1\n"b": 2\n```\n\n```js\nnot json\n```\n';
  const hits = msgs(jsonFenceHits(text));
  assert.equal(hits.length, 3);
  assert.equal(hits[0], '3: ```json fence has comments; label it ```jsonc');
  assert.match(hits[1], /^7: ```jsonc fence is not valid JSON/);
  assert.match(hits[2], /^11: ```json fence is not valid JSON/);
});

test('stripJsonComments keeps // inside strings', () => {
  assert.deepEqual(JSON.parse(stripJsonComments('{"u": "a//b", /* x */ "v": 1 // y\n}')), { u: 'a//b', v: 1 });
});

test('fencesOf and proseLines handle indented fences and frontmatter', () => {
  const text = '---\nt: 1\n---\na\n  ```json\n  {}\n  ```\nb\n';
  assert.deepEqual(fencesOf(text).map((f) => [f.line, f.lang, f.body]), [[5, 'json', '{}']]);
  assert.deepEqual(proseLines(text).map((x) => x.n), [4, 8, 9]);
});

test('anchors on prefix-less relative links are checked', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-'));
  fs.writeFileSync(path.join(d, 'b.mdx'), '## 있는 제목\n');
  const f = path.join(d, 'a.mdx');
  assert.deepEqual(anchorErrors(f, '[x](b.mdx#있는-제목) [y](b.mdx#없음) [z](https://e.com/b.mdx#q)\n'), ['missing anchor b.mdx#없음']);
});
