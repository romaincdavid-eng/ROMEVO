// Moteur : tests -> niveau -> allures -> garde-fous -> programme. Aucun accès à la page ici.
const DAY = 864e5;
const s2d = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const d2s = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addD = (s, n) => { const d = s2d(s); d.setDate(d.getDate() + n); return d2s(d); };
const diffD = (a, b) => Math.round((s2d(b) - s2d(a)) / DAY);
const dow = s => (s2d(s).getDay() + 6) % 7; // lundi = 0
const monday = s => addD(s, -dow(s));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * clamp(p, 0, 1);
const DN = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

// ---------- Physiologie (équations de Daniels et Gilbert) ----------
const vo2 = v => -4.6 + 0.182258 * v + 0.000104 * v * v;               // v en m/min
const pct = t => 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t); // t en min
const vAt = o => (-0.182258 + Math.sqrt(0.182258 ** 2 + 4 * 0.000104 * (o + 4.6))) / (2 * 0.000104);
const vdotOf = (m, s) => vo2(m / (s / 60)) / pct(s / 60);
const raceTime = (vd, m) => { let a = m / 600, b = m / 30; for (let i = 0; i < 50; i++) { const t = (a + b) / 2; vo2(m / t) / pct(t) > vd ? a = t : b = t; } return a * 60; };
const v6 = vd => vAt(vd * pct(6)) * 0.06; // vitesse tenue 6 min = VMA de terrain, km/h

const TESTS = {
  six: { n: 'Demi-Cooper', q: 'dist', s: 360, k: .85 },
  cooper: { n: 'Cooper', q: 'dist', s: 720, k: .95 },
  t5: { n: '5 km chronométré', q: 'time', m: 5000, k: 1 },
  race: { n: 'Course récente', q: 'both', k: 1 },
  sprint: { n: 'Sprint 60 m', q: 'time', m: 60, k: 0 }
};
const testVdot = t => t.type === 'sprint' ? null : vdotOf(t.m, t.s);
const lastBy = tests => { const o = {}; for (const t of [...tests].sort((a, b) => a.date < b.date ? -1 : 1)) o[t.type + (t.type === 'race' ? t.m : '')] = t; return Object.values(o); };
// Niveau à une distance donnée. Tests faits à moins de 21 jours d'écart : moyenne pondérée (lissage).
// Plus éloignés : le nouveau remplace l'ancien du même type, et les autres types s'effacent peu à peu.
const SMOOTH = 21, kindOf = t => t.type + (t.type === 'race' ? t.m : ''), maxDate = a => a.reduce((x, t) => t.date > x ? t.date : x, '');
function level(tests, D) {
  const T = tests.filter(t => t.type !== 'sprint'), top = maxDate(T); let a = 0, b = 0;
  for (const t of T) {
    if (diffD(t.date, maxDate(T.filter(o => kindOf(o) === kindOf(t)))) > SMOOTH) continue;
    if (diffD(t.date, top) > SMOOTH * 3) continue;
    const w = Math.exp(-1.2 * Math.abs(Math.log(D / t.m))) * TESTS[t.type].k * Math.pow(.5, diffD(t.date, top) / SMOOTH);
    a += w * testVdot(t); b += w;
  }
  return b ? a / b : null;
}
function sprint60(tests) { // même règle pour le 60 m, en secondes
  const T = tests.filter(t => t.type === 'sprint'), top = maxDate(T); let a = 0, b = 0;
  for (const t of T) { const g = diffD(t.date, top); if (g > SMOOTH) continue; const w = Math.pow(.5, g / SMOOTH); a += w * t.s; b += w; }
  return b ? a / b : null;
}

const GOALS = {
  forme: { n: 'Forme et cardio', m: 0, min: 1, rec: 2, per: 6, max: 24, def: 8 },
  k5: { n: '5 km', m: 5000, min: 2, rec: 3, per: 7.5, max: 16, def: 8, taper: [.6], cap: 80 },
  k10: { n: '10 km', m: 10000, min: 2, rec: 3, per: 9.5, max: 18, def: 10, taper: [.55], cap: 100 },
  semi: { n: 'Semi-marathon', m: 21097.5, min: 2, rec: 3, per: 12, max: 22, def: 12, taper: [.7, .45], cap: 135 },
  mara: { n: 'Marathon', m: 42195, min: 3, rec: 4, per: 14, max: 32, def: 18, taper: [.8, .6, .35], cap: 180 },
  vma: { n: 'VMA et vitesse', m: 0, min: 2, rec: 3, per: 7.5, max: 12, def: 8 },
  sprint: { n: 'Sprint', m: 0, min: 2, rec: 2, per: 5, max: 12, def: 8 }
};

const penalty = (g, km) => g === 'mara' ? .10 * clamp((60 - km) / 60, 0, 1) : g === 'semi' ? .05 * clamp((40 - km) / 40, 0, 1) : 0;
function gain(vd, weeks, n) { // progression typique en %, volontairement prudente
  const r = vd < 35 ? 1.2 : vd < 45 ? .85 : vd < 55 ? .55 : .35;
  return r * 12 * (1 - Math.exp(-weeks / 12)) * [0, .35, .65, 1, 1.1, 1.2, 1.25][n] / 100;
}
function forecast(p, tests, today, peak) {
  const g = GOALS[p.goal], vd = level(tests, g.m || 2000, today);
  if (!vd) return null;
  const k = gain(vd, p.weeks, p.n), T = (f, km) => raceTime(vd * (1 + k * f), g.m) * (1 + penalty(p.goal, km));
  if (!g.m) return { vd, now: v6(vd), safe: v6(vd * (1 + k * .4)), real: v6(vd * (1 + k * .8)), amb: v6(vd * (1 + k * 1.3)) };
  return { vd, now: T(0, p.km), safe: T(.4, peak), real: T(.8, peak), amb: T(1.3, peak) };
}

