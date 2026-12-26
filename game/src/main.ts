// The browser game: wires the simulation to the screen, the controls and the sound.
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { gameList } from './ui/pack'
import { medalRoom } from './sim/medal-room'
import { soundtrack } from './sim/soundtrack'
import { intelFile, medalsMissing } from './sim/intel'
import { mountBlueprint, partsToSegments } from './render/blueprint'
import { BIOMES } from './data/biomes'
import { AUD, audioInit, cycleLevel, cycleMusic, LEV, MUS, musicAnalyser, musicFadeOut, musicDefeat, musicOutro, musicSting, musicStop, musicTheme, musicTick, musicTitle, radioAlarm, radioTag, radioVoice, sfx, toggleSound } from './audio/audio'
import { ACT_LABEL, LINES, speaker } from './data/lines'
import { applyUiText, ut, utHtml } from './data/ui-text'
import { mountScreenPic } from './ui/screen-pic'
import { hasEngineers, jobAt } from './sim/jobs'
import { canBreak, wallAt, wallMid } from './sim/siege'
import { powerText } from './data/powers'
import { rowOf, STATS, type PowerId, type SpecialId } from './data/stats'
import { allMissions } from './missions'
import { customMission } from './missions/custom'
import { checkedTime, codeOfId, codeTraits, codeText, dealCode, isSkirmishId, parseCode, skirmishBriefing, skirmishId, skirmishMap, SK_BIOMES, SK_SHOWN, SK_GOALS, SK_TIERS, type SkCode, type SkFilter } from './missions/skirmish'
import { SKIRMISH_CODES } from './data/skirmish-codes'
import { MAPS, type CustomMap } from './data/maps'
import { labMaps } from './data/maplab-save'
import type { MissionDef } from './missions/types'
import type { Lighting } from './render/light'
import { Renderer } from './render/renderer'
import { icon } from './ui/icons'
import { unitIconCanvas } from './ui/unit-icon'
import { HUD, type HudSettings } from './data/hud'
import { CHEAT_IDS, CHEAT_KIND, discoverCheat, parseCheat, type CheatId } from './data/cheats'
import { applyHud } from './ui/hud-apply'
import { fingersOf, otherLevel, stepLevel, twoFingers } from './ui/zoom-levels'
import { stillPicked, isDoubleTap, isSecondTap, sameType, sweepRadius, sweptSquads } from './ui/sweep'
import { radioHome } from './ui/map-tags'
import { radioIcon } from './ui/radio-icons'
import { RadioFeed, radioKind, type Heard, type RadioIn } from './ui/radio-feed'
import { Tips } from './ui/tips'
import { RADIO } from './data/sounds'
import { clamp, dist } from './sim/geom'
import { fmtT, reportData } from './sim/report'
import { centroid, DT, Sim } from './sim/sim'
import { keepRecent, makeReplay, orders, Player, type Replay } from './sim/replay'
import { battleCode, importBattle, keepTheater, readBattleCode, theaterList, theaterRows } from './sim/theater'
import type { Squad, Unit } from './sim/types'
import { sectorName } from './sim/sectors'
import { BRIEFINGS, CAMPAIGNS } from './data/briefings'
import { campaignState, finaleId, isWon, chapterUnlocks, newlyOpened, skirmishUnlocks } from './sim/campaign'
import { ENDING } from './data/ending'
import { endingStill, runEnding } from './ui/ending'
import { applyProgress, clearProgress, exportCode, parseCode as parseBackup } from './sim/progress-code'
import { briefingFor, drawBriefMap } from './ui/dossier'
import { applyTitleLook, paintTitleScene, setTitleSettings, stopTitleScene, titleSettings } from './ui/title'
import { filmStill, playCinematic, skipCinematic, cinematicPlaying, holdCinematic, stopCinematic } from './ui/cinematic'
import { CINEMATICS, type Cinematic } from './data/cinematics'
import { LOSS } from './data/loss'
import { LOSS_ACTS } from './data/loss-acts'
import { FILMS_KEY, filmList, keepLoss, lostGrounds } from './sim/films'
import './ui/dossier.css'
import './ui/panels.css'
import './ui/buttons.css'
import { applyTheme } from './ui/theme-css'
import { THEME } from './data/theme'
import { CHARITY, charityLink, type CharitySettings } from './data/charity'
import { makeGuard } from './ui/glitch'

const $ = (id: string) => document.getElementById(id)!
const touchUI = window.matchMedia?.('(pointer: coarse)').matches
/** Tap or click, whichever this device does. */
const tapWord = () => ut(touchUI ? 'device.tap' : 'device.click')
const capFirst = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const phoneQ = () => window.matchMedia('(max-width:820px)').matches
const cv = $('cv') as HTMLCanvasElement, mapwrap = $('mapwrap')
const SHARP = [{ dpr: 1, label: 'low' }, { dpr: 1.5, label: 'medium' }, { dpr: 2, label: 'high' }] as const
let sharpAt = 2 // index into SHARP: how many canvas pixels the map spends per screen pixel (Settings, saved on this device)
try { const old = localStorage.getItem('kao-sharp'), v = ({ sharp: 'high', fast: 'low' } as Record<string, string>)[old ?? ''] ?? old; const i = SHARP.findIndex(o => o.label === v); if (i >= 0) sharpAt = i } catch (_) { /* private mode */ }
// Lighting (Settings, saved on this device): full, simple (only what's painted into the ground, no cost per frame) or off
const LIGHTING: { mode: Lighting; word: 'pause.lightFull' | 'pause.lightSimple' | 'pause.lightOff' }[] = [{ mode: 'full', word: 'pause.lightFull' }, { mode: 'simple', word: 'pause.lightSimple' }, { mode: 'off', word: 'pause.lightOff' }]
let lightAt = 0
try { lightAt = Math.max(0, LIGHTING.findIndex(o => o.mode === localStorage.getItem('kao-lighting'))) } catch (_) { /* private mode */ }
// Cheat codes (Settings > Codes): the words switched on, kept on this device. Any code on = nothing saved for that battle.
let codes: CheatId[] = []
try { codes = (JSON.parse(localStorage.getItem('kao-codes') || '[]') as string[]).filter((c): c is CheatId => (CHEAT_IDS as readonly string[]).includes(c)) } catch (_) { /* private mode */ }
const saveCodes = () => { try { localStorage.setItem('kao-codes', JSON.stringify(codes)) } catch (_) { /* */ } }
/** BRASS opens every operation, skirmish setting, song and Intel file (the real medals stay as they are) */
const brass = () => codes.includes('BRASS')
/** code words given away by skirmish wins so far (each win gives one not found yet; see discoverCheat) */
let foundWords: string[] = []
try { foundWords = JSON.parse(localStorage.getItem('kao-codewords') || '[]') } catch (_) { /* private mode */ }
const rend = new Renderer(cv); rend.maxDpr = SHARP[sharpAt].dpr; rend.useLevels = true; rend.lighting = LIGHTING[lightAt].mode // two fixed zoom levels (src/ui/zoom-levels.ts)
// how the controls are laid out (src/data/hud.ts); the HUD lab swaps in its own copy live
let hud: HudSettings = HUD
applyHud(hud); rend.tagStyle = hud.map.squadTags
// The canvas itself is watched too: on phones the radio strip shares its box, so the canvas can change size when the box does not.
// (Missing that squashed the picture, and taps landed above the finger.)
// (and where the zoom button sits over the map, so the chips on its edge keep clear of them)
const zoomBox = () => { const b = document.querySelector('.mapctl')!.getBoundingClientRect(), c = cv.getBoundingClientRect(); rend.keepClear = b.width ? { x: b.x - c.x - 4, y: b.y - c.y - 4, w: b.width + 8, h: b.height + 8 } : null }
const mapSize = new ResizeObserver(() => { rend.resize(); zoomBox() }); mapSize.observe(mapwrap); mapSize.observe(cv); mapSize.observe(document.querySelector('.mapctl')!)

