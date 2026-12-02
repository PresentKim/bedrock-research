import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { sidebarCollisions, orphanPages, communityDateHits, resolveDoc, staleEnglishHits } from './site-checks.mjs';

function tmp() { return fs.mkdtempSync(path.join(os.tmpdir(), 'sc-')); }
function wr(dir, rel, body) {
  const f = path.join(dir, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, body);
  return f;
}
const pg = (pos, body = '') => `---\ntitle: t\nsidebar_position: ${pos}\n---\n\n${body}\n`;

test('sidebar_position collisions include subfolder category positions', () => {
  const d = tmp();
  wr(d, 'index.mdx', pg(0));
  wr(d, 'a/index.mdx', pg(1));
  wr(d, 'a/x.mdx', pg(1));
  wr(d, 'a/y.mdx', pg(2));
  wr(d, 'a/sub/_category_.json', JSON.stringify({ label: 's', position: 2 }));
  wr(d, 'a/sub/z.mdx', pg(1));
  wr(d, 'b/index.mdx', pg(1));
  assert.deepEqual(sidebarCollisions(d).map((h) => `${h.file}: ${h.msg}`), [
    'a: sidebar_position 2 shared by sub/, y.mdx',
    '.: sidebar_position 1 shared by a/, b/',
  ]);
});

test('orphan pages: start page and generated sources page are exempt', () => {
  const d = tmp();
  wr(d, 'index.mdx', pg(0, '[a](./sec/a.mdx)'));
  wr(d, 'reference/sources.mdx', pg(1));
  wr(d, 'sec/a.mdx', pg(1, '[b](b.mdx) [self](./a.mdx) [c](/sec/c#x) `[d](./d.mdx)`'));
  wr(d, 'sec/b.mdx', pg(2));
  wr(d, 'sec/c.mdx', pg(3));
  wr(d, 'sec/d.mdx', pg(4, '[a](./a.mdx)'));
  wr(d, 'sec/index.mdx', pg(0));
  assert.deepEqual(orphanPages(d).map((h) => h.file), [path.join('sec', 'd.mdx'), path.join('sec', 'index.mdx')]);
});

test('resolveDoc handles extensionless and folder links', () => {
  const d = tmp();
  const a = wr(d, 'x/a.mdx', '');
  const i = wr(d, 'y/index.mdx', '');
  assert.equal(resolveDoc(d, a, '../y/'), i);
  assert.equal(resolveDoc(d, i, '/x/a'), a);
  assert.equal(resolveDoc(d, a, 'https://e.com'), null);
});

test('community survey end date must cover community pages', () => {
  const d = tmp();
  wr(d, 'index.mdx', '| 기준 | 값 |\n| --- | --- |\n| 커뮤니티 조사 | 2025-10-22 ~ 2026-10-23 |\n');
  wr(d, 'json-ui/community-reports.mdx', '---\ndate: 2027-01-01\n---\n\n2026-10-01 보고\n\n```\n2026-12-31\n```\n');
  assert.deepEqual(communityDateHits(d), []);
  wr(d, 'json-ui/community-reports-x.mdx', 'a\n2026-11-25 보고\n');
  assert.deepEqual(communityDateHits(d).map((h) => h.msg), [`커뮤니티 조사 ends 2026-10-23 but ${path.join('json-ui', 'community-reports-x.mdx')}:2 mentions 2026-11-25`]);
});

test('stale English: a Korean page committed after its English twin is reported', () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'stale-'));
  const git = (...a) => execFileSync('git', a, { cwd: repo, env: { ...process.env, GIT_AUTHOR_DATE: process.env.D, GIT_COMMITTER_DATE: process.env.D } });
  const en = 'i18n/en/docusaurus-plugin-content-docs/current';
  fs.mkdirSync(path.join(repo, 'docs'), { recursive: true });
  fs.mkdirSync(path.join(repo, en), { recursive: true });
  git('init', '-q');
  git('config', 'user.email', 't@t');
  git('config', 'user.name', 't');
  for (const [file, date] of [['docs/a.mdx', '2026-01-01T00:00:00Z'], [`${en}/a.mdx`, '2026-01-01T00:00:00Z'], ['docs/b.mdx', '2026-01-01T00:00:00Z'], [`${en}/b.mdx`, '2026-01-01T00:00:00Z'], ['docs/a.mdx', '2026-02-01T00:00:00Z']]) {
    fs.appendFileSync(path.join(repo, file), 'x\n');
    process.env.D = date;
    git('add', '-A');
    git('commit', '-qm', file);
  }
  delete process.env.D;
  assert.deepEqual(staleEnglishHits(repo).map((h) => h.file), ['a.mdx']);
});
