// Coach : programmes libres, bibliothèque, analyse passe par passe, bilan de semaine, reprise après pause.
if (typeof module !== 'undefined') Object.assign(globalThis, require('./engine.js'));
const CATS = {
  foot: { n: 'Footing', t: ['foot', 'strides', 'progr'] }, long: { n: 'Sortie longue', t: ['long'] }, fart: { n: 'Fartlek', t: ['fart'] },
  vmac: { n: 'VMA courte', t: ['z30', 'v200', 'v300', 'v400', 'pyr'] }, vmal: { n: 'VMA longue', t: ['v600', 'v800', 'v1000'] },
  seuil: { n: 'Seuil', t: ['seuil', 'seuilL'] }, cote: { n: 'Côtes', t: ['hill', 'hillL'] }, sprint: { n: 'Sprint', t: ['acc', 'fly', 'end'] }
};
const TN = { foot: 'Footing', strides: 'Footing et lignes droites', progr: 'Footing progressif', long: 'Sortie longue', fart: 'Fartlek 1 min', z30: '30/30', v200: '200 m', v300: '300 m', v400: '400 m', pyr: 'Pyramide 200-300-400', v600: '600 m', v800: '800 m', v1000: '1 000 m', seuil: 'Seuil par blocs', seuilL: 'Seuil long', hill: 'Côtes courtes à fond', hillL: 'Côtes longues', acc: 'Accélérations', fly: 'Vitesse lancée', end: 'Vitesse endurance' };
const TST = { six: '6 min', cooper: '12 min', t5: '5 km', sprint: '60 m' }; // tests proposés en séance
Object.assign(TN, { 't:six': 'Demi-Cooper, 6 min', 't:cooper': 'Cooper, 12 min', 't:t5': '5 km chronométré', 't:sprint': 'Sprint 60 m' });
const HARD = ['fart', 'vmac', 'vmal', 'seuil', 'cote', 'sprint'];
const PRE = {
  'Sprint, VMA et footing': [['sprint', ''], ['foot', ''], ['vmac', '']], 'Priorité VMA': [['vmac', ''], ['foot', 'strides'], ['vmal', '']],
  'Priorité sprint': [['sprint', ''], ['foot', ''], ['sprint', '']], 'Cardio et muscu': [['foot', ''], ['fart', '']], 'Base complète': [['foot', 'strides'], ['vmac', ''], ['seuil', ''], ['long', '']]
};
// [pourquoi, sensations attendues, erreur à éviter]
const COACH = {
  foot: ['Développer le moteur aérobie et récupérer entre les séances dures.', 'Tu peux parler par phrases entières, tu finis avec de l’envie.', 'Courir trop vite : la séance dure suivante en paie le prix.'],
  strides: ['Un footing facile, puis quelques lignes droites pour garder une foulée rapide.', 'Lignes droites vives et relâchées, jamais à fond.', 'Transformer les lignes droites en sprints.'],
  progr: ['Apprendre à accélérer sur la fatigue sans séance dure.', 'Début très facile, fin soutenue mais maîtrisée.', 'Accélérer trop tôt.'],
  long: ['Endurance, résistance des tendons et des muscles.', 'Facile longtemps, jambes lourdes acceptables sur la fin.', 'Partir trop vite ou sans eau au-delà de 75 min.'],
  fart: ['Varier les allures sans pression du chrono.', 'Souffle court sur la minute vive, retour au calme avant la suivante.', 'Garder les yeux sur la montre.'],
  z30: ['Accumuler du temps près de ta VMA avec peu de casse musculaire.', 'Facile au début, vraiment dur sur le dernier tiers.', 'Sprinter les premières ou marcher les récupérations.'],
  v200: ['Vitesse et économie de course.', 'Rapide mais relâché, épaules basses.', 'Courir le premier 200 m à fond.'],
  v300: ['Étape entre le 200 et le 400 m : tenir la VMA sans asphyxie.', 'Dur sur les 100 derniers mètres seulement.', 'Partir trop vite.'],
  v400: ['Le format clé pour faire monter la VMA.', 'Les 3 premiers semblent faciles, les 3 derniers demandent du mental.', 'Un premier 400 m trop rapide : tous les suivants se dégradent.'],
  pyr: ['Changer de distance à la même allure pour apprendre la régularité.', 'Le 400 m est le sommet, la descente paraît plus facile.', 'Accélérer sur les 200 m.'],
  v600: ['Rester plus longtemps à haute consommation d’oxygène.', 'Respiration forte dès le 2e tiers.', 'Courir à l’allure du 400 m.'],
  v800: ['Rester plus longtemps à haute consommation d’oxygène.', 'Dur mais régulier, tu pourrais en faire une de plus.', 'Courir à l’allure du 400 m.'],
  v1000: ['Transformer ta VMA en endurance de course.', 'Les 300 derniers mètres piquent, sans exploser.', 'Raccourcir les récupérations.'],
  seuil: ['Repousser le moment où l’effort devient intenable.', 'Quelques mots possibles, pas une phrase.', 'Courir trop vite : ce n’est plus du seuil.'],
  seuilL: ['Tenir un effort soutenu en continu.', 'Confortable au début, concentration sur la fin.', 'Démarrer au-dessus de l’allure.'],
  hill: ['Puissance et force avec moins de contrainte aux ischios que le sprint à plat.', 'Explosif, tu redescends sans être essoufflé.', 'Repartir trop tôt.'],
  hillL: ['VMA et force à la fois, avec moins d’impact.', 'Cuisses et souffle travaillent ensemble.', 'Courir penché en deux.'],
  acc: ['Qualité de départ et mise en action.', 'Chaque sprint est frais, poussée vers l’arrière.', 'Repos trop court : ce n’est plus du sprint mais du cardio.'],
  fly: ['Vitesse maximale pure.', 'Rapide et relâché, visage détendu.', 'Forcer : tu te crispes et tu ralentis.'],
  end: ['Garder ta vitesse quand la fatigue arrive.', 'Contrôlé, juste en dessous du maximum.', 'Partir à 100 %.'],
  r5: ['Mémoriser ton allure de course.', 'Dur mais régulier.', 'Aller plus vite que l’allure prévue.'], test: ['Mesurer ton niveau pour recalculer tes allures.', 'Maximal sur la fin.', 'Partir trop vite ou fatigué de la veille.'], race: ['Le jour J.', 'Facile au premier tiers, dur au dernier.', 'Partir avec les autres au lieu de ton allure.']
};
Object.assign(COACH, {
  't:six': ['Mesure ta VMA. Court et facile à refaire souvent.', 'Dur dès la 3e minute, maximal sur la dernière.', 'Partir trop vite, ou fatigué de la veille.'],
  't:cooper': ['Mesure ta VMA avec plus d’endurance. Plus exigeant que le demi-Cooper.', 'Maîtrisé sur les 4 premières minutes, maximal sur les 2 dernières.', 'Partir à l’allure d’un 6 min.'],
  't:t5': ['Mesure ta VMA et ton endurance. Le plus utile avant un 10 km ou plus.', 'Dur mais régulier, puis tout ce qui reste sur le dernier kilomètre.', 'Un premier kilomètre trop rapide.'],
  't:sprint': ['Mesure ta vitesse max et recale tes sprints. Ne change pas ta VMA.', 'Explosif et relâché, deux essais bien reposés.', 'Le faire avec une gêne aux ischios ou mal échauffé.']
});
COACH.r10 = COACH.rH = COACH.rM = COACH.r5;
const keyOf = s => s.kind === 't' ? 't:' + (s.test || 'six') : s.kind === 'c' ? 'race' : s.type || (s.kind === 'l' ? 'long' : 'foot');
const famOf = s => s.kind === 't' ? 'test' : s.kind === 'c' ? 'race' : s.fam || FAM[s.type] || (s.kind === 'l' ? 'long' : 'foot');
const warm = s => ({
  sprint: ['10 min de footing très facile', '3 min de mobilité : chevilles, hanches, ischios en dynamique', '2 x 20 m de chaque : montées de genoux, talons-fesses, griffés, foulées bondissantes', '3 accélérations de 50 m à 70, 80 puis 90 %, retour en marchant', '3 min de repos avant le premier sprint'],
  vma: ['12 à 15 min de footing facile', '2 x 20 m de chaque : montées de genoux, talons-fesses, pas chassés', '3 lignes droites de 80 m en accélérant, retour en marchant'],
  seuil: ['12 à 15 min de footing facile', '2 lignes droites de 80 m souples'], easy: ['Pars 5 min plus lentement que ton allure de footing, c’est suffisant']
}[{ sprint: 'sprint', cote: 'sprint', vmac: 'vma', vmal: 'vma', test: s.test === 'sprint' ? 'sprint' : 'vma', race: 'vma', seuil: 'seuil', fart: 'seuil' }[famOf(s)] || 'easy']);

