/* ---------- MODEL (pure functions, no DOM) ---------- */
// Rank rows: [rank, levelLearned, manaCost, avgBaseHealAtLevel60, source, castTime?]
// All values are client data as shipped in the open-source wowsims/forever repository (base points + per-level scaling to 60).
// mx: a rank's max level = learned + mx (or a list per rank; null = no cap, so no downrank penalty)
const SPELLS = [
  { k:'pom', n:'Prayer of Mending', coef:0.429, cast:0, cd:true, hits:4, crit:'direct', twin:true, impHeal:true, mAgi:true, litany:true, mx:null,
    ranks:[[1,40,210,172,'m'],[2,50,305,298,'m'],[3,60,390,413,'m']] },
  { k:'renew', n:'Renew', coef:1, cast:0, hits:1, crit:'periodic', twin:true, renew:true, mAgi:true, litany:true, mx:5,
    ranks:[[1,8,30,45,'m'],[2,14,65,75,'m'],[3,20,105,125,'m'],[4,26,140,160,'m'],[5,32,170,205,'m'],[6,38,205,270,'m'],[7,44,250,370,'m'],[8,50,305,510,'m'],[9,56,365,670,'m'],[10,60,410,830,'m']] },
  { k:'gh', n:'Greater Heal', coef:0.857, cast:3, hits:1, crit:'direct', dFury:true, impHeal:true, litany:true, rHope:true, mx:5,
    ranks:[[1,40,370,869.5,'m'],[2,46,455,1128,'m'],[3,52,545,1436,'m'],[4,58,655,1797,'m'],[5,60,710,1960,'m']] },
  { k:'heal', n:'Heal', coef:0.857, cast:3, hits:1, crit:'direct', dFury:true, impHeal:true, litany:true, rHope:true, mx:5,
    ranks:[[1,16,155,280,'m'],[2,22,205,389.5,'m'],[3,28,255,543,'m'],[4,34,305,673.5,'m']] },
  { k:'fh', n:'Flash Heal', coef:0.429, cast:1.5, hits:1, crit:'direct', litany:true, rHope:true, mx:5,
    ranks:[[1,20,125,203.5,'m'],[2,26,155,260,'m'],[3,32,185,324.5,'m'],[4,38,215,397,'m'],[5,44,265,523.5,'m'],[6,50,315,662.5,'m'],[7,56,380,841.8,'m']] },
  { k:'lh', n:'Lesser Heal', coef:null, cast:null, hits:1, crit:'direct', impHeal:true, litany:true, rHope:true, mx:[3,9,15],
    ranks:[[1,1,30,51.6,'m',1.5,0.429],[2,4,45,97.5,'m',2,0.571],[3,10,75,169,'m',2.5,0.714]] },
  { k:'poh', n:'Prayer of Healing', coef:0.286, cast:3, hits:5, crit:'direct', litany:true, mx:9,
    ranks:[[1,30,410,185.2,'m'],[2,40,560,274,'m'],[3,50,770,412.7,'m'],[4,60,1030,583,'m'],[5,60,1070,649,'m']] },
  { k:'pen', n:'Penance', coef:0.57, cast:2, cd:true, hits:1, crit:'direct', twin:true, twinAdd:true, impHeal:true, litany:true, rHope:true, mx:[39,49,59,60],
    ranks:[[1,30,150,401.5,'m'],[2,40,220,626.5,'m'],[3,50,270,838.3,'m'],[4,60,385,1275,'m']] },
  { k:'pws', n:'Power Word: Shield', coef:0.1, cast:0, hits:1, crit:'none', shield:true, mAgi:true, mx:5,
    ranks:[[1,6,45,48,'m'],[2,12,80,92,'m'],[3,18,130,162,'m'],[4,24,175,236,'m'],[5,30,210,302.5,'m'],[6,36,250,381,'m'],[7,42,300,485,'m'],[8,48,355,608,'m'],[9,54,425,768.5,'m'],[10,60,500,928,'m']] },
  { k:'nova', n:'Holy Nova (heal)', coef:0.107, cast:0, hits:5, crit:'direct', twin:true, mAgi:true, litany:true, mx:6,
    ranks:[[1,20,185,53.4,'m'],[2,28,290,85,'m'],[3,36,400,119.6,'m'],[4,44,520,163.2,'m'],[5,52,635,242.8,'m'],[6,60,750,311,'m']] },
];
const SPELL_BY_KEY = Object.fromEntries(SPELLS.map(s => [s.k, s]));
const T3 = [0, .03, .07, .10], TPWS = [0, .07, .14, .20], TMED = [0, .17, .33, .50];

