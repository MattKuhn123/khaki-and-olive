// The unit lab: every unit in the game as a recipe of building blocks (body, weapon and how
// it fires, numbers, traits, call-in) plus its look (gear, weapon style, pose; the old figure
// lab, see look-panel.ts). Make a new unit or change one, then watch it fight with the real sim and renderer.
// The Fight rules card holds the numbers every unit shares, and the Test fight tab pits any two
// armies against each other with powers to drop (both were the battle lab's). Changes stay in this
// browser until Send to game or Copy settings.
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { audioInit, sfx } from './audio/audio'
import { POWERS as POWERS_LOOK } from './data/powers'
import { guardSliders } from './lab-touch'
import { ARMY, attachPosing, handlesOf, buildLook, countLook, drawSheet, dropKit, fitKit, loadLook, lookChanged, lookDiff, newShades, posing, refreshPosing, resetLook, saveLook } from './look-panel'
import { bodyOf, handOf, STATS, type PowerId, type Behaviour, type Body, type Family, type Hand, type SpecialRow, type UnitRow, type Weapon } from './data/stats'
import { arena, BIOME_NAMES, COVERS, FRONTS, GAPS, GROUNDS, menOf, ORDERS, plainScene, readScene, testFight, type Army, type Scene, type Stand } from './missions/test-fight'
import { Renderer } from './render/renderer'
import * as F from './render/figures'
import { DT, Sim } from './sim/sim'
import type { Side } from './sim/types'
import { mountLabNav } from './ui/lab-nav'
import { labLink } from './ui/lab-link'
import { keyEdits, wireSend, type Edit, copySettings } from './ui/lab-send'
import { attachGearEditor, buildGearPanel, drawGearEditor, drawGearPreview, gearPrevTag, gearCount, gearDiff, gearEdits, gearTag, GEAR_ID, loadGear, mountGear, resetGear } from './gear-maker'
mountLabNav('units')
loadGear() // before anything reads the gear lists: saved new pieces show up in the menus

const $ = (id: string) => document.getElementById(id)!
type Obj = Record<string, any>
const T = STATS as unknown as { units: Record<string, UnitRow>; weapons: Record<string, Weapon>; specials: Record<string, SpecialRow>; families: Record<Family, Behaviour> }
const DEFAULT = JSON.parse(JSON.stringify({ units: T.units, weapons: T.weapons, specials: T.specials })) as typeof T
const isNew = (id: string) => !(id in DEFAULT.units)

// ---------------- the building blocks ----------------
const BODIES: [Body, string][] = [['infantry', 'Infantry'], ['tank', 'Tank']]
const HANDS: [Hand, string][] = [['rifle', 'Rifle'], ['mg', 'Machine gun'], ['bazooka', 'Bazooka'], ['flame', 'Flamethrower'], ['engineer', 'Shovel']]
const FAMILIES: [Family, string][] = [['bullet', 'Aimed shots'], ['burst', 'Machine-gun bursts'], ['rocket', 'Rockets'], ['flame', 'Flame cone'], ['shell', 'Tank shells'], ...(STATS.families.blade ? [['blade', 'Hand weapons']] as [Family, string][] : []), ...(STATS.families.arrow ? [['arrow', 'Arrows']] as [Family, string][] : []), ...(STATS.families.siege ? [['siege', 'Siege engine']] as [Family, string][] : [])]
const GAME_WEAPON: Record<string, string> = { rifle: 'Rifle', mg: 'Machine gun', bazooka: 'Bazooka rocket', cannon: 'Tank cannon', lcannon: 'Light tank gun', pistol: 'Pistol', flame: 'Flamethrower' }
// a starting weapon for each family: the game's own weapon of that family
const FAMILY_BASE: Record<Family, string> = { bullet: 'rifle', burst: 'mg', rocket: 'bazooka', flame: 'flame', shell: 'cannon', blade: 'sword', arrow: 'bow', siege: 'catapult' }
// which numbers each family uses, with slider ranges
const WFIELDS: [keyof Weapon, string, number, number, number, Family[]][] = [
  ['range', 'Range', 20, 420, 5, ['bullet', 'burst', 'rocket', 'flame', 'shell', 'blade', 'arrow', 'siege']],
  ['cooldown', 'Seconds between shots', 0.1, 10, 0.05, ['bullet', 'burst', 'rocket', 'flame', 'shell', 'blade', 'arrow', 'siege']],
  ['wall', 'Damage to walls', 0, 600, 5, ['siege']],
  ['near', 'Nearest it can throw', 0, 200, 5, ['siege']],
  ['damage', 'Damage per hit', 1, 400, 1, ['bullet', 'burst', 'rocket', 'flame', 'shell', 'blade', 'arrow']],
  ['vsArmor', 'Damage x vs tanks', 0, 2, 0.01, ['bullet', 'burst', 'rocket', 'flame', 'shell', 'blade', 'arrow']],
  ['accuracy', 'Accuracy up close', 0, 1, 0.01, ['bullet', 'burst', 'rocket', 'shell']],
  ['falloff', 'Accuracy lost at max range', 0, 1, 0.01, ['bullet', 'burst', 'rocket', 'shell']],
  ['suppress', 'Pinning per hit', 0, 1, 0.01, ['bullet', 'burst', 'flame']],
  ['burst', 'Rounds per burst', 1, 12, 1, ['burst']],
  ['burstGap', 'Seconds between rounds', 0.02, 0.5, 0.01, ['burst']],
  ['vsSoftAccuracy', 'Accuracy x vs men', 0, 1, 0.01, ['rocket']],
  ['splash', 'Blast radius', 0, 80, 1, ['rocket', 'shell']],
  ['splashDamage', 'Blast damage', 0, 250, 1, ['rocket', 'shell']],
]
const UFIELDS: [keyof UnitRow, string, number, number, number][] = [
  ['hp', 'Health', 20, 1500, 5], ['speed', 'Speed', 5, 60, 1], ['sight', 'Sight', 80, 420, 5], ['size', 'Body size', 3, 24, 1], ['profile', 'How easy to hit', 0.3, 2, 0.05],
]

// ---------------- saved tinkering ----------------
const STORE = 'kao-units-lab'
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null'); if (!s) return
    for (const t of ['units', 'weapons', 'specials'] as const) {
      for (const k in s[t] ?? {}) (T[t] as Obj)[k] = s[t][k]
      for (const k in T[t]) if (!(k in (DEFAULT as Obj)[t]) && !(k in (s[t] ?? {}))) delete (T[t] as Obj)[k]
    }
  } catch (_) { /* private mode: start from the game */ }
}
function save() { try { localStorage.setItem(STORE, JSON.stringify(T)) } catch (_) { /* */ } }
function reset() {
  for (const t of ['units', 'weapons', 'specials'] as const) {
    for (const k in T[t]) delete (T[t] as Obj)[k]
    Object.assign(T[t], JSON.parse(JSON.stringify((DEFAULT as Obj)[t])))
  }
}

