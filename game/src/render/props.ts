// Everyday objects painted into the ground as quiet scenery: a bottle cap sunk in the sand, a button in
// the reeds, a burnt match on a ridge, a coin in a plaza, and the bigger wrong-sized shapes (a ring in
// the sand, a straight groove, a half-buried marble, a smooth tower). Looks only, painted once with the
// ground. Each is drawn top-down from plain canvas shapes, shadow to the south-east like the rocks.
import type { Prop } from '../data/maps'
import { mulberry32 } from '../sim/geom'
import type { BiomeLook } from '../data/biomes'

type G = CanvasRenderingContext2D
const TAU = Math.PI * 2
const disc = (g: G, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, TAU) }
const soft = (g: G, x: number, y: number, r: number, a = 0.26) => { g.fillStyle = `rgba(60,46,26,${a})`; disc(g, x + r * 0.14, y + r * 0.2, r * 1.02); g.fill() }

/** Paint one object. The seed keeps its little irregularities the same every time. */
export function drawProp(g: G, p: Prop, L: BiomeLook) {
  const r = mulberry32(Math.round(p.x * 31 + p.y * 17 + p.r)), R = Math.max(6, p.r)
  g.save(); g.translate(p.x, p.y); g.rotate(p.a * Math.PI / 180)
  switch (p.k) {
    case 'cap': cap(g, r, R, L); break
    case 'button': button(g, r, R, L); break
    case 'match': match(g, r, R, L); break
    case 'coin': coin(g, r, R); break
    case 'ring': ring(g, R); break
    case 'groove': groove(g, R, L); break
    case 'marble': marble(g, r, R, L); break
    case 'can': can(g, R); break
  }
  g.restore()
}

/** A bottle cap sunk half into the sand: a crimped rim round a flat lid, like a bunker hatch. Only its upper half shows, the sand's lip ragged across it. */
function cap(g: G, r: () => number, R: number, L: BiomeLook) {
  const edge: number[] = []; for (let x = -R * 1.2; x <= R * 1.2; x += R * 0.12) edge.push(R * 0.06 + (r() - 0.5) * R * 0.14)
  const lip = () => { g.beginPath(); g.moveTo(-R * 1.3, -R * 1.5); g.lineTo(-R * 1.3, edge[0]); edge.forEach((y, k) => g.lineTo(-R * 1.2 + k * R * 0.12, y)); g.lineTo(R * 1.3, edge[edge.length - 1]); g.lineTo(R * 1.3, -R * 1.5); g.closePath() }
  g.save(); lip(); g.clip()
  soft(g, 0, 0, R)
  const teeth = 21
  g.beginPath()
  for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * TAU, rad = i % 2 ? R * 0.93 : R; i ? g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad) }
  g.closePath(); g.fillStyle = '#8d9096'; g.fill(); g.strokeStyle = 'rgba(40,40,44,.5)'; g.lineWidth = 1; g.stroke()
  g.fillStyle = '#9b4a3b'; disc(g, 0, 0, R * 0.8); g.fill() // a faded red lid
  g.strokeStyle = 'rgba(30,20,16,.45)'; g.lineWidth = 1.6; disc(g, 0, 0, R * 0.8); g.stroke()
  g.fillStyle = 'rgba(255,225,200,.22)'; disc(g, -R * 0.22, -R * 0.22, R * 0.5); g.fill() // dull shine
  g.strokeStyle = 'rgba(40,20,16,.35)'; g.lineWidth = 1; disc(g, 0, 0, R * 0.52); g.stroke() // the hatch ring
  g.restore()
  g.strokeStyle = 'rgba(110,86,50,.55)'; g.lineWidth = 1.6; g.beginPath(); edge.forEach((y, k) => (k ? g.lineTo(-R * 1.2 + k * R * 0.12, y) : g.moveTo(-R * 1.2, y))); g.stroke()
  g.fillStyle = 'rgba(110,86,50,.3)'; g.beginPath(); g.moveTo(-R * 1.2, edge[0]); edge.forEach((y, k) => g.lineTo(-R * 1.2 + k * R * 0.12, y)); edge.slice().reverse().forEach((y, k) => g.lineTo(R * 1.2 - k * R * 0.12, y + R * 0.1)); g.closePath(); g.fill() // the sand's shadowed lip
}

