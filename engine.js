// Rules and state. No drawing in here.
const FEE = 5, KEY = 'paydirt2', SALT = 92;
let S;
const M = new Map(), memo = (k, f) => { if (!M.has(k)) M.set(k, f()); return M.get(k) };
const rnd = () => { S.seed = (S.seed + 1) | 0; return rng(hash(S.salt, S.seed))() };
const pick = a => a[Math.floor(rnd() * a.length)];
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), sum = a => a.reduce((x, y) => x + y, 0), r1 = x => Math.round(x * 10) / 10;

/* ---------- players and games ---------- */
const poisson = (l, r) => { const L = Math.exp(-l); let k = 0, p = r(); while (p > L) { k++; p *= r() } return k };
const evMean = (sp, pos) => memo('em' + sp + pos, () => E[sp][pos].map((e, i) => { const r = rng(hash(sp, pos, i)); let s = 0; for (let k = 0; k < 400; k++)s += e.f(r)[1]; return s / 400 }));
const pool = sp => memo('pool' + sp, () => {
  const r = rng(hash('pool', sp)), names = shuffle(FIRST.flatMap(f => LAST.map(l => [f, l])), r), tm = Object.keys(T[sp]), out = [];
  for (const [pos, c] of Object.entries(SP[sp].count)) for (let i = 0; i < c; i++) {
    const [f, l] = names.pop(), q = 1.5 - 1.02 * Math.pow(i / c, .55) + (r() - .5) * .07;
    out.push({ id: out.length, f, l, n: f + ' ' + l, s: f[0] + '. ' + l, pos, tm: tm[Math.floor(r() * tm.length)], no: ri(r, 1, 98), q, proj: r1(sum(E[sp][pos].map((e, k) => e.r * (e.neg ? 1 : q) * evMean(sp, pos)[k]))) })
  }
  for (const pos in SP[sp].count) { const a = out.filter(p => p.pos === pos).sort((x, y) => y.proj - x.proj), d = Math.round(SP[sp].slots.filter(s => s[1].includes(pos)).reduce((t, s) => t + 1 / s[1].length, 0) * 11), base = a[Math.min(d, a.length - 1)].proj; a.forEach(p => p.v = r1(p.proj - base)) }
  [...out].sort((a, b) => b.v - a.v).forEach((p, i) => p.adp = i + 1); return out
});
const gameOf = (sp, tm, w) => memo(`g${S.salt}${sp}${tm}${w}`, () => { const a = shuffle(Object.keys(T[sp]), rng(hash(S.salt, 'sch', sp, w))), i = a.indexOf(tm), k = i >> 1; return { opp: a[i ^ 1], home: i % 2 === 0, t0: [0, .3, .64][k % 3], d: .36, f: .88 + (hash(S.salt, sp, a[i ^ 1], w) % 100) / 380 } });
const status = (sp, id, w) => { const h = hash(S.salt, 'st', sp, id, w) % 100; return h < 5 ? 'OUT' : h < 13 ? 'Q' : '' };
const wp = (sp, id, w) => { const p = pool(sp)[id], s = status(sp, id, w); return s === 'OUT' ? 0 : r1(p.proj * gameOf(sp, p.tm, w).f * (s === 'Q' ? .8 : 1)) };
const perf = (sp, id, w) => memo(`p${S.salt}${sp}.${id}.${w}`, () => {
  const p = pool(sp)[id], g = gameOf(sp, p.tm, w), r = rng(hash(S.salt, 'pf', sp, id, w)), st = status(sp, id, w), dnp = st === 'OUT' || st === 'Q' && r() < .2, ev = [];
  if (!dnp) for (const e of E[sp][p.pos]) { const n = poisson(e.r * (e.neg ? 1 : p.q * g.f), r); for (let i = 0; i < n; i++) { const [x, v, s] = e.f(r); ev.push({ t: g.t0 + (x === 'clean sheet' || x === 'gets the win' ? .999 : r()) * g.d, x, v, s, id }) } }
  ev.sort((a, b) => a.t - b.t); return { ev, dnp }
});
const at = (sp, id, w, t) => sum(perf(sp, id, w).ev.map(e => e.t <= t ? e.v : 0));
const line = (sp, id, w, t) => { const o = {}; for (const e of perf(sp, id, w).ev) if (e.t <= t) for (const k in e.s) o[k] = (o[k] || 0) + e.s[k]; return Object.entries(o).map(([k, v]) => v + ' ' + k).join(', ') };