// From the map lab's "Play this" (/play/?maplab=sandbox): play the lab's version of that mission.
const labMap = new URLSearchParams(location.search).get('maplab')
if (labMap) try {
  const s = JSON.parse(localStorage.getItem('kao2-maplab') || 'null')
  // the lab's whole list of maps stands in for the game's
  const list = labMaps(s); if (list) MAPS.custom = list
  // the lab's briefing folders (commander's orders and pencil marks)
  if (s?.briefs && typeof s.briefs === 'object') Object.assign(BRIEFINGS, s.briefs)
} catch (_) { /* */ }
// From the campaign lab (/play/?campaignlab, shown in its phone frame): the lab's chapters stand in
// for the game's, and the map lab's drafts count as built so they can be tried in place.
const campLab = new URLSearchParams(location.search).has('campaignlab')
if (campLab) try {
  const list = labMaps(JSON.parse(localStorage.getItem('kao2-maplab') || 'null'))
  if (list) MAPS.custom = list
  const c = JSON.parse(localStorage.getItem('kao2-campaignlab') || 'null')
  if (Array.isArray(c?.chapters)) CAMPAIGNS.splice(0, CAMPAIGNS.length, ...c.chapters)
} catch (_) { /* */ }
const MISSIONS = allMissions()
/** Chapter numbers: I, II, III, IV, V... */
const roman = (n: number) => [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((o, [v, r]) => { while (n >= (v as number)) { o += r; n -= v as number } return o }, '')
// Playtest mode (/play/?playtest, the start page's Playtest link, and the map lab's Play this):
// every operation open, whatever the campaign progress says. Progress itself is untouched.
const playtest = new URLSearchParams(location.search).has('playtest') || !!labMap || (campLab && new URLSearchParams(location.search).has('open'))
const progress = () => campaignState(CAMPAIGNS, new Set(MISSIONS.map(m => m.id)), id => isWon(bestOf(id)), playtest || brass())
const missionById = (id: string) => (isSkirmishId(id) ? skirmishMission(codeOfId(id)) : MISSIONS.find(m => m.id === id))

// ---------------- skirmish: a random battle on a map made on the spot (src/missions/skirmish.ts) ----------------
/** the skirmish map being played (made from its battle code) */
let skMap: CustomMap | null = null, skMission: MissionDef | null = null
function skirmishMission(c: SkCode | null): MissionDef | undefined {
  if (!c) return undefined
  const m = skirmishMap(c)
  if (skMap?.id === m.id && skMission) return skMission
  // speed medals from the bot's own win on this map
  const t = checkedTime(SKIRMISH_CODES, c)
  if (t) m.medals.speed = [Math.round(t * 0.85 / 10) * 10, Math.round(t * 1.2 / 10) * 10]
  skMap = m; BRIEFINGS[m.id] = skirmishBriefing(m)
  skMission = customMission(m.id, () => [m])
  return skMission
}
const isSk = (M: MissionDef) => isSkirmishId(M.id)
const skLabel = (M: MissionDef) => { const c = codeOfId(M.id); return c ? ut('skirmish.label', { code: codeText(c) }) : ut('skirmish.labelPlain') }
let mission: MissionDef = (labMap && missionById(labMap)) || MISSIONS[0]
let sim: Sim | null = null
let running = false, paused = false, speedMul = 1
/** the battle being recorded for the map lab's Replays (see keepGame) */
let rec: { map: CustomMap; seed: number; powers: PowerId[]; kept: boolean } | null = null
/** theater (watching the battle just played back): see the theater section */
/** the battle just finished, as a replay (null before a battle ends) */
let lastGame: Replay | null = null
let theater: { play: Player; back: Sim | null; from: 'report' | 'menu'; acc: number; paused: boolean; seekTo: number | null; wasRunning: boolean } | null = null
let selected: Squad | null = null, allSel = false, group: Squad[] | null = null, armedPower: PowerId | null = null
const radio = new RadioFeed(() => hud.radio)
let banner: { until: number } | null = null

// The mission decides the powers (map lab Rules tab); the player is only shown them.
function loadPowers(M: MissionDef): PowerId[] { return M.standardPowers.slice() }
let loadout: PowerId[] = loadPowers(mission)

// ---------------- game lifecycle ----------------
// preview: the battle is only built to draw the briefing map, so it stays off the radio (Command's opening
// line and any chatter wait until Deploy, which builds the battle afresh).
function newGame(powers = loadout, preview = false) {
  keepGame(); if (theater) leaveTheater(false); lastGame = null
  const seed = (Math.random() * 1e9) | 0
  sim = new Sim(mission, { seed, powers })
  // every battle on a map is recorded (the orders only), so the map lab can play it back: see sim/replay.ts
  const map = MAPS.custom.find(c => c.id === mission.id) ?? (skMap?.id === mission.id ? skMap : undefined)
  rec = !preview && map ? { map, seed, powers: powers.slice(), kept: false } : null
  if (rec) sim.log = []
  if (codes.length) orders.cheat(sim, codes)
  rend.setSim(sim, true)
  selected = null; allSel = false; group = null; pickDied = false; armedPower = null; radio.clear(); tips.clear(); cancelSpot(); resetChips()
  buildCards(); buildCallIn(); drainEvents(preview); uiRadio(); ui()
}
function startGame(powers: PowerId[]) {
  ;['brief', 'qm', 'ms', 'end'].forEach(id => ($(id).hidden = true))
  newGame(powers); speedMul = 1; running = true; paused = false; audioInit(); musicTheme(mission.music); queueTip('select'); ui()
}

// ---------------- events from the sim ----------------
/** A line that made it onto the radio: its kind's sound (the alarm for a red line), then the voice. Folded or skipped chatter stays quiet. */
function speak(ev: RadioIn, heard: Heard) {
  if (heard === 'merged' || heard === 'skipped') return
  const kind = radioKind(ev), vol = heard === 'chat' && !ev.cmd ? RADIO.chatVolume : 1
  if (kind === 'alert') radioAlarm(); else if (kind) radioTag(kind, vol)
  radioVoice(ev.from, ev.text, ev.cmd, vol)
}
function play(kind: string, x?: number, y?: number, r?: number) { sfx(kind, x == null ? 1 : rend.onScreen(x, y!) ? 1 : 0.35, r) }
function drainEvents(quiet = false) {
  if (!sim) return
  for (const ev of sim.drainEvents()) {
    if (quiet && (ev.e === 'radio' || ev.e === 'radioDone')) continue
    if (ev.e === 'radio') {
      if (tips.holds(ev)) continue
      speak(ev, radio.hear(ev, sim.t))
      uiRadio()
    }
    else if (ev.e === 'radioDone') { radio.done(ev.key); uiRadio() }
    else if (ev.e === 'banner') showBanner(ev.t, ev.p)
    else if (ev.e === 'end') endGame(ev.result)
    else rend.apply(ev, play)
  }
}
// Laptop log: lines keep their full height (no squashing), so when the box is short the oldest whole lines
// drop out until the rest fit. Red lines go last, the where-to-tap cue never does.
function fitRadioLog(el: HTMLElement) {
  if (el.parentElement?.id !== 'radioBox' || !el.clientHeight) return
  // lines sit at the bottom, so extra spills off the top where scrollHeight can't see it: compare the stack's span instead
  const fits = () => { const a = el.firstElementChild, z = el.lastElementChild; return !a || !z || z.getBoundingClientRect().bottom - a.getBoundingClientRect().top <= el.clientHeight + 1 }
  const drop = (sel: string) => { for (const d of [...el.querySelectorAll<HTMLElement>(sel)]) { if (fits()) return; d.remove() } }
  drop(':scope > div:not(.act):not(.cue)'); drop(':scope > div.act:not(.lastact)'); drop(':scope > div.act')
}
function showBanner(t: string, p: string, dur = 5) { $('bannerT').textContent = t; $('bannerP').textContent = p; $('banner').hidden = false; $('banner').classList.remove('tip'); banner = { until: performance.now() + dur * 1000 } }
// The radio strip also carries the one thing to do next (where to tap after arming a call-in or a power).
let radioCue = ''
function uiRadio() {
  const max = phoneQ() ? hud.radio.phoneLines : hud.radio.laptopLines
  const lines = Math.max(0, max - (radioCue ? 1 : 0)), { pinned, log } = radio.view(lines, phoneQ() ? hud.radio.pinPhone : hud.radio.pinLaptop)
  const el = $('radio')
  el.innerHTML = pinned.map((m, i) => `<div class="act${i === pinned.length - 1 ? ' lastact' : ''}${sim && sim.t - m.t < 0.7 ? ' fresh' : ''}">${radioIcon(m.kind)}<b>${speaker(m.from)}:</b> ${m.text}</div>`).join('')
    + log.map((m, i) => `<div class="${m.from === 'HQ' ? 'hq' : ''} ${i < log.length - 3 ? 'old' : ''}">${radioIcon(m.kind)}<b>${speaker(m.from)}:</b> ${m.text}</div>`).join('') + (radioCue ? `<div class="cue">${radioCue}</div>` : '')
  fitRadioLog(el)
  const shown = el.children.length
  // phones: a battle banner steps aside while a red line or a where-to-tap cue needs the strip (index.html .banner.aside)
  $('banner').classList.toggle('aside', !tips.now && (pinned.length > 0 || !!radioCue))
  el.classList.toggle('empty', !shown); el.classList.toggle('hasact', pinned.length > 0); el.classList.toggle('hascue', !!radioCue); el.style.setProperty('--radio-lines', String(Math.max(max, radioCue ? 1 : 0)))
}

// ---------------- tips (each shows once ever) ----------------
const TIPS: Record<string, () => [string, string]> = {
  select: () => [ut('tips.selectTitle'), ut(touchUI ? 'tips.selectTouch' : 'tips.selectMouse')],
  order: () => [ut('tips.orderTitle'), ut(touchUI ? 'tips.orderTouch' : 'tips.orderMouse')],
  callin: () => [ut('tips.reinforceTitle'), ut('tips.reinforce')],
  jobs: () => [ut('tips.jobsTitle'), ut(touchUI ? 'tips.jobsTouch' : 'tips.jobsMouse')],
  posts: () => [ut('tips.postsTitle'), ut(touchUI ? 'tips.postsTouch' : 'tips.postsMouse')],
  power: () => [ut('tips.powerTitle'), ut('tips.power', { tap: tapWord(), Tap: capFirst(tapWord()) })],
  crate: () => [ut('tips.crateTitle'), ut('tips.crate')],
  request: () => [ut('tips.requestTitle'), ut('tips.request')],
  allies: () => [ut('tips.alliesTitle'), ut('tips.allies')],
  everyone: () => [ut('tips.everyoneTitle'), ut('tips.everyone', { Tap: capFirst(tapWord()) })],
  many: () => [ut('tips.manyTitle'), ut(touchUI ? 'tips.manyTouch' : 'tips.manyMouse')],
}
let tipsSeen: Record<string, number> = {}; try { tipsSeen = JSON.parse(localStorage.getItem('kao2-tips') || '{}') || {} } catch (_) { /* */ }
const tips = new Tips(() => tipsSeen, id => { tipsSeen[id] = 1; try { localStorage.setItem('kao2-tips', JSON.stringify(tipsSeen)) } catch (_) { /* */ } })
const queueTip = (id: string) => tips.add(id), doneTip = (id: string) => { tips.done(id); if (sim && !theater) uiTip(0) }
let tipAt = 0
/** Teach a thing the first time it turns up, once giving an order is learned. */
function watchTips(s: Sim) {
  if (!tipsSeen.posts && s.commandPosts().length > 1) queueTip('posts')
  if (!running || s.over || !tipsSeen.order) return
  const spot = (id: string, there: () => boolean) => { if (!tipsSeen[id] || tips.now?.id === id) tips.when(id, there()) }
  spot('request', () => !!s.request)
  spot('everyone', () => s.canEveryoneIn())
  spot('crate', () => s.pickups.length > 0)
  spot('power', () => s.powers.some(k => s.powerReady(k)))
  spot('allies', () => { const mine = s.units.filter(u => u.alive && u.side === 'khaki' && u.squad.role !== 'ally'); return s.units.some(u => u.alive && u.squad.role === 'ally' && mine.some(m => dist(m, u) < 350)) })
  spot('many', () => s.t > 40 && !selected && liveSquads().length > 2)
}
/** The tip on screen: its words on the radio's strip, and a pulse on what it is about (index.html body[data-teach]). */
function uiTip(dt: number) {
  if (!sim) return
  const phone = phoneQ(), live = running && !paused && !sim.over && !theater
  // a battle banner, or (phones) the where-to-tap cue, has the tip's place
  const covered = !!banner || (phone && !!radioCue)
  if (live) tips.tick(dt, covered, phone)
  const id = live || paused ? tips.now?.id : undefined, up = !!id && tips.up(covered, phone), el = $('banner')
  if (up) { const [t, p] = TIPS[id!](); if ($('bannerT').textContent !== t) $('bannerT').textContent = t; if ($('bannerP').textContent !== p) $('bannerP').textContent = p }
  el.classList.toggle('tip', up); if (up) el.classList.remove('aside'); el.hidden = !up && !banner
  if (id) document.body.dataset.teach = id; else delete document.body.dataset.teach
  rend.teach = id ?? ''
  for (const m of tips.release()) { speak(m, radio.hear(m, sim.t)); uiRadio() }
}

// ---------------- selection ----------------
const liveSquads = () => sim ? sim.squads.filter(q => q.side === 'khaki' && q.role !== 'convoy' && q.role !== 'ally' && q.members.some(m => m.alive)) : []
// a swept group (area select) is a handful of squads picked together: orders go to each, like All
const selSquads = () => !selected ? [] : group ? group.filter(q => q.members.some(m => m.alive)) : allSel ? liveSquads() : [selected]
/** The picked squads all died and nobody has been picked since: orders wait for a new pick, rather than going to everyone. */
let pickDied = false
/** Squads that died drop out of the pick (every frame). All stays All: it covers whoever comes next. */
function dropDead() {
  if (!selected || theater) return
  if (allSel) { selected = liveSquads()[0] ?? selected; return }
  const left = stillPicked(selected, group)
  if (left.picked === selected && left.group === group) return
  selected = left.picked; group = left.group; if (!selected && !sweep) pickDied = true
  ui()
}
function select(sq: Squad | null) { if (theater || !sq || !sq.members.some(m => m.alive)) return; const first = !selected; pickDied = false; selected = sq; allSel = false; group = null; armedPower = null; doneTip('select'); if (first) queueTip('order'); if (hasEngineers(sq) && sim!.jobs.some(j => !j.done)) queueTip('jobs'); ui() }
/** Unpick: nobody selected, so map taps no longer open the Attack/Defend pop-up. */
function deselect() { pickDied = false; selected = null; allSel = false; group = null; cancelSpot(); ui() }
/** Pick several squads at once (what a sweep caught). One squad is a plain pick, every squad is All. */
function pickGroup(list: Squad[], quiet = false) {
  if (theater) return
  const l = list.filter(q => q.members.some(m => m.alive))
  if (!l.length) { if (quiet && selected) { selected = null; allSel = false; group = null; ui() } return }
  if (!quiet) {
    if (l.length === 1) return select(l[0])
    // a swept group that happens to be everyone stays a group: squads that arrive later are not in it
    doneTip('select'); if (!selected) queueTip('order')
  }
  pickDied = false; selected = l[0]; allSel = false; group = l.length > 1 ? l : null; armedPower = null; ui()
}
/** A tap on a squad (card or men): the second quick tap on the same squad picks every squad of its type.
 *  Returns true when it was that second tap. */
let lastPick: { key: Squad; t: number; at?: { x: number; y: number } } | null = null
function typeTap(sq: Squad, at?: { x: number; y: number }) {
  const now = performance.now(), dbl = isDoubleTap(lastPick, sq, now)
  lastPick = dbl ? null : { key: sq, t: now, at }
  if (dbl) { const l = sameType(liveSquads(), sq); pickGroup(l); doneTip('many') }
  return dbl
}
function selectAll() { if (!sim || theater || sim.over) return; const l = liveSquads(); if (!l.length) return; const first = !selected; pickDied = false; selected = l[0]; allSel = true; group = null; armedPower = null; doneTip('select'); if (first) queueTip('order'); ui() }

// ---------------- squad cards ----------------
const cardEls = new Map<Squad, HTMLButtonElement>()
function buildCards() {
  const box = $('squads'); box.innerHTML = ''; cardEls.clear()
  const all = document.createElement('button'); all.type = 'button'; all.className = 'squad allcard'; all.id = 'sq-all'
  all.innerHTML = `<span class="sq-name">${ut('panels.all')}</span><span class="sq-order">${ut('panels.allSub')}</span>`; all.addEventListener('click', () => (allSel ? deselect() : selectAll())); box.appendChild(all)
  if (!sim) return
  for (const sq of sim.squads.filter(s => s.side === 'khaki' && s.role !== 'convoy' && s.role !== 'ally' && s.members.some(m => m.alive))) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'squad' + (sq.role !== 'rifle' ? ' special' : '')
    const role = sq.role === 'rifle' ? STATS.riflemen.label : sq.role === 'para' ? ut('panels.paratroopers') : STATS.specials[sq.special!].label
    b.id = 'sq-' + sq.num
    b.innerHTML = `<span class="sq-key">${sq.num}</span><span class="sq-name"><span class="sq-words${sq.kinds.some(k => rowOf(k).engine) ? ' snug' : ''}">${sq.name.replace(/ (?=\d+$)/, '\u00a0')}</span></span><span class="sq-role">${role}</span><span class="pips"></span><span class="sq-order"></span>`
    b.querySelector<HTMLElement>('.sq-name')!.dataset.n = /\d+$/.exec(sq.name)?.[0] ?? ''
    b.querySelector('.sq-name')!.prepend(unitIconCanvas(sq.members[0].kind, 18))
    b.addEventListener('click', () => { if (typeTap(sq)) return; if (sq === selected && !allSel && !group) return deselect(); select(sq) }) // (the map stays where it is: you may be about to send them to what you're looking at)
    box.appendChild(b); cardEls.set(sq, b)
  }
  // the field cap as empty slots: the grid keeps its shape and you watch it fill up
  const capped = [...cardEls.keys()].filter(q => q.role === 'rifle' || q.role === 'special').length
  for (let i = capped; i < STATS.fieldCap; i++) {
    const e = document.createElement('div'); e.className = 'squad slot'; e.setAttribute('aria-hidden', 'true')
    e.innerHTML = '<span class="sq-key">0</span><span class="sq-name">&nbsp;</span><span class="pips"><span class="pip"></span></span><span class="sq-order">&nbsp;</span>'
    box.appendChild(e)
  }
  fitCards()
}
// Phone: a fixed grid of field-cap slots, All standing tall at the start: cards show their unit's icon and whole
// name in two rows, so they never resize as squads come and go. (Paratroopers, outside the cap, add a column.)
function fitCards() {
  const box = $('squads'), n = box.querySelectorAll('.squad:not(.allcard)').length
  box.classList.remove('compact')
  // All in: far more squads than the panel has room to name, so each card is its icon and number
  box.classList.toggle('crowd', n > STATS.fieldCap + 1)
  if (!matchMedia('(max-width:820px)').matches || !n) return
  box.style.setProperty('--sq-cc', String(Math.max(Math.ceil(STATS.fieldCap / 2), Math.ceil(n / 2)))); box.style.setProperty('--sq-rows', '2')
  box.classList.add('compact')
}
new ResizeObserver(() => fitCards()).observe($('squads').parentElement!)
function updateCards() {
  if (!sim) return
  // specials come and go: rebuild when the set of living squads changes
  const want = sim.squads.filter(s => s.side === 'khaki' && s.role !== 'convoy' && s.role !== 'ally' && s.members.some(m => m.alive))
  if (want.length !== cardEls.size || want.some(s => !cardEls.has(s))) buildCards()
  for (const [sq, b] of cardEls) {
    const al = sq.members.filter(m => m.alive)
    b.classList.toggle('sel', group ? group.includes(sq) && al.length > 0 : allSel ? al.length > 0 : sq === selected)
    b.querySelector('.pips')!.innerHTML = sq.members.map(m => `<span class="pip ${!m.alive ? 'gone' : m.hp < m.maxHp * 0.6 ? 'hurt' : ''}"></span>`).join('') + '<span class="pip gone"></span>'.repeat(Math.max(0, sq.kinds.length - sq.members.length))
    const oe = b.querySelector('.sq-order')!
    b.classList.toggle('dead', !al.length)
    const act = sim.activity(sq), sec = sq.order.sector
    oe.textContent = ACT_LABEL[act] + (sec && act !== 'pinned' && act !== 'regroup' ? ` ${sectorName(sec)}` : '')
    oe.classList.toggle('pin', act === 'pinned')
  }
  $('sq-all').classList.toggle('sel', allSel)
}

// ---------------- call-in and support buttons ----------------
// One row of icon buttons: rifles and the specials, then (after a thin line) the powers you brought.
// unit: the unit kind whose map icon the button shows (call-ins); without one it gets a drawn power icon
function callButton(id: string, cls: string, title: string, onClick: () => void, short = '', full = '', unit = ''): HTMLButtonElement {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'cb ' + cls; b.title = title; b.setAttribute('aria-label', title)
  b.innerHTML = `${unit ? '' : icon(id, 22)}<span class="nm s">${short}</span><span class="nm f">${full}</span><span class="sub"></span>`
  if (unit) b.prepend(unitIconCanvas(unit, hud.calls.iconSize)); b.addEventListener('click', onClick); return b
}
/** The count of support points as last shown: it flashes when it goes up. */
let cpShown = -1
function buildCallIn() {
  const box = $('callin'); box.innerHTML = ''; if (!sim) return
  // a mission with no support has no support box either (until All in turns up in it, see everyoneUi)
  box.closest<HTMLElement>('.box')!.hidden = !sim.powers.length
  // what you have to spend, beside what it buys (a mission whose powers only recharge needs no count)
  if (hud.top.cpChip && sim.powers.some(k => STATS.powers[k].kind === 'cp')) {
    const c = document.createElement('div'); c.className = 'cpbox'; c.id = 'cpBox'; cpShown = -1
    c.innerHTML = `<b></b><small>${ut('panels.cpLabel')}</small>`; box.appendChild(c)
  }
  for (const k of sim.powers) {
    const b = callButton(k, 'pw', `${powerText(k).name}: ${powerText(k).what} (${powerText(k).key.toUpperCase()})`, () => pressPower(k), powerText(k).short, powerText(k).name)
    b.id = 'sup-' + k; b.querySelector('.sub')!.id = 'cd-' + k; box.appendChild(b)
  }
  const e = document.createElement('button'); e.type = 'button'; e.className = 'cb pw everyone'; e.id = 'everyoneBtn'; e.hidden = true; e.title = ut('panels.everyoneHelp')
  e.innerHTML = '<b></b><span class="sub"></span>'; e.addEventListener('click', pressEveryone); box.appendChild(e); everyoneArm = 0
}
/** All in: there is no taking it back, so the first press asks and a second one within 3 s does it. */
let everyoneArm = 0
function pressEveryone() {
  if (!sim || !running || paused || !sim.canEveryoneIn()) return
  if (performance.now() > everyoneArm) { everyoneArm = performance.now() + 3000; return ui() }
  everyoneArm = 0; doneTip('everyone')
  const at = sim.arrivalPost()
  if (orders.everyone(sim)) { drainEvents(); selectAll(); rend.centerOn(at.x, at.y) } // everyone picked, the ones still arriving too: the next order sends them all
  ui()
}
/** The button is there only while it can be pressed. */
function everyoneUi(s: Sim) {
  const b = $('everyoneBtn') as HTMLButtonElement | null; if (!b) return
  const up = running && !theater && s.canEveryoneIn(), sure = performance.now() < everyoneArm, n = s.everyoneInSquads()
  if (b.hidden === up) { b.hidden = !up; if (!s.powers.length) b.closest<HTMLElement>('.box')!.hidden = !up }
  if (!up) return
  const t = ut(sure ? 'panels.everyoneSure' : 'panels.everyone'), u = n === 1 ? ut('panels.everyoneSub1') : ut('panels.everyoneSub', { n })
  if (b.firstChild!.textContent !== t) b.firstChild!.textContent = t
  if (b.lastChild!.textContent !== u) b.lastChild!.textContent = u
  b.classList.toggle('on', sure)
}
// A power button (or its key): arms the power, or puts it away again. What a squad is asking for (sim.request)
// never changes what the button does: a request is only a marker on the map.
function pressPower(k: PowerId) {
  if (!sim || !running || sim.over || !sim.powerReady(k)) return
  armedPower = armedPower === k ? null : k; doneTip('power'); ui()
}
// Reinforcements arrive on their own. With more than one command post you hold, tapping a post's name tag
// sets where they come in (the tag, not the ground: your squads often stand right on the post).
function tapPost(l: { x: number; y: number }): boolean {
  if (!sim) return false
  const t = rend.postTags.find(t => l.x >= t.x - 6 && l.x <= t.x + t.w + 6 && l.y >= t.y - 8 && l.y <= t.y + t.h + 8); if (!t) return false
  const c = sim.commandPosts().find(c => c.id === t.id); if (!c) return false
  orders.post(sim, c.id); doneTip('posts')
  rend.callouts = rend.callouts.filter(o => o.text !== LINES.callouts.reinforcements)
  rend.callouts.push({ x: c.x, y: c.y - 30, text: LINES.callouts.reinforcements, col: '#f4e8c4', t0: sim.t })
  ui(); return true
}
// ---------------- the HUD ----------------
/** the tallest the chips have been this battle (phones; see ui()) */
let chipsTall = 0, chipsHtml = ''
const resetChips = () => { chipsTall = 0; $('chips').style.minHeight = '' }
window.addEventListener('resize', resetChips)
let wheelHint = ''
/** The Settings buttons' labels (pause folder and the Operations Settings tab share the same buttons). */
function settingsUi() {
  $('soundBtn').textContent = ut(AUD.on ? 'pause.soundOn' : 'pause.soundOff')
  const ml = ut({ hi: 'pause.musicLoud', lo: 'pause.musicQuiet', off: 'pause.musicOff' }[MUS.level]); $('musicBtn').textContent = ut('pause.music', { level: ml }); const lv = (k: 'sfx' | 'radio') => ut({ hi: 'pause.musicLoud', lo: 'pause.musicQuiet', off: 'pause.musicOff' }[LEV[k]]); $('radioBtn').textContent = ut('pause.radio', { level: lv('radio') }); $('fxBtn').textContent = ut('pause.effects', { level: lv('sfx') }); ($('radioBtn') as HTMLButtonElement).disabled = ($('fxBtn') as HTMLButtonElement).disabled = !AUD.on; $('lightBtn').textContent = ut('pause.lighting', { level: ut(LIGHTING[lightAt].word) }); $('sharpBtn').textContent = ut('pause.sharpness', { level: ut('pause.' + SHARP[sharpAt].label) }); ($('musicBtn') as HTMLButtonElement).disabled = !AUD.on
}
function ui() {
  if (!sim) return
  const phone = phoneQ()
  updateCards()
  // a second command post: teach the name tags once
  if (!theater) watchTips(sim)
  const sub = (b: HTMLElement, txt: string, cd = false) => { const e = b.querySelector('.sub')!; e.textContent = txt; e.classList.toggle('cd', cd) }
  const sm = sim
  // empty field slots show what is on its way: the next squads to arrive, with how long they wait
  const inc = sm.incoming()
  document.querySelectorAll<HTMLElement>('#squads .squad.slot').forEach((e, i) => {
    const x = inc[i], name = e.querySelector<HTMLElement>('.sq-name'), order = e.querySelector<HTMLElement>('.sq-order')
    e.classList.toggle('next', !!x)
    // the name carries the wait (the activity line is off by default)
    const txt = !x ? '\u00a0' : x.blocked === 'reserves' ? ut('panels.slotNoReserves', { label: x.label }) : x.blocked === 'full' ? ut('panels.slotFull', { label: x.label }) : x.secs > 0 ? ut('panels.slotWait', { label: x.label, secs: x.secs }) : ut('panels.slotNow', { label: x.label })
    if (name) name.textContent = txt
    if (order) order.textContent = !x ? '\u00a0' : x.blocked === 'reserves' ? ut('panels.waitNoReserves') : x.blocked === 'full' ? ut('panels.waitFull') : x.secs > 0 ? ut('panels.waitSecs', { secs: x.secs }) : ut('panels.waitArriving')
  })
  for (const k of sim.powers) {
    const b = $('sup-' + k) as HTMLButtonElement; if (!b) continue
    const P = STATS.powers[k] as any, left = Math.ceil(sim.powerReadyAt[k] - sim.t), ready = sim.powerReady(k) && running
    b.disabled = !ready; b.classList.toggle('on', armedPower === k)
    if (left > 0) sub(b, ut('panels.powerSecs', { secs: left }), true); else sub(b, P.kind === 'cp' ? ut('panels.powerCost', { n: P.cost }) : ut('panels.powerReady'))
  }
  everyoneUi(sim)
  const cpEl = document.querySelector<HTMLElement>('#cpBox b'), cpNow = Math.floor(sim.cp)
  if (cpEl && cpNow !== cpShown) {
    const up = cpShown >= 0 && cpNow > cpShown; cpShown = cpNow; cpEl.textContent = `★ ${cpNow}`
    if (up) { const e = cpEl.parentElement!; e.classList.remove('up'); void e.offsetWidth; e.classList.add('up') }
  }
  const cue = armedPower ? powerText(armedPower).hint : wheelHint
  if (cue !== radioCue) { radioCue = cue; uiRadio() }
  const chip = (txt: string, own: string, hud = '') => `<span class="chip" data-own="${own}"${hud && ` data-hud="${hud}"`}>${txt}</span>`
  const chipsNow = (hud.top.objectiveChips ? mission.hud(sim).map(c => chip(c.text, c.own)).join('') : '')
    + chip(ut('top.reserves', { n: sim.reserves }), sim.reserves < Math.min(...sim.slots.map(sl => sim!.costOf(sl.id)), 99) ? 'alert' : 'khaki', 'reserves')
  if (chipsNow !== chipsHtml) $('chips').innerHTML = chipsHtml = chipsNow // only when they change, so a tip's pulse runs smoothly
  // phones: the chips' strip never gives a row back during a battle, so the map under it keeps its size
  const cb = $('chips'); if (phone && cb.offsetHeight > chipsTall) { chipsTall = cb.offsetHeight; cb.style.minHeight = chipsTall + 'px' }
  const t = Math.floor(sim.t); if (!theater) $('clock').textContent = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
  $('pauseBtn').textContent = (theater ? theater.paused : paused) ? ut(phone || theater ? 'top.play' : 'top.resume') : ut('top.pause')
  const sp = speedMul === 0.5 ? '½' : String(speedMul); $('speedBtn').textContent = ut(phone ? 'top.speedShort' : 'top.speed', { x: sp });
  settingsUi()
  const at = performance.now()
  if (banner && at > banner.until) { $('banner').hidden = true; banner = null }
  uiTip(Math.min(1, (at - tipAt) / 1000)); tipAt = at
  uiTheater()
}