/** A four-hole shirt button in the reeds: a raised rim and a stitched centre, like a drain cover. */
function button(g: G, r: () => number, R: number, L: BiomeLook) {
  soft(g, 0, 0, R, 0.3)
  g.fillStyle = '#c4bda7'; disc(g, 0, 0, R); g.fill(); g.strokeStyle = 'rgba(70,62,44,.55)'; g.lineWidth = 1.2; g.stroke()
  g.strokeStyle = 'rgba(120,110,84,.7)'; g.lineWidth = R * 0.12; disc(g, 0, 0, R * 0.72); g.stroke() // the raised rim
  g.fillStyle = 'rgba(255,255,255,.3)'; disc(g, -R * 0.3, -R * 0.3, R * 0.4); g.fill()
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillStyle = '#2d3a33'; disc(g, dx * R * 0.2, dy * R * 0.2, R * 0.1); g.fill() }
  g.strokeStyle = '#6b6f5a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-R * 0.2, -R * 0.2); g.lineTo(R * 0.2, R * 0.2); g.moveTo(R * 0.2, -R * 0.2); g.lineTo(-R * 0.2, R * 0.2); g.stroke()
  // mud in a ring round it and reeds leaning in from the edge
  g.strokeStyle = L.marsh.pools; g.lineWidth = R * 0.25; disc(g, 0, 0, R * 1.18); g.stroke()
  g.strokeStyle = L.marsh.reeds; g.lineWidth = 1
  for (let i = 0; i < 12; i++) { const a = r() * TAU, d = R * (1.05 + r() * 0.5); g.beginPath(); g.moveTo(Math.cos(a) * d, Math.sin(a) * d); g.lineTo(Math.cos(a) * d * 0.9 + 1.5, Math.sin(a) * d * 0.9 - 7); g.stroke() }
}

/** A burnt match lying on a ridge: a long charred stick with a blistered head, like a fallen burnt log. R is half its length. */
function match(g: G, r: () => number, R: number, L: BiomeLook) {
  const w = R * 0.2, head = R * 0.14
  g.fillStyle = 'rgba(40,36,30,.3)'; g.beginPath(); g.ellipse(R * 0.06, w * 0.9, R, w * 0.85, 0, 0, TAU); g.fill()
  g.fillStyle = '#2b2622'; g.beginPath(); g.moveTo(-R, -w * 0.5); g.lineTo(R - head, -w * 0.5); g.lineTo(R - head, w * 0.5); g.lineTo(-R, w * 0.5); g.closePath(); g.fill()
  g.fillStyle = '#3d3a37'; g.fillRect(-R, -w * 0.5, R * 2 - head * 1.4, w * 0.22) // lighter top edge
  g.strokeStyle = '#5a5046'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { const x = -R + R * 0.25 + i * R * 0.28; g.beginPath(); g.moveTo(x, -w * 0.3 + (r() - 0.5)); g.lineTo(x + R * 0.12, w * 0.3); g.stroke() } // bark cracks
  g.fillStyle = '#1c1816'; g.beginPath(); g.ellipse(R - head, 0, head, w * 0.78, 0, 0, TAU); g.fill() // the head
  g.fillStyle = '#4d2a22'; g.beginPath(); g.ellipse(R - head * 0.8, -w * 0.1, head * 0.55, w * 0.45, 0, 0, TAU); g.fill()
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-R * 0.9, -w * 0.6, R * 0.5, w * 0.2) // a dusting of ash or snow
  if (L.snowfall) { g.fillStyle = 'rgba(245,248,252,.75)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(-R + r() * R * 1.6, -w * 0.55, R * 0.12, w * 0.2, 0, 0, TAU); g.fill() } }
}

