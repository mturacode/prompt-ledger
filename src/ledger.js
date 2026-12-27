import { files, read } from './logs.js';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PASTE = /```[\s\S]*?(?:```|$)|^\s*(?:at |>|\$ |\||Traceback|File ").*$/gm;
/** The prompt without its changing parts: files, numbers, quotes and links become placeholders. */
export const shape = (p) => p.replace(PASTE, ' ').toLowerCase().replace(/https?:\/\/\S+/g, ' ‹link› ').replace(/`[^`]*`|"[^"]*"|“[^”]*”/g, ' ‹text› ').replace(/@?(?:[\w.-]+\/)+[\w.-]*|@[\w./-]+|\b[\w-]+\.(?:[cm]?[jt]sx?|py|go|rs|md|json|ya?ml|css|html?|sql|vue|rb|java|kt|swift|sh|toml)\b/g, ' ‹file› ').replace(/#?\b\d[\d.,:]*\b/g, ' ‹n› ').replace(/[^\p{L}\p{N}‹›\s]/gu, ' ').replace(/\s+/g, ' ').trim();
/** Words, and pairs of characters for languages written without spaces. */
export const words = (s) => s.split(' ').flatMap((w) => (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(w) && w.length > 2 ? Array.from({ length: w.length - 1 }, (_, i) => w.slice(i, i + 2)) : [w])).filter(Boolean);
const like = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n || 1); };

export function collect(env = process.env, { since = 0 } = {}) {
  const out = []; for (const f of files(env)) { if (f.at < since) break; let s; try { s = read(f); } catch { continue; } if (s.sub) continue; for (const x of s.steps) if (x.kind === 'ask' && x.t >= since) out.push({ text: x.target, t: x.t, tool: s.tool, cwd: s.cwd, id: s.id }); } return out;
}

/** Groups prompts that say the same thing. Compared only with prompts that share a rare word, so years of history stay fast. */
export function groups(prompts, { min = 3 } = {}) {
  const exact = new Map(); for (const p of prompts) { const s = shape(p.text), w = words(s.replace(/‹\w+›/g, ' ')); if (w.length < 3 || p.text.length > 1500) continue; if (!exact.has(s)) exact.set(s, { set: new Set(words(s)), items: [] }); exact.get(s).items.push(p); }
  const all = [...exact.values()].sort((a, b) => b.items.length - a.items.length), freq = new Map(); for (const g of all) for (const w of g.set) freq.set(w, (freq.get(w) ?? 0) + 1); const at = new Map(), heads = [];
  for (const g of all) {
    const rare = [...g.set].filter((w) => !w.startsWith('‹')).sort((a, b) => freq.get(a) - freq.get(b)).slice(0, 5), seen = new Set(); let best = null, score = 0.66;
    for (const w of g.set) for (const h of (at.get(w) ?? []).slice(-300)) { if (seen.has(h)) continue; seen.add(h); const x = like(g.set, h.set); if (x >= score) { best = h; score = x; } }
    if (best) best.items.push(...g.items); else { heads.push(g); for (const w of rare.length ? rare : g.set) { if (!at.has(w)) at.set(w, []); at.get(w).push(g); } }
  }
  return heads.map((g) => { const c = new Map(); for (const p of g.items) c.set(p.text.trim(), (c.get(p.text.trim()) ?? 0) + 1); const best = [...c].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0][0], days = new Set(g.items.map((p) => new Date(p.t).toISOString().slice(0, 10))); return { text: best, n: g.items.length, wordings: c.size, others: [...c.keys()].filter((x) => x !== best).slice(0, 5), typed: g.items.reduce((a, p) => a + p.text.length, 0), projects: new Set(g.items.map((p) => p.cwd)).size, days: days.size, last: Math.max(...g.items.map((p) => p.t)) }; }).filter((g) => g.n >= min && g.days > 1).sort((a, b) => b.typed - a.typed);
}

export function search(prompts, q) { const w = q.toLowerCase().split(/\s+/).filter(Boolean); const seen = new Set(); return prompts.filter((p) => { const t = p.text.toLowerCase(); if (!w.every((x) => t.includes(x)) || seen.has(t)) return false; seen.add(t); return true; }).sort((a, b) => b.t - a.t); }

export const nameOf = (t) => (shape(t).replace(/‹\w+›/g, ' ').normalize('NFKD').replace(/ı/g, 'i').match(/[a-z]{3,}/g) ?? []).filter((w) => !/^(?:the|and|for|then|with|that|this|all|any|please|can|you|make|sure|now|bir|bunu|icin|lutfen)$/.test(w)).slice(0, 3).join('-') || 'my-prompt';
/** The same SKILL.md works in both tools: Claude Code reads .claude/skills, Codex reads .agents/skills. */
export function save(g, name, root, { force = false } = {}) {
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(name)) throw new Error(`"${name}" cannot be a name. Use small letters, digits and dashes.`);
  const body = `---\nname: ${name}\ndescription: ${JSON.stringify(g.text.replace(/\s+/g, ' ').slice(0, 180))}\n---\n\n${g.text.trim()}\n${g.others.length ? `\n<!-- Other ways you typed this. Keep what matters, then delete this note.\n${g.others.map((o) => `- ${o.replace(/\s+/g, ' ').replace(/--+>?/g, '-').slice(0, 300)}`).join('\n')}\n-->\n` : ''}`, out = [];
  for (const d of ['.claude/skills', '.agents/skills']) { const f = join(root, d, name, 'SKILL.md'); if (existsSync(f) && !force) throw new Error(`${f} is already there. Use another name, or --force.`); out.push(f); }
  for (const f of out) { mkdirSync(join(f, '..'), { recursive: true }); writeFileSync(f, body); } return out;
}