const DEFAULTS = {
  hp: 547, int: 281, spirit: 242, crit: 5.5, mp5: 12, haste: 0, mana: 5577, race: 'gnome', readSg: 5, readMs: 5,
  buffs: { ai:true, motw:true, ds:true, kings:true, wis:true, spring:true, moonkin:false, di:false },
  extra: { hp:0, int:0, spirit:0, mp5:0, crit:0, mana:0 },
  cons: { flask:'none', elixH:'none', elixM:'none', elixC:'none', food:'none', oil:'none', drink:'none', pot:'mana', rune:'none' },
  fight: 255, innervates: 1, manaTides: 0, outFsrSec: 0, setMana: 0, enchant: 'insight', flatMana: 0, blend: 50,
  t: { twin:5, impPws:0, mAgi:3, med:3, soulWard:0, rHope:0, da:0, impRenew:3, dFury:5, impHeal:3, litany:2, sGuid:5, sHeal:3, mStr:5, hSpec:5 },
  litanyUp: 60, wsUp: 0,
  adv: { level:60, grace:12, perLevel:5, floor:10, regenA:31.25, regenB:0.625, intPerCrit:59.5, manaPerInt:15, critBonus:50, gcd:1.5, hasteGcd:1 },
  // Default cast list: the average of all 65 kills above, at their average length. Overheal and hits per cast are
  // from the same logs. See CLAUDE.md.
  rows: [
    { s:'pom', r:3, n:19, hits:4.3, oh:14, fixed:true },
    { s:'renew', r:9, n:60, hits:1, oh:28, fixed:false },
    { s:'renew', r:7, n:2.7, hits:1, oh:32, fixed:false },
    { s:'fh', r:7, n:13, hits:1, oh:9, fixed:false },
    { s:'poh', r:4, n:4, hits:5.3, oh:18, fixed:false },
    { s:'gh', r:4, n:5, hits:1, oh:9, fixed:false },
    { s:'pws', r:10, n:4, hits:1, oh:7, fixed:false },
  ],
};

// Peter's own average over his 5 boss kills of 13 Dec 2026 (report MPr67zbFYNjWd3Ha: Gharalis, Kathris, Time-Lost
// Battalion, Sylvestris, Priestess of the Eclipse; average 250 s), to compare with the default list. The rank 1
// Flash Heal and Lesser Heal rows are the casts he uses to make Prayer of Mending bounce. His first 3 kills
// (9 to 11 Dec) are described in CLAUDE.md.
const MY_ROWS = { fight: 250, litanyUp: 50, rows: [
  { s:'pom', r:3, n:14, hits:4.5, oh:19, fixed:true },
  { s:'renew', r:9, n:60, hits:1, oh:52, fixed:false },
  { s:'fh', r:7, n:8, hits:1, oh:11, fixed:false },
  { s:'fh', r:1, n:2.2, hits:1, oh:40, fixed:false },
  { s:'lh', r:1, n:3.4, hits:1, oh:55, fixed:false },
  { s:'poh', r:4, n:2.8, hits:5.1, oh:49, fixed:false },
  { s:'gh', r:2, n:4, hits:1, oh:54, fixed:false },
  { s:'pws', r:10, n:2.2, hits:1, oh:5, fixed:false },
] };