/** A worn coin set in a plaza: a milled edge and a rubbed-away profile, like a monument disc. */
function coin(g: G, r: () => number, R: number) {
  g.fillStyle = 'rgba(70,66,60,.32)'; g.beginPath(); g.moveTo(-R * 1.25, -R * 1.25); g.lineTo(R * 1.25, -R * 1.25); g.lineTo(R * 1.25, R * 1.25); g.lineTo(-R * 1.25, R * 1.25); g.closePath() // a paved square round it
  g.strokeStyle = 'rgba(70,66,60,.5)'; g.lineWidth = 1.2; g.stroke()
  soft(g, 0, 0, R, 0.32)
  g.fillStyle = '#a99d84'; disc(g, 0, 0, R); g.fill()
  g.strokeStyle = 'rgba(60,54,40,.6)'; g.lineWidth = 1.2; disc(g, 0, 0, R); g.stroke()
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; g.strokeStyle = 'rgba(70,62,44,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.94, Math.sin(a) * R * 0.94); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.stroke() } // the milled edge
  g.strokeStyle = 'rgba(70,62,44,.55)'; g.lineWidth = 2; disc(g, 0, 0, R * 0.8); g.stroke()
  g.fillStyle = '#b9ad94'; g.beginPath(); g.ellipse(-R * 0.05, -R * 0.1, R * 0.32, R * 0.42, 0.2, 0, TAU); g.fill() // the worn head
  g.fillStyle = 'rgba(60,54,40,.25)'; g.beginPath(); g.ellipse(R * 0.03, R * 0.38, R * 0.42, R * 0.18, 0, 0, TAU); g.fill()
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.78; g.fillStyle = r() < 0.5 ? 'rgba(235,228,210,.5)' : 'rgba(60,54,40,.3)'; g.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1.4, 1.4) }
}

/** A perfectly round crater, rim raised all the way round: where a bucket or a cup was pressed into the sand. */
function ring(g: G, R: number) {
  const gr = g.createLinearGradient(-R, -R, R, R); gr.addColorStop(0, 'rgba(255,248,228,.55)'); gr.addColorStop(0.5, 'rgba(255,248,228,0)'); gr.addColorStop(1, 'rgba(60,44,22,.45)')
  g.fillStyle = 'rgba(70,52,28,.07)'; disc(g, 0, 0, R * 0.9); g.fill() // the floor, a shade off the sand
  g.lineWidth = R * 0.12; g.strokeStyle = 'rgba(120,96,60,.22)'; disc(g, R * 0.02, R * 0.03, R); g.stroke()
  g.strokeStyle = gr; g.lineWidth = R * 0.1; disc(g, 0, 0, R); g.stroke()
  g.strokeStyle = 'rgba(70,52,28,.32)'; g.lineWidth = 1; disc(g, 0, 0, R * 0.9); g.stroke()
}

/** A dead-straight, too-clean channel with water in it and even ribs across it, like the groove of a hose. R is half its length. */
function groove(g: G, R: number, L: BiomeLook) {
  const w = Math.max(10, R * 0.12)
  g.lineCap = 'round'
  g.strokeStyle = 'rgba(40,50,30,.35)'; g.lineWidth = w * 1.9; g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.stroke()
  g.strokeStyle = L.water.edge; g.lineWidth = w * 1.5; g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.stroke()
  g.strokeStyle = L.water.body; g.lineWidth = w; g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.stroke()
  g.strokeStyle = L.water.ripple; g.lineWidth = 1.2; g.lineCap = 'butt'
  for (let x = -R * 0.96; x < R * 0.96; x += w * 0.7) { g.beginPath(); g.moveTo(x, -w * 0.5); g.lineTo(x + w * 0.35, w * 0.5); g.stroke() } // even ribs
}

