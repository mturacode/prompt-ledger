import { homedir } from 'node:os';
import { collect, groups, nameOf, save, search } from './ledger.js';

const HELP = `prompt-ledger - the prompts you keep typing, turned into commands

  prompt-ledger                  what you type again and again
  prompt-ledger show <n>         every wording of one of them
  prompt-ledger save <n> [name]  make it a command for Claude Code and Codex
  prompt-ledger find <words>     search everything you ever typed

  --here       save into this project instead of your home folder
  --days N     how far back to look (default 90)      --min N   typed at least N times (default 3)
  --force      replace a command of the same name     --json

Reads the logs Claude Code and Codex already keep. Nothing leaves your machine.`;
export async function main(argv, { env = process.env, cwd = process.cwd(), home = homedir(), now = Date.now(), out = (s) => process.stdout.write(`${s}\n`) } = {}) {
  const o = { _: [] }; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a === '--days' || a === '--min') { o[a.slice(2)] = Number(argv[++i]); if (!(o[a.slice(2)] > 0)) throw new Error(`${a} needs a number above 0`); } else if (['--here', '--json', '--force', '--help', '-h'].includes(a)) o[a.replace(/^-+/, '')] = true; else if (a.startsWith('--')) throw new Error(`Unknown option ${a}`); else o._.push(a); }
  const [cmd = 'list', ...a] = o._; if (o.help || o.h || cmd === 'help') { out(HELP); return 0; } if (!['list', 'show', 'save', 'find'].includes(cmd)) throw new Error(`Unknown command "${cmd}". Try: prompt-ledger help`);
  const color = process.stdout.isTTY && !env.NO_COLOR, B = (s) => (color ? `\x1b[1m${s}\x1b[0m` : s), D = (s) => (color ? `\x1b[2m${s}\x1b[0m` : s), one = (s, w = 96) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > w ? `${t.slice(0, w - 1)}…` : t; }, day = (t) => new Date(t).toISOString().slice(0, 10);
  const all = collect(env, { since: cmd === 'find' && !o.days ? 0 : now - (o.days ?? 90) * 864e5 });
  if (cmd === 'find') { if (!a.length) throw new Error('What should I look for?'); const r = search(all, a.join(' ')); if (o.json) out(JSON.stringify(r, null, 1)); else out(r.length ? r.slice(0, 30).map((p) => `${D(day(p.t))}  ${one(p.text, 110)}`).join('\n') + (r.length > 30 ? `\n${D(`and ${r.length - 30} more`)}` : '') : 'Nothing found.'); return 0; }
  const g = groups(all, { min: o.min ?? 3 }), pick = () => { const x = g[Number(a[0]) - 1]; if (!x) throw new Error(`Give a number from the list, 1 to ${g.length}`); return x; };
  if (cmd === 'show') { const x = pick(); out(o.json ? JSON.stringify(x, null, 1) : [B(x.text), '', ...x.others.map((t) => `${D('or')}  ${one(t, 110)}`)].join('\n')); return 0; }
  if (cmd === 'save') { const x = pick(), name = a[1] ?? nameOf(x.text), f = save(x, name, o.here ? cwd : home, { force: o.force }); out(`Saved. Next time type ${B(`/${name}`)} in Claude Code or ${B(`$${name}`)} in Codex.\n${f.map((p) => D(`  ${p}`)).join('\n')}`); return 0; }
  if (o.json) { out(JSON.stringify(g, null, 1)); return 0; } if (!all.length) { out('No Claude Code or Codex prompts found on this machine.'); return 0; }
  if (!g.length) { out(`${all.length} prompts, and none typed ${o.min ?? 3} times on different days. Nothing to save.`); return 0; }
  const spare = g.reduce((s, x) => s + x.typed - Math.round(x.typed / x.n), 0); out([`${B(`${g.length} prompts you keep retyping`)}${D(`, out of ${all.length} in ${o.days ?? 90} days. About ${spare.toLocaleString('en')} characters typed again.`)}`, '', ...g.slice(0, 15).map((x, i) => `${B(String(i + 1).padStart(3))}  ${String(x.n).padStart(3)}x  ${one(x.text, 88)}${x.wordings > 1 ? D(`  ${x.wordings} wordings`) : ''}`), '', D('Make one a command: prompt-ledger save 1')].join('\n')); return 0;
}