// ---------------- fight rules: the numbers every unit shares ----------------
const RULES = '@rules'
const RULE_GROUPS: { title: string; note?: string; rows: [string, string][] }[] = [
  { title: 'Hitting and cover', rows: [['coverHard', 'Hit chance x behind hard cover'], ['coverScrub', 'Hit chance x in scrub'], ['movingShooter', 'Hit chance x while walking'], ['movingTarget', 'Hit chance x vs a walking target'], ['suppressedAccuracy', 'Accuracy lost when pinned'], ['pinnedAt', 'Pinned at'], ['suppressionRecovery', 'Pinning wears off per second']] },
  { title: 'Blasts, rockets and flame', rows: [['blastPush', 'Blast shove'], ['rocketSpeed', 'Rocket speed'], ['flameCone', 'Flame cone (radians)'], ['friendlyFire', 'Friendly fire']] },
  { title: 'High ground (hills and clifftops)', rows: [['highGround.reach', 'x sight and range up there'], ['highGround.aim', 'x hit chance when shooting from up there'], ['highGround.clifftop', 'How far back from a cliff edge counts'], ['highGround.skirmish.desert', 'Skirmish hills: desert'], ['highGround.skirmish.alpine', 'Skirmish hills: alpine'], ['highGround.skirmish.swamp', 'Skirmish hills: swamp'], ['highGround.skirmish.urban', 'Skirmish hills: town']] },
  { title: 'Roads', note: 'For both sides. Squads take a road when it gets them there sooner. Supply trucks keep their own speed.', rows: [['roads.speed', 'x speed of men and tanks on a road']] },
  { title: 'Water (fords and marsh)', rows: [['marsh.hitChance', 'x chance to hit anyone in it'], ['marsh.men', 'x speed of men in it'], ['marsh.tank', 'x speed of tanks in it']] },
  { title: 'Buildings men can enter', note: 'For the men inside. Lower bullet chance = a stronger building; higher blast and flame damage = a weaker one. Try these in the Test fight: set a side’s cover to Buildings.', rows: [['buildings.hitChance', 'x chance a bullet hits them'], ['buildings.blast', 'x damage from shells and rockets (pillboxes too)'], ['buildings.burn', 'x damage from flames (pillboxes too)']] },
  { title: 'Pillboxes', rows: [['pillbox.hitChance', 'x chance a bullet hits the crew'], ['pillbox.crew', 'Men in the crew']] },
  { title: 'Barbed wire and tank traps', note: 'How wide a gap opens when engineers clear a spot, or a tank flattens the wire. Lines are cut into whole stretches, so a gap comes out about this wide. A wider gap also means fewer stretches to clear.', rows: [['wire.gap', 'Gap in barbed wire (px)'], ['traps.gap', 'Gap in tank traps (px)']] },
  { title: 'All in (the last gamble)', note: 'The button that spends all the reserves at once on rifle squads, once per battle. Pressed early it loses battles: keep it that way.', rows: [['everyoneIn.share', 'Turns up when this share of the reserves is left'], ['everyoneIn.squads', 'Most squads it brings'], ['everyoneIn.gap', 'Seconds between them']] },
  { title: 'Stray bullets', rows: [['stray.width', 'How close it passes'], ['stray.reach', 'x range it flies on'], ['stray.chance', 'Hit chance per man passed']] },
  { title: 'Grenades (riflemen vs tanks)', rows: [['grenade.range', 'Range'], ['grenade.cooldown', 'Seconds between throws'], ['grenade.damage', 'Damage'], ['grenade.chance', 'Chance it lands on the tank']] },
  { title: 'Olive mortars', rows: [['explosion.radius', 'Blast radius'], ['explosion.damage', 'Damage']] },
  { title: 'Spotting: seen from x sight', rows: Object.keys(STATS.spotting).map(k => [`spotting.${k}`, ({ still: 'Standing still', scrub: 'In scrub', smoke: 'In smoke', lyingLow: 'Lying low in cover', tank: 'Tanks' } as Obj)[k] ?? k]) },
]
const RULE_KEYS = RULE_GROUPS.flatMap(g => g.rows.map(r => r[0]))
const ruleGet = (k: string) => k.split('.').reduce((o: any, p) => o?.[p], STATS)
const ruleSet = (k: string, v: unknown) => { const p = k.split('.'), o = p.slice(0, -1).reduce((o: any, q) => o[q], STATS); o[p[p.length - 1]] = v }
const RULE_DEFAULT: Obj = Object.fromEntries(RULE_KEYS.map(k => [k, ruleGet(k)]))
/** Changed fight rules, as dotted keys under STATS. */
function rulesDiff() { const out: Obj = {}; for (const k of RULE_KEYS) if (ruleGet(k) !== RULE_DEFAULT[k]) out[k] = ruleGet(k); return out }
/** Rules whose slider needs its own range: a gap must let a man (wire) or a tank (traps) through, and a pillbox only fits so many. */
const RULE_RANGE: Record<string, { min: number; max: number; step: number }> = {
  'highGround.reach': { min: 1, max: 2.5, step: 0.05 }, 'highGround.aim': { min: 1, max: 2, step: 0.05 }, 'roads.speed': { min: 1, max: 2, step: 0.05 }, 'everyoneIn.squads': { min: 1, max: 15, step: 1 },
  'pillbox.crew': { min: 1, max: 4, step: 1 }, 'wire.gap': { min: 36, max: 160, step: 2 }, 'traps.gap': { min: 40, max: 160, step: 2 },
}
/** Slider range for a rule: 0..1 for shares, else up to 3x the game's value. */
function ruleRange(v: number, key: string) {
  if (key in STATS.highGround.skirmish) return { min: 0, max: 20, step: 1 }
  if (v <= 1 && !['flameCone'].includes(key)) return { min: 0, max: 1, step: 0.01 }
  const max = v === 0 ? 1 : v * 3, step = max >= 300 ? 5 : max >= 30 ? 1 : max >= 3 ? 0.1 : 0.01
  return { min: 0, max: +(Math.ceil(max / step) * step).toFixed(2), step }
}
// Riflemen's call-in settings (STATS.riflemen), shown on the Riflemen unit like a special's, kept as dotted keys.
const RIFLE_KEYS = ['short', 'label', 'beats', 'squadSize', 'cost', 'cooldown', 'firstReady'].map(f => `riflemen.${f}`)
const RIFLE_DEFAULT: Obj = Object.fromEntries(RIFLE_KEYS.map(k => [k, ruleGet(k)]))
function rifleDiff() { const out: Obj = {}; for (const k of RIFLE_KEYS) if (ruleGet(k) !== RIFLE_DEFAULT[k]) out[k] = ruleGet(k); return out }
const RULE_STORE = 'kao-units-lab-rules'
function loadRules() { try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(RULE_STORE) || '{}'))) if (k in RULE_DEFAULT || k in RIFLE_DEFAULT) ruleSet(k, v) } catch (_) { /* */ } }
const saveRules = () => { try { localStorage.setItem(RULE_STORE, JSON.stringify({ ...rulesDiff(), ...rifleDiff() })) } catch (_) { /* */ } }
const resetRules = () => { for (const k of RULE_KEYS) ruleSet(k, RULE_DEFAULT[k]); for (const k of RIFLE_KEYS) ruleSet(k, RIFLE_DEFAULT[k]) }

// The battle lab folded into this one (2026-12-15): numbers tinkered there come along once,
// unless this lab has already changed the same number.
function moveBattleLab() {
  try {
    const old = JSON.parse(localStorage.getItem('kao-battle-lab') || 'null')
    if (!old || localStorage.getItem('kao-battle-lab-moved')) return
    for (const [k, v] of Object.entries((old.stats ?? {}) as Obj)) {
      const p = k.split('.')
      if (k in RULE_DEFAULT) { if (!(k in rulesDiff())) ruleSet(k, v) }
      else if ((p[0] === 'units' || p[0] === 'weapons') && p.length === 3) {
        const row = (T[p[0] as 'units' | 'weapons'] as Obj)[p[1]], def = ((DEFAULT as Obj)[p[0]] as Obj)[p[1]]
        if (row && def && row[p[2]] === def[p[2]]) row[p[2]] = v
      }
    }
    if (old.armies) localStorage.setItem('kao-units-lab-fight', JSON.stringify({ armies: old.armies }))
    localStorage.setItem('kao-battle-lab-moved', '1'); save(); saveRules()
  } catch (_) { /* */ }
}