/* ---------- lineups ---------- */
const slots = sp => SP[sp].slots, size = sp => slots(sp).length + SP[sp].bench;
const best = (sp, ro, w) => { const left = [...ro].sort((a, b) => wp(sp, b, w) - wp(sp, a, w) || pool(sp)[b].proj - pool(sp)[a].proj), out = slots(sp).map(() => null); for (const flex of [0, 1]) slots(sp).forEach(([, el], i) => { if ((el.length > 1) !== !!flex) return; const k = left.findIndex(id => el.includes(pool(sp)[id].pos)); if (k >= 0) out[i] = left.splice(k, 1)[0] }); return out };
const lineup = (L, i, w) => i ? best(L.sp, L.ro[i], w) : L.mine;
const fix = L => { L.mine = slots(L.sp).map((_, i) => L.ro[0].includes(L.mine?.[i]) ? L.mine[i] : null); L.mine.forEach((x, i) => { if (x == null) { const el = slots(L.sp)[i][1], b = L.ro[0].filter(id => !L.mine.includes(id) && el.includes(pool(L.sp)[id].pos)).sort((a, b) => wp(L.sp, b, L.week) - wp(L.sp, a, L.week))[0]; L.mine[i] = b ?? null } }) };
const score = (L, i, w, t = 1) => r1(sum(lineup(L, i, w).map(id => id == null ? 0 : at(L.sp, id, w, t))));
const projT = (L, i, w) => r1(sum(lineup(L, i, w).map(id => id == null ? 0 : wp(L.sp, id, w))));
const winP = (L, a, b, w, t) => { let d = 0, v = 1; for (const [i, s] of [[a, 1], [b, -1]]) for (const id of lineup(L, i, w)) { if (id == null) continue; const g = gameOf(L.sp, pool(L.sp)[id].tm, w), rem = 1 - cl((t - g.t0) / g.d, 0, 1), x = wp(L.sp, id, w); d += s * (at(L.sp, id, w, t) + rem * x); v += rem * (x * .55) ** 2 } return t >= 1 ? (d > 0 ? 1 : 0) : 1 / (1 + Math.exp(-1.7 * d / Math.sqrt(v))) };

/* ---------- season ---------- */
const REG = L => L.size === 4 ? 6 : 7, WEEKS = L => SP[L.sp].b ? 4 : REG(L) + 2;
const wk = (L, w = L.week) => SP[L.sp].b ? ['Round of 16', 'Quarterfinals', 'Semifinals', 'Final'][w] : w < REG(L) ? `${SP[L.sp].u} ${w + 1}` : w === REG(L) ? 'Semifinals' : 'Championship';
const matchups = (L, w) => { const R = REG(L), n = L.size; if (w === R) return [[L.seeds[0], L.seeds[3]], [L.seeds[1], L.seeds[2]]]; if (w > R) return [L.fin, L.third]; const a = [...Array(n).keys()], h = a.slice(1), k = w % (n - 1), c = [0, ...h.slice(k), ...h.slice(0, k)]; return a.slice(0, n / 2).map(i => [c[i], c[n - 1 - i]]) };
const table = L => { const t = L.m.map((m, i) => ({ i, n: m.n, w: 0, l: 0, pf: 0 })); L.res.slice(0, REG(L)).forEach((s, w) => matchups(L, w).forEach(([a, b]) => { const x = s[a] >= s[b] ? a : b, y = x === a ? b : a; t[x].w++; t[y].l++; t[a].pf += s[a]; t[b].pf += s[b] })); return t.sort((a, b) => b.w - a.w || b.pf - a.pf) };
const pot = L => L.buy * L.m.filter(x => x.paid).length, fee = t => Math.round(t * FEE / 100);
const prizes = L => { const t = L.buy * L.size, net = t - fee(t), a = SPLIT[L.split][1].map(p => Math.floor(net * p / 100)); a[0] += net - sum(a); return a };
const usd = c => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const tx = (amt, l, ts = Date.now()) => { S.bal += amt; S.tx.unshift({ amt, l, ts }) };
const note = (x, lid) => { S.nt.unshift({ x, lid, ts: Date.now(), n: 1 }); S.nt.length = Math.min(S.nt.length, 30) };
const rate = (sp, d) => { const o = S.r[sp]; S.r[sp] = cl(o + d, 40, 99); S.rd[sp] = (S.rd[sp] || 0) + S.r[sp] - o };
const overall = () => Math.round(sum(Object.values(S.r)) / 6);
const say = (L, i, x) => { L.chat.push({ i, x, ts: Date.now() }); if (L.chat.length > 60) L.chat.shift() };

