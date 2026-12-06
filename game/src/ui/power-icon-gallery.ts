// Icon choices for the powers lab: a handful of line icons per power, drawn on the same 24×24
// grid and stroke as the HUD's other icons. Picking one in the lab copies its path into
// data/powers.ts. Each power's current icon is always offered too, as "Current".
import type { PowerId } from '../data/stats'

/** A circle as path commands (centre x, y, radius r). */
const o = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
/** A tiny filled-looking dot (a stroked zero-length line). */
const dot = (x: number, y: number) => `M${x} ${y}h.01`

export const ICON_GALLERY: Record<PowerId, [string, string][]> = {
  uav: [
    ['Eye', 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z'],
    ['Quad drone', `M7 7l3 3M17 7l-3 3M7 17l3-3M17 17l-3-3M10 10h4v4h-4z${o(5, 5, 2.5)}${o(19, 5, 2.5)}${o(5, 19, 2.5)}${o(19, 19, 2.5)}`],
    ['Radar', `${o(12, 12, 9)}M12 12l6-6M12 7a5 5 0 015 5${dot(12, 12)}`],
    ['Recon plane', 'M12 3v17M2 10l10 2 10-2M8 20l4-1.5 4 1.5'],
    ['Binoculars', `${o(6.5, 16, 3.5)}${o(17.5, 16, 3.5)}M4 13l2-7h3l1 7M20 13l-2-7h-3l-1 7M10 15h4`],
    ['Signal', `${dot(12, 19)}M8.5 15.5a5 5 0 017 0M5 12a10 10 0 0114 0M1.5 8.5a15 15 0 0121 0`],
  ],
  smoke: [
    ['Cloud', 'M4 15a4 4 0 014-4 5 5 0 019-1 4 4 0 013 7H6a3 3 0 01-2-2zM7 20h10'],
    ['Puffs', `${o(8, 15, 4.5)}${o(16, 14, 5)}${o(12, 8, 4.5)}`],
    ['Drift', 'M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0'],
    ['Canister', 'M8 14h8v7H8zM10 14v-2h4v2M12 12c-3-2 2-3 0-5s3-3 1-5M17 10c1-2 3-2 4-1'],
    ['Blind eye', 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM4 4l16 16'],
    ['Smoke wall', `${o(5, 14, 3)}${o(10.5, 12, 3.5)}${o(16, 13, 3.2)}${o(20, 15, 2.2)}M2 20h20`],
  ],
  supply: [
    ['Box', 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9'],
    ['Chute crate', 'M4 9a8 6 0 0116 0zM4 9l5 7M20 9l-5 7M12 9v7M8 16h8v6H8z'],
    ['Crate', 'M4 6h16v14H4zM4 6l16 14M20 6L4 20'],
    ['First aid', 'M3 6h18v14H3zM9 6V4h6v2M12 9v8M8 13h8'],
    ['Ammo can', 'M4 9h16v11H4zM4 13h16M9 9V6h6v3'],
    ['Plus', `${o(12, 12, 9)}M12 7v10M7 12h10`],
  ],
  arty: [
    ['Crosshair', 'M12 2v6M12 16v6M2 12h6M16 12h6M12 9a3 3 0 100 6 3 3 0 000-6'],
    ['Shell', 'M9 21h6V10c0-4-3-7-3-7s-3 3-3 7zM9 16h6'],
    ['Howitzer', `${o(8, 17, 3.5)}M10.5 14.5L21 6M3 21l5-4M13 20l-5-3`],
    ['Shell salvo', 'M4 21h4v-7c0-2-2-4-2-4s-2 2-2 4zM10 21h4v-9c0-3-2-5-2-5s-2 2-2 5zM16 21h4v-7c0-2-2-4-2-4s-2 2-2 4z'],
    ['Blast', 'M12 2l2 6 6-3-3 6 6 2-6 2 3 6-6-3-2 6-2-6-6 3 3-6-6-2 6-2-3-6 6 3z'],
    ['Target', `${o(12, 12, 9)}${o(12, 12, 5)}${dot(12, 12)}`],
  ],
  napalm: [
    ['Fire line', 'M3 20h18M6 20c-2-3 0-5 1-7 1 2 2 2 2 2 0-3 1-5 3-7 0 3 3 5 3 8 1-1 1-2 1-3 2 2 3 4 2 7'],
    ['Three flames', 'M2 21h20M4 21c-1-3 1-5 2-8 1 3 3 4 2 8M10 21c-1-3 1-6 2-9 1 3 3 5 2 9M16 21c-1-3 1-5 2-8 1 3 3 4 2 8'],
    ['Fire bomb', 'M9 2h6l1 6-4 3-4-3zM5 22c0-3 3-4 3-7 1 1 2 2 4 2 0-2 1-3 2-4 1 3 5 4 5 9'],
    ['Drop of fire', 'M12 2s7 8 7 13a7 7 0 01-14 0c0-5 7-13 7-13zM12 20c-2 0-3-2-2-4 1 1 2 1 2 1 0-2 1-3 2-3 1 2 1 5-2 6z'],
    ['Heat', 'M5 21c2-3-1-5 1-8s-1-5 1-8M12 21c2-3-1-5 1-8s-1-5 1-8M19 21c2-3-1-5 1-8s-1-5 1-8'],
    ['Bomb run', 'M4 4l5 2 5-2M9 6v4M3 20h18M6 20c0-3 2-4 3-6 1 2 2 3 3 3 0-2 1-3 2-4 1 2 4 4 4 7'],
  ],
  para: [
    ['Chute', 'M3 11a9 7 0 0118 0zM3 11l9 7 9-7M12 11v7M12 18v4'],
    ['Jumper', `M3 10a9 7 0 0118 0zM3 10l7 7M21 10l-7 7${o(12, 17, 1.6)}M12 18.6V22M10 20h4`],
    ['Two chutes', 'M2 9a5 4 0 0110 0zM2 9l5 6 5-6M7 15v3M12 13a5 4 0 0110 0zM12 13l5 6 5-6M17 19v3'],
    ['Drop arrow', 'M4 10a8 6 0 0116 0zM12 10v11M8 17l4 4 4-4'],
    ['Jump wings', 'M12 6v13M9 9h6M2 9c4 0 7 1 9 4M22 9c-4 0-7 1-9 4M4 13c3 0 5 1 7 3M20 13c-3 0-5 1-7 3'],
    ['Three chutes', 'M2 8a3.5 3 0 017 0zM5.5 8v4M8.5 4a3.5 3 0 017 0zM12 4v4M15 9a3.5 3 0 017 0zM18.5 9v4M3 19h18M5.5 15v4M12 11v8M18.5 16v3'],
  ],
  air: [
    ['Plane', 'M12 2l2 7 8 4v2l-8-2-1 6 3 2v1l-4-1-4 1v-1l3-2-1-6-8 2v-2l8-4z'],
    ['Bomb', 'M12 8c3 0 4 3 4 7s-2 7-4 7-4-3-4-7 1-7 4-7zM10 8L8 3h8l-2 5'],
    ['Delta jet', 'M12 3L4 20l8-4 8 4z'],
    ['Bombs away', 'M12 2v7M5 5h14M10 9h4M8 13c1.2 0 1.6 1.4 1.6 3.2s-.6 3.3-1.6 3.3-1.6-1.4-1.6-3.3.4-3.2 1.6-3.2zM16 13c1.2 0 1.6 1.4 1.6 3.2s-.6 3.3-1.6 3.3-1.6-1.4-1.6-3.3.4-3.2 1.6-3.2z'],
    ['Swept wings', 'M12 2v20M12 7L3 15v2l9-4 9 4v-2zM9 21l3-2 3 2'],
    ['Squadron', 'M3 5l9 6 9-6M3 12l9 6 9-6'],
  ],
  heli: [
    ['Gunship', 'M3 5h18M12 5v3M7 8h7a4 4 0 010 8H9a2 2 0 01-2-2zM14 12h7M10 16v3M7 19h8'],
    ['Rotor from above', 'M3 3l18 18M21 3L3 21M12 9a3 3 0 100 6 3 3 0 000-6'],
    ['Side view', 'M2 6h14M9 6v3M5 9h8a4 4 0 014 4v1H8a3 3 0 01-3-3zM17 12h5l1-3M8 14v3h8v-3M6 17h12'],
    ['Minigun', 'M3 4h18M12 4v4M8 8h8v6H8zM10 14v3M14 14v3M6 20l2-3M18 20l-2-3M12 20v-3'],
    ['Hover ring', 'M4 4h16M12 4v4M9 8h6v4H9zM12 12v2M4 19a8 3 0 0016 0 8 3 0 00-16 0'],
    ['Three helis', 'M2 4h8M6 4v2M4 6h4v3H4zM14 4h8M18 4v2M16 6h4v3h-4zM8 13h8M12 13v2M10 15h4v3h-4z'],
  ],
}