load()
loadRules()
moveBattleLab()
loadLook(id => id in T.units)

// only what differs from the game: new units, weapons and specials in full, changed fields otherwise
function diff() {
  const out: Obj = {}
  for (const t of ['units', 'weapons', 'specials'] as const) {
    const cur = T[t] as Obj, def = (DEFAULT as Obj)[t]
    for (const k in cur) {
      if (!(k in def)) { if (t !== 'weapons' || carriers(k).length) (out[t] ??= {})[k] = { new: true, ...cur[k] }; continue }
      const d: Obj = {}
      for (const f of new Set([...Object.keys(cur[k]), ...Object.keys(def[k])])) if (JSON.stringify(cur[k][f]) !== JSON.stringify(def[k][f])) d[f] = cur[k][f] ?? null
      if (Object.keys(d).length) (out[t] ??= {})[k] = d
    }
  }
  return out
}
const count = (d: Obj) => Object.values(d).reduce((n: number, v: any) => n + Object.keys(v).length, 0)
// does this unit's recipe differ from the game (its row, its weapon, its call-in)?
function recipeChanged(id: string) {
  const d = diff(), w = T.units[id]?.weapon
  return isNew(id) || !!d.units?.[id] || !!d.specials?.[id] || !!(w && d.weapons?.[w]) || (id === 'rifle' && Object.keys(rifleDiff()).length > 0)
}
function changed(repaint = false) {
  const a = count(diff()) + Object.keys(rifleDiff()).length, b = countLook(lookDiff()), nr = Object.keys(rulesDiff()).length, ng = gearCount()
  const parts = [a && `${a} in recipes`, b && `${b} in looks`, nr && `${nr} in fight rules`, ng && `${ng} gear pieces`].filter(Boolean)
  $('changed').textContent = parts.length ? `Changed from the game: ${parts.join(', ')}` : 'Same as the game'
  save(); saveLook(); saveRules()
  if (repaint) newShades()
  // a dot on each card and tab that holds changes
  for (const c of $('roster').querySelectorAll<HTMLElement>('.ucard')) c.classList.toggle('dot', c.dataset.id === GEAR_ID ? ng > 0 : c.dataset.id === RULES ? nr > 0 : c.dataset.id === ARMY ? lookChanged(ARMY) : recipeChanged(c.dataset.id!) || lookChanged(c.dataset.id!))
  if (sel !== ARMY && sel !== RULES && sel !== GEAR_ID) { $('tab-recipe').classList.toggle('dot', recipeChanged(sel)); $('tab-look').classList.toggle('dot', lookChanged(sel)) }
}

// ---------------- roster: one card per unit ----------------
let sel = 'rifle', running = 0
const nameOf = (id: string) => T.units[id]?.name ?? id
function pick(id: string) {
  // a unit's matchups belong to that unit: stop any run and clear them
  if (id !== sel) { running++; const b = $('match') as HTMLButtonElement; b.disabled = false; b.textContent = 'Run matchups'; $('matchups').innerHTML = '' }
  // fight rules belong to no one unit: try them in a test fight
  if (id === RULES && id !== sel) testMode = true
  sel = id; document.body.classList.toggle('gearmode', id === GEAR_ID); $('gearstage').hidden = id !== GEAR_ID
  if (id === GEAR_ID) { buildRoster(); buildEditor(); changed(); return }
  buildRoster(); buildEditor(); buildArmies(); showBench(); newFight(); changed()
}
function buildRoster() {
  const box = $('roster'); box.innerHTML = ''
  const army = document.createElement('button'); army.type = 'button'; army.className = 'ucard army'; army.dataset.id = ARMY; army.setAttribute('aria-pressed', String(sel === ARMY))
  army.innerHTML = '<b>Army look</b><span class="ut">every soldier</span>'
  army.addEventListener('click', () => pick(ARMY)); box.appendChild(army)
  const rules = document.createElement('button'); rules.type = 'button'; rules.className = 'ucard army'; rules.dataset.id = RULES; rules.setAttribute('aria-pressed', String(sel === RULES))
  rules.innerHTML = '<b>Fight rules</b><span class="ut">every unit</span>'
  rules.addEventListener('click', () => pick(RULES)); box.appendChild(rules)
  const gear = document.createElement('button'); gear.type = 'button'; gear.className = 'ucard army'; gear.dataset.id = GEAR_ID; gear.setAttribute('aria-pressed', String(sel === GEAR_ID))
  gear.innerHTML = '<b>Gear maker</b><span class="ut">every weapon, hat, pack, tank, map prop</span>'
  gear.addEventListener('click', () => pick(GEAR_ID)); box.appendChild(gear)
  for (const id of Object.keys(T.units)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ucard'; b.dataset.id = id; b.setAttribute('aria-pressed', String(id === sel))
    const sp = T.specials[id]
    const tag = isNew(id) ? 'new' : sp || id === 'rifle' ? 'call-in' : 'mission only'
    b.innerHTML = `<b></b><span class="ut ${isNew(id) ? 'new' : ''}">${tag}</span>`
    b.querySelector('b')!.textContent = nameOf(id)
    b.addEventListener('click', () => pick(id))
    box.appendChild(b)
  }
}
let newN = 1
$('add').addEventListener('click', () => {
  while (`new${newN}` in T.units) newN++
  const id = `new${newN}`, base = T.units[sel === ARMY || sel === RULES || sel === GEAR_ID ? 'rifle' : sel]
  T.units[id] = { ...JSON.parse(JSON.stringify(base)), name: `New unit ${newN}` }
  T.specials[id] = { label: `New unit ${newN}`, short: `New ${newN}`, beats: 'new!', men: [id, id], cost: 4, cooldown: 40, firstReady: 0 }
  pane = 'recipe'; pick(id)
})

// ---------------- the editor for one unit ----------------
let uid = 0
const fmt = (v: number, step: number) => (step >= 1 ? String(Math.round(v)) : v.toFixed(step < 0.01 ? 3 : 2))
function h(box: HTMLElement, text: string, note = '') { const e = document.createElement('h2'); e.textContent = text; box.appendChild(e); if (note) { const p = document.createElement('p'); p.className = 'note'; p.innerHTML = note; box.appendChild(p) } }
function slider(box: HTMLElement, label: string, get: () => number, set: (v: number) => void, min: number, max: number, step: number, def?: number) {
  const id = 'c' + uid++, row = document.createElement('div'); row.className = 'srow'
  row.innerHTML = `<label class="sl" for="${id}"></label><span class="sv"></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}">`
  row.querySelector('label')!.textContent = label
  const inp = row.querySelector('input')!, paint = () => { row.querySelector('.sv')!.textContent = fmt(get(), step); row.classList.toggle('changed', def != null && get() !== def) }
  inp.value = String(get()); paint()
  inp.addEventListener('input', () => { set(Number(inp.value)); paint(); changed() })
  box.appendChild(row)
}
function text(box: HTMLElement, label: string, get: () => string, set: (v: string) => void, after?: () => void, empty = false) {
  const id = 'c' + uid++, row = document.createElement('div'); row.className = 'srow sel'
  row.innerHTML = `<label class="sl" for="${id}"></label><input type="text" id="${id}" maxlength="48">`
  row.querySelector('label')!.textContent = label
  const inp = row.querySelector('input')!; inp.value = get()
  inp.addEventListener('input', () => { set(empty ? inp.value.trim() : inp.value.trim() || get()); changed() })
  if (after) inp.addEventListener('change', after)
  box.appendChild(row)
}
function select(box: HTMLElement, label: string, opts: [string, string][], get: () => string, set: (v: string) => void) {
  const id = 'c' + uid++, row = document.createElement('div'); row.className = 'srow sel'
  row.innerHTML = `<label class="sl" for="${id}"></label><select id="${id}"></select>`
  row.querySelector('label')!.textContent = label
  const s = row.querySelector('select')!
  for (const [v, l] of opts) { const o = document.createElement('option'); o.value = v; o.textContent = l; o.selected = v === get(); s.appendChild(o) }
  s.addEventListener('change', () => { set(s.value); changed() })
  box.appendChild(row)
}
function check(box: HTMLElement, label: string, get: () => boolean, set: (v: boolean) => void, disabled = false) {
  const id = 'c' + uid++, row = document.createElement('div'); row.className = 'srow check'
  row.innerHTML = `<input type="checkbox" id="${id}"><label for="${id}"></label>`
  row.querySelector('label')!.textContent = label
  const inp = row.querySelector('input')!; inp.checked = get(); inp.disabled = disabled
  inp.addEventListener('change', () => { set(inp.checked); changed() })
  box.appendChild(row)
}
const weaponName = (w: string) => GAME_WEAPON[w] ?? `${nameOf(Object.keys(T.units).find(k => T.units[k].weapon === w) ?? w)}'s weapon`
const carriers = (w: string) => Object.keys(T.units).filter(k => T.units[k].weapon === w)