// ---------- Allures, en s/km [rapide, lente] ----------
// Progression programmée : le niveau attendu monte de semaine en semaine, sans attendre un nouveau test.
// Repères : environ 3,5 à 5 % sur 10 km en 10 semaines chez des coureurs loisir (essai de 2014), gains rapides puis plateau.
const rise = (e, W) => { const x = Math.max(0, e - 1), X = Math.max(1, W - 1); return Math.min(1, (1 - Math.exp(-x / 12)) / (1 - Math.exp(-X / 12))); }; // semaines 1 et 2 au niveau du test
function growPlan(p, libre, tests, goalS, peak) {
  if (libre) { const H = p.slots.map(x => x[0]), aer = H.some(x => ['vmac', 'vmal', 'seuil', 'fart'].includes(x)); return { libre: 1, vd: level(tests, 2000) || 25, n: Math.min(6, H.length), mix: aer ? .8 : .45, sp: H.includes('sprint') ? 1 : 0 }; }
  const g = GOALS[p.goal], vd = level(tests, g.m || 2000) || 25, T = (g.taper || []).length, full = gain(vd, p.weeks, p.n), pen = penalty(p.goal, peak); let k = full * .8;
  if (g.m && goalS) { let a = vd * .7, b = vd * 1.6; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; raceTime(m, g.m) * (1 + pen) > goalS ? a = m : b = m; } k = clamp(a / vd - 1, full * .4, full * 1.3); }
  return { k, W: Math.max(2, p.weeks - T), pen, sp: 0 };
}
// e : semaines réellement faites ; e0 : semaines faites au moment du dernier test, qui redevient le point de départ
function growth(gr, e, e0 = 0) {
  if (gr.libre) { const x = clamp(e - e0 - (e0 ? 0 : 1), 0, 16); return { a: 1 + gr.mix * gain(gr.vd, x, gr.n), s: 1 + (gr.sp ? .025 * (1 - Math.exp(-clamp(e - 1, 0, 24) / 8)) : 0) }; }
  return { a: (1 + gr.k * rise(e, gr.W)) / (1 + gr.k * rise(e0, gr.W)), s: 1 };
}
function zones(tests, today, adj = 0, raceS = 0, raceM = 0, up = 1, upS = 1) {
  const L10 = (level(tests, 10000, today) || 25) * up, L2 = (level(tests, 2000, today) || 25) * up, k = 1 + adj / 100;
  const P = v => 60000 / v * k, vma = v6(L2) / .06;
  const sp = sprint60(tests), sv = (sp ? 60 / (sp - 1.1) : vma / up / 60 * 2.1) * 60 * upS; // vitesse max en m/min, 1,1 s perdue au départ
  const z = {
    J: [P(vAt(L10 * .6)), P(vAt(L10 * .5))], E: [P(vAt(L10 * .72)), P(vAt(L10 * .61))],
    T: [P(vAt(L10 * .885)), P(vAt(L10 * .85))], I: [P(vma * .96), P(vma * .92)],
    V: [P(vma * 1.02), P(vma * .98)], K: [P(vma * 1.07), P(vma * 1.02)], R: [P(vma * 1.14), P(vma * 1.08)],
    S: [60000 / (sv * 1.015), 60000 / (sv * .985)],
    A: [60000 / (sv * .96), 60000 / (sv * .91)],
    D: [1.02, .98].map(f => P(vAt(L2 * pct(12)) * f)), G: (p => [P(5e6 / p * 60 / 1e3 * 1.02), P(5e6 / p * 60 / 1e3 * .98)])(raceTime(level(tests, 5000) * up || 25, 5000)), // allures tenables sur 12 min et sur 5 km
    W: [660, 720], X: [900, 1200]
  };
  z.C = raceS ? [raceS / raceM * 1000 * .99 * k, raceS / raceM * 1000 * 1.01 * k] : z.T;
  return z;
}
const ZN = { J: 'Trot', E: 'Endurance fondamentale', T: 'Seuil', I: 'VMA longue', V: 'VMA', K: 'VMA courte', R: 'Vitesse', S: 'Sprint', A: 'Sprint contrôlé', W: 'Marche', X: 'Repos', C: 'Allure objectif', D: 'Allure 12 min', G: 'Allure 5 km' };
const HI = { X: .06, W: .12, J: .24, E: .36, C: .7, T: .66, I: .82, V: .88, K: .9, R: .95, S: 1, A: .96, D: .86, G: .84 };
const RPE = { E: '3-4', J: '2-3', T: '6-7', C: '6-8', I: '8', V: '8-9', K: '8', R: '8-9', S: '10', A: '9', W: '1', X: '-', D: '10', G: '10' };

// ---------- Séances : blocs {n, s:[{l, d (s) | m (mètres), z}]} ----------
const st = (l, z, o) => ({ l, z, ...o }), min = x => ({ d: Math.round(x * 60) }), sec = d => ({ d }), mt = m => ({ m });
const mid = r => (r[0] + r[1]) / 2;
const stepS = (s, z) => s.d || s.m / 1000 * mid(z[s.z]), stepM = (s, z) => s.m || s.d / mid(z[s.z]) * 1000;
const sum = (bl, z, f) => bl.reduce((a, b) => a + b.n * b.s.reduce((c, s) => c + f(s, z), 0), 0);
const dur = (bl, z) => sum(bl, z, stepS), dist = (bl, z) => sum(bl, z, stepM);