// ---------------- recording (the map lab's Replays) ----------------
/** Keep the battle just played (won, lost or left early) among the last few, for the map lab to play back. */
function keepGame() {
  if (!sim || !rec || rec.kept || !sim.log || sim.t < 15) return
  rec.kept = true
  const r = makeReplay(sim, rec.map, 'You', rec.seed, rec.powers)
  keepRecent(r); keepTheater(r) // the map lab's recent list, and the Theater on the operations screen
}
addEventListener('pagehide', keepGame)

// ---------------- end of mission ----------------
function endGame(result: 'win' | 'lose') {
  if (!sim) return
  keepGame()
  lastGame = rec && sim.log ? makeReplay(sim, rec.map, 'You', rec.seed, rec.powers) : null
  $('watchBtn').hidden = !lastGame
  selected = null; allSel = false; group = null; armedPower = null; musicSting(result === 'win')
  const win = result === 'win', c = fileNo(mission)
  $('stTime').textContent = fmtT(sim.t); $('stK').textContent = String(sim.reserves); $('stO').textContent = String(sim.stats.oLost)
  $('endEyebrow').textContent = isSk(mission) ? skLabel(mission) : c == null ? ut('report.eyebrowFieldTest', { biome: mission.biome }) : ut('report.eyebrow', { tab: CAMPAIGNS[c].tab, num: roman(c + 1) })
  $('endOp').textContent = mission.name
  $('endStamp').textContent = ut(win ? 'report.secured' : 'report.failed'); $('endStamp').classList.toggle('lost', !win)
  const et = mission.endText(sim, result); $('endText').textContent = `${et.title}. ${et.text}`
  const d = reportData(sim)
  // a skirmish keeps nothing: medals for fun, measured against nothing saved
  const before = progress(), best = isSk(mission) ? {} as any : bestOf(mission.id), news: string[] = []
  const intelBefore = new Set(intelFile(MISSIONS, bestOf).filter(r => r.unlocked).map(r => r.id))
  if (win) best.won = true
  // ribbon colours for each medal, so the three read apart at a glance
  const MC: Record<string, string> = { speed: '#2f5d8a', carnage: '#b0362a', thrift: '#4a5629' }
  $('medals').innerHTML = d.medals.map(m => {
    const prev = best[m.id] || 0, isNew = m.rank > prev; if (isNew) { best[m.id] = m.rank; news.push(m.name.toLowerCase()) }
    return `<div class="dmedal r${m.rank}" style="--rc:${MC[m.id]}"><div class="rib"></div><div class="disc" title="${MEDAL_COLOR()[m.rank]}">${m.rank ? '★' : ''}</div><b>${m.name.toUpperCase()}</b><span>${m.val}<br>${m.goal}</span></div>`
  }).join('')
  best.ribbons = best.ribbons || []
  const RIB = [['#b0362a', '#d9b44a'], ['#2a2418', '#c9c9c0'], ['#4a5629', '#d9b44a'], ['#2f5d8a', '#ece0bd'], ['#8f7a48', '#231f12'], ['#b0362a', '#2f5d8a']]
  $('ribbons').innerHTML = d.ribbons.map((r, i) => { if (r.on && !best.ribbons.includes(r.id)) best.ribbons.push(r.id); const [r1, r2] = RIB[i % RIB.length]; return `<div class="drib ${r.on ? 'on' : ''}" style="--r1:${r1};--r2:${r2}"><i></i><span><b>${r.name}</b> · <small>${r.how}</small></span></div>` }).join('')
  $('ribCount').textContent = ut('report.commendations', { on: d.ribbons.filter(r => r.on).length, n: d.ribbons.length })
  // any code on: the battle counts for nothing (no medals, no Intel, no campaign step)
  if (!isSk(mission) && !sim.cheated) try { localStorage.setItem(`kao2-best-${mission.id}`, JSON.stringify(best)) } catch (_) { /* */ }
  const intelNew = isSk(mission) ? [] : intelFile(MISSIONS, bestOf).filter(r => r.unlocked && !intelBefore.has(r.id)).map(r => ut('report.intelNew', { name: r.intel.name }))
  // what this win opened in the campaign
  const opened = newlyOpened(before, progress()).map(id => {
    const ci = CAMPAIGNS.findIndex(c => c.slots.some(s => 'mission' in s && s.mission === id)), M = MISSIONS.find(m => m.id === id)!
    return ci > 0 && before.chapters[ci] === 'locked' ? ut('report.chapterOpen', { num: roman(ci + 1), tab: CAMPAIGNS[ci].tab }) : ut('report.opOpen', { name: M.name.replace(/^Operation\s+/i, '') })
  })
  $('bestNote').textContent = isSk(mission) ? '' : sim.cheated ? ut('cheats.nothingSaved') : [news.length ? ut('report.newBest', { list: news.join(', ') }) : '', ...opened.map(o => o + '!'), ...intelNew].filter(Boolean).join(' · ')
  // a clean skirmish win gives away a code word (never BRASS)
  const word = win && isSk(mission) && !sim.cheated ? discoverCheat(foundWords) : null
  if (word) { foundWords = [...new Set([...foundWords, word])]; try { localStorage.setItem('kao-codewords', JSON.stringify(foundWords)) } catch (_) { /* */ } }
  $('codeWord').hidden = !word; $('codeWord').innerHTML = word ? ut('cheats.found', { word: `<b>${word}</b>` }) : ''
  $('endMissions').textContent = ut(isSk(mission) ? 'report.skirmish' : 'report.operations'); $('skNew').hidden = !isSk(mission)
  // winning the flagged finale plays the ending; the report follows it
  if (win && !isSk(mission) && finaleId(CAMPAIGNS) === mission.id) { const frame = grabFrame(); setTimeout(() => startEnding(true, frame), ENDING.delay * 1000) }
  else if (!win && lossFilm()) { const lost = sim; keepLoss(lost.mission.terrain.biome, localStorage); setTimeout(() => { if (sim === lost) playLoss(lost.mission.terrain.biome, () => { $('end').hidden = false }) }, LOSS.delay * 1000) }
  else setTimeout(() => { $('end').hidden = false }, 1500)
  ui()
}
/** A lost battle plays a short film before its report (data/loss.ts). */
const lossFilm = () => LOSS.on
const lossOf = (biome: string): Cinematic => ({ ...LOSS.film, scene: `lost-${biome}`, lines: LOSS.lines[biome] ?? LOSS.lines.desert })
/** The defeat tune is already playing, so the film brings no song of its own and leaves the tune to finish. In the
 *  Theater (alone) nothing is, so it starts the tune and ends it. */
function playLoss(biome: string, done: () => void, alone = false) {
  $('cineSkip').textContent = ut('cine.skip')
  playCinematic($('cine'), lossOf(biome), '', '', {
    music: () => { if (alone) { audioInit(); musicDefeat() } }, fadeMusic: secs => { if (alone) musicFadeOut(secs) }, slam: () => {}, cue: sfx, done,
    voice: (_from, text) => radioVoice('HQ', text, true),
  })
}

// ---------------- the ending (the pull-back to a sandbox, a flashlight beside it, the light switching on) ----------------
/** a copy of the battle's last frame (the map as it looks the moment it is won) */
function grabFrame(): HTMLCanvasElement | null {
  const hud = rend.hud, tags = rend.tagStyle
  try { rend.hud = false; rend.tagStyle = 'off'; rend.render({ squads: [], all: false }, null, false); const src = $('cv') as HTMLCanvasElement, c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d')!.drawImage(src, 0, 0); return c } catch (_) { return null } finally { rend.hud = hud; rend.tagStyle = tags }
}
/** toReport: the mission report follows (a real win); otherwise it was replayed and the operations list follows. */
function startEnding(toReport = false, frame: HTMLCanvasElement | null = null, then = openMissions) {
  ;['ms', 'brief', 'qm', 'pf', 'end', 'title'].forEach(id => ($(id).hidden = true))
  running = false
  const done = () => { if (toReport) $('end').hidden = false; else then() }
  const reel = ENDING.reel.filter(id => CINEMATICS[id])
  if (reel.length) { playReel(reel, done); return }
  runEnding($('ending'), {
    frame,
    music: { start: () => { audioInit(); musicTitle(ENDING.music.theme) }, outro: () => musicOutro(ENDING.music.outroFrom, ENDING.music.outroTo), stop: musicStop },
    done,
  })
}
document.addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-ending]')) startEnding() })

// ---------------- theater: watch the battle just played back ----------------
// The battle is deterministic, so watching it back is playing it again from its orders (sim/replay.ts).
// The fog is lifted, nobody can be picked or ordered: only pause, speed, and the timeline.
const app = document.querySelector('.app')!
const thScrub = $('thScrub') as HTMLInputElement
function openTheater(game: Replay | null = lastGame, from: 'report' | 'menu' = 'report') {
  if (!game || (from === 'report' && !sim)) return
  let p: Player; try { p = new Player(game) } catch (_) { return false }
  lastGame = from === 'menu' ? lastGame : game
  theater = { play: p, back: sim, from, acc: 0, paused: false, seekTo: null, wasRunning: running }
  sim = p.sim; rend.setSim(sim, true); rend.reveal = true
  // view only: with the battle not "running", every pick, order, power and sweep path does nothing
  // (they all check it); pan and zoom don't. The sim itself refuses orders too (watchOnly, see sim/replay.ts).
  running = false; lpCancel(); cancelSweep(); rend.aim = null; armedPower = null
  speedMul = 1; radio.clear(); cancelSpot(); selected = null; allSel = false; group = null; tips.clear(); banner = null; $('banner').hidden = true
  thScrub.max = String(Math.ceil(game.time)); thScrub.value = '0'; $('thDone').textContent = ut(from === 'menu' ? 'panels.theaterBack' : 'panels.report')
  $('end').hidden = true; $('ms').hidden = true; app.classList.add('theater'); rend.resize(); uiRadio(); ui(); uiTheater()
}
/** Back to the report (or, starting a new game, just drop the theater). */
function leaveTheater(toReport = true) {
  const T = theater; if (!T) return
  theater = null; sim = T.back; if (sim) rend.setSim(sim, true); rend.reveal = false; speedMul = 1; running = T.wasRunning
  radio.clear(); app.classList.remove('theater'); rend.resize(); uiRadio(); ui()
  if (T.from === 'menu') { if (toReport) { openMissions(); thOpen = true; renderMissions() } } else if (toReport) $('end').hidden = false
}
/** Jump to t seconds: forward winds on from here, back starts the battle over (quick: nothing drawn on the way). */
function theaterSeek(t: number) {
  const T = theater; if (!T) return
  const want = Math.max(0, Math.round(t / DT))
  if (want < T.play.sim.steps) { T.play = new Player(T.play.replay); sim = T.play.sim; rend.setSim(sim, true) }
  radio.clear(); uiRadio(); T.seekTo = want; T.acc = 0
}
function theaterPause() {
  const T = theater; if (!T) return
  if (T.paused && T.play.done) theaterSeek(0) // at the end, Play starts it over
  T.paused = !T.paused; ui(); uiTheater()
}
function theaterSpeed() { speedMul = speedMul === 1 ? 2 : speedMul === 2 ? 4 : speedMul === 4 ? 0.5 : 1; ui() }
function uiTheater() {
  const T = theater; if (!T) return
  const s = T.play.sim, end = T.play.replay.time, at = T.seekTo != null ? T.seekTo * DT : s.t
  if (document.activeElement !== thScrub || T.seekTo == null) thScrub.value = String(Math.floor(at))
  thScrub.style.setProperty('--p', `${Math.min(100, (at / Math.max(1, end)) * 100).toFixed(1)}%`)
  $('clock').textContent = `${fmtT(at)} / ${fmtT(end)}`
  $('thTime').textContent = ut(T.seekTo != null ? 'panels.winding' : T.play.done ? (s.over ? (s.over.result === 'win' ? 'panels.secured' : 'panels.failed') : 'panels.leftHere') : T.paused ? 'panels.paused' : 'panels.fogLifted')
}
function theaterFrame(dt: number) {
  const T = theater!, s = T.play.sim
  if (T.seekTo != null) {
    // winding: run flat out for a slice of the frame, keeping only the marks left on the ground
    const t0 = performance.now()
    while (s.steps < T.seekTo && !T.play.done) {
      T.play.step()
      if (s.steps % 60 === 0) { for (const ev of s.drainEvents()) if (ev.e === 'decal' || ev.e === 'death') rend.apply(ev, () => {}); if (performance.now() - t0 > 30) break }
    }
    if (s.steps >= T.seekTo || T.play.done) { T.seekTo = null; s.drainEvents(); T.acc = 0; uiTheater() }
  } else if (!T.paused && !T.play.done) {
    T.acc += dt * speedMul; let n = 0
    while (T.acc >= DT && n < 40) { if (!T.play.step()) break; T.acc -= DT; n++ }
    if (n >= 40) T.acc = 0
    if (T.play.done) { T.paused = true; ui(); uiTheater() }
  }
  for (const ev of s.drainEvents()) {
    if (ev.e === 'radio') { speak(ev, radio.hear(ev, s.t)); uiRadio() }
    else if (ev.e === 'radioDone') { radio.done(ev.key); uiRadio() }
    else if (ev.e !== 'banner' && ev.e !== 'end') rend.apply(ev, play)
  }
  if (radio.tick(s.t)) uiRadio()
  rend.step(T.paused || T.seekTo != null ? 0 : dt * speedMul)
}
$('watchBtn').addEventListener('click', () => openTheater())
$('thDone').addEventListener('click', () => leaveTheater())
thScrub.addEventListener('input', () => { theaterSeek(Number(thScrub.value)); uiTheater() })
// laptop keys: space pauses, arrows skip 10 seconds, Esc goes back to the report
window.addEventListener('keydown', e => {
  if (!theater) return
  const k = e.key
  if (k === ' ') { e.preventDefault(); theaterPause() }
  else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); const s = theater.play.sim; theaterSeek((theater.seekTo != null ? theater.seekTo * DT : s.t) + (k === 'ArrowLeft' ? -10 : 10)) }
  else if (k === 'Escape') leaveTheater()
  else return
  e.stopImmediatePropagation()
}, true)

