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
const w = M.weights(M.DEFAULTS);
for (const k in w.out) if (!isFinite(w.out[k].blend)) { fail++; console.log('FAIL weight', k); }
console.log(fail ? fail + ' failed' : 'all passed');
process.exit(fail ? 1 : 0);