const FAM = { z30: 'vmac', v200: 'vmac', v300: 'vmac', v400: 'vmac', pyr: 'vmac', v600: 'vmal', v800: 'vmal', v1000: 'vmal', seuil: 'seuil', seuilL: 'seuil', fart: 'fart', hill: 'cote', hillL: 'cote', acc: 'sprint', fly: 'sprint', end: 'sprint', r5: 'race', r10: 'race', rH: 'race', rM: 'race' };
function workout(type, p, z, lim, kmCap, vma) {
  const slow = vma < 12, W = Math.round, w = [{ n: 1, s: [st('Échauffement', 'E', min(lim < 45 ? 10 : 15))] }], c = { n: 1, s: [st('Retour au calme', 'J', min(lim < 45 ? 5 : 8))] };
  const rest = (k, m) => sec(Math.max(45, Math.round(m / 1000 * mid(z[k]) * (vma < 13.5 ? 1 : .8) / 15) * 15));
  const D = {
    z30: () => { const r = W(lerp(6, 12, p)); return ['30/30', r, 5, r => [{ n: r, s: [st('Vite', 'K', sec(30)), st('Trot', 'J', sec(30))] }, { n: 1, s: [st('Récupération', 'J', min(3))] }, { n: r, s: [st('Vite', 'K', sec(30)), st('Trot', 'J', sec(30))] }]]; },
    v200: () => ['Répétitions de 200 m', W(lerp(8, 14, p)), 6, r => [{ n: r, s: [st('Vite', 'R', mt(200)), st('Trot', 'J', sec(75))] }]],
    v400: () => ['Répétitions de 400 m', W(lerp(6, 12, p)), 4, r => [{ n: r, s: [st('Vite', 'V', mt(400)), st('Trot', 'J', rest('V', 400))] }]],
    v300: () => ['Répétitions de 300 m', W(lerp(7, 13, p)), 5, r => [{ n: r, s: [st('Vite', 'V', mt(300)), st('Trot', 'J', rest('V', 300))] }]],
    pyr: () => ['Pyramide 200-300-400', W(lerp(1, 3, p)), 1, r => [{ n: r, s: [200, 300, 400, 300, 200].flatMap(m => [st('Vite', 'V', mt(m)), st('Trot', 'J', rest('V', m))]) }]],
    v800: () => ['Répétitions de 800 m', W(lerp(3, 6, p)), 3, r => [{ n: r, s: [st('Soutenu', 'I', mt(800)), st('Trot', 'J', sec(135))] }]],
    v600: () => ['Répétitions de 600 m', W(lerp(4, 8, p)), 3, r => [{ n: r, s: [st('Soutenu', 'I', mt(600)), st('Trot', 'J', sec(120))] }]],
    seuilL: () => ['Seuil long', 2, 2, r => [{ n: r, s: [st('Seuil', 'T', min(W(lerp(10, 16, p)))), st('Trot', 'J', min(3))] }]],
    hillL: () => ['Côtes longues', W(lerp(5, 10, p)), 4, r => [{ n: r, s: [st('Côte soutenue', 'I', sec(45)), st('Descente en trottinant', 'J', sec(90))] }]],
    v1000: () => [slow ? 'Répétitions de 600 m' : 'Répétitions de 1 000 m', W(lerp(3, 6, p)), 3, r => [{ n: r, s: [st('Soutenu', 'I', mt(slow ? 600 : 1000)), st('Trot', 'J', sec(150))] }]],
    seuil: () => ['Seuil', 3, 2, r => [{ n: r, s: [st('Seuil', 'T', min(W(lerp(6, 10, p)))), st('Trot', 'J', min(2))] }]],
    fart: () => ['Fartlek', W(lerp(6, 10, p)), 4, r => [{ n: r, s: [st('Accéléré', 'T', min(1)), st('Trot', 'J', sec(90))] }]],
    r5: () => ['Allure 5 km', W(lerp(4, 6, p)), 3, r => [{ n: r, s: [st('Allure objectif', 'C', mt(slow ? 800 : 1000)), st('Trot', 'J', sec(105))] }]],
    r10: () => ['Allure 10 km', W(lerp(3, 5, p)), 2, r => [{ n: r, s: [st('Allure objectif', 'C', mt(slow ? 1200 : 1500)), st('Trot', 'J', min(2))] }]],
    rH: () => ['Allure semi', W(lerp(2, 3, p)), 1, r => [{ n: r, s: [st('Allure objectif', 'C', min(W(lerp(8, 14, p)))), st('Trot', 'J', min(3))] }]],
    rM: () => ['Allure marathon', W(lerp(2, 3, p)), 1, r => [{ n: r, s: [st('Allure objectif', 'C', min(W(lerp(12, 18, p)))), st('Trot', 'J', min(3))] }]],
    hill: () => ['Sprints en côte', W(lerp(6, 10, p)), 5, r => [{ n: r, s: [st('Côte à fond', 'S', sec(8)), st('Descente en marchant', 'W', min(2))] }]],
    acc: () => ['Accélérations', W(lerp(4, 6, p)), 3, r => [{ n: r, s: [st('Sprint départ arrêté', 'S', mt(30)), st('Repos', 'X', min(3))] }, { n: Math.max(2, r - 2), s: [st('Sprint', 'S', mt(60)), st('Repos', 'X', min(4))] }]],
    fly: () => ['Vitesse lancée', W(lerp(4, 6, p)), 3, r => [{ n: r, s: [st('Élan progressif', 'R', mt(30)), st('Lancé à fond', 'S', mt(30)), st('Repos', 'X', min(4))] }]],
    end: () => ['Vitesse endurance', W(lerp(3, 5, p)), 2, r => [{ n: r, s: [st('Sprint contrôlé', 'A', mt(120)), st('Repos', 'X', min(8))] }]]
  };
  const [title, r0, rMin, f] = D[type](); let r = r0, bl;
  const mk = r => [...w, ...f(r), c];
  while (dur(bl = mk(r), z) > lim * 60 * 1.03 || dist(bl, z) > kmCap * 1000) { if (r <= rMin) break; r--; }
  return { kind: 'q', type, fam: FAM[type], title, bl };
}
const easy = (km, title = 'Footing', strides) => ({ kind: 'e', title, bl: [{ n: 1, s: [st(title === 'Sortie longue' ? 'Endurance' : 'Footing', 'E', mt(Math.max(1000, Math.round(km * 2) * 500)))] }, ...(strides ? [{ n: strides, s: [st('Ligne droite', 'R', sec(20)), st('Marche', 'W', min(1))] }] : [])] });
const WR = [[1, 2, 7], [2, 2, 6], [3, 2, 5], [4, 2, 4], [5, 2, 4], [6, 1.5, 4], [8, 1.5, 3], [10, 1.5, 3], [14, 1, 2], [20, 0, 1], [25, 0, 1], [30, 0, 1]];