// ---------------- input: pan, tap, long-press, zoom (pinch, mouse wheel, the zoom button) ----------------
const toWorld = (cx: number, cy: number) => { const r = cv.getBoundingClientRect(); return { x: (cx - r.left - rend.view.ox) / rend.view.sc, y: (cy - r.top - rend.view.oy) / rend.view.sc } }
const localXY = (cx: number, cy: number) => { const r = cv.getBoundingClientRect(); return { x: cx - r.left, y: cy - r.top } }
const ptrs = new Map<number, { x: number; y: number }>()
let drag: any = null
// no browser menu anywhere in the game: right-click gives orders, long-presses on phone are normal play
// (holding a card or the DEFEND label must not pop up copy/share). Text fields keep their menu.
document.addEventListener('contextmenu', e => {
  const t = e.target as HTMLElement | null
  if (t?.closest?.('input,textarea,[contenteditable]')) return
  e.preventDefault()
})
cv.addEventListener('pointerdown', e => {
  if (!sim) return
  if (e.pointerType === 'mouse' && e.button === 2) { lpCancel(); if (running && !sim.over) { pressOrder(e.clientX, e.clientY, e.pointerId); try { cv.setPointerCapture(e.pointerId) } catch (_) { /* */ } } return }
  if (e.button > 0) return
  try { cv.setPointerCapture(e.pointerId) } catch (_) { /* */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (ptrs.size === 1) {
    drag = { moved: false, sx: e.clientX, sy: e.clientY, camX: rend.view.camX, camY: rend.view.camY }; lpStart(e.clientX, e.clientY, e.pointerId)
    // a power is armed: this press is its aim point; dragging shapes it (plane direction) instead of panning
    if (armedPower && running && !sim.over) { const w = toWorld(e.clientX, e.clientY); rend.aim = { k: armedPower, from: w, to: w } }
  }
  else if (ptrs.size === 2) {
    // two fingers move the map, or pinch to zoom; one finger acts (tap picks, drag orders)
    lpCancel(); rend.aim = null; cancelSpot(); cancelSweep()
    const [a, b] = [...ptrs.values()]
    // is: null until it's clear, then 'pan' or 'zoomed' until the fingers lift. hold: take the pan's start afresh on the next move
    drag = { two: true, moved: true, is: null, hold: true, from: fingersOf(a, b) }
  }
  else if (drag?.two && !drag.is) drag.is = 'pan' // a third finger or a palm: never a pinch
})
cv.addEventListener('pointermove', e => {
  if (!sim) return
  if (e.pointerType === 'mouse') rend.mouse = toWorld(e.clientX, e.clientY)
  if (sweep && e.pointerId === sweep.id) { sweepTo(e.clientX, e.clientY); return }
  if (spotDrag && e.pointerId === spotDrag.id) {
    spotDrag.to = toWorld(e.clientX, e.clientY); if (Math.hypot(e.clientX - spotDrag.sx, e.clientY - spotDrag.sy) > 9) spotDrag.moved = true
    updateSpotAim(); return
  }
  const pt = ptrs.get(e.pointerId); if (!pt || !drag) return
  pt.x = e.clientX; pt.y = e.clientY
  if (drag.two) {
    const v = [...ptrs.values()]; if (v.length < 2) return
    const f = fingersOf(v[0], v[1])
    if (!drag.is) {
      const g = twoFingers(drag.from, f, rend.zoomCfg.pinch)
      if (g === 'in' || g === 'out') {
        // one step per pinch, about the fingers; already at that end, the gesture just goes on as a pan
        const to = stepLevel(rend.level, g === 'in' ? 1 : -1)
        if (to === rend.level) drag.is = 'pan'
        else { drag.is = 'zoomed'; const m = localXY(f.cx, f.cy); rend.goLevel(to, null, m.x, m.y) }
      } else drag.is = g
    }
    if (drag.is === 'zoomed') return
    if (rend.gliding) { drag.hold = true; return } // the last zoom is still settling
    if (drag.hold) { drag.hold = false; drag.cx = f.cx; drag.cy = f.cy; drag.camX = rend.view.camX; drag.camY = rend.view.camY }
    const dx = f.cx - drag.cx, dy = f.cy - drag.cy
    rend.view.camX = drag.camX - dx / rend.view.sc; rend.view.camY = drag.camY - dy / rend.view.sc; rend.updateView()
  }
  else if (drag.lock) { /* a finger left over from a two-finger pan, or an order that has been handled: does nothing */ }
  else if (rend.aim) { rend.aim.to = toWorld(e.clientX, e.clientY); if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 9) drag.moved = true }
  else if (e.pointerType !== 'mouse') {
    // one finger, no power armed: a drag on open ground is an order (see finishSpot), never a pan
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 9) {
      drag.moved = true; lpCancel()
      if (!sim || !running || sim.over) { drag.lock = true; return }
      if (!(selected && selected.members.some(m => m.alive))) {
        drag.lock = true; askForPick(ut('tips.pickFirst')); return
      }
      drag.lpFired = true; pressOrder(drag.sx, drag.sy, e.pointerId)
      if (spotDrag) { spotDrag.to = toWorld(e.clientX, e.clientY); spotDrag.moved = true; updateSpotAim() } else drag.lock = true
    }
  }
  else {
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy
    if (!drag.moved && Math.hypot(dx, dy) > 9) { drag.moved = true; lpCancel() }
    if (drag.moved) { rend.view.camX = drag.camX - dx / rend.view.sc; rend.view.camY = drag.camY - dy / rend.view.sc; rend.updateView() }
  }
})
/** An order with nobody to take it: say how to pick a squad, for a few seconds. */
function askForPick(hint: string) { wheelHint = hint; setTimeout(() => { if (wheelHint === hint) { wheelHint = ''; ui() } }, 4000); ui() }
function endPtr(e: PointerEvent) {
  if (sweep && e.pointerId === sweep.id) { if (e.type === 'pointerup') finishSweep(); else cancelSweep(); lpCancel(); ptrs.delete(e.pointerId); if (ptrs.size === 0) drag = null; return }
  if (spotDrag && e.pointerId === spotDrag.id) { if (e.type === 'pointerup') finishSpot(); else cancelSpot(); lpCancel(); ptrs.delete(e.pointerId); if (ptrs.size === 0) drag = null; return }
  if (!ptrs.has(e.pointerId)) return
  const tap = drag && !drag.moved && !drag.two && !drag.lpFired && ptrs.size === 1 && e.type === 'pointerup'
  const aim = rend.aim; if (ptrs.size <= 1) rend.aim = null
  lpCancel(); ptrs.delete(e.pointerId)
  // aimed power: fire on release at the press point, toward wherever the finger ended up
  if (aim && ptrs.size === 0 && e.type === 'pointerup' && armedPower === aim.k && sim && running && !sim.over) {
    drag = null; orders.power(sim, armedPower, aim.from, aim.to); armedPower = null; drainEvents(); ui(); return
  }
  if (ptrs.size === 0) { drag = null; if (tap) tapAt(e) }
  else if (drag?.two) { drag.hold = true } // three fingers down to two: carry on from where these two are
  else if (ptrs.size === 1) { const [r] = [...ptrs.values()]; drag = { moved: true, lock: true, sx: r.x, sy: r.y, camX: rend.view.camX, camY: rend.view.camY } }
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr)
// mouse wheel: up zooms in, down zooms out, about the pointer (a touchpad's sideways scroll doesn't count, its pinch does)
let wheelAt = 0
cv.addEventListener('wheel', e => {
  e.preventDefault(); if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || performance.now() - wheelAt < 1000 * Math.max(0.2, rend.zoomCfg.glide)) return
  const to = stepLevel(rend.level, e.deltaY < 0 ? 1 : -1); if (to === rend.level) return
  wheelAt = performance.now(); const m = localXY(e.clientX, e.clientY); rend.goLevel(to, null, m.x, m.y)
}, { passive: false })
function tapAt(e: PointerEvent) {
  if (!sim || !running || sim.over) return
  const p = toWorld(e.clientX, e.clientY), l = localXY(e.clientX, e.clientY)
  if (armedPower) { orders.power(sim, armedPower, p); armedPower = null; drainEvents(); ui(); return }
  if (tapPost(l)) return
  // the second tap of a double-tap goes by place: picking a squad widens its tag, which can shuffle another one under the finger
  if (lastPick && isSecondTap(lastPick, l, performance.now())) { typeTap(lastPick.key); return }
  // (chips on the map edge catch a wider tap, so a near miss doesn't send anyone to the edge)
  const near = (t: { x: number; y: number; w: number; h: number }, edge?: boolean) => { const px = edge ? 12 : 4, py = edge ? 10 : 6; return l.x >= t.x - px && l.x <= t.x + t.w + px && l.y >= t.y - py && l.y <= t.y + t.h + py }
  const tag = rend.tagRects.find(t => near(t, t.edge)), goal = rend.goalRects.find(t => near(t, true))
  let best: Squad | null = null, bd = Math.max(16, 26 / rend.view.sc)
  for (const u of sim.units) if (u.alive && u.side === 'khaki' && u.squad.role !== 'convoy' && u.squad.role !== 'ally') { const d = dist(u, p) - (u.armored ? 12 : 0); if (d < bd) { bd = d; best = u.squad } }
  // a finger with squads picked is giving an order, whatever tag or men it lands on
  const hit = tag?.sq ?? (goal ? null : best)
  if (hit && e.pointerType !== 'mouse' && !nobodyPicked()) {
    // (except the one picked squad's own chip on the map edge, which brings the map round to it)
    if (tag?.edge && hit === selected && !allSel && !group) { const c = centroid(hit.members.filter(m => m.alive)); rend.centerOn(c.x, c.y); return }
    pressOrder(e.clientX, e.clientY, e.pointerId, true); finishSpot(); return
  }
  // a chip on the map edge stands for a squad off screen: tapping it also brings the map round to that squad
  // (an ally takes no orders: tapping its chip only brings the map round)
  if (tag) { const ally = tag.sq.role === 'ally'; if (!ally) { if (typeTap(tag.sq, l)) return; select(tag.sq) } if (tag.edge) { const c = centroid(tag.sq.members.filter(m => m.alive)); rend.centerOn(c.x, c.y) } return }
  // a red chip on the edge points at a goal off screen: tapping it brings the map round to it, picks untouched
  if (goal) { rend.centerOn(goal.gx, goal.gy); return }
  if (best) { if (!typeTap(best, l)) select(best); return }
  if (!selected) { if (pickDied) askForPick(ut(touchUI ? 'tips.pickFirst' : 'tips.selectMouse')); return }
  // open ground (or an enemy, a job, a truck): a finger's tap sends the picked squads there, the same as a press let go
  // without dragging (two fingers pan, and the card lets go of a squad). A left-click unpicks; the right button orders.
  if (e.pointerType === 'mouse') return deselect()
  pressOrder(e.clientX, e.clientY, e.pointerId, true); finishSpot()
}
// the zoom button switches between Out and In; zooming in goes to the picked squad if there is one
$('zoomBtn').addEventListener('click', () => {
  const to = otherLevel(rend.level), al = to > rend.level && selected && !allSel && !group ? selected.members.filter(m => m.alive) : []
  rend.goLevel(to, al.length ? centroid(al) : null); uiZoom()
})
/** The button shows what a press does next. Checked every frame, since a pinch, the wheel or a new mission moves the level too. */
let zoomShown = -1
function uiZoom() {
  if (rend.level === zoomShown) return
  zoomShown = rend.level
  const goesIn = otherLevel(zoomShown) > zoomShown, b = $('zoomBtn')
  b.innerHTML = icon(goesIn ? 'zoomIn' : 'zoomOut'); b.setAttribute('aria-label', goesIn ? 'Zoom in' : 'Zoom out')
}

const LP_MS = 420, LP_SHOW = 110
let lp: { cx: number; cy: number; id: number; raf: number } | null = null
const lpRing = document.createElement('div'); lpRing.className = 'lpring'; lpRing.hidden = true; mapwrap.appendChild(lpRing)
const wrapXY = (cx: number, cy: number) => { const r = mapwrap.getBoundingClientRect(); return { x: cx - r.left, y: cy - r.top } }
function lpStart(cx: number, cy: number, id: number) {
  lpCancel(); if (!sim || !running || sim.over || armedPower) return
  const t0 = performance.now(), w = wrapXY(cx, cy)
  lp = { cx, cy, id, raf: 0 }
  const step = (now: number) => {
    if (!lp) return; const el = now - t0
    if (el > LP_SHOW) { lpRing.hidden = false; lpRing.style.left = w.x + 'px'; lpRing.style.top = w.y + 'px'; lpRing.style.setProperty('--p', Math.min(1, (el - LP_SHOW) / (LP_MS - LP_SHOW)).toFixed(3)) }
    if (el >= LP_MS) { const { cx: x, cy: y, id } = lp; lpCancel(); if (drag) drag.lpFired = true; try { navigator.vibrate?.(12) } catch (_) { /* */ } if (nobodyPicked()) startSweep(x, y, id); else pressOrder(x, y, id); return }
    lp.raf = requestAnimationFrame(step)
  }
  lp.raf = requestAnimationFrame(step)
}
function lpCancel() { if (lp) cancelAnimationFrame(lp.raf); lp = null; lpRing.hidden = true }
// What did you press on? An enemy, a friend, or open ground (maybe an enemy objective).
type PressCtx = { kind: 'enemy' | 'friend'; u: Unit } | { kind: 'ground' }
/** What's under a long-press: a seen enemy, one of your tanks or trucks, or just ground. */
function pressContext(p: { x: number; y: number }, mine: Set<Squad>): PressCtx {
  const r = Math.max(14, 22 / rend.view.sc)
  let best: Unit | null = null, bd = r
  for (const u of sim!.units) if (u.alive && u.side === 'olive' && sim!.visK.has(u)) { const d = dist(u, p) - (u.armored ? 14 : 0); if (d < bd) { bd = d; best = u } }
  if (best) return { kind: 'enemy', u: best }
  bd = r + 14
  for (const u of sim!.units) if (u.alive && u.side === 'khaki' && (u.armored || u.squad.role === 'convoy') && !mine.has(u.squad)) { const d = dist(u, p); if (d < bd) { bd = d; best = u } }
  if (best) return { kind: 'friend', u: best }
  return { kind: 'ground' }
}
/** A long press (or right-click): on one of your tanks or trucks, escort it. Anywhere else: pick a spot, then
 *  drag for its circle and facing. A quick tap means the spot itself, even beside one of your tanks: only a
 *  hold escorts those (trucks and allies take a tap too). With nobody picked (only a right-click gets here then), the order goes to everyone,
 *  unless the squads you had picked have just died. */
function pressOrder(cx: number, cy: number, pid: number, tap = false) {
  if (!sim || !running || sim.over) return
  const p = toWorld(cx, cy)
  armedPower = null
  if (pickDied) return askForPick(ut(touchUI ? 'tips.pickFirst' : 'tips.selectMouse')) // (the squad you meant is gone: don't send everyone instead)
  if (!(selected && selected.members.some(m => m.alive))) { selectAll(); if (!selected) return }
  const squads = selSquads()
  // engineers picked and the press is on a bridge, gate, building or minefield marked for them: do the job
  const crews = squads.filter(hasEngineers), job = crews.length ? jobAt(sim, p, Math.max(10, 18 / rend.view.sc)) : null
  if (job) {
    crews.forEach((q, i) => orders.job(sim!, q, job, i > 0)); doneTip('jobs')
    cancelSpot(); wheelHint = ''; drainEvents(); ui(); return
  }
  const ctx = pressContext(p, new Set(squads))
  if (ctx.kind === 'friend' && !(tap && liveSquads().includes(ctx.u.squad))) {
    for (const q of squads) if (q !== ctx.u.squad) orders.escort(sim, q, ctx.u.x, ctx.u.y, ctx.u)
    cancelSpot(); wheelHint = ''; drainEvents(); ui(); return
  }
  // open ground (or an enemy): the press stays down while they choose the circle and the facing, then lets go
  const w = toWorld(cx, cy)
  spotDrag = { id: pid, from: w, to: w, sx: cx, sy: cy, squads, moved: false }; updateSpotAim()
}