// the right-hand panel: the Army look, or one unit's Recipe or Look tab
let pane: 'recipe' | 'look' = 'recipe'
try { if (localStorage.getItem('kao-units-pane') === 'look') pane = 'look' } catch (_) { /* */ }
for (const p of ['recipe', 'look'] as const) $('tab-' + p).addEventListener('click', () => { pane = p; try { localStorage.setItem('kao-units-pane', p) } catch (_) { /* */ } buildEditor(); layout(); changed() })
function buildEditor() {
  const box = $('editor')
  $('tabs').hidden = sel === ARMY || sel === RULES || sel === GEAR_ID
  $('edtitle').textContent = sel === ARMY ? 'Army look' : sel === RULES ? 'Fight rules' : sel === GEAR_ID ? 'Gear maker' : nameOf(sel)
  for (const p of ['recipe', 'look'] as const) $('tab-' + p).setAttribute('aria-selected', String(p === pane))
  posing.on = sel !== ARMY && sel !== RULES && sel !== GEAR_ID && pane === 'look' && bodyOf(sel) !== 'tank'
  if (sel === GEAR_ID) { buildGearPanel(box, () => changed()); return }
  if (sel === RULES) { buildRules(box); return }
  if (sel === ARMY || pane === 'look') { buildLook(box, sel, changed); return }
  buildRecipe(box); foldSections(box)
}
// each heading of the Recipe tab opens a section that folds away, like the Look tab; open ones are remembered
function foldSections(box: HTMLElement) {
  let sec: HTMLElement | null = null
  for (const el of Array.from(box.children) as HTMLElement[]) {
    if (el.tagName === 'H2') {
      const d = document.createElement('details'), sm = document.createElement('summary'), skey = 'kao-units-fold-recipe-' + el.textContent
      d.className = 'sec'; sm.appendChild(el); d.appendChild(sm); box.appendChild(d); sec = d
      let closed = false; try { closed = localStorage.getItem(skey) === '0' } catch (_) { /* */ }
      d.open = !closed; d.addEventListener('toggle', () => { try { localStorage.setItem(skey, d.open ? '1' : '0') } catch (_) { /* */ } })
    } else if (sec) sec.appendChild(el)
  }
}
function buildRecipe(box: HTMLElement) {
  box.innerHTML = ''
  const id = sel, u = T.units[id], du = DEFAULT.units[id] as UnitRow | undefined
  // --- who
  h(box, 'Unit')
  text(box, 'Name', () => u.name, v => {
    // a new unit's call-in names follow its name until you change them yourself
    const sp = T.specials[id], short = (n: string) => n.split(' ')[0].slice(0, 9)
    if (isNew(id) && sp) { if (sp.label === u.name) sp.label = v; if (sp.short === short(u.name) || /^New \d+$/.test(sp.short)) sp.short = short(v) }
    u.name = v
  }, () => { buildRoster(); buildEditor(); buildFoes() })
  select(box, 'Body (sculpt and map icon)', BODIES, () => u.body, v => {
    const wasTank = u.body === 'tank'; u.body = v as Body; u.armor = v === 'tank' ? 'armor' : 'soft'
    if (v === 'tank') { delete u.carry } else if (!u.carry) u.carry = 'rifle'
    if (wasTank !== (v === 'tank')) u.size = v === 'tank' ? 16 : 5
    fitKit(id); buildEditor(); newFight()
  })
  if (u.body !== 'tank') {
    select(box, 'Weapon', HANDS, () => handOf(id) ?? 'rifle', v => { u.carry = v as Hand; fitKit(id); buildEditor(); newFight() })
  }
  for (const [f, label, min, max, step] of UFIELDS) slider(box, label, () => u[f] as number, v => { (u as Obj)[f] = v }, min, max, step, du?.[f] as number | undefined)
  check(box, 'Throws grenades at tanks that come close', () => !!u.grenades, v => { if (v) u.grenades = true; else delete u.grenades })
  check(box, 'Engineer: does map jobs (blow bridges and buildings, open gates, rebuild bridges, clear mines)', () => !!u.engineer, v => { if (v) u.engineer = true; else delete u.engineer })

  // --- weapon
  const W = T.weapons[u.weapon], shared = carriers(u.weapon).filter(k => k !== id)
  h(box, 'Weapon', shared.length ? `Also carried by ${shared.map(s => nameOf(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')).join(', ')}: changes here change theirs too.` : '')
  const opts: [string, string][] = Object.keys(T.weapons).map(w => [w, weaponName(w)])
  opts.push(['+new', '+ Its own new weapon'])
  select(box, 'Carries', opts, () => u.weapon, v => {
    const was = u.weapon
    if (v === '+new') { let w = `${id}Gun`, i = 2; while (w in T.weapons) w = `${id}Gun${i++}`; T.weapons[w] = JSON.parse(JSON.stringify(W)); u.weapon = w }
    else u.weapon = v
    // a new weapon that nobody carries any more goes away
    if (!(was in DEFAULT.weapons) && !carriers(was).length) delete T.weapons[was]
    buildEditor(); newFight()
  })
  select(box, 'How it fires', FAMILIES, () => W.fires, v => {
    // fill in the numbers the new family uses from the game's weapon of that family
    const base = DEFAULT.weapons[FAMILY_BASE[v as Family]]
    W.fires = v as Family
    for (const [f, , , , , fams] of WFIELDS) if (fams.includes(W.fires) && (W as Obj)[f] == null) (W as Obj)[f] = (base as Obj)[f]
    if (base.setup && W.setup == null) W.setup = true
    buildEditor(); newFight()
  })
  const dw = DEFAULT.weapons[u.weapon] as Obj | undefined
  for (const [f, label, min, max, step, fams] of WFIELDS) if (fams.includes(W.fires)) slider(box, label, () => (W as Obj)[f] ?? 0, v => { (W as Obj)[f] = v }, min, max, step, dw?.[f])
  buildBehaviour(box, W)
  if (W.fires !== 'flame') check(box, 'Stops to fire, even when attacking', () => !!W.setup, v => { if (v) W.setup = true; else delete W.setup })

  // --- call-in
  if (id === 'rifle') {
    h(box, 'Call-in', 'Rifle squads arrive on their own at a command post, like every squad. Which missions start with them is set per map, on the ' + labLink('Map lab', 'maps') + '’s Rules tab.')
    const R = STATS.riflemen, D = (f: string) => RIFLE_DEFAULT[`riflemen.${f}`] as number
    text(box, 'Button name', () => R.short, v => { R.short = v })
    text(box, 'Squad name', () => R.label, v => { R.label = v })
    text(box, 'Hint on the button', () => R.beats, v => { R.beats = v })
    slider(box, 'Men per call', () => R.squadSize, v => { R.squadSize = v }, 1, 24, 1, D('squadSize'))
    slider(box, 'Cost from the reserves', () => R.cost, v => { R.cost = v }, 1, 12, 1, D('cost'))
    slider(box, 'Wait after a call (s)', () => R.cooldown, v => { R.cooldown = v }, 5, 180, 1, D('cooldown'))
    slider(box, 'First ready after (s)', () => R.firstReady, v => { R.firstReady = v }, 0, 180, 1, D('firstReady'))
  } else {
    const sp = T.specials[id]
    h(box, 'Call-in', sp ? 'Which missions offer it is set per map, on the ' + labLink('Map lab', 'maps') + '’s Rules tab.' : 'This unit only shows up where a mission puts it (olive garrisons, paratroopers).')
    if (sp) {
      text(box, 'Button name', () => sp.short, v => { sp.short = v })
      text(box, 'Squad name', () => sp.label, v => { sp.label = v })
      text(box, 'Hint on the button', () => sp.beats, v => { sp.beats = v })
      const ds = DEFAULT.specials[id] as SpecialRow | undefined
      slider(box, 'Men per call', () => sp.men.length, v => { sp.men = Array(v).fill(id) }, 1, 16, 1, ds?.men.length)
      slider(box, 'Cost from the reserves', () => sp.cost, v => { sp.cost = v }, 1, 12, 1, ds?.cost)
      slider(box, 'Wait after a call (s)', () => sp.cooldown, v => { sp.cooldown = v }, 5, 180, 1, ds?.cooldown)
      slider(box, 'First ready after (s)', () => sp.firstReady, v => { sp.firstReady = v }, 0, 180, 1, ds?.firstReady)
      // strong against: the test bot calls this squad when it sees these
      const sa = document.createElement('div'); sa.className = 'srow picks'
      sa.innerHTML = '<span class="sl">Strong against (the test bot calls it when it sees these)</span>'
      for (const k of Object.keys(T.units)) {
        const lb = document.createElement('label'), cb = document.createElement('input')
        cb.type = 'checkbox'; cb.checked = !!sp.counters?.includes(k); lb.className = 'pick'
        cb.addEventListener('change', () => {
          const now = (sp.counters ?? []).filter(x => x !== k), all = cb.checked ? [...now, k] : now
          if (all.length) sp.counters = Object.keys(T.units).filter(x => all.includes(x)); else delete sp.counters
          changed()
        })
        lb.append(cb, ' ' + nameOf(k)); sa.appendChild(lb)
      }
      box.appendChild(sa)
    }
  }

  // --- its own words
  h(box, 'Words', 'What the radio and the map say about this unit. Leave a box empty to say nothing (the plural falls back to the name with an s).')
  const word = (label: string, o: Obj, f: string) => text(box, label, () => o[f] ?? '', v => { if (v) o[f] = v; else delete o[f] }, undefined, true)
  word('Plural, on the radio (machine guns)', u, 'plural')
  word('Enemy one spotted: HQ says ({s} = sector)', u, 'spotted')
  word('Enemy one spotted: word on the map', u, 'callout')
  if (u.body === 'tank') word('One of yours lost: HQ says', u, 'lost')
  if (T.specials[id]) word('Squad arrives: first words', T.specials[id], 'arrive')
  if (isNew(id)) {
    const del = document.createElement('button'); del.type = 'button'; del.className = 'danger'; del.textContent = 'Delete this unit'
    del.addEventListener('click', () => {
      const w = u.weapon
      delete T.units[id]; delete T.specials[id]; dropKit(id)
      if (!(w in DEFAULT.weapons) && !carriers(w).length) delete T.weapons[w]
      pick('rifle')
    })
    box.appendChild(del)
  } else { const p = document.createElement('p'); p.className = 'note'; p.textContent = id === 'rifle' ? '' : 'Game units can’t be deleted: missions use them for olive too.'; box.appendChild(p) }
}