// Placement : qualité loin de la sortie longue, des autres séances dures et des jours de jambes
function layout(p, q, hasLong) {
  const av = [0, 1, 2, 3, 4, 5, 6].filter(d => p.days[d]); let best = null, bs = -1e9;
  const long = hasLong ? (p.days[p.longDay] ? p.longDay : av[av.length - 1]) : -1;
  const pool = av.filter(d => d !== long), gap = (a, b) => { const x = Math.abs(a - b); return Math.min(x, 7 - x); };
  const comb = (a, k) => k === 0 ? [[]] : a.flatMap((x, i) => comb(a.slice(i + 1), k - 1).map(c => [x, ...c]));
  for (const Q of comb(pool, q)) for (const E of comb(pool.filter(d => !Q.includes(d)), Math.max(0, p.n - q - (hasLong ? 1 : 0)))) {
    const hard = hasLong ? [...Q, long] : Q, all = [...hard, ...E]; let s = 0;
    hard.forEach((a, i) => hard.slice(i + 1).forEach(b => s += [0, -30, 0, 4][gap(a, b)]));
    Q.forEach(d => { if (p.legs[d]) s -= 12; if (p.legs[(d + 6) % 7]) s -= 8; }); // jour des jambes, puis lendemain
    if (hasLong && p.legs[(long + 6) % 7]) s -= 4;
    all.forEach((a, i) => all.slice(i + 1).forEach(b => s += Math.min(gap(a, b), 3) * .8));
    if (s > bs) { bs = s; best = { long, Q, E }; }
  }
  return best;
}

function weeksOf(p) { return p.race && GOALS[p.goal].m ? Math.max(1, Math.round(diffD(monday(p.start), monday(p.race)) / 7) + 1) : p.weeks; }

// Tests choisis par le coureur : début (semaine 1), milieu (semaine allégée), fin (avant l'affûtage s'il y a une course)
const midW = W => W >= 8 ? 4 * Math.max(1, Math.round(W / 8)) - 1 : -1;
const testAt = (p, i, W, end) => !!(p.t0 && i === 0 || p.tm && i === midW(W) || p.t1 && i === end && end > 0);
function testFirst(ss, p) { // le test du début passe en premier si la place est fraîche et reste à 48 h des autres séances dures
  const t = ss.find(s => s.kind === 't'), f = [...ss].sort((a, b) => a.date < b.date ? -1 : 1)[0]; if (!t || f.kind !== 'e') return; const d = dow(f.date);
  if (p.legs[d] || p.legs[(d + 6) % 7] || ss.some(s => s !== t && ['q', 't', 'l'].includes(s.kind) && Math.abs(diffD(s.date, f.date)) < 2)) return; [t.date, f.date] = [f.date, t.date];
}