// Fight types, from the top 5 ranked Holy priest kills on each of the 13 Hyjal Summit bosses (65 kills, 41 priests,
// Warcraft Logs rankings read 11 Dec 2026; raw per-boss numbers in data/top_priest_kills.json). Bosses whose cast mix
// and length give similar stat weights share a type. Litany share = mana refunded / the most it could refund.
const FIGHTS = [
  { name:"Short Renew blanket", bosses:["Bandalar, Summit Guardian", "Gharalis the Abyssal"], logs:10, fight:184, litanyUp:50, rows:[
    { s:'pom', r:3, n:15, hits:4.9, oh:6, fixed:true },
    { s:'renew', r:9, n:63, hits:1, oh:12, fixed:false },
    { s:'fh', r:7, n:5, hits:1, oh:6, fixed:false },
    { s:'fh', r:1, n:0.8, hits:1, oh:25, fixed:false },
    { s:'poh', r:4, n:3, hits:5.3, oh:15, fixed:false },
    { s:'pws', r:10, n:4, hits:1, oh:8, fixed:false } ] },
  { name:"Long Renew blanket", bosses:["Tracker Stillwind", "Nythus the Dreambound", "Time-Lost Battalion", "The Wild King"], logs:20, fight:327, litanyUp:50, rows:[
    { s:'pom', r:3, n:26, hits:4.5, oh:14, fixed:true },
    { s:'renew', r:9, n:86, hits:1, oh:30, fixed:false },
    { s:'renew', r:7, n:7, hits:1, oh:30, fixed:false },
    { s:'fh', r:7, n:17, hits:1, oh:13, fixed:false },
    { s:'poh', r:4, n:4, hits:5.2, oh:20, fixed:false },
    { s:'gh', r:4, n:2.5, hits:1, oh:4, fixed:false },
    { s:'pws', r:10, n:4, hits:1, oh:2, fixed:false } ] },
  { name:"Group bursts (Prayer of Healing)", bosses:["Old Gloomlurker", "Kathris the Haunted", "Anara Chillwind", "Sylvestris Dusksong"], logs:20, fight:194, litanyUp:60, rows:[
    { s:'pom', r:3, n:12, hits:4.5, oh:14, fixed:true },
    { s:'pom', r:2, n:1.0, hits:4.7, oh:9, fixed:true },
    { s:'renew', r:9, n:37, hits:1, oh:29, fixed:false },
    { s:'renew', r:7, n:1.4, hits:1, oh:37, fixed:false },
    { s:'fh', r:7, n:10, hits:1, oh:6, fixed:false },
    { s:'fh', r:6, n:2.1, hits:1, oh:19, fixed:false },
    { s:'fh', r:1, n:1.7, hits:1, oh:28, fixed:false },
    { s:'poh', r:4, n:9, hits:5.3, oh:17, fixed:false },
    { s:'poh', r:3, n:0.9, hits:5.9, oh:22, fixed:false },
    { s:'pws', r:10, n:5, hits:1, oh:10, fixed:false } ] },
  { name:"Spot healing (Flash and Greater Heal)", bosses:["Ancient of Decay", "Council of Thorns", "Elder Minderel"], logs:15, fight:289, litanyUp:65, rows:[
    { s:'pom', r:3, n:21, hits:3.7, oh:19, fixed:true },
    { s:'renew', r:9, n:53, hits:1, oh:34, fixed:false },
    { s:'fh', r:7, n:18, hits:1, oh:8, fixed:false },
    { s:'gh', r:4, n:17, hits:1, oh:10, fixed:false },
    { s:'gh', r:2, n:3, hits:1, oh:24, fixed:false },
    { s:'gh', r:1, n:1.9, hits:1, oh:19, fixed:false },
    { s:'heal', r:4, n:1.8, hits:1, oh:0, fixed:false },
    { s:'pws', r:10, n:5, hits:1, oh:8, fixed:false } ] },
];

