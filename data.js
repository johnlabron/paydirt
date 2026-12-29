// Sports, clubs, scoring events and made-up players.
// To go live, replace pool(), gameOf(), status() and perf() with calls to a real stats feed.
const hash = (...a) => { let h = 2166136261; for (const c of a.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 };
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));

const FIRST = 'Dario,Jalen,Theo,Marcus,Kofi,Rafe,Emeka,Luca,Tobin,Silas,Andrei,Cole,Bastian,Idris,Mateo,Wes,Hugo,Quinn,Osei,Rory,Deion,Amari,Callum,Soren,Nico,Ezra,Malik,Tyrell,Jonah,Beck,Cormac,Lennox,Zane,Isaac,Ronan,Trey,Desmond,Kai,Anton,Percy'.split(',');
const LAST = 'Tillery,Brandvold,Quist,Varga,Okonde,Harrowgate,Pell,Sundqvall,Castellane,Mbarro,Draycott,Vosk,Fenwright,Achterby,Lomasi,Thackle,Kestrelle,Dunmoor,Yarwick,Bellgrave,Novakeen,Ridgewell,Stroud,Marchetti,Oyelade,Winterbourne,Caldera,Prewitt,Hollenbeck,Zabriskie,Tamsin,Ferro,Grantley,Osgood,Bexley,Rourke,Dellacroix,Umber,Kingsolver,Pascoe,Whitlock,Abara,Lindqvast,Cutter,Merriday,Solano,Trask,Ivers,Boateng-Reyes,Hale,Corrigan,Duvall,Ashcombe,Nakoa,Persaud,Vantrease,Colby,Rusk,Eastmond,Farrow'.split(',');
const FRIENDS = 'Maya,Dev,Chris,Tomas,Priya,Owen,Leah,Sam,Grace,Eli,Jade,Andre,Kira,Noah,Bri,Mateus,Tess,Jordan,Ana,Luke,Zoe,Ravi,Cam,Nina,Theo,Isla,Marco,Dana,Wyatt,Lena'.split(',');
const SCHOOLS = 'Harbor State,Cascade Tech,Red Mesa,Northfield,Bay Ridge,Prairie A&M,Eastlake,Fort Hollis,Summit Valley,Granite State,Palmetto Coast,Iron Range,Lakeview,Sand Hills,St. Brendan,Twin Forks'.split(',');
const PAL = [['#c8102e', '#ffffff'], ['#003594', '#ffc72c'], ['#4f2683', '#ffc62f'], ['#0c2340', '#e56020'], ['#f58426', '#0c2340'], ['#111111', '#ffb81c'], ['#6cabdd', '#1c2c5b'], ['#7a003c', '#f1b434']];
const T = {
  nfl: { SEA: ['#002244', '#69be28'], KC: ['#e31837', '#ffb81c'], BUF: ['#00338d', '#c60c30'], PHI: ['#004c54', '#a5acaf'], DAL: ['#003594', '#b0b7bc'], SF: ['#aa0000', '#c9a86a'], GB: ['#203731', '#ffb612'], DET: ['#0076b6', '#b0b7bc'], BAL: ['#241773', '#c5a020'], MIA: ['#008e97', '#fc4c02'], CIN: ['#fb4f14', '#111111'], MIN: ['#4f2683', '#ffc62f'] },
  nba: { BOS: ['#007a33', '#ffffff'], LAL: ['#552583', '#fdb927'], GSW: ['#1d428a', '#ffc72c'], NYK: ['#006bb6', '#f58426'], MIA: ['#98002e', '#f9a01b'], DEN: ['#0e2240', '#fec524'], OKC: ['#007ac1', '#ef3b24'], MIL: ['#00471b', '#eee1c6'], PHX: ['#1d1160', '#e56020'], DAL: ['#00538c', '#b8c4ca'], CHI: ['#ce1141', '#111111'], MIN: ['#0c2340', '#78be20'] },
  epl: { ARS: ['#ef0107', '#ffffff'], LIV: ['#c8102e', '#f6eb61'], MCI: ['#6cabdd', '#1c2c5b'], MUN: ['#da291c', '#fbe122'], CHE: ['#034694', '#ffffff'], NEW: ['#241f20', '#ffffff'], AVL: ['#670e36', '#95bfe5'], BHA: ['#0057b8', '#ffffff'], EVE: ['#003399', '#ffffff'], CRY: ['#1b458f', '#c4122e'], FUL: ['#ffffff', '#111111'], BOU: ['#da291c', '#111111'] },
  mlb: { SEA: ['#0c2c56', '#00a3a3'], LAD: ['#005a9c', '#ffffff'], NYY: ['#0c2340', '#ffffff'], BOS: ['#bd3039', '#0c2340'], CHC: ['#0e3386', '#cc3433'], HOU: ['#002d62', '#eb6e1f'], ATL: ['#ce1141', '#13274f'], PHI: ['#e81828', '#ffffff'], SD: ['#2f241d', '#ffc425'], TOR: ['#134a8e', '#ffffff'], STL: ['#c41e3a', '#fedb00'], SF: ['#fd5a1e', '#27251f'] },
  nhl: { SEA: ['#001628', '#99d9d9'], BOS: ['#ffb81c', '#111111'], TOR: ['#00205b', '#ffffff'], EDM: ['#041e42', '#ff4c00'], NYR: ['#0038a8', '#ce1126'], COL: ['#6f263d', '#7fb2dd'], VGK: ['#b4975a', '#333f42'], DAL: ['#006847', '#ffffff'], FLA: ['#c8102e', '#b9975b'], TBL: ['#002868', '#ffffff'], CAR: ['#cc0000', '#111111'], LAK: ['#111111', '#a2aaad'] },
  cbb: Object.fromEntries(SCHOOLS.map((s, i) => [s, PAL[i % PAL.length]]))
};
// Each event: r = how often per game, neg = doesn't scale with skill, f = [text, points, stat line]
const yd = (r, a, b, k = 2) => a + Math.round(Math.pow(r(), k) * (b - a));
const E = {
  nfl: {
    QB: [{ r: 9, f: r => { const y = yd(r, 6, 48); return [`${y}-yard completion`, y * .04, { 'pass yd': y }] } }, { r: 1.7, f: r => { const y = yd(r, 2, 45); return [`${y}-yard touchdown pass`, 4 + y * .04, { 'pass yd': y, 'pass TD': 1 }] } }, { r: .7, neg: 1, f: () => ['Intercepted', -2, { INT: 1 }] }, { r: 1.5, f: r => { const y = yd(r, 3, 18); return [`scrambles for ${y}`, y * .1, { 'rush yd': y }] } }],
    RB: [{ r: 6, f: r => { const y = yd(r, 2, 26); return [`${y}-yard run`, y * .1, { 'rush yd': y }] } }, { r: .55, f: r => { const y = yd(r, 1, 32); return [`${y}-yard touchdown run`, 6 + y * .1, { 'rush yd': y, TD: 1 }] } }, { r: 2.4, f: r => { const y = yd(r, 2, 22); return [`${y}-yard catch`, .5 + y * .1, { rec: 1, 'rec yd': y }] } }],
    WR: [{ r: 4.6, f: r => { const y = yd(r, 5, 42); return [`${y}-yard catch`, .5 + y * .1, { rec: 1, 'rec yd': y }] } }, { r: .42, f: r => { const y = yd(r, 4, 60); return [`${y}-yard touchdown catch`, 6.5 + y * .1, { rec: 1, 'rec yd': y, TD: 1 }] } }],
    TE: [{ r: 3.6, f: r => { const y = yd(r, 4, 30); return [`${y}-yard catch`, .5 + y * .1, { rec: 1, 'rec yd': y }] } }, { r: .35, f: r => { const y = yd(r, 1, 25); return [`${y}-yard touchdown catch`, 6.5 + y * .1, { rec: 1, 'rec yd': y, TD: 1 }] } }]
  },
  nba: Object.fromEntries([['G', 3.4, 1.1, 2.2], ['F', 3.1, 1.9, 1.3], ['C', 2.7, 2.7, .9]].map(([p, a, b, c]) => [p, [{ r: a, f: r => { const n = ri(r, 4, 11); return [`scores ${n} in a row`, n, { pts: n }] } }, { r: b, f: r => { const n = ri(r, 2, 5); return [`pulls down ${n} boards`, n * 1.2, { reb: n }] } }, { r: c, f: r => { const n = ri(r, 2, 4); return [`dishes ${n} assists`, n * 1.5, { ast: n }] } }, { r: 1.2, f: r => r() < .6 ? ['with the steal', 3, { stl: 1 }] : ['with the block', 3, { blk: 1 }] }, { r: 1.6, neg: 1, f: () => ['turns it over', -1, { to: 1 }] }]])),
  epl: Object.fromEntries([['GK', 0, .02, 2.6], ['DEF', .07, .12, 2.6], ['MID', .24, .24, 2.8], ['FWD', .48, .17, 2.4]].map(([p, g, a, w]) => [p, [{ r: g, f: () => ['GOAL', p === 'FWD' ? 5 : p === 'MID' ? 6 : 7, { goal: 1 }] }, { r: a, f: () => ['with the assist', 3, { assist: 1 }] }, { r: w, f: r => p === 'GK' ? ['makes a save', 1, { save: 1 }] : r() < .5 ? ['shot on target', 1, { 'shot on target': 1 }] : ['wins the tackle', 1, { tackle: 1 }] }, { r: p === 'GK' || p === 'DEF' ? .38 : 0, f: () => ['clean sheet', 4, { 'clean sheet': 1 }] }, { r: .15, neg: 1, f: () => ['booked', -1, { yellow: 1 }] }]])),
  mlb: {
    P: [{ r: 5, f: () => ['strikes one out', 2, { K: 1 }] }, { r: 5.4, f: () => ['clean inning', 2.25, { IP: 1 }] }, { r: 2.1, neg: 1, f: () => ['gives up a run', -2, { ER: 1 }] }, { r: .42, f: () => ['gets the win', 4, { W: 1 }] }],
    ...Object.fromEntries(['IF', 'OF'].map(p => [p, [{ r: .95, f: () => ['singles', 3, { '1B': 1 }] }, { r: .32, f: () => ['doubles off the wall', 5, { '2B': 1 }] }, { r: .24, f: r => { const n = ri(r, 1, 3); return [n > 1 ? `${n}-run homer` : 'solo homer', 10 + n * 2, { HR: 1, RBI: n }] } }, { r: .7, f: () => ['drives in a run', 2, { RBI: 1 }] }, { r: .45, f: () => ['walks', 2, { BB: 1 }] }, { r: p === 'OF' ? .2 : .1, f: () => ['steals second', 5, { SB: 1 }] }]]))
  },
  nhl: {
    G: [{ r: 4.6, f: r => { const n = ri(r, 4, 9); return [`stops ${n} shots`, n * .6, { save: n }] } }, { r: 2.4, neg: 1, f: () => ['beaten for a goal', -3, { GA: 1 }] }, { r: .5, f: () => ['gets the win', 6, { W: 1 }] }],
    D: [{ r: .16, f: () => ['SCORES', 8, { goal: 1 }] }, { r: .5, f: () => ['with the assist', 5, { assist: 1 }] }, { r: 1.6, f: () => ['blocks the shot', 1.3, { block: 1 }] }, { r: 1.7, f: () => ['shot on goal', 1.5, { shot: 1 }] }],
    F: [{ r: .42, f: () => ['SCORES', 8, { goal: 1 }] }, { r: .55, f: () => ['with the assist', 5, { assist: 1 }] }, { r: 2.6, f: () => ['shot on goal', 1.5, { shot: 1 }] }]
  }
};
const sl = s => s.split(' ').map(x => { const [n, e] = x.split(':'); return [n, e ? e.split('/') : [n]] });
const SP = {
  nfl: { n: 'NFL', long: 'Football', i: 'fb', u: 'Week', slots: sl('QB RB RB WR WR TE FLEX:RB/WR/TE'), bench: 4, count: { QB: 28, RB: 52, WR: 60, TE: 26 }, how: 'Half a point per catch, a point per 10 yards, 6 for a touchdown, 4 for a passing touchdown.' },
  nba: { n: 'NBA', long: 'Basketball', i: 'bk', u: 'Week', slots: sl('G G F F C UTIL:G/F/C'), bench: 3, count: { G: 56, F: 56, C: 28 }, how: '1 a point, 1.2 a rebound, 1.5 an assist, 3 a steal or block, minus 1 a turnover.' },
  cbb: { n: 'March Madness', long: 'Brackets', i: 'br', u: 'Round', b: 1, how: '10, 20, 40, then 80 points for each correct pick by round.' },
  epl: { n: 'Premier League', long: 'Soccer', i: 'so', u: 'Matchday', slots: sl('GK DEF DEF DEF MID MID MID FWD FWD'), bench: 3, count: { GK: 26, DEF: 54, MID: 54, FWD: 40 }, how: '5 to 7 a goal, 3 an assist, 4 a clean sheet for defenders and keepers, 1 a shot on target, tackle or save.' },
  mlb: { n: 'MLB', long: 'Baseball', i: 'ba', u: 'Week', slots: sl('P P IF IF IF OF OF OF'), bench: 3, count: { P: 48, IF: 60, OF: 56 }, how: '3 a single, 5 a double or steal, 10 a homer plus 2 per run driven in. Pitchers get 2 a strikeout.' },
  nhl: { n: 'NHL', long: 'Hockey', i: 'ho', u: 'Week', slots: sl('G D D F F F UTIL:D/F'), bench: 3, count: { G: 26, D: 48, F: 72 }, how: '8 a goal, 5 an assist, 1.5 a shot. Goalies get 0.6 a save, 6 a win, minus 3 a goal allowed.' }
};
const SPLIT = { all: ['Winner takes all', [100]], two: ['70 / 30', [70, 30]], three: ['60 / 30 / 10', [60, 30, 10]] };
const DIV = [null,
  { n: 'Division 1', m: ['#ffb199', '#ffd23f', '#ff7d92'] }, { n: 'Division 2', m: ['#ffffff', '#a9bacb', '#eef4fa'] },
  { n: 'Division 3', m: ['#fff0b0', '#d99a17', '#ffe28a'] }, { n: 'Division 4', m: ['#fafafa', '#9d9fa4', '#ececec'] }, { n: 'Division 5', m: ['#f2c39c', '#96562a', '#e3a878'] }];