// Structure du programme, figée sur les allures du jour de création (zones z0)
function build(p0, tests, today) {
  const p = { ...p0, weeks: weeksOf(p0) }, g = GOALS[p.goal], W = p.weeks, start = monday(p.start);
  const z = zones(tests, today), L2 = level(tests, 2000, today) || 25, vma = v6(L2), vd = level(tests, 10000, today) || 25;
  const kmh = 3600 / mid(z.E), out = [], taper = g.taper || [], T = g.m ? Math.min(taper.length, W - 1) : 0;
  const walk = !p.cont, low = vd < 33 || p.km < 12;
  let q = p.goal === 'sprint' ? Math.min(2, p.n) : p.n === 1 ? 0 : p.n < 4 ? 1 : 2;
  if (p.goal === 'vma' && p.n === 3 && p.km >= 15 && p.other < 3) q = 2;
  if (p.goal !== 'sprint' && (low || p.other >= 3)) q = Math.min(q, 1);
  if (p.goal === 'forme') q = Math.min(q, 1);
  if (walk) q = 0;
  const hasLong = p.goal !== 'sprint', lay = layout(p, q, hasLong);
  const v0 = Math.max(p.km, p.n * 3), target = Math.max(v0, Math.min(g.per * p.n * clamp(vd / 45, .7, 1.2), v0 * 3));
  let load = v0, maxL = Math.max(p.longest, 3.5), volMax = 0, longMax = 0;
  const Lpk = { forme: 8, k5: 9, k10: 13, semi: 19, mara: 32, vma: 10, sprint: 0 }[p.goal] * clamp(vd / 45, .8, 1);
  const share = [0, 1, .58, .46, .38, .33, .29][p.n], cap = Math.min(p.maxLong, g.cap || 75) / 60 * kmh;
  for (let i = 0; i < W; i++) {
    const left = W - 1 - i, tap = g.m && left < T, dl = p.n > 1 && !tap && i % 4 === 3 && left > 0, last = left === 0, raceWk = last && g.m > 0;
    const prog = W - T > 1 ? i / (W - T - 1 || 1) : 1, phase = tap ? 'Affûtage' : prog < .35 ? 'Base' : prog < .7 ? 'Développement' : 'Spécifique';
    if (i && !tap && !dl) load = Math.min(target, load * 1.09);
    const V = tap ? Math.max(load, volMax) * taper[T - 1 - left + (taper.length - T)] : dl ? load * .75 : load;
    const ss = [], raceDow = p.race && g.m ? dow(p.race) : lay.long;
    const add = (d, s) => ss.push({ ...s, date: addD(start, i * 7 + d) });
    if (walk) {
      const [a, b, r] = WR[Math.round(clamp(i / Math.max(1, W - 1 - (g.m ? 1 : 0)), 0, 1) * (WR.length - 1))];
      const bl = [{ n: 1, s: [st('Marche active', 'W', min(5))] }, { n: r, s: [st('Course facile', 'E', min(a)), ...(b ? [st('Marche', 'W', min(b))] : [])] }, { n: 1, s: [st('Marche', 'W', min(4))] }];
      for (const d of [...lay.E, lay.long]) if (!raceWk || d < raceDow - 1) add(d, { kind: 'e', title: b ? 'Course et marche' : 'Course en continu', bl });
    } else {
      const testWk = testAt(p, i, W, g.m ? W - 1 - T : W - 1);
      const inc = Math.max(maxL * 1.1, maxL + 1);
      let L = hasLong ? Math.min(Math.max(V * share, lerp(p.longest * .95, Math.max(Lpk, p.longest), prog)), inc, cap) : 0; if (dl) L = Math.min(L, maxL * .8); if (tap && !raceWk) L = Math.min(L, maxL * [.7, .55][T - 1 - left] || L);
      let used = 0; const lim = p.maxWeek;
      if (hasLong && !raceWk) {
        const s = easy(L, p.n === 1 && p.goal === 'forme' ? 'Footing' : 'Sortie longue');
        s.kind = 'l';
        if (['semi', 'mara'].includes(p.goal) && phase === 'Spécifique' && !dl && left % 2 === 0) { // fin de sortie à allure objectif
          const c = Math.max(2, Math.round(L * (p.goal === 'mara' ? .3 : .25))); s.title = 'Sortie longue avec allure objectif';
          s.bl = [{ n: 1, s: [st('Endurance', 'E', mt(Math.round((L - c) * 2) * 500))] }, { n: 1, s: [st('Allure objectif', 'C', mt(c * 1000))] }];
        }
        if (p.n === 1 && i % 2 && !testWk) add(lay.long, workout('fart', prog, z, lim, Math.max(4, maxL * 1.1), vma));
        else if (p.n === 1 && testWk) add(lay.long, tst(p.goal));
        else add(lay.long, s);
        used += dist(s.bl, z) / 1000; if (!tap) maxL = Math.max(maxL, L); longMax = Math.max(longMax, L);
      }
      const pick = { forme: [['fart'], ['fart', 'z30'], ['z30', 'seuil']], k5: [['z30', 'fart'], ['v400', 'seuil', 'v200'], ['r5', 'v400']], k10: [['z30', 'seuil'], ['v400', 'seuil', 'v1000'], ['r10', 'seuil']], semi: [['z30', 'seuil'], ['seuil', 'v1000'], ['rH', 'seuil']], mara: [['z30', 'seuil'], ['seuil', 'v1000'], ['rM', 'seuil']], vma: [['z30', 'v200'], ['v400', 'z30', 'v200'], ['v1000', 'v400']], sprint: [['hill', 'acc'], ['acc', 'fly', 'end'], ['fly', 'end']] }[p.goal][{ Base: 0, Développement: 1 }[phase] ?? 2];
      lay.Q.forEach((d, k) => {
        if (raceWk && d >= raceDow - 1) return;
        if (raceWk && d > raceDow - 4) return add(d, easy(3.5, 'Footing', 3));
        let s;
        if (testWk && k === 0) s = tst(p.goal);
        else s = workout((t => vma < 12 && t === 'v400' ? 'v300' : t)(pick[(i * lay.Q.length + k) % pick.length]), tap || dl ? prog * .3 : prog, z, tap ? Math.min(lim, 45) : lim, p.goal === 'sprint' ? 99 : Math.max(4.5, V * (p.n < 3 ? .5 : .4)), vma);
        add(d, s); used += dist(s.bl, z) / 1000;
      });
      const E = lay.E.filter(d => !raceWk || d < raceDow), each = raceWk ? 4 : clamp((V - used) / (lay.E.length || 1), 20 / 60 * kmh, Math.min((lim - 8) / 60 * kmh, L ? Math.max(L * (tap ? .45 : .85), 3) : 6));
      E.forEach((d, k) => { if (raceWk && d === raceDow - 1 && E.length > 1) return; add(d, easy(raceWk && d === raceDow - 1 ? 3 : each, 'Footing', k === 0 && !dl && !low && p.goal !== 'sprint' ? 5 : 0)); });
    }
    if (raceWk) add(raceDow, { kind: 'c', title: 'Course : ' + g.n, bl: [{ n: 1, s: [st('Course', walk ? 'E' : 'C', mt(g.m))] }] });
    if (!i && p.t0) testFirst(ss, p);
    ss.sort((a, b) => a.date < b.date ? -1 : 1).forEach((s, k) => { s.id = i + '-' + k; s.km = dist(s.bl, z) / 1000; });
    const km = ss.reduce((a, s) => a + s.km, 0); if (!raceWk) volMax = Math.max(volMax, km);
    out.push({ i, start: addD(start, i * 7), phase: walk ? (raceWk ? 'Course' : 'Reprise') : raceWk ? 'Course' : dl ? 'Allégée' : phase, km, ss });
  }
  return { weeks: out, peak: volMax, longMax, longMin: longMax / kmh * 60, W };
}
function tst(goal) {
  return goal === 'sprint'
    ? { kind: 't', test: 'sprint', title: 'Test sprint 60 m', bl: [{ n: 1, s: [st('Échauffement', 'E', min(15))] }, { n: 3, s: [st('Ligne droite', 'R', mt(60)), st('Marche', 'W', min(2))] }, { n: 2, s: [st('Sprint chronométré', 'S', mt(60)), st('Repos', 'X', min(6))] }] }
    : (([test, title, x]) => ({ kind: 't', test, title, bl: [{ n: 1, s: [st('Échauffement', 'E', min(15))] }, { n: 3, s: [st('Ligne droite', 'R', sec(20)), st('Marche', 'W', min(1))] }, { n: 1, s: [x] }, { n: 1, s: [st('Retour au calme', 'J', min(8))] }] }))(
      goal === 'cooper' ? ['cooper', 'Test Cooper', st('Test à fond, régulier', 'D', min(12))] : goal === 't5' ? ['t5', 'Test 5 km', st('Test à fond, régulier', 'G', mt(5000))] : ['six', 'Test demi-Cooper', st('Test à fond, régulier', 'V', min(6))]);
}