const mk = (name, sp, buy, size, split, n, paid, me) => { const f = shuffle(FRIENDS, rnd), L = { id: 'l' + (++S.n), name, sp, buy, size, split, phase: 'fill', week: 0, chat: [], res: [], code: Array.from({ length: 6 }, () => pick([...'ABCDEFGHJKMNPQRSTUVWXYZ23456789'])).join(''), m: [{ n: 'You', paid: !!me }] }; for (let i = 1; i < n; i++)L.m.push({ n: f[i], paid: i <= paid }); return L };
const fill = L => { const f = shuffle(FRIENDS, rnd).filter(n => !L.m.some(m => m.n === n)); while (L.m.length < L.size) L.m.push({ n: f.pop(), paid: true }); L.m.forEach((m, i) => { if (i) m.paid = true }) };
const ready = L => {
  if (L.phase !== 'fill' || L.m.length < L.size || L.m.some(m => !m.paid)) return; L.phase = 'draft';
  if (SP[L.sp].b) { L.sch = shuffle(SCHOOLS, rnd); L.picks = L.m.map((_, i) => i ? auto(L, [], .75) : []); L.out = Array(15).fill(null) }
  else { L.ro = L.m.map(() => []); L.ord = shuffle(L.m.map((_, i) => i), rnd); L.log = []; L.q = [] }
};

/* ---------- draft ---------- */
const clock = (L, n = L.log.length) => { const r = Math.floor(n / L.size), i = n % L.size; return L.ord[r % 2 ? L.size - 1 - i : i] };
const free = L => { const t = new Set(L.ro.flat()); return pool(L.sp).filter(p => !t.has(p.id)) };
const openSlots = (L, i) => best(L.sp, L.ro[i], 0).map((x, k) => x == null ? slots(L.sp)[k] : null).filter(Boolean);
const mustFill = (L, i) => { const o = openSlots(L, i), left = size(L.sp) - L.ro[i].length; return left <= o.length ? o : null };
const canTake = (L, i, p, m = mustFill(L, i)) => { return !m || m.some(s => s[1].includes(p.pos)) };
const auto1 = (L, i, z) => { if (!i) for (const id of L.q) { const p = pool(L.sp)[id]; if (!L.ro.flat().includes(id) && canTake(L, 0, p)) return p } const o = openSlots(L, i), m = mustFill(L, i), have = {}, cnt = k => have[k] ??= L.ro[i].filter(id => pool(L.sp)[id].pos === k).length; return free(L).filter(p => canTake(L, i, p, m)).map(p => { const need = o.some(s => s[1].includes(p.pos)), strict = slots(L.sp).filter(s => s[1].length === 1 && s[0] === p.pos).length; return [p.v + (need ? 0 : -3 - 3 * Math.max(0, cnt(p.pos) - strict)) + rnd() * z, p] }).sort((a, b) => b[0] - a[0])[0][1] };
const take = (L, p) => { const i = clock(L); L.ro[i].push(p.id); L.log.push([i, p.id]); L.q = L.q.filter(x => x !== p.id); if (L.log.length >= L.size * size(L.sp)) { L.phase = 'season'; L.mine = null; L.week = 0; fix(L); L.mine = best(L.sp, L.ro[0], 0); say(L, -1, 'Draft complete. ' + wk(L) + ' is up next.'); note(`${L.name}: the draft is done and your lineup is set.`, L.id) } };

