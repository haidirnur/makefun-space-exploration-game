// VOID CHART — everything drawn: the Reach, the skiff, the scan, and the
// whole interface (fuel, hull, clock, survey value, discovery log,
// minimap, briefing and end screens). Canvas 2D only, no images.
import { PALETTE, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { discoveredCount, totalSites } from './world.js';

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * clamp(frac, 0, 1)), h - 2);
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
}

function drawPlanet(ctx, site, t) {
  const { x, y, radius: r } = site;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, site.color);
  g.addColorStop(1, '#0a0d18');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  if (site.kind === 'planet' || site.kind === 'moon') {
    // Surface bands and craters, shaded per world.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      const by = y - r * 0.6 + i * r * 0.42;
      ctx.beginPath();
      ctx.ellipse(x, by, r * 1.05, r * 0.16, 0.12 * (i % 2 ? 1 : -1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#000000';
    const craters = [[-0.3, 0.25, 0.16], [0.35, -0.2, 0.12], [0.1, 0.45, 0.1]];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath();
      ctx.arc(x + cx * r, y + cy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  if (site.id === 'threnody') {
    ctx.save();
    ctx.strokeStyle = 'rgba(200, 160, 240, 0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200, 160, 240, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.95, r * 0.5, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (site.kind === 'derelict') {
    // The Hollow Ark: a broken hull, ribs showing.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5 + Math.sin(t * 0.1) * 0.03);
    ctx.strokeStyle = '#c8d2dc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, 0);
    ctx.lineTo(r * 0.9, 0);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.32, -r * 0.42);
      ctx.lineTo(i * r * 0.32, r * 0.42);
      ctx.stroke();
    }
    ctx.fillStyle = '#ff5d5d';
    ctx.beginPath();
    ctx.arc(r * 0.55, -r * 0.1, 3.5 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (site.kind === 'field') {
    ctx.save();
    ctx.strokeStyle = 'rgba(201, 163, 95, 0.5)';
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Station ring and beacon.
  if (site.kind === 'station') {
    ctx.save();
    ctx.strokeStyle = '#8fb8dd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8f2ff';
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ANCHORAGE', x, y - r - 12);
    ctx.restore();
  }

  // Name + state label under every site.
  ctx.fillStyle = site.discovered ? PALETTE.green : PALETTE.hud;
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const label = site.discovered ? `${site.name} ✓ ${site.value} cr` : site.name;
  ctx.fillText(label, x, y + r + 18);

  // Scan ring while a survey is in progress.
  if (site.scan > 0 && !site.discovered) {
    ctx.save();
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + 26, -Math.PI / 2, -Math.PI / 2 + site.scan * Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(89, 214, 230, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r + 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`SCANNING ${Math.floor(site.scan * 100)}%`, x, y - r - 34);
    ctx.restore();
  }

  if (site.discovered) {
    ctx.save();
    ctx.strokeStyle = 'rgba(95, 224, 138, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(x, y, r + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, ship, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(t * 40) * 6;
    const g = ctx.createLinearGradient(0, 12, 0, 12 + flick + 18);
    g.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    g.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-5, 12);
    ctx.lineTo(0, 12 + flick + 16);
    ctx.lineTo(5, 12);
    ctx.closePath();
    ctx.fill();
  }
  // KESTREL-7 silhouette: dart nose, swept wings, twin pods.
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(7, 8);
  ctx.lineTo(16, 14);
  ctx.lineTo(7, 10);
  ctx.lineTo(4, 14);
  ctx.lineTo(-4, 14);
  ctx.lineTo(-7, 10);
  ctx.lineTo(-16, 14);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.shipAccent;
  ctx.beginPath();
  ctx.arc(0, -6, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a2b45';
  ctx.beginPath();
  ctx.arc(0, -6, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world, state) {
  // Top bar.
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(VIEW_W, 64.5);
  ctx.stroke();

  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('VOID CHART', 16, 26);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Survey of the Kestrel Reach  ·  KESTREL-7', 16, 46);

  bar(ctx, 330, 14, 200, 18, world.fuel / 100,
    world.fuel < 25 ? PALETTE.red : PALETTE.amber, 'FUEL', `${Math.floor(world.fuel)}%`);
  bar(ctx, 330, 38, 200, 18, world.hull / 100,
    world.hull < 30 ? PALETTE.red : PALETTE.green, 'HULL', `${Math.floor(world.hull)}%`);
  bar(ctx, 550, 14, 200, 18, world.timeLeft / 300,
    world.timeLeft < 60 ? PALETTE.red : PALETTE.cyan, 'CLOCK', fmtClock(world.timeLeft));
  bar(ctx, 550, 38, 200, 18, world.value / world.target,
    PALETTE.amber, 'SURVEY', `${world.value} / ${world.target} cr`);

  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SITES ${discoveredCount(world)}/${totalSites(world)}`, 770, 26);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  const target = world.scanTarget;
  ctx.fillText(target ? `SCANNING: ${target.name}` : (world.docked ? 'DOCKED — REFUELLING' : 'FLY TO A SITE TO SCAN IT'), 770, 46);

  // Discovery log (right panel).
  const lx = VIEW_W - 300;
  const ly = 78;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(lx, ly, 284, 196);
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.strokeRect(lx + 0.5, ly + 0.5, 284, 196);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', lx + 12, ly + 20);
  ctx.save();
  ctx.beginPath();
  ctx.rect(lx, ly + 28, 284, 168);
  ctx.clip();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  if (world.log.length === 0) {
    ctx.fillText('No surveys yet. Fly within a', lx + 12, ly + 46);
    ctx.fillText('site ring and hold to scan.', lx + 12, ly + 62);
  } else {
    world.log.forEach((entry, i) => {
      const y = ly + 44 + i * 21;
      ctx.fillStyle = i === 0 ? PALETTE.green : PALETTE.hud;
      ctx.fillText(entry.text, lx + 12, y);
    });
  }
  ctx.restore();

  // Minimap (bottom-left).
  const mw = 220;
  const mh = 165;
  const mx = 16;
  const my = VIEW_H - mh - 16;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.strokeRect(mx + 0.5, my + 0.5, mw, mh);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('CHART — KESTREL REACH', mx + 8, my + 15);
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;
  for (const site of world.sites) {
    ctx.fillStyle = site.discovered ? PALETTE.green : site.color;
    ctx.beginPath();
    ctx.arc(mx + site.x * sx, my + site.y * sy, site.kind === 'station' ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + world.ship.x * sx, my + world.ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(mx + world.ship.x * sx, my + world.ship.y * sy, 6, 0, Math.PI * 2);
  ctx.stroke();
  if (world.waypoint) {
    ctx.strokeStyle = PALETTE.cyan;
    ctx.beginPath();
    ctx.moveTo(mx + world.waypoint.x * sx - 5, my + world.waypoint.y * sy);
    ctx.lineTo(mx + world.waypoint.x * sx + 5, my + world.waypoint.y * sy);
    ctx.moveTo(mx + world.waypoint.x * sx, my + world.waypoint.y * sy - 5);
    ctx.lineTo(mx + world.waypoint.x * sx, my + world.waypoint.y * sy + 5);
    ctx.stroke();
  }

  // Controls hint (bottom centre).
  ctx.fillStyle = 'rgba(8, 18, 38, 0.7)';
  const hint = 'WASD / arrows — thrust    ·    click — autopilot    ·    dock at Anchorage to refuel    ·    P pause    ·    R restart    ·    M mute';
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  const hw = ctx.measureText(hint).width;
  ctx.fillRect((VIEW_W - hw) / 2 - 10, VIEW_H - 30, hw + 20, 22);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.textAlign = 'center';
  ctx.fillText(hint, VIEW_W / 2, VIEW_H - 15);
}

function drawBriefing(ctx, world) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(290, 120, 700, 460);
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2;
  ctx.strokeRect(290.5, 120.5, 700, 460);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VOID CHART', VIEW_W / 2, 190);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Survey of the Kestrel Reach', VIEW_W / 2, 222);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  const lines = [
    'You are the pilot of survey skiff KESTREL-7, launched from',
    'Meridian Anchorage with one tank, one clock, and seven',
    'uncharted sites to survey. Fly close, hold a scan, and',
    'bank survey credits. Reach 1000 credits before the clock',
    'runs out — and mind the rocks in the Shatter Belt.',
    '',
    'Fuel burns with every thrust. Dock at the Anchorage to',
    'refuel. The far sites pay best, but they cost the most fuel.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 262 + i * 24));
  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press any key or click to launch', VIEW_W / 2, 540);
}

function drawEnd(ctx, world) {
  ctx.fillStyle = world.won ? 'rgba(6, 26, 14, 0.78)' : 'rgba(30, 6, 6, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = world.won ? PALETTE.green : PALETTE.red;
  ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.won ? 'SURVEY COMPLETE' : 'SURVEY FAILED', VIEW_W / 2, 300);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(world.endReason, VIEW_W / 2, 340);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`SURVEY VALUE  ${world.value} / ${world.target} credits   ·   SITES ${discoveredCount(world)}/${totalSites(world)}`, VIEW_W / 2, 392);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press R to fly the Reach again', VIEW_W / 2, 440);
}

export function render(ctx, world, state, t) {
  // Camera follows the ship, clamped to the world.
  const camX = clamp(world.ship.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  const camY = clamp(world.ship.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);

  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, PALETTE.spaceTop);
  bg.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  ctx.translate(-camX, -camY);

  // Nebulae.
  for (const neb of world.nebulae) {
    const col = neb.hue === 0 ? PALETTE.nebulaA : neb.hue === 1 ? PALETTE.nebulaB : PALETTE.nebulaC;
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stars, twinkling.
  for (const star of world.stars) {
    const a = star.bright * (0.6 + 0.4 * Math.sin(t * 1.5 + star.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(star.x, star.y, star.r, star.r);
  }
  ctx.globalAlpha = 1;

  // World border.
  ctx.strokeStyle = 'rgba(127, 168, 201, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.strokeRect(4, 4, WORLD_W - 8, WORLD_H - 8);
  ctx.setLineDash([]);

  // Sites.
  for (const site of world.sites) drawPlanet(ctx, site, t);

  // Asteroids.
  for (const rock of world.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = `rgba(${Math.floor(120 * rock.shade)}, ${Math.floor(110 * rock.shade)}, ${Math.floor(100 * rock.shade)}, 1)`;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = rock.r * (0.75 + ((i * 37) % 10) / 28);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // Waypoint marker.
  if (world.waypoint) {
    ctx.save();
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 2;
    const pulse = 10 + Math.sin(t * 4) * 3;
    ctx.beginPath();
    ctx.arc(world.waypoint.x, world.waypoint.y, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(world.waypoint.x - 16, world.waypoint.y);
    ctx.lineTo(world.waypoint.x + 16, world.waypoint.y);
    ctx.moveTo(world.waypoint.x, world.waypoint.y - 16);
    ctx.lineTo(world.waypoint.x, world.waypoint.y + 16);
    ctx.stroke();
    ctx.restore();
  }

  // The skiff (blink while invulnerable after a strike).
  if (world.invuln <= 0 || Math.floor(t * 12) % 2 === 0) {
    drawShip(ctx, world.ship, t);
  }

  ctx.restore();

  drawHud(ctx, world, state);
  if (state === 'briefing') drawBriefing(ctx, world);
  if (state === 'over') drawEnd(ctx, world);
  if (state === 'paused') {
    ctx.fillStyle = 'rgba(3, 6, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', VIEW_W / 2, VIEW_H / 2);
  }
}