/** A smooth glass ball half sunk in the snow, a seam round it furred with mould. */
function marble(g: G, r: () => number, R: number, L: BiomeLook) {
  soft(g, 0, 0, R, 0.3)
  const gr = g.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R); gr.addColorStop(0, '#f4f7fa'); gr.addColorStop(0.5, '#a9bdc9'); gr.addColorStop(1, '#5f7686')
  g.fillStyle = gr; disc(g, 0, 0, R); g.fill(); g.strokeStyle = 'rgba(40,55,66,.6)'; g.lineWidth = 1.4; g.stroke()
  g.strokeStyle = 'rgba(70,110,150,.5)'; g.lineWidth = R * 0.1 // a ribbon of colour inside the glass
  g.beginPath(); g.ellipse(R * 0.1, R * 0.05, R * 0.55, R * 0.2, 0.7, 0, TAU); g.stroke()
  g.strokeStyle = 'rgba(190,120,60,.4)'; g.lineWidth = R * 0.07; g.beginPath(); g.ellipse(-R * 0.1, R * 0.1, R * 0.45, R * 0.15, -0.5, 0, TAU); g.stroke()
  // the seam: a straight line pole to pole, with mould growing along it
  g.strokeStyle = 'rgba(30,38,34,.7)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -R); g.lineTo(0, R); g.stroke()
  for (let i = 0; i < 24; i++) { const y = (r() * 2 - 1) * R * 0.92, x = (r() - 0.5) * R * 0.08; g.fillStyle = r() < 0.5 ? 'rgba(78,98,52,.75)' : 'rgba(104,120,70,.7)'; disc(g, x, y, 1.5 + r() * 2.4); g.fill() }
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-R * 0.4, -R * 0.45, R * 0.18, R * 0.1, -0.7, 0, TAU); g.fill() // the glint
  // snow drifted over its lower side
  g.save(); disc(g, 0, 0, R * 1.05); g.clip()
  g.beginPath(); g.moveTo(-R * 1.2, R * 0.28)
  for (let x = -R * 1.2; x <= R * 1.2; x += R * 0.14) g.lineTo(x, R * 0.3 + (r() - 0.5) * R * 0.12)
  g.lineTo(R * 1.2, R * 1.3); g.lineTo(-R * 1.2, R * 1.3); g.closePath(); g.fillStyle = L.snowfall ? '#eef3f8' : L.ground.base; g.fill(); g.restore()
}

/** The top of a smooth tower: a round rim round a sunk lid, with a long shadow. No doors, no windows. Seen from above it is a drinks can. */
function can(g: G, R: number) {
  g.fillStyle = 'rgba(40,34,28,.28)'; g.beginPath(); g.moveTo(-R * 0.9, R * 0.3); g.lineTo(R * 1.9, R * 1.45); g.lineTo(R * 1.55, R * 1.85); g.lineTo(R * 0.9, R * 0.6); g.closePath(); g.fill() // the tower's shadow
  g.fillStyle = 'rgba(40,34,28,.28)'; disc(g, R * 0.15, R * 0.2, R); g.fill()
  g.fillStyle = '#b6b8bc'; disc(g, 0, 0, R); g.fill(); g.strokeStyle = 'rgba(50,50,56,.6)'; g.lineWidth = 1.4; g.stroke()
  g.fillStyle = '#8f9298'; disc(g, 0, 0, R * 0.9); g.fill()
  g.fillStyle = '#c5c7cb'; disc(g, 0, 0, R * 0.82); g.fill() // the recessed lid
  g.strokeStyle = 'rgba(70,70,76,.5)'; g.lineWidth = 1; disc(g, 0, 0, R * 0.82); g.stroke()
  g.fillStyle = 'rgba(255,255,255,.28)'; disc(g, -R * 0.25, -R * 0.25, R * 0.45); g.fill()
  g.fillStyle = '#6e7176'; g.beginPath(); g.ellipse(R * 0.28, 0, R * 0.34, R * 0.2, 0, 0, TAU); g.fill() // the opening
  g.fillStyle = '#d4d6d9'; g.beginPath(); g.ellipse(-R * 0.14, 0, R * 0.26, R * 0.16, 0, 0, TAU); g.fill() // the tab
  g.fillStyle = '#7a7d82'; disc(g, -R * 0.14, 0, R * 0.06); g.fill()
}
