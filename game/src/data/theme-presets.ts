// Starting points for a new look: the theme lab's "Start from" buttons copy one of these into the
// theme (src/data/theme.ts) and you tune from there. Folder is the army men look as it shipped;
// console and parchment are the sci-fi and medieval drafts Matt approved (2026-12-20).
import { THEME, type Theme } from './theme'

export const THEME_PRESETS: Record<'folder' | 'console' | 'parchment', Theme> = {
  folder: { ...THEME, panel: 'folder' },
  console: {
    panel: 'console',
    pencil: { khaki: '#eaf8ff', olive: '#ff3b2e' },
    shots: { glow: 1 },
    buttons: { shape: 'cut', finish: 'glow', corner: 4, border: 1, letters: 'caps' },
    battle: {
      khaki: '#d8e4ec', khakiDeep: '#6f8494', khakiLight: '#f2f8fb', olive: '#7a3a34', oliveDeep: '#4a1f1c', oliveLight: '#b0574c',
      glass: '#4fd8ff', glassOlive: '#ff5b4a', tyre: '#1c2228', wreck: '#15191d', wreckKhaki: '#3a4650', wreckOlive: '#4a2a26', wreckHub: '#56626c',
      crewKhaki: '#b9c7d1', crewOlive: '#7a3a34', gunMetal: '#14181c',
      tracerKhaki: '#7fe6ff', tracerOlive: '#ff8a7a', mgKhaki: '#4fd8ff', mgOlive: '#ff5b4a',
      heldText: '#ff7a68', heldFill: '#7a3a34',
      tagBack: '#071018', tagText: '#cdefff', ghost: '#ff8a7a', mapEdge: '#03080d',
    },
    colors: {
      table: '#071018', panel: '#0d1823', panel2: '#12212f', line: '#2f7da0', text: '#cdefff', muted: '#6f9bb0',
      khaki: '#4fd8ff', khakiDeep: '#2a8fb0', oliveDeep: '#6b2a24', oliveText: '#ff8a7a', alert: '#ffb84a', ink: '#04121c',
      paper: '#0d1823', paper2: '#12212f', manila: '#163246', manila2: '#1b3b52', pencilK: '#4fd8ff', pencilO: '#ff5b4a',
      ink2: '#7fb6cf', rule: '#2f7da0', paperHead: '#e6f7ff', paperInk: '#cdefff', paperSub: '#9fcde2', paperFaint: '#4f7488',
      desk1: '#0c2233', desk2: '#03080d', deskText: '#4fd8ff',
    },
    fonts: {
      display: { google: 'Orbitron', weights: [500, 700, 900], fallback: 'sans-serif' },
      type: { google: 'Share Tech Mono', weights: [], fallback: 'ui-monospace,monospace' },
      pencil: { google: 'Share Tech Mono', weights: [], fallback: 'ui-monospace,monospace' },
      body: { google: 'Rajdhani', weights: [500, 600, 700], fallback: '"Arial Narrow",Arial,sans-serif' },
      mono: { google: 'Share Tech Mono', weights: [], fallback: 'ui-monospace,monospace' },
    },
  },
  parchment: {
    panel: 'parchment',
    pencil: { khaki: '#2f5d8a', olive: '#b0362a' },
    shots: { glow: 0 },
    buttons: { shape: 'rounded', finish: 'embossed', corner: 3, border: 1, letters: 'asis' },
    battle: {
      khaki: '#b48a52', khakiDeep: '#6b4a26', khakiLight: '#d9b878', olive: '#5b6a3a', oliveDeep: '#3a4524', oliveLight: '#7d8c52',
      glass: '#6b4a26', glassOlive: '#3a2a16', tyre: '#3a2414', wreck: '#22140a', wreckKhaki: '#4e3218', wreckOlive: '#3a3a1e', wreckHub: '#6b4a26',
      crewKhaki: '#a07a4a', crewOlive: '#4e5a30', gunMetal: '#2a1709',
      tracerKhaki: '#e8d8b0', tracerOlive: '#d8c090', mgKhaki: '#f0c870', mgOlive: '#e0a060',
      heldText: '#b56a4a', heldFill: '#5a2a1c',
      tagBack: '#2a1709', tagText: '#f0e2c0', ghost: '#d99a7a', mapEdge: '#1e140b',
    },
    colors: {
      table: '#1e140b', panel: '#2a1c10', panel2: '#352414', line: '#5a4128', text: '#f0e2c0', muted: '#b59d74',
      khaki: '#d9b878', khakiDeep: '#8a6a3c', oliveDeep: '#5e2a1a', oliveText: '#d99a7a', alert: '#d9822b', ink: '#2a1709',
      paper: '#ead8ae', paper2: '#f1e4c3', manila: '#c9a76b', manila2: '#b8935a', pencilK: '#23407a', pencilO: '#8c1c13',
      ink2: '#6b4a26', rule: '#8a6a3c', paperHead: '#3b1d0b', paperInk: '#2a1709', paperSub: '#4e3218', paperFaint: '#8f7556',
      desk1: '#3a2414', desk2: '#22140a', deskText: '#e8cf95',
    },
    fonts: {
      display: { google: 'Cinzel', weights: [600, 700, 900], fallback: 'serif' },
      type: { google: 'IM Fell English', weights: [], fallback: 'Georgia,serif' },
      pencil: { google: 'MedievalSharp', weights: [], fallback: 'serif' },
      body: { google: 'Alegreya Sans SC', weights: [500, 700], fallback: 'sans-serif' },
      mono: { google: 'IBM Plex Mono', weights: [400, 500], fallback: 'ui-monospace,monospace' },
    },
  },
}
