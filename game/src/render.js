// Embermere rendering: sky that follows the clock, lake, dock, angler,
// line and fish, plus HUD, shop, log and summary panels. Canvas 2D only.
import { VIEW, SPOTS, BAITS, SPECIES, RARITY, GEAR } from './config.js';
import { clamp, lerp } from './random.js';
import { clockLabel, dayFraction, goalProgress, isDusk } from './world.js';
import { drawFish, fishDisplaySize } from './fish-art.js';

const W = VIEW.w, H = VIEW.h, WY = VIEW.waterY;
const FONT = 'Georgia, "Times New Roman", serif';
const SANS = 'Verdana, Geneva, sans-serif';

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}
// Sky keyframes through the day: dawn, morning, afternoon, golden, dusk.
const SKY = [
  { t: 0.0, top: '#5b7fb8', mid: '#e8a37c', low: '#ffd9a0', water: '#3d6e8a', deep: '#1d3d55', sun: '#ffb37a' },
  { t: 0.25, top: '#6fb3dd', mid: '#bfe0ee', low: '#fdf0d0', water: '#3f8aa8', deep: '#1e546e', sun: '#fff3c4' },
  { t: 0.55, top: '#5ea8d8', mid: '#a8d4e8', low: '#ffe9bb', water: '#35809e', deep: '#1a4c66', sun: '#ffedb8' },
  { t: 0.8, top: '#7a6bb0', mid: '#e88a5c', low: '#ffc46b', water: '#4a6a8a', deep: '#22384f', sun: '#ff9a4a' },
  { t: 1.0, top: '#2c2a55', mid: '#7a4a72', low: '#e87a52', water: '#2c445e', deep: '#14222f', sun: '#ff7a45' },
];
function skyAt(f) {
  let i = 0;
  while (i < SKY.length - 2 && f > SKY[i + 1].t) i++;
  const a = SKY[i], b = SKY[i + 1], t = clamp((f - a.t) / (b.t - a.t), 0, 1);
  const out = {};
  for (const k of ['top', 'mid', 'low', 'water', 'deep', 'sun']) out[k] = mix(a[k], b[k], t);
  return out;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(18,26,36,${alpha})`; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.55)'; ctx.lineWidth = 1.6; rr(ctx, x, y, w, h, 14); ctx.stroke();
}
function text(ctx, s, x, y, size, color = '#fdf6e3', align = 'left', font = SANS, weight = 'bold') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}

export function rodTip(w) {
  const bend = w.phase === 'fight' ? clamp(w.fight.tension / 100, 0, 1.15) :
    w.phase === 'charge' ? -0.25 - w.power * 0.35 : w.phase === 'cast' ? 0.5 : 0.08;
  return { x: 292 + bend * 62, y: 300 - Math.abs(bend) * 6 + bend * 34, bend };
}

function drawScene(ctx, w) {
  const f = dayFraction(w), sky = skyAt(f), t = w.time;
  const g = ctx.createLinearGradient(0, 0, 0, WY);
  g.addColorStop(0, sky.top); g.addColorStop(0.55, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WY + 2);
  // Sun travelling its arc, sinking at last light.
  const sunX = lerp(180, 1120, f), sunY = WY - 60 - Math.sin(f * Math.PI) * 250;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,220,150,0.85)'); glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = sky.sun; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 6.29); ctx.fill();
  // Clouds
  ctx.fillStyle = 'rgba(255,250,240,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + i)) % 1450) - 90, cy = 52 + (i % 3) * 44 + Math.sin(i * 7) * 8;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 22], [-34, 8, 20], [8, -14, 22]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.62, 0, 0, 6.29); ctx.fill();
    }
  }
  // Birds
  ctx.strokeStyle = 'rgba(40,45,70,0.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 310 + t * 17) % 1400) - 60, by = 92 + i * 26 + Math.sin(t * 2 + i * 2) * 7;
    const flap = Math.sin(t * 9 + i * 1.7) * 6;
    ctx.beginPath(); ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
  }
  // Far shore: layered hills and pine silhouettes.
  for (const [base, amp, color] of [[WY - 96, 66, 'rgba(70,90,120,0.55)'], [WY - 58, 44, 'rgba(44,72,84,0.8)']]) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, WY);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 + base)) * amp);
    ctx.lineTo(W, WY); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#274b46';
  for (let i = 0; i < 46; i++) {
    const px = 330 + i * 21 + Math.sin(i * 13.7) * 7, ph = 34 + (Math.sin(i * 7.3) * 0.5 + 0.5) * 40;
    ctx.beginPath(); ctx.moveTo(px, WY - 66 - ph); ctx.lineTo(px - 9, WY - 62); ctx.lineTo(px + 9, WY - 62); ctx.fill();
  }
  // Water
  const wg = ctx.createLinearGradient(0, WY, 0, H);
  wg.addColorStop(0, sky.water); wg.addColorStop(1, sky.deep);
  ctx.fillStyle = wg; ctx.fillRect(0, WY, W, H - WY);
  // Sun glitter path
  for (let i = 0; i < 70; i++) {
    const gy = WY + 8 + (i / 70) * (H - WY - 16);
    const spread = 26 + (gy - WY) * 0.55;
    const gx = sunX + Math.sin(i * 37.7 + t * 1.6) * spread;
    ctx.fillStyle = `rgba(255,214,140,${0.35 - (gy - WY) / (H - WY) * 0.22})`;
    ctx.fillRect(gx - 14 - (gy - WY) * 0.08, gy, 28 + (gy - WY) * 0.16, 2.4);
  }
  // Gentle wave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 2;
  for (let r = 0; r < 7; r++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const y = WY + 26 + r * 36 + Math.sin(x * 0.02 + t * 1.7 + r * 2.2) * 3;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  drawSpots(ctx, w);
  drawDockAndAngler(ctx, w);
  drawUnderwater(ctx, w);
  drawLineAndBobber(ctx, w);
  // Particles and ripples
  for (const r of w.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${clamp(r.life, 0, 1) * 0.55})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, 6.29); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,250,255,0.9)';
  for (const p of w.particles) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill(); }
}

function drawSpots(ctx, w) {
  for (let i = 0; i < SPOTS.length; i++) {
    const s = SPOTS[i], active = w.spot === i;
    // Reeds, shade pool and deep channel dressing per spot.
    if (s.id === 'reeds') {
      for (let k = 0; k < 26; k++) {
        const rx = s.x - s.rx + k * 12 + Math.sin(k * 9.1) * 5;
        const rh = 58 + (Math.sin(k * 5.7) * 0.5 + 0.5) * 52;
        ctx.strokeStyle = k % 3 ? '#3f7d4e' : '#57a05e'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(rx, WY + 26);
        ctx.quadraticCurveTo(rx + Math.sin(w.time * 1.3 + k) * 6, WY - rh * 0.5, rx + Math.sin(w.time + k * 2) * 11, WY - rh);
        ctx.stroke();
        if (k % 5 === 0) { ctx.fillStyle = '#7a4a2b'; ctx.fillRect(rx - 3, WY - rh - 16, 6, 20); }
      }
      ctx.fillStyle = '#4c8a58';
      for (let k = 0; k < 7; k++) {
        const lx = s.x - 110 + k * 36 + Math.sin(k * 8) * 8, ly = WY + 34 + (k % 3) * 22;
        ctx.beginPath(); ctx.ellipse(lx, ly, 21, 7, 0.15, 0, 6.29); ctx.fill();
      }
      ctx.fillStyle = '#ffb7c9'; ctx.beginPath(); ctx.arc(s.x - 40, WY + 30, 7, 0, 6.29); ctx.fill();
    } else if (s.id === 'shade') {
      const g = ctx.createRadialGradient(s.x, WY + 60, 10, s.x, WY + 60, s.rx + 40);
      g.addColorStop(0, 'rgba(16,34,52,0.55)'); g.addColorStop(1, 'rgba(16,34,52,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(s.x, WY + 62, s.rx + 46, 66, 0, 0, 6.29); ctx.fill();
      if (w.gear.lamp || isDusk(w)) { // lamp glow on the shade
        const lg = ctx.createRadialGradient(s.x, WY + 16, 4, s.x, WY + 16, 170);
        lg.addColorStop(0, 'rgba(255,196,100,0.5)'); lg.addColorStop(1, 'rgba(255,160,60,0)');
        ctx.fillStyle = lg; ctx.fillRect(s.x - 180, WY - 60, 360, 220);
      }
    } else {
      ctx.fillStyle = 'rgba(10,30,48,0.4)';
      ctx.beginPath(); ctx.ellipse(s.x, WY + 108, s.rx + 30, 92, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(160,220,255,0.35)'; ctx.lineWidth = 2.4;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(s.x, WY + 52 + k * 34, 66 + k * 26 + Math.sin(w.time * 1.4 + k * 2) * 7, 13 + k * 5, 0, 0, 6.29);
        ctx.stroke();
      }
      // A buoy marking the channel
      const by = WY + 6 + Math.sin(w.time * 2.2) * 4;
      ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(s.x + 96, by, 13, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fdf6e3'; ctx.fillRect(s.x + 84, by - 4, 24, 7);
    }
    if (w.screen === 'play' && !w.panel && (w.phase === 'aim' || w.phase === 'charge')) {
      ctx.strokeStyle = active ? '#ffd166' : 'rgba(255,255,255,0.4)';
      ctx.lineWidth = active ? 3.4 : 2; ctx.setLineDash([9, 8]);
      ctx.beginPath(); ctx.ellipse(s.x, WY + 30, s.rx * 0.82, 30, 0, 0, 6.29); ctx.stroke();
      ctx.setLineDash([]);
      panel(ctx, s.x - 104, WY - 176, 208, 40, active ? 0.92 : 0.66);
      text(ctx, `${s.key}  ${s.name}`, s.x, WY - 163, 17, active ? '#ffd166' : '#e8eef2', 'center');
      text(ctx, s.id === 'reeds' ? 'minnow · dace · carp' : s.id === 'shade' ? 'perch · bream · eel' : 'trout · pike · sturgeon',
        s.x, WY - 144, 12.5, '#c9d6de', 'center', SANS, 'normal');
    }
  }
}

function drawDockAndAngler(ctx, w) {
  // Shore bank and dock planks reaching over the shade.
  ctx.fillStyle = '#4a5d3a'; ctx.beginPath();
  ctx.moveTo(0, WY + 60); ctx.quadraticCurveTo(150, WY - 6, 330, WY + 34);
  ctx.lineTo(330, H); ctx.lineTo(0, H); ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  for (let i = 0; i < 12; i++) ctx.fillRect(58 + i * 52, WY - 6 + Math.sin(i) * 1.5, 48, 13);
  ctx.fillStyle = '#54382a';
  for (const px of [110, 300, 490, 650]) ctx.fillRect(px, WY + 4, 17, 128);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (const px of [110, 300, 490, 650]) ctx.fillRect(px - 6, WY + 118, 30, 8);
  // Crates, bucket and lantern posts
  ctx.fillStyle = '#8a6238'; ctx.fillRect(96, WY - 52, 52, 46);
  ctx.strokeStyle = '#5f4023'; ctx.lineWidth = 3; ctx.strokeRect(96, WY - 52, 52, 46);
  ctx.beginPath(); ctx.moveTo(96, WY - 52); ctx.lineTo(148, WY - 6); ctx.moveTo(148, WY - 52); ctx.lineTo(96, WY - 6); ctx.stroke();
  ctx.fillStyle = '#7d8a96'; ctx.beginPath();
  ctx.moveTo(176, WY - 34); ctx.lineTo(214, WY - 34); ctx.lineTo(208, WY - 4); ctx.lineTo(182, WY - 4); ctx.fill();
  ctx.fillStyle = '#a8c8dd'; ctx.fillRect(178, WY - 34, 34, 6);
  for (const lx of [452, 668]) {
    ctx.fillStyle = '#4a3423'; ctx.fillRect(lx, WY - 118, 8, 114);
    const lit = isDusk(w) || w.gear.lamp;
    if (lit) {
      const g = ctx.createRadialGradient(lx + 4, WY - 128, 2, lx + 4, WY - 128, 74);
      g.addColorStop(0, 'rgba(255,205,110,0.9)'); g.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = g; ctx.fillRect(lx - 76, WY - 206, 160, 160);
    }
    ctx.fillStyle = lit ? '#ffd166' : '#c9b896'; rr(ctx, lx - 8, WY - 142, 24, 28, 5); ctx.fill();
    ctx.strokeStyle = '#4a3423'; ctx.lineWidth = 2.6; rr(ctx, lx - 8, WY - 142, 24, 28, 5); ctx.stroke();
  }
  // Angler: seated silhouette with a hat, rod bending under load.
  const tip = rodTip(w);
  const ax = 238, ay = WY - 8;
  ctx.strokeStyle = '#2e3a4a'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 62); ctx.lineTo(ax + 6, ay - 8); ctx.stroke(); // torso
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 10); ctx.lineTo(ax + 44, ay - 4); ctx.lineTo(ax + 48, ay + 34); ctx.stroke(); // legs
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 2, ay - 52); ctx.lineTo(ax + 42, ay - 66); ctx.stroke(); // arm to rod
  ctx.fillStyle = '#e8b58a'; ctx.beginPath(); ctx.arc(ax - 2, ay - 82, 16, 0, 6.29); ctx.fill(); // head
  ctx.fillStyle = '#c4552d'; ctx.beginPath(); ctx.ellipse(ax - 2, ay - 94, 27, 8, -0.08, 0, 6.29); ctx.fill(); // hat brim
  ctx.beginPath(); ctx.ellipse(ax - 4, ay - 100, 15, 11, 0, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#3f6b5a'; rr(ctx, ax - 17, ay - 70, 34, 52, 10); ctx.fill(); // jacket
  // Rod: quadratic curve from hands to tip, bend shows tension.
  const hand = { x: ax + 42, y: ay - 66 };
  ctx.strokeStyle = w.gear.rod ? '#8a5a2b' : '#6b4a2f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(hand.x - 26, hand.y + 16);
  ctx.quadraticCurveTo(lerp(hand.x, tip.x, 0.55), lerp(hand.y, tip.y, 0.55) - 26 - tip.bend * 22, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.arc(hand.x + 4, hand.y + 12, 9, 0, 6.29); ctx.fill(); // reel
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(hand.x + 4, hand.y + 12, 9, w.time * (w.reelHeld ? 9 : 0), w.time * (w.reelHeld ? 9 : 0) + 4); ctx.stroke();
}

function drawUnderwater(ctx, w) {
  // Fish shadows cruising while waiting; the hooked fish in the fight.
  if (w.phase === 'wait' || w.phase === 'bite') {
    for (const s of w.shadowFish) {
      const sp = SPECIES[Math.floor(Math.abs(Math.sin(s.ph * 9)) * SPECIES.length) % SPECIES.length];
      drawFish(ctx, { ...sp, body: 'rgba(14,36,52,0.55)', belly: 'rgba(14,36,52,0.4)', fin: 'rgba(14,36,52,0.55)' },
        s.x, s.y + Math.sin(w.time * 2 + s.ph) * 6, s.s, s.vx > 0 ? 1 : -1, Math.sin(w.time * 5 + s.ph) * 0.08);
    }
  }
  if (w.phase === 'fight' && w.fight) {
    const f = w.fight;
    const air = f.airborne > 0 ? Math.sin((0.55 - f.airborne) / 0.55 * Math.PI) * 118 : 0;
    const fy = f.y - air;
    if (air > 4) { // shadow on the water under the leaping fish
      ctx.fillStyle = 'rgba(10,30,45,0.35)';
      ctx.beginPath(); ctx.ellipse(f.x, WY + 16, 66, 12, 0, 0, 6.29); ctx.fill();
    }
    drawFish(ctx, f.species, f.x, fy, fishDisplaySize(f.species, f.weight) * 1.25,
      -1, Math.sin(w.time * 7) * 0.16 - (air > 0 ? 0.35 : 0));
    if (f.state === 'telegraph') {
      text(ctx, '!', f.x, fy - 74, 44, '#ffd166', 'center', SANS);
      text(ctx, 'it is about to run…', f.x, fy - 104, 16, '#ffe9bb', 'center');
    }
  }
  if (w.phase === 'landed' && w.lastCatch) {
    // The catch held up beside the angler, dripping.
    const c = w.lastCatch;
    const bob = Math.sin(w.time * 2.4) * 5;
    drawFish(ctx, c.species, 512, WY - 118 + bob, fishDisplaySize(c.species, c.weight) * 1.2,
      1, Math.sin(w.time * 6) * 0.1);
    ctx.strokeStyle = 'rgba(240,250,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(512 - 46 * fishDisplaySize(c.species, c.weight), WY - 118 + bob);
    ctx.lineTo(302, 304); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const dx = 500 + Math.sin(i * 7.3 + w.time * 3) * 52;
      const dy = WY - 92 + ((w.time * 130 + i * 37) % 78);
      ctx.fillStyle = 'rgba(220,245,255,0.85)';
      ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, 6.29); ctx.fill();
    }
  }
}

function drawLineAndBobber(ctx, w) {
  const tip = rodTip(w);
  let end = null;
  if (w.phase === 'cast') {
    const t = clamp(w.castT, 0, 1);
    end = { x: lerp(w.castFrom.x, w.castTo.x, t),
            y: lerp(w.castFrom.y, w.castTo.y, t) - Math.sin(t * Math.PI) * 190 };
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.setLineDash([4, 7]); ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) { const u = i / 20;
      const px = lerp(w.castFrom.x, w.castTo.x, u), py = lerp(w.castFrom.y, w.castTo.y, u) - Math.sin(u * Math.PI) * 190;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.stroke(); ctx.setLineDash([]);
  } else if (w.bobber && (w.phase === 'wait' || w.phase === 'bite')) {
    end = { x: w.bobber.x, y: w.bobber.y + w.bobber.dip * 7 + Math.sin(w.time * 2.6) * 2.5 };
  } else if (w.phase === 'fight' && w.fight) {
    const air = w.fight.airborne > 0 ? Math.sin((0.55 - w.fight.airborne) / 0.55 * Math.PI) * 118 : 0;
    // Line ends at the mouth: fish faces left, jaw tip ~66 units out, and a
    // leaping fish rotates nose-up, so the mouth rises with the bend.
    const mouthOut = 66 * fishDisplaySize(w.fight.species, w.fight.weight) * 1.25;
    const bend = air > 0 ? -0.32 : 0;
    end = { x: w.fight.x - mouthOut * Math.cos(bend),
            y: w.fight.y - air + mouthOut * Math.sin(bend) + 4 };
  } else if (w.phase === 'aim' || w.phase === 'charge') {
    // Aim marker and predicted arc while charging.
    const mx = w.aimX, my = WY + 30;
    ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(mx, my, 30 + Math.sin(w.time * 4) * 4, 10, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, my - 26); ctx.lineTo(mx, my - 12); ctx.stroke();
    if (w.phase === 'charge') {
      const rodBonus = w.gear.rod ? 190 : 0;
      const tx = clamp(250 + (300 + w.power * (620 + rodBonus)) * 0.72 + (w.aimX - SPOTS[w.spot].x) * 0.55, 330, 1220);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.setLineDash([5, 8]); ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const u = i / 24;
        const px = lerp(tip.x, tx, u), py = lerp(tip.y, WY + 14, u) - Math.sin(u * Math.PI) * (90 + w.power * 150);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(tx, WY + 18, 34, 11, 0, 0, 6.29); ctx.stroke();
    }
    end = { x: tip.x + 16, y: tip.y + 44 + Math.sin(w.time * 2) * 4 };
  }
  if (!end) return;
  const tension = w.phase === 'fight' ? w.fight.tension : 30;
  const lineColor = w.phase === 'fight'
    ? (tension > 84 ? '#ff5a4a' : tension > 68 ? '#ffb35c' : tension < 16 ? 'rgba(255,255,255,0.45)' : '#ffe9a8')
    : 'rgba(255,252,240,0.85)';
  ctx.strokeStyle = lineColor; ctx.lineWidth = w.phase === 'fight' ? 2.8 : 2;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  const sag = w.phase === 'fight' ? clamp(26 - tension * 0.3, -8, 26) : 30;
  ctx.quadraticCurveTo(lerp(tip.x, end.x, 0.5), lerp(tip.y, end.y, 0.5) + sag, end.x, end.y);
  ctx.stroke();
  if (w.bobber && (w.phase === 'wait' || w.phase === 'bite' || w.phase === 'cast')) {
    ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(end.x, end.y, 8, Math.PI, 6.29); ctx.fill();
    ctx.fillStyle = '#fdf6e3'; ctx.beginPath(); ctx.arc(end.x, end.y, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#8a3320'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(end.x, end.y, 8, 0, 6.29); ctx.stroke();
  }
  if (w.phase === 'bite') {
    const pulse = 1 + Math.sin(w.time * 16) * 0.16;
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(end.x, end.y - 58, 27 * pulse, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#b97a1e'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '!', end.x, end.y - 57, 38, '#5a3410', 'center');
    text(ctx, 'STRIKE!', end.x, end.y - 104, 24, '#ffd166', 'center');
  }
}

function drawHud(ctx, w) {
  const g = goalProgress(w);
  panel(ctx, 16, 14, 612, 64);
  text(ctx, `Day ${w.day}`, 36, 36, 24, '#ffd166');
  text(ctx, clockLabel(w), 128, 36, 24, '#fdf6e3');
  // Day arc dial
  const dx = 232, dy = 46;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(dx, dy, 22, Math.PI, 6.29); ctx.stroke();
  const a = Math.PI + dayFraction(w) * Math.PI;
  ctx.fillStyle = '#ffb35c'; ctx.beginPath();
  ctx.arc(dx + Math.cos(a) * 22, dy + Math.sin(a) * 22, 6, 0, 6.29); ctx.fill();
  text(ctx, `🪙 ${w.coins}`, 282, 36, 23, '#ffe9a8');
  text(ctx, `🐟 ${w.caughtToday} caught`, 392, 36, 21, '#fdf6e3');
  text(ctx, `Goal ${Math.min(w.caughtToday, g.fish)}/${g.fish} fish · ${Math.min(w.rareToday, g.rare)}/${g.rare} rare · ${Math.min(w.earnedToday, g.coins)}/${g.coins} coins` +
    (g.met ? '  ✓ MET' : ''), 36, 64, 15.5, g.met ? '#9fe8a8' : '#c9d6de', 'left', SANS, 'normal');
  // Spot / bait / gear strip
  panel(ctx, 644, 14, 620, 64);
  text(ctx, `Spot: ${SPOTS[w.spot].name} (1/2/3)`, 664, 34, 17, '#fdf6e3');
  text(ctx, `Bait: ${BAITS[w.bait].name} (Q)`, 664, 60, 16, '#c9d6de', 'left', SANS, 'normal');
  const owned = GEAR.filter((x) => w.gear[x.id]).map((x) => x.name.split(' ').slice(-1)[0]);
  text(ctx, owned.length ? `Gear: ${owned.join(' · ')}` : 'Gear: none yet — visit the shop (B)',
    1250, 34, 16, '#ffe9a8', 'right');
  text(ctx, 'B shop · L log · H help · M mute', 1250, 60, 14.5, '#9fb4c0', 'right', SANS, 'normal');

  if (w.phase === 'charge') {
    panel(ctx, 440, H - 92, 400, 58);
    text(ctx, 'CAST POWER — release!', 640, H - 76, 16, '#ffd166', 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, 466, H - 62, 348, 18, 9); ctx.fill();
    const grad = ctx.createLinearGradient(466, 0, 814, 0);
    grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.65, '#ffd166'); grad.addColorStop(1, '#ff7a4a');
    ctx.fillStyle = grad; rr(ctx, 466, H - 62, 348 * w.power, 18, 9); ctx.fill();
    // Spot sweet-zone marker on the power bar
    const rodBonus = w.gear.rod ? 190 : 0;
    const need = clamp(((SPOTS[w.spot].x - 250) / 0.72 - 300) / (620 + rodBonus), 0, 1);
    ctx.fillStyle = '#fff'; ctx.fillRect(466 + 348 * need - 2, H - 68, 4, 30);
  }
  if (w.phase === 'fight' && w.fight) drawFightHud(ctx, w);
  if (w.messageT > 0 && w.message) {
    ctx.font = `bold 19px ${SANS}`;
    const tw = ctx.measureText(w.message).width + 44;
    panel(ctx, 640 - tw / 2, 92, tw, 42, 0.9);
    text(ctx, w.message, 640, 114, 19, '#fdf6e3', 'center');
  }
  const hints = {
    aim: 'A/D or mouse: aim · hold SPACE/click: charge cast · 1/2/3 spot · Q bait',
    charge: 'Release to cast — land in the ring for a perfect cast',
    cast: '…', wait: 'Watch the bobber. Nibbles dip — the real bite PLUNGES with a !',
    bite: 'SPACE / click NOW to strike!',
    fight: 'HOLD to reel in the green · RELEASE on surges · slack loses the hook',
    landed: 'SPACE / click: back to fishing · B shop · L log',
    lost: 'SPACE / click: cast again',
  };
  if (hints[w.phase] && !w.panel) {
    ctx.font = `bold 16px ${SANS}`;
    const tw = ctx.measureText(hints[w.phase]).width + 40;
    panel(ctx, 640 - tw / 2, H - 40, tw, 34, 0.78);
    text(ctx, hints[w.phase], 640, H - 22, 16, '#e8eef2', 'center');
  }
}

function drawFightHud(ctx, w) {
  const f = w.fight;
  panel(ctx, 340, H - 152, 600, 104, 0.92);
  const stateLabel = f.state === 'run' ? 'SURGE — ease off!' :
    f.state === 'telegraph' ? 'It gathers itself…' :
    f.state === 'trick' ? 'Slack trick — keep tension!' : 'Tired — REEL in the green!';
  const stateColor = f.state === 'run' ? '#ff8a70' : f.state === 'rest' ? '#9fe8a8' : '#ffd166';
  text(ctx, stateLabel, 640, H - 134, 21, stateColor, 'center');
  // Tension bar with green band
  const bx = 376, bw = 528, by = H - 116;
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, bx, by, bw, 20, 10); ctx.fill();
  const lo = w.gear.reel ? 34 : 40, hi = w.gear.reel ? 74 : 68;
  ctx.fillStyle = 'rgba(110,220,130,0.75)';
  ctx.fillRect(bx + bw * lo / 115, by, bw * (hi - lo) / 115, 20);
  ctx.fillStyle = 'rgba(255,90,74,0.8)';
  ctx.fillRect(bx + bw * (w.gear.line ? 100 : 92) / 115, by, bw * 0.12, 20);
  const tx = bx + bw * clamp(f.tension, 0, 115) / 115;
  ctx.fillStyle = '#fff'; ctx.beginPath();
  ctx.moveTo(tx, by - 7); ctx.lineTo(tx - 8, by - 18); ctx.lineTo(tx + 8, by - 18); ctx.fill();
  ctx.fillRect(tx - 2, by, 4, 20);
  text(ctx, 'TENSION', bx, by + 36, 13, '#c9d6de');
  text(ctx, 'snap →', bx + bw, by + 36, 13, '#ff8a70', 'right');
  // Distance-to-dock bar
  const dy2 = by + 48;
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, bx, dy2, bw, 16, 8); ctx.fill();
  ctx.fillStyle = '#8fd0ff'; rr(ctx, bx, dy2, bw * (1 - clamp(f.dist, 0, 1)), 16, 8); ctx.fill();
  text(ctx, '🎣 reeled to the dock', bx + 10, dy2 + 8, 11.5, '#10222e');
}

function drawCatchCard(ctx, w) {
  const c = w.lastCatch; if (!c) return;
  const x = 742, y = 150, pw = 500, ph = 300;
  panel(ctx, x, y, pw, ph, 0.94);
  text(ctx, c.newSpecies ? 'NEW SPECIES!' : 'CAUGHT!', x + pw / 2, y + 34, 30, '#ffd166', 'center', FONT);
  drawFish(ctx, c.species, x + pw / 2, y + 112, fishDisplaySize(c.species, c.weight) * 1.45, 1, Math.sin(w.time * 5) * 0.07);
  text(ctx, c.species.name, x + pw / 2, y + 184, 27, '#fdf6e3', 'center', FONT);
  text(ctx, `${RARITY[c.species.rarity].label} · ${c.weight.toFixed(2)} kg · +${c.value} coins` +
    (c.perfect ? ' · perfect reel!' : ''), x + pw / 2, y + 214, 18, RARITY[c.species.rarity].color, 'center');
  text(ctx, `“${c.species.flavor}”`, x + pw / 2, y + 244, 15.5, '#c9d6de', 'center', FONT, 'italic');
  text(ctx, `Catch #${w.caughtToday} today · ${w.earnedToday} coins earned · log updated (L)`,
    x + pw / 2, y + 274, 15, '#9fe8a8', 'center', SANS, 'normal');
}