function buildRules(box: HTMLElement) {
  box.innerHTML = ''
  const p = document.createElement('p'); p.className = 'note'; p.textContent = 'Numbers every unit shares. Try them in the Test fight under the fight.'; box.appendChild(p)
  for (const g of RULE_GROUPS) {
    h(box, g.title, g.note)
    for (const [k, label] of g.rows) {
      const def = RULE_DEFAULT[k]
      if (typeof def === 'boolean') { check(box, label, () => !!ruleGet(k), v => ruleSet(k, v)); continue }
      const R = RULE_RANGE[k] ?? ruleRange(def, k.split('.').pop()!)
      slider(box, label, () => ruleGet(k), v => ruleSet(k, v), R.min, R.max, R.step, def)
    }
  }
}

// ---------------- how a weapon behaves (STATS.families, with this weapon's own overrides) ----------------
type BKey = keyof Behaviour
const BENUMS: [BKey, string, [string, string][]][] = [
  ['travel', 'How a shot travels', [['instant', 'Lands at once'], ['rocket', 'Rocket that flies and blasts'], ['cone', 'Flame cone (never misses, ignores cover)']]],
  ['sound', 'Tracer and sound', [['rifle', 'Rifle crack'], ['mg', 'Machine-gun rattle'], ['cannon', 'Cannon boom']]],
  ['callsAs', 'Others treat it as', [['none', 'Nothing'], ['mg', 'Machine gun'], ['bazooka', 'Bazooka'], ['flame', 'Flamethrower']]],
]
const BCHECKS: [BKey, string][] = [
  ['blast', 'Blasts where it lands'], ['strays', 'Misses keep flying and can hit the next enemy'], ['pins', 'Its squad pins enemies down'],
  ['charges', 'Its squad charges straight in'], ['hitsHeli', 'Shoots at gunships'], ['huntsCargo', 'Olive carriers hunt supply trucks first'],
]
const BNUMS: [BKey, string, number, number, number][] = [
  ['sightReach', 'Sees targets this many times its range (above 1 it walks up to them)', 1, 3, 0.05],
  ['bandMin', 'Fights from at least (px, 0 = standard)', 0, 300, 5], ['bandMax', 'Fights from at most (px, 0 = standard)', 0, 400, 5],
  ['bandArmorMin', 'Against tanks: at least (px)', 0, 300, 5], ['bandArmorMax', 'Against tanks: at most (px)', 0, 400, 5],
  ['likeSoft', 'Wants men (negative = more)', -400, 400, 5], ['likeArmor', 'Wants tanks', -400, 400, 5],
  ['likeVsMG', 'Wants machine gunners', -400, 400, 5], ['likeVsBazooka', 'Wants bazooka men', -400, 400, 5],
]
function buildBehaviour(box: HTMLElement, W: Weapon) {
  h(box, 'How it behaves', 'Starts from the family above. Anything you change here belongs to this weapon alone.')
  const base = T.families[W.fires]
  const get = (k: BKey) => ({ ...base, ...W.behave })[k]
  const put = (k: BKey, v: unknown) => {
    const b: Obj = { ...(W.behave ?? {}) }
    if (v === base[k]) delete b[k]; else b[k] = v
    if (Object.keys(b).length) W.behave = b; else delete W.behave
  }
  for (const [k, label, opts] of BENUMS) select(box, label, opts, () => String(get(k)), v => put(k, v))
  for (const [k, label] of BCHECKS) check(box, label, () => !!get(k), v => put(k, v))
  for (const [k, label, min, max, step] of BNUMS) slider(box, label, () => get(k) as number, v => put(k, v), min, max, step, base[k] as number)
  if (W.behave) { const r = document.createElement('button'); r.type = 'button'; r.textContent = 'Back to the family’s settings'; r.addEventListener('click', () => { delete W.behave; buildEditor(); newFight() }); box.appendChild(r) }
}

