// Works out the planner's stat weights and trinket values from the calculator's model at Peter's page defaults,
// and writes planner/weights.json and planner/trinkets.json. planner/build.py runs this first.
// Run by hand: node planner/weights.js
const fs = require('fs'), path = require('path');
const M = require('../src/model.js');
const raw = Object.assign({}, M.DEFAULTS, { blend: 50 });
const w = M.weights(raw).out, r2 = v => Math.round(v * 100) / 100;
const pick = k => ({ int: r2(w.int[k]), spi: r2(w.spirit[k]), mp5: r2(w.mp5[k]), crit: r2(w.crit[k]) });
const pre = { mana: pick('mana'), mid: pick('blend'), time: pick('time') };
// Trinkets: no zone bonus, on-use trinkets ready at the pull (the calculator's own defaults).
const tv = {};
for (const t of M.trinketValues(raw, false, true)) tv[t.n.toLowerCase()] = { mana: Math.round(t.mana.hp * 10) / 10, mid: Math.round(t.blend.hp * 10) / 10, time: Math.round(t.time.hp * 10) / 10 };
// One set for every slider position (0 = time is the limit, 100 = mana is the limit, steps of 5), for the planner's slider.
pre.steps = []; const tb = {};
for (let b = 0; b <= 100; b += 5) {
  const rb = Object.assign({}, M.DEFAULTS, { blend: b }), o = M.weights(rb).out;
  pre.steps.push({ int: r2(o.int.blend), spi: r2(o.spirit.blend), mp5: r2(o.mp5.blend), crit: r2(o.crit.blend) });
  for (const t of M.trinketValues(rb, false, true)) (tb[t.n.toLowerCase()] = tb[t.n.toLowerCase()] || []).push(Math.round(t.blend.hp * 10) / 10);
}
for (const k in tv) tv[k].b = tb[k];
fs.writeFileSync(path.join(__dirname, 'weights.json'), JSON.stringify(pre) + '\n');
fs.writeFileSync(path.join(__dirname, 'trinkets.json'), JSON.stringify(tv) + '\n');
console.log('weights', JSON.stringify(pre)); console.log('trinkets', JSON.stringify(tv));