/* ---------- playing a week ---------- */
const finish = L => {
  const w = L.week, sc = L.m.map((_, i) => r1(score(L, i, w))), mu = matchups(L, w), me = mu.find(x => x.includes(0)), win = ([a, b]) => sc[a] >= sc[b] ? a : b, lose = p => p.find(x => x !== win(p));
  const pre = me ? winP(L, 0, me.find(x => x), w, 0) : 0, top = L.m.map((m, i) => i).filter(i => mu.flat().includes(i)).sort((a, b) => sc[b] - sc[a])[0], nm = i => L.m[i].n;
  L.res.push(sc); L.live = null;
  if (me) { const won = win(me) === 0; rate(L.sp, (won ? 1 - pre : -pre) * 3); S.rec[won ? 0 : 1]++; if (won) S.dv.t[0].p += 40; note(`${L.name}: you ${won ? 'beat' : 'lost to'} ${nm(me.find(x => x))}, ${sc[0].toFixed(1)} to ${sc[me.find(x => x)].toFixed(1)}.`, L.id) }
  say(L, -1, `${wk(L, w)} is final. ${mu.map(p => `${nm(win(p))} ${sc[win(p)].toFixed(1)}, ${nm(lose(p))} ${sc[lose(p)].toFixed(1)}`).join('. ')}.`);
  if (top) say(L, top, pick(['High score of the week. Screenshot it.', `${sc[top].toFixed(1)} and I left points on the bench.`, 'Told you all at the draft.', 'Somebody check on whoever just lost.']));
  else if (me) { const o = me.find(x => x); say(L, o, win(me) ? 'Good win, I’ll see you in the playoffs.' : pick(['That was a robbery.', 'My whole bench outscored my starters.', 'I need a new running back and a new personality.'])) }
  L.week++; const R = REG(L);
  if (L.week === R) { L.seeds = table(L).slice(0, 4).map(x => x.i); say(L, -1, `Playoffs are set: ${L.seeds.map(nm).join(', ')}.`) }
  if (L.week === R + 1) { L.fin = mu.map(win); L.third = mu.map(lose) }
  if (L.week === R + 2) { const [f, t] = mu, a = [win(f), lose(f), win(t), lose(t)]; done(L, [...a, ...table(L).map(x => x.i).filter(i => !a.includes(i))].map((i, k) => ({ i, n: nm(i), r: k + 1 }))) }
  else { offer(L); fix(L) }
};
// Tied bracket players share the prizes for the places they cover, to the cent.
const done = (L, T) => { const P = prizes(L); for (let i = 0; i < T.length;) { let j = i; while (j < T.length && T[j].r === T[i].r) j++; const s = sum(P.slice(i, j)), e = Math.floor(s / (j - i)); for (let k = i; k < j; k++)T[k].p = e + (k - i < s - e * (j - i) ? 1 : 0); i = j } L.phase = 'done'; L.pay = T; L.offer = null; const me = T.find(x => !x.i); if (me.r === 1) S.titles.unshift({ n: L.name, sp: L.sp, ts: Date.now() }); if (me.p) { tx(me.p, 'Payout, ' + L.name); S.won += me.p } note(`${L.name} is final. You finished ${ord(me.r)}${me.p ? ` and were paid ${usd(me.p)}` : ''}.`, L.id); say(L, -1, `Season over. ${T[0].n} wins it${L.buy ? `, and the ${usd(pot(L))} pot has been paid out` : ''}.`) };