// ---------------- fights ----------------
const W0 = 640, H0 = 380, LIMIT = 150
const duelGround = () => arena({ w: W0, h: H0 })
// a unit fights as the squad it is called in as (or two of it), against each call-in squad and a rifle squad
const squadOf = (id: string) => T.specials[id]?.men.slice() ?? [id, id]
function foes(): [string, string, string[]][] {
  const out: [string, string, string[]][] = [['rifle', 'Rifle squad (4)', ['rifle', 'rifle', 'rifle', 'rifle']]]
  for (const k of Object.keys(T.specials)) out.push([k, T.specials[k].label, squadOf(k)])
  return out
}
let foe = 'rifle'
function buildFoes() {
  const s = $('foe') as HTMLSelectElement; s.innerHTML = ''
  for (const [k, l] of foes()) { const o = document.createElement('option'); o.value = k; o.textContent = `vs ${l}`; o.selected = k === foe; s.appendChild(o) }
  if (!foes().some(([k]) => k === foe)) { foe = 'rifle'; s.value = 'rifle' }
}
$('foe').addEventListener('change', e => { foe = (e.target as HTMLSelectElement).value; newFight() })
function setup(mine: string[], theirs: string[], seed: number, swap: boolean, live = false) {
  const sim = new Sim(duelGround(), { seed, events: live, noRifles: true, noAuto: true })
  const col = (n: number, x: number) => Array.from({ length: n }, (_, i) => ({ x, y: H0 / 2 + (i - (n - 1) / 2) * 40 }))
  const [ls, rs]: Side[] = swap ? ['olive', 'khaki'] : ['khaki', 'olive']
  const left = swap ? theirs : mine, right = swap ? mine : theirs
  const A = sim.makeSquad(ls, ls === 'khaki' ? 'special' : 'olive', 'Left', 'A', col(left.length, 90), left, ls === 'olive' ? { ai: 'assault' } : {})
  const B = sim.makeSquad(rs, rs === 'khaki' ? 'special' : 'olive', 'Right', 'B', col(right.length, 550), right, rs === 'olive' ? { ai: 'assault' } : {})
  sim.issue(A, 'attack', 550, H0 / 2, true); sim.issue(B, 'attack', 90, H0 / 2, true)
  return sim
}

// ---------------- test fight: any two armies, powers to drop, 20 fights at once ----------------
const FIGHT_STORE = 'kao-units-lab-fight'
let armies: { khaki: Army; olive: Army } = { khaki: { mg: 2 }, olive: { bazooka: 2 } }, scene = plainScene(), testMode = false
try { const f = JSON.parse(localStorage.getItem(FIGHT_STORE) || 'null'); if (f?.armies) armies = f.armies; if (f?.scene) scene = readScene(f.scene); else if (f?.dug) scene.olive = { ...scene.olive, order: 'hold', cover: 'bags' }; if (f?.test) testMode = true } catch (_) { /* */ }
const saveFight = () => { try { localStorage.setItem(FIGHT_STORE, JSON.stringify({ armies, scene, test: testMode })) } catch (_) { /* */ } }
const PRESETS: { label: string; k: Army; o: Army }[] = [
  { label: 'MG vs bazookas', k: { mg: 2 }, o: { bazooka: 2 } },
  { label: 'Bazookas vs tank', k: { bazooka: 2 }, o: { tank: 1 } },
  { label: 'Tank vs MG', k: { tank: 1 }, o: { mg: 2 } },
  { label: 'Grunts vs tank', k: { rifle: 6 }, o: { tank: 1 } },
  { label: 'Squad vs squad', k: { rifle: 6 }, o: { rifle: 6 } },
]
function buildArmies() {
  const box = $('armies'); box.innerHTML = '<span></span><b class="k">Khaki</b><b class="o">Olive</b>'
  for (const k of Object.keys(T.units)) {
    const name = document.createElement('span'); name.textContent = nameOf(k); box.appendChild(name)
    for (const side of ['khaki', 'olive'] as const) {
      const n = armies[side][k] ?? 0, cell = document.createElement('span'); cell.className = 'count'
      cell.innerHTML = `<button type="button">−</button><b>${n}</b><button type="button">+</button>`
      const [minus, plus] = cell.querySelectorAll('button')
      minus.setAttribute('aria-label', `Fewer ${side} ${nameOf(k)}`); plus.setAttribute('aria-label', `More ${side} ${nameOf(k)}`)
      minus.addEventListener('click', () => { armies[side][k] = Math.max(0, n - 1); fightChanged() })
      plus.addEventListener('click', () => { armies[side][k] = Math.min(10, n + 1); fightChanged() })
      box.appendChild(cell)
    }
  }
}
const fightChanged = () => { buildArmies(); saveFight(); clearResults(); newFight() }
const presetBox = $('presets') as HTMLSelectElement
presetBox.add(new Option('Quick matchup…', ''))
PRESETS.forEach((p, i) => presetBox.add(new Option(p.label, String(i))))
presetBox.addEventListener('change', () => { const p = PRESETS[Number(presetBox.value)]; presetBox.value = ''; if (p) { armies = { khaki: { ...p.k }, olive: { ...p.o } }; fightChanged() } })

// the scene: each army's half of it, side by side, then what both share
const SETS: [keyof Stand, string, Record<string, string>][] = [['order', 'Orders', ORDERS], ['cover', 'Cover', COVERS], ['ground', 'Standing on', GROUNDS], ['front', 'In front of them', FRONTS]]
const GAP_NAMES: Record<keyof typeof GAPS, string> = { close: 'Close', normal: 'Normal', far: 'Far' }
const sceneChanged = () => { buildScene(); saveFight(); clearResults(); newFight() }
function buildScene() {
  const box = $('scene'); box.innerHTML = '<button type="button" id="plain">Clear</button><b class="k">Khaki</b><b class="o">Olive</b>'
  const pick = (label: string, list: Record<string, string>, get: string, plain: string, set: (v: string) => void) => {
    const s = document.createElement('select'); s.setAttribute('aria-label', label); s.classList.toggle('changed', get !== plain)
    for (const [v, l] of Object.entries(list)) { const o = document.createElement('option'); o.value = v; o.textContent = l; o.selected = v === get; s.appendChild(o) }
    s.addEventListener('change', () => { set(s.value); sceneChanged(); [...box.querySelectorAll('select')].find(q => q.getAttribute('aria-label') === label)?.focus() })
    box.appendChild(s)
  }
  const name = (t: string) => { const e = document.createElement('span'); e.textContent = t; box.appendChild(e) }
  const none = plainScene()
  for (const [k, label, list] of SETS) {
    name(label)
    for (const side of ['khaki', 'olive'] as const) pick(`${side === 'khaki' ? 'Khaki' : 'Olive'}: ${label.toLowerCase()}`, list, scene[side][k], none[side][k], v => { (scene[side] as Obj)[k] = v })
  }
  name('Distance, map'); pick('Distance apart', GAP_NAMES, scene.gap, none.gap, v => { scene.gap = v as Scene['gap'] }); pick('Map', BIOME_NAMES, scene.biome, none.biome, v => { scene.biome = v as Scene['biome'] })
  const clear = $('plain') as HTMLButtonElement
  clear.disabled = JSON.stringify(scene) === JSON.stringify(none)
  clear.addEventListener('click', () => { scene = plainScene(); sceneChanged() })
}
buildScene()