const hms = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? h + ' h ' + String(m).padStart(2, '0') + ' min' : m + ' min ' + x; };

// Avis sur le temps visé. n : 1 acquis ... 7 hors de portée. Informe, n'interdit pas.
function verdict(p, tests, today, fc, peak) {
  const t = p.target; if (!t) return null; const g = GOALS[p.goal], mi = (fc.real + fc.amb) / 2, dt = x => { x = Math.round(Math.abs(x)); return x >= 60 ? Math.floor(x / 60) + ' min' + (x % 60 ? ' ' + String(x % 60).padStart(2, '0') : '') : x + ' s'; };
  const need = fc.now - t, give = fc.now - fc.real, gap = need > 0 ? `Il te faut gagner ${dt(need)}. En suivant bien ce programme, je prévois environ ${dt(give)}.` : '';
  let wk = 0; if (t < fc.real * .995) for (let w = p.weeks + 1; w <= g.max; w++) if (forecast({ ...p, weeks: w }, tests, today, peak).real <= t * 1.003) { wk = w; break; }
  const V = t >= fc.now ? [1, 'Déjà à ta portée', `Tu vaux environ ${hms(fc.now)} aujourd’hui. Tu peux viser plus vite.`]
    : t >= fc.safe * .998 ? [2, 'Largement faisable', gap + ' Tu as de la marge, même avec quelques séances ratées.']
    : t >= fc.real * .998 ? [3, 'Faisable', gap + ' Il faut être régulier, sans rien d’exceptionnel.']
    : t >= mi ? [4, 'Faisable, mais à fond', gap + ' Il faudra faire toutes les séances, bien dormir et bien récupérer.']
    : t >= fc.amb * .998 ? [5, 'Très ambitieux', gap + ' Possible seulement si tu progresses plus vite que la moyenne et que rien ne t’arrête.']
    : t >= fc.amb * .97 ? [6, 'Quasiment pas faisable', gap + ` Même dans mon scénario le plus optimiste, tu arrives à ${hms(fc.amb)}.`]
    : [7, 'Tu vises trop haut', gap + ` Mon scénario le plus optimiste donne ${hms(fc.amb)}. Garde ce temps pour un prochain programme.`];
  return { n: V[0], head: V[1], txt: V[2], wk };
}