function maxLevel(sp, row) {
  if (sp.mx === null) return null;
  return Array.isArray(sp.mx) ? (sp.mx[row[0] - 1] > 20 || sp.k === 'lh' ? sp.mx[row[0] - 1] : row[1] + sp.mx[row[0] - 1]) : row[1] + sp.mx;
}
// Share of the +healing coefficient a rank keeps: 5% less per level the caster is past the rank's max level + 12, floor 10%
function kept(maxLvl, adv) {
  if (maxLvl === null) return 1;
  const v = 1 - (adv.perLevel / 100) * (adv.level - maxLvl - adv.grace);
  return Math.max(adv.floor / 100, Math.min(1, v));
}
function rankRow(sp, r) { return sp.ranks.find(x => x[0] === r) || sp.ranks[sp.ranks.length - 1]; }

// One cast of spell sp at rank r for the given state. Returns per-cast figures.
function spellCalc(st, sp, r, hits, ohPct) {
  const t = st.t, adv = st.adv, row = rankRow(sp, r);
  const baseCast = sp.cast === null ? row[5] : sp.cast;
  const coefBase = sp.coef === null ? row[6] : sp.coef;
  const keep = kept(maxLevel(sp, row), adv), coef = coefBase * keep;
  let mult = 1;
  if (sp.shield) mult *= 1 + TPWS[t.impPws];
  else {
    if (sp.twinAdd) mult *= 1 + T3[t.sHeal] + 0.01 * t.twin;
    else { mult *= 1 + T3[t.sHeal]; if (sp.twin) mult *= 1 + 0.01 * t.twin; }
    if (sp.renew) mult *= 1 + 0.05 * t.impRenew;
  }
  const hit = (row[3] + coef * st.hp) * mult;                 // non-crit heal per target: compare with tooltip
  let c = 0, critFactor = 1;
  if (sp.crit !== 'none') {
    c = st.crit / 100 + (sp.rHope ? 0.02 * t.rHope * st.wsUp / 100 : 0);
    c = Math.max(0, Math.min(1, c));
    const bonus = adv.critBonus / 100;
    const aegis = sp.crit === 'direct' ? (1 + bonus) * 0.05 * t.da : 0;
    critFactor = 1 + c * (bonus + aegis);
  }
  let cost = row[2];                                          // cost talents multiply (checked: Prayer of Mending 3 reads 298)
  if (sp.impHeal) cost *= 1 - 0.05 * t.impHeal;
  if (sp.mAgi) cost *= 1 - T3[t.mAgi];
  if (sp.shield && t.soulWard) cost *= 0.85;
  if (sp.litany) cost -= row[2] * 0.05 * t.litany * st.litanyUp / 100;
  cost = Math.max(0, cost - (st.setMana || 0));
  const h = 1 + st.haste / 100;
  const gcd = Math.max(1, adv.gcd / (adv.hasteGcd ? h : 1));
  let time = gcd;
  if (baseCast > 0) time = Math.max(gcd, (baseCast - (sp.dFury ? 0.1 * t.dFury : 0)) / h);
  const heal = hit * critFactor * hits * (1 - ohPct / 100);
  return { keep, coef, mult, hit, critChance: c, critFactor, cost, time, heal, raw: hit * critFactor * hits };
}

