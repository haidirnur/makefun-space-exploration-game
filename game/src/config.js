// VOID CHART — game constants, palette and the survey-site catalogue.
// Every number here is a design choice for this game only.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 3200;
export const WORLD_H = 2400;

export const MISSION_TIME = 300; // seconds on the mission clock
export const VALUE_TARGET = 1000; // survey credits needed to complete the survey
export const FUEL_MAX = 100;
export const HULL_MAX = 100;
export const THRUST = 260; // px/s^2 of main-engine acceleration
export const DRAG = 0.55; // per-second velocity damping (drift you can feel)
export const MAX_SPEED = 340;
export const FUEL_BURN = 5.5; // units per second of thrust
export const REFUEL_RATE = 34; // units per second while docked
export const SCAN_RANGE = 170; // px from a site centre to hold a scan
export const SCAN_TIME = 2.6; // seconds of held scan to complete a survey
export const DOCK_RANGE = 90; // px from the Anchorage to dock and refuel
export const ASTEROID_HIT = 12; // hull lost per rock strike
export const WORLD_SEED = 20261204;

export const PALETTE = {
  spaceTop: '#050914',
  spaceBottom: '#0b1530',
  nebulaA: '#1c2b52',
  nebulaB: '#3a1f4d',
  nebulaC: '#0f3a3a',
  hud: '#cfe8ff',
  hudDim: '#7fa8c9',
  hudPanel: 'rgba(8, 18, 38, 0.94)',
  hudLine: 'rgba(127, 168, 201, 0.45)',
  amber: '#ffb935',
  green: '#5fe08a',
  red: '#ff5d5d',
  cyan: '#59d6e6',
  ship: '#e8f2ff',
  shipAccent: '#ffb935',
};

// The eight survey sites of the Kestrel Reach. Values rise with distance
// from the Anchorage, so a route is a decision: near sites are safe and
// cheap, the far ones pay for the fuel they cost.
export const SITE_DEFS = [
  {
    id: 'anchorage', name: 'MERIDIAN ANCHORAGE', kind: 'station',
    x: 1600, y: 1200, radius: 46, color: '#8fb8dd',
    resource: 'Home station — dock to refuel', value: 0,
    blurb: 'Survey skiff KESTREL-7 berths here.',
  },
  {
    id: 'emberfall', name: 'EMBERFALL', kind: 'planet',
    x: 1150, y: 820, radius: 58, color: '#e06a2e',
    resource: 'Helium-3 vents', value: 120,
    blurb: 'A volcanic world breathing fire into the dark.',
  },
  {
    id: 'glaciem', name: 'GLACIEM', kind: 'moon',
    x: 2050, y: 760, radius: 40, color: '#bfe6f2',
    resource: 'Water-ice shelves', value: 90,
    blurb: 'A frozen moon, cracked like old glass.',
  },
  {
    id: 'threnody', name: 'THRENODY', kind: 'planet',
    x: 2450, y: 1560, radius: 78, color: '#b78ae0',
    resource: 'Xenocrystal reefs', value: 180,
    blurb: 'A ringed giant humming in violet.',
  },
  {
    id: 'hollow-ark', name: 'THE HOLLOW ARK', kind: 'derelict',
    x: 700, y: 1750, radius: 52, color: '#9aa5b1',
    resource: 'Ancient relic core', value: 250,
    blurb: 'A dead ship, older than any chart. It is listening.',
  },
  {
    id: 'shatter-belt', name: 'SHATTER BELT', kind: 'field',
    x: 2600, y: 560, radius: 64, color: '#c9a35f',
    resource: 'Ferrocrete ore', value: 110,
    blurb: 'A grinding sea of broken stone.',
  },
  {
    id: 'veyl-prime', name: 'VEYL PRIME', kind: 'planet',
    x: 520, y: 620, radius: 66, color: '#4ec98a',
    resource: 'Bio-luminescent flora', value: 200,
    blurb: 'A green world that glows back at you.',
  },
  {
    id: 'pale-meridian', name: 'PALE MERIDIAN', kind: 'planet',
    x: 2920, y: 2050, radius: 48, color: '#e8e4d8',
    resource: 'Dark-matter trace', value: 300,
    blurb: 'The farthest charted rock. Worth the whole tank.',
  },
];

export const ASTEROID_COUNT = 26;
export const STAR_COUNT = 420;