function make(type, p, z, o) { // o : lim, cap, vma, km
  if (type === 'foot') return { ...easy(o.km), type, fam: 'foot' };
  if (type === 'strides') return { ...easy(Math.max(3, o.km - 1), TN.strides, 5), type, fam: 'foot' };
  if (type === 'long') return { ...easy(o.km, 'Sortie longue'), kind: 'l', type, fam: 'long' };
  if (type === 'progr') { const m = Math.max(1000, Math.round(o.km / 3 * 2) * 500); return { kind: 'e', type, fam: 'foot', title: TN.progr, bl: [{ n: 1, s: [{ l: 'Facile', z: 'J', m }] }, { n: 1, s: [{ l: 'Footing', z: 'E', m }] }, { n: 1, s: [{ l: 'Soutenu', z: 'T', m: Math.max(500, m - 500) }] }] }; }
  return workout(type, p, z, o.lim, o.cap, o.vma);
}
const hardN = p => p.slots.filter(x => HARD.includes(x[0])).length;
function layLibre(p) {
  const H = p.slots.filter(x => HARD.includes(x[0])), L = p.slots.find(x => x[0] === 'long'), E = p.slots.filter(x => !HARD.includes(x[0]) && x !== L);
  const y = layout({ ...p, n: p.slots.length }, H.length, !!L); if (!y) return null;
  const all = [...y.Q, ...y.E, ...(L ? [y.long] : [])], fresh = d => { for (let k = 1; k <= 7; k++) if (all.includes((d - k + 7) % 7) || p.legs[(d - k + 7) % 7]) return k; return 7; };
  const Q = [...y.Q].sort((a, b) => fresh(b) - fresh(a)), rank = ['sprint', 'cote', 'vmac', 'vmal', 'seuil', 'fart'];
  const h = [...H].sort((a, b) => rank.indexOf(a[0]) - rank.indexOf(b[0])).map((x, i) => [x, Q[i]]); // le sprint prend le jour le plus frais
  let near = 7; y.Q.forEach((a, i) => y.Q.slice(i + 1).forEach(b => { const g = Math.abs(a - b); near = Math.min(near, g, 7 - g); }));
  return { h, e: E.map((x, i) => [x, y.E[i]]), l: L ? [L, y.long] : null, near };
}
const AUTO = {
  vmac: [['z30', 'v200'], ['v300', 'v400', 'v200'], ['v400', 'pyr', 'v400']], vmal: [['v600'], ['v800', 'v600'], ['v1000', 'v800']], seuil: [['seuil'], ['seuil', 'seuilL'], ['seuilL', 'seuil']],
  cote: [['hill', 'hillL'], ['hillL', 'hill'], ['hillL', 'hill']], fart: [['fart'], ['fart'], ['fart']], sprint: [['hill', 'acc'], ['acc', 'fly'], ['fly', 'end', 'acc']]
};
function buildLibre(p, tests, today, cyc = 0) {
  const W = p.open ? 4 : p.weeks, start = monday(p.start), z = zones(tests, today), vma = v6(level(tests, 2000, today) || 25), kmh = 3600 / mid(z.E), y = layLibre(p), weeks = [];
  const E = y.e.length, minE = 20 / 60 * kmh; let foot = clamp((p.km - y.h.length * 6) / Math.max(1, E + (y.l ? 1 : 0)), minE, 9), long = Math.max(4, p.longest), peak = 0, longMax = 0;
  for (let i = 0; i < W; i++) {
    const dl = i % 4 === 3 && (p.open || i < W - 1), last = !p.open && i === W - 1;
    const pr0 = p.open ? clamp(cyc * .3 + i * .14, 0, 1) : W > 2 ? i / (W - 2) : 0, pr = clamp(pr0 * (p.km < 8 && !cyc ? .7 : 1), 0, 1), ph = pr < .35 ? 0 : pr < .7 ? 1 : 2;
    if (i && !dl) { foot *= 1.05; long = Math.min(Math.max(long * 1.1, long + .5), 16); }
    const ss = [], add = (d, s) => ss.push({ ...s, date: addD(start, i * 7 + d) }), test = p.open ? !!(p.t0 && !cyc && !i || i === 3 && (p.t1 ?? cyc % 2 === 0)) : testAt(p, i, W, W - 1);
    const o = { lim: p.maxWeek, cap: Math.max(7.2 + pr * 2.3, p.km * .5), vma }; let tE = 0, tS = 0;
    y.h.forEach(([x, d], k) => {
      if (test && x[0] === 'sprint' && !tS) { tS = 1; return add(d, { ...tst('sprint'), slot: x[0] }); }
      if (test && ['vmac', 'vmal', 'cote', 'seuil', 'fart'].includes(x[0]) && !tE) { tE = 1; return add(d, { ...tst('six'), slot: x[0] }); }
      const A = AUTO[x[0]][ph], same = y.h.slice(0, k).filter(q => q[0][0] === x[0]).length;
      add(d, make(x[1] || A[(i + same) % A.length], dl ? pr * .3 : pr, z, o));
    });
    const f = clamp(foot * (dl ? .8 : 1), minE, (p.maxWeek - 7) / 60 * kmh);
    y.e.forEach(([x, d], k) => test && !y.h.length && !k ? add(d, { ...tst('six'), slot: x[0] }) : add(d, make(x[1] || 'foot', pr, z, { km: f })));
    if (y.l) { const L = clamp(long * (dl ? .75 : 1), minE, p.maxLong / 60 * kmh); longMax = Math.max(longMax, L); add(y.l[1], make('long', pr, z, { km: L })); }
    if (!cyc && !i && p.t0) testFirst(ss, p);
    ss.sort((a, b) => a.date < b.date ? -1 : 1).forEach((s, k) => { s.id = cyc * 4 + i + '-' + k; s.km = dist(s.bl, z) / 1000; });
    const km = ss.reduce((a, s) => a + s.km, 0); peak = Math.max(peak, km);
    weeks.push({ i: cyc * 4 + i, start: addD(start, i * 7), phase: dl ? 'Allégée' : last ? 'Bilan' : ['Base', 'Développement', 'Intensité'][ph], km, ss });
  }
  return { weeks, peak, longMax, W };
}
function guardsLibre(p, tests, today) {
  const r = [], stop = (t, fix) => r.push({ lv: 'stop', t, fix }), warn = (t, fix) => r.push({ lv: 'warn', t, fix }), n = p.slots.length, h = hardN(p), nd = p.days.filter(Boolean).length;
  const softer = () => { const a = p.slots.map(x => [...x]), i = a.map(x => HARD.includes(x[0])).lastIndexOf(true); a[i] = ['foot', '']; return { l: 'Remplacer une séance dure par un footing', set: { slots: a } }; };
  if (p.health) stop('Douleur, blessure, malaise ou problème cardiaque signalé : vois un médecin avant de commencer.');
  if (!n) stop('Ajoute au moins une séance.');
  if (!p.cont && h) stop('Avant la VMA, le seuil ou le sprint, il faut courir 30 min sans marcher. Commence par « Préparer une course », 5 km : le programme démarre en course et marche.');
  if (p.cont && !tests.some(t => t.type !== 'sprint')) stop('Il manque un test d’endurance : sans lui, aucune allure fiable. Ajoute un test ou une course récente.');
  if (nd < n) stop(`${n} séances pour ${nd} jour${nd > 1 ? 's' : ''} possible${nd > 1 ? 's' : ''} : ajoute des jours ou retire des séances.`);
  if (n >= 5 && p.km < 25) stop(`${n} courses par semaine en partant de ${Math.round(p.km)} km : trop risqué. Commence à 3, 4 au plus.`);
  if (h > 3) stop(`${h} séances dures par semaine : tu ne les récupéreras pas. Deux, trois au maximum.`, softer());
  else if (h === 3) warn('3 séances dures par semaine : réservé aux coureurs bien entraînés.', softer());
  else if (h === 2 && p.km < 5) warn('2 séances dures en partant de presque rien : garde les 2 premières semaines faciles à 7/10 maximum.', softer());
  if (h && h === n && n > 1) warn('Que des séances dures : ajoute ou remplace par un footing, c’est lui qui construit la base.', softer());
  if (!p.open && p.weeks < 4) stop('Moins de 4 semaines ne suffit pas pour progresser.', { l: 'Passer à 6 semaines', set: { weeks: 6 } });
  if (!p.open && p.weeks > 16) warn('Au-delà de 16 semaines, le mode sans fin par cycles est plus adapté.', { l: 'Passer en cycles', set: { open: true } });
  if (p.slots.some(x => x[0] === 'sprint') && !tests.some(t => t.type === 'sprint')) warn('Pas de test 60 m : tes temps de sprint sont estimés, donc peu précis.');
  if (n + p.other >= 6) warn(`${n + p.other} séances par semaine tous sports confondus : garde un jour complet de repos et surveille le sommeil.`);
  let plan = null;
  if (!r.some(x => x.lv === 'stop')) { if (h > 1 && layLibre(p).near < 2) warn('Deux séances dures à moins de 48 h : libère un autre jour pour les espacer.'); plan = buildLibre(p, tests, today); }
  return { list: r, ok: !!plan, plan, fc: null, weeks: p.open ? 4 : p.weeks };
}