// Innervate (wowsims EV-0114): for 20 s, regen is 5 x (Spirit regen + MP5 from gear and consumables), all of it while
// casting. Blessing of Wisdom and Mana Spring tick as usual under it, so they are left out of the 5 x.
// Mana Tide Totem: 290 mana every 3 s for 12 s, 1,160 a totem (seen as 1,160 in raid logs).
const INNERVATE_SEC = 20, MANA_TIDE = 1160;
function manaSupply(st) {
  const adv = st.adv, f = Math.min(1, Math.max(0, (st.outFsrSec || 0) / st.fight));
  const spiritRegen = adv.regenA + adv.regenB * st.spirit;                      // per 5 s, not casting
  const inFight = spiritRegen * (f + TMED[st.t.med] * (1 - f));
  const fromSpirit = inFight * st.fight / 5, fromMp5 = st.mp5 * st.fight / 5;
  const gearMp5 = st.mp5 - (st.mp5Tick || 0);                                   // MP5 that Innervate multiplies
  const innSec = Math.min(st.fight, INNERVATE_SEC * Math.max(0, st.innervates || 0));
  const fromInnervate = innSec / 5 * (5 * (spiritRegen + gearMp5) - (inFight + gearMp5));   // on top of normal regen
  const fromTide = MANA_TIDE * Math.max(0, st.manaTides || 0);
  return { pool: st.mana, fromSpirit, fromMp5, fromInnervate, fromTide, flat: st.flatMana, spiritRegen, inFight,
           total: st.mana + fromSpirit + fromMp5 + fromInnervate + fromTide + st.flatMana };
}

// Evaluate the cast profile. timeBudget (seconds of casting) is held fixed when stats are perturbed.
function evaluate(st, timeBudget) {
  const per = st.rows.map(rw => {
    const sp = SPELL_BY_KEY[rw.s];
    return Object.assign({ row: rw, sp }, spellCalc(st, sp, rw.r, rw.hits, rw.oh));
  });
  const sum = (f, pred) => per.reduce((a, p) => a + (pred(p) ? p.row.n * f(p) : 0), 0);
  const fx = p => p.row.fixed, fl = p => !p.row.fixed, all = () => true;
  const supply = manaSupply(st);
  const heal = sum(p => p.heal, all), mana = sum(p => p.cost, all), time = sum(p => p.time, all);
  const scale = (budget, f) => {                                              // scale filler casts to use the whole budget
    const fixedUse = sum(f, fx), fillUse = sum(f, fl);
    if (fillUse <= 0 || fixedUse >= budget) return { sFix: budget / (fixedUse + fillUse || 1), sFill: budget / (fixedUse + fillUse || 1) };
    return { sFix: 1, sFill: (budget - fixedUse) / fillUse };
  };
  const total = s => s.sFix * sum(p => p.heal, fx) + s.sFill * sum(p => p.heal, fl);
  const E = total(scale(supply.total, p => p.cost));                          // healing if you spend all your mana
  const tb = timeBudget === undefined ? time : timeBudget;
  const R = total(scale(tb, p => p.time));                                    // healing if you fill the same casting time
  return { per, heal, mana, time, supply, E, R };
}

// One point of gear stat -> change in state
function bump(st, stat, d) {
  const s = JSON.parse(JSON.stringify(st)), adv = st.adv;
  if (stat === 'hp') s.hp += d;
  if (stat === 'int') { s.mana += d * adv.manaPerInt * st.intMult * (st.manaMult || 1); s.crit += d * st.intMult / adv.intPerCrit; }
  if (stat === 'spirit') { s.spirit += d * st.spiMult; s.hp += d * st.spiMult * 0.05 * st.t.sGuid; }
  if (stat === 'mp5') s.mp5 += d;
  if (stat === 'crit') s.crit += d;
  if (stat === 'haste') s.haste += d;
  return s;
}
const BUFFS = [
  ['ai', 'Arcane Intellect', '+31 Intellect', { int:31 }], ['motw', 'Mark of the Wild', '+16 Intellect and Spirit', { int:16, spirit:16 }],
  ['ds', 'Divine Spirit', '+40 Spirit', { spirit:40 }], ['kings', 'Blessing of Kings', '+10% Intellect and Spirit', {}],
  ['wis', 'Blessing of Wisdom', '+40 MP5', { mp5:40 }], ['spring', 'Mana Spring Totem', '+25 MP5', { mp5:25 }],
  ['moonkin', 'Moonkin Aura', '+3% crit', { crit:3 }], ['di', 'Dark Inspiration', '+15% Spirit', {}]];
