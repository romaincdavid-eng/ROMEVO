// Écrans et sauvegarde.
{
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), now = () => d2s(new Date());
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), KEY = 'couloir1', fr = (n, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d }), D3 = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'], cap1 = s => s[0].toUpperCase() + s.slice(1);
const fd = (s, y) => s2d(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', ...(y ? { year: 'numeric' } : {}) }), ap = r => mmss(r[0]) + ' à ' + mmss(r[1]), next = () => addD(monday(now()), 7);
const DIST = [[60, '60 m'], [100, '100 m'], [200, '200 m'], [300, '300 m'], [400, '400 m'], [600, '600 m'], [800, '800 m'], [1000, '1 km'], [3000, '3 km'], [5000, '5 km'], [10000, '10 km'], [21097.5, 'Semi'], [42195, 'Marathon']];
const ic = p => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = { jour: ic('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'), plan: ic('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'), plus: ic('<path d="M12 5v14M5 12h14"/>'), histo: ic('<path d="M4 6h16M4 12h16M4 18h10"/>'), progres: ic('<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>'), back: ic('<path d="M15 5l-7 7 7 7"/>') };
const fresh = () => ({ v: 3, at: 0, tab: 'jour', tests: [], past: [], log: [], plan: null, done: {}, skip: {}, extra: [], recs: [], fav: [], hist: [], pf: {}, last: {}, seen: {}, pause: null, adj: 0, hr: '', hrp: 0, mode: 'libre',
  f: { goal: 'k10', n: 3, weeks: 10, race: '', by: 'sem', tg: 'coach', t0: false, tm: false, t1: false, start: next(), days: [1, 1, 1, 1, 1, 1, 1], longDay: 6, maxWeek: 60, maxLong: 90, other: 3, legs: [0, 0, 0, 0, 0, 0, 0], target: 0, health: false, age: '', slots: PRE['Sprint, VMA et footing'].map(x => [...x]), open: true, lw: 8 },
  tf: { type: 'six', date: '', dist: '', h: '', m: '', s: '', rd: '10000', name: '' }, c: { d: 400, t: '1:52', kmh: '', pd: 5000, pt: '25:00' } });
let S = fresh(), ref = null, SOLO = document.documentElement.dataset.solo === '1', where = SOLO ? 'ce téléphone' : 'ce navigateur', timer, armed = '', U = { pv: 'liste', cm: '', cd: '', tread: false, fb: null };
const norm = o => { const b = fresh(), m = { ...b, ...o }; for (const k of ['f', 'tf', 'c']) m[k] = { ...b[k], ...o[k] }; if (o.moves && m.plan) { m.plan.weeks.forEach(w => w.ss.forEach(s => s.date = o.moves[s.id] || s.date)); delete m.moves; } if (GOALS[m.f.goal].m === 0) m.f.goal = 'k10'; if (!V[m.tab]) m.tab = 'jour'; for (const k of ['past', 'log', 'hist', 'extra', 'recs', 'tests']) m[k] = m[k] || []; if ((o.v || 1) < 3) { if (+m.f.other === 0) m.f.other = 3; m.f.by = m.f.race ? 'date' : 'sem'; } if (+m.f.target && !(o.f || {}).tg) m.f.tg = 'moi'; m.v = 3; return m; };
// L'état et l'historique sont séparés : un document par année, réécrit seulement s'il change
const parts = () => { const { past, log, ...st } = S, y = {}; past.forEach(x => ((y[x.date.slice(0, 4)] ||= { past: [], log: [] }).past.push(x))); log.forEach(x => ((y[x.date.slice(0, 4)] ||= { past: [], log: [] }).log.push(x))); return { st, y }; };
let sent = {}, busy = Promise.resolve();
const push = () => ref && (busy = busy.then(async () => {
  const { st, y } = parts(), at = S.at; for (const k in sent) y[k] ||= { past: [], log: [] };
  try { for (const k in y) { const j = JSON.stringify(y[k]); if (sent[k] !== j) { await ref.year(k).set({ json: j, at }); sent[k] = j; } } await ref.state.set({ json: JSON.stringify(st), at }); where = 'ton compte Claude'; } catch (e) { where = 'cet appareil seulement, la synchro a échoué'; }
}));
// % de VMA : calculé avec le test le plus proche de la date de course, puis figé. Il ne suit jamais la VMA actuelle.
function nearVma(date, id) {
  const T = S.tests.filter(t => t.type !== 'sprint' && t.id !== id && t.from !== id), real = T.filter(t => t.type !== 'race'), A = real.length ? real : T;
  return A.map(t => [Math.abs(diffD(t.date, date)), t]).sort((a, b) => a[0] - b[0] || (a[1].date < b[1].date ? -1 : 1))[0]?.[1];
}
const VM0 = '2027-01-01'; // le % de VMA ne concerne que les courses à partir de cette date
function setVm(x, id, force) { // x : { date, km, s }
  if (x.date < VM0) { delete x.vm; return; }
  if (!(x.s > 0 && x.km >= 1)) { delete x.vm; return; } if (x.vm && !force) { x.vm.p = x.km / (x.s / 3600) / x.vm.v; return; }
  const t = nearVma(x.date, id); if (!t) { delete x.vm; return; } const v = v6(testVdot(t)); x.vm = { v, vd: testVdot(t), d: t.date, t: t.type, p: x.km / (x.s / 3600) / v, hm: hrMax().v || 0 };
}
const planRaces = () => S.plan ? S.plan.weeks.flatMap(w => w.ss).filter(q => q.kind === 'c' && S.done[q.id]).map(q => [S.done[q.id], q.id]) : [];
function freeze() { [...S.log.map(x => [x, x.id]), ...S.past.filter(x => x.k === 'course').map(x => [x, '']), ...planRaces(), ...S.tests.filter(t => t.type === 'race' && !t.from).map(t => [(t.km = t.m / 1000, t), t.id])].forEach(([x, id]) => { if (!x.vm || x.date < VM0) setVm(x, id); }); }
function vmBox(x, id, key) {
  if (x.date < VM0) return '';
  if (!x.s || !(x.km >= 1)) return '<p class="mut">Ajoute la distance et le temps pour voir à quel pourcentage de ta VMA tu as couru.</p>';
  const w = x.vm; if (!w) return '<p class="mut">Pas encore de VMA connue : le pourcentage s’ajoutera à ton premier test.</p>';
  const m = x.km * 1000, best = m >= 1500 ? raceTime(w.vd, m) : 0, mx = best ? x.km / (best / 3600) / w.v : 0, q = mx ? w.p / mx : 0, gap = Math.abs(diffD(w.d, x.date)), t = nearVma(x.date, id), newer = t && t.date !== w.d && Math.abs(diffD(t.date, x.date)) < gap;
  const say = !q ? '' : q > 1.03 ? 'Au-dessus de ce que ta VMA laissait prévoir. Elle était sans doute sous-estimée : refais un test.' : q > .97 ? 'Course à fond, au niveau de ta VMA du moment.' : q > .91 ? 'Effort soutenu, il te restait un peu de marge.' : q > .8 ? 'Allure modérée, loin de ton maximum.' : 'Allure de footing pour ton niveau du moment.';
  return `<div class="vd"><p>Tu as couru à</p><div class="big">${Math.round(w.p * 100)} %</div><p>de ta VMA du moment (${fr(w.v)} km/h, ${TESTS[w.t].n} du ${fd(w.d, 1)}).</p>${say ? `<p><b>${say}</b></p><p class="mut">Repère : à fond sur cette distance, avec cette VMA, tu tiendrais environ ${Math.round(mx * 100)} %, soit ${clock(best)}.${m > 15000 ? ' Sur semi et marathon, ce repère est optimiste sans gros volume d’entraînement.' : ''}</p>` : ''}${x.fc && w.hm ? `<p>Cœur : ${x.fc} bpm de moyenne, soit ${Math.round(x.fc / w.hm * 100)} % de ta FC max.</p>` : ''}${gap > 60 ? `<p class="mut">Ce test est à ${gap} jours de la course : pourcentage indicatif.</p>` : ''}${newer && key ? `<p class="mut">Un test plus proche existe, du ${fd(t.date, 1)}.</p><button data-vm="${key}">Recalculer avec ce test</button>` : ''}</div>`;
}
function save() { if (S.plan) S.plan.k ||= uid(); freeze(); S.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} clearTimeout(timer); timer = setTimeout(push, 700); }

