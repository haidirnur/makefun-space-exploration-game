// VOID CHART — world state: the ship, the survey sites, the drifting
// rocks and the starfield. Pure state and update rules; no drawing here.
import {
  ASTEROID_COUNT, ASTEROID_HIT, DOCK_RANGE, DRAG, FUEL_BURN, FUEL_MAX,
  HULL_MAX, MAX_SPEED, MISSION_TIME, REFUEL_RATE, SCAN_RANGE, SCAN_TIME,
  SITE_DEFS, STAR_COUNT, THRUST, VALUE_TARGET, WORLD_H, WORLD_SEED,
  WORLD_W,
} from './config.js';
import { mulberry32, range } from './random.js';

export function createWorld() {
  const rng = mulberry32(WORLD_SEED);
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0, Math.PI * 2),
      bright: range(rng, 0.35, 1),
    });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      r: range(rng, 260, 520),
      hue: i % 3,
    });
  }
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    let x = rng() * WORLD_W;
    let y = rng() * WORLD_H;
    // Keep the Anchorage approach clear so a new pilot is never ambushed.
    if (Math.hypot(x - 1600, y - 1200) < 260) { x = 300 + rng() * 500; y = 300 + rng() * 400; }
    asteroids.push({
      x, y,
      r: range(rng, 9, 26),
      vx: range(rng, -14, 14),
      vy: range(rng, -14, 14),
      rot: rng() * Math.PI * 2,
      vr: range(rng, -0.4, 0.4),
      shade: range(rng, 0.5, 0.9),
    });
  }
  const sites = SITE_DEFS.map((def) => ({
    ...def,
    discovered: false,
    scan: 0,
    ring: rng() * Math.PI * 2,
  }));
  return {
    timeLeft: MISSION_TIME,
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    value: 0,
    target: VALUE_TARGET,
    ship: { x: 1600, y: 1080, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    waypoint: null,
    sites,
    asteroids,
    stars,
    nebulae,
    log: [],
    scanTarget: null,
    docked: false,
    invuln: 0,
    won: false,
    lost: false,
    endReason: '',
    elapsed: 0,
  };
}

export function logEntry(world, text) {
  world.log.unshift({ t: world.elapsed, text });
  if (world.log.length > 7) world.log.length = 7;
}

export function nearestSite(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const site of world.sites) {
    const d = Math.hypot(site.x - x, site.y - y);
    if (d < bestD) { bestD = d; best = site; }
  }
  return { site: best, dist: bestD };
}

// One physics + mission tick. dt is seconds. input carries the held keys
// and the mouse waypoint. Returns nothing; mutates world.
export function updateWorld(world, dt, input) {
  if (world.won || world.lost) return;
  world.elapsed += dt;
  world.timeLeft -= dt;
  if (world.invuln > 0) world.invuln -= dt;

  const ship = world.ship;
  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;

  // Mouse waypoint: gentle autopilot toward the clicked point, braking
  // as it closes in so the skiff arrives instead of flying past.
  if (!ax && !ay && world.waypoint) {
    const dx = world.waypoint.x - ship.x;
    const dy = world.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 24) {
      world.waypoint = null;
    } else {
      ax = dx / d;
      ay = dy / d;
      if (d < 240) {
        const sp = Math.hypot(ship.vx, ship.vy);
        if (sp > 60) {
          const ease = d / 240;
          ax = ax * ease - (ship.vx / sp) * (1 - ease);
          ay = ay * ease - (ship.vy / sp) * (1 - ease);
        }
      }
    }
  }

  const mag = Math.hypot(ax, ay);
  ship.thrusting = false;
  if (mag > 0 && world.fuel > 0) {
    ship.thrusting = true;
    ship.vx += (ax / mag) * THRUST * dt;
    ship.vy += (ay / mag) * THRUST * dt;
    ship.angle = Math.atan2(ay, ax);
    world.fuel = Math.max(0, world.fuel - FUEL_BURN * dt);
  }

  // Drift: velocity decays slowly, so the ship glides rather than stops.
  const damp = Math.exp(-DRAG * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(WORLD_W - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD_H - 30, ship.y));

  // Docking at the Anchorage refuels the skiff.
  const anchorage = world.sites[0];
  const dockD = Math.hypot(ship.x - anchorage.x, ship.y - anchorage.y);
  world.docked = dockD < DOCK_RANGE && speed < 90;
  if (world.docked && world.fuel < FUEL_MAX) {
    world.fuel = Math.min(FUEL_MAX, world.fuel + REFUEL_RATE * dt);
  }

  // Scanning: hold position inside a site's scan range to survey it.
  const { site, dist } = nearestSite(world, ship.x, ship.y);
  world.scanTarget = null;
  if (site && site.kind !== 'station' && !site.discovered && dist < site.radius + SCAN_RANGE) {
    world.scanTarget = site;
    site.scan += dt / SCAN_TIME;
    if (site.scan >= 1) {
      site.scan = 1;
      site.discovered = true;
      world.value += site.value;
      logEntry(world, `${site.name} — ${site.resource} +${site.value} cr`);
    }
  } else {
    for (const s of world.sites) {
      if (!s.discovered && s !== site) s.scan = Math.max(0, s.scan - dt / (SCAN_TIME * 2));
    }
  }

  // Rocks drift and hurt. A strike knocks the ship away.
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.vr * dt;
    if (rock.x < 0) rock.x += WORLD_W;
    if (rock.x > WORLD_W) rock.x -= WORLD_W;
    if (rock.y < 0) rock.y += WORLD_H;
    if (rock.y > WORLD_H) rock.y -= WORLD_H;
    const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
    if (d < rock.r + 14 && world.invuln <= 0) {
      world.hull = Math.max(0, world.hull - ASTEROID_HIT);
      world.invuln = 1.2;
      const push = Math.hypot(ship.x - rock.x, ship.y - rock.y) || 1;
      ship.vx += ((ship.x - rock.x) / push) * 220;
      ship.vy += ((ship.y - rock.y) / push) * 220;
      logEntry(world, `HULL STRIKE — asteroid impact, -${ASTEROID_HIT} hull`);
    }
  }

  // Mission end states.
  if (world.value >= world.target) {
    world.won = true;
    world.endReason = 'Survey target reached. The Reach is charted.';
    logEntry(world, 'SURVEY COMPLETE — all target credits banked');
  } else if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    world.lost = true;
    world.endReason = 'Mission clock expired before the target was met.';
  } else if (world.hull <= 0) {
    world.lost = true;
    world.endReason = 'KESTREL-7 lost her hull to the rocks.';
  }
  // Stranded with an empty tank far from home: the clock decides it —
  // drift may still carry the skiff into a scan ring.
}

export function discoveredCount(world) {
  return world.sites.filter((s) => s.discovered && s.kind !== 'station').length;
}

export function totalSites(world) {
  return world.sites.filter((s) => s.kind !== 'station').length;
}
