import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { claude, codex } from './make.js';
import { collect, groups, nameOf, save, shape } from '../src/ledger.js';
import { main } from '../src/cli.js';

const P = (text, day = 1, cwd = '/w') => ({ text, t: Date.UTC(2026, 10, day), tool: 'claude', cwd, id: 'x' });
test('files, numbers and quotes do not make a prompt different', () => { assert.equal(shape('Fix the tests in src/a.js, line 40'), shape('fix the tests in lib/b.ts line 7')); });
test('groups wordings, counts days, ignores one-offs and small talk', () => {
  const g = groups([P('run the tests and fix what fails', 1), P('Run the tests and fix what fails.', 2), P('run the tests, then fix what fails', 3), P('ok', 1), P('ok', 2), P('ok', 3), P('add a dark theme to the settings page', 1), P('go on with the plan', 5), P('go on with the plan', 5), P('go on with the plan', 5)]);
  assert.equal(g.length, 1); assert.equal(g[0].n, 3); assert.equal(g[0].days, 3);
});
test('different requests stay apart', () => { const a = ['write a unit test for the parser', 'write a commit message for the changes', 'write a readme for the project'].flatMap((t) => [P(t, 1), P(t, 2), P(t, 3)]); assert.equal(groups(a).length, 3); });
test('works without spaces between words', () => { const g = groups([P('帮我检查一下代码有没有问题', 1), P('帮我检查一下代码有没有问题。', 2), P('请帮我检查一下代码有没有问题', 3)]); assert.equal(g.length, 1); assert.equal(g[0].n, 3); });
test('a year of history is fast', () => { const r = []; for (let i = 0; i < 20000; i++) r.push(P(`please ${['fix', 'add', 'move', 'test'][i % 4]} the ${i.toString(36)} ${(i * 7).toString(36)} part of module ${(i % 900).toString(36)}`, 1 + (i % 28))); const t = Date.now(); groups(r); assert.ok(Date.now() - t < 8000, `${Date.now() - t} ms`); });
test('saves one file for each tool and never overwrites by itself', () => { const d = mkdtempSync(join(tmpdir(), 'pl-')), g = { text: 'Run the tests: fix "what" fails', others: ['x --> y'] }, f = save(g, 'fix-tests', d); assert.equal(f.length, 2); const s = readFileSync(f[0], 'utf8'); assert.match(s, /^---\nname: fix-tests\ndescription: "Run the tests: fix \\"what\\" fails"\n---\n\nRun the tests/); assert.equal(s.match(/-->/g).length, 1); assert.throws(() => save(g, 'fix-tests', d), /already there/); assert.throws(() => save(g, '../x', d), /cannot be a name/); });
test('names', () => { assert.equal(nameOf('Run the tests and fix what fails in src/a.js'), 'run-tests-fix'); assert.equal(nameOf('帮我检查'), 'my-prompt'); });
test('from real log shapes to a saved command', async () => {
  const d = mkdtempSync(join(tmpdir(), 'pc-')), env = { CLAUDE_CONFIG_DIR: join(d, 'c'), CODEX_HOME: join(d, 'x') }; for (let i = 0; i < 3; i++) claude(env.CLAUDE_CONFIG_DIR, `${i}1111111-1111-4111-8111-111111111111`, '/w', ['review the diff like a strict senior engineer', ['Bash', { command: 'git diff' }]], { start: Date.UTC(2026, 11, 10 + i) }); codex(env.CODEX_HOME, '91111111-1111-4111-8111-111111111111', '/w', ['Review the diff like a strict senior engineer!']);
  assert.equal(collect(env).length, 4); let t = ''; const run = async (...a) => { t = ''; return main(a, { env, cwd: d, home: d, now: Date.UTC(2026, 11, 27), out: (x) => { t += x; } }); };
  await run(); assert.match(t, /4x {2}review the diff/); await run('save', '1', 'strict-review'); assert.match(t, /\/strict-review/); assert.ok(existsSync(join(d, '.agents/skills/strict-review/SKILL.md'))); await run('find', 'senior'); assert.match(t, /strict senior/); await assert.rejects(run('show', '9'), /1 to 1/); await assert.rejects(run('nope'), /Unknown/);
});