function drawShop(ctx, w) {
  panel(ctx, 240, 96, 800, 528, 0.96);
  text(ctx, 'The Dock Shop', 640, 140, 36, '#ffd166', 'center', FONT);
  text(ctx, `You have 🪙 ${w.coins} coins — gear changes the cast, the drag and the dusk.`,
    640, 176, 17, '#e8eef2', 'center', SANS, 'normal');
  GEAR.forEach((g, i) => {
    const y = 226 + i * 66, owned = w.gear[g.id], afford = w.coins >= g.cost;
    ctx.fillStyle = owned ? 'rgba(110,220,130,0.14)' : 'rgba(255,255,255,0.06)';
    rr(ctx, 290, y - 27, 700, 56, 12); ctx.fill();
    text(ctx, `${i + 1}. ${g.name}`, 316, y - 9, 21, owned ? '#9fe8a8' : '#fdf6e3');
    text(ctx, g.effect, 316, y + 15, 15, '#c9d6de', 'left', SANS, 'normal');
    text(ctx, owned ? 'FITTED ✓' : `🪙 ${g.cost}`, 962, y, 21,
      owned ? '#9fe8a8' : afford ? '#ffe9a8' : '#ff8a70', 'right');
  });
  text(ctx, 'Press 1–5 to buy · B or Esc to close · the day is worth ' +
    `${w.earnedToday} coins so far (${w.caughtToday} fish)`, 640, 592, 16, '#9fb4c0', 'center', SANS, 'normal');
}