// ---------- Lecture et écriture des temps ----------
function pT(v, dec) { // "1:52", "1'52", "152" -> 112 ; "8,4" -> 8.4
  v = String(v).trim().replace(',', '.').replace(/[’'hm\s]+/g, ':').replace(/["”s:]+$/, ''); if (!v) return 0;
  if (v.includes(':')) return v.split(':').reduce((a, x) => a * 60 + (+x || 0), 0);
  if (dec || v.includes('.') || v.length < 3) return +v || 0;
  return (+v.slice(0, -2) || 0) * 60 + (+v.slice(-2) || 0);
}
const tx = (s, dec) => !s ? '' : dec || s < 20 ? fr(s, 1) : s < 60 ? Math.round(s) + ' s' : s < 3600 ? mmss(s) : hms(s);

// ---------- Données dérivées ----------
function from0() { // point de départ : ce que l'historique montre vraiment, sinon zéro
  const H = hist().filter(x => x.date <= now() && x.km), m = H.filter(x => diffD(x.date, now()) < 28), l = Math.max(0, ...H.filter(x => diffD(x.date, now()) < 31).map(x => +x.km)), L = level(S.tests, 2000);
  return { km: Math.round(m.reduce((a, x) => a + +x.km, 0) / 4 * 10) / 10, longest: l, cont: H.some(x => x.km >= 4.5) || !!L && v6(L) >= 10 };
}
const base = f => ({ ...f, longDay: +f.longDay, maxWeek: +f.maxWeek, maxLong: +f.maxLong, ...from0(), other: +f.other || 0, age: +f.age || 0 });
const P = f => ({ ...base(f), n: +f.n, weeks: +f.weeks || 1, target: f.tg === 'moi' ? +f.target || 0 : 0, race: f.by === 'date' ? f.race || null : '' }), PL = f => ({ ...base(f), weeks: +f.lw || 1 });
let cur = null, Z = null;
// Semaines vraiment faites avant la semaine i : une semaine à moitié faite compte pour moitié, le futur est supposé fait
// x = semaine + part de la semaine déjà passée : la progression avance donc séance après séance
const wDone = x => { const i = Math.floor(x + 1e-6), w = cur.weeks[i], n = w ? w.ss.length : 0; return cur.weeks.slice(0, i).reduce((a, w) => a + (addD(w.start, 7) <= now() ? w.ss.filter(s => S.done[s.id]).length / Math.max(1, w.ss.length) : 1), 0) + (n ? w.ss.slice(0, Math.round((x - i) * n)).filter(s => S.done[s.id] || s.date >= now()).length / n : 0); };
const posOf = s => { if (s.w == null) return posNow(); const k = cur && cur.weeks[s.w] ? cur.weeks[s.w].ss.findIndex(q => q.id === s.id) : 0; return cur && cur.weeks[s.w] ? s.w + Math.max(0, k) / cur.weeks[s.w].ss.length : s.w; };
const posNow = () => { const i = wkAt(now()), w = cur && cur.weeks[i]; return w ? i + w.ss.filter(s => s.date < now() || S.done[s.id]).length / w.ss.length * .999 : 0; };
const wkAt = d => cur ? Math.max(0, cur.weeks.filter(w => w.start <= d).length - 1) : 0;
function lvlAt(i) { // facteur de progression à la semaine i, recalé sur le dernier test passé pendant le programme
  if (!cur) return { a: 1, s: 1 }; const t = maxDate(S.tests.filter(x => x.type !== 'sprint')), e0 = t && t >= cur.weeks[0].start ? wDone(wkAt(t)) : 0, sT = maxDate(S.tests.filter(x => x.type === 'sprint')), g = growth(cur.gr, wDone(i), e0);
  if (cur.gr.sp && sT && sT >= cur.weeks[0].start) g.s = growth(cur.gr, wDone(i)).s / growth(cur.gr, wDone(wkAt(sT))).s; return g;
}
const raceAt = i => { const g = GOALS[cur.p.goal]; return raceTime((level(S.tests, g.m) || 25) * lvlAt(i).a, g.m) * (1 + cur.gr.pen); };
let ZW = {};
function zoneAt(i) { if (!cur) return zones(S.tests, now(), S.adj); if (ZW[i]) return ZW[i]; const g = cur.libre ? null : GOALS[cur.p.goal], u = lvlAt(i); return ZW[i] = zones(S.tests, now(), S.adj, g && g.m ? Math.max(cur.goalS || 0, raceAt(i)) : 0, g ? g.m : 0, u.a, u.s); }
const vmaAt = i => v6((level(S.tests, 2000) || 25) * lvlAt(i).a);
function derive() { freeze(); cur = S.plan; ZW = {}; if (cur && !cur.gr) cur.gr = growPlan({ ...cur.p, weeks: cur.weeks.length }, cur.libre, S.tests, cur.goalS, Math.max(...cur.weeks.map(w => w.km))); Z = zoneAt(posNow()); }
// FC max : la valeur saisie, sinon la plus haute vue sur un effort maximal, sinon l'estimation par l'âge
const seenH = () => [...Object.values(S.done).map(d => [d.fcm, d.tv || d.s && d.max || d.rpe >= 9]), ...S.past.map(d => [d.fcm, d.k === 'course' || d.tv || d.rpe >= 9]), ...S.log.map(x => [x.fcm, x.max || x.rpe >= 9])].filter(x => x[0]);
function hrMax() {
  if (+S.hr) return { v: +S.hr, src: 'saisie' }; const age = +S.f.age ? Math.round(208 - .7 * S.f.age) : 0, H = seenH(), hard = Math.max(0, ...H.filter(x => x[1]).map(x => x[0])), any = Math.max(0, ...H.map(x => x[0]));
  if (hard && hard >= age * .93) return { v: Math.max(hard, any), src: 'mesurée à l’effort' }; if (age) return { v: Math.max(age, any), src: 'estimée par l’âge' }; return { v: 0, src: '' };
}
const bpm = s => { const h = hrMax().v, f = famOf(s), r = (a, b) => Math.round(h * a) + '-' + Math.round(h * b) + ' bpm'; return !h ? '' : ['foot', 'long'].includes(f) ? r(.65, .78) : f === 'seuil' ? r(.85, .92) : f === 'vmal' || ['v400', 'v300', 'pyr'].includes(s.type) ? 'jusqu’à ' + r(.92, 1) : ''; };
const zs = s => { const Z = zoneAt(posOf(s)), e = S.pf.foot || 1; if (['foot', 'long'].includes(famOf(s))) return e === 1 ? Z : { ...Z, E: Z.E.map(x => x * e) }; const k = S.pf[famOf(s)] || 1; if (k === 1) return Z; const z = { ...Z }; for (const q in HI) if (HI[q] >= .6) z[q] = Z[q].map(x => x * k); return z; };
const all = () => [...(cur ? cur.weeks.flatMap(w => w.ss.map(s => (s.w = w.i, s))) : []), ...S.extra].filter(s => !S.skip[s.id]).sort((a, b) => a.date < b.date ? -1 : 1);
const find = id => all().find(s => s.id === id), todo = () => all().filter(s => !S.done[s.id] && s.date >= now());
const kmS = s => dist(s.bl, zs(s)) / 1000, minS = s => dur(s.bl, zs(s)) / 60;
function records() {
  const o = {}, put = (m, s, date) => { const d = DIST.find(x => Math.abs(x[0] - m) / x[0] < .004); if (d && s > 0 && (!o[d[0]] || s < o[d[0]].s)) o[d[0]] = { s, date }; };
  S.tests.forEach(t => { if (!['six', 'cooper'].includes(t.type)) put(t.m, t.s, t.date); }); S.recs.forEach(r => put(r.m, r.s, r.date)); S.log.forEach(x => put(x.m || x.km * 1000, x.s, x.date));
  [...S.hist.flatMap(h => h.reps || []), ...S.past.flatMap(repTimes), ...Object.values(S.done).flatMap(repTimes)].forEach(r => put(r.m, r.s, r.date)); return o;
}
const repTimes = d => (d.t || []).map((s, i) => ({ m: d.m?.[i], s, date: d.date })).filter(x => x.m && x.s);

// ---------- Morceaux de séance ----------
const qty = x => x.m ? (x.m >= 1000 ? fr(x.m / 1000) + ' km' : x.m + ' m') : x.d >= 60 ? Math.floor(x.d / 60) + ' min' + (x.d % 60 ? ' ' + x.d % 60 : '') : x.d + ' s';
const kmh = r => fr(3600 / r[1]) + ' à ' + fr(3600 / r[0]) + ' km/h';
const pace = (x, z) => x.z === 'X' ? 'sur place' : x.z === 'W' ? 'en marchant' : 'SA'.includes(x.z) ? (x.m ? 'environ ' + fr(target(x, z)) + ' s' : 'à fond') : U.tread ? kmh(z[x.z]) : x.m && x.m < 1000 && HI[x.z] >= .6 ? `<b>${tx(target(x, z))}</b> (${mmss(mid(z[x.z]))}/km)` : ap(z[x.z]) + ' /km';
const prof = s => { const z = zs(s), o = []; s.bl.forEach(b => { for (let i = 0; i < b.n; i++) b.s.forEach(x => o.push([stepS(x, z), x.z])); }); return `<div class="prof" role="img" aria-label="Profil d’intensité de la séance">${o.map(([t, k]) => `<i class="${HI[k] < .5 ? 'lo' : ''}" style="flex:${Math.max(t, 4)};height:${HI[k] * 100}%"></i>`).join('')}</div>`; };
const stepsH = s => { const z = zs(s); return `<ul class="steps">${s.bl.map(b => (b.n > 1 ? `<li class="rep hd">${b.n} fois</li>` : '') + b.s.map(x => `<li class="${b.n > 1 ? 'rep' : ''}"><span><b>${qty(x)}</b> ${esc(x.l)}</span><span>${pace(x, z)}</span></li>`).join('')).join('')}</ul>`; };
const figs = a => `<div class="figs">${a.map(([v, l]) => `<div><span class="big">${v}</span><span>${l}</span></div>`).join('')}</div>`;
const eff = s => ({ e: '3-4', l: '3-5', q: ['sprint', 'cote'].includes(famOf(s)) ? '9-10' : famOf(s) === 'seuil' ? '6-7' : '7-9', t: '10', c: '9-10' }[s.kind]);
const sFigs = s => figs([[fr(kmS(s)), 'km'], [Math.round(minS(s)), 'minutes'], [eff(s), 'effort sur 10']]);
function splits(s) { // temps de passage d'une passe, ou de la course
  const z = zs(s), seen = {}, h = []; s.bl.forEach(b => b.s.forEach(x => { if (!x.m || seen[x.m] || HI[x.z] < .6 || 'SA'.includes(x.z) || x.l.startsWith('Ligne')) return; seen[x.m] = 1; const step = x.m <= 200 ? 100 : x.m <= 400 ? 100 : x.m <= 1500 ? 200 : x.m <= 10000 ? 1000 : 5000, p = mid(z[x.z]), a = []; for (let d = step; d < x.m; d += step) a.push([d, d]); a.push([x.m, x.m]); h.push(`<p><b>${qty(x)}</b></p><ul class="steps">${a.map(([d]) => `<li><span>${d < 1000 ? d + ' m' : fr(d / 1000) + ' km'}</span><span>${tx(d / 1000 * p)}</span></li>`).join('')}</ul>`); })); return h.join('');
}
const more = (t, h) => h ? `<details class="more"><summary>${t}<span aria-hidden="true">+</span></summary><div style="padding-bottom:12px">${h}</div></details>` : '';
function detail(s, bare) { // bare : sans les étapes, déjà affichées au-dessus
  const k = COACH[keyOf(s)] || COACH.foot, f = famOf(s), n = NUT({ ...s, min: minS(s) }), sp = f === 'sprint' || s.test === 'sprint';
  const tr = sp ? '<p>Pas de sprint sur tapis : la bande met trop de temps à accélérer et le risque de chute est réel. Fais-le sur piste, ou en côte.</p>' : f === 'cote' ? '<p>Pente entre 6 et 8 %, vitesse réduite d’un quart. Descends du tapis en posant les pieds sur les côtés pendant la récupération seulement si tu maîtrises.</p>' : `<p>Pente à 1 % pour compenser l’absence de vent. Lance la vitesse 10 s avant chaque passe.</p><button data-act="tread">${U.tread ? 'Revenir aux allures min/km' : 'Afficher la séance en km/h'}</button>`;
  return `<p>${k[0]}</p>${bare ? '' : stepsH(s)}${more('Sensations et erreur à éviter', `<p>${k[1]}</p><p><b>À éviter :</b> ${k[2]}</p>`)}${more('Échauffement', `<ol>${warm(s).map(x => `<li>${x}</li>`).join('')}</ol>`)}${more('Temps de passage', splits(s))}${more('Sur tapis', tr)}${more('Avant, pendant, après : manger et boire', `<p><b>Avant :</b> ${n.av}</p><p><b>Pendant :</b> ${n.pe}</p><p><b>Après :</b> ${n.ap}</p>`)}`;
}
const inp = (id, l, v, o = '') => `<label for="${id}">${l}<input id="${id}" data-f="${id}" value="${esc(v)}" ${o}></label>`;
const num = 'type="number" inputmode="decimal" min="0"', tin = 'type="text" inputmode="text" autocomplete="off"';
const opt = (op, v) => op.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('');
const sel = (id, l, v, op) => `<label for="${id}">${l}<select id="${id}" data-f="${id}">${opt(op, v)}</select></label>`;
const seg = (k, v, a) => `<div class="seg">${a.map(([x, l]) => `<button data-seg="${k}:${x}" aria-pressed="${x === v}">${l}</button>`).join('')}</div>`;
const propH = (a, id) => `<div class="prop"><h3>${esc(a.head)}</h3><p>${esc(a.why || a.txt)}</p>${a.ch ? `<p><b>Ce que je change :</b> ${chTxt(a.ch, a.fam)}</p><div class="row"><button class="go" data-ok="${id}">Valider</button><button data-no="${id}">Garder comme prévu</button></div>` : `<div class="row"><button data-no="${id}">Compris</button></div>`}</div>`;
const chTxt = (c, fam) => [c.pace && `cible ${c.pace > 0 ? 'ralentie' : 'accélérée'} de ${fr(Math.abs(c.pace) * 100)} % sur les séances ${{ foot: 'de footing', sprint: 'de sprint', vmac: 'de VMA courte', vmal: 'de VMA longue', seuil: 'de seuil', race: 'à allure course', cote: 'de côtes', fart: 'de fartlek' }[fam] || ''}`, c.ratio && `environ ${Math.round((1 - c.ratio) * 100)} % de passes en moins la prochaine fois`, c.add && 'une passe de plus la prochaine fois', c.rest && `${Math.abs(c.rest)} s de repos en ${c.rest > 0 ? 'plus' : 'moins'}`, c.hold && 'même nombre de passes la prochaine fois', c.ease && 'les 3 prochaines séances deviennent des footings faciles', c.light && 'la semaine à venir est allégée d’environ un quart'].filter(Boolean).join(', ') + '.';

// ---------- Écrans ----------
const weekOf = (a, d) => a.filter(s => s.date >= d && s.date < addD(d, 7));
function bilan(d) { const a = all(), ss = weekOf(a, d), H = hist(), pv = weekOf(H, addD(d, -7)).reduce((x, s) => x + (+s.km || 0), 0), plus = weekOf(S.log, d).reduce((x, s) => x + (+s.km || 0), 0); const b = review(ss, S.done, pv, plus), h = hrMax().v, e = [...ss.filter(s => ['foot', 'long'].includes(famOf(s))).map(s => S.done[s.id]?.fc), ...weekOf(S.log, d).filter(x => x.k === 'sortie').map(x => x.fc)].filter(Boolean);
  if (b && h && e.length) { const ok = e.filter(x => x / h <= .78).length; b.txt += ` Cœur : ${ok} footing${ok > 1 ? 's' : ''} sur ${e.length} en zone facile${ok < e.length ? ', ralentis les autres' : ''}.`; } return b; }
const col = f => ['sprint', 'cote'].includes(f) ? 'cor' : ['vmac', 'vmal', 'seuil', 'fart', 'race', 'test'].includes(f) ? 'vio' : 'eas';
const line = s => `<button class="s ${S.done[s.id] ? 'ok' : ''}" data-s="${s.id}"><i class="tg ${col(famOf(s))}"></i><span class="d">${D3[dow(s.date)]}<br>${fd(s.date)}</span><span class="t">${esc(s.title)}</span><span class="k">${S.done[s.id] ? 'fait' : fr(kmS(s)) + ' km'}</span></button>`;
function headline(s) { // le chiffre fort de la séance, et sa cible
  const z = zs(s), M = s.bl.filter(isMain), x = M[0]?.s.find(quick);
  if (s.kind === 'c') return [qty(s.bl[0].s[0]), S.plan?.goalS ? hms(S.plan.goalS) : 'À ton rythme', S.plan?.goalS ? 'objectif' : ''];
  if (s.kind === 't') return [TST[s.test] || '6 min', 'À fond', s.test === 'sprint' ? '2 essais' : s.test === 't5' ? 'le plus vite possible' : 'le plus loin possible'];
  if (!x) { const m = dist(s.bl, z) / 1000, w = s.bl.some(b => b.s.some(q => q.z === 'W') && b.n > 1) && s.title.includes('marche'); return w ? [Math.round(minS(s)) + ' min', s.bl[1].n + ' x ' + qty(s.bl[1].s[0]), 'de course'] : [fr(m) + ' km', mmss(mid(z.E)), 'min/km environ']; }
  if (s.type === 'pyr') return ['200 à 400 m', mmss(mid(z.V)), 'min/km']; const same = M.length > 1 && M.every(b => b.n === M[0].n && qty(b.s[0]) === qty(M[0].s[0]));
  const n = same ? M.length + ' x ' + M[0].n + ' x ' + qty(x) : M[0].n + ' x ' + qty(x);
  return [n, 'SA'.includes(x.z) && !x.m ? 'À fond' : x.m && x.m < 1000 ? (target(x, z) < 20 ? fr(target(x, z)) + ' s' : tx(target(x, z))) : mmss(mid(z[x.z])), 'SA'.includes(x.z) && !x.m ? '' : x.m && x.m < 1000 ? 'par passe' : 'min/km'];
}
const strip = () => { const m = monday(now()), a = weekOf(all(), m); return `<div class="wk">${D3.map((d, i) => { const k = addD(m, i), ss = a.filter(s => s.date === k), s = ss[0], L = S.log.some(x => x.date === k); return `<button data-day="${k}" class="${k === now() ? 'on' : ''}" aria-label="${DN[i]}${s ? ', ' + esc(s.title) : ''}"><span>${d[0]}</span><i class="${ss.some(x => S.done[x.id]) || L ? 'dn' : s ? col(famOf(s)) : ''}"></i></button>`; }).join('')}</div>`; };
const hero = (k, big, rest, c = 'sm') => `<section class="hero ${c}"><div class="in"><p class="lb">${k}</p><h1>${big}</h1>${rest}</div></section>`;
const back = t => `<div class="bk"><button data-go="${U.from || 'jour'}" aria-label="Retour">${IC.back}</button><h1>${t}</h1></div>`;
const empty = (t, p, b) => hero(S.pause ? 'Programme' : cur ? 'Bravo' : 'Bienvenue', t, `<p class="sub">${p}</p><div class="row">${b}</div>`);
const V = {
  jour() {
    if (S.pause) return empty('En pause', `${esc(S.pause.why)}, depuis le ${fd(S.pause.from)}`, '') + `<main><div class="g2">${inp('to', 'Date de reprise', now(), `type="date" min="${S.pause.from}"`)}<button class="go" data-act="resume">Reprendre</button></div></main>`;
    if (!cur && !S.extra.some(s => !S.done[s.id])) return S.tests.some(t => t.type !== 'sprint') ? empty('Prêt à construire', 'Ton niveau est connu. Choisis ce que tu veux travailler.', '<button class="go" data-go="creer">Créer mon programme</button><button class="gh" data-go="lib">Une séance seule</button>') + `<main>${recent()}</main>` : empty('Montre ce que tu vaux', 'Un test de 6 minutes ou une course récente, et toutes tes allures sont calculées.', '<button class="go" data-act="tests">Faire un test</button><button class="gh" data-go="test">Noter un résultat</button><button class="gh" data-go="creer">Je débute en course</button>') + `<main>${recent()}</main>`;
    const n = todo()[0], late = all().filter(s => !S.done[s.id] && s.date < now() && diffD(s.date, now()) <= 4).pop(); let h = '', m = '';
    if (n) { const [a, b, c] = headline(n); h = hero(n.date === now() ? 'Aujourd’hui' : diffD(now(), n.date) === 1 ? 'Demain' : cap1(DN[dow(n.date)]) + ' ' + fd(n.date), a, `<p class="sub">${esc(n.title)}</p><div class="tgt"><b>${b}</b><span>${c}</span></div><div class="meta"><span>${Math.round(minS(n))} min</span><span>${fr(kmS(n))} km</span><span>effort ${eff(n)}/10</span>${bpm(n) ? `<span>${bpm(n)}</span>` : ''}</div>${stepsH(n)}${prof(n)}<div class="row"><button class="go" data-s="${n.id}">Noter ma séance</button><button class="gh" data-icu="${n.id}">Garmin</button></div>`, ''); }
    else h = empty('Programme terminé', 'Refais un test pour mesurer le chemin parcouru.', '<button class="go" data-go="test">Faire un test</button><button class="gh" data-go="creer">Créer la suite</button>');
    m += strip(); if (!n) m += evoH(); if (S.hrp) m += `<div class="prop"><h3>Nouvelle FC max ?</h3><p>Tu as noté ${S.hrp} bpm, au-dessus de tes ${S.hr}. Valide si ce n’était pas un pic isolé du capteur au poignet.</p><div class="row"><button class="go" data-act="hrup">Passer à ${S.hrp}</button><button data-act="hrno">Ignorer</button></div></div>`; if (S.msg) m += `<div class="msg warn">${esc(S.msg)}<br><button data-act="msg">Compris</button></div>`;
    const pr = Object.entries(S.done).filter(([, d]) => d.an && !d.an.st).sort((a, b) => (b[1].date || '') < (a[1].date || '') ? -1 : 1)[0]; if (pr) m += propH(pr[1].an, 's:' + pr[0]);
    const lw = addD(monday(now()), -7); if (!S.seen[lw] && !pr) { const b = bilan(lw); if (b) m += `<h2>Ta semaine passée</h2>${figs([[b.d + '/' + b.n, 'séances'], [fr(b.km), 'km courus'], [b.rpe ? fr(b.rpe) : '-', 'effort moyen']])}${propH(b, 'w:' + lw)}`; }
    const rc = S.log.filter(x => x.k === 'course' && !S.seen[x.id]).map(x => ({ ...x, rest: x.m >= 40000 ? 14 : x.m >= 20000 ? 8 : x.m >= 9000 ? 4 : 2 })).find(x => x.date <= now() && diffD(x.date, now()) < x.rest);
    if (rc) { const w = todo().filter(s => diffD(rc.date, s.date) < rc.rest && HARD.concat('test').includes(famOf(s))); if (w.length) m += `<div class="prop"><h3>Récupère de ta course</h3><p>${esc(rc.name)} le ${fd(rc.date)}. Je conseille ${rc.rest} jours sans séance dure. ${w.length > 1 ? w.length + ' séances deviendraient des footings' : 'Une séance deviendrait un footing'}.</p><div class="row"><button class="go" data-ease="${rc.id}:${rc.rest}">Valider</button><button data-ease="${rc.id}:0">Garder comme prévu</button></div></div>`; }
    if (cur && !cur.libre && cur.goalS && !S.seen['g' + monday(now())] && (now() >= addD(cur.weeks[0].start, 14) || cur.p.t0 && S.tests.some(t => t.from === cur.weeks[0].ss.find(s => s.kind === 't')?.id))) { const f = raceAt(cur.weeks.length), d = f / cur.goalS - 1 - (cur.gap || 0); if (d > .01 || d < -.015) m += `<div class="prop"><h3>${d > 0 ? 'Objectif à revoir ?' : 'Tu es en avance'}</h3><p>Prévision actuelle pour la course : ${hms(f)}, contre ${hms(cur.goalS)} visés. ${d > 0 ? 'Des séances ont manqué ou le dernier test est plus bas que prévu.' : 'Ton dernier test est meilleur que prévu.'}</p><div class="row"><button class="go" data-act="goalup">Viser ${hms(f)}</button><button data-act="goalno">Garder mon objectif</button></div></div>`; }
    if (cur?.libre && cur.p.open) { const e = addD(cur.weeks[cur.weeks.length - 1].start, 7); if (now() >= addD(e, -4)) m += `<div class="prop"><h3>Cycle ${cur.cyc + 1} terminé</h3><p>Je construis les 4 semaines suivantes à partir de ce que tu as vraiment fait.</p><button class="go" data-act="cycle">Créer le cycle suivant</button></div>`; }
    if (late) m += `<h2>Pas encore notée</h2>${line(late)}`;
    if (n) m += `<h2>Conseils</h2>${detail(n, 1)}`;
    const rest = todo().filter(s => s !== n && diffD(now(), s.date) < 8); if (rest.length) m += '<h2>Ensuite</h2>' + rest.map(line).join('');
    return h + `<main>${m}</main>`;
  },
  plan() {
    let h = `<div class="tt"><h1>${cur ? planName(cur) : 'Mon plan'}</h1>${cur ? `<p>${planSub()}</p>` : ''}</div><main>` + seg('pv', U.pv, [['liste', 'Semaines'], ['mois', 'Calendrier']]);
    if (U.pv === 'mois') {
      const m = U.cm || now().slice(0, 7), a = all(), f = monday(m + '-01'), D = Array.from({ length: 42 }, (_, i) => addD(f, i)); if (D[35].slice(0, 7) !== m) D.length = 35;
      const sh = { foot: 'Foot.', long: 'Long', sprint: 'Sprint', vmac: 'VMA', vmal: 'VMA', seuil: 'Seuil', cote: 'Côte', fart: 'Fartl.', test: 'Test', race: 'Allure' };
      h += `<div class="mh"><button data-cm="-1" aria-label="Mois précédent">${IC.back}</button><h3>${cap1(s2d(m + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</h3><button data-cm="1" aria-label="Mois suivant" style="transform:scaleX(-1)">${IC.back}</button></div><div class="cal">${D3.map(d => `<b>${d}</b>`).join('')}${D.map(d => { const ss = a.filter(s => s.date === d), L = S.log.filter(x => x.date === d); return `<button data-cd="${d}" class="${d === now() ? 'on' : ''} ${d.slice(0, 7) !== m ? 'out' : ''} ${d === U.cd ? 'pk' : ''}" aria-label="${fd(d)}, ${ss.length + L.length} séance"><span>${+d.slice(8)}</span>${ss.slice(0, 2).map(s => `<i class="${S.done[s.id] ? 'ok' : col(famOf(s))}">${sh[famOf(s)]}</i>`).join('')}${L.slice(0, 1).map(x => `<i class="ok">${x.k === 'course' ? 'Course' : 'Sortie'}</i>`).join('')}</button>`; }).join('')}</div>`;
      const d = U.cd, ds = d ? a.filter(s => s.date === d) : [], L = d ? hist().filter(x => x.date === d && x.k !== 'prog') : []; h += d ? `<h3>${cap1(DN[dow(d)])} ${fd(d)}</h3>${ds.map(s => line(s) + stepsH(s) + garB(s)).join('') + L.map(item).join('') || '<p class="mut">Repos.</p>'}` : '<p class="mut">Touche un jour pour voir le contenu de la séance, puis ouvre-la pour la noter ou la déplacer.</p>';
    } else if (!cur) h += '<p class="mut">Aucun programme en cours.</p><button class="go" data-go="creer">Créer mon programme</button>';
    else {
      const mx = Math.max(...cur.weeks.map(w => w.km)), t = now(), A = all();
      h += evoH(); if (S.tests.some(x => x.type !== 'sprint')) { const N = cur.weeks.length, c = posNow(), g = GOALS[cur.p.goal]; h += `<h2>Progression prévue</h2>${figs([[fr(vmaAt(c)), 'VMA estimée'], [fr(vmaAt(N - 1)), 'VMA en fin de ' + (cur.p.open && cur.libre ? 'cycle' : 'plan')], cur.libre ? [tx(mid(zoneAt(N - 1).V) * .4), '400 m à la fin'] : [mmss(mid(zoneAt(N - 1).C)), 'min/km le jour J']])}<svg class="ch" data-ch="pj" role="img" aria-label="VMA prévue semaine par semaine"></svg><p class="mut">Tes allures suivent cette courbe sans attendre un test. Elle n’avance que si les séances sont faites et notées, et un nouveau test la recale.</p>`; }
      h += '<h2>Semaines</h2>' + cur.weeks.map(w => { const ss = A.filter(s => s.w === w.i), k = ss.reduce((a, s) => a + kmS(s), 0), dn = ss.reduce((a, s) => a + (+S.done[s.id]?.km || 0), 0), open = t >= w.start && t < addD(w.start, 7) || (w.i === 0 && t < w.start);
        return `<details class="wkd" ${open ? 'open' : ''}><summary><span><b>Semaine ${w.i + 1}</b> <span class="mut">${fd(w.start)}, ${w.phase.toLowerCase()}<br>${S.tests.some(x => x.type !== 'sprint') ? 'VMA ' + (w.i > wkAt(now()) ? 'prévue ' : '') + fr(vmaAt(w.i)) : ''}</span></span><span class="bar"><i style="width:${Math.min(100, k / mx * 100)}%"></i><i style="width:${Math.min(100, dn / mx * 100)}%"></i></span><span class="r">${fr(k, 0)} km</span></summary>${ss.map(line).join('')}</details>`; }).join('');
    }
    if (!cur) return h + '</main>';
    return h + (S.pause ? '' : more('Mettre en pause', `<p>À ton retour, je décale le programme et je prévois la reprise.</p><div class="g2">${sel('xwhy', 'Raison', 'Vacances', ['Vacances', 'Maladie', 'Blessure'].map(x => [x, x]))}${inp('xfrom', 'À partir du', now(), 'type="date"')}</div><button data-act="pause">Mettre en pause</button>`)) + more('Copier ou supprimer', `<div class="row"><button data-act="copyall">Copier tout le programme</button><button data-act="delplan">${armed === 'delplan' ? 'Confirmer la suppression' : 'Supprimer ce programme'}</button></div><p class="mut">Tes séances faites restent dans l’historique.</p>`) + '</main>';
  },
  histo() {
    const H = hist(), y = now().slice(0, 4), Y = H.filter(x => x.date.slice(0, 4) === y), F = U.hf || 'tout', L = H.filter(x => F === 'tout' || x.k === F), W = Array.from({ length: 10 }, (_, i) => { const d = addD(monday(now()), (i - 9) * 7); return [d, weekOf(H, d).reduce((a, x) => a + (+x.km || 0), 0)]; }), mx = Math.max(...W.map(w => w[1]), 1);
    let h = `<div class="tt"><h1>Historique</h1></div><main>${figs([[fr(Y.reduce((a, x) => a + (+x.km || 0), 0), 0), 'km en ' + y], [Y.filter(x => x.km && x.k !== 'course').length, Y.filter(x => x.km && x.k !== 'course').length > 1 ? 'entraînements' : 'entraînement'], [Y.filter(x => x.k === 'course').length, Y.filter(x => x.k === 'course').length > 1 ? 'courses' : 'course']])}`;
    if (H.length) h += `<div class="wb" role="img" aria-label="Kilomètres des 10 dernières semaines">${W.map(([d, k], i) => `<div><span>${k ? fr(k, 0) : ''}</span><i class="${i === 9 ? 'cor' : ''}" style="height:${k / mx * 78}px"></i><small>${i % 3 === 0 ? fd(d) : ''}</small></div>`).join('')}</div>`;
    h += `<div class="g2"><button class="go" data-log="course">+ Course</button><button data-log="sortie">+ Sortie</button></div><div class="chips">${[['tout', 'Tout'], ['prog', 'Programme'], ['course', 'Courses'], ['sortie', 'Sorties'], ['test', 'Tests']].map(([k, l]) => `<button data-hf="${k}" aria-pressed="${k === F}">${l}</button>`).join('')}</div>`;
    let mo = ''; const N = U.hn || 60; L.slice(0, N).forEach(x => { const m = x.date.slice(0, 7); if (m !== mo) { mo = m; const a = L.filter(q => q.date.slice(0, 7) === m); h += `<div class="mo"><h3>${cap1(s2d(m + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</h3><span>${fr(a.reduce((t, q) => t + (+q.km || 0), 0))} km</span></div>`; } h += item(x); });
    if (L.length > N) h += '<button data-act="hmore">Voir plus</button>'; if (!L.length) h += '<p class="mut">Rien ici pour l’instant. Tes séances notées arrivent toutes seules, et tu peux ajouter d’anciennes courses à leur vraie date.</p>';
    return h + `<h2>Mes données</h2><p class="mut">Sauvegarde : ${where}.</p><div class="row">${SOLO ? '<button data-act="expf">Enregistrer une copie</button>' : ''}<button data-act="exp">Copier mes données</button><button data-act="imp">Importer</button></div></main>`;
  },
  progres() {
    const en = S.tests.some(t => t.type !== 'sprint'), s6 = sprint60(S.tests); if (!en && !s6) return empty('Tes progrès', 'Ajoute un test ou une course récente pour lancer les courbes.', '<button class="go" data-act="tests">Faire un test</button><button class="gh" data-go="test">Noter un résultat</button>');
    const L = level(S.tests, 2000), sv = 3600 / mid(Z.S), HM = hrMax(), hr = HM.v, hz = (a, b) => Math.round(hr * a) + '-' + Math.round(hr * b);
    let h = en ? hero(cur && lvlAt(posNow()).a > 1.003 ? 'VMA estimée aujourd’hui' : 'VMA mesurée', `${fr(vmaAt0())} <small>km/h</small>`, `<div class="meta">${cur && lvlAt(posNow()).a > 1.003 ? `<span>${fr(v6(L))} au dernier test</span>` : ''}<span>5 km en ${hms(raceTime(level(S.tests, 5000) * (cur ? lvlAt(posNow()).a : 1), 5000))}</span><span>10 km en ${hms(raceTime(level(S.tests, 10000) * (cur ? lvlAt(posNow()).a : 1), 10000))}</span></div><div class="row"><button class="go" data-act="tests">Faire un test</button><button class="gh" data-go="test">Noter un résultat</button></div>`) : hero('Vitesse max', `${fr(sv)} <small>km/h</small>`, '<div class="row"><button class="go" data-act="tests">Faire un test</button><button class="gh" data-go="test">Noter un résultat</button></div>');
    h += '<main>'; if (en && s6) { const q = sv / v6(L); h += `<p>${q < 1.75 ? 'Ta vitesse max est proche de ta VMA : le sprint est ta plus grosse marge.' : q > 2.15 ? 'Beaucoup de vitesse en réserve : c’est la VMA qui te limite.' : 'Bon équilibre entre vitesse et VMA.'}</p>`; } else if (en) h += '<p class="mut">Ajoute un test 60 m pour des temps de sprint justes.</p>';
    if (en) h += '<h2>VMA</h2><svg class="ch" data-ch="vma" role="img" aria-label="Évolution de la VMA"></svg>'; if (s6) h += '<h2>60 m</h2><svg class="ch" data-ch="sp" role="img" aria-label="Évolution du 60 m"></svg><p class="mut">En secondes : plus bas, plus rapide.</p>';
    const R = records(), rk = DIST.filter(d => R[d[0]]); h += `<h2>Records</h2>${rk.length ? `<div class="rec">${rk.map(d => `<div><span>${d[1]}</span><b>${tx(R[d[0]].s, d[0] <= 100)}${d[0] <= 100 || R[d[0]].s < 20 ? ' s' : ''}</b><small>${fd(R[d[0]].date, 1)}</small></div>`).join('')}</div>` : '<p class="mut">Ils se remplissent avec tes courses, tes tests et tes passes notées.</p>'}${more('Ajouter un record', `<div class="g3">${sel('xrd', 'Distance', 200, DIST)}${inp('xrt', 'Temps', '', tin + ' placeholder="1:05"')}${inp('xrdate', 'Date', now(), 'type="date"')}</div><button data-act="addrec">Ajouter</button><p id="rerr" role="alert"></p>`)}`;
    if (en) h += `<h2>Allures</h2><table><tr><th>Zone</th><th>min/km</th><th>km/h</th>${hr ? '<th>bpm</th>' : ''}</tr>${[['E', hr && hz(.65, .78)], ['T', hr && hz(.85, .92)], ['I', hr && hz(.92, 1)], ['V'], ['R']].map(([k, b]) => `<tr><td>${ZN[k]}</td><td>${mmss(Z[k][0])}-${mmss(Z[k][1])}</td><td>${fr(3600 / Z[k][1])}-${fr(3600 / Z[k][0])}</td>${hr ? `<td>${b || '-'}</td>` : ''}</tr>`).join('')}</table>`;
    const pf = Object.entries(S.pf).filter(([, k]) => Math.abs(k - 1) > .002); if (pf.length) h += `<p>Ajustements validés : ${pf.map(([k, x]) => (CATS[k]?.n || 'Allure course') + ' ' + (x > 1 ? '+' : '-') + fr(Math.abs(x - 1) * 100) + ' % de temps').join(', ')}.</p><button data-act="pf0">Remettre les cibles du test</button>`;
    const ef = effi(); h += `<h2>Cœur</h2><p>${hr ? `FC max utilisée : <b>${hr} bpm</b> (${HM.src}).` : 'Indique ton âge, ou ta FC max si tu la connais. Sans ça, je ne peux pas interpréter tes bpm.'}</p><div class="g2">${inp('age', 'Âge', S.f.age, num)}${inp('hr', 'FC max connue', S.hr, num)}</div>${HM.src === 'estimée par l’âge' ? '<p class="mut">L’estimation par l’âge peut se tromper de 10 bpm ou plus. Un test à fond avec ta montre fera mieux : note simplement la FC max.</p>' : ''}${ef.length > 1 ? '<h3>Mètres par battement, en footing</h3><svg class="ch" data-ch="ef" role="img" aria-label="Évolution des mètres par battement"></svg><p class="mut">Si la courbe monte, tu cours plus vite pour le même effort du cœur. Regarde la tendance sur plusieurs semaines, pas une séance : chaleur et fatigue la font bouger.</p>' : '<p class="mut">Note distance, durée et FC moyenne de 2 footings pour voir ton endurance progresser.</p>'}`;
    return h + `<h2>Tests</h2><p class="mut">Deux tests à moins de 3 semaines sont lissés. Au-delà, le plus récent prend le relais.</p>${[...S.tests].sort((a, b) => a.date < b.date ? 1 : -1).map(testRow).join('')}</main>`;
  },
  test() {
    const f = S.tf, T = TESTS[f.type], sp = f.type === 'sprint';
    const how = { six: '15 min d’échauffement, 3 accélérations, puis 6 min le plus vite possible à vitesse régulière. Note la distance.', cooper: 'Même principe sur 12 min. Plus exigeant, plus représentatif de l’endurance.', t5: '5 km à fond, en solo. Le meilleur test pour préparer un 10 km ou plus.', race: 'Une course ou un chrono à fond de moins de 3 mois. Elle s’ajoute aussi à ton historique.', sprint: '20 min d’échauffement progressif, puis deux essais de 60 m départ arrêté avec 6 min de repos. Garde le meilleur. À éviter en cas de gêne aux ischios.' };
    return `${back('Noter un test')}<main><p class="mut">Pour un test déjà fait. Pas encore couru ?</p><button data-act="tests">Programmer une séance de test</button><div class="chips">${Object.entries(TESTS).map(([k, t]) => `<button data-tt="${k}" aria-pressed="${k === f.type}">${t.n}</button>`).join('')}</div><p>${how[f.type]}</p>${f.type === 'race' ? inp('name', 'Nom de la course (facultatif)', f.name, 'type="text"') : ''}<div class="g2">${f.type === 'race' ? sel('rd', 'Distance', f.rd, DIST.filter(d => d[0] >= 3000)) : ''}${T.q === 'dist' ? inp('dist', 'Distance en mètres', f.dist, num) : ''}${inp('date', 'Date', f.date || now(), `type="date" max="${now()}"`)}</div>${T.q !== 'dist' ? `<div class="g3">${sp ? inp('s', 'Secondes', f.s, num + ' step="0.01"') : inp('h', 'Heures', f.h, num) + inp('m', 'Minutes', f.m, num) + inp('s', 'Secondes', f.s, num)}</div>` : ''}<p id="terr" role="alert"></p><button class="go w" data-act="addtest">Enregistrer</button></main>`;
  },
  lib() {
    const row = t => `<button class="s" data-lib="${t}"><i class="tg ${col(t[1] === ':' ? 'test' : FAM[t] || t)}"></i><span class="t">${TN[t]}<br><span class="mut">${COACH[t][0]}</span></span></button>`;
    return back('Séances') + `<main><h2>Tests</h2>${Object.keys(TST).map(k => row('t:' + k)).join('')}${S.fav.length ? `<h2>Favoris</h2>${S.fav.map(row).join('')}` : ''}${Object.values(CATS).map(c => `<h2>${c.n}</h2>${c.t.map(row).join('')}`).join('')}</main>`;
  },
  calc() { return back('Calculateurs') + `<main><h2>Allure et passages</h2><div class="g2">${inp('cd', 'Distance en mètres', S.c.d, num)}${inp('ct', 'Temps (ex. 1:52)', S.c.t, tin)}</div><div id="c1">${c1()}</div><h2>Tapis</h2><div class="g2">${inp('ck', 'Vitesse en km/h', S.c.kmh, num + ' step="0.1"')}</div><div id="c2">${c2()}</div><h2>Équivalences de chrono</h2><div class="g2">${sel('cpd', 'Distance courue', S.c.pd, DIST.filter(d => d[0] >= 1000))}${inp('cpt', 'Temps (ex. 25:00)', S.c.pt, tin)}</div><div id="c3">${c3()}</div></main>`; },
  creer() {
    const f = S.f, T = +f.target, L = S.mode === 'libre', q = PL(f), D = f.by === 'date';
    const db = (k, a) => `<div class="days">${D3.map((d, i) => `<button data-d="${k}:${i}" aria-pressed="${!!a[i]}" aria-label="${DN[i]}">${d}</button>`).join('')}</div>`;
    const gh = guardH(); let h = back('Créer') + '<main>' + seg('mode', S.mode, [['libre', 'Programme libre'], ['course', 'Une course']]);
    if (L) h += `<h2>Ma semaine type</h2><div class="chips">${Object.keys(PRE).map((k, i) => `<button data-pre="${i}">${k}</button>`).join('')}</div>${f.slots.map(([c, t], i) => `<div class="slot"><select id="sc${i}" aria-label="Type de la séance ${i + 1}">${opt(Object.entries(CATS).map(([k, x]) => [k, x.n]), c)}</select><select id="st${i}" aria-label="Format de la séance ${i + 1}">${opt(CATS[c].t.length > 1 ? [['', 'Coach'], ...CATS[c].t.map(x => [x, TN[x]])] : [['', TN[CATS[c].t[0]]]], t)}</select><button data-rm="${i}" aria-label="Retirer la séance ${i + 1}">×</button></div>`).join('')}<p class="mut">« Coach » : je varie les formats et la progression pour toi.</p>${f.slots.length < 6 ? '<button data-act="addslot">Ajouter une séance</button>' : ''}<h2>Durée</h2>${seg('open', f.open ? 'o' : 'f', [['o', 'Sans fin'], ['f', 'Durée fixe']])}<p class="mut">${f.open ? 'Cycles de 4 semaines : 3 qui montent, 1 allégée. Le suivant part de tes vrais résultats.' : 'Le programme s’arrête à la date prévue.'}</p><div class="g2">${f.open ? '' : inp('lw', 'Semaines', f.lw, num)}${inp('start', 'Début', f.start, 'type="date"')}</div>`;
    else h += `<h2>Objectif</h2><div class="chips">${Object.entries(GOALS).filter(([, x]) => x.m).map(([k, x]) => `<button data-g="${k}" aria-pressed="${k === f.goal}">${x.n}</button>`).join('')}</div>${sel('n', 'Courses par semaine', f.n, [1, 2, 3, 4, 5, 6].map(x => [x, x]))}<h2>Quand ?</h2>${seg('by', f.by, [['sem', 'Nombre de semaines'], ['date', 'Date de la course']])}<div class="g2">${D ? inp('race', 'Date de la course', f.race, `type="date" min="${now()}"`) : inp('weeks', 'Semaines', f.weeks, num)}${inp('start', 'Début du programme', f.start, 'type="date"')}</div>${D && f.race ? `<p class="mut">Programme de ${weeksOf(P(f))} semaines, calé sur le ${fd(f.race, 1)}.</p>` : ''}${q.cont ? `<h2>Mon temps</h2>${seg('tg', f.tg, [['coach', 'Prévision du coach'], ['moi', 'Je fixe mon temps']])}${f.tg === 'moi' ? `<div class="g3">${inp('th', 'Heures', T ? Math.floor(T / 3600) : '', num)}${inp('tm', 'Minutes', T ? Math.floor(T % 3600 / 60) : '', num)}${inp('ts', 'Secondes', T ? T % 60 : '', num)}</div>` : ''}<div id="vd">${verdH()}</div>` : S.tests.some(t => t.type !== 'sprint') ? '' : '<h2>Mon temps</h2><p class="mut">Ajoute d’abord un test ou une course récente : ma prévision part de ta VMA.</p>'}`;
    const ck = (k, t, d) => `<label class="ck"><input type="checkbox" id="${k}" data-f="${k}" ${f[k] ? 'checked' : ''}><span>${t}<br><span class="mut">${d}</span></span></label>`, spr = L && f.slots.some(x => x[0] === 'sprint'), aer = !L || f.slots.some(x => x[0] !== 'sprint');
    if (q.cont) h += `<h2>Tests dans le programme</h2><p class="mut">${[aer && 'Demi-Cooper de 6 min', spr && '60 m chronométré'].filter(Boolean).join(' et ')}, à la place d’une séance rapide. À toi de choisir.</p>${ck('t0', 'Test au début', 'En semaine 1, pour partir de ton niveau exact.')}${!(L && f.open) ? ck('tm', 'Test au milieu', 'En semaine allégée, si le programme dure au moins 8 semaines.') : ''}${ck('t1', L && f.open ? 'Test à la fin de chaque cycle' : 'Test à la fin', L ? 'La dernière semaine, pour mesurer tes progrès.' : 'Avant la période allégée qui précède la course. La course elle-même mesurera le reste.')}`;
    h += `<h2>Jours possibles</h2>${db('days', f.days)}${more('Réglages', `<label>Jours de musculation des jambes</label>${db('legs', f.legs)}<div class="g2">${inp('other', 'Séances de musculation par semaine', f.other, num)}${inp('age', 'Âge', f.age, num)}${sel('longDay', 'Jour de la sortie longue', f.longDay, DN.map((d, i) => [i, d]))}${sel('maxWeek', 'Durée max par séance', f.maxWeek, [30, 45, 60, 75, 90, 120].map(x => [x, x + ' min']))}${sel('maxLong', 'Durée max sortie longue', f.maxLong, [45, 60, 75, 90, 105, 120, 150, 180, 210].map(x => [x, x + ' min']))}</div>`)}<label class="ck"><input type="checkbox" id="health" data-f="health" ${f.health ? 'checked' : ''}>J’ai une douleur, une blessure ou un problème cardiaque</label>
<p class="mut">${q.km ? `Départ calculé sur ton historique : ${fr(q.km)} km par semaine.` : 'Départ de zéro : aucune sortie notée depuis 4 semaines.'}</p><div id="gd">${gh}</div><div id="gb">${goBtn()}</div></main>`;
    return h;
  }
};
const effi = () => { const h = hrMax().v; return hist().filter(x => x.fc && x.s > 900 && x.km && ['foot', 'long'].includes(x.fam) && (!h || x.fc / h < .85)).map(x => [x.date, x.km * 1000 / (x.s / 60 * x.fc)]).reverse(); };
const vmaAt0 = () => cur ? vmaAt(posNow()) : v6(level(S.tests, 2000) || 25);
// Avant / après : premier et dernier test du programme ; sans test au début, le dernier test d'avant sert de départ
function evoH() {
  if (!cur) return ''; const ids = cur.weeks.flatMap(w => w.ss.map(s => s.id)), st = cur.weeks[0].start, srt = a => [...a].sort((x, y) => x.date < y.date ? -1 : 1);
  return ['six', 'sprint'].map(k => { const A = srt(S.tests.filter(t => t.type === k)), I = A.filter(t => ids.includes(t.from)), z = I[I.length - 1], a = I.length > 1 ? I[0] : A.filter(t => t !== z && t.date < (z ? z.date : st)).pop(); if (!z || !a || I.length === 1 && cur.p.t0 && cur.weeks[0].ss.some(s => s.id === z.from)) return ''; const sp = k === 'sprint', p = sp ? (a.s / z.s - 1) * 100 : (v6(testVdot(z)) / v6(testVdot(a)) - 1) * 100, v = t => sp ? fr(t.s, 2) + ' s' : fr(v6(testVdot(t)));
    return `<div class="vd"><h3>${sp ? 'Ton évolution au 60 m' : 'Ton évolution de VMA'}</h3>${figs([[v(a), fd(a.date)], [v(z), fd(z.date)], [(p >= 0 ? '+' : '-') + fr(Math.abs(p)) + ' %', p >= 0 ? 'de progrès' : 'de recul']])}<p>${p < -1 ? 'Un test en baisse vient souvent de la fatigue, du vent ou de la chaleur. Refais-le reposé avant de conclure.' : p < 1 ? 'Stable : l’écart est dans la marge d’erreur du test.' : 'Progrès mesuré, pas seulement estimé.'}</p></div>`; }).join('');
}
const planName = c => c.libre ? c.p.slots.map(x => CATS[x[0]].n).join(', ') : GOALS[c.p.goal].n;
const planSub = () => cur.libre ? (cur.p.open ? 'Cycle ' + (cur.cyc + 1) + ', sans date de fin' : cur.weeks.length + ' semaines') : [cur.goalS ? 'Objectif ' + hms(cur.goalS) : '', cur.p.race ? 'course le ' + fd(cur.p.race, 1) : cur.weeks.length + ' semaines'].filter(Boolean).join(', ');
const recent = () => { const H = hist().slice(0, 4); return H.length ? '<h2>Dernières sorties</h2>' + H.map(item).join('') : ''; };

// ---------- Historique : programme, courses, sorties, tests ----------
const hrTxt = x => x.fc || x.fcm ? [x.fc && 'FC ' + x.fc, x.fcm && 'max ' + x.fcm].filter(Boolean).join(', ') : '';
const HK = { prog: 'Programme', course: 'Course', sortie: 'Sortie libre', test: 'Test' };
function testDone(s, tv, v0) { // ce que le test change, dit tout de suite
  const sp = s.test === 'sprint', one = sp ? 0 : v6(testVdot(S.tests.find(t => t.from === s.id))), v1 = sp ? 0 : vmaAt0(), s6 = sprint60(S.tests); S.msg = ''; save(); render();
  sheet('Test enregistré', `<p class="mut">${resOf({ tv, tk: s.test })}</p>${sp ? `<div class="vd"><p>Vitesse max</p><div class="big">${fr(216 / (s6 - 1.1))} km/h</div><p>Tes cibles de sprint sont recalées. Ta VMA ne bouge pas : un 60 m ne la mesure pas.</p></div>` : `<div class="vd"><p>Ta VMA</p><div class="big">${fr(v1)} km/h</div><p>${v0 ? `${fr(v0)} km/h avant ce test. ` : ''}Toutes tes allures à venir sont recalculées.</p></div>${S.tests.filter(t => t.type !== 'sprint').length > 1 && Math.abs(one - v1) >= .1 ? `<p>Ce test seul donne ${fr(one)} km/h. ${cur && lvlAt(posNow()).a > 1.003 ? 'Le reste vient de la progression de ton programme et de tes tests récents.' : 'Je le combine avec tes autres tests récents, pour qu’un seul jour, bon ou mauvais, ne décide pas de tout.'}</p>` : ''}`}<button class="go w" data-act="close">Compris</button>`);
}
function resOf(d) { // ce qui compte : meilleur 60 m, distance du test, ou moyenne des passes par distance
  if (d.tv) return d.tk === 't5' ? `5 km en ${hms(d.tv)}` : d.tv < 30 ? `60 m en ${fr(d.tv, 2)} s` : fr(d.tv, 0) + ' m en ' + (TST[d.tk] || '6 min');
  const T = (d.t || []).map((t, i) => [t, d.m?.[i] || 0]).filter(x => x[0]); if (!T.length) return '';
  return [...new Set(T.map(x => x[1]))].map(m => { const a = T.filter(x => x[1] === m).map(x => x[0]), v = avg(a); return `${a.length} ${m ? 'x ' + qty({ m }) : d.m?.length ? 'x 30 m lancés' : a.length > 1 ? 'blocs' : 'bloc'} en ${tx(v, v < 20)}${v < 20 ? ' s' : d.m?.length ? '' : ' /km'}`; }).join(', ');
}
function hist() {
  const T = [...(cur ? cur.weeks.flatMap(w => w.ss) : []), ...S.extra], o = [];
  T.forEach(s => { const d = S.done[s.id]; if (d) o.push({ k: s.kind === 'c' ? 'course' : 'prog', id: 'd:' + s.id, date: d.date, title: s.title, fam: famOf(s), km: d.km, s: d.s || 0, rpe: d.rpe, fc: d.fc, fcm: d.fcm, rs: resOf(d), vm: s.kind === 'c' ? d.vm : null }); });
  S.past.forEach((x, i) => o.push({ ...x, rs: resOf(x), id: 'p:' + i })); S.log.forEach(x => o.push({ ...x, title: x.name, fam: x.k === 'course' ? 'race' : 'foot', id: 'l:' + x.id }));
  S.tests.forEach(t => { if (!t.from) o.push({ k: t.type === 'race' ? 'course' : 'test', id: 't:' + t.id, date: t.date, title: TESTS[t.type].n, fam: 'test', km: t.m / 1000, s: t.s, vm: t.vm }); });
  return o.sort((a, b) => a.date > b.date ? -1 : 1);
}
const item = x => `<button class="s" data-h="${esc(x.id)}"><i class="tg ${x.k === 'course' ? 'cor' : x.k === 'sortie' ? 'eas' : 'vio'}"></i><span class="d">${D3[dow(x.date)]}<br>${fd(x.date)}</span><span class="t">${esc(x.title)}${x.rs ? `<br><b>${x.rs}</b>` : ''}<br><span class="mut">${[HK[x.k], x.rpe ? 'effort ' + x.rpe : '', x.fc ? x.fc + ' bpm' : '', x.vm ? Math.round(x.vm.p * 100) + ' % VMA' : ''].filter(Boolean).join(', ')}</span></span><span class="k">${x.km >= .2 ? fr(+x.km, 1) + ' km' : Math.round(x.km * 1000) + ' m'}${x.s ? `<br><span class="mut">${x.s < 20 ? fr(x.s, 2) + ' s' : tx(x.s)}</span>` : ''}</span></button>`;
const testRow = t => `<div class="s"><i class="tg vio"></i><span class="t">${TESTS[t.type].n}${t.type === 'race' ? ' ' + (DIST.find(d => d[0] === t.m)?.[1] || fr(t.m / 1000) + ' km') : ''}<br><span class="mut">${fd(t.date, 1)}</span></span><span class="k">${TESTS[t.type].q === 'dist' ? fr(t.m, 0) + ' m' : t.type === 'sprint' ? fr(t.s, 2) + ' s' : hms(t.s)}</span><button data-dt="${t.id}" aria-label="Retirer ce test">×</button></div>`;
function openH(id) {
  const x = hist().find(q => q.id === id), [k, i] = [id[0], id.slice(2)]; if (!x) return; if (k === 'd') return openS(i); if (k === 'l') return openRun(i);
  const r = x.t ? `<ul class="steps">${x.t.map((t, j) => t ? `<li><span>${x.m?.[j] ? `<b>${qty({ m: x.m[j] })}</b> n° ${x.m.slice(0, j + 1).filter(m => m === x.m[j]).length}` : `Passe ${j + 1}`}</span><span>${tx(t, t < 20)}${t < 20 ? ' s' : ''}</span></li>` : '').join('')}</ul>` : '';
  sheet(esc(x.title), `<p class="mut">${HK[x.k]}, ${fd(x.date, 1)}</p>${figs([[fr(+x.km, 2), 'km'], [x.s ? tx(x.s) : '-', 'temps'], [x.rpe || '-', 'effort sur 10']])}${hrTxt(x) ? `<p>${hrTxt(x)} bpm</p>` : ''}${x.k === 'course' ? vmBox(x, '', '') : ''}${x.feel?.length ? `<p>${esc(x.feel.join(', '))}</p>` : ''}${r}<button data-delh="${esc(id)}">Supprimer de l’historique</button>`);
}
function openRun(id) { // fiche d'une course ou d'une sortie libre
  const x = S.log.find(q => q.id === id), p = x.s ? x.s / x.km : 0;
  sheet(esc(x.name), `<p class="mut">${HK[x.k]}, ${DN[dow(x.date)]} ${fd(x.date, 1)}</p>${figs([[fr(x.km, 2), 'km'], [x.s ? clock(x.s) : '-', 'temps'], [p ? mmss(p) : '-', 'min/km']])}${vmBox(x, id, 'l:' + id)}<ul class="steps">${[['Vitesse moyenne', p ? fr(3600 / p) + ' km/h' : ''], ['FC moyenne', x.fc && x.fc + ' bpm'], ['FC max', x.fcm && x.fcm + ' bpm'], ['Effort ressenti', x.rpe && x.rpe + '/10']].filter(a => a[1]).map(([a, b]) => `<li><span>${a}</span><span><b>${b}</b></span></li>`).join('')}</ul>${x.note ? `<p>${esc(x.note)}</p>` : ''}<div class="row"><button data-edit="${esc(id)}">Modifier</button><button data-delh="l:${esc(id)}">Supprimer</button></div>`);
}
function openLog(k, id) {
  const x = id ? S.log.find(q => q.id === id) : { k, date: now() }, c = x.k === 'course', s = x.s || 0; U.log = x;
  sheet(id ? 'Modifier' : c ? 'Ajouter une course' : 'Ajouter une sortie', `${inp('xname', c ? 'Nom de la course' : 'Titre (facultatif)', x.name || '', `type="text" placeholder="${c ? '10 km de Paris' : 'Footing'}"`)}<div class="g2">${c ? sel('xdist', 'Distance', DIST.some(d => d[0] === x.m) || !x.m ? x.m || 10000 : 0, [...DIST.filter(d => d[0] >= 1000), [0, 'Autre']]) : ''}${inp('xkm', c ? 'Si autre, en km' : 'Distance en km', c && DIST.some(d => d[0] === x.m) ? '' : x.km || '', num + ' step="0.01"')}${inp('xdate', 'Date', x.date, `type="date" max="${now()}"`)}</div><div class="g3">${hmsIn(s)}</div>${sel('xrpe', 'Effort sur 10', x.rpe || '', [['', 'Choisir'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(q => [q, q])])}<div class="g2">${inp('xfc', 'FC moyenne', x.fc || '', num)}${inp('xfcm', 'FC max', x.fcm || '', num)}</div>${inp('xnote', 'Note', x.note || '', 'type="text" placeholder="Parcours, météo, sensations"')}${c ? `<label class="ck"><input type="checkbox" id="xmax" ${!id || x.max ? 'checked' : ''}>Courue à fond : l’utiliser pour mon niveau</label>` : ''}<p id="serr" role="alert"></p><div class="row"><button class="go" data-act="savelog">Enregistrer</button>${id ? `<button data-delh="l:${esc(id)}">Supprimer</button>` : ''}</div>`);
}
const hmsIn = s => inp('xh', 'Heures', s >= 3600 ? Math.floor(s / 3600) : '', num) + inp('xm', 'Minutes', s ? Math.floor(s % 3600 / 60) : '', num) + inp('xs', 'Secondes', s ? Math.round(s % 60) : '', num);
const hrIn = (old = 0) => { const a = +$('xfc').value || 0, m = $('xfcm') ? +$('xfcm').value || 0 : old, bad = x => x && (x < 60 || x > 225), top = +S.hr; if (m && top && m > top && m <= 225) S.hrp = m; return [a, m, bad(a) || bad(m) ? 'FC hors limites : entre 60 et 225 bpm.' : a && m && a > m ? 'La FC moyenne dépasse la FC max. Vérifie.' : '']; };
const hmsV = () => (+$('xh').value || 0) * 3600 + (+$('xm').value || 0) * 60 + (+$('xs').value || 0);

function c1() { const m = +S.c.d, t = pT(S.c.t); if (!m || !t) return ''; const p = t / m * 1000, st = m <= 400 ? 100 : m <= 2000 ? 200 : m <= 10000 ? 1000 : 5000, a = []; for (let d = st; d < m; d += st) a.push(d); a.push(m); return `${figs([[mmss(p), 'min/km'], [fr(3600 / p), 'km/h'], [tx(t), qty({ m })]])}<ul class="steps">${a.map(d => `<li><span>${d < 1000 ? d + ' m' : fr(d / 1000) + ' km'}</span><span>${tx(d / m * t)}</span></li>`).join('')}</ul>`; }
function c2() { const v = +S.c.kmh; return v ? `<p><b>${mmss(3600 / v)} min/km</b>, soit ${tx(1440 / v)} au 400 m.</p>` : ''; }
function c3() { const m = +S.c.pd, t = pT(S.c.pt), v = t ? vdotOf(m, t) : 0; return v > 12 && v < 90 ? `<table>${DIST.filter(d => d[0] >= 1000 && d[0] !== m).map(d => `<tr><td>${d[1]}</td><td>${hms(raceTime(v, d[0]))}</td></tr>`).join('')}</table><p class="mut">Vrai si l’entraînement correspond à la distance. Sur semi et marathon, c’est souvent optimiste.</p>` : t ? '<p>Vérifie le temps saisi.</p>' : ''; }
let G = null;
function verdH() { // prévision et avis, avant de valider le programme
  const f = S.f, fc = G.fc, v = G.vd; if (!fc) return `<p class="mut">${S.tests.some(t => t.type !== 'sprint') ? 'Ma prévision s’affichera une fois les points en rouge corrigés, plus bas.' : 'Ajoute d’abord un test ou une course récente : ma prévision part de ta VMA.'}</p>`;
  const sc = [['Aujourd’hui', fc.now], ['Prudent', fc.safe], ['Réaliste', fc.real], ['Ambitieux', fc.amb]], range = `<div class="sc">${sc.map(([a, b]) => `<div class="${f.tg === 'coach' && a === 'Réaliste' ? 'on' : ''}"><span>${a}</span><b>${clock(b)}</b></div>`).join('')}</div>`;
  if (f.tg === 'coach' || !+f.target) return `<div class="vd"><p>${f.tg === 'coach' ? 'Avec ce programme, tu peux aller chercher' : 'Indique ton temps ci-dessus pour avoir mon avis. En attendant, ma prévision'}</p><div class="big">${clock(fc.real)}</div><p>Sur ${G.weeks} semaines à ${f.n} course${f.n > 1 ? 's' : ''}, depuis une VMA de ${fr(v6(level(S.tests, 2000)))}. C’est ${hms(fc.now - fc.real)} de mieux qu’aujourd’hui.</p>${range}</div>`;
  return `<div class="vd"><div class="gau" role="img" aria-label="Difficulté ${v.n} sur 7">${[1, 2, 3, 4, 5, 6, 7].map(i => `<i class="${i <= v.n ? 'f' : ''}"></i>`).join('')}</div><h3>${v.head}</h3><p>${v.txt}</p>${v.wk ? `<p>Avec ${v.wk} semaines, ce temps deviendrait réaliste.</p>` : ''}${v.n >= 6 ? '<p>Tu peux te lancer quand même : je garde ton objectif, mais je plafonne les allures à ce que ton corps peut suivre.</p>' : ''}${range}<div class="row">${v.n !== 3 ? `<button data-seg="tg:coach">Prendre ma prévision : ${clock(fc.real)}</button>` : ''}${v.wk && f.by !== 'date' ? `<button data-wk="${v.wk}">Passer à ${v.wk} semaines</button>` : ''}</div></div>`;
}
const clock = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
function guardH() {
  const L = S.mode === 'libre'; G = L ? guardsLibre(PL(S.f), S.tests, now()) : guards(P(S.f), S.tests, now()); const fc = G.fc; let h = '';
  if (G.list.length) h += '<h2>Avis du coach</h2>' + G.list.map((x, i) => `<div class="msg ${x.lv}">${esc(x.t)}${x.fix ? `<br><button data-fix="${i}">${esc(x.fix.l)}</button>` : ''}</div>`).join('');
  if (G.ok && S.tests.some(x => x.type !== 'sprint')) { const p = L ? PL(S.f) : P(S.f), W = G.plan.weeks.length, gs = L ? 0 : p.target || fc?.real || 0, gr = growPlan({ ...p, weeks: W }, L, S.tests, gs, G.plan.peak), lv = level(S.tests, 2000), a = v6(lv), e = growth(gr, W - 1).a, zz = u => zones(S.tests, now(), 0, 0, 0, u);
    h += `<h2>Ton évolution prévue</h2><table><tr><th></th><th>Semaine 1</th><th>Semaine ${W}</th></tr><tr><td>VMA</td><td>${fr(a)}</td><td><b>${fr(v6(lv * e))}</b></td></tr><tr><td>400 m</td><td>${tx(mid(zz(1).V) * .4)}</td><td><b>${tx(mid(zz(e).V) * .4)}</b></td></tr><tr><td>Seuil</td><td>${mmss(mid(zz(1).T))}</td><td><b>${mmss(mid(zz(e).T))}</b></td></tr><tr><td>Footing</td><td>${mmss(mid(zz(1).E))}</td><td><b>${mmss(mid(zz(e).E))}</b></td></tr>${gs ? `<tr><td>${GOALS[p.goal].n}</td><td>${hms(fc ? fc.now : gs)}</td><td><b>${hms(Math.max(gs, raceTime(level(S.tests, GOALS[p.goal].m) * (1 + gr.k), GOALS[p.goal].m) * (1 + gr.pen)))}</b></td></tr>` : ''}</table>`; }
  if (G.ok) { const z = zones(S.tests, now(), 0, fc ? fc.real : 0, L ? 0 : GOALS[S.f.goal].m); h += `<h2>Ta première semaine</h2>${G.plan.weeks[0].ss.map(s => `<div class="s"><i class="tg ${col(famOf(s))}"></i><span class="d">${D3[dow(s.date)]}</span><span class="t">${esc(s.title)}${s.bl.some(isMain) ? ' : ' + s.bl.filter(isMain).map(b => b.n + ' x ' + qty(b.s[0])).join(' + ') : ''}</span><span class="k">${Math.round(dur(s.bl, z) / 60)} min</span></div>`).join('')}`; }
  return h;
}
const goBtn = () => `<div class="row"><button class="go" data-act="mk" ${G.ok ? '' : 'disabled'}>${armed === 'mk' ? 'Confirmer : remplacer l’actuel' : G.vd && G.vd.n >= 6 ? 'Me lancer quand même' : 'Créer le programme'}</button></div>${G.ok ? '' : '<p class="mut">Corrige d’abord les points en rouge.</p>'}`;

// ---------- Courbes ----------
function charts() {
  document.querySelectorAll('svg.ch').forEach(v => {
    const kd = v.dataset.ch, sp = kd === 'sp', a = (kd === 'ef' ? effi() : kd === 'pj' ? cur.weeks.map(w => [w.start, vmaAt(w.i)]) : S.tests.filter(t => (t.type === 'sprint') === sp).map(t => [t.date, sp ? t.s : v6(testVdot(t))])).sort((x, y) => x[0] < y[0] ? -1 : 1), w = v.clientWidth, h = 170; if (!a.length || !w) return;
    const t0 = a[0][0], dt = Math.max(1, diffD(t0, a[a.length - 1][0])), ys = a.map(x => x[1]), lo = Math.min(...ys), hi = Math.max(...ys), k = Math.max(hi - lo, kd === 'ef' ? .08 : sp ? .4 : 1), X = d => a.length < 2 ? w / 2 : 26 + (w - 52) * diffD(t0, d) / dt, Y = y => 122 - (y - (lo + hi) / 2 + k / 2) / k * 82;
    let o = `<path d="M0 140H${w}" stroke="var(--line)"/><polyline points="${a.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" fill="none" stroke="var(--vio)" stroke-width="4" stroke-linejoin="round"/>`, px = -99;
    a.forEach((p, i) => { const x = X(p[0]), last = i === a.length - 1; o += `<circle cx="${x}" cy="${Y(p[1])}" r="5" fill="var(--cor)"/>`; if (x - px > 54 && (last || X(a[a.length - 1][0]) - x > 54)) { px = x; o += `<text x="${x}" y="${Y(p[1]) - 12}" text-anchor="middle" font-size="15" font-weight="600" fill="var(--ink)">${fr(p[1], ['vma', 'pj'].includes(kd) ? 1 : 2)}</text><text x="${x}" y="160" text-anchor="middle" font-size="13" fill="var(--mut)">${fd(p[0])}</text>`; } });
    v.innerHTML = o;
  });
}

// ---------- Fenêtres ----------
const shut = '<button class="x" data-act="close" aria-label="Fermer">×</button>', sheet = (t, h) => { $('db').innerHTML = `<div class="top"><h2>${t}</h2>${shut}</div>${h}`; show(); }, show = () => { if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; };
function openS(id) {
  const s = find(id), d = S.done[id] || {}, z = zs(s), { list, mode: md } = repsOf(s), spt = s.test === 'sprint', mode = spt ? 'time' : md;
  U.fb = { id, spt, t: d.t ? [...d.t] : list.map((x, i) => spt && !i && d.tv || 0), n: d.n ?? list.length, feel: [...(d.feel || [])], mode, list, tg: d.tg || list.map(x => target(x, z)), gr: groups(s) };
  $('db').innerHTML = `<div class="top"><h2>${esc(s.title)}</h2>${shut}</div><p class="mut">${cap1(DN[dow(s.date)])} ${fd(s.date)}</p>
${stepsH(s)}${garB(s)}${['e', 'l'].includes(s.kind) ? '' : more('Échauffement', `<ol>${warm(s).map(x => `<li>${x}</li>`).join('')}</ol>`)}
${s.kind === 'c' && d.s ? vmBox({ ...d, km: d.km }, id, '') : ''}<h2>Mon retour</h2><div id="rp">${repH()}</div>
${dT(s) ? inp('xt', `Distance courue pendant les ${TST[s.test]}, en mètres`, d.tv || '', num) : ''}${s.test === 't5' ? `<label>Ton temps sur 5 km</label><div class="g3">${hmsIn(d.tv || 0)}</div>` : ''}${s.kind === 'c' ? `<div class="g3">${hmsIn(d.s || 0)}</div>` : ''}
${easyK(s) ? `<div class="g2">${inp('xkm', 'Distance (km)', d.km || '', num + ' step="0.01" placeholder="' + fr(kmS(s)) + '"')}${inp('xdur', 'Durée (min)', d.s ? Math.round(d.s / 60) : '', num)}</div>` : ''}
<div class="g2">${inp('xfc', 'FC moyenne', d.fc || '', num)}${s.kind === 't' && !spt || s.kind === 'c' ? inp('xfcm', 'FC max', d.fcm || '', num) : ''}${s.kind === 't' ? '' : sel('xrpe', 'Effort sur 10', d.rpe || '', [['', 'Choisir'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(x => [x, x + ({ 1: ' très facile', 4: ' facile', 7: ' dur', 10: ' maximal' }[x] || '')])])}</div><p class="mut">FC facultative : la moyenne de toute la sortie${easyK(s) || s.kind === 'c' ? '' : ', échauffement et repos compris'}, telle que la montre l’affiche.${!hrMax().v && easyK(s) ? ' Pour que je m’en serve, indique ton âge ou ta FC max dans Progrès.' : ''}</p>
<div class="chips"><button data-feel="Douleur" aria-pressed="${U.fb.feel.includes('Douleur')}">J’ai eu une douleur</button></div>
<p id="serr" role="alert"></p><div class="row"><button class="go" data-act="done">Enregistrer</button>${S.done[id] ? '<button data-act="undo">Marquer non faite</button>' : ''}</div>
${more('Déplacer ou retirer', `<div class="g2">${inp('xd', 'Nouvelle date', s.date, 'type="date"')}<button data-act="move">Déplacer</button></div><button data-act="skip">Retirer cette séance</button>`)}`;
  show();
}
const dT = s => ['six', 'cooper'].includes(s.test); // tests dont le résultat est une distance
const easyK = s => ['e', 'l'].includes(s.kind); // footing, sortie longue : distance et durée sont les données utiles
// Passes regroupées comme dans la séance : un titre par bloc, et chaque ligne porte sa distance
function groups(s) {
  const o = []; let i = 0;
  s.bl.forEach(b => {
    const q = repsOf({ ...s, bl: [{ ...b, n: 1 }] }).list; if (!q.length) return;
    if (q.length === 1) o.push({ h: `${b.n} x ${qty(q[0])}`, l: q[0].l, one: 1, r: Array.from({ length: b.n }, (_, k) => ({ i: i++, q: qty(q[0]), k: `${k + 1} sur ${b.n}` })) });
    else for (let k = 0; k < b.n; k++) o.push({ h: b.n > 1 ? `Tour ${k + 1} sur ${b.n}` : 'Tes passes', l: '', r: q.map((x, j) => ({ i: i++, q: qty(x), k: `${j + 1} sur ${q.length}` })) });
  });
  o.forEach((g, j) => { const same = o.filter(x => x.one && x.h === g.h && x.l === g.l); if (same.length > 1) g.sr = `Série ${same.indexOf(g) + 1} : `; });
  return o;
}
const nameOf = i => { for (const g of U.fb.gr) for (const x of g.r) if (x.i === i) return `${g.sr || (g.one ? '' : g.h + ', ')}${x.q}, ${x.k}`; return `Passe ${i + 1}`; };
const dec = i => U.fb.tg[i] < 20;
function repH() {
  const F = U.fb; if (!F.mode) return '';
  if (F.mode === 'count') return `<div class="rh"><h3>${F.gr.map(g => g.h).join(' + ')}</h3></div><p class="mut">${esc(F.list[0].l)}</p><label for="xn">Combien en as-tu réussi, sur ${F.list.length} ?<input id="xn" ${num} max="${F.list.length}" value="${F.n}"></label>`;
  const ut = i => dec(i) ? ' s' : F.mode === 'pace' ? ' /km' : '';
  return `<p>${F.mode === 'pace' ? 'Ton allure sur chaque bloc, en min/km.' : dec(0) ? 'Ton temps en secondes, par exemple 8,4.' : 'Ton temps, par exemple 1:52 ou 152.'} ${F.spt ? 'Je garde le meilleur des deux.</p>' : 'Laisse vide une passe non faite.</p><button data-act="fill">Tout remplir avec la cible</button>'}${F.gr.map(g => `<section class="rg"><div class="rh"><h3>${g.sr || ''}${g.h}</h3><span>${g.one ? `cible ${tx(F.tg[g.r[0].i], dec(g.r[0].i))}${ut(g.r[0].i)}` : ''}</span></div>${g.l ? `<p class="mut">${esc(g.l)}</p>` : ''}<div class="reps">${g.r.map(({ i, q, k }) => `<div><label for="t${i}"><b>${q}</b>${k}</label><button data-st="${i}:-1" aria-label="${nameOf(i)}, plus rapide">-</button><input id="t${i}" data-t="${i}" type="text" inputmode="${dec(i) ? 'decimal' : 'text'}" autocomplete="off" aria-label="${nameOf(i)}" placeholder="${tx(F.tg[i], dec(i))}" value="${shown(i)}"><button data-st="${i}:1" aria-label="${nameOf(i)}, plus lente">+</button><span id="g${i}">${gap(i)}</span></div>`).join('')}</div></section>`).join('')}`;
}
const shown = i => { const t = U.fb.t[i]; return t && dec(i) ? fr(t, 2) : tx(t); }; // les centièmes saisis sont gardés
const gap = i => { const F = U.fb, d = F.t[i] - F.tg[i]; return !F.t[i] ? '' : Math.abs(d) < (dec(i) ? .05 : .5) ? 'pile' : (d > 0 ? '+' : '-') + fr(Math.abs(d), dec(i) ? 1 : 0) + ' s'; };
const testBtn = k => `<button class="s" data-lib="t:${k}"><i class="tg vio"></i><span class="t">${TN['t:' + k]}<br><span class="mut">${COACH['t:' + k][0]}</span></span></button>`;
function openLib(t) {
  const L = level(S.tests, 2000, now()) || 25, s = t[1] === ':' ? tst(t.slice(2)) : make(t, .4, zones(S.tests, now(), S.adj), { lim: 75, cap: 99, vma: v6(L), km: t === 'long' ? Math.max(6, from0().longest) : 5 }); U.lib = s; U.lk = t;
  $('db').innerHTML = `<div class="top"><h2>${TN[t]}</h2>${shut}</div>${sFigs(s)}${prof(s)}${detail(s)}<div class="g2">${inp('xld', 'Date', now(), 'type="date"')}<button class="go" data-act="addlib">Ajouter</button></div><p id="lerr" role="alert"></p><button data-act="fav" data-t="${t}">${S.fav.includes(t) ? 'Retirer des favoris' : 'Mettre en favori'}</button>`; show();
}
const garB = s => S.done[s.id] || s.date < now() ? '' : `<div class="row"><button class="gh" data-icu="${s.id}">Garmin${SOLO && sentOf(s) ? ' : envoyée' : ''}</button></div>`;
function lapH(s) { // ce qui se passera sur la montre
  const L = lapPlan(s), X = s.bl.flatMap(b => b.s); if (!L.warm) return '';
  const each = X.some(L.each), end = X.some(L.end), t6 = dT(s), t5 = s.test === 't5', dr = X.some(x => x.l === 'Ligne droite'), fly = s.type === 'fly';
  return `<h3>Le bouton Lap sur ta montre</h3><ul class="lp">${each && !dr ? '' : '<li><b>Après l’échauffement :</b> la montre affiche « Prêt ? » et attend. Appuie quand tu veux continuer.</li>'}${dr ? `<li><b>Lignes droites et marche :</b> tout s’enchaîne seul.</li>` : ''}${each ? `<li><b>${t6 || t5 ? 'Juste avant le test' : 'Avant chaque départ'} :</b> la montre affiche « Prêt ? » et attend. Mets-toi en place, appuie et pars.</li>` : '<li><b>Ensuite :</b> tout s’enchaîne seul, rien à toucher.</li>'}${fly ? '<li><b>Fin de l’élan :</b> appuie en entrant dans la zone lancée.</li>' : ''}${end ? '<li><b>À l’arrivée :</b> appuie encore. Le temps du tour est ton chrono, à noter dans ton retour.</li>' + (t5 ? '' : '<li><b>Repos :</b> le décompte part seul, puis « Prêt ? » revient et la montre t’attend.</li>') : each && !t6 ? '<li><b>Fin de la montée et retour :</b> la montre bipe et enchaîne seule.</li>' : ''}</ul><p class="mut">N’appuie pas sur Start : il met toute la séance en pause.</p>`;
}
function openIcu(id) {
  const s = find(id), man = `<h3>Par copier-coller</h3><ol><li>Une seule fois : compte gratuit sur <a href="https://intervals.icu" target="_blank" rel="noopener">intervals.icu</a>, connecte Garmin Connect et coche l’envoi des séances planifiées.</li><li>Le ${fd(s.date)} dans son calendrier, ajoute une séance de course et colle ce texte.</li><li>Synchronise ta montre.</li></ol><button data-act="copy">Copier la séance</button><pre id="icu">${esc(toIcu(s, zs(s), FORMS[icu.f]))}</pre><h3>Dans Garmin Connect</h3><p>Entraînement, Créer un entraînement, Course à pied. Recopie les étapes. Là où tu dois appuyer sur Lap, choisis « Appui sur le bouton Lap » comme durée de l’étape.</p>${stepsH(s)}`;
  U.icu = id; $('db').innerHTML = `<div class="top"><h2>Vers ta montre Garmin</h2>${shut}</div><p class="mut">${esc(s.title)}, ${DN[dow(s.date)]} ${fd(s.date)}</p><div id="icb">${icuH()}</div>${lapH(s)}${SOLO ? more('Le faire manuellement', man) : man}<div class="row"><button data-s="${id}">Voir la séance</button></div>`; show();
}

// ---------- Envoi d'une séance vers Intervals.icu, à la demande ----------
// La clé reste dans ce téléphone : hors de S, donc jamais dans les copies de sauvegarde ni la synchro.
const IK = 'romevo-icu';
let icu = { key: '', sent: {}, err: '' };
try { icu = { ...icu, ...JSON.parse(localStorage.getItem(IK)) }; } catch (e) {}
const icuSave = () => { try { localStorage.setItem(IK, JSON.stringify(icu)); } catch (e) {} };
async function icuCall(method, path, body) {
  const go = h => fetch('https://intervals.icu/api/v1/athlete/0/' + path, { method, cache: 'no-store', headers: { Authorization: 'Basic ' + btoa('API_KEY:' + icu.key), ...h }, ...(body ? { body: JSON.stringify(body) } : {}) });
  let q; try { q = await go({ 'Content-Type': 'application/json' }).catch(() => go({})); } catch (e) { throw Error(navigator.onLine === false ? 'Pas de réseau. Réessaie quand tu es connecté.' : 'intervals.icu est injoignable pour le moment. Réessaie plus tard, ou copie la séance à la main.'); }
  if (q.status === 401 || q.status === 403) throw Error('Clé refusée par intervals.icu. Vérifie qu’elle est copiée en entier.');
  if (!q.ok) throw Error(`intervals.icu a refusé l’envoi (erreur ${q.status}).`);
  return q.json().catch(() => null);
}
const extOf = s => 'romevo-' + (s.id[0] === 'x' ? '' : S.plan?.k + '-') + s.id; // même séance, même identifiant : un renvoi met à jour sans doublon
const eventOf = (s, f = 0) => ({ category: 'WORKOUT', type: 'Run', start_date_local: s.date + 'T00:00:00', name: s.title, description: toIcu(s, zs(s), FORMS[f]) });
const sentOf = s => icu.sent[extOf(s)];
async function sendIcu(s) { // on relit ce qu'intervals.icu a compris ; si un nom ou un appui est mal lu, on renvoie sous une forme plus simple
  const k = extOf(s), h = JSON.stringify(eventOf(s)); icu.err = '';
  try {
    for (let f = icu.f ?? 0; f < FORMS.length; f++) {
      const was = icu.sent[k]?.id, res = await icuCall('POST', 'events/bulk?upsert=true', [{ ...eventOf(s, f), external_id: k }]); let ev = Array.isArray(res) ? res[0] : res; const id = ev?.id;
      icu.sent[k] = { id, h, d: s.date }; icuSave();
      if (was && id && was !== id) await icuCall('PUT', 'events/bulk-delete', [{ id: was }]);
      if (!ev?.workout_doc?.steps && id) ev = await icuCall('GET', 'events/' + id).catch(() => null);
      const got = icuRead(ev?.workout_doc), ok = icuOk(s, zs(s), FORMS[f], ev?.workout_doc); icu.sent[k].n = [...new Set(got.map(x => x.text || '?'))]; icu.sent[k].ok = ok;
      if (ok) { icu.f = f; break; } if (!got.length) f = Math.max(f, FORMS.length - 2); // rien à relire : forme la plus sûre
    }
  } catch (x) { icu.err = x.message; if (icu.sent[k] && !icu.sent[k].ok) icu.sent[k].h = ''; }
  if (icu.err.startsWith('Clé')) icu.key = ''; icuSave();
}
async function dropIcu(s) {
  const k = extOf(s), x = icu.sent[k]; icu.err = ''; if (!x) return;
  try { await icuCall('PUT', 'events/bulk-delete', [x.id ? { id: x.id } : { external_id: k }]); delete icu.sent[k]; } catch (e) { icu.err = e.message; }
  icuSave();
}
function icuH() {
  if (!SOLO) return '<p>L’envoi direct marche seulement dans ROMEVO installée sur ton iPhone. Ici, copie la séance.</p>';
  const s = find(U.icu), al = `<p role="alert">${esc(icu.err)}</p>`; if (!s) return '';
  if (!icu.key) return `<h3>Envoi direct</h3><p>Une seule fois, relie ROMEVO à intervals.icu. Ensuite, un seul bouton suffira.</p><ol><li>Ouvre les <a href="https://intervals.icu/settings" target="_blank" rel="noopener">paramètres d’intervals.icu</a>.</li><li>Tout en bas, dans la partie développeur, affiche ta clé API et copie-la.</li><li>Colle-la ici.</li></ol>${inp('xkey', 'Clé API', '', 'type="password" autocomplete="off" autocapitalize="off" spellcheck="false"')}<p class="mut">Elle donne accès à ton compte intervals.icu : ne la partage pas. Elle reste dans ce téléphone.</p>${al}<button class="go w" data-act="icuon">Relier et envoyer cette séance</button>`;
  const x = sentOf(s), same = x?.h === JSON.stringify(eventOf(s)), soon = diffD(now(), s.date) < 7;
  return `<h3>Envoi direct</h3><p>${!x ? `Seule cette séance part dans intervals.icu, le jour prévu : ${DN[dow(s.date)]} ${fd(s.date)}` : same ? `<b>Envoyée, le ${fd(s.date)} dans intervals.icu.</b> ${soon ? 'Synchronise ta montre avec Garmin Connect.' : 'Garmin la recevra environ une semaine avant.'}` : '<b>La séance a changé depuis l’envoi.</b> Renvoie-la pour mettre à jour la même, sans doublon.'}</p>${same && x.n?.length ? `<p class="mut">Étapes sur la montre : ${esc(x.n.join(', '))}.</p>` : ''}${same && !x.ok ? '<p class="msg">intervals.icu a peut-être mal lu certaines étapes. Vérifie la séance sur ta montre avant de partir.</p>' : ''}${al}<button class="go w" data-act="icugo">${!x ? 'Envoyer cette séance' : same ? 'Renvoyer' : 'Mettre à jour'}</button><div class="row">${x ? '<button data-act="icudel">Retirer d’intervals.icu</button>' : ''}<button data-act="icuoff">Changer de clé</button></div>`;
}
const icuDo = async (b, t, f) => { b.disabled = true; b.textContent = t; const s = find(U.icu); if (s) await f(s); render(); if ($('icb')) $('icb').innerHTML = icuH(); };
async function copy(t, b) { try { await navigator.clipboard.writeText(t); b.textContent = 'Copié'; } catch (e) { b.textContent = 'Copie bloquée : sélectionne le texte'; } }

// ---------- Actions ----------
function addTest(t) {
  const was = S.tests.filter(o => kindOf(o) === kindOf(t));
  const v = t.type === 'sprint' ? 0 : testVdot(t); if (t.type === 'sprint' ? !(t.s >= 6 && t.s <= 16) : !(v >= 15 && v <= 85)) return 'Ce résultat ne semble pas possible. Vérifie la saisie.';
  S.tests.push({ ...t, id: uid() }); if (t.type === 'sprint') delete S.pf.sprint; else S.pf = S.pf.sprint ? { sprint: S.pf.sprint } : {}; S.last = {}; const o = was.filter(x => Math.abs(diffD(x.date, t.date)) <= SMOOTH), nw = was.some(x => diffD(t.date, x.date) > SMOOTH);
  const old = t.type !== 'sprint' && diffD(t.date, maxDate(S.tests.filter(x => x.type !== 'sprint'))) > 63;
  S.msg = nw || old ? 'Résultat ancien : il compte dans l’historique et les records, ton niveau actuel ne bouge pas.' : o.length ? `Test proche d’un autre : ton niveau est la moyenne pondérée des ${o.length + 1}.` : was.length ? 'Nouveau test : il remplace l’ancien, tes allures sont à jour.' : 'Niveau enregistré, tes allures sont calculées.'; return '';
}
const nextOf = d => todo().filter(s => s.id !== d), saveR = () => { save(); render(); };
function decide(key, ok) {
  const [k, id] = [key[0], key.slice(2)];
  if (k === 's') { const d = S.done[id], a = d.an; if (ok) { const s = find(id); apply(a.ch, all().filter(x => !S.done[x.id] && x.date >= (s.date < now() ? s.date : now())), s, S.pf, a.fam); } a.st = ok ? 'ok' : 'no'; }
  else { const b = bilan(id); if (ok && b?.ch) apply(b.ch, todo().filter(s => s.date < addD(monday(now()), 7)), {}, S.pf, ''); S.seen[id] = 1; }
  $('dlg').close(); saveR();
}
const act = {
  tests() { sheet('Faire un test', `<p>Choisis le test. Il s’ajoute à ton plan à la date voulue, et son résultat met à jour tes allures.</p>${Object.keys(TST).map(k => testBtn(k)).join('')}<div class="row"><button data-go="test">J’ai déjà un résultat à noter</button></div>`); },
  close() { $('dlg').close(); }, copy(b) { copy($('icu').textContent, b); }, msg() { S.msg = ''; saveR(); }, tread(b) { U.tread = !U.tread; if ($('dlg').open && U.lib) openLib(U.lk); else render(); },
  addtest() {
    const f = S.tf, T = TESTS[f.type], sp = f.type === 'sprint', s = T.q === 'dist' ? T.s : (sp ? 0 : (+f.h || 0) * 3600 + (+f.m || 0) * 60) + (+f.s || 0), m = T.q === 'dist' ? +f.dist : T.m || +f.rd, date = f.date || now(), id = uid(), rc = f.type === 'race';
    const e = date > now() ? 'La date est dans le futur.' : addTest({ type: f.type, m, s, date, ...(rc ? { from: id } : {}) }); if (e) return $('terr').textContent = e;
    if (rc) S.log.push({ id, k: 'course', name: f.name || DIST.find(d => d[0] === m)[1], date, m, km: m / 1000, s, rpe: '', max: true });
    Object.assign(S.tf, { dist: '', h: '', m: '', s: '', date: '', name: '' }); const g = S.msg; S.tab = 'progres'; S.msg = ''; saveR(); scrollTo(0, 0); sheet('Enregistré', `<p>${g}</p>${cur ? '' : '<button class="go" data-go="creer">Créer un programme</button>'}`);
  },
  addrec() { const m = +$('xrd').value, s = pT($('xrt').value, m <= 100); if (!(s > m / 12.5 && s < m)) return $('rerr').textContent = 'Vérifie le temps saisi.'; S.recs.push({ m, s, date: $('xrdate').value || now() }); saveR(); },
  savelog() {
    const x = U.log, c = x.k === 'course', m = c && +$('xdist').value ? +$('xdist').value : (+$('xkm').value || 0) * 1000, s = hmsV(), date = $('xdate').value || now(), mx = c && $('xmax').checked, id = x.id || uid(), err = t => $('serr').textContent = t;
    if (!(m >= 200 && m < 3e5)) return err('Indique la distance.'); if (date > now()) return err('La date est dans le futur.'); if (c && !s) return err('Indique ton temps.'); if (s && (s / m * 1000 < 120 || s / m * 1000 > 1500)) return err('Distance et temps ne collent pas. Vérifie.');
    const [fc, fcm, he] = hrIn(); if (he) return err(he); const hm0 = hrMax().v;
    const keep = S.tests, om = S.msg; S.tests = S.tests.filter(t => t.from !== id); S.msg = ''; if (mx && m >= 1500) { const e = addTest({ type: 'race', m, s, date, from: id }); if (e) { S.tests = keep; S.msg = om; return err(e); } }
    const g = S.msg; S.msg = om; S.log = S.log.filter(q => q.id !== id); const old = x.id ? x : null; S.log.push({ ...(old && old.date === date && old.vm ? { vm: { ...old.vm } } : {}), id, k: x.k, name: $('xname').value.trim() || (c ? DIST.find(d => d[0] === m)?.[1] || fr(m / 1000) + ' km' : 'Sortie libre'), date, m: c ? m : 0, km: Math.round(m) / 1000, s, rpe: +$('xrpe').value || '', note: $('xnote').value.trim(), max: mx, fc, fcm }); setVm(S.log[S.log.length - 1], id);
    $('dlg').close(); S.tab = 'histo'; saveR(); const lg = S.log.find(q => q.id === id); const r = fc && hm0 ? fc / hm0 : 0, ht = !r ? '' : `${fc} bpm de moyenne, soit ${Math.round(r * 100)} % de ta FC max : ${r > .85 ? 'effort soutenu, garde 48 h avant la prochaine séance dure.' : r > .78 ? 'un peu au-dessus de la zone facile.' : 'bonne zone d’endurance.'}`; const bx = vmBox(lg, id, 'l:' + id) + [g, ht].filter(Boolean).map(x => `<p>${x}</p>`).join(''); if (bx) sheet('Enregistré', bx);
  },
  icuon(b) { const k = $('xkey').value.trim(); if (!k) return; icu.key = k; return icuDo(b, 'Envoi…', sendIcu); },
  icugo(b) { return icuDo(b, 'Envoi…', sendIcu); }, icudel(b) { return icuDo(b, 'Retrait…', dropIcu); },
  icuoff() { icu.key = ''; icu.err = ''; icuSave(); $('icb').innerHTML = icuH(); },
  hrup() { S.hr = S.hrp; S.hrp = 0; saveR(); }, hrno() { S.hrp = 0; saveR(); },
  exp(b) { copy(JSON.stringify(S), b); },
  async expf(b) { const f = new File([JSON.stringify(S)], 'romevo-' + now() + '.json', { type: 'application/json' }); try { if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); } b.textContent = 'Copie enregistrée'; } catch (e) { if (e.name !== 'AbortError') b.textContent = 'Échec : utilise Copier mes données'; } },
  imp() { sheet('Importer', `<p>Colle ici les données copiées depuis l’autre version de ROMEVO, ou choisis un fichier de sauvegarde.</p><label for="xpaste">Données<textarea id="xpaste" rows="5"></textarea></label><label for="xfile" style="margin-top:12px">Fichier<input id="xfile" type="file" accept=".json,application/json"></label><p id="serr" role="alert"></p><div class="row"><button class="go" data-act="impok">Importer</button></div>`); },
  async impok(b) {
    let o; try { const f = $('xfile').files[0]; o = JSON.parse(f ? await f.text() : $('xpaste').value.trim()); if (!o || !Array.isArray(o.tests) || !o.f) throw 0; } catch (e) { return $('serr').textContent = 'Données illisibles. Recopie-les en entier.'; }
    const n = o.tests.length + (o.log || []).length + (o.past || []).length + Object.keys(o.done || {}).length;
    if (armed !== 'imp') { armed = 'imp'; $('serr').textContent = `${n} éléments trouvés. Ils remplaceront tout ce qui est dans cette version. Touche encore pour confirmer.`; b.textContent = 'Confirmer l’import'; return; }
    armed = ''; try { S = norm(o); S.tab = 'histo'; derive(); V.jour(); } catch (e) { return $('serr').textContent = 'Import impossible : données incomplètes.'; } $('dlg').close(); saveR();
  },
  hmore() { U.hn = (U.hn || 60) + 100; render(); },
  plus() { sheet('Ajouter', `<div class="acts">${[['go:creer', 'Créer un programme', 'Libre ou pour une course'], ['act:tests', 'Faire un test', 'Séance à programmer'], ['go:test', 'Noter un test', 'Déjà fait'], ['log:course', 'Ajouter une course', 'Officielle, même ancienne'], ['log:sortie', 'Ajouter une sortie', 'Hors programme'], ['go:lib', 'Choisir une séance', 'Bibliothèque et tests'], ['go:calc', 'Calculateurs', 'Allure, passages, tapis']].map(([a, t, p]) => `<button data-${a.split(':')[0]}="${a.split(':')[1]}"><b>${t}</b><span>${p}</span></button>`).join('')}</div>`); },
  pf0() { S.pf = {}; saveR(); }, addslot() { S.f.slots.push(['foot', '']); saveR(); },
  copyall(b) { copy(all().map(s => `${fd(s.date)} - ${s.title} (${fr(kmS(s))} km)\n${s.bl.map(x => (x.n > 1 ? x.n + ' x ' : '') + x.s.map(y => qty(y) + ' ' + y.l.toLowerCase() + ' (' + pace(y, zs(s)).replace(/<[^>]+>/g, '') + ')').join(' + ')).join('\n')}`).join('\n\n'), b); },
  arch() { // tout ce qui est fait part dans l'historique permanent
    const T = [...(cur ? cur.weeks.flatMap(w => w.ss) : []), ...S.extra]; T.forEach(s => { const d = S.done[s.id]; if (!d) return; const { an, tg, ...k } = d; S.past.push({ ...k, k: s.kind === 'c' ? 'course' : 'prog', title: s.title, fam: famOf(s) }); S.tests.forEach(t => { if (t.from === s.id) t.from = 'past'; }); });
    S.extra = S.extra.filter(s => s.date >= now() && !S.done[s.id]); S.done = {}; S.skip = {}; S.last = {}; S.plan = null; S.pause = null; armed = '';
  },
  delplan() { if (armed !== 'delplan') { armed = 'delplan'; return render(); } act.arch(); saveR(); },
  mk() { if (cur && armed !== 'mk') { armed = 'mk'; return $('gb').innerHTML = goBtn(); } const L = S.mode === 'libre', p = JSON.parse(JSON.stringify({ ...(L ? PL(S.f) : P(S.f)), weeks: G.weeks })), pl = G.plan; act.arch(); S.adj = 0; S.plan = { p, libre: L, cyc: 0, goalS: L ? 0 : p.target || (G.fc ? G.fc.real : 0), weeks: pl.weeks }; S.plan.gr = growPlan({ ...p, weeks: pl.weeks.length }, L, S.tests, S.plan.goalS, pl.peak); derive(); if (!L && S.plan.goalS) S.plan.gap = Math.max(0, raceAt(pl.weeks.length) / S.plan.goalS - 1); S.tab = 'plan'; U.pv = 'liste'; saveR(); scrollTo(0, 0); },
  goalup() { cur.goalS = Math.round(raceAt(cur.weeks.length)); cur.gap = 0; S.seen['g' + monday(now())] = 1; saveR(); }, goalno() { S.seen['g' + monday(now())] = 1; saveR(); },
  cycle() {
    const lw = cur.weeks.slice(-4).map(w => w.ss.filter(s => S.done[s.id])).filter(a => a.length), kms = lw.map(a => a.reduce((x, s) => x + (+S.done[s.id].km || s.km), 0)), D = all().filter(s => S.done[s.id] && s.w >= cur.weeks.length - 4);
    const e = addD(cur.weeks[cur.weeks.length - 1].start, 7), st = e >= now() ? e : dow(now()) === 0 ? now() : next(), p = { ...cur.p, start: st, km: kms.length ? avg(kms) : cur.p.km, longest: Math.max(3, cur.p.longest * .9, ...D.map(s => +S.done[s.id].km || 0)) };
    const plan = D.length >= cur.p.slots.length * 2; if (plan) cur.cyc++; const nb = buildLibre(p, S.tests, now(), cur.cyc); nb.weeks.forEach((w, i) => { w.i = cur.weeks.length; w.ss.forEach((s, k) => s.id = w.i + '-' + k); cur.weeks.push(w); }); if (!plan) S.msg = 'Peu de séances notées sur ce cycle : je repars au même niveau, sans monter la charge.'; saveR(); scrollTo(0, 0);
  },
  pause() { S.pause = { why: $('xwhy').value, from: $('xfrom').value || now() }; S.tab = 'jour'; saveR(); scrollTo(0, 0); },
  resume() { const to = $('to').value || now(), q = S.pause; if (to <= q.from) { S.pause = null; return saveR(); } const r = resume(cur ? cur.weeks : [], S.done, q.from, to, q.why, cur && !cur.libre ? cur.p.race : ''); if (r.slow) ['sprint', 'vmac', 'vmal', 'seuil', 'race'].forEach(k => S.pf[k] = clamp((S.pf[k] || 1) * (1 + (k === 'sprint' ? r.slow / 2 : r.slow)), .88, 1.15)); r.drop.forEach(i => S.skip[i] = 1); S.seen[addD(monday(to), -7)] = 1; S.pause = null; S.msg = `${r.off} jour${r.off > 1 ? 's' : ''} d’arrêt. ${r.txt} ${r.race}`; saveR(); scrollTo(0, 0); },
  fill() { const F = U.fb; F.t = F.tg.map((x, i) => dec(i) ? Math.round(x * 10) / 10 : Math.round(x)); $('rp').innerHTML = repH(); },
  done() {
    const F = U.fb, id = F.id, s = find(id), rpe = +$('xrpe')?.value || 0, date = s.date <= now() ? s.date : now(), tv = F.spt ? Math.min(...F.t.filter(Boolean), 1e9) % 1e9 : s.test === 't5' ? hmsV() : s.kind === 't' ? +$('xt').value || 0 : 0, z = zs(s), v0 = S.tests.some(t => t.type !== 'sprint') ? vmaAt0() : 0;
    if (F.mode === 'time' || F.mode === 'pace') { const b = F.t.findIndex((x, i) => x && (x < F.tg[i] * .6 || x > F.tg[i] * 2)); if (b >= 0) return $('serr').textContent = `${nameOf(b)} : ${tx(F.t[b], dec(b))} semble faux. Écris par exemple ${tx(F.tg[b], dec(b))}.`; }
    if (s.kind === 't' && !tv) return $('serr').textContent = F.spt ? 'Note le temps d’au moins un des deux sprints.' : s.test === 't5' ? 'Note ton temps sur 5 km.' : `Note la distance courue pendant les ${TST[s.test]}.`;
    if (!rpe && s.kind !== 't') return $('serr').textContent = 'Choisis ton effort sur 10 : il compte autant que les temps.';
    if (tv) { S.tests = S.tests.filter(t => t.from !== id); const e = addTest(s.test === 'sprint' ? { type: 'sprint', m: 60, s: tv, date, from: id } : s.test === 't5' ? { type: 't5', m: 5000, s: tv, date, from: id } : { type: s.test, m: tv, s: TESTS[s.test].s, date, from: id }); if (e) return $('serr').textContent = e; }
    const [fc, fcm, he] = hrIn(S.done[id]?.fcm); if (he) return $('serr').textContent = he;
    const cs = s.kind === 'c' ? hmsV() : 0; if (cs) { S.tests = S.tests.filter(t => t.from !== id); const e = addTest({ type: 'race', m: s.bl[0].s[0].m, s: cs, date, from: id }); if (e) return $('serr').textContent = e; }
    const n = F.mode === 'count' ? +$('xn').value || 0 : F.t.filter(Boolean).length, fam = famOf(s), old = S.done[id], had = F.mode === 'count' || F.t.some(Boolean);
    let an = analyse(s, { t: F.t, n, rpe, feel: F.feel, fc, fcm, hm: hrMax().v }, z, S.last[fam]?.id === id ? null : S.last[fam]); if (old?.an?.st === 'ok') an = null; // déjà appliqué, on n'ajuste pas deux fois
    S.done[id] = { date, km: +$('xkm')?.value || (s.kind === 'c' ? s.bl[0].s[0].m / 1000 : +(kmS(s) - (F.mode === 'time' && had ? F.list.reduce((a, x, i) => a + (F.t[i] ? 0 : x.m), 0) / 1000 : 0)).toFixed(1)), rpe, feel: F.feel, n, tv, ...(tv ? { tk: s.test } : {}), fc, fcm, s: cs || ($('xdur') ? (+$('xdur').value || 0) * 60 : old?.s || 0), ...(cs ? { max: true } : {}), ...(F.mode && F.mode !== 'count' ? { t: F.t, tg: F.tg, m: F.mode === 'time' ? F.list.map(x => x.l === 'Lancé à fond' ? 0 : x.m) : [] } : {}), an: an || (old?.an?.st === 'ok' ? old.an : null) };
    if (an && (had || fc)) S.last[fam] = { id, code: an.code }; save(); render();
    if (an) { $('db').innerHTML = `<div class="top"><h2>Séance enregistrée</h2>${shut}</div>${propH(an, 's:' + id)}`; $('dlg').scrollTop = 0; } else if (tv) testDone(s, tv, v0); else $('dlg').close();
  },
  undo() { delete S.done[U.fb.id]; S.tests = S.tests.filter(t => t.from !== U.fb.id); $('dlg').close(); saveR(); }, move() { const d = $('xd').value; if (!d) return; find(U.fb.id).date = d; $('dlg').close(); saveR(); }, skip() { S.skip[U.fb.id] = 1; S.extra = S.extra.filter(s => s.id !== U.fb.id); $('dlg').close(); saveR(); },
  addlib() { const d = $('xld').value || now(), s = { ...U.lib, date: d, id: 'x' + uid() }, HT = [...HARD, 'test'], hard = HT.includes(famOf(s)) && all().find(x => Math.abs(diffD(x.date, d)) <= 1 && HT.includes(famOf(x)) && !S.done[x.id]); if (hard && armed !== 'lib' + d) { armed = 'lib' + d; return $('lerr').textContent = `${hard.title} est déjà prévu le ${fd(hard.date)}, à moins de 48 h. Touche encore Ajouter pour confirmer.`; } armed = ''; s.km = kmS(s); S.extra.push(s); $('dlg').close(); S.tab = 'plan'; U.pv = 'mois'; U.cm = d.slice(0, 7); U.cd = d; saveR(); },
  fav(b) { const t = b.dataset.t; S.fav = S.fav.includes(t) ? S.fav.filter(x => x !== t) : [...S.fav, t]; b.textContent = S.fav.includes(t) ? 'Retirer des favoris' : 'Mettre en favori'; saveR(); }
};
addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (!['mk', 'delplan', 'addlib', 'impok'].includes(d.act) && !d.delh) armed = '';
  if (d.go) { const sub = ['creer', 'test', 'lib', 'calc']; if (sub.includes(d.go) && !sub.includes(S.tab)) U.from = S.tab; S.tab = d.go; if ($('dlg').open) $('dlg').close(); saveR(); scrollTo(0, 0); } else if (d.act) act[d.act](b); else if (d.s) { U.lib = null; openS(d.s); } else if (d.icu) openIcu(d.icu); else if (d.lib) openLib(d.lib);
  else if (d.edit) openLog(null, d.edit); else if (d.vm) { const i = d.vm.slice(2), x = S.log.find(q => q.id === i); setVm(x, i, true); saveR(); openRun(i); } else if (d.log) openLog(d.log); else if (d.h) openH(d.h); else if (d.hf) { U.hf = d.hf; render(); } else if (d.day) { S.tab = 'plan'; U.pv = 'mois'; U.cm = d.day.slice(0, 7); U.cd = d.day; saveR(); scrollTo(0, 0); }
  else if (d.delh) { if (armed !== d.delh) { armed = d.delh; b.textContent = 'Confirmer la suppression'; return; } armed = ''; const k = d.delh[0], i = d.delh.slice(2); if (k === 'l') { S.log = S.log.filter(x => x.id !== i); S.tests = S.tests.filter(t => t.from !== i); } if (k === 'p') S.past.splice(+i, 1); if (k === 't') S.tests = S.tests.filter(t => t.id !== i); $('dlg').close(); saveR(); }
  else if (d.ease) { const [i, n] = d.ease.split(':'), x = S.log.find(q => q.id === i); if (+n) todo().filter(s => diffD(x.date, s.date) < +n && HARD.concat('test').includes(famOf(s))).forEach(s => soften(s, .7)); S.seen[i] = 1; saveR(); }
  else if (d.ok) decide(d.ok, 1); else if (d.no) decide(d.no, 0);
  else if (d.st) { const [i, k] = d.st.split(':').map(Number), F = U.fb, q = dec(i) ? .1 : 1; F.t[i] = Math.round(Math.max(1, (F.t[i] || Math.round(F.tg[i] / q) * q) + (F.t[i] ? k * q : 0)) * 100) / 100; $('t' + i).value = shown(i); $('g' + i).textContent = gap(i); }
  else if (d.feel) { const F = U.fb.feel, i = F.indexOf(d.feel); i < 0 ? F.push(d.feel) : F.splice(i, 1); b.setAttribute('aria-pressed', i < 0); }
  else if (d.seg) { const [k, v] = d.seg.split(':'); if (k === 'pv') U.pv = v; if (k === 'mode') S.mode = v; if (k === 'open') S.f.open = v === 'o'; if (k === 'by') S.f.by = v; if (k === 'tg') S.f.tg = v; saveR(); }
  else if (d.cm) { const m = s2d((U.cm || now().slice(0, 7)) + '-01'); m.setMonth(m.getMonth() + +d.cm); U.cm = d2s(m).slice(0, 7); U.cd = ''; render(); } else if (d.cd) { U.cd = d.cd; render(); }
  else if (d.pre) { S.f.slots = Object.values(PRE)[+d.pre].map(x => [...x]); saveR(); } else if (d.rm) { S.f.slots.splice(+d.rm, 1); saveR(); }
  else if (d.tt) { S.tf.type = d.tt; saveR(); } else if (d.dt) { S.tests = S.tests.filter(t => t.id !== d.dt); saveR(); }
  else if (d.g) { S.f.goal = d.g; { const q = from0(), w = minWeeks(d.g, q.km, q.cont); S.f.weeks = Math.max(GOALS[d.g].def, w < 40 ? w : 0); } S.f.target = 0; saveR(); }
  else if (d.wk) { S.f.weeks = +d.wk; saveR(); } else if (d.fix) { const s = { ...G.list[+d.fix].fix.set }; if (S.mode === 'libre' && s.weeks) { s.lw = s.weeks; delete s.weeks; } Object.assign(S.f, s); saveR(); }
  else if (d.d) { const [k, i] = d.d.split(':'); S.f[k][i] = S.f[k][i] ? 0 : 1; b.setAttribute('aria-pressed', !!S.f[k][i]); save(); reG(); }
});
const reG = () => { if (S.tab === 'creer') { $('gd').innerHTML = guardH(); if ($('vd')) $('vd').innerHTML = verdH(); $('gb').innerHTML = goBtn(); } };
addEventListener('input', e => {
  const t = e.target, v = t.type === 'checkbox' ? t.checked : t.value, k = t.dataset.f; armed = '';
  if (t.dataset.t) { const i = +t.dataset.t; U.fb.t[i] = pT(v, dec(i)); $('g' + i).textContent = gap(i); return; }
  if (!k || k[0] === 'x' || k === 'to') return;
  if (k === 'hr') S.hr = v; else if (S.tab === 'calc') { S.c[{ cd: 'd', ct: 't', ck: 'kmh', cpd: 'pd', cpt: 'pt' }[k]] = v; $('c1').innerHTML = c1(); $('c2').innerHTML = c2(); $('c3').innerHTML = c3(); }
  else if (S.tab === 'test') S.tf[k] = v;
  else if (['th', 'tm', 'ts'].includes(k)) S.f.target = (+$('th').value || 0) * 3600 + (+$('tm').value || 0) * 60 + (+$('ts').value || 0);
  else { if (k === 'start' && !v) return; S.f[k] = v; }
  save(); if (t.type !== 'date') reG();
});
addEventListener('change', e => {
  const t = e.target, m = /^s([ct])(\d)$/.exec(t.id); if (m) { S.f.slots[+m[2]] = m[1] === 'c' ? [t.value, ''] : [S.f.slots[+m[2]][0], t.value]; return saveR(); }
  if (t.dataset.t) { t.value = shown(+t.dataset.t); return; }
  if (t.type === 'date' && S.tab === 'creer' || ['hr', 'other', 'age'].includes(t.id)) render();
});
function render() {
  if (!S.plan && S.f.start < monday(now())) S.f.start = next(); derive(); const y = scrollY, op = [...document.querySelectorAll('#app details.more')].map(d => d.open), same = $('app').dataset.tab === S.tab;
  $('nav').innerHTML = [['jour', 'Jour'], ['plan', 'Plan'], ['', 'Ajouter'], ['histo', 'Historique'], ['progres', 'Progrès']].map(([k, l]) => k ? `<button data-go="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${IC[k]}<span>${l}</span></button>` : `<button class="plus" data-act="plus" aria-label="Ajouter">${IC.plus}</button>`).join('');
  $('app').innerHTML = V[S.tab](); $('app').dataset.tab = S.tab; if (same) document.querySelectorAll('#app details.more').forEach((d, i) => { if (op[i]) d.open = true; }); charts(); scrollTo(0, same ? y : 0);
}
try { const x = JSON.parse(localStorage.getItem(KEY)); if (x) S = norm(x); } catch (e) {}
render(); if (S.plan && !S.plan.k) save(); const ro = new ResizeObserver(charts); ro.observe($('app'));
// Sauvegarde privée par personne ; rien n'est écrit avant la première lecture
(async () => {
  try {
    const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]), id = user && await user.id(); if (!db || !id) return;
    const root = 'data/users/' + id, q = await db.collection(root).get(); if (q.metadata?.fromCache) return;
    const y = {}; let st = null; q.docs.forEach(d => { const v = d.data(); if (d.id === 'couloir1') st = v; else if (/^h\d{4}$/.test(d.id)) { y[d.id.slice(1)] = JSON.parse(v.json); sent[d.id.slice(1)] = v.json; } });
    ref = { state: db.doc(root + '/couloir1'), year: k => db.doc(root + '/h' + k) }; where = 'ton compte Claude';
    if (st && st.at > S.at) { const o = JSON.parse(st.json); if ((o.v || 1) >= 3) { o.past = Object.values(y).flatMap(x => x.past); o.log = Object.values(y).flatMap(x => x.log); } S = norm(o); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (!$('dlg').open) render(); }
    else if (S.at) push();
  } catch (e) {}
})();
}