/* ---------- trades ---------- */
const val = (L, id) => { const p = pool(L.sp)[id]; return Math.max(0, p.v) + p.proj * .25 };
const okRoster = (L, i, out, inn) => best(L.sp, L.ro[i].filter(x => !out.includes(x)).concat(inn), 99).every(x => x != null);
const judge = (L, i, give, get) => { const a = sum(give.map(x => val(L, x))), b = sum(get.map(x => val(L, x))); if (!okRoster(L, i, get, give)) return [0, 'That would leave me short a starter.']; if (!okRoster(L, 0, give, get)) return [0, 'That would leave you short a starter.']; return a >= b * .97 ? [1, a > b * 1.25 ? 'Done, before you change your mind.' : 'Fair. Deal.'] : a > b * .85 ? [0, 'Close. Add a little more and I’ll do it.'] : [0, pick(['Not a chance.', 'You must think I started playing yesterday.', 'I’ll pretend you didn’t send that.'])] };
const swap = (L, i, give, get) => { L.ro[0] = L.ro[0].filter(x => !give.includes(x)).concat(get); L.ro[i] = L.ro[i].filter(x => !get.includes(x)).concat(give); fix(L); const nm = a => a.map(x => pool(L.sp)[x].n).join(' and '); say(L, -1, `Trade: You get ${nm(get)}. ${L.m[i].n} gets ${nm(give)}.`) };
const offer = (L, now) => { L.offer = null; if (L.week >= REG(L) || !now && rnd() > .55) return; const i = 1 + Math.floor(rnd() * (L.size - 1)), c = []; for (const g of L.ro[0]) for (const x of L.ro[i]) { const a = val(L, g), b = val(L, x), P = pool(L.sp); if (a > 4 && Math.abs(a - b) < 1.6 && P[g].pos !== P[x].pos && okRoster(L, 0, [g], [x]) && okRoster(L, i, [x], [g])) c.push([g, x]) } if (c.length) { const [give, get] = pick(c); L.offer = { i, give: [give], get: [get] }; note(`${L.name}: ${L.m[i].n} sent you a trade offer.`, L.id) } };

/* ---------- brackets ---------- */
const SEED = [1, 16, 8, 9, 5, 12, 4, 13, 6, 11, 3, 14, 7, 10, 2, 15], BP = [10, 20, 40, 80], gr = g => g < 8 ? 0 : g < 12 ? 1 : g < 14 ? 2 : 3;
const side = (P, g) => g < 8 ? [2 * g, 2 * g + 1] : [P[2 * (g - 8)] ?? null, P[2 * (g - 8) + 1] ?? null];
const auto = (L, P, k) => { P = Array.from({ length: 15 }, (_, g) => P[g] ?? null); for (let g = 0; g < 15; g++) { if (P[g] != null) continue; const [a, b] = side(P, g), x = (17 - SEED[a]) ** k, y = (17 - SEED[b]) ** k; P[g] = rnd() < x / (x + y) ? a : b } return P };
const bPts = (L, i) => sum(L.out.map((w, g) => w != null && L.picks[i][g] === w ? BP[gr(g)] : 0));
const bTable = L => { const a = L.m.map((m, i) => ({ i, n: m.n, t: bPts(L, i) })).sort((x, y) => y.t - x.t || x.i - y.i); a.forEach((x, k) => x.r = k && a[k - 1].t === x.t ? a[k - 1].r : k + 1); return a };
const bPlay = L => { let hit = 0, n = 0; for (let g = 0; g < 15; g++)if (gr(g) === L.week) { const [a, b] = side(L.out, g), x = (17 - SEED[a]) ** .8, y = (17 - SEED[b]) ** .8; L.out[g] = rnd() < x / (x + y) ? a : b; n++; if (L.picks[0][g] === L.out[g]) hit++ } rate('cbb', (hit / n - .55) * 4); say(L, -1, `${wk(L)} is final. ${bTable(L)[0].n} leads with ${bTable(L)[0].t}.`); L.week++; if (L.week > 3) done(L, bTable(L)); return [hit, n] };