// ---------- Garde-fous : stop = programme refusé, warn = possible mais à savoir ----------
const minWeeks = (goal, km, cont) => !cont ? (goal === 'k5' ? 8 : 99) : { forme: 4, k5: km >= 10 ? 5 : 8, k10: km >= 15 ? 6 : km >= 5 ? 8 : 10, semi: km >= 25 ? 8 : km >= 12 ? 10 : 16, mara: km >= 40 ? 12 : km >= 25 ? 16 : km >= 10 ? 20 : 26, vma: 6, sprint: 6 }[goal];
function guards(p0, tests, today) {
  const p = { ...p0, weeks: weeksOf(p0) }, g = GOALS[p.goal], r = [], endu = tests.filter(t => t.type !== 'sprint');
  const stop = (t, fix) => r.push({ lv: 'stop', t, fix }), warn = (t, fix) => r.push({ lv: 'warn', t, fix });
  const s = n => n > 1 ? n + ' séances' : n + ' séance';
  if (p.health) stop('Douleur, blessure, malaise ou problème cardiaque signalé : vois un médecin avant de commencer. L’appli ne propose pas de programme dans ce cas.');
  if (!p.cont && !['forme', 'k5'].includes(p.goal)) stop('Tu ne cours pas encore 30 min sans marcher. Première étape : un programme course et marche vers le 5 km.', { l: 'Passer au 5 km', set: { goal: 'k5', weeks: 10, target: 0 } });
  if (p.cont && !endu.length) stop('Il manque un test d’endurance : sans lui, aucune allure fiable. Ajoute un test ou une course récente.');
  if (p.goal === 'sprint' && !tests.some(t => t.type === 'sprint')) warn('Pas de test sprint 60 m : les vitesses de sprint seront estimées depuis ta VMA, donc peu précises.');
  if (p.goal === 'mara' && p.age && p.age < 18) stop('Marathon avant 18 ans : trop de charge pour un corps en croissance.', { l: 'Passer au 10 km', set: { goal: 'k10', weeks: 10, target: 0 } });
  if (p.n < g.min) stop(`${g.n} avec ${s(p.n)} par semaine : pas jouable. Minimum ${g.min}.`, { l: `Passer à ${g.min} séances`, set: { n: g.min } });
  else if (p.n < g.rec) warn(`${s(p.n)} par semaine, c’est le minimum pour cet objectif. ${g.rec} donneraient une vraie progression.`, { l: `Passer à ${g.rec} séances`, set: { n: g.rec } });
  if (p.n >= 5 && p.km < 25) stop(`${p.n} séances par semaine en partant de ${Math.round(p.km)} km : risque de blessure trop élevé.`, { l: 'Passer à 3 séances', set: { n: 3 } });
  else if (p.n === 4 && p.km < 10) warn('4 séances en partant de moins de 10 km par semaine : 3 seraient plus sûres.', { l: 'Passer à 3', set: { n: 3 } });
  const nd = p.days.filter(Boolean).length;
  if (nd < p.n) stop(`Seulement ${nd} jour${nd > 1 ? 's' : ''} disponible${nd > 1 ? 's' : ''} pour ${s(p.n)}. Ajoute des jours ou réduis.`);
  const mw = minWeeks(p.goal, p.km, p.cont), low = ['semi', 'k10', 'k5'].find(k => GOALS[k].m < g.m && minWeeks(k, p.km, p.cont) <= p.weeks), alt = low ? { l: `Viser le ${GOALS[low].n.toLowerCase()}`, set: { goal: low, target: 0 } } : null;
  if (p.race === null) stop('Choisis la date de ta course.');
  else if (p.race && g.m && p.race < p.start) stop('La course est avant le début du programme.');
  else if (p.weeks < mw) stop(`${p.weeks} semaine${p.weeks > 1 ? 's' : ''}, c’est trop court : il en faut au moins ${mw} ${p.km < 1 ? 'en partant de zéro' : 'depuis ' + Math.round(p.km) + ' km par semaine'}.`, p.race && g.m ? alt : { l: `Passer à ${mw} semaines`, set: { weeks: mw } });
  if (p.weeks > g.max) (p.weeks > 40 ? stop : warn)(`Au-delà de ${g.max} semaines, mieux vaut ${p.race ? 'commencer plus tard et faire un programme libre d’ici là' : 'enchaîner deux programmes'}.`, p.race && g.m ? { l: 'Commencer le ' + addD(monday(p.race), -(g.max - 2) * 7).split('-').reverse().join('/'), set: { start: addD(monday(p.race), -(g.max - 2) * 7) } } : { l: `Passer à ${g.max}`, set: { weeks: g.max } });
  const ml = { mara: 150, semi: 90, k10: 60 }[p.goal];
  if (ml && p.maxLong < ml) stop(`Sortie longue limitée à ${p.maxLong} min : insuffisant pour ce format, il faut pouvoir monter à ${ml} min.`, { l: `Autoriser ${ml} min`, set: { maxLong: ml } });
  if (p.goal === 'mara' && p.other >= 3) warn('Prépa marathon et 3 séances de musculation ou plus : conflit réel. Réduis les jambes et vise le maintien musculaire, pas la prise de masse.');
  else if (p.n + p.other >= 7) warn(`${p.n + p.other} séances de sport par semaine au total : garde au moins un jour complet de repos.`);
  if (p.age >= 45 && p.km < 5) warn('Reprise après 45 ans : un avis médical avant les tests à fond est conseillé.');
  const ls = lastBy(endu); if (p.cont && ls.length && Math.min(...ls.map(t => diffD(t.date, today))) > 56) warn('Ton dernier test date de plus de 8 semaines : refais-en un, tes allures sont peut-être fausses.');
  let plan = null, fc = null, vd = null;
  if (!r.some(x => x.lv === 'stop')) {
    plan = build(p, tests, today); fc = p.cont ? forecast(p, tests, today, plan.peak) : null;
    if (p.goal === 'mara' && plan.longMin < 135) stop(`La sortie longue ne monterait qu’à ${Math.round(plan.longMax)} km. Il faut plus de semaines, plus de séances ou un meilleur volume de départ.`, p.race ? null : { l: `Passer à ${p.weeks + 4} semaines`, set: { weeks: p.weeks + 4 } });
    if (p.goal === 'semi' && plan.longMax < 14 && plan.longMin < 100) warn(`La sortie longue ne monte qu’à ${Math.round(plan.longMax)} km : tu finiras sans doute le semi, mais sans marge.`);
    if (g.m && fc) vd = verdict(p, tests, today, fc, plan.peak);
  }
  const ok = !r.some(x => x.lv === 'stop');
  return { list: r, ok, plan: ok ? plan : null, fc, vd, weeks: p.weeks };
}

