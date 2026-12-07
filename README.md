# Forever Priest Stat Weights

A stat weight calculator for a healing priest in World of Warcraft: Forever. Enter unbuffed character panel numbers, tick buffs and consumables, list the spells cast in a fight, and it reports what Intellect, Spirit, MP5, crit and haste are worth against 1 healing power. It also values talents, weapon enchants and trinkets.

Open `dist/index.html` in a browser to use it.

To change it: edit `src/model.js` (the math) or `src/template.html` (the page), then run

    npm test
    npm run build

`CLAUDE.md` explains how the model works and where every rule comes from.

## Gear planner

`planner/dist/index.html` is a second page: the healing and shadow priest gear lists combined, with a checkbox per item and a count of upgrades left in each dungeon. Rebuild it with

    python3 planner/build.py