/* ---------- picks and divisions ---------- */
const strength = (sp, t) => (hash(S.salt, 'str', sp, t) % 1000) / 1000;
const slate = n => { const r = rng(hash(S.salt, 'slate', n)), g = [], used = new Set(); const days = ['Thu 5:15 PM', 'Fri 7:00 PM', 'Sat 9:30 AM', 'Sat 1:00 PM', 'Sat 5:30 PM', 'Sun 10:00 AM', 'Sun 1:25 PM', 'Mon 5:15 PM']; const o = shuffle(['nfl', 'nfl', 'nfl', 'nba', 'nba', 'epl', 'epl', 'mlb', 'nhl', 'cbb'], r).slice(0, 8); for (const sp of o) { let a, h; do { [a, h] = shuffle(Object.keys(T[sp]), r) } while (used.has(sp + a) || used.has(sp + h)); used.add(sp + a).add(sp + h); const p = cl(.5 + (strength(sp, h) - strength(sp, a)) * .42 + .04, .12, .88), c = cl(p + (p - .5) * .38 + (r() - .5) * .14, .06, .94); g.push({ sp, a, h, p: r1(p * 100) / 100, c: Math.round(c * 100) / 100, w: r() < p ? 'h' : 'a', d: days[g.length], ra: recOf(sp, a, n, r), rh: recOf(sp, h, n, r) }) } return { n, g, k: {}, x: null, st: 0 } };
const recOf = (sp, t, n, r) => { const w = Math.round((5 + n % 6) * cl(strength(sp, t) * .7 + .15 + (r() - .5) * .1, 0, 1)); return w + '-' + (5 + n % 6 - w) };
const share = (g, s) => s === 'h' ? g.c : 1 - g.c, worthP = (g, s) => Math.min(100, Math.round(10 / share(g, s)));
const slPts = (s, i) => { const g = s.g[i], k = s.k[i]; return k && k === g.w ? worthP(g, k) * (s.x === i ? 2 : 1) : 0 };
const newDiv = (d, rv) => { const f = shuffle(FRIENDS, rnd).filter(n => n !== rv).slice(0, 8); return { d, k: 0, t: [{ n: 'You', p: 0, l: 0 }, { n: rv, p: 0, l: 0, z: .55 }, ...f.map(n => ({ n, p: 0, l: 0, z: rnd() }))].map((x, i) => ({ ...x, no: i ? ri(rnd, 1, 98) : 0, c: PAL[ri(rnd, 0, 7)] })) } };
const ladder = () => S.dv.t.map((x, i) => ({ ...x, i })).sort((a, b) => b.p - a.p || a.i - b.i);
const settle = () => {
  const s = S.sl, me = sum(s.g.map((_, i) => slPts(s, i))); let bestP = null;
  s.g.forEach((g, i) => { const k = s.k[i]; if (!k) return; const won = k === g.w; rate(g.sp, (won ? 1 : 0) * 2.4 - share(g, k) * 2.4); S.pk[won ? 0 : 1]++; if (won && (!S.bold || share(g, k) < S.bold.s)) bestP = S.bold = { t: g[k], o: g[k === 'h' ? 'a' : 'h'], s: share(g, k), sp: g.sp } });
  S.dv.t.forEach((x, i) => { x.l = i ? Math.max(12, Math.round(78 + x.z * 34 + (6 - S.dv.d) * 3 + (rnd() + rnd() + rnd() - 1.5) * 62)) : me; x.p += x.l });
  const rv = S.dv.t[1].l, out = { me, rv, bestP }; S.rv[me >= rv ? 0 : 1]++; S.hist.push(overall()); if (S.hist.length > 24) S.hist.shift(); S.dv.k++;
  if (S.dv.k >= 4) { const r = ladder().findIndex(x => !x.i) + 1, d = S.dv.d, nd = r <= 3 ? Math.max(1, d - 1) : r >= 8 ? Math.min(5, d + 1) : d; out.end = { r, d, nd }; S.dv = newDiv(nd, S.rn); note(`Month over: you finished ${ord(r)} in ${DIV[d].n}${nd < d ? ' and move up to ' + DIV[nd].n : nd > d ? ' and drop to ' + DIV[nd].n : ''}.`) }
  S.tk.forEach(k => { if (!k.v && --k.w <= 0 && !k.due) { k.due = 1; note('A hot take is due. Were you right?') } });
  s.done = 1; s.me = me; return out
};