function drawLog(ctx, w) {
  panel(ctx, 190, 82, 900, 556, 0.96);
  text(ctx, 'Embermere Catch Log', 640, 124, 36, '#ffd166', 'center', FONT);
  const found = SPECIES.filter((s) => w.log[s.id] > 0).length;
  text(ctx, `${found}/9 species · ${w.totalCaught} fish all-time · today: ${w.caughtToday} fish, ` +
    `${w.rareToday} rare, ${w.earnedToday} coins — the day\u2019s worth`,
    640, 160, 17, '#e8eef2', 'center', SANS, 'normal');
  SPECIES.forEach((s, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 232 + col * 292, y = 196 + row * 128;
    const got = w.log[s.id] > 0;
    ctx.fillStyle = got ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    rr(ctx, x, y, 272, 114, 12); ctx.fill();
    if (got) drawFish(ctx, s, x + 76, y + 42, fishDisplaySize(s, w.best[s.id]) * 0.95, 1, 0);
    else {
      drawFish(ctx, { ...s, body: 'rgba(120,140,160,0.4)', belly: 'rgba(120,140,160,0.3)', fin: 'rgba(120,140,160,0.4)' },
        x + 76, y + 42, 0.9, 1, 0);
      text(ctx, '?', x + 76, y + 42, 30, '#c9d6de', 'center');
    }
    text(ctx, got ? s.name : 'Undiscovered', x + 136, y + 30, 16.5, got ? '#fdf6e3' : '#8fa4b2');
    text(ctx, `${RARITY[s.rarity].label} · ${SPOTS.find((p) => p.id === s.spot).name}`,
      x + 136, y + 54, 13.5, RARITY[s.rarity].color, 'left', SANS, 'normal');
    text(ctx, got ? `×${w.log[s.id]} · best ${w.best[s.id].toFixed(2)} kg` : 'not caught yet',
      x + 136, y + 76, 13.5, '#c9d6de', 'left', SANS, 'normal');
    if (got) text(ctx, `“${s.flavor}”`, x + 14, y + 98, 11.5, '#9fb4c0', 'left', FONT, 'italic');
  });
  text(ctx, 'L or Esc to close', 640, 612, 15, '#9fb4c0', 'center', SANS, 'normal');
}