// ---------- Retour passe par passe ----------
const quick = x => HI[x.z] >= .6;
function repsOf(s) { // passes à renseigner : temps (distance connue), allure (blocs longs) ou simple compte
  if (['e', 'l'].includes(s.kind)) return { mode: '', list: [] };
  const list = []; s.bl.forEach(b => { for (let i = 0; i < b.n; i++) b.s.forEach(x => { if (quick(x) && x.l !== 'Ligne droite' && x.l !== 'Élan progressif') list.push(x); }); });
  return { list, mode: s.kind === 't' || s.kind === 'c' ? '' : list.length && list.every(x => x.m) ? 'time' : list.length && list.every(x => x.d >= 240) ? 'pace' : 'count' };
}
const lag = x => 'SA'.includes(x.z) && x.m && x.l !== 'Lancé à fond' ? 1.1 : 0; // mise en action, départ arrêté
const target = (x, z) => x.m ? x.m / 1000 * mid(z[x.z]) + lag(x) : mid(z[x.z]);
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
// fb : t[] (s par passe, 0 = non faite), n (compte), rpe, feel[] ; prev : dernière analyse de la même famille
function analyse(s, fb, z, prev) {
  const { list, mode } = repsOf(s), fam = famOf(s), sp = fam === 'sprint', P = x => String(Math.round(Math.abs(x) * 1000) / 10).replace('.', ',') + ' %';
  let tired = fb.feel.some(f => ['Jambes lourdes', 'Mal dormi'].includes(f));
  const out = (code, head, why, ch) => ({ code, head, why, ch, fam: fam === 'long' ? 'foot' : fam }), hm = fb.hm || 0, fa = hm && fb.fc ? fb.fc / hm : 0, fm = hm && fb.fcm ? fb.fcm / hm : 0, pc = x => Math.round(x * 100) + ' %';
  if (fb.feel.includes('Douleur')) return out('pain', 'Pas de séance rapide tant que la douleur est là', 'Garde du footing facile seulement s’il est indolore. Si ça dure plus de quelques jours, revient à chaque sortie ou te fait boiter : médecin du sport ou kiné.', { ease: 1 });
  if (!mode && ['e', 'l'].includes(s.kind) && fa) { // footing : la FC moyenne dit si c'était vraiment facile
    const say = `${fb.fc} bpm de moyenne, soit ${pc(fa)} de ta FC max.`, lim = Math.round(hm * .78);
    if (fa > .82 || (fa > .79 && fb.rpe >= 6)) return tired ? out('hardEasy', 'Cœur haut, mais tu étais fatigué', say + ' On ne change rien sur un mauvais jour. Le prochain footing : reste sous ' + lim + ' bpm, quitte à marcher.', null) : out('hardEasy', 'Footing trop rapide pour ton cœur', say + ` Un footing doit rester sous ${lim} bpm environ. Chaleur, côtes ou café peuvent jouer, mais je préfère ralentir l’allure prévue.`, { pace: clamp((fa - .77) * .8, .02, .06) });
    if (fa > .78) return out('keepEasy', 'Un peu au-dessus de la zone facile', say + ` Vise moins de ${lim} bpm au prochain. Je ne touche pas encore à l’allure.`, null);
    if (fb.rpe >= 7) return out('hardEasy', 'Cœur calme, mais jambes en difficulté', say + ' Ton allure est bonne pour le cœur : la fatigue est musculaire. Dors, mange, et garde le prochain footing court.', null);
    if (fa < .7 && fb.rpe && fb.rpe <= 3 && prev?.code === 'low') return out('low', 'Tu peux accélérer un peu tes footings', say + ' Deuxième footing de suite très bas et facile.', { pace: -.02 });
    if (fa < .7 && fb.rpe && fb.rpe <= 3) return out('low', 'Footing très facile, parfait', say, null);
    return out('okEasy', 'Footing bien dosé', say + ' C’est la bonne zone.', null);
  }
  if (!mode) return ['e', 'l'].includes(s.kind) && fb.rpe >= 7 ? out('hardEasy', 'Ce footing aurait dû être facile', 'À 7/10 ou plus, tu cours trop vite ou tu manques de repos. Cours le prochain 20 à 30 s/km plus lentement, sans regarder l’allure.', null) : null;
  let N = list.length, n, dev = 0, drift = 0, q = 0;
  if (mode === 'count') n = Math.min(N, fb.n ?? N);
  else {
    const d = list.map((x, i) => fb.t[i] ? fb.t[i] / target(x, z) - 1 : null).filter(x => x !== null); n = d.length; if (!n) return null;
    dev = avg(d); if (n >= 3) { const k = Math.max(1, Math.floor(n / 3)); q = avg(d.slice(0, k)); drift = (1 + avg(d.slice(-k))) / (1 + q) - 1; } else if (n === 2) { q = d[0]; drift = (1 + d[1]) / (1 + d[0]) - 1; }
  }
  const c = n / N, again = prev && ['big', 'mid'].includes(prev.code); let pts = mode === 'count' ? `${n} passes sur ${N}.` : `${n} sur ${N}, en moyenne ${P(dev)} ${dev > 0 ? 'plus lent' : 'plus rapide'} que prévu, ${Math.abs(drift) < .01 ? 'régulier' : drift > 0 ? 'ralentissement de ' + P(drift) : 'accélération de ' + P(drift) + ' sur la fin'}.`;
  // FC max de la séance : utile sur les efforts d'au moins 1 min, trop lente à monter sur 30/30, côtes et sprint
  const useH = fm && ['vmac', 'vmal', 'seuil', 'race'].includes(fam) && !['z30', 'v200'].includes(s.type), top = useH && fm >= .97;
  if (useH && fam !== 'seuil' && fm < .87 && (dev > .035 || drift > .05 || c < .9)) { tired = true; pts += ` Ta FC n’a pas dépassé ${pc(fm)} : ce sont les jambes ou la fatigue qui ont lâché, pas le cœur.`; }
  else if (top && fam !== 'seuil') pts += ` FC montée à ${pc(fm)} : ton cœur était au maximum.`;
  if (sp) { // sprint : la qualité prime, on coupe le volume dès que la vitesse chute
    if (drift > .05 || c < .75) return out('mid', 'Moins de sprints, plus de repos', pts + ' Au-delà de 5 % de perte, tu ne travailles plus la vitesse. On coupe avant la chute.', { ratio: .75, rest: 60 });
    if (Math.abs(dev) > .05) return out(dev > 0 ? 'big' : 'fast', dev > 0 ? 'Temps cibles trop ambitieux' : 'Tu vaux mieux que tes temps cibles', pts + ' Tes sprints sont réguliers, c’est donc la cible qui est fausse. Je la recale.', { pace: clamp(dev * .8, -.08, .08) });
    if (fb.rpe && fb.rpe <= 8 && !tired) return out('ok', 'Un sprint de plus la prochaine fois', pts + ' Vitesse tenue jusqu’au bout.', { add: 1 });
    return out('keep', 'On garde la même séance', pts + ' C’est exactement le but : vite et sans perte.', null);
  }
  const k = mode === 'pace' ? .6 : 1; // au seuil, les écarts comptent plus vite
  if (q < -.03 * k && drift > .04 * k && dev < .03 * k) return out('start', 'Rien à changer, sauf ton départ', pts + ` Tes premières étaient ${P(q)} trop rapides et tu l’as payé. L’allure est bonne : cale les 2 premières sur la cible.`, null);
  if (c < .7 && dev <= .035 * k) return out('mid', 'Bonne allure, trop de passes', pts + ' Tu tiens la vitesse mais pas le nombre. On repart de ce que tu as fait, avec plus de repos.', { ratio: clamp(c + .1, .5, .8), rest: 30 });
  if (dev > .07 * k || drift > .09 * k || c < .7) {
    if (tired && !again) return out('mid', 'Mauvais jour probable : allure conservée, volume réduit', pts + ' Gros écart, avec des signes de fatigue. On ne conclut rien sur une seule séance.', { ratio: .75, rest: 15 });
    return out('big', again ? 'Allure à revoir, et test conseillé' : 'Allure trop rapide pour toi en ce moment', pts + ' L’écart est trop grand pour venir d’un détail. Je ralentis la cible et je réduis un peu.' + (again ? ' Deuxième fois de suite : refais un test pour repartir juste.' : ''), { pace: clamp(Math.max(dev, drift * .5, .02) * .6, .015, .05), ratio: .8, rest: 15 });
  }
  if (dev > .035 * k || drift > .05 * k || c < .9) {
    if (again) return out('mid', 'Je ralentis légèrement la cible', pts + ' Deuxième séance de suite en dessous : c’est l’allure, pas le jour.', { pace: clamp(dev * .6, .01, .03) });
    return out('mid', 'Même allure, moins de passes, plus de repos', pts + ' Tu as l’allure dans les jambes, pas encore le volume. On garde la vitesse, qui est le but, et on remonte le nombre ensuite.', { ratio: .75, rest: 20 });
  }
  if (dev > .02 * k || drift > .03 * k) return out('keep', 'On ne change rien', pts + ' Écart normal d’un jour à l’autre. Vise la régularité.', fb.rpe >= 9.5 ? { rest: 15 } : null);
  if (fam === 'seuil' && useH && fm > .94 && dev < .03) return out('keep', 'Allure tenue, mais trop haut pour du seuil', pts + ` FC montée à ${pc(fm)}, alors que le seuil se situe vers 85 à 92 %. Je ralentis un peu pour travailler la bonne zone.`, { pace: .015 });
  if (dev < -.03 * k && drift < .03 && fb.rpe && fb.rpe <= 8 && !top) return out('fast', prev?.code === 'fast' ? 'Allure plus rapide, et test conseillé' : 'Tu peux viser un peu plus vite', pts + ' Et tu avais de la marge.' + (prev?.code === 'fast' ? ' Deuxième fois de suite : ton niveau a sans doute monté.' : ''), { pace: clamp(dev * .5, -.025, -.01) });
  if (fb.rpe && fb.rpe <= 7 && c === 1 && !tired && !top) return out('ok', mode === 'pace' ? 'Même allure, un peu moins de repos' : 'Même allure, une passe de plus', pts + ' Bien tenu avec de la marge. On ajoute du volume avant d’ajouter de la vitesse.', mode === 'pace' ? { rest: -15 } : { add: 1 });
  if (fb.rpe >= 9.5 || top && fam !== 'race') return out('keep', 'Séance réussie, on consolide', pts + ' Réussie mais au maximum : on refait ce niveau avant de monter.', { hold: 1 });
  return out('ok', 'Séance réussie, le programme continue', pts + ' La progression prévue est la bonne.', null);
}
const isMain = b => b.n > 1 && b.s.some(x => quick(x) && x.l !== 'Ligne droite');
// Applique une proposition aux prochaines séances de la même famille (next, triées par date)
function apply(ch, next, cur, pf, fam) {
  if (fam === 'long') fam = 'foot';
  if (ch.pace) pf[fam] = clamp((pf[fam] || 1) * (1 + ch.pace), .88, 1.15);
  const same = next.filter(s => famOf(s) === fam && s.kind === 'q');
  same.slice(0, 2).forEach((s, i) => s.bl.filter(isMain).forEach(b => {
    if (ch.ratio) b.n = Math.max(2, Math.round(b.n * (i ? (1 + ch.ratio) / 2 : ch.ratio)));
    if (ch.add && !i) b.n += ch.add;
    if (ch.rest && !i) b.s.forEach(x => { if ('JXW'.includes(x.z)) x.d = Math.max(30, x.d + ch.rest); });
    if (ch.hold && !i && s.type === cur.type) b.n = Math.min(b.n, cur.bl.find(isMain).n);
  }));
  if (ch.ease) next.slice(0, 3).forEach(s => soften(s, .8));
  if (ch.light) next.forEach(s => { if (['e', 'l'].includes(s.kind)) s.bl.forEach(b => b.s.forEach(x => { if (x.m >= 2000) x.m = Math.round(x.m * .8 / 500) * 500; })); else s.bl.filter(isMain).forEach(b => b.n = Math.max(2, Math.round(b.n * .75))); });
}
function soften(s, f) { // séance dure ou longue remplacée par un footing
  if (s.kind === 'c') return; const m = Math.max(2000, Math.round(Math.min(s.km * f, 8) * 2) * 500);
  Object.assign(s, { kind: 'e', type: 'foot', fam: 'foot', title: 'Footing de reprise', bl: [{ n: 1, s: [{ l: 'Footing', z: 'E', m }] }], km: m / 1000 }); delete s.test;
}
// ---------- Bilan de semaine ----------
function review(ss, done, kmPrev, plus = 0) { // plus : km courus hors programme
  const D = ss.filter(s => done[s.id]).map(s => done[s.id]), n = ss.length; if (!n) return null;
  const km = D.reduce((a, d) => a + (+d.km || 0), plus), r = D.filter(d => d.rpe).map(d => +d.rpe), rpe = r.length ? avg(r) : 0, codes = D.map(d => d.an?.code).filter(Boolean), heavy = D.filter(d => (d.feel || []).some(f => ['Jambes lourdes', 'Mal dormi'].includes(f))).length;
  let head, txt, ch = null;
  if (codes.includes('pain')) { head = 'Priorité : la douleur'; txt = 'On ne cherche pas à progresser cette semaine. Footing facile uniquement s’il est indolore.'; ch = { ease: 1 }; }
  else if (!D.length && plus) { head = 'Du hors programme cette semaine'; txt = `${Math.round(plus)} km courus en dehors du plan. Ils comptent, reprends la suite normalement.`; }
  else if (!D.length) { head = 'Semaine sans course'; txt = 'Ça arrive. Ne rattrape rien. Si l’arrêt se prolonge, utilise le mode pause : la reprise sera adaptée.'; }
  else if (D.length / n < .6) { head = 'Semaine incomplète'; txt = 'Si c’est le temps qui manque plusieurs semaines de suite, mieux vaut un programme avec une séance de moins, mais tenu.'; }
  else if (heavy >= 2 || rpe >= 8.5 || codes.filter(c => ['big', 'mid'].includes(c)).length >= 2) { head = 'Fatigue qui s’accumule'; txt = 'Trop de séances finies dans le rouge. Je propose une semaine allégée maintenant plutôt qu’un arrêt forcé plus tard.'; ch = { light: 1 }; }
  else if (kmPrev > 8 && km > kmPrev * 1.35) { head = 'Grosse hausse de volume'; txt = `${Math.round(km)} km contre ${Math.round(kmPrev)} la semaine d’avant. Reste au volume prévu la semaine prochaine, sans ajout.`; }
  else { head = codes.some(c => ['ok', 'fast'].includes(c)) ? 'Bonne semaine, tu progresses' : 'Semaine solide'; txt = 'Le programme continue comme prévu.'; }
  return { n, d: D.length, km, rpe, head, txt, ch };
}
// ---------- Reprise après pause ----------
function resume(weeks, done, from, to, why, race) {
  const off = Math.max(1, diffD(from, to)), wk = off <= 7 ? 0 : off <= 14 ? 1 : off <= 28 ? 2 : 3, slow = off <= 10 ? 0 : off <= 21 ? .03 : off <= 35 ? .06 : .1;
  const left = weeks.filter(w => w.ss.some(s => !done[s.id] && s.date >= from)), W0 = left.find(w => !w.ss.some(s => done[s.id])) || left[left.length - 1], drop = [];
  weeks.forEach(w => w.ss.forEach(s => { if (!done[s.id] && s.date >= from && (w.i < (W0?.i ?? 1e9) || race && s.date < to)) drop.push(s.id); }));
  let k = 0; if (W0 && !race) { const t = dow(to) <= 1 ? monday(to) : addD(monday(to), 7); k = Math.max(0, diffD(W0.start, t)); if (off > 3 && k) weeks.filter(w => w.i >= W0.i).forEach(w => { w.start = addD(w.start, k); w.ss.forEach(s => s.date = addD(s.date, k)); }); else k = 0; }
  const ahead = weeks.flatMap(w => w.ss).filter(s => !done[s.id] && !drop.includes(s.id) && s.date >= to).sort((a, b) => a.date < b.date ? -1 : 1);
  weeks.flatMap(w => w.ss).forEach(s => { if (!done[s.id] && s.date >= from && s.date < to && !drop.includes(s.id)) drop.push(s.id); });
  const lim = wk ? addD(ahead[0]?.date || to, wk * 7) : ''; ahead.forEach((s, i) => { if (wk ? s.date < lim : (why !== 'Vacances' && i === 0)) soften(s, wk > 1 && s.date < addD(lim, -7) ? .55 : .75); });
  const txt = off <= 3 ? 'Tu reprends où tu en étais.' : off <= 7 ? 'Forme quasi intacte. Première séance facile, puis suite normale.' : off <= 14 ? 'Une semaine de footings, puis la suite.' : off <= 28 ? 'Deux semaines progressives, puis allures ralenties. Refais un test à la fin de la reprise.' : 'Trois semaines de footings, puis allures ralenties. Refais un test à la fin de la reprise. Au-delà de 2 mois, recrée plutôt un programme.';
  const care = why === 'Maladie' ? ' Après de la fièvre, attends au moins 24 h sans fièvre, plutôt 48 à 72 h.' : why === 'Blessure' ? ' Condition pour courir : marcher 30 min sans aucune douleur. Sinon, avis médical d’abord.' : '';
  return { off, slow, drop, txt: txt + care, race: race && race >= to && off > 14 ? 'Ta course est maintenue, mais ton temps visé est à revoir à la baisse.' : '' };
}
const NUT = s => { const f = famOf(s), long = s.min >= 75;
  return { av: f === 'sprint' || f === 'cote' ? 'Dernier repas 3 h avant, léger en graisses et fibres. Une banane 45 min avant si tu as faim.' : ['vmac', 'vmal', 'seuil', 'race', 'test'].includes(f) ? 'Repas riche en glucides (riz, pâtes, pain) 3 h avant. Collation sucrée 45 à 60 min avant si le repas est loin. Café possible si tu le tolères.' : long ? 'Repas glucidique 2 à 3 h avant. Ne pars pas à jeun.' : 'Rien de spécial. À jeun possible si c’est court et facile.',
    pe: long ? 'De l’eau par petites gorgées et 30 à 60 g de glucides par heure (gel, compote, boisson).' : 'De l’eau suffit, à ta soif.',
    ap: f === 'foot' && !long ? 'Ton repas normal, avec une source de protéines.' : '25 à 35 g de protéines et des glucides au repas suivant. Exemple : skyr, flocons d’avoine et fruit, ou œufs, riz et légumes.' }; };
if (typeof module !== 'undefined') module.exports = { TST, CATS, TN, COACH, make, buildLibre, guardsLibre, analyse, apply, review, resume, repsOf, target, soften, famOf, keyOf, layLibre };
