// Every page on the site, in the order the start page and the lab bar list them.
// Add a new lab here and it shows up in the bar on every lab; the start page (../index.html at
// the repo root) is plain HTML, and a rulebook test checks it links every page listed here.
export interface SitePage { id: string; path: string; name: string; what: string }

export const GAME: SitePage = { id: 'play', path: 'play/', name: 'Play', what: 'The game' }

export const LABS: SitePage[] = [
  { id: 'units', path: 'units/', name: 'Units', what: 'Every unit as a recipe: numbers, weapon, kit and look. Fight rules, test fights of any two armies, powers to drop.' },
  { id: 'maps', path: 'maps/', name: 'Maps', what: 'Move objectives, cover and olive squads, edit waves, run bot reports.' },
  { id: 'campaign', path: 'campaign/', name: 'Campaign', what: 'Put the missions in order: chapters, their names, and slots still in planning.' },
  { id: 'powers', path: 'powers/', name: 'Powers', what: 'All eight support powers: timings, costs, words, sounds and icons.' },
  { id: 'terrain', path: 'terrain/', name: 'Terrain', what: 'How each kind of ground looks: sand, snow, mud and town; rocks, bushes, houses, water, roads and cliffs.' },
  { id: 'theme', path: 'theme/', name: 'Theme', what: 'The look of the menus and panels: folder, console or parchment style, every colour and font. Start of the sci-fi and medieval versions.' },
  { id: 'title', path: 'title/', name: 'Title', what: 'The title screen: the dusk battle, its pan, the lettering, the slam and the music; and the films that open each chapter.' },
  { id: 'hud', path: 'hud/', name: 'HUD', what: 'The buttons and panels around the map, on a phone and a laptop.' },
  { id: 'sfx', path: 'sfx/', name: 'Sound', what: 'Every sound effect and the radio voice, with sliders.' },
  { id: 'radio', path: 'radio/', name: 'Radio', what: 'Every radio line and map word: when each plays. Reword them and hear them on the radio.' },
  { id: 'menus', path: 'menus/', name: 'Menus', what: 'Every word on the menus and screens: top bar, operations, briefing, manual, requisition form, pause and report. Reword them.' },
  { id: 'intel', path: 'intel/', name: 'Intel', what: 'The blueprints: spin each odd object, edit its parts, code name and the survey team\'s notes.' },
  { id: 'charity', path: 'charity/', name: 'Charity', what: 'The charity tab on the Operations screen: its name, a paragraph, and the button out to a donation site.' },
  { id: 'music', path: 'music/', name: 'Music', what: 'The soundtrack library: add a song from a BeepBox link, take one out, hear it, see its length.' },
]

export const DEVLOG: SitePage = { id: 'devlog', path: 'devlog/', name: 'Dev log', what: 'How the game was made, day by day, with pictures.' }

export const PROTOTYPE: SitePage = { id: 'prototype', path: 'prototype/', name: 'Prototype', what: 'The first playable version, kept as it was.' }