// the box under the fight: this unit's Matchups, or the Test fight
function setMode(test: boolean) { testMode = test; saveFight(); showBench(); newFight() }
$('mt-match').addEventListener('click', () => setMode(false))
$('mt-test').addEventListener('click', () => setMode(true))
function showBench() {
  const oneUnit = sel !== ARMY && sel !== RULES
  $('mt-match').setAttribute('aria-selected', String(!testMode)); $('mt-test').setAttribute('aria-selected', String(testMode))
  $('matchpane').hidden = testMode; $('testpane').hidden = !testMode
  $('match').hidden = testMode || !oneUnit; $('run').hidden = $('presets').hidden = !testMode
  $('mnote').textContent = testMode ? 'Any two armies, each with its own orders, cover and ground.'
    : oneUnit ? '10 fights against each call-in squad and a rifle squad. Win rate for your unit.' : 'Matchups are for one unit: pick it on the left.'
  $('speed').hidden = !testMode
  layout()
}
/** A test fight takes the whole middle of the page. The figures come back over it while you change looks. */
function layout() { document.body.classList.toggle('testwide', testMode && sel !== ARMY && (sel === RULES || pane === 'recipe')) }

const cv = $('arena') as HTMLCanvasElement
const rend = new Renderer(cv); rend.hud = false; rend.forceFigures = true
let sim: Sim, overAt = 0, speed = 1, startK = false, startO = false
// the Army look's fight: every game soldier and a tank on each side
function armyFight() {
  const s = new Sim(duelGround(), { seed: (Math.random() * 1e9) | 0, events: true, noRifles: true, noAuto: true })
  const line = (n: number, x: number) => Array.from({ length: n }, (_, i) => ({ x, y: 190 + (i - (n - 1) / 2) * 34 }))
  const team = ['rifle', 'rifle', 'rifle', 'mg', 'bazooka', 'flame']
  const A = s.makeSquad('khaki', 'special', 'Lab A', 'A', line(team.length, 90), team)
  const B = s.makeSquad('olive', 'olive', 'Lab B', 'B', line(team.length, 550), team, { ai: 'assault' })
  const TA = s.makeSquad('khaki', 'special', 'Lab T', 'T', [{ x: 60, y: 80 }], ['tank'])
  const TB = s.makeSquad('olive', 'olive', 'Lab U', 'U', [{ x: 580, y: 300 }], ['tank'], { ai: 'assault' })
  s.issue(A, 'attack', 470, 190, true); s.issue(B, 'attack', 170, 190, true)
  s.issue(TA, 'attack', 500, 300, true); s.issue(TB, 'attack', 140, 80, true)
  return s
}
const fitFight = () => { rend.view.zoom = 1; rend.centerOn(sim.W / 2, sim.H / 2) }
function newFight() {
  buildFoes()
  const army = sel === ARMY
  $('foe').hidden = army || testMode
  if (testMode) {
    sim = testFight(armies, scene, { seed: (Math.random() * 1e9) | 0, live: true }); sim.cp = 1e9
    startK = sim.units.some(u => u.side === 'khaki'); startO = sim.units.some(u => u.side === 'olive')
    $('stagetag').textContent = 'Test fight: khaki vs olive'
  } else if (army) {
    sim = armyFight(); $('stagetag').textContent = 'Every soldier, khaki vs olive'
  } else {
    sim = setup(squadOf(sel), foes().find(([k]) => k === foe)![2], (Math.random() * 1e9) | 0, false, true)
    $('stagetag').textContent = `${nameOf(sel)} (khaki) vs ${foes().find(([k]) => k === foe)![1]} (olive)`
  }
  rend.reveal = testMode // a test fight shows both armies, with no fog: you set them up
  rend.setSim(sim); fitFight(); overAt = 0
  $('verdict').textContent = ''
}
$('again').addEventListener('click', newFight)
$('speed').addEventListener('click', () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; $('speed').textContent = `${speed}x` })
new ResizeObserver(() => { rend.resize(); fitFight() }).observe(cv)

// matchups: 10 fights against each opponent, half of them with the ends of the map swapped
$('match').addEventListener('click', () => {
  const my = ++running, btn = $('match') as HTMLButtonElement, out = $('matchups'); btn.disabled = true; out.innerHTML = ''
  const list = foes(), N = 10, mine = squadOf(sel); let fi = 0
  const step = () => {
    if (my !== running) return
    const [, label, theirs] = list[fi]; let win = 0, lose = 0
    for (let i = 0; i < N; i++) {
      const swap = i % 2 === 1, s = setup(mine, theirs, 2000 + i * 7919, swap)
      while (!s.over && s.t < LIMIT) s.tick()
      if (s.over) { if (s.over.result === 'win') win++; else lose++ } // your unit is always khaki; swap only changes which end it starts at
    }
    const row = document.createElement('div'); row.className = 'mrow'
    const pct = Math.round((win / N) * 100)
    row.innerHTML = `<span></span><span class="bar"><i style="width:${pct}%"></i></span><b>${pct}%</b>`
    row.querySelector('span')!.textContent = `vs ${label}`
    row.title = `${win} won, ${lose} lost, ${N - win - lose} ran out the clock`
    out.appendChild(row)
    fi++; btn.textContent = `Fighting ${fi} of ${list.length}…`
    if (fi < list.length) setTimeout(step, 0)
    else { btn.disabled = false; btn.textContent = 'Run matchups' }
  }
  setTimeout(step, 0)
})

// test fights: 20 at once, half of them with the ends of the map swapped so neither colour gets the better start
let testRun = 0
function clearResults() { $('results').hidden = true; $('res-none').hidden = false; testRun++ }
$('run').addEventListener('click', () => {
  const N = 20, my = ++testRun, res = { k: 0, o: 0, d: 0, t: 0, kLeft: 0, oLeft: 0 }
  const btn = $('run') as HTMLButtonElement; btn.disabled = true
  const k0 = menOf(armies.khaki).length, o0 = menOf(armies.olive).length
  let i = 0, s: Sim | null = null
  const step = () => {
    if (my !== testRun) { btn.disabled = false; btn.textContent = 'Run 20 fights'; return }
    const swap = i % 2 === 1
    const f = (s ??= testFight(armies, scene, { seed: 1000 + i * 7919, swap }))
    // a few milliseconds at a time, so the fight on screen keeps moving
    const t0 = performance.now()
    while (!f.over && f.t < LIMIT && performance.now() - t0 < 8) f.tick()
    if (!f.over && f.t < LIMIT) { setTimeout(step, 0); return }
    const kSide: Side = swap ? 'olive' : 'khaki', oSide: Side = swap ? 'khaki' : 'olive'
    const alive = (side: Side) => f.units.filter(u => u.alive && u.side === side).length
    if (!f.over) res.d++
    else if ((f.over.result === 'win') !== swap) { res.k++; res.t += f.t } else { res.o++; res.t += f.t }
    res.kLeft += alive(kSide); res.oLeft += alive(oSide)
    i++; s = null; btn.textContent = `Fighting ${i} of ${N}…`
    if (i < N) setTimeout(step, 0)
    else { btn.disabled = false; btn.textContent = 'Run 20 fights'; showResults(res, N, k0, o0) }
  }
  setTimeout(step, 0)
})
function showResults(r: { k: number; o: number; d: number; t: number; kLeft: number; oLeft: number }, N: number, k0: number, o0: number) {
  const pct = (n: number) => Math.round((n / N) * 100)
  $('bar-k').style.flexGrow = String(r.k); $('bar-d').style.flexGrow = String(r.d); $('bar-o').style.flexGrow = String(r.o)
  $('bar-k').textContent = pct(r.k) >= 25 ? `Khaki ${pct(r.k)}%` : ''; $('bar-d').textContent = pct(r.d) >= 25 ? `Draw ${pct(r.d)}%` : ''; $('bar-o').textContent = pct(r.o) >= 25 ? `Olive ${pct(r.o)}%` : ''
  const won = r.k + r.o
  $('res-text').textContent = [
    `Khaki won ${r.k}, olive ${r.o}${r.d ? `, ${r.d} ran out the clock` : ''}.`,
    won ? `A fight lasts ${Math.round(r.t / won)} s on average.` : '',
    `Khaki keeps ${(r.kLeft / N).toFixed(1)} of ${k0} alive, olive ${(r.oLeft / N).toFixed(1)} of ${o0}.`,
  ].filter(Boolean).join(' ')
  $('results').hidden = false; $('res-none').hidden = true
}