function drawHelp(ctx, w) {
  panel(ctx, 290, 104, 700, 512, 0.96);
  text(ctx, 'How to fish Embermere', 640, 148, 34, '#ffd166', 'center', FONT);
  const entries = [
    ['1 · Pick a spot & bait', '1/2/3 reeds, shade, deep. Q cycles bait.',
     'Spots hold different fish; dusk wakes the rare ones.'],
    ['2 · Cast', 'Aim with mouse or A/D. Hold SPACE/click, release to cast.',
     'Land inside the ring for a perfect cast — big fish notice.'],
    ['3 · Read the bobber', 'Nibbles dip and lie. The real bite PLUNGES with a !',
     'Strike then — striking at a nibble spooks the fish.'],
    ['4 · Fight by reading', 'Fish telegraph surges. HOLD to reel in the green band;',
     'RELEASE while it surges or the line snaps. Slack loses it.'],
    ['5 · Land, sell, upgrade', 'Catches are counted, weighed, sold and logged (L).',
     'Spend coins in the shop (B): rod, reel, line, lamp, net.'],
    ['The day', 'Beat the goal before last light (20:30); a harder dawn follows.',
     'Press N to end the day early.'],
  ];
  entries.forEach(([label, line1, line2], i) => {
    const y = 192 + i * 66;
    text(ctx, label, 340, y, 18, '#ffd166');
    text(ctx, line1, 366, y + 24, 15.5, '#e8eef2', 'left', SANS, 'normal');
    text(ctx, line2, 366, y + 45, 15.5, '#c9d6de', 'left', SANS, 'normal');
  });
  text(ctx, 'H or Esc to close', 640, 588, 15, '#9fb4c0', 'center', SANS, 'normal');
}