/* ---------- start ---------- */
const seedState = (salt = SALT) => {
  M.clear(); const now = Date.now(), day = 864e5;
  S = { v: 2, salt, seed: 7, n: 0, bal: 0, tx: [], leagues: [], won: 0, rec: [0, 0], pk: [0, 0], titles: [], nt: [], me: { n: '', no: 1, c: '#cf2e18' }, r: { nfl: 79, nba: 71, cbb: 66, epl: 74, mlb: 62, nhl: 58 }, rd: {}, hist: [58, 59, 59, 61, 60, 62, 63, 63, 65, 66], rn: 'Jordan', rv: [4, 3], lim: 20000, tk: [], ui: { tab: 'home' }, form: { name: '', sp: 'nfl', buy: 2500, size: 10, split: 'three' } };
  S.dv = newDiv(3, S.rn); tx(20000, 'Deposit', now - 60 * day);
  const add = (...a) => { const L = mk(...a); if (L.m[0].paid && L.buy) tx(-L.buy, 'Buy-in, ' + L.name, now - 58 * day); S.leagues.push(L); ready(L); return L };
  const run = (L, w) => { while (L.phase === 'draft') take(L, auto1(L, clock(L), clock(L) ? 4 : .5)); for (let i = 0; i < w && L.phase === 'season'; i++) { L.mine = best(L.sp, L.ro[0], L.week); finish(L) } };
  const b = add('Matchday Mafia', 'epl', 2000, 8, 'two', 8, 7, 1); run(b, 9);
  const a = add('Sunday Scaries', 'nfl', 2500, 10, 'three', 10, 9, 1); run(a, 4);
  const c = add('Tip-Off Club', 'nba', 2500, 8, 'three', 8, 7, 1), d = add('Bracket Busters', 'cbb', 1000, 8, 'all', 7, 6, 0);
  S.leagues = [a, c, d, b];
  offer(a, 1);
  a.chat = [{ i: 3, x: 'Who let me draft three running backs with bad knees' }, { i: 1, x: 'Your bench is a hospital' }, ...a.chat.slice(-2), { i: 4, x: 'Loser buys wings this week. No exceptions.' }];
  S.dv.t.forEach(x => x.p = 0); S.dv.t[0].p = 40; S.pk = [38, 26];
  for (const n of [1, 2]) { S.sl = slate(n); S.sl.g.forEach((g, i) => S.sl.k[i] = g.p >= .5 ? (i % 3 === 2 ? 'a' : 'h') : (i % 4 === 3 ? 'h' : 'a')); S.sl.x = 0; settle() }
  S.r = { nfl: 82, nba: 74, cbb: 68, epl: 77, mlb: 63, nhl: 59 }; S.rd = { nfl: 1.6, nba: -.8, epl: 1.1 }; S.hist = S.hist.slice(0, 10).concat(68, overall()); S.dv.t[0].p = ladder().filter(x => x.i)[2].p - 14; S.sl = slate(3); [0, 1, 2].forEach(i => S.sl.k[i] = S.sl.g[i].c > .5 ? 'h' : 'a'); S.sl.x = 1;
  S.tk = [{ x: 'SEA wins the division and nobody sees it coming', w: 2, ts: now - 20 * day }]; S.nt = S.nt.slice(0, 4).map((x, i) => ({ ...x, n: i < 2 ? 1 : 0 }));
  S.open = [['Gridiron Regulars', 'nfl', 5000, 12, 'three', 9], ['Hardwood Night Shift', 'nba', 1000, 10, 'two', 7], ['One Shining Pool', 'cbb', 2500, 12, 'three', 8], ['Top Four or Bust', 'epl', 2500, 10, 'three', 6], ['Seventh Inning', 'mlb', 1000, 8, 'all', 5], ['Empty Netters', 'nhl', 0, 8, 'all', 4]].map((o, k) => ({ k, o }))
};