// ---------- Export au format texte d'Intervals.icu ----------
const mmss = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// « Press lap » : la montre reste sur l'étape jusqu'à l'appui sur Lap. La durée écrite n'est qu'une estimation.
const enLettres = { 30: 'trente', 60: 'soixante', 120: 'cent vingt', 200: 'deux cents', 300: 'trois cents', 400: 'quatre cents', 600: 'six cents', 800: 'huit cents', 1000: 'mille', 1200: 'mille deux cents', 1500: 'mille cinq cents', 5000: 'cinq mille' };
const HILL = ['hill', 'hillL'], effort = x => HI[x.z] >= .6 && x.l !== 'Ligne droite';
function lapPlan(s) { // each : appui avant chaque départ ; end : appui aussi à l'arrivée (distance mesurée au sol)
  if (!['q', 't'].includes(s.kind)) return { warm: false, each: () => false, end: () => false };
  const end = x => effort(x) && !!x.m, each = x => end(x) && x.l !== 'Lancé à fond' || x.l === 'Élan progressif' || effort(x) && (HILL.includes(s.type) || s.kind === 't');
  return { warm: true, each, end };
}
const hm = d => (d >= 60 ? Math.floor(d / 60) + 'm' : '') + (d % 60 ? d % 60 + 's' : '');
// Noms affichés sur la montre : le plus court possible, le cadran est petit
const COURT = { 'Sprint départ arrêté': 'Sprint', 'Sprint chronométré': 'Sprint', 'Sprint contrôlé': 'Sprint', 'Élan progressif': 'Élan', 'Lancé à fond': 'Lancé', 'Allure objectif': 'Allure', 'Côte à fond': 'Côte', 'Côte soutenue': 'Côte', 'Descente en marchant': 'Descente', 'Descente en trottinant': 'Descente', 'Test à fond, régulier': 'Test à fond', 'Retour au calme': 'Retour calme', 'Récupération': 'Récup' };
// Façons d'écrire la séance, de la plus lisible à la plus sûre. suf : « press lap » en fin de ligne, donc absent du nom ; dig : « 30 m » en chiffres ; bare : pas d'allure cible à l'arrêt ni en sprint
const FORMS = [{ suf: 1, dig: 1, bare: 1 }, { suf: 1, dig: 1 }, { suf: 1 }, { dig: 1 }, {}];
function icuSteps(s, z, f) { // blocs d'étapes telles que la montre doit les recevoir : nom, durée ou distance, appui sur Lap
  const L = lapPlan(s), W = { n: 'Prêt ?', d: 30, lap: 1, p: f.bare ? '' : '20:00-15:00/km Pace', rest: 1 };
  const one = x => { const lap = +L.end(x), c = lap && x.l === 'Soutenu' ? 'Vite' : lap && s.kind === 't' && s.test !== 'sprint' ? 'Test' : COURT[x.l] || x.l, m = lap ? (f.dig ? x.m + ' m' : enLettres[x.m] || '') : ''; return [...(L.each(x) ? [W] : []), { n: (c + ' ' + m).trim(), lap, ...(lap ? { d: Math.round(x.m / 1000 * mid(z[x.z])) } : x.m ? { m: x.m } : { d: x.d }), p: f.bare && 'XWSA'.includes(x.z) ? '' : `${mmss(z[x.z][1])}-${mmss(z[x.z][0])}/km Pace`, rest: +('JWX'.includes(x.z) && x.l !== 'Retour au calme') }]; };
  return s.bl.flatMap((b, i) => [...(L.warm && i === 1 && !L.each(b.s[0]) ? [{ n: 1, s: [W] }] : []), { n: b.n, s: b.s.flatMap(one) }]);
}
function toIcu(s, z, f = FORMS[FORMS.length - 1]) {
  const ln = x => ['-', x.lap && !f.suf ? 'Press lap' : '', x.n, x.m ? +(x.m / 1000).toFixed(3) + 'km' : hm(x.d), x.p, x.rest ? 'intensity=rest' : '', x.lap && f.suf ? 'press lap' : ''].filter(Boolean).join(' ');
  return icuSteps(s, z, f).map(b => (b.n > 1 ? b.n + 'x\n' : '') + b.s.map(ln).join('\n')).join('\n\n') + '\n';
}
function icuRead(doc) { const o = [], go = a => (a || []).forEach(x => x.steps ? go(x.steps) : o.push(x)); go(doc?.steps); return o; } // ce qu'intervals.icu a compris
function icuOk(s, z, f, doc) { // même nombre d'étapes, mêmes noms, mêmes durées, et attente du bouton là où il faut
  const want = icuSteps(s, z, f).flatMap(b => b.s), got = icuRead(doc), t = x => String(x || '').replace(f.suf ? /^$/ : /press lap/i, '').replace(/\s+/g, ' ').trim().toLowerCase();
  return want.length === got.length && want.every((w, i) => t(got[i].text) === t(w.n) && !!got[i].until_lap_press === !!w.lap && (w.m ? got[i].distance > 0 : Math.abs(got[i].duration - w.d) < 1.5));
}
if (typeof module !== 'undefined') module.exports = { testAt, testFirst, midW, verdict, growPlan, growth, rise, gain, workout, easy, layout, tst, level, lastBy, sprint60, minWeeks, FAM, HI, mid, clamp, lerp, diffD, stepS, stepM, testVdot, forecast, GOALS, TESTS, build, guards, zones, level, v6, raceTime, vdotOf, lapPlan, toIcu, FORMS, icuSteps, icuRead, icuOk, hms, mmss, dist, dur, addD, dow, monday, ZN };
