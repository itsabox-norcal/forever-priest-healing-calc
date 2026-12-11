// Regression test: the model must reproduce tooltips read in game on 4 Dec 2026
// (gnome priest, unbuffed, 547 healing power, spec 17/33 in CLAUDE.md).
const M = require('../src/model.js');
const st = JSON.parse(JSON.stringify(M.DEFAULTS));
Object.assign(st, { hp: 547, int: 281, spirit: 242, crit: 5.5, mp5: 12, mana: 5577, litanyUp: 0, setMana: 0, enchant: 'none' });
for (const k in st.buffs) st.buffs[k] = false;
for (const k in st.cons) st.cons[k] = 'none';
const e = M.applyBuffs(st);
const cases = [ // spell, rank, tooltip heal, tooltip mana
  ['pws', 10, 982, 450], ['pws', 9, 823, 382], ['renew', 9, 1616, 328], ['renew', 1, 132, 27], ['pom', 3, 748, 298],
];
let fail = 0;
for (const [k, r, heal, mana] of cases) {
  const c = M.spellCalc(e, M.SPELL_BY_KEY[k], r, 1, 0);
  const ok = Math.abs(c.hit - heal) < 1 && Math.abs(c.cost - mana) < 1;
  if (!ok) fail++;
  console.log(ok ? 'ok  ' : 'FAIL', k, r, 'heal', c.hit.toFixed(1), 'vs', heal, '| mana', c.cost.toFixed(1), 'vs', mana);
}
// Tooltips and combat log read in game on 8 Dec 2026 (Divine Fury 4/5 at the time).
// Tooltip heal is the middle of the range shown. Geared: 551 healing power. Naked: 31 healing power.
function panel(hp, int, spirit, crit) {
  const s = JSON.parse(JSON.stringify(st));
  Object.assign(s, { hp, int, spirit, crit }); s.t.dFury = 4;
  return M.applyBuffs(s);
}
const dec8 = [ // label, state, spell, rank, tooltip heal, tooltip mana, tooltip cast time
  ['geared', panel(551, 286, 242, 5.6), 'gh', 4, 2496, 557, 2.6], ['geared', panel(551, 286, 242, 5.6), 'fh', 7, 1186, 380, 1.5],
  ['geared', panel(551, 286, 242, 5.6), 'poh', 4, 815, 1030, 3],
  ['geared', panel(555, 286, 258, 5.6), 'fh', 7, 1188, 380, 1.5],
  ['geared', panel(555, 286, 258, 5.6), 'pom', 3, 752, 298, 1.5], ['geared', panel(555, 286, 258, 5.6), 'renew', 9, 1627, 328, 1.5],
  ['geared', panel(555, 286, 258, 5.6), 'renew', 8, 1414, 274, 1.5], ['geared', panel(555, 286, 258, 5.6), 'renew', 7, 1228, 225, 1.5], // instants: 1.5 is the global cooldown
  ['naked', panel(31, 135, 125, 3.1), 'gh', 4, 2006, 557, 2.6], ['naked', panel(31, 135, 125, 3.1), 'fh', 7, 940.5, 380, 1.5],
  ['naked', panel(31, 135, 125, 3.1), 'poh', 4, 651, 1030, 3],
  ['naked', panel(31, 135, 125, 3.1), 'fh', 1, 225.5, 125, 1.5], // old rank at the 10% floor
];
for (const [label, s, k, r, heal, mana, cast] of dec8) {
  const c = M.spellCalc(s, M.SPELL_BY_KEY[k], r, 1, 0);
  const ok = Math.abs(c.hit - heal) < 1 && Math.abs(c.cost - mana) < 1 && Math.abs(c.time - cast) < 0.01;
  if (!ok) fail++;
  console.log(ok ? 'ok  ' : 'FAIL', label, k, r, 'heal', c.hit.toFixed(1), 'vs', heal, '| mana', c.cost.toFixed(1), 'vs', mana, '| cast', c.time.toFixed(2), 'vs', cast);
}
// Downranking, from real casts (8 Dec 2026). The tooltip ignores the downrank penalty, so it is not used here.
// Greater Heal rank 1 at 555 healing power: 10 casts averaged 1,409.6 (crit divided by 1.5). Tooltip claimed 1,424 to 1,535.
{
  const c = M.spellCalc(panel(555, 286, 258, 5.6), M.SPELL_BY_KEY.gh, 1, 1, 0), seen = 1409.6;
  const ok = Math.abs(c.hit - seen) < 21 && Math.abs(c.cost - 314) < 1;   // 21 = two standard errors of a 10 cast average
  if (!ok) fail++;
  console.log(ok ? 'ok  ' : 'FAIL', 'combat log gh 1 heal', c.hit.toFixed(1), 'vs average seen', seen, '| mana', c.cost.toFixed(1), 'vs 314');
}
// Greater Heal rank 2 at 551 healing power: 10 casts averaged 1,756.5. No penalty at this rank.
{
  const c = M.spellCalc(panel(551, 286, 242, 5.6), M.SPELL_BY_KEY.gh, 2, 1, 0), seen = 1756.5;
  const ok = Math.abs(c.hit - seen) < 25;
  if (!ok) fail++;
  console.log(ok ? 'ok  ' : 'FAIL', 'combat log gh 2 heal', c.hit.toFixed(1), 'vs average seen', seen);
}
// Flash Heal rank 1 at 555 healing power: 7 casts averaged 250.9. This is the 10% floor (a 0% floor would give 224).
{
  const c = M.spellCalc(panel(555, 286, 258, 5.6), M.SPELL_BY_KEY.fh, 1, 1, 0), seen = 250.9;
  const ok = Math.abs(c.hit - seen) < 10;                                  // 10 = two standard errors of a 7 cast average
  if (!ok) fail++;
  console.log(ok ? 'ok  ' : 'FAIL', 'combat log fh 1 heal', c.hit.toFixed(1), 'vs average seen', seen);
}
// Renew, one cast of every rank at 551 healing power: average non-crit tick seen in the combat log (5 ticks per cast).
// Ticks have no random spread, so this checks the whole downranking curve (10%, 10%, 10%, 15%, 45%, 75%, 100%, 100%, 100%).
{
  const ticks = [26.25, 34.4, 48, 64.2, 120, 181.5, 245, 281.8, 324.3], s = panel(551, 286, 242, 5.6);
  ticks.forEach((seen, i) => {
    const c = M.spellCalc(s, M.SPELL_BY_KEY.renew, i + 1, 1, 0), ok = Math.abs(c.hit / 5 - seen) < 0.6;
    if (!ok) fail++;
    console.log(ok ? 'ok  ' : 'FAIL', 'combat log renew', i + 1, 'tick', (c.hit / 5).toFixed(2), 'vs seen', seen, '| share kept', c.keep.toFixed(2));
  });
}
// The log-based cast lists must fit inside their fight (no more casting time than the fight has).
for (const [label, raw] of [['top priests', M.DEFAULTS], ['my raids', Object.assign({}, M.DEFAULTS, M.MY_ROWS)]].concat(M.FIGHTS.map(f => [f.name, Object.assign({}, M.DEFAULTS, f)]))) {
  const b = M.evaluate(M.applyBuffs(raw)), ok = b.time <= raw.fight && b.time > 0.4 * raw.fight;
  if (!ok) fail++;
  console.log(ok ? 'ok  ' : 'FAIL', 'cast list', label, 'casting', b.time.toFixed(0), 's of', raw.fight, '| mana', b.mana.toFixed(0), 'of', b.supply.total.toFixed(0));
}
// Innervate: 20 s at 5 x (Spirit regen + gear MP5), minus the regen already counted for those 20 s. Mana Tide: 1,160 each.
{
  const one = M.applyBuffs(M.DEFAULTS), none = M.applyBuffs(Object.assign({}, M.DEFAULTS, { innervates: 0 })), tide = M.applyBuffs(Object.assign({}, M.DEFAULTS, { manaTides: 2 }));
  const a = M.manaSupply(one), b = M.manaSupply(none), c = M.manaSupply(tide), gear = one.mp5 - 65;
  const want = 4 * (5 * (a.spiritRegen + gear) - (a.inFight + gear));
  const ok = Math.abs(a.fromInnervate - want) < 0.01 && b.fromInnervate === 0 && Math.abs(a.total - b.total - want) < 0.01 && c.fromTide === 2320;
  if (!ok) fail++;
  console.log(ok ? 'ok  ' : 'FAIL', 'innervate', a.fromInnervate.toFixed(0), 'mana, none', b.fromInnervate, '| two mana tides', c.fromTide);
}
const w = M.weights(M.DEFAULTS);
for (const k in w.out) if (!isFinite(w.out[k].blend)) { fail++; console.log('FAIL weight', k); }
// Consumable values: the picked choice is 0, Sage's Tea (+44 healing) is worth about 44, switching back flips the sign
{ const cv = M.consValues(M.DEFAULTS), t = JSON.parse(JSON.stringify(M.DEFAULTS)); t.cons.food = 'tea'; const cv2 = M.consValues(t);
  if (cv.food.none !== 0 || Math.abs(cv.food.tea - 44) > 1.5 || cv2.food.tea !== 0 || Math.abs(cv2.food.none + 44) > 1.5 || !(cv.pot.none < 0)) { fail++; console.log('FAIL consumable values', cv.food, cv2.food); } }
console.log(fail ? fail + ' failed' : 'all passed');
process.exit(fail ? 1 : 0);