// ---------------- area select: hold with nobody picked, a circle grows; slide to paint; let go ----------------
// (Halo Wars style, Matt's pick.) The squads the circle touches light up as it goes; letting go picks them.
const nobodyPicked = () => !(selected && selected.members.some(m => m.alive))
let sweep: { id: number; t0: number; pts: { x: number; y: number }[]; tip: boolean; raf: number } | null = null
const sweepR = () => sweep ? sweepRadius((performance.now() - sweep.t0) / 1000, phoneQ() ? { ...HUD.sweep, startPx: HUD.sweep.phoneStartPx, maxPx: HUD.sweep.phoneMaxPx } : HUD.sweep) / rend.view.sc : 0
function sweepShow() {
  if (!sweep) return
  const r = sweepR(); rend.sweepAim = { pts: sweep.pts, r }
  pickGroup(sweptSquads(liveSquads(), sweep.pts, r), true)
}
function startSweep(cx: number, cy: number, id: number) {
  if (!sim || !running || sim.over) return
  sweep = { id, t0: performance.now(), pts: [toWorld(cx, cy)], tip: false, raf: 0 }
  const grow = () => { if (!sweep) return; sweepShow(); sweep.raf = requestAnimationFrame(grow) }
  grow()
}
function sweepTo(cx: number, cy: number) {
  if (!sweep) return
  // the trail keeps a circle every quarter radius (solid paint without piling up points); in between, the last one rides the finger
  const p = toWorld(cx, cy), pts = sweep.pts
  if (sweep.tip) pts.pop()
  const fixed = pts[pts.length - 1]
  pts.push(p); sweep.tip = Math.hypot(p.x - fixed.x, p.y - fixed.y) <= sweepR() / 4
  sweepShow()
}
function cancelSweep() { if (!sweep) return; cancelAnimationFrame(sweep.raf); sweep = null; rend.sweepAim = null; if (group || selected) deselect() }
function finishSweep() {
  const sw = sweep; if (!sw) return
  const r = sweepR(); cancelAnimationFrame(sw.raf); sweep = null; rend.sweepAim = null
  selected = null; allSel = false; group = null
  const caught = sweptSquads(liveSquads(), sw.pts, r)
  if (caught.length) { pickGroup(caught); doneTip('many') } else ui()
}

// ---------------- spot orders: hold, drag, let go ----------------
// The press that held long enough stays down: where it started is the spot, how far you drag is how far the
// squad may roam from it, which way you drag is the way they face. A plain press-and-release is a tight circle.
let spotDrag: { id: number; from: { x: number; y: number }; to: { x: number; y: number }; sx: number; sy: number; squads: Squad[]; moved: boolean } | null = null
function spotShape(d: NonNullable<typeof spotDrag>) {
  const dx = d.to.x - d.from.x, dy = d.to.y - d.from.y, len = Math.hypot(dx, dy)
  const r = clamp(len, STATS.spot.minRadius, STATS.spot.maxRadius)
  return { r, face: d.moved ? Math.atan2(dy, dx) : null }
}
function updateSpotAim() { if (spotDrag) { const s = spotShape(spotDrag); rend.spotAim = { from: spotDrag.from, to: spotDrag.to, r: s.r, face: s.face } } }
function cancelSpot() { spotDrag = null; rend.spotAim = null }
function finishSpot() {
  const d = spotDrag; cancelSpot()
  if (!d || !sim || sim.over) return
  const { r, face } = spotShape(d)
  // a press by a fort's wall means that wall when someone picked can break it (fingers are wider than logs)
  const wall = sim.walls.length ? wallAt(sim, d.from, Math.max(STATS.walls.press, 20 / rend.view.sc)) : null
  if (wall && d.squads.some(q => canBreak(sim!, q, wall))) d.from = wallMid(wall)
  for (const q of d.squads.filter(q => q.members.some(m => m.alive))) orders.spot(sim, q, d.from.x, d.from.y, r, face ?? undefined)
  wheelHint = ''; drainEvents(); doneTip('order'); queueTip('callin'); ui()
}

// ---------------- buttons and keys ----------------
// Pause opens the orders folder: the marked-up map, How to Play, and Sound (sound, music). Quit, Restart and Play sit along the bottom.
$('pauseBtn').addEventListener('click', () => theater ? theaterPause() : (paused && $('pf').hidden ? (paused = false, ui()) : openPause('orders')))
let restartArm = 0
// a two-tap guard on the buttons that throw the operation away
function armed(id: string, key: string) {
  const label = ut(key), sure = ut('pause.sure')
  const b = $(id)
  if (performance.now() > restartArm) { restartArm = performance.now() + 3000; b.textContent = sure; b.classList.add('warn'); setTimeout(() => { b.textContent = label; b.classList.remove('warn') }, 3000); return false }
  restartArm = 0; b.textContent = label; b.classList.remove('warn'); return true
}
$('restartBtn').addEventListener('click', () => { if (armed('restartBtn', 'pause.restart')) { $('pf').hidden = true; startGame(loadout) } })
// normal, fast, then slow for more reaction time (Matt's ask): 1x -> 2x -> half speed -> 1x
$('speedBtn').addEventListener('click', () => { if (theater) return theaterSpeed(); speedMul = speedMul === 1 ? 2 : speedMul === 2 ? 0.5 : 1; ui() })
$('soundBtn').addEventListener('click', () => { toggleSound(); settingsUi(); ui() })
$('musicBtn').addEventListener('click', () => { cycleMusic(); settingsUi(); ui() })
$('radioBtn').addEventListener('click', () => { cycleLevel('radio'); settingsUi(); ui() })
$('fxBtn').addEventListener('click', () => { cycleLevel('sfx'); settingsUi(); ui() })
$('lightBtn').addEventListener('click', () => {
  lightAt = (lightAt + 1) % LIGHTING.length; rend.setLighting(LIGHTING[lightAt].mode)
  try { localStorage.setItem('kao-lighting', LIGHTING[lightAt].mode) } catch (_) { /* */ }
  settingsUi(); ui()
})
$('sharpBtn').addEventListener('click', () => {
  sharpAt = (sharpAt + 1) % SHARP.length; rend.maxDpr = SHARP[sharpAt].dpr; rend.resize()
  try { localStorage.setItem('kao-sharp', SHARP[sharpAt].label) } catch (_) { /* */ }
  settingsUi(); ui()
})
// Browsers only let sound start inside a real press: a mouse button down, or a finger LIFTING (touchend/click).
// A finger's pointerdown doesn't count, so phones need the touchend/click listeners too.
for (const ev of ['pointerdown', 'touchend', 'click']) window.addEventListener(ev, () => { if (AUD.on) audioInit() }, { capture: true })
window.addEventListener('keydown', e => {
  if (!sim || !running || !$('brief').hidden || !$('qm').hidden || !$('ms').hidden) return
  const k = e.key.toLowerCase()
  if (!$('pf').hidden) { if (k === ' ' || k === 'escape') { e.preventDefault(); closePause() } return }
  if (k === ' ') { e.preventDefault(); if (!sim.over) openPause('orders'); return }
  if (sim.over) return
  if (k === '0') return selectAll()
  if (k >= '1' && k <= '9') return select(sim.squads.find(s => s.side === 'khaki' && s.role !== 'convoy' && s.role !== 'ally' && s.num === +k && s.members.some(m => m.alive)) ?? null)
  for (const pk of sim.powers) if (powerText(pk).key === k && sim.powerReady(pk)) { pressPower(pk); return }
  if (k === 'escape') { if (sweep) return cancelSweep(); if (!armedPower && !spotDrag) return deselect(); armedPower = null; cancelSpot(); ui(); return }
})

// ---------------- briefing: the orders folder ----------------
let bPage = 0; const B_PAGES = document.querySelectorAll('.bpage').length
const card = () => document.querySelector('#brief .brief-card')!
// The field manual's index tabs and pages live in the briefing folder, and move into the pause
// folder's Field manual tab mid-fight, so pausing never leaves the folder.
function manualTo(host: HTMLElement) { if ($('bTabs').parentElement !== host) host.append($('bTabs'), ...document.querySelectorAll('.bpage')) }
function manualPage(i: number) {
  bPage = clamp(i, 0, B_PAGES - 1)
  document.querySelectorAll<HTMLElement>('.bpage').forEach(el => { el.hidden = +el.dataset.p! !== bPage })
  document.querySelectorAll('.btab').forEach(el => el.setAttribute('aria-selected', String(+(el as HTMLElement).dataset.p! === bPage)))
}
function briefQuick() { manualTo($('briefBody')); card().classList.remove('manual-mode'); $('briefBody').scrollTop = 0; $('beginBtn').textContent = ut('brief.okay') }
function briefShow(i: number) {
  manualTo($('briefBody')); card().classList.add('manual-mode'); manualPage(i)
  $('briefBody').scrollTop = 0; $('beginBtn').textContent = ut(bPage < B_PAGES - 1 ? 'brief.next' : 'brief.okay')
}
document.querySelectorAll<HTMLElement>('.btab').forEach(el => el.addEventListener('click', () => { if ($('pf').hidden) briefShow(+el.dataset.p!); else { manualPage(+el.dataset.p!); $('pfSheet').scrollTop = 0 } }))
$('bManual').addEventListener('click', () => briefShow(0))
$('bPrev').addEventListener('click', () => (bPage ? briefShow(bPage - 1) : briefQuick()))
applyUiText()
mountScreenPic($('scrPic'), $('scrList'), () => { if (sim) rend.render({ squads: selSquads(), all: allSel }, armedPower) })
// {tap} and {drag on} in the static screens become this device's words, keeping a capital where there was one
for (const [sel, word] of [['.tap-word', tapWord()], ['.order-word', ut(touchUI ? 'device.dragOn' : 'device.rightDragOn')]]) document.querySelectorAll(sel).forEach(el => { el.textContent = /^[A-Z]/.test(el.textContent!) ? capFirst(word) : word })
document.querySelectorAll<HTMLElement>('[data-stat]').forEach(el => { el.textContent = String(el.dataset.stat!.split('.').reduce((o: any, k) => o?.[k], STATS)) })
function fitVV() { try { const h = window.visualViewport ? window.visualViewport.height : window.innerHeight; document.documentElement.style.setProperty('--vvh', Math.round(Math.min(h, window.innerHeight)) + 'px') } catch (_) { /* */ } }
// Phones keep the radio as a strip under the map; laptops move it into the side panel under Call in.
function placeRadio() { const r = $('radio'), onMap = radioHome(phoneQ()) === 'map', home = onMap ? $('mapwrap') : $('radioBox'); const b = $('banner'); if (b.parentElement !== (onMap ? $('mapwrap') : home)) { if (onMap) $('mapwrap').insertBefore(b, $('mapwrap').querySelector('.mapctl')); else home.insertBefore(b, home.querySelector('h3')!.nextSibling) } // laptop: tips sit in the side panel, never over the map
  if (r.parentElement !== home) { if (onMap) home.insertBefore(r, b); else home.appendChild(r); uiRadio() } }
placeRadio(); window.addEventListener('resize', () => { placeRadio(); uiRadio() })
fitVV(); window.addEventListener('resize', fitVV); window.visualViewport?.addEventListener('resize', fitVV)
$('beginBtn').addEventListener('click', () => { if (document.querySelector('#brief .manual-mode') && bPage < B_PAGES - 1) briefShow(bPage + 1); else startGame(loadout) })
const fileNo = (M: MissionDef) => { const c = CAMPAIGNS.findIndex(c => c.slots.some(s => 'mission' in s && s.mission === M.id)); return c < 0 ? null : c }
function where(M: MissionDef) {
  for (const c of CAMPAIGNS) for (const s of c.slots) if ('mission' in s && s.mission === M.id) return s.where
  return M.sub
}
/** The whole briefing, shown on the pre-mission screen and the pause folder: story, objective bullets, then the tip. */
function briefBody(m: MissionDef) {
  return briefingFor(m).html + (m.briefing.tip ? `<p class="sub">${ut('brief.tip', { tip: m.briefing.tip })}</p>` : '')
}
function fillBrief() {
  const B = briefingFor(mission), name = mission.name.replace(/^Operation\s+/i, '')
  $('bWhere').textContent = `${mission.biome} · ${where(mission)}${isSk(mission) ? ' · ' + codeText(codeOfId(mission.id)!) : ''}`
  $('bName').innerHTML = /^Operation\s/i.test(mission.name) ? `Operation<br>${name.replace(/[&<>]/g, '')}` : name.replace(/[&<>]/g, '')
  $('bOrders').innerHTML = briefBody(mission)
  if (sim) drawBriefMap($('bMap'), mission, sim, rend.paperGround(), B.marks)
  const c = fileNo(mission)
  $('briefEyebrow').textContent = isSk(mission) ? skLabel(mission) : c == null ? ut('brief.eyebrowFieldTest', { biome: mission.biome }) : ut('brief.eyebrow', { num: roman(c + 1), tab: CAMPAIGNS[c].tab })
  $('toMissions').textContent = ut(isSk(mission) ? 'brief.backSkirmish' : 'brief.back')
  $('brandSub').textContent = `${mission.name} · ${mission.sub.toLowerCase()}`
  $('bPowers').innerHTML = `<tr><th>${ut('manual.powerHead')}</th><th>${ut('manual.costHead')}</th><th>${ut('manual.doesHead')}</th></tr>` + mission.powers.map(k => { const P = STATS.powers[k] as any; return `<tr><td>${powerText(k).name}</td><td>${P.kind === 'timer' ? ut('manual.powerSecs', { n: P.cooldown }) : ut('manual.powerCp', { n: P.cost })}</td><td>${powerText(k).what}</td></tr>` }).join('')
}

