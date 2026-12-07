# Forever Priest Stat Weights

A stat weight calculator for a healing priest in World of Warcraft: Forever (level 60, Classic-style stats with later-expansion spells such as Prayer of Mending and Penance). One self-contained web page. The owner is Peter; he is not a programmer, so explain changes in plain terms and never use em dashes in anything written for him.

## Layout

- `src/model.js`: all the math, pure functions, no DOM. Runs in Node and in the browser.
- `src/template.html`: the page (styles, markup, UI script). `/*MODEL*/` marks where the model is inlined.
- `build.js`: writes `dist/index.html`. Run `npm run build`.
- `test/tooltips.test.js`: checks the model against tooltips Peter read in game. Run `npm test` after every model change. It must pass.
- `dist/index.html`: the built page. It is also published as a claude.ai artifact (slug `ec16f895-0ccd-44cd-a978-0106be9e046e`).

## How the model works

1. `applyBuffs(state)` turns unbuffed character panel numbers plus race, buffs, consumables, weapon enchant and talents into the stats the fight is played with.
2. `spellCalc` gives one cast's heal, mana cost and cast time.
3. `evaluate` runs the cast list two ways: `E` is total healing if all available mana is spent (mana is the limit), `R` is healing in the same casting time (time is the limit). Rows marked Fixed (cooldown spells) keep their count; the rest scale to use the budget.
4. `weights` nudges each stat by a small amount and reports the change relative to 1 healing power, for both limits and for a blend set by the slider.
5. `talentValues`, `enchantValues`, `trinketValues` reuse the same evaluation.

## Rules and where they come from

Spell base values, per-level scaling, coefficients, costs and max levels are game client data from the open-source sim at https://github.com/wowsims/forever (`sim/core/spelldata/spells_auto_gen.go`, priest IDs in `sim/priest/spell_data_auto_gen.go`). Its `docs/evidence/` notes back the rules below.

- Downranking: coefficient share = clamp((32 + rank max level - caster level) / 20, 0.10, 1). Prayer of Mending has no max level, so no penalty. (wowsims EV-0243, 727 log points.)
- Spirit regen: 31.25 + 0.625 x Spirit per 5 s not casting (above 50 Spirit). Meditation 3/3 keeps 50% while casting. (wowsims EV-0253, from Blizzard character API.)
- Intellect: 15 mana and 1% crit per 59.5 Intellect. Gnome: 5% more mana from Intellect. Human: 10% Spirit.
- Crit heals for 150%. Renew can crit in Forever.
- Talents multiply the whole heal: Spiritual Healing 3/7/10%, Improved Renew 5% a point, Twin Disciplines 1% a point on instant heals (not on Power Word: Shield). Penance adds Spiritual Healing and Twin Disciplines together.
- Cost talents multiply each other (Improved Healing 15% then Mental Agility 10%). Litany of Light refunds 10% of base cost when the previous heal was a different spell.
- Dungeon set mana proc (Virtuous 4-piece, Devout 5-piece): 5% per cast, 200 mana, no cooldown, so 10 mana per cast on average.
- Insight enchant: 35% per cast, 45 s internal cooldown, 10 s of doubled Spirit.
- Consumable values are from the wowsims item database (`assets/database/db.json`).

## Verified in game (4 Dec 2026, 547 healing power, unbuffed)

Power Word: Shield 10 = 982 for 450 mana. Shield 9 = 823 for 382. Renew 9 = 1,616 for 328. Renew 1 = 132 for 27. Prayer of Mending 3 = 748 for 298. These are the cases in the test.

## Peter's character (the page defaults)

Gnome priest, level 60. Unbuffed panel: 547 healing power, 281 Intellect, 242 Spirit, 5.5% crit, 12 MP5 on gear, 5,577 mana. Spec 17 Discipline / 33 Holy: Twin Disciplines 5, Mental Strength 5, Mental Agility 3, Inner Focus, Meditation 3, Improved Renew 3, Holy Specialization 5, Divine Fury 5, Holy Nova, Improved Healing 3, Holy Binding, Litany of Light 2, Spirit of Redemption, Spiritual Guidance 5, Spiritual Healing 3, Prayer of Mending. Main hand Lorespinner (one-hander), no weapon enchant yet, no dungeon set bonus yet. Trinkets: Royal Seal of Eldre'Thalas and Second Wind. He never stops casting in raids (zero time outside the five-second rule) and keeps Prayer of Mending on cooldown.

## Decisions Peter has made

- Keep the slider between "time is the limit" and "mana is the limit". Do not replace it with an automatic switch.
- Character inputs are unbuffed; buffs and consumables are toggles.
- Do not model Inspiration armor, Inner Focus or Power Infusion.
- No stamina-only consumables in the lists.

## Open items

- The cast list is still a preset. Replace it with a real raid log when Peter has one (casts per spell and rank, overheal, fight length, mana left). This decides where the slider belongs.
- Trinket effects other than Royal Seal and Second Wind are from a community sheet, not yet checked against game data.
- His off-hand item is unknown.
- Ideas raised but not built: importing a Warcraft Logs report, scoring a full gear database, a second-by-second fight sim.

## Other tools compared along the way

DoubleZug's "Forever Priest 1.0" sheet (downranking one level too harsh, Spiritual Healing and Mental Agility at 9%, Holy Nova coefficient 24%, regen about 4% high, some top ranks scaled past level 60, cost talents added). The ForeverHealing site at foreverhealing-tc.netlify.app (matches on tooltips, but gives old ranks 0% bonus where the game gives 10%).