// Unbuffed character panel numbers + race + buffs -> the state the fight is actually played in
function applyBuffs(st) {
  const adv = st.adv, ms = 1 + 0.02 * st.t.mStr, k = st.buffs.kings ? 1.1 : 1, di = st.buffs.di ? 1.15 : 1;
  const human = st.race === 'human' ? 1.1 : 1, gnome = st.race === 'gnome' ? 1.05 : 1;
  const add = Object.assign({}, st.extra);
  for (const b of BUFFS) if (st.buffs[b[0]]) for (const s in b[3]) add[s] += b[3][s];
  let potMana = 0; const potUses = Math.ceil(st.fight / 120);          // potions and runes: 2 minute cooldown, used from the start
  for (const slot in CONS) { const o = CONS[slot][1][(st.cons || {})[slot] || 'none'] || CONS[slot][1].none;
    for (const s in o[1]) { if (s === 'pot') potMana += o[1][s] * potUses; else add[s] += o[1][s]; } }
  // the panel was read with readSg / readMs talent points; rebase to the talents chosen now
  const int0 = st.int / (1 + 0.02 * st.readMs) * ms, hp0 = st.hp - st.spirit * 0.05 * st.readSg;
  // Insight: 35% chance per cast, 45 s internal cooldown, +100% Spirit for 10 s (client data). Average it over the fight.
  let ins = 1, insightUp = 0;
  if (st.enchant === 'insight') {
    const casts = st.rows.reduce((a, r) => a + r.n, 0), gap = casts > 0 ? st.fight / casts : 1e9;
    insightUp = 10 / (45 + gap / 0.35); ins = 1 + insightUp;
  }
  if (st.enchant === 'mighty') add.hp += 100;
  const intB = (int0 + add.int * ms) * k, spiB = (st.spirit + add.spirit * human) * k * di * ins;
  const e = JSON.parse(JSON.stringify(st));
  e.int = intB; e.spirit = spiB;
  e.hp = hp0 + add.hp + spiB * 0.05 * st.t.sGuid;
  e.crit = st.crit + (st.t.hSpec || 0) + add.crit + (intB - st.int) / adv.intPerCrit;
  e.mp5 = st.mp5 + add.mp5;
  e.mp5Tick = (st.buffs.wis ? 40 : 0) + (st.buffs.spring ? 25 : 0);   // periodic mana ticks, not multiplied by Innervate
  e.mana = st.mana + (intB - st.int) * adv.manaPerInt * gnome + add.mana;
  e.flatMana = st.flatMana + potMana; e.potUses = potUses; e.potMana = potMana;
  e.intMult = ms * k; e.spiMult = human * k * di * ins; e.insightUp = insightUp; e.manaMult = gnome;
  return e;
}
// Consumables, values from the wowsims Forever item database. One choice per slot that cannot overlap.
const CONS = {
  flask: ['Flask', { none:['None', {}], wisdom:['Distilled Wisdom: +2,000 mana', { mana:2000 }] }],
  elixH: ['Healing Elixir', { none:['None', {}], cleric:["Greater Cleric's: +40 healing", { hp:40 }] }],
  elixM: ['MP5 Elixir', { none:['None', {}], mageblood:['Greater Mageblood: +20 MP5', { mp5:20 }] }],
  elixC: ['Crit Elixir', { none:['None', {}], crit:['Any: +2% crit, stat overridden by class buff', { crit:2 }], owl:['Owl, no Arcane Intellect: +2% crit, +25 Intellect', { crit:2, int:25 }], sages:['Sages, no Divine Spirit: +2% crit, +25 Spirit', { crit:2, spirit:25 }] }],
  food: ['Food', { none:['None', {}], tea:["Sage's Tea: +44 healing", { hp:44 }], int:['Intellect food: +20 Intellect', { int:20 }], smoothie:['Wicked Smoothie: +20 Spirit', { spirit:20 }], crit:['Grilled Squid or Hot Smoked Bass: +1% crit', { crit:1 }] }],
  oil: ['Weapon Oil', { none:['None', {}], bmana:['Brilliant Mana Oil: +30 healing, +15 MP5', { hp:30, mp5:15 }], lmana:['Lesser Mana Oil: +20 healing, +10 MP5', { hp:20, mp5:10 }], bwiz:['Brilliant Wizard Oil: +36 healing', { hp:36 }], wiz:['Wizard Oil: +24 healing', { hp:24 }] }],
  drink: ['Beverage', { none:['None', {}], kreeg:["Kreeg's Stout Beatdown: +25 Spirit, -5 Intellect", { spirit:25, int:-5 }] }],
  pot: ['Potion, on Cooldown', { none:['None', {}], mana:['Major Mana Potion: 1,800 mana each', { pot:1800 }] }],
  rune: ['Rune, on Cooldown', { none:['None', {}], rune:['Demonic or Dark Rune: 1,200 mana each', { pot:1200 }] }],
};
const STATS = ['hp', 'int', 'spirit', 'mp5', 'crit', 'haste'];
function weights(raw) {
  const st = applyBuffs(raw);
  const base = evaluate(st), d = 0.01, w = st.blend / 100, g = {};
  for (const k of STATS) {
    const e = evaluate(bump(st, k, d), base.time);
    g[k] = { e: (e.E - base.E) / base.E / d, r: (e.R - base.R) / base.R / d };
    g[k].b = w * g[k].e + (1 - w) * g[k].r;
  }
  const out = {};
  for (const k of STATS) out[k] = { mana: g[k].e / g.hp.e, time: g[k].r / g.hp.r, blend: g[k].b / g.hp.b };
  return { eff: st, base, out, pctPerHp: g.hp.b * 100 };
}
// Healing change (blended, %) from dropping a taken talent to 0, or maxing an untaken one
function talentValues(raw, maxes) {
  const w = raw.blend / 100, b0 = evaluate(applyBuffs(raw)), out = {};
  for (const k in maxes) {
    const alt = JSON.parse(JSON.stringify(raw)), taken = raw.t[k] > 0;
    alt.t[k] = taken ? 0 : maxes[k];
    const b = evaluate(applyBuffs(alt), b0.time);
    const ch = Math.exp(w * Math.log(b.E / b0.E) + (1 - w) * Math.log(b.R / b0.R)) - 1;
    out[k] = { taken, pct: ch * 100 };
  }
  return out;
}
// Healing change (blended, %) of each weapon enchant against no enchant, plus its worth in healing power
function enchantValues(raw) {
  const w = raw.blend / 100, none = JSON.parse(JSON.stringify(raw)); none.enchant = 'none';
  const b0 = evaluate(applyBuffs(none)), out = {};
  const val = b => w * Math.log(b.E / b0.E) + (1 - w) * Math.log(b.R / b0.R);
  const hp1 = JSON.parse(JSON.stringify(none)); hp1.extra.hp += 1; const perHp = val(evaluate(applyBuffs(hp1), b0.time));
  for (const k of ['insight', 'mighty']) { const a = JSON.parse(JSON.stringify(none)); a.enchant = k; const v = val(evaluate(applyBuffs(a), b0.time)); out[k] = { pct: (Math.exp(v) - 1) * 100, hp: v / perHp }; }
  return out;
}
// Worth of every consumable choice in healing power, against the choice currently picked in its slot
function consValues(raw) {
  const w = raw.blend / 100, b0 = evaluate(applyBuffs(raw)), out = {};
  const val = b => w * Math.log(b.E / b0.E) + (1 - w) * Math.log(b.R / b0.R);
  const hp1 = JSON.parse(JSON.stringify(raw)); hp1.extra.hp += 1; const perHp = val(evaluate(applyBuffs(hp1), b0.time));
  for (const slot in CONS) { out[slot] = {}; for (const k in CONS[slot][1]) {
    if (k === (raw.cons[slot] || 'none')) { out[slot][k] = 0; continue; }
    const a = JSON.parse(JSON.stringify(raw)); a.cons[slot] = k; out[slot][k] = val(evaluate(applyBuffs(a), b0.time)) / perHp;
  } }
  return out;
}
// Trinkets: each is turned into average stats and mana over the fight, then valued like any other gear.
// Effects as listed on the BIS sheet the user supplied. z = zone bonus active, ready = on-use effects off cooldown at the pull.
const TRINKETS = [
  { n:'Mindtap Talisman', d:'6 MP5. Use: 1,250 mana, then 60 less Intellect for 2 min (7 min cooldown)',
    f:(c) => ({ mp5:6, mana:1250 * c.uses(420), crit:-(60 * c.intMult / c.intPerCrit) * c.up(120, 420) }) },
  { n:'Second Wind', d:'15 healing power. Use: 630 mana over 10 s, doubled in mountains (15 min cooldown)',
    f:(c) => ({ hp:15, mana:630 * (c.z ? 2 : 1) * c.uses(900) }) },
  { n:'Darkmoon Card: Blue Dragon', d:'3% chance per cast: 150 Spirit for 15 s',
    f:(c) => ({ spirit:150 * (1 - Math.exp(-c.casts * 0.03 * 15 / c.fight)) }) },
  { n:'Serenity Field', d:'21 healing power. Use: 72 Spirit for 15 s (6 min cooldown)',
    f:(c) => ({ hp:21, spirit:72 * c.up(15, 360) }) },
  { n:"Royal Seal of Eldre'Thalas", d:'22 healing power, plus 16 Spirit in caverns and underground',
    f:(c) => ({ hp:22, spirit:c.z ? 16 : 0 }) },
  { n:'Dormant Heart of the Mountain', d:'Greater Heal casts give 40 healing power for 15 s',
    f:(c) => ({ hp:40 * Math.min(1, 15 * c.gh / c.fight) }) },
  { n:'Briarwood Reed', d:'15 spell power, doubled in marshes (counted as healing power)',
    f:(c) => ({ hp:15 * (c.z ? 2 : 1) }) },
];
function trinketValues(raw, z, ready) {
  const base = applyBuffs(raw), b0 = evaluate(base);
  const val = (b, w) => w * Math.log(b.E / b0.E) + (1 - w) * Math.log(b.R / b0.R);
  const hp1 = JSON.parse(JSON.stringify(raw)); hp1.extra.hp += 1; const bh = evaluate(applyBuffs(hp1), b0.time);
  const uses = cd => Math.max(0, (ready ? 1 : 0) + Math.floor(raw.fight / cd));
  const c = { z, fight: raw.fight, casts: raw.rows.reduce((a, r) => a + r.n, 0), gh: raw.rows.reduce((a, r) => a + (r.s === 'gh' ? r.n : 0), 0),
    intMult: base.intMult, intPerCrit: raw.adv.intPerCrit, uses, up: (dur, cd) => Math.min(1, dur * uses(cd) / raw.fight) };
  return TRINKETS.map(t => {
    const add = t.f(c), s = JSON.parse(JSON.stringify(raw));
    for (const k in add) s.extra[k] += add[k];
    const b = evaluate(applyBuffs(s), b0.time), o = { n: t.n, d: t.d, add };
    for (const [key, w] of [['mana', 1], ['time', 0], ['blend', raw.blend / 100]]) { const v = val(b, w); o[key] = { hp: v / val(bh, w), hps: (Math.exp(v) - 1) * (w * b0.E + (1 - w) * b0.R) / raw.fight }; }
    return o;
  });
}
if (typeof module !== 'undefined') module.exports = { MY_ROWS, FIGHTS, SPELLS, SPELL_BY_KEY, DEFAULTS, kept, spellCalc, manaSupply, evaluate, weights, bump, applyBuffs, BUFFS, talentValues, enchantValues, trinketValues, consValues, TRINKETS, CONS };