// ---------------- pause: the orders folder ----------------
let pfTab: 'orders' | 'manual' | 'radio' = 'orders'
function openPause(tab: 'orders' | 'radio' | 'manual') {
  if (!sim || !running || sim.over) return
  settingsHome(); paused = true; if (tab === 'manual' && (pfTab !== 'manual' || $('bTabs').parentElement !== $('pfManual'))) { manualTo($('pfManual')); manualPage(0) }
  pfTab = tab
  const B = briefingFor(mission)
  $('pfClock').textContent = ut('pause.paused', { clock: $('clock').textContent! }); $('pfOp').textContent = mission.biome
  $('pfName').textContent = mission.name; $('pfOrders').innerHTML = briefBody(mission)
  drawBriefMap($('pfMap'), mission, sim, rend.paperGround(), B.marks)
  // the objectives as a checklist: ticked once khaki holds them
  // the checklist lists the points to take: the chips that are about an objective
  $('pfChecks').innerHTML = mission.hud(sim).flatMap(c => c.point ? [`<div><i>${c.point.ours ? '✓' : ''}</i>${ut(c.point.ours ? 'pause.hold' : 'pause.take', { name: c.point.name })}</div>`] : []).join('')
  document.querySelectorAll<HTMLElement>('#pf .ctab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.t === tab)))
  document.querySelectorAll<HTMLElement>('#pf .pf-sec').forEach(s => { s.hidden = s.dataset.t !== tab })
  $('pfSheet').scrollTop = 0; $('pf').hidden = false; ui()
}
function closePause() { $('pf').hidden = true; paused = false; ui() }
document.querySelectorAll<HTMLElement>('#pf .ctab').forEach(b => b.addEventListener('click', () => openPause(b.dataset.t as 'orders' | 'radio' | 'manual')))
$('pfBack').addEventListener('click', closePause)

// ---------------- leaving the app, and the phone's Back button ----------------
// Switching apps, locking the phone or changing tab mid-battle opens the pause folder and hushes the sound.
// The Soundtrack sheet may keep playing in the background.
document.addEventListener('visibilitychange', () => {
  const away = document.visibilityState === 'hidden'
  if (away) {
    if (theater) { theater.paused = true; ui() }
    else if (sim && running && !sim.over && !paused) { lpCancel(); cancelSweep(); cancelSpot(); rend.aim = null; ptrs.clear(); drag = null; openPause('orders') }
  }
  if (AUD.ctx && !muPlaying) { if (away) AUD.ctx.suspend().catch(() => {}); else AUD.ctx.resume().catch(() => {}) }
})
/** What Back does right now (the same as the button on screen that steps back), or null when Back should leave the game. */
function backStep(): (() => void) | null {
  const open = (id: string) => !$(id).hidden
  if (cinematicPlaying()) return skipCinematic
  if (open('bk')) return () => { $('bk').hidden = true }
  if (open('gm')) return () => { $('gm').hidden = true }
  if (open('cl')) return () => { $('cl').hidden = true }
  if (open('pf')) return closePause
  if (theater) return () => leaveTheater()
  if (open('end')) return openMissions
  if (open('qm')) return () => $('qmBack').click()
  if (open('brief')) return card().classList.contains('manual-mode') ? briefQuick : openMissions
  if (open('ms') && open('title')) return () => {} // the title is still fading out over the operations
  if (open('ms')) return skOpen || mrOpen || thOpen || muOpen || ioOpen || stOpen || chOpen
    ? () => { skOpen = mrOpen = thOpen = muOpen = ioOpen = stOpen = chOpen = false; renderMissions() }
    : () => { $('ms').hidden = true; openTitle() }
  if (sim && running) return () => { if (!sim!.over) openPause('orders') } // once it's over, the report is about to open
  return null
}
// Each Back press uses up one history entry, so a stack of spares is kept, topped up on every tap.
// They must be added during a tap: Chrome's Back skips entries a page adds on its own, and the game would close.
// (That is also why nothing is added while handling Back itself. Tested with the browser's own Back arrow.)
// Not inside the labs' frames, where Back belongs to the lab.
if (window.parent === window) {
  const SPARES = 20
  const depth = () => Number(history.state?.kao) || 0
  let at = depth(), unwinding = false
  document.addEventListener('click', () => { if (!backStep() || unwinding) return; for (at = depth(); at < SPARES;) history.pushState({ kao: ++at }, '') })
  window.addEventListener('popstate', () => {
    const was = at; at = depth()
    if (unwinding) { unwinding = false; return }
    if (at >= was) return // Forward
    const go = backStep()
    if (go) go()
    // back at the title: drop the spares, so the next Back leaves the game
    if (!backStep()) { if (at) { unwinding = true; history.go(-at) } else if (!go) history.back() }
  })
}
$('pfAbandon').addEventListener('click', () => { if (armed('pfAbandon', 'pause.quit')) { $('pf').hidden = true; paused = false; openMissions() } })

// ---------------- quartermaster: requisition form QM-7, a read-only look at what the mission issues.
// A side page of the briefing (its own button there), never a step on the way to the battle. ----------------
function openQM() {
  musicStop(); loadout = loadPowers(mission); running = false; $('qm').hidden = false; renderQM()
  if (sim && !phoneQ()) drawBriefMap($('qmMap'), mission, sim, rend.paperGround(), briefingFor(mission).marks) } // the desk layout shows the marked map beside the form
function renderQM() {
  $('qmOp').textContent = mission.name.replace(/^Operation\s+/i, '')
  $('qmPowers').innerHTML = loadout.length ? loadout.map(k => {
    const P = STATS.powers[k] as any
    return `<div class="qrow"><span><b>${powerText(k).name}</b><small>${powerText(k).what}</small></span><span class="iss">${P.kind === 'timer' ? ut('qm.timer', { n: P.cooldown }) : ut('qm.cp', { n: P.cost })}</span></div>`
  }).join('') : `<div class="qrow"><span><b>${ut('qm.none')}</b><small>${ut('qm.noneSub')}</small></span><span></span></div>`
  const ids = (mission.specials ?? Object.keys(STATS.specials)).filter(k => sim?.roster.includes(k))
  $('qmSquads').innerHTML = `<div class="qrow"><span><b>${STATS.riflemen.label}</b><small>${STATS.riflemen.beats}</small></span><span class="iss">${ut('qm.costs', { n: STATS.riflemen.cost })}</span></div>`
    + ids.map(k => { const S = STATS.specials[k]; return `<div class="qrow"><span><b>${S.label}</b><small>${S.beats}</small></span><span class="iss">${ut('qm.costs', { n: S.cost })}</span></div>` }).join('')
}
$('qmDeploy').addEventListener('click', () => startGame(loadout))
for (const id of ['qmBack', 'qmPrev']) $(id).addEventListener('click', () => { $('qm').hidden = true; $('brief').hidden = false; briefQuick() })
$('bQM').addEventListener('click', () => { $('brief').hidden = true; openQM() })

// ---------------- title screen: painted scene, opens silent; first press = the theme + title, Start = fade out ----------------
// the look, words and music come from src/data/title.ts (tuned in /title/)
let titleAwake = false
/** /play/?ending: the title's Start plays the ending instead of opening the operations (the press gives the sound its first gesture). */
let replayEnding = new URLSearchParams(location.search).has('ending')
function openTitle() {
  titleAwake = false; const t = $('title'); t.hidden = false; t.classList.remove('awake', 'leaving')
  $('titleStart').hidden = true; $('titlePress').hidden = false; applyTitleLook(t)
  requestAnimationFrame(() => paintTitleScene($('titleCv')))
}
function wakeTitle() {
  if (titleAwake) return; titleAwake = true
  audioInit(); musicTitle(titleSettings().music.theme)
  $('title').classList.add('awake'); $('titlePress').hidden = true; $('titleStart').hidden = false
  setTimeout(() => $('titleStart').focus({ preventScroll: true }), 50)
}
function leaveTitle() {
  if (!titleAwake || $('title').classList.contains('leaving')) return
  if (replayEnding) { replayEnding = false; startEnding(); return }
  const fade = titleSettings().music.fade; musicFadeOut(fade); openMissions()
  const t = $('title'); t.style.setProperty('--t-fade', fade + 's'); t.classList.add('leaving'); setTimeout(() => { t.hidden = true; stopTitleScene() }, fade * 1000 + 50)
}
// wake on click (a finger lift), not pointerdown: phones only allow sound to start on the lift
$('title').addEventListener('click', () => { if (!titleAwake) wakeTitle() })
$('titleStart').addEventListener('click', leaveTitle)
window.addEventListener('keydown', e => {
  if ($('title').hidden) return
  e.stopImmediatePropagation()
  if (!titleAwake) { wakeTitle(); e.preventDefault() } else if (e.key === 'Enter' || e.key === ' ') { leaveTitle(); e.preventDefault() }
}, true)
// repaint the layers after a resize settles (each repaint restarts the pan)
let titleResize = 0
window.addEventListener('resize', () => { if ($('title').hidden) return; clearTimeout(titleResize); titleResize = window.setTimeout(() => { if (!$('title').hidden) paintTitleScene($('titleCv')) }, 150) })

// ---------------- operations: the campaign index, one chapter per tab ----------------
let msTab = 0
function bestOf(id: string): any { try { return JSON.parse(localStorage.getItem(`kao2-best-${id}`) || '{}') || {} } catch (_) { return {} } }
const RC = ['', 'b', 's', 'g']
const medalDots = (best: any) => `<span class="dmedals">${['speed', 'carnage', 'thrift'].map(k => `<i class="${RC[best[k] || 0]}" title="${k}"></i>`).join('')}</span>`
function openMissions() {
  musicStop(); running = false; ['brief', 'qm', 'end', 'pf'].forEach(id => ($(id).hidden = true))
  const c0 = fileNo(mission); if (c0 != null) msTab = c0
  skOpen = isSk(mission); mrOpen = false; thOpen = false; muOpen = false; ioOpen = false; stOpen = false; chOpen = false
  renderMissions(); $('ms').hidden = false
}
/** the skirmish sheet is open in place of the campaign index */
let skOpen = false
/** the Medal room sheet is open in place of the campaign index */
let mrOpen = false
/** the Theater sheet is open in place of the campaign index */
let thOpen = false
/** ...showing its films instead of its battles; the films' little pictures, each painted once */
let thFilms = false
// defeats from before they were remembered: the lost battles the Theater still has open their films
try { if (localStorage.getItem(FILMS_KEY) === null) for (const r of theaterList()) if (r.result === 'lose') keepLoss(r.mapData.biome, localStorage) } catch (_) { /* */ }
const stills = new Map<string, HTMLCanvasElement>()
/** the Soundtrack sheet is open in place of the campaign index, and the song playing on it */
let muOpen = false, muPlaying = ''
/** the Intel sheet is open in place of the campaign index, which file is showing, and the running blueprint viewer */
let stOpen = false
/** the charity sheet is open in place of the campaign index (src/data/charity.ts) */
let chOpen = false
let charity: CharitySettings = CHARITY
const esc = (t: string) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
let ioOpen = false, ioSel = '', ioView: ReturnType<typeof mountBlueprint> | null = null
const skFilter: SkFilter = { biome: null, goal: null, tier: null }
try { Object.assign(skFilter, JSON.parse(localStorage.getItem('kao2-skirmish') || '{}').filter ?? {}) } catch (_) { /* */ }
/** codes played lately (so Random doesn't deal the same map twice running) */
let skRecent: string[] = []
try { skRecent = JSON.parse(localStorage.getItem('kao2-skirmish') || '{}').recent ?? [] } catch (_) { /* */ }
const skSave = () => { try { localStorage.setItem('kao2-skirmish', JSON.stringify({ filter: skFilter, recent: skRecent.slice(-12) })) } catch (_) { /* */ } }
const SK_WORD: Record<string, string> = { ...Object.fromEntries(Object.entries(BIOMES).map(([k, v]) => [k, v.name])), hold: ut('skirmish.hold'), destroy: ut('skirmish.destroy'), escort: ut('skirmish.escort'), survive: ut('skirmish.survive'), easy: ut('skirmish.light'), medium: ut('skirmish.normal'), hard: ut('skirmish.heavy') }
/** Skirmish difficulties open so far: campaign chapters cleared unlock them (Light always; see sim/campaign.ts) */
const skTiers = () => skirmishUnlocks(progress().cleared, chapterUnlocks(CAMPAIGNS), playtest || brass())
/** A code to show how one looks. */
const SK_EXAMPLE = () => codeText({ biome: 'desert', n: 42 })
function renderSkirmish() {
  const un = skTiers(), clear = un.clear
  if (skFilter.tier && clear[skFilter.tier]) skFilter.tier = null
  if (skFilter.goal && clear[skFilter.goal]) skFilter.goal = null
  const row = (label: string, k: keyof SkFilter, opts: readonly string[]) =>
    `<div class="skrow"><span class="tsmall">${label}</span><div class="skchips" role="group" aria-label="${label}">${['', ...opts].map(o => { const lock = (k === 'tier' || k === 'goal') && o && clear[o] ? clear[o] : 0; return `<button type="button" class="skchip${lock ? ' sklocked' : ''}"${lock ? ` title="${ut('skirmish.lockedTip', { num: roman(lock) })}"` : ''} data-k="${k}" data-v="${o}"${lock ? ' disabled' : ''} aria-pressed="${(skFilter[k] ?? '') === o}">${o ? SK_WORD[o] : ut('skirmish.any')}${lock ? `<small>${ut('skirmish.locked', { num: roman(lock) })}</small>` : ''}</button>` }).join('')}</div></div>`
  const n = dealCode(SKIRMISH_CODES, skFilter, Math.random, [], un) ? 1 : 0
  $('msSheet').innerHTML = `<h2 class="stencil camp-h">${ut('skirmish.title')}</h2>`
    + row(ut('skirmish.ground'), 'biome', SK_SHOWN) + row(ut('skirmish.goal'), 'goal', SK_GOALS) + row(ut('skirmish.forces'), 'tier', SK_TIERS)
    + `<button type="button" class="skgo" id="skGo"${n ? '' : ' disabled'}>${ut(n ? 'skirmish.random' : !un.tiers.length || !un.goals.length ? 'skirmish.shut' : 'skirmish.none')}</button>`
    + `<form class="skcode" id="skForm"><input id="skCode" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="${ut('skirmish.codeHint', { code: SK_EXAMPLE() })}" aria-label="${ut('skirmish.codeHint', { code: SK_EXAMPLE() })}"><button type="submit">${ut('skirmish.codePlay')}</button></form>`
    + `<div class="sheet-foot"><span id="skNote">${skRecent.length ? ut('skirmish.last', { code: skRecent[skRecent.length - 1] }) : ut('skirmish.fresh')}</span><span class="pencil-w">${ut('skirmish.noMedals')}</span></div>`
  $('msSheet').querySelectorAll<HTMLElement>('.skchip').forEach(b => b.addEventListener('click', () => { (skFilter as any)[b.dataset.k!] = b.dataset.v || null; skSave(); renderSkirmish() }))
  $('skGo').addEventListener('click', () => { const c = dealCode(SKIRMISH_CODES, skFilter, Math.random, skRecent, skTiers()); if (c) playSkirmish(c) })
  $('skForm').addEventListener('submit', e => {
    e.preventDefault(); const c = parseCode(($('skCode') as HTMLInputElement).value)
    const cl = skTiers().clear, lockedAt = c ? Math.max(cl[codeTraits(c).tier] ?? 0, cl[codeTraits(c).goal] ?? 0) : 0
    if (c && lockedAt) $('skNote').textContent = ut('skirmish.lockedCode', { num: roman(lockedAt) })
    else if (c) playSkirmish(c); else $('skNote').textContent = ut('skirmish.badCode', { code: SK_EXAMPLE() })
  })
}
function playSkirmish(c: SkCode) {
  skRecent = [...skRecent.filter(x => x !== codeText(c)), codeText(c)]; skSave()
  // making the map takes a moment on a phone: show it's happening first
  const go = $('msSheet').querySelector<HTMLButtonElement>('#skGo'); if (go) { go.textContent = ut('skirmish.drawing'); go.disabled = true }
  setTimeout(() => pickMission(skirmishId(c)), 30)
}
function renderMissions() {
  // missions made in the map lab that no campaign lists yet get a tab of their own, in playtest only
  const loose = MISSIONS.filter(M => fileNo(M) == null)
  const tabs = [...CAMPAIGNS.map(c => c.tab), ...(loose.length && playtest ? [ut('ops.fieldTests')] : [])]
  if (msTab >= tabs.length) msTab = 0
  renderSlips()
  $('msTabs').hidden = skOpen || mrOpen || thOpen || muOpen || ioOpen || stOpen || chOpen
  settingsHome()
  if (ioView) { ioView.stop(); ioView = null }
  if (!muOpen && muPlaying) { muPlaying = ''; musicStop() }
  if (skOpen) { renderSkirmish(); return }
  if (mrOpen) { renderMedalRoom(); return }
  if (thOpen) { renderTheaterSheet(); return }
  if (muOpen) { renderSoundtrack(); return }
  if (ioOpen) { renderIntel(); return }
  if (stOpen) { renderSettingsTab(); return }
  if (chOpen) { renderCharity(); return }
  const P = progress()
  $('msTabs').innerHTML = tabs.map((t, i) => `<button type="button" class="ctab${P.chapters[i] === 'locked' ? ' locked' : ''}" role="tab" data-i="${i}" aria-selected="${i === msTab}">${t}</button>`).join('')
  $('msTabs').querySelectorAll<HTMLElement>('.ctab').forEach(b => b.addEventListener('click', () => { msTab = +b.dataset.i!; renderMissions() }))
  // many chapters: the tabs scroll sideways; keep the open one in view
  requestAnimationFrame(() => { const t = $('msTabs'), sel = t.querySelector<HTMLElement>('[aria-selected="true"]'); if (sel) t.scrollLeft = Math.max(0, Math.min(t.scrollLeft, sel.offsetLeft - 8), sel.offsetLeft + sel.offsetWidth - t.clientWidth + 8) })
  const row = (n: number, M: MissionDef | null, name: string, sub: string, right: string) =>
    `<button type="button" class="op" ${M ? `data-m="${M.id}"` : 'disabled'}><span>${String(n).padStart(2, '0')}</span><span><b>${name}</b><small>${sub}</small></span><span>${right}</span></button>`
  let html = '', done = 0, total = 0
  if (msTab < CAMPAIGNS.length) {
    const c = CAMPAIGNS[msTab]
    const shut = P.chapters[msTab] === 'locked'
    html += `<div class="tsmall">${ut('ops.chapter', { num: roman(msTab + 1), total: roman(CAMPAIGNS.length), tab: c.tab })}</div><h2 class="stencil camp-h">${c.title}</h2><p class="camp-line">${shut ? ut('ops.chapterShut', { num: roman(msTab), tab: CAMPAIGNS[msTab - 1].tab }) : c.line}</p>`
    let nextShown = false
    c.slots.forEach((s, i) => {
      const M = 'mission' in s ? MISSIONS.find(m => m.id === s.mission) ?? null : null
      if (!M) { html += row(i + 1, null, ut('ops.planning'), 'plan' in s ? s.plan : s.where, `<span class="soon">${ut('ops.soon')}</span>`); return }
      const best = bestOf(M.id), won = isWon(best), locked = P.missions[M.id] === 'locked'; total++; if (won) done++
      const right = locked ? `<span class="soon">${ut('ops.locked')}</span>` : won || nextShown ? medalDots(best) : `<span class="next">${ut('ops.next')}</span>`
      if (!won && !locked) nextShown = true
      html += row(i + 1, locked ? null : M, M.name.replace(/^Operation\s+/i, ''), 'where' in s ? s.where : M.sub, right)
    })
  } else {
    html += `<div class="tsmall">${ut('ops.unassigned')}</div><h2 class="stencil camp-h">${ut('ops.fieldTests')}</h2><p class="camp-line">${ut('ops.fieldTestsLine')}</p>`
    loose.forEach((M, i) => { total++; if (isWon(bestOf(M.id))) done++; html += row(i + 1, M, M.name.replace(/^Operation\s+/i, ''), M.sub, medalDots(bestOf(M.id))) })
  }
  html += `<div class="sheet-foot"><span>${codes.length ? `<b class="ptest">${ut('cheats.mark')}</b> · ` : ''}${playtest ? `<b class="ptest">${ut('ops.playtestTag')}</b> · ${ut('ops.playtestRest')} · <button type="button" class="dlink" data-ending>${ut('ending.watch')}</button>` : ut('ops.tapToOpen')}</span><span class="pencil-w">${ut('ops.done', { done, total })}</span></div>`
  $('msSheet').innerHTML = html
  $('msSheet').querySelectorAll<HTMLElement>('.op[data-m]').forEach(b => b.addEventListener('click', () => pickMission(b.dataset.m!)))
}
/** Medal colours by rank (0 = none). */
const MEDAL_COLOR = () => ['', ut('report.bronze'), ut('report.silver'), ut('report.gold')]
const MR_DISC = ['', 'b', 's', 'g']
const MR_NAME = () => [ut('medals.speed'), ut('medals.carnage'), ut('medals.thrift')]
/** The Medal room: one line per operation, three discs (bronze, silver, gold when earned, dashed when not) and its ribbons. */
let mrRow = ''
function renderMedalRoom() {
  const R = medalRoom(MISSIONS, bestOf), nm = MR_NAME()
  const detail = (r: (typeof R.rows)[number]) => `<div class="mrdetail">${r.medals.map((k, i) => `<p class="${k ? 'on' : ''}"><b>${k ? '✓ ' : ''}${nm[i]}${k ? ` (${MEDAL_COLOR()[k]})` : ''}</b><span>${r.goals[i]}</span></p>`).join('')}${r.ribbons.map(x => `<p class="${x.on ? 'on' : ''}"><b>${x.on ? '✓ ' : ''}${x.name}</b><span>${x.how}</span></p>`).join('')}</div>`
  $('msSheet').innerHTML = `<h2 class="stencil camp-h">${ut('medals.title')}</h2><p class="camp-line">${ut('medals.count', { on: R.medalsOn, n: R.medalsAll, done: R.ribbonsOn, total: R.ribbonsAll })}</p>`
    + (R.rows.length ? R.rows.map(r => `<button type="button" class="mrrow${mrRow === r.id ? ' open' : ''}" data-id="${r.id}" aria-expanded="${mrRow === r.id}"><b class="mrname">${r.name.replace(/^Operation\s+/i, '')}</b><span class="mrdiscs">${r.medals.map((k, i) => `<i class="mrdisc ${MR_DISC[k]}" title="${nm[i]}: ${r.goals[i]}"></i>`).join('')}</span><span class="mrribs">${r.ribbons.map(x => `<i class="mrrib${x.on ? ' on' : ''}" title="${x.name}: ${x.how}"><span>${x.name}</span></i>`).join('')}</span>${mrRow === r.id ? detail(r) : ''}</button>`).join('') : `<p class="camp-line">${ut('medals.empty')}</p>`)
    + `<div class="sheet-foot"><span>${ut('medals.tapRow')}</span></div>`
  $('msSheet').querySelectorAll<HTMLElement>('.mrrow').forEach(b => b.addEventListener('click', () => { mrRow = mrRow === b.dataset.id ? '' : b.dataset.id!; renderMedalRoom() }))
}
/** The Theater's heading, and its switch between battles and films. */
const thHead = () => `<div class="thhead"><h2 class="stencil camp-h">${ut('theater.title')}</h2><div class="skchips thtabs" role="group">${([['', ut('theater.battles')], ['1', ut('theater.films')]] as const).map(([v, k]) => `<button type="button" class="skchip" data-v="${v}" aria-pressed="${thFilms === !!v}">${k}</button>`).join('')}</div></div>`
function wireThSwitch() { $('msSheet').querySelectorAll<HTMLElement>('.thtabs .skchip').forEach(b => b.addEventListener('click', () => { thFilms = !!b.dataset.v; renderTheaterSheet() })) }
/** The Theater's films: every chapter's opening, the film that ends the campaign, and every ground's film after a lost battle. A film opens with its chapter (sim/films.ts). */
function renderFilms() {
  const lost = lostGrounds(localStorage)
  const L = filmList(CAMPAIGNS, progress().chapters, Object.keys(CINEMATICS), LOSS.on ? Object.keys(LOSS_ACTS) : [], g => playtest || brass() || lost.includes(g), id => missionById(id)?.terrain.biome, id => playtest || brass() || isWon(bestOf(id)))
  const chapter = (c: number) => ut('cine.chapter', { num: roman(c + 1) })
  const tile = (kind: 'open' | 'loss', f: (typeof L.openings)[number], name: string) => `<button type="button" class="thfilm${f.open ? '' : ' locked'}" data-kind="${kind}" data-id="${f.id}"${f.open ? '' : ' disabled'}><span class="thpic">${f.open ? '' : `🔒<small>${kind === 'loss' ? ut('theater.sealedLoss', { place: BIOMES[f.id as keyof typeof BIOMES].name }) : ut('theater.sealedNote', { chapter: chapter(f.chapter) })}</small>`}</span><b class="mrname">${f.open ? name : ut('theater.sealed')}</b></button>`
  const won = L.victory?.open
  const victory = L.victory ? [`<button type="button" class="thfilm${won ? '' : ' locked'}" data-kind="end" data-id="end"${won ? '' : ' disabled'}><span class="thpic">${won ? '' : `🔒<small>${ut('theater.sealedVictory')}</small>`}</span><b class="mrname">${won ? ENDING.name : ut('theater.sealed')}</b></button>`] : []
  const group = (title: string, tiles: string[]) => (tiles.length ? `<section class="thgroup"><h3 class="tsmall">${title}</h3><div class="thgrid">${tiles.join('')}</div></section>` : '')
  $('msSheet').innerHTML = `${thHead()}<div class="thfilms">`
    + group(ut('theater.openings'), L.openings.map(f => tile('open', f, CINEMATICS[f.id].title || CAMPAIGNS[f.chapter].title))) + group(ut('theater.losses'), L.losses.map(f => tile('loss', f, LOSS.names[f.id] ?? ''))) + group(ut('theater.victory'), victory) + '</div>'
    + `<div class="sheet-foot thfoot"><span>${ut('theater.tapFilm')}</span></div>`
  wireThSwitch()
  const tiles = [...$('msSheet').querySelectorAll<HTMLElement>('.thfilm:not(.locked)')]
  for (const b of tiles) b.addEventListener('click', () => (b.dataset.kind === 'end' ? startEnding(false, null, backToFilms) : b.dataset.kind === 'loss' ? playLoss(b.dataset.id!, () => {}, true) : playOpening(filmChapter(b.dataset.id!), CINEMATICS[b.dataset.id!])))
  // the pictures are painted one at a time after the sheet is up, so it opens at once
  const next = () => {
    const b = tiles.shift(); if (!b?.isConnected) return
    const id = b.dataset.id!, loss = b.dataset.kind === 'loss', key = b.dataset.kind + id, had = stills.get(key)
    if (!had) stills.set(key, b.dataset.kind === 'end' ? endingPicture() : loss ? filmStill(lossOf(id), LOSS_ACTS[id].still, 320, 180) : filmStill(CINEMATICS[id], CINEMATICS[id].seconds * 0.55, 320, 180))
    b.querySelector('.thpic')!.appendChild(stills.get(key)!)
    if (had) next(); else setTimeout(next, 0)
  }
  next()
}
/** The Theater's films again, after a film that took over the whole screen. */
function backToFilms() { openMissions(); thOpen = thFilms = true; renderMissions() }
/** The victory film's little picture: a shot of its reel, or the sandbox. */
function endingPicture() { const C = CINEMATICS[ENDING.still || ENDING.reel[0]]; return C ? filmStill(C, C.seconds * 0.55, 320, 180) : endingStill(320, 180) }
/** The Theater: the last few battles, newest first. Tap one to watch it back (view only, fog lifted). A code copies one out or adds one in. */
function renderTheaterSheet(note = '') {
  if (thFilms) { renderFilms(); return }
  const rows = theaterRows(theaterList()), stamp = { win: ut('theater.won'), lose: ut('theater.lost'), unfinished: ut('theater.left') }
  const when = (ms: number) => new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  $('msSheet').innerHTML = `${thHead()}<p class="camp-line">${note || ut('theater.count', { n: rows.length })}</p>`
    + (rows.length ? rows.map(r => `<div class="mrrow throw" data-id="${r.id}"><button type="button" class="thplay"><b class="mrname">${r.name.replace(/^Operation\s+/i, '')}</b><span class="thstamp ${r.result}">${stamp[r.result]} · ${fmtT(r.time)}</span></button><span class="thsub">${when(r.saved)}${r.old ? ' · ' + ut('theater.old') : ''}</span><span class="thbtns"><button type="button" class="thcopy">${ut('theater.copy')}</button></span></div>`).join('') : `<p class="camp-line">${ut('theater.empty')}</p>`)
    + `<form class="skcode thcode" id="thForm"><input id="thCode" type="text" autocomplete="off" spellcheck="false" placeholder="${ut('theater.codeHint')}" aria-label="${ut('theater.codeHint')}"><button type="submit">${ut('theater.add')}</button></form>`
    + `<div class="sheet-foot"><span>${ut('theater.tapRow')}</span></div>`
  wireThSwitch()
  $('msSheet').querySelectorAll<HTMLElement>('.throw').forEach(row => {
    const id = row.dataset.id!, game = () => theaterList().find(r => r.id === id)
    row.querySelector('.thplay')!.addEventListener('click', () => { const g = game(); if (!g || openTheater(g, 'menu') === false) renderTheaterSheet(ut('theater.broken')) })
    const cp = row.querySelector<HTMLElement>('.thcopy')!
    cp.addEventListener('click', async () => {
      const g = game(); if (!g) return
      const code = await battleCode(g), box = $('thCode') as HTMLInputElement; box.value = code; box.select()
      try { await navigator.clipboard.writeText(code) } catch (_) { /* the code is in the box to copy by hand */ }
      cp.textContent = ut('theater.copied')
    })
  })
  $('thForm').addEventListener('submit', async e => {
    e.preventDefault(); const v = ($('thCode') as HTMLInputElement).value; if (!v.trim()) return
    const r = await readBattleCode(v)
    renderTheaterSheet(!r.ok ? (r.why === 'notCode' ? ut('theater.notCode') : ut('theater.damaged')) : importBattle(r.battle) ? ut('theater.added') : ut('theater.full'))
  })
}
/** The visualizer: frequency bars of the song playing, in pencil on the sheet; a flat dashed line when it is quiet. Stops once the sheet is redrawn. */
function drawViz(cv: HTMLCanvasElement) {
  const g = cv.getContext('2d'); if (!g) return
  const N = 28, data = new Uint8Array(128), peak = new Array(N).fill(0)
  const frame = () => {
    if (!cv.isConnected) return
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
    const an = muPlaying ? musicAnalyser() : null
    if (an) an.getByteFrequencyData(data); else data.fill(0)
    const bw = w / N
    for (let i = 0; i < N; i++) {
      // low bands get fewer bins and the top ones more, so the bars move evenly across the song
      const a = Math.floor(Math.pow(i / N, 1.6) * 90), b = Math.max(a + 1, Math.floor(Math.pow((i + 1) / N, 1.6) * 90))
      let m = 0; for (let k = a; k < b; k++) m = Math.max(m, data[k])
      const v = m / 255; peak[i] = Math.max(v, peak[i] - 0.02)
      const bh = Math.max(2, v * h * 0.92)
      g.fillStyle = v > 0.7 ? '#b0362a' : '#6b6a3a'; g.fillRect(i * bw + 2, h - bh, bw - 4, bh)
      g.fillStyle = '#2a2418'; g.fillRect(i * bw + 2, h - Math.max(2, peak[i] * h * 0.92) - 3, bw - 4, 2)
    }
    requestAnimationFrame(frame)
  }
  frame()
}
/** The Soundtrack: one line per song; the ones whose operation you have beaten play on a tap. */
function renderSoundtrack() {
  const T = soundtrack(MISSIONS, id => brass() || isWon(bestOf(id))), on = T.filter(t => t.unlocked).length
  $('msSheet').innerHTML = `<h2 class="stencil camp-h">${ut('soundtrack.title')}</h2><p class="camp-line">${ut('soundtrack.count', { on, n: T.length })}</p><canvas class="muviz" id="muViz" aria-hidden="true"></canvas>`
    + (T.length ? T.map(t => `<button type="button" class="mrrow murow${t.unlocked ? '' : ' locked'}${muPlaying === t.id ? ' on' : ''}" data-id="${t.id}"${t.unlocked ? '' : ' disabled'}><b class="mrname">${t.unlocked ? t.name : ut('soundtrack.sealed')}</b><span class="mustate">${t.unlocked ? (muPlaying === t.id ? '■ ' + ut('soundtrack.playing') : '▶') : '🔒'}</span>${t.unlocked ? '' : `<span class="musub">${ut('soundtrack.locked', { name: t.from.replace(/^Operation\s+/i, '') })}</span>`}</button>`).join('') : `<p class="camp-line">${ut('soundtrack.empty')}</p>`)
    + `<div class="sheet-foot"><span>${ut('soundtrack.tapRow')}</span></div>`
  drawViz($('muViz') as HTMLCanvasElement)
  $('msSheet').querySelectorAll<HTMLButtonElement>('.murow:not(.locked)').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.id!
    if (muPlaying === id) { muPlaying = ''; musicStop() } else { audioInit(); muPlaying = id; musicTitle(id) }
    renderSoundtrack()
  }))
}
/** The Intel file: a blueprint you can spin and zoom, its code name and the survey team's notes. Files open when their operation is won with all three medals. */
function renderIntel() {
  if (ioView) { ioView.stop(); ioView = null }
  const F = intelFile(MISSIONS, playtest || brass() ? () => ({ won: true, speed: 1, carnage: 1, thrift: 1 }) : bestOf), on = F.filter(r => r.unlocked).length
  const cur = F.find(r => r.id === ioSel) ?? F.find(r => r.unlocked) ?? F[0]; ioSel = cur?.id ?? ''
  const medalName = (k: string) => ut('medals.' + k)
  const lockNote = (r: (typeof F)[number]) => { const n = r.from.replace(/^Operation\s+/i, ''); return r.won && r.missing.length ? ut('intel.lockedLeft', { name: n, list: r.missing.map(medalName).join(', ') }) : ut('intel.locked', { name: n }) }
  const body = !cur ? `<p class="camp-line">${ut('intel.empty')}</p>` : cur.unlocked
    ? `<div class="iobody"><div class="iowrap"><canvas class="ioview" id="ioView" aria-label="${cur.intel.name}"></canvas><button type="button" class="dlink ioreset" id="ioReset">${ut('intel.reset')}</button></div><div class="iotext"><h3 class="stencil ioname">${cur.intel.name}</h3><p class="iotag">${cur.intel.tag}</p><p class="ioguess"><b>${ut('intel.guess')}</b> ${cur.intel.guess}</p><p class="iohint">${ut('intel.hint')}</p></div></div>`
    : `<div class="iobody"><div class="iowrap iosealed"><span>${ut('intel.sealed')}</span></div><div class="iotext"><h3 class="stencil ioname">${ut('intel.sealed')}</h3><p class="ioguess">${lockNote(cur)}</p></div></div>`
  $('msSheet').innerHTML = `<div class="iohead"><h2 class="stencil camp-h">${ut('intel.title')}</h2><span class="camp-line">${ut('intel.count', { on, n: F.length })}</span></div>`
    + `<div class="iochips">${F.map(r => `<button type="button" class="iochip${r.id === ioSel ? ' on' : ''}${r.unlocked ? '' : ' locked'}" data-id="${r.id}">${r.unlocked ? r.intel.name.replace(/^Object\s+/i, '') : '🔒'}</button>`).join('')}</div>` + body
  { const row = $('msSheet').querySelector<HTMLElement>('.iochips'), on = row?.querySelector<HTMLElement>('.on'); if (row && on) row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2 }
  $('msSheet').querySelectorAll<HTMLElement>('.iochip').forEach(b => b.addEventListener('click', () => { ioSel = b.dataset.id!; renderIntel() }))
  if (cur?.unlocked) { ioView = mountBlueprint($('ioView') as HTMLCanvasElement, partsToSegments(cur.intel.parts)); $('ioReset').addEventListener('click', () => ioView?.reset()) }
}
/** The operations tabs: one row of equal tabs, Campaign first. The open one is highlighted; */
function renderSlips() {
  const camp = !(skOpen || mrOpen || thOpen || muOpen || ioOpen || stOpen || chOpen)
  const T: [string, string, string, boolean][] = [
    ['⬟', ut('ops.tabCampaign'), 'camp', camp], ['⚔', ut('ops.tabSkirmish'), 'sk', skOpen],
    ['🎖', ut('ops.tabMedals'), 'mr', mrOpen], ['▶', ut('ops.tabTheater'), 'th', thOpen], ['♪', ut('ops.tabMusic'), 'mu', muOpen], ['◫', ut('ops.tabIntel'), 'io', ioOpen],
    ...(charity.show ? [[esc(charity.icon) + '\uFE0E', esc(charity.tab), 'ch', chOpen] as [string, string, string, boolean]] : []),
    ['⚙\uFE0E', ut('ops.tabSettings'), 'st', stOpen]]
  // a tab a pack gives no name (pack-words.ts) isn't there: a new game may have no Skirmish or Intel yet
  $('msBoot').innerHTML = T.filter(t => t[1]).map(([ic, name, k, on]) => `<button type="button" class="optab${on ? ' on' : ''}" role="tab" data-k="${k}" aria-selected="${on}"><i>${ic}</i><span>${name}</span></button>`).join('')
  $('msBoot').querySelectorAll<HTMLElement>('.optab').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.k!
    skOpen = k === 'sk'; mrOpen = k === 'mr'; thOpen = k === 'th'; muOpen = k === 'mu'; ioOpen = k === 'io'; stOpen = k === 'st'; chOpen = k === 'ch'
    renderMissions()
  }))
}
/** The Settings tab: the very same Settings buttons as the pause folder, lent to the Operations screen while the tab is open. */
const setList = document.querySelector<HTMLElement>('#pf .setlist')!
function settingsHome() { if (setList.parentElement !== $('pfSheet')) $('pfSheet').appendChild(setList) }
function renderSettingsTab() {
  $('msSheet').innerHTML = `<h2 class="stencil camp-h">${ut('pause.tabSettings')}</h2>`
  setList.hidden = false; $('msSheet').appendChild(setList); settingsUi(); codesUi()
}
/** The charity tab: a heading, a paragraph or two, and one button out to the donation site (new browser tab). */
function renderCharity() {
  const link = charityLink(charity.url)
  const paras = charity.text.split(/\n\s*\n/).map(t => t.trim()).filter(Boolean).map(t => `<p class="camp-line chtext">${esc(t).replace(/\n/g, '<br>')}</p>`).join('')
  $('msSheet').innerHTML = `<div class="chsheet"><h2 class="stencil camp-h">${esc(charity.title)}</h2>${paras}`
    + (link ? `<a class="skgo chgo" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(charity.button)}</a>` : '') + `</div>`
}
function pickMission(id: string) {
  if (muPlaying) { muPlaying = ''; musicStop() }
  mission = missionById(id)!; loadout = loadPowers(mission)
  newGame(loadout, true); fillBrief(); rend.view.init = false; rend.resize()
  $('ms').hidden = true; running = false; $('brief').hidden = false; briefQuick(); ui()
  if (!labMap) { const c = openingChapter(id); if (c >= 0) playOpening(c) }
}
// ---------------- chapter openings: a short painted film over the briefing of a chapter's first operation ----------------
/** The chapter whose opening film plays before this mission (it is that chapter's first operation), or -1. */
function openingChapter(id: string) {
  return CAMPAIGNS.findIndex(c => { const first = c.slots.find(s => 'mission' in s); return !!c.opening && !!CINEMATICS[c.opening] && !!first && 'mission' in first && first.mission === id })
}
/** Plays chapter c's film; the briefing is already open underneath and shows when it ends. */
const filmTitle = (c: number): [string, string] => [ut('cine.chapter', { num: roman(c + 1) }), CAMPAIGNS[c]?.title ?? '']
/** The words that slam in over a film: its own, or its chapter's. */
const filmWords = (film: Cinematic, c: number): [string, string] => (film.title === undefined ? filmTitle(c) : ['', film.title])
/** The chapter a film opens (its number and title slam in at the end); one no chapter uses borrows Chapter II's. */
const filmChapter = (id: string) => { const c = CAMPAIGNS.findIndex(x => x.opening === id); return c >= 0 ? c : 1 }
function playOpening(c: number, film = CINEMATICS[CAMPAIGNS[c]?.opening ?? ''], done = () => {}, from = 0) {
  if (!film) return
  $('cineSkip').textContent = ut('cine.skip')
  playCinematic($('cine'), film, ...filmWords(film, c), {
    music: theme => { audioInit(); musicTitle(theme) },
    fadeMusic: secs => musicFadeOut(secs),
    voice: (_from, text) => radioVoice('HQ', text, true),
    slam: () => sfx('boom', 1, 80),
    done,
  }, from)
}
/** A pack's ending: its shots one after another on one song (ENDING.reel). A tap skips to the end. */
function playReel(ids: string[], done: () => void, i = 0) {
  const last = i === ids.length - 1, film = CINEMATICS[ids[i]]
  $('cineSkip').textContent = ut('cine.skip')
  playCinematic($('cine'), film, ...filmWords(film, 0), {
    music: theme => { if (!i) { audioInit(); musicTitle(theme) } },
    fadeMusic: (secs, skipped) => { if (last || skipped) musicFadeOut(secs) },
    voice: (_from, text) => radioVoice('HQ', text, true),
    slam: () => sfx('boom', 1, 80),
    done: skipped => { if (last || skipped) done(); else playReel(ids, done, i + 1) },
  })
}
$('cine').addEventListener('click', () => skipCinematic())
window.addEventListener('keydown', e => { if (!cinematicPlaying()) return; e.stopImmediatePropagation(); e.preventDefault(); skipCinematic() }, true)
// ---------------- progress backup: copy a code out, paste one in (Operations screen) ----------------
const bkMsg = (t: string) => { $('bkMsg').textContent = t }
const bkCode = $('bkCode') as HTMLTextAreaElement
function openBackup() { bkCode.value = exportCode(localStorage); bkMsg(''); $('bkCopy').textContent = ut('backup.copy'); $('bkRestore').textContent = ut('backup.restore'); $('bkRestore').classList.remove('warn'); $('bk').hidden = false }
// Codes box in Settings: type a word, Add (or Enter) switches it on; tap a chip to switch it off. A battle in progress changes at once.
function codesUi() {
  $('codeChips').innerHTML = codes.length ? codes.map(c => `<button type="button" class="chip code ${CHEAT_KIND[c]}" data-c="${c}">${c}</button>`).join('') : `<span class="chip">${ut('cheats.none')}</span>`
  $('codeChips').querySelectorAll<HTMLElement>('button').forEach(b => b.addEventListener('click', () => setCode(b.dataset.c as CheatId, false)))
}
function setCode(c: CheatId, on: boolean) {
  codes = on ? [...new Set([...codes, c])] : codes.filter(x => x !== c); saveCodes()
  if (sim && !theater) orders.cheat(sim, codes)
  $('codeMsg').textContent = ut(on ? 'cheats.on' : 'cheats.off', { name: c }); codesUi()
}
function addCode() {
  const inp = $('codeIn') as HTMLInputElement, c = parseCheat(inp.value)
  if (!inp.value.trim()) return
  if (!c) { $('codeMsg').textContent = ut('cheats.unknown'); return }
  inp.value = ''; setCode(c, true)
}
// clicking the box prints every valid code to the browser console, so they can be found
$('codeIn').addEventListener('focus', () => console.log('Valid codes:\n' + CHEAT_IDS.join('\n')))
$('codeGo').addEventListener('click', addCode)
$('codeIn').addEventListener('keydown', e => { e.stopPropagation(); if ((e as KeyboardEvent).key === 'Enter') addCode() })
const codeIn = $('codeIn') as HTMLInputElement; codeIn.placeholder = ut('cheats.hint'); codeIn.setAttribute('aria-label', ut('cheats.label'))
codesUi()
$('bkOpen').addEventListener('click', openBackup)
// Games, beside Save and Clear: a list of every version of the game; playtest stays playtest on the way over
const games = gameList()
$('gmOpen').hidden = games.length < 2
$('gmOpen').addEventListener('click', () => { $('gm').hidden = false })
$('gmClose').addEventListener('click', () => { $('gm').hidden = true })
for (const g of games) {
  const a = document.createElement(g.here ? 'div' : 'a'); a.className = 'gm-game'
  if (a instanceof HTMLAnchorElement) a.href = g.href + (new URLSearchParams(location.search).has('playtest') ? '?playtest' : '')
  else a.setAttribute('aria-current', 'page')
  const pic = document.createElement('img'); pic.src = g.icon; pic.alt = ''; pic.loading = 'lazy'
  const name = document.createElement('b'); name.textContent = g.name
  a.append(pic, name)
  if (g.here) { const tag = document.createElement('span'); tag.className = 'pencil-w'; tag.innerHTML = utHtml('games.here'); a.append(tag) }
  $('gmList').append(a)
}
$('bkClose').addEventListener('click', () => { $('bk').hidden = true })
$('bkCopy').addEventListener('click', async () => {
  bkCode.select()
  let ok = false
  try { await navigator.clipboard.writeText(bkCode.value); ok = true } catch (_) { try { ok = document.execCommand('copy') } catch (_) { /* */ } }
  if (ok) $('bkCopy').textContent = ut('backup.copied')
})
let bkArm = 0
$('bkRestore').addEventListener('click', () => {
  const r = parseBackup(bkCode.value)
  if (!r.ok) { bkMsg(r.why === 'empty' ? ut('backup.empty') : r.why === 'notCode' ? ut('backup.notCode') : ut('backup.broken')); return }
  const b = $('bkRestore')
  if (performance.now() > bkArm) { bkArm = performance.now() + 3000; b.textContent = ut('backup.sure'); b.classList.add('warn'); setTimeout(() => { b.textContent = ut('backup.restore'); b.classList.remove('warn') }, 3000); return }
  bkArm = 0; b.textContent = ut('backup.restore'); b.classList.remove('warn')
  try { applyProgress(localStorage, r.progress); bkMsg(ut('backup.done', { n: r.missions })) } catch (_) { bkMsg(ut('backup.broken')) }
  if (!$('ms').hidden) renderMissions()
})
// clear progress: warning sheet first; nothing is wiped until the red button on it is pressed
$('clOpen').addEventListener('click', () => { $('cl').hidden = false })
$('clCancel').addEventListener('click', () => { $('cl').hidden = true })
$('clConfirm').addEventListener('click', () => {
  try { clearProgress(localStorage) } catch (_) { /* */ }
  tipsSeen = {}; $('cl').hidden = true
  if (!$('ms').hidden) renderMissions()
})
$('toMissions').addEventListener('click', openMissions); $('endMissions').addEventListener('click', openMissions)
// a skirmish's report: a fresh map with the same choices, straight to its briefing
$('skNew').addEventListener('click', () => { const c = dealCode(SKIRMISH_CODES, skFilter, Math.random, skRecent, skTiers()); if (c) { $('end').hidden = true; playSkirmish(c) } })
$('againBtn').addEventListener('click', () => startGame(loadPowers(mission)))