function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(10,18,30,0.34)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'EMBERMERE', 640, 150, 92, '#ffd166', 'center', FONT);
  text(ctx, 'last light at the dock', 640, 212, 30, '#fdf6e3', 'center', FONT, 'italic');
  panel(ctx, 340, 252, 600, 190, 0.9);
  const lines = [
    'Cast into reeds, dock shade and the deep channel.',
    'Tell nibbles from the plunge. Read each surge —',
    'reel in the green, ease off when it runs.',
    'Land 6 fish with a rare among them before last light,',
    'sell the catch, and let the shop change your cast.',
  ];
  lines.forEach((s, i) => text(ctx, s, 640, 292 + i * 30, 19, '#e8eef2', 'center', SANS, 'normal'));
  const pulse = 0.75 + Math.sin(w.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, '▶  Click or press SPACE to fish', 640, 510, 30, '#ffd166', 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'mouse + keyboard · H help · B shop · L log', 640, 556, 16, '#c9d6de', 'center', SANS, 'normal');
}

function drawSummary(ctx, w) {
  ctx.fillStyle = 'rgba(8,14,26,0.55)'; ctx.fillRect(0, 0, W, H);
  const g = goalProgress(w);
  panel(ctx, 330, 110, 620, 500, 0.97);
  text(ctx, g.met ? 'A Day Well Fished!' : 'Last Light', 640, 166, 44, '#ffd166', 'center', FONT);
  text(ctx, `Day ${w.day} on Embermere is done.`, 640, 212, 19, '#e8eef2', 'center', SANS, 'normal');
  const rows = [
    ['Fish landed', `${w.caughtToday} / ${g.fish}`, g.fishDone],
    ['Rare or better', `${w.rareToday} / ${g.rare}`, g.rareDone],
    ['Coins earned', `${w.earnedToday} / ${g.coins}`, g.coinsDone],
    ['Coins in pocket', `🪙 ${w.coins}`, true],
    ['Species in log', `${SPECIES.filter((s) => w.log[s.id] > 0).length} / 9`, true],
  ];
  rows.forEach(([a, b, ok], i) => {
    const y = 272 + i * 52;
    text(ctx, a, 420, y, 21, '#c9d6de');
    text(ctx, `${b}  ${ok ? '✓' : '·'}`, 860, y, 23, ok ? '#9fe8a8' : '#ffb35c', 'right');
  });
  text(ctx, g.met ? 'The ledger is proud. Tomorrow asks a little more.'
                  : 'The lake keeps its secrets — tomorrow, read it better.',
    640, 548, 17, '#fdf6e3', 'center', FONT, 'italic');
  text(ctx, '▶  SPACE / click for the next dawn', 640, 584, 22, '#ffd166', 'center');
}

export function render(ctx, w) {
  ctx.save();
  if (w.shake > 0) ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  drawScene(ctx, w);
  ctx.restore();
  if (w.screen === 'title') { drawTitle(ctx, w); return; }
  drawHud(ctx, w);
  if (w.phase === 'landed') drawCatchCard(ctx, w);
  if (w.panel === 'shop') drawShop(ctx, w);
  if (w.panel === 'log') drawLog(ctx, w);
  if (w.panel === 'help') drawHelp(ctx, w);
  if (w.screen === 'summary') drawSummary(ctx, w);
}