// powers: tap one, then tap the fight. Their numbers and looks are tuned in the powers lab.
const POWER_NAME: [PowerId | 'mortar', string][] = [...(['arty', 'air', 'heli', 'napalm', 'smoke', 'uav', 'para', 'supply'] as PowerId[]).map(k => [k, POWERS_LOOK[k].name] as [PowerId, string]), ['mortar', 'Olive mortars']]
let armed: PowerId | 'mortar' | null = null, soundOn = false
function sound(kind: string, x?: number, _y?: number, r?: number) { if (soundOn && testMode) sfx(kind, x == null ? 1 : 0.8, r) }
function arm(p: PowerId | 'mortar' | null) {
  armed = armed === p ? null : p
  document.querySelectorAll<HTMLElement>('#powers button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === armed)))
  $('ptip').textContent = armed ? `Tap the fight to drop ${POWER_NAME.find(([k]) => k === armed)![1].toLowerCase()}` : ''
  cv.style.cursor = armed ? 'crosshair' : ''
}
for (const [k, label] of POWER_NAME) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.p = k; b.textContent = label; b.setAttribute('aria-pressed', 'false')
  b.addEventListener('click', () => arm(k)); $('powers').appendChild(b)
}
$('sound').addEventListener('click', () => { soundOn = !soundOn; if (soundOn) audioInit(); $('sound').textContent = soundOn ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(soundOn)) })
cv.addEventListener('click', e => {
  if (!armed || !testMode) return
  audioInit()
  const r = cv.getBoundingClientRect(), v = rend.view, x = (e.clientX - r.left - v.ox) / v.sc, y = (e.clientY - r.top - v.oy) / v.sc
  if (armed === 'mortar') { for (let j = 0; j < 5; j++) sim.shells.push({ x: x + sim.R(-80, 80), y: y + sim.R(-70, 70), land: sim.t + 1.5 + j * 1.6 }) }
  else { sim.powerReadyAt[armed] = 0; sim.cp = 1e9; sim.callPower(armed, { x, y }) } // no cooldowns or costs in the lab
  arm(null)
})

function verdict(s: Sim) {
  const k = s.units.filter(u => u.alive && u.side === 'khaki').length, o = s.units.filter(u => u.alive && u.side === 'olive').length
  if (testMode) {
    if (startK && startO && (!k || !o)) return `${o ? 'Olive' : 'Khaki'} wins in ${Math.round(s.t)} s, ${o || k} left standing`
    if ((startK && !k) || (startO && !o)) return `Everyone's down after ${Math.round(s.t)} s`
    return ''
  }
  if (!k || !o) return `${o ? 'Olive' : 'Khaki'} wins in ${Math.round(s.t)} s, ${o || k} left standing`
  return ''
}
let last = performance.now(), acc = 0
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (sel === GEAR_ID) {
    drawGearEditor($('gearedit') as HTMLCanvasElement); drawGearPreview($('gearprev') as HTMLCanvasElement, now / 1000); $('geartag').textContent = gearTag(); $('gearprevtag').textContent = gearPrevTag()
    requestAnimationFrame(frame); return
  }
  if (!document.hidden) { acc += dt * (testMode ? speed : 1); let n = 0; while (acc >= DT && n < 40) { if (!sim.over) sim.tick(DT); acc -= DT; n++ } if (n >= 40) acc = 0 }
  for (const ev of sim.drainEvents()) if (ev.e !== 'radio' && ev.e !== 'banner' && ev.e !== 'end') rend.apply(ev, sound)
  rend.step(dt); rend.render({ squads: [], all: false }, null)
  // a duel starts over a few seconds after it ends; a test fight stays up for more powers
  if (!overAt) { const v = verdict(sim); if (v) { overAt = now; $('verdict').textContent = v } } else if (!testMode && now - overAt > 4000) newFight()
  drawSheet($('sheet') as HTMLCanvasElement, sel === RULES ? ARMY : sel, now / 1000)
  $('sheettag').textContent = sel === ARMY || sel === RULES ? 'Poses · right · left · toward · away' : bodyOf(sel) === 'tank' ? `${nameOf(sel)} · turning` : posing.on ? `${nameOf(sel)} · drag to pose` : nameOf(sel)
  refreshPosing()
  requestAnimationFrame(frame)
}

// ---------------- copy / reset ----------------
/** The same changes as Copy settings, as edits for Send to game. */
function edits(): Edit[] {
  const out: Edit[] = [], d = diff(), stats = 'src/data/stats.ts', look = 'src/data/look.ts'
  for (const t of ['units', 'weapons', 'specials']) for (const [k, row] of Object.entries((d[t] ?? {}) as Obj)) {
    if (row.new) { const { new: _, ...whole } = row; out.push({ file: stats, path: ['STATS', t, k], value: whole }) }
    else for (const [f, value] of Object.entries(row)) out.push({ file: stats, path: ['STATS', t, k, f], value })
  }
  // looks: own, parts and icons go whole; a new soldier type gets a full kit({ ... })
  const walk = (o: Obj, path: string[]) => {
    for (const [k, v] of Object.entries(o)) {
      const p = [...path, k]
      if (v?.new) { const { new: _, ...whole } = v; out.push({ file: look, path: p, value: whole, wrap: 'kit' }) }
      else if (v && typeof v === 'object' && !Array.isArray(v) && !['own', 'parts', 'icons'].includes(k)) walk(v, p)
      else out.push({ file: look, path: p, value: v })
    }
  }
  walk(lookDiff(), ['LOOK'])
  out.push(...keyEdits(stats, 'STATS', { ...rulesDiff(), ...rifleDiff() }))
  out.push(...gearEdits())
  return out
}
wireSend('units', 'Unit lab', edits)
$('copy').addEventListener('click', async () => {
  const look = lookDiff(), rules = rulesDiff(), rifles = rifleDiff(), all = { ...diff(), ...(Object.keys(rifles).length ? { riflemen: rifles } : {}), ...(Object.keys(look).length ? { look } : {}), ...(Object.keys(rules).length ? { rules } : {}), ...(gearCount() ? { gear: gearDiff() } : {}) }
  const text = 'Unit lab (changes from the game):\n' + JSON.stringify(all, null, 2)
  await copySettings(text)
})
$('reset').addEventListener('click', () => { reset(); resetLook(); resetRules(); resetGear(); foe = 'rifle'; pick('rifle'); changed(true); $('copied').textContent = '' })
$('shuffle').addEventListener('click', () => newShades())

pick('rifle')
requestAnimationFrame(frame)
guardSliders()
attachPosing($('sheet') as HTMLCanvasElement, () => changed())
mountGear($('gearlist'), $('geartag'))
attachGearEditor($('gearedit') as HTMLCanvasElement, () => changed())
;(window as any).__units = { T, diff, lookDiff, rulesDiff, pick, setMode, get sim() { return sim }, handles: () => handlesOf($('sheet') as HTMLCanvasElement) }