// ---------------- the loop ----------------
let last = performance.now(), acc = 0, uiT = 0
// One error in a frame must never stop the loop (src/ui/glitch.ts): it shows as a small note instead.
const { part, report: glitch } = makeGuard(msg => {
  const el = $('glitch'); el.textContent = `Glitch (${msg}). Tell Claude.`; el.hidden = false
  clearTimeout(glitchT); glitchT = setTimeout(() => (el.hidden = true), 12000)
})
let glitchT: ReturnType<typeof setTimeout> | undefined
let lostSeen = 0
function frame(now: number) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (theater) part('battle', () => theaterFrame(dt))
  else if (sim && running && !paused && !sim.over) {
    part('battle', () => {
      acc += dt * speedMul; let n = 0
      while (acc >= DT && n < 10) { sim!.tick(DT); acc -= DT; n++ }
      if (n >= 10) acc = 0
      drainEvents(); if (radio.tick(sim!.t)) uiRadio()
    })
    part('effects', () => rend.step(dt * speedMul))
  } else if (sim?.over) part('effects', () => { drainEvents(); rend.step(dt) })
  if (spotDrag && (!sim || sim.over || !running)) cancelSpot()
  if (sim && running) dropDead()
  // The title, the operations desk (all screens) and, on a laptop, the other desk menus cover the map completely: skip drawing it,
  // so phones spend their time on the music synth instead (it crackled while the map kept redrawing).
  const covered = !$('title').hidden || cinematicPlaying() || (!running && !$('ms').hidden) || (!phoneQ() && !running && ['brief', 'qm'].some(id => !$(id).hidden))
  if (!covered) part('map', () => rend.render({ squads: selSquads(), all: allSel }, armedPower, (sim?.commandPosts().length ?? 0) > 1))
  uiZoom()
  if (rend.screenLost > lostSeen) { lostSeen = rend.screenLost; glitch('map', 'the browser dropped the map picture; redrawn') }
  if (sim) part('music', () => { let hot = false; for (const s of sim!.units) if (s.alive && ((s.side === 'olive' && sim!.visK.has(s)) || sim!.t - s.lastFired < 3)) { hot = true; break } musicTick(hot, sim!.t, theater ? !theater.paused && !theater.play.done : running && !paused && !sim!.over) })
  uiT -= dt; if (uiT <= 0) { uiT = 0.25; part('screen', ui) }
}
newGame(loadout, true); fillBrief()
// Inside the HUD lab (/hud/ loads this page with ?hudlab): skip the menus, start Sandbox quietly
// with Rifles 1 picked, and take new HUD settings from the lab as they change.
const hudLab = new URLSearchParams(location.search).has('hudlab')
const titleLab = new URLSearchParams(location.search).has('titlelab')
const cinePreview = new URLSearchParams(location.search).get('cine')
const lossPreview = new URLSearchParams(location.search).get('loss')
const charityLab = new URLSearchParams(location.search).has('charitylab')
const themeLab = new URLSearchParams(location.search).has('themelab')
if (hudLab) {
  AUD.on = false; tipsSeen = Object.fromEntries(Object.keys(TIPS).map(k => [k, 1]))
  startGame(mission.standardPowers)
  const a = liveSquads()[0]; if (a) select(a)
  window.addEventListener('message', e => {
    const d = e.data || {}
    if (d.hud) { hud = d.hud; applyHud(hud); rend.tagStyle = hud.map.squadTags; rend.zoomCfg = hud.zoom ?? HUD.zoom; buildCards(); buildCallIn(); uiRadio(); ui(); rend.resize() }
    if (d.restart) { startGame(mission.standardPowers); const q = liveSquads()[0]; if (q) select(q) }
  })
  window.parent?.postMessage({ hudReady: true }, '*')
} else if (titleLab) {
  // Inside the title lab (/title/ loads this page with ?titlelab): the title screen, repainted as
  // the lab's settings change; "sleep" puts it back to its silent first look. ?quiet = no sound.
  // With a chapter film picked it sends { film: { id, set } } and either `at` (hold the film still there)
  // or `play` (play it from there, with sound); { film: null } goes back to the title.
  if (new URLSearchParams(location.search).has('quiet')) AUD.on = false
  openTitle()
  window.addEventListener('message', e => {
    const d = e.data || {}
    if (d.film) {
      const c = filmChapter(d.film.id), set = d.film.set as Cinematic
      if (!$('title').hidden) { $('title').hidden = true; stopTitleScene() }
      musicStop()
      if (d.play !== undefined) playOpening(c, set, () => { musicStop(); window.parent?.postMessage({ filmDone: true }, '*') }, d.play)
      else { $('cineSkip').textContent = ut('cine.skip'); holdCinematic($('cine'), set, ...filmWords(set, c), d.at ?? 0) }
    } else if (d.film === null) { stopCinematic($('cine')); musicStop(); openTitle() }
    if (d.title) { setTitleSettings(d.title); applyTitleLook($('title')); if (!$('title').hidden) paintTitleScene($('titleCv')) }
    if (d.sleep) { musicStop(); for (const id of ['ms', 'brief', 'qm']) $(id).hidden = true; openTitle() }
    if (d.wake) { if ($('title').hidden || titleAwake) { musicStop(); openTitle(); requestAnimationFrame(() => requestAnimationFrame(wakeTitle)) } else wakeTitle() }
  })
  window.parent?.postMessage({ titleReady: true }, '*')
} else if (themeLab) {
  // Inside the theme lab (/theme/ loads this page with ?themelab&playtest): one screen of the game at
  // a time (operations, briefing, quartermaster, battle), recoloured live as the lab's theme changes.
  AUD.on = false; tipsSeen = Object.fromEntries(Object.keys(TIPS).map(k => [k, 1]))
  const firstOp = () => CAMPAIGNS.flatMap(c => c.slots).map(s => ('mission' in s ? s.mission : '')).find(id => id && missionById(id) && openingChapter(id) < 0) ?? MISSIONS[0].id
  const screen = (k: string) => {
    $('title').hidden = true; musicStop()
    if (k === 'ops') openMissions()
    else { pickMission(firstOp()); if (k === 'qm') { $('brief').hidden = true; openQM() } else if (k === 'battle') { startGame(mission.standardPowers); const a = liveSquads()[0]; if (a) select(a) } }
  }
  screen('ops')
  window.addEventListener('message', e => {
    const d = e.data || {}
    if (d.theme) { applyTheme(document, d.theme); Object.assign(THEME.battle, d.theme.battle) }
    if (d.screen) screen(d.screen)
  })
  window.parent?.postMessage({ themeReady: true }, '*')
} else if (charityLab) {
  // Inside the charity lab (/charity/ loads this page with ?charitylab): the Operations screen with
  // the charity tab open, redrawn as the lab's settings change. Quiet: no music.
  AUD.on = false
  openMissions(); chOpen = true; renderMissions()
  window.addEventListener('message', e => {
    const d = e.data || {}
    if (d.charity) { charity = d.charity; if (!charity.show && chOpen) chOpen = false; renderMissions() }
  })
  window.parent?.postMessage({ charityReady: true }, '*')
} else if (labMap && missionById(labMap)) { pickMission(labMap); $('brandSub').textContent += ' · draft' }
else if (cinePreview && CINEMATICS[cinePreview]) {
  // /play/?cine=swamp: watch a chapter opening on its own (sound starts on a first tap); it ends on the title
  playOpening(filmChapter(cinePreview), CINEMATICS[cinePreview], () => openTitle())
}
else if (lossPreview !== null && lossFilm()) {
  // /play/?loss=alpine: watch the lost battle's film on its own, on that ground (sound needs a tap on the page first)
  playLoss(lossPreview || 'desert', () => openTitle())
}
else openTitle()
requestAnimationFrame(frame)
;(window as any).__kao = { get sim() { return sim }, rend, startGame, MISSIONS, startEnding, grabFrame }

// Installed-app support: the service worker keeps a copy of this page for offline play and
// always fetches a fresh one when online. Only on the built site (dev skips it).
if (import.meta.env.PROD && 'serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('./sw.js').catch(() => {})
