# Forever Priest Stat Weights

A stat weight calculator for a healing priest in World of Warcraft: Forever (level 60, Classic-style stats with later-expansion spells such as Prayer of Mending and Penance). One self-contained web page. The owner is Peter; he is not a programmer, so explain changes in plain terms and never use em dashes in anything written for him.

## Layout

One page with two tabs since 11 Dec 2026 (Peter asked to merge the calculator and the gear planner): "Stat weights" and "Gear planner". It is published as one claude.ai artifact, slug `ca2eabb8-8a44-4d3e-93fa-4eb38f602190` (the old planner artifact, kept because Peter's ticks are saved in its database). The old calculator artifact (slug `ec16f895-0ccd-44cd-a978-0106be9e046e`) only holds a "this page has moved" notice (`moved.html`); do not publish the page there.

- `src/model.js`: all the math, pure functions, no DOM. Runs in Node and in the browser.
- `src/template.html`: the page shell, the tabs and the Stat weights tab (styles, markup, UI script). `/*MODEL*/` marks where the model is inlined, `<!--GEAR-->` where the gear tab goes.
- `planner/template.html`: the Gear planner tab (its styles, markup and script, as a fragment). Its script is `window.gearInit`, started by the calculator script once the first weights exist.
- `planner/build.py`: filters and classifies the items and writes `planner/data.json`. Items Peter asked to remove or add by hand are listed near the top (`DROP`, `DROP2`, and the `items.append` blocks), each with a comment.
- `build.js`: writes `dist/index.html` from all of the above. Run `npm run build` (it runs `planner/build.py` first).
- `test/tooltips.test.js`: checks the model against tooltips Peter read in game. Run `npm test` after every model change. It must pass.
- `dist/index.html`: the built page. After any change: `npm test`, `npm run build`, republish to the artifact above.
- `planner/raid_items.json`: raid drops a priest can use (Hyjal Summit and The Barrow Deeps, about 68 items, added 17 Dec 2026 at Peter's request), made by `planner/raid_loot.py` from `planner/raid_sources.json` (item ID to raid and boss, read from Wowhead Forever's Hyjal Summit rewards guide and zone pages) and the wowsims item stats. They have no sheet rank, so they rank by weights only. Added later the same day: the priest tier set (Vestments of Conviction for healing, Raiments of Conviction for shadow; shoulders, hands, legs and feet are crafted with Guardians of Hyjal reputation, Peter said 18 Dec 2026, and sit under Crafted, using the crafted item IDs 273920 to 273927 (item level 60); the wowsims data also has slightly stronger copies with the same names, IDs 280913 to 280923, source unknown, which are left out because the planner keys items by name; the chest is listed under The Wild King's token, the head under "Raids, Boss not known yet") and four items Wowhead lists under no boss yet: Matron's Call and Sash of the Broodmother (from Onyxia, Peter said 17 Dec 2026), Lucid Slumber Leggings and Dreamless Sky Epaulets (boss still not known). Twisted Bough of the World Tree (staff, item 266151, source not known, has an unnamed effect) was added on 18 Dec 2026 at Peter's request, also under "Boss not known yet". Torch of Light (wand, item 279246, an Enchanting craft per the wowsims data) was added the same day and sits under Crafted. Fel Cape (shadow cloak, item 279269, Tailoring, bind on equip) was added the same day. The Watchers reputation rings (Watcher's Signet of Resolve and of Brilliance at Revered, Warden's at Exalted; rep levels read from the wowsims data, 7 and 8) were added on 19 Dec 2026. Left out: raid trinkets (all use or proc effects) and a few items the wowsims data has no stats for. Wowhead shows a human check after about 35 quick page fetches, so read the guide and zone pages, not every item page.
- `planner/items.json`: every item from both community sheets (healing priest and shadow priest), already extracted (slot, source, stats, each sheet's rank). `planner/item_ids.json`: item and spell IDs from the wowsims game data, used to link each item to `wowhead.com/forever/item=<id>`; items without an ID link to a Wowhead search. `planner/parse_sheets.py`: reference only, how `items.json` was made.

## The Gear planner tab

It merges the two gear lists, lets Peter tick the items he owns, and counts the upgrades left in each dungeon and source.

How it ranks: healing items get a score in healing power (healing power + Intellect, Spirit, MP5 and crit times stat weights) and are ranked by it within each slot. Shadow items are scored in spell damage with the "Shadow" stat weights that ship in the wowsims shadow priest sim (https://www.wowsims.com/forever/priest/dps/, the link Peter gave on 18 Dec 2026 as the most up to date; read from its Stat Weights dialog that day: Intellect 0.26, Spirit 0, hit 12.00 and crit 13.86 per 1%, spell penetration 2.49, MP5 0.01; a fresh run on the sim's default gear gave Intellect 0.29, hit 10.8, crit 14.5, penetration 3.25; before that an older Pawn string was used: 0.238, 9.608, 13.009, 2.514; `SW` in `planner/template.html`), with the shadow sheet's order as an option. Damage that only applies against one creature type, and use or proc effects, are not scored. An item is an upgrade if it ranks above the best owned item in its slot (second best for rings and trinkets). On the healing sheet, "Spell Damage" and "Spell Power" count as healing power. Set bonuses are left out of scores on purpose.

**The gear tab ranks on the calculator's live numbers.** Every time the calculator recalculates, its `run()` sets `window.LIVE` (the blended Intellect, Spirit, MP5 and crit weights, the blended value of each trinket, and the slider position) and calls `window.onLive`, which re-ranks the gear. So any change on the Stat weights tab (stats, buffs, consumables, fight, cast list, slider, trinket options) changes the gear ranking at once; there are no pre-computed weights any more. The gear tab shows a copy of the slider (`#gblend`, it calls `window.setBlend`). A "Use my own weights" tick box (`cw`) lets Peter type weights instead; trinkets still use the calculator's values then.

Saved state: ticks, list choices and own weights are in localStorage `fpgear-v1` and synced to Peter's account (artifact `db` and `user` capabilities, one private document at `data/users/<id>/planner`, newest change wins, browsers from before syncing merge their ticks in). Saves from before the merge that named a weight preset (mana, mid, time) or held old preset numbers now simply mean "the calculator's weights". The calculator's own settings are in localStorage `fpsw-v2` and, since 12 Dec 2026 at Peter's request, also synced to his account in a second private document, `data/users/<id>/calc` (same shape as the localStorage copy plus a `ts` time stamp, newest change wins). The page waits up to 2.5 s for that copy before it draws; a newer copy that arrives later is stored for the next load and a note asks for a reload. A browser with settings but no time stamp pushes them if the account has none, otherwise the account copy wins. The chosen tab is in `fp-tab`, per browser.

## How the model works

1. `applyBuffs(state)` turns unbuffed character panel numbers plus race, buffs, consumables, weapon enchant and talents into the stats the fight is played with.
2. `spellCalc` gives one cast's heal, mana cost and cast time.
3. `evaluate` runs the cast list two ways: `E` is total healing if all available mana is spent (mana is the limit), `R` is healing in the same casting time (time is the limit). Rows marked Fixed (cooldown spells) keep their count; the rest scale to use the budget.
4. `weights` nudges each stat by a small amount and reports the change relative to 1 healing power, for both limits and for a blend set by the slider.
5. `talentValues`, `enchantValues`, `trinketValues`, `consValues` reuse the same evaluation. `consValues` gives every consumable option's worth in healing power against the option currently picked in its slot; the page shows it inside each consumable drop-down only (green plus for a gain, parentheses for a loss; the drop-downs are custom built because a normal one cannot colour part of a line), at Peter's request of 11 Dec 2026.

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
- Innervate: for 20 s, regen is 5 x (Spirit regen + MP5 from gear and consumables), all of it while casting. Blessing of Wisdom and Mana Spring tick as usual under it and are not multiplied. (wowsims EV-0114.) The page has a count, default 1 (Peter can get one). For Peter it is about 4,400 mana. With mana as the limit and no weapon enchant, going from 0 to 1 Innervate raises Spirit from 1.13 to 1.55 and MP5 from 2.48 to 2.86, and lowers Intellect from 1.07 to 0.96.
- Mana Tide Totem: 1,160 mana a totem (290 every 3 s for 12 s; raid logs show 1,160). The page has a count, default 0 (Peter's raid has no restoration shaman).
- Consumable values are from the wowsims item database (`assets/database/db.json`).

## Verified in game (4 Dec 2026, 547 healing power, unbuffed)

Power Word: Shield 10 = 982 for 450 mana. Shield 9 = 823 for 382. Renew 9 = 1,616 for 328. Renew 1 = 132 for 27. Prayer of Mending 3 = 748 for 298. These are the cases in the test.

## Verified in game (8 Dec 2026, Divine Fury 4/5)

Tooltips at 551 healing power and naked at 31, all within 1 of the model: Greater Heal 4 = 2,389 to 2,603 and 1,899 to 2,113 for 557 mana, 2.6 s. Flash Heal 7 = 1,111 to 1,261 and 865 to 1,016 for 380. Prayer of Healing 4 = 797 to 833 and 633 to 669 for 1,030. Flash Heal 1 naked = 203 to 248 for 125. Real hits for all of these landed inside the tooltip ranges, and three crits were exactly 1.5 times a hit in range.

**Tooltips ignore the downrank penalty for ranks in the partial zone** (share between 10% and 100%). At the 10% floor the tooltip is right (Renew 1 = 132, Flash Heal 1 = 203 to 248), and ranks with no penalty are right (at 555 healing power: Prayer of Mending 3 = 752 for 298, Renew 9 = 1,627 for 328, Renew 8 = 1,414 for 274, Renew 7 = 1,228 for 225). In between the tooltip shows the full bonus: Renew 6 reads 1,095 where the model says 911 (75% share). **The whole downranking curve is confirmed by real ticks:** one cast of every Renew rank at 551 healing power ticked for 26, 34, 48, 64, 120, 181.5, 245, 282, 324 (ranks 1 to 9), each within 0.5 of the model. Renew ticks crit one at a time for exactly 1.5 times (40, 180, 272, 486 seen). Greater Heal rank 1 at 555 healing power: tooltip says 1,424 to 1,535 (full coefficient), but 10 real casts ran 1,379 to 1,442, average 1,410. The model's 85% share gives 1,344 to 1,458, middle 1,401. Fitting the casts gives 87% plus or minus 2. Flash Heal rank 1 at 555 healing power: 7 casts ran 238 to 260, average 251, against the model's 250 (the 10% floor; the addon implied about 499). So trust the model and the combat log over the tooltip for old ranks, and do not trust the ForeverRank addon's HPM for old ranks either (it copies the tooltip).

Greater Heal rank 2 at 551 healing power: 10 casts averaged 1,756.5 against the model's 1,760. Greater Heal rank 3: 7 casts (one crit divided by 1.5) averaged 2,061 against 2,099, about 2% low; too few casts to call it wrong, so recheck with raid logs.

Real hits spread a little wider than the tooltip range. Three hits so far fell just outside it: Flash Heal 7 for 1,098 (minimum 1,113), Greater Heal 2 for 1,843 (maximum 1,831), Greater Heal 3 for 2,007 (minimum 2,010). A guess that fits all three: the game rolls its random spread on the whole heal including the healing power bonus, while the tooltip only spreads the base. Averages are what the model uses, so nothing changes.

## Cast lists from raid logs (11 Dec 2026)

Warcraft Logs has a Forever site (forever.warcraftlogs.com). Public reports can be read without signing in once Peter clicks its "I am a human" check in the browser. Spell IDs give the ranks; mana over time and mana gains by source are shown; Spirit regen is not itemised.

The cast lists come from the Hyjal Summit Holy priest healing rankings (https://forever.warcraftlogs.com/zone/rankings/3002?class=Priest&metric=hps&spec=Holy, a link Peter supplied): the top 5 ranked kills on each of the 13 bosses, 65 kills by 41 different priests, 20-player raids. The per-boss numbers (casts per minute, hits per cast, overheal, kill time, potions and runes used) are saved in `data/top_priest_kills.json`. An earlier version used 13 kills by three priests Peter picked; the rankings replaced it.

The default cast list (`DEFAULTS.rows`, "All bosses" in the Fight drop-down) is the average of all 65 kills at their average length of 255 s (bosses average 149 to 411 s). Per minute: Renew rank 9 14.1, Renew rank 7 0.7, Prayer of Mending 4.4, Flash Heal rank 7 3.1, Greater Heal rank 4 1.2, Prayer of Healing rank 4 1.1, Power Word: Shield 1.0. About 26 healing casts a minute. Overheal: Renew 28%, Prayer of Mending 14% (4.3 hits a cast), Prayer of Healing 19%, Flash Heal 9%, Greater Heal 10%. Litany of Light refunded about 60% of its maximum. They used 1.8 potions and 1.5 runes a kill. Some top priests do cast Renew rank 7, mostly on the long fights.

`FIGHTS` in `src/model.js` (the Fight drop-down) groups the bosses into four fight types. Peter asked for toggles only where fights are very different, so bosses whose cast mix and length give similar stat weights share a type:

- Short Renew blanket (about 3 min): Bandalar, Gharalis. Over half the healing is Renew.
- Long Renew blanket (about 5.5 min): Tracker Stillwind, Nythus, Time-Lost Battalion, The Wild King.
- Group bursts (about 3 min): Old Gloomlurker, Kathris, Anara Chillwind, Sylvestris Dusksong. Prayer of Healing is 20 to 29% of healing.
- Spot healing (about 5 min): Ancient of Decay, Council of Thorns, Elder Minderel. Flash Heal and Greater Heal are 34 to 39% of healing.

With mana as the limit, Peter's stats, one Innervate and the Insight enchant (the page defaults), the types give Intellect 1.01 / 0.76 / 1.17 / 1.01, Spirit 1.70 / 1.69 / 1.96 / 2.05, MP5 2.42 / 2.66 / 2.92 / 3.31, crit 6.7 / 7.0 / 7.7 / 7.8; all bosses: 0.93 / 1.80 / 2.76 / 7.2. Intellect follows fight length (the starting pool matters more in a short fight); Spirit, MP5 and crit are highest where direct heals dominate. To regroup, rerun the per-boss weights from the data file. The Rootspire and Barrow Deeps bosses are not in the data yet.

`MY_ROWS` ("My raids" button) is Peter's own average over his first 3 kills (character Box Xd, average 225 s): Renew 6.0 a minute, Prayer of Mending 4.4, Flash Heal 4.4, Prayer of Healing 1.6, Shield 1.0, about 19 healing casts a minute, casting 51 to 59% of the fight, under 15% mana about halfway through. Litany of Light about 75%.

Checks the first logs gave on the model (13 kills by Meow Xo, Mike Jordan and Rise Shine): Renew ticks and Prayer of Mending hits imply the same healing power; crits are exactly 1.5 times; the Insight enchant was up 20 to 23% of every fight against the model's 19.8%. Peter's own cast list costs about 25,600 mana against a modelled supply of 19,300; the gap is about what his flask, Innervate and Second Wind gave him, which the page defaults leave out.

## Peter's character (the page defaults)

Gnome priest, level 60. Unbuffed panel: 547 healing power, 281 Intellect, 242 Spirit, 5.5% crit, 12 MP5 on gear, 5,577 mana. Spec 17 Discipline / 34 Holy (respec of 8 Dec 2026, read from his talent screenshot): Twin Disciplines 5, Mental Strength 5, Mental Agility 3, Inner Focus, Meditation 3, Twilight Focus 3, Improved Renew 3, Holy Specialization 5, Divine Fury 5, Inspiration 2, Improved Healing 3, Holy Binding, Litany of Light 2, Spirit of Redemption, Spiritual Guidance 5, Spiritual Healing 3, Prayer of Mending. He dropped Holy Nova in that respec; before it Divine Fury was 4 and Greater Heal took 2.6 s. Twilight Focus (pushback) and Inspiration (armor) do not change healing in the model. Main hand Lorespinner (one-hander), off-hand Thaurissan's Royal Scepter, no weapon enchant yet (the page defaults to Insight at his request, 11 Dec 2026, since he plans to get it), no dungeon set bonus yet. Trinkets: he alternates, mainly Royal Seal of Eldre'Thalas and Serenity Field (said 11 Dec 2026; Second Wind before that). He can get an Innervate in raids; his raid has no restoration shaman, so no Mana Tide. He plans to use elixirs, Major Mana Potions and Dark Runes from now on. He never stops casting in raids (zero time outside the five-second rule) and keeps Prayer of Mending on cooldown.

## Decisions Peter has made

- Keep the slider between "time is the limit" and "mana is the limit". Do not replace it with an automatic switch.
- Character inputs are unbuffed; buffs and consumables are toggles.
- Do not model Inspiration armor, Inner Focus or Power Infusion.
- No stamina-only consumables in the lists.

## Open items

- Mana supply is still short of what logs show: the top priests' cast lists cost about 40% more mana than the model gives Peter with one Innervate. Not modelled: the mana from Second Wind and Serenity Field, Dark Sacrifice (undead only, so not for Peter), and a more honest potion and rune count. Inner Focus stays out by Peter's decision.
- The Litany of Light share is a typed number set by the fight choice (50 to 65% for top priests, 75% Peter). It could be worked out from the cast list instead: 1 minus the sum of squared cast shares gives 80% for Peter's mix (logs say about 75%) and tends to run a little high for Renew-heavy mixes, because Renews come in runs.
- The Tank and Dungeon cast lists are still guesses.
- Trinket effects other than Royal Seal and Second Wind are from a community sheet, not yet checked against game data.
- Shadow weights are fixed numbers read from the wowsims shadow sim, not computed from Peter's shadow gear.
- Eureka! (gnome racial, priest spell 1259823 in the wowsims data): 8 s, 2 min cooldown, listed priest spells cost 10% less and direct heals do 10% more; other periodic healing such as Renew ticks takes no bonus. Not modelled. Used on cooldown over a 255 s fight it is up about 9% of the time, so roughly 1% healing and 1% mana on direct heals. Peter wants to get better at using it on cooldown with hard casts (12 Dec 2026).
- Prayer of Mending bounces when the holder takes damage or is healed by a direct heal (Peter, from the game, 12 Dec 2026): a Flash Heal or Holy Nova on the holder makes it jump, a Renew tick does not. The wowsims note (EV-0242) only mentions damage. This explains the rank 1 Flash Heal casts in the top priest logs (6 of 13 bosses, up to about one a minute, 14 to 50% overheal): they are cast on the holder to force a bounce. Not modelled; hits per cast is a typed number.
- Judgement of Wisdom: Peter's raid runs it, but it only returns mana on attacks and harmful spells that hit the judged boss (wand shots count), not on heals. Peter wants to heal nearly all the time, so it stays out of the model (12 Dec 2026).
- Ideas raised but not built: importing a Warcraft Logs report, scoring a full gear database, a second-by-second fight sim.

## Raid tuning and set bonuses (checked 20 Dec 2026 against the wowsims data)

- Penance heals for double its old base (rank 4: 850 a bolt, 2,550 a cast) and Soul Warding now cuts Power Word: Shield's cost by 60% (was 15%). Both are in `src/model.js`. Power Infusion now also works on the caster and on Power Word: Shield; it stays out by Peter's decision.
- Vestments of Conviction (healing set): 2 pieces +10 Spirit, 3 pieces Fear Ward cooldown 60 s shorter, 4 pieces +26 healing and +9 damage, 5 pieces Penance and Prayer of Mending cooldown 1 s shorter. Raiments of Conviction (shadow): 2 pieces +1% hit, 3 pieces Shackle Undead 10 s longer, 4 pieces +14 damage and healing (+21 more against undead), 5 pieces Shadow Word: Death cooldown 3 s shorter. From `sim/priest/item_sets.go`. Not scored in the planner.
- The planner marks shadow best in slot pieces with a "BiS" tag (`SIMBIS` in `planner/build.py`): the three sets the shadow priest Discord lists, from screenshots Peter posted on 20 Dec 2026 (a main set, a variant with King's Covenant, Robe of Withered Boughs and Moonwake Bands, and a Conviction variant with Crown, Mantle, Garb and Gloves of Conviction). They replaced a wowsims list he posted earlier that day. Added for it: Deepburn Mantle and Gloves of Distant Self (boss not known), Signet of Darkhallow (Barrow Deeps, Cache of the Warden), Bracers of the Unmade King, Decayer's Drape and the trinket Prism of Duality (the only raid trinket in the planner). Key to the Kingdom (two-hander, item 228166, from Onyxia, Peter said 20 Dec 2026) is in the planner too.
- The wowsims item database changed a lot between 12 and 20 Dec 2026 (55 of the raid items had new stats, and items without stats gained them). `planner/raid_items.json` was rebuilt from the 20 Dec copy. Re-download `db.json` before each rebuild.

## Other tools compared along the way

DoubleZug's "Forever Priest 1.0" sheet, re-read on 20 Dec 2026 after his update (Google Sheet 19SaCaDQJzhMFL-nIW4ryzFwI53FmsnDvaxRfLbvM-CE): Mental Agility is now 10% and he added the raid tuning above. Still different from ours: Spiritual Healing 9% (Peter's tooltips say 10%), downranking about 5 points harsher than the real ticks, regen about 4% high, Power Word: Shield coefficient 0.105 against our tooltip-checked 0.1. At 1,023 healing power his heals are within 1.5% of ours. His weights: Intellect 0.84, Spirit 1.53, MP5 2.08, crit 10.4 (ours 0.93, 1.80, 2.76, 7.2 with mana as the limit). He casts rank 1 Lesser Heal to force Prayer of Mending bounces. His best in slot healing lists (decoded from his wowsims healer sim links, https://www.wowsims.com/forever/priest/healer/) match the planner's rank 1 or 2 in nearly every slot; he takes Conviction pieces for the 5 piece bonus, which he rates 1 to 1.5% better. Older notes on his sheet: (downranking one level too harsh, Spiritual Healing and Mental Agility at 9%, Holy Nova coefficient 24%, regen about 4% high, some top ranks scaled past level 60, cost talents added). The ForeverHealing site at foreverhealing-tc.netlify.app (matches on tooltips, but gives old ranks 0% bonus where the game gives 10%).
