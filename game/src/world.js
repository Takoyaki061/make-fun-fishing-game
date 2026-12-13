// Embermere simulation: day clock, spot ecology, cast, bite reading,
// surge-reel fight, catch log and the gear shop. No rendering in here.
import { SPOTS, BAITS, SPECIES, RARITY, GEAR, dayGoal, DAY_START, DAY_END, VIEW } from './config.js';
import { clamp, lerp, pickWeighted } from './random.js';
import { sfx } from './audio.js';

export function createWorld(rng) {
  const w = {
    rng, screen: 'title', // title | play | summary
    panel: null,          // null | 'shop' | 'log' | 'help'
    day: 1, clock: DAY_START + 150, coins: 18, earnedToday: 0,
    spot: 0, bait: 0, gear: {}, log: {}, best: {},
    caughtToday: 0, rareToday: 0, totalCaught: 0,
    phase: 'aim', // aim | charge | cast | wait | bite | fight | landed | lost
    aimX: SPOTS[0].x, power: 0, chargeDir: 1,
    bobber: null, castT: 0, castFrom: null, castTo: null, landingSpot: null, perfectCast: false,
    waitT: 0, biteAt: 0, nibbles: [], biteWindow: 0, shadowFish: [],
    fight: null, lastCatch: null, message: '', messageT: 0, toast: '',
    particles: [], ripples: [], time: 0, shake: 0, goalMet: false, dayOver: false,
    reelHeld: false, reelClickT: 0,
  };
  for (const s of SPECIES) { w.log[s.id] = 0; w.best[s.id] = 0; }
  return w;
}

export function clockLabel(w) {
  const h = Math.floor(w.clock / 60), m = Math.floor(w.clock % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
export function dayFraction(w) { return clamp((w.clock - DAY_START) / (DAY_END - DAY_START), 0, 1); }
export function isDusk(w) { return w.clock >= 17 * 60 + 30; }
export function goalOf(w) { return dayGoal(w.day); }
export function goalProgress(w) {
  const g = goalOf(w);
  return { ...g, fishDone: w.caughtToday >= g.fish, rareDone: w.rareToday >= g.rare,
           coinsDone: w.earnedToday >= g.coins,
           met: w.caughtToday >= g.fish && w.rareToday >= g.rare && w.earnedToday >= g.coins };
}

function say(w, text, secs = 3.2) { w.message = text; w.messageT = secs; }
export function toast(w, text) { w.toast = text; say(w, text, 3.6); }

function splashAt(w, x, y, n = 22, spread = 130) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (w.rng() - 0.5) * 1.5, sp = 60 + w.rng() * spread;
    w.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.5 + w.rng() * 0.5, r: 1.5 + w.rng() * 2.6, kind: 'drop' });
  }
  w.ripples.push({ x, y, r: 6, life: 1.4 });
}

// Which species the water offers: spot table, bait taste, time of day,
// cast quality and lamp all bend the weights. This is the knowledge game.
export function speciesWeights(w, spotId) {
  const bait = BAITS[w.bait].id;
  return SPECIES.filter((s) => s.spot === spotId).map((s) => {
    let weight = RARITY[s.rarity].weight;
    if (bait === 'ember' && (s.rarity === 'rare' || s.rarity === 'legendary')) weight *= 2.1;
    if (bait === 'ember' && s.rarity === 'common') weight *= 0.55;
    if (bait === 'crumb' && s.rarity === 'common') weight *= 1.7;
    if (bait === 'crumb' && s.rarity !== 'common') weight *= 0.6;
    if (bait === 'moth' && spotId === 'shade') weight *= 1.8;
    if (bait === 'moth' && spotId !== 'shade') weight *= 0.7;
    if (isDusk(w) && (s.rarity === 'rare' || s.rarity === 'legendary')) weight *= w.gear.lamp ? 2.6 : 1.5;
    if (w.clock < 9 * 60 && s.rarity === 'common') weight *= 1.3; // morning feed
    if (w.perfectCast && s.rarity !== 'common') weight *= 1.6;
    return { species: s, weight };
  });
}
function rollSpecies(w, spotId) {
  const table = speciesWeights(w, spotId);
  return pickWeighted(w.rng, table, (t) => t.weight).species;
}

export function startCharge(w) {
  if (w.phase !== 'aim' || w.panel) return;
  w.phase = 'charge'; w.power = 0; w.chargeDir = 1;
}
export function releaseCast(w) {
  if (w.phase !== 'charge') return;
  const rodBonus = w.gear.rod ? 190 : 0;
  const reach = 300 + w.power * (620 + rodBonus);
  const wobble = (w.rng() - 0.5) * (w.gear.rod ? 26 : 64) * (0.4 + w.power);
  const targetX = clamp(250 + reach * 0.72 + (w.aimX - SPOTS[w.spot].x) * 0.55 + wobble, 330, 1220);
  w.castFrom = { x: 292, y: 300 };
  w.castTo = { x: targetX, y: VIEW.waterY + 6 + w.rng() * 26 };
  w.castT = 0; w.phase = 'cast'; sfx.cast();
  advanceClock(w, 4);
}
function landCast(w) {
  const x = w.castTo.x;
  w.bobber = { x, y: w.castTo.y, dip: 0 };
  let bestSpot = null, bestScore = -1;
  for (const s of SPOTS) {
    const d = Math.abs(x - s.x) / s.rx;
    if (d < 1 && 1 - d > bestScore) { bestScore = 1 - d; bestSpot = s; }
  }
  w.landingSpot = bestSpot;
  w.perfectCast = bestScore > 0.72;
  splashAt(w, x, w.castTo.y, 20, 110); sfx.splash(0.8);
  w.phase = 'wait'; w.waitT = 0;
  const base = bestSpot ? 2.2 + w.rng() * 3.4 : 6 + w.rng() * 5;
  w.biteAt = base * (BAITS[w.bait].id === 'crumb' ? 0.8 : 1);
  w.nibbles = [];
  const nibCount = bestSpot ? 1 + Math.floor(w.rng() * 3) : 0;
  for (let i = 0; i < nibCount; i++) w.nibbles.push(w.biteAt * (0.3 + 0.55 * w.rng()));
  w.shadowFish = [];
  for (let i = 0; i < 5; i++) {
    w.shadowFish.push({ x: 360 + w.rng() * 860, y: VIEW.waterY + 46 + w.rng() * 170,
      vx: (w.rng() < 0.5 ? -1 : 1) * (14 + w.rng() * 26), s: 0.6 + w.rng() * 1.1, ph: w.rng() * 6.28 });
  }
  if (!bestSpot) say(w, 'Open water — fish rarely hold here. Aim for a marked spot.');
  else if (w.perfectCast) say(w, `Perfect cast into ${bestSpot.name}! Something big may notice.`);
  else say(w, `Bobber down in ${bestSpot.name}. Watch it — nibbles lie, the bite plunges.`);
}

export function tryHook(w) {
  if (w.phase === 'bite') {
    const spotId = w.landingSpot ? w.landingSpot.id : SPOTS[w.spot].id;
    const species = rollSpecies(w, spotId);
    const weight = lerp(species.wMin, species.wMax, Math.pow(w.rng(), 1.4));
    w.fight = {
      species, weight, dist: 0.72 + w.rng() * 0.2, tension: 34,
      stamina: 46 + species.strength * 62 + weight * 7,
      state: 'run', stateT: 0.9 + w.rng() * 0.8, telegraph: 0,
      x: w.bobber.x, y: w.bobber.y + 26, vx: 0, vy: 0, airborne: 0,
      perfectTime: 0, slackT: 0, netSaved: false,
    };
    w.phase = 'fight'; w.shake = Math.min(7, 2 + weight);
    splashAt(w, w.bobber.x, VIEW.waterY + 8, 34, 190);
    sfx.hook(); sfx.splash(1.2);
    say(w, `Hooked! Something ${weight > 3 ? 'heavy' : weight > 1.2 ? 'strong' : 'quick'} — read its surges.`);
    advanceClock(w, 3);
  } else if (w.phase === 'wait') {
    // Struck at a nibble: the fish spooks and the cast is wasted.
    w.phase = 'aim'; w.bobber = null; sfx.splash(0.5);
    say(w, 'Too soon — that was only a nibble. Wait for the plunge and the !');
    advanceClock(w, 5);
  }
}

function fightStep(w, dt) {
  const f = w.fight, sp = f.species;
  f.stateT -= dt;
  // Personality state machine: run (surge), rest (tired), trick (eel slack).
  if (f.stateT <= 0) {
    if (f.state === 'telegraph') {
      f.state = sp.fight === 'eel' && w.rng() < 0.45 ? 'trick' : 'run';
      f.stateT = sp.fight === 'freight' ? 2.4 : sp.fight === 'bulldog' ? 2.0 : 1.1 + w.rng() * 0.9;
      splashAt(w, f.x, VIEW.waterY + 6, 16, 150); sfx.splash(0.9);
    } else if (f.state === 'run' || f.state === 'trick') {
      f.state = 'rest'; f.stateT = 1.5 + w.rng() * 1.4;
    } else {
      f.state = 'telegraph'; f.stateT = 0.75;
      if (sp.fight === 'thrash' && w.rng() < 0.6) f.airborne = 0.55;
    }
  }
  const surging = f.state === 'run';
  const tired = f.state === 'rest';
  const trick = f.state === 'trick';
  const greenLo = w.gear.reel ? 34 : 40, greenHi = w.gear.reel ? 74 : 68;
  const inGreen = f.tension >= greenLo && f.tension <= greenHi;

  if (w.reelHeld) {
    const climb = (surging ? 46 : trick ? 8 : 26) * sp.strength * (w.gear.reel ? 0.72 : 1);
    f.tension += climb * dt;
    const gain = (tired ? 0.16 : surging ? 0.018 : 0.085) * (inGreen ? 1.35 : 0.8);
    f.dist -= gain * dt;
    if (inGreen) { f.stamina -= (tired ? 15 : 8) * dt; f.perfectTime += dt; }
    else f.stamina -= 3.5 * dt;
    w.reelClickT -= dt;
    if (w.reelClickT <= 0) { sfx.reel(); w.reelClickT = 0.09; }
    if (f.tension > 82) sfx.strain();
  } else {
    f.tension -= (surging ? 20 : 34) * dt;
    if (surging) f.dist += 0.045 * sp.strength * dt;
    if (trick) f.dist += 0.05 * dt; // eel uses slack to run
  }
  if (surging && !w.reelHeld) f.stamina -= 2 * dt;
  f.tension = clamp(f.tension, 0, 118);
  f.dist = clamp(f.dist, 0, 1.05);
  f.slackT = f.tension < 12 ? f.slackT + dt : 0;

  // Fish position: distance maps to x from the dock, surges pull it deep.
  const targetX = 360 + f.dist * 760;
  f.x = lerp(f.x, targetX + Math.sin(w.time * 2.1) * 16, dt * 2.4);
  const depth = surging ? 92 : tired ? 34 : 58;
  f.y = lerp(f.y, VIEW.waterY + depth + Math.sin(w.time * 3.3) * 8, dt * 2.2);
  if (f.airborne > 0) f.airborne -= dt;
  if (w.rng() < dt * (surging ? 7 : 2)) splashAt(w, f.x, VIEW.waterY + 8, 5, 90);

  const snapAt = w.gear.line ? 112 : 100;
  if (f.tension >= snapAt) return loseFish(w, 'snap');
  if (f.slackT > 2.6) return loseFish(w, 'slack');
  if (f.dist >= 1.04) return loseFish(w, 'runoff');
  if (f.dist <= 0.06 || f.stamina <= 0) {
    if (f.weight > 4.2 && !w.gear.net && !f.netSaved && f.dist > 0.02) {
      f.netSaved = true; f.dist = 0.34; f.tension = 70; f.state = 'run'; f.stateT = 1.2;
      say(w, 'It tore free at the dock! A Wide Landing Net would have held it.');
      splashAt(w, f.x, VIEW.waterY + 8, 30, 200); sfx.splash(1.3); w.shake = 6;
      return;
    }
    return landFish(w);
  }
}

function landFish(w) {
  const f = w.fight, sp = f.species;
  const value = Math.round(sp.coins * (0.75 + f.weight / Math.max(0.4, sp.wMax) * 0.7));
  w.lastCatch = { species: sp, weight: f.weight, value, perfect: f.perfectTime > 2.2,
                  newSpecies: w.log[sp.id] === 0 };
  w.log[sp.id]++; w.best[sp.id] = Math.max(w.best[sp.id], f.weight);
  w.coins += value; w.earnedToday += value; w.caughtToday++; w.totalCaught++;
  if (sp.rarity === 'rare' || sp.rarity === 'legendary') w.rareToday++;
  w.phase = 'landed'; w.shake = Math.min(8, 3 + f.weight * 0.7);
  splashAt(w, 380, VIEW.waterY + 10, 42, 230);
  sfx.land(); sfx.coin();
  advanceClock(w, 9);
  checkGoal(w);
}
function loseFish(w, why) {
  w.phase = 'lost'; w.lastCatch = null;
  if (why === 'snap') { sfx.snap(); say(w, 'SNAP! The line parted on the surge. Ease off when it runs.'); }
  if (why === 'slack') say(w, 'It shook the hook in the slack. Keep some tension on.');
  if (why === 'runoff') say(w, 'It ran the whole channel and was gone. Reel the tired moments.');
  splashAt(w, w.fight.x, VIEW.waterY + 8, 26, 180);
  advanceClock(w, 8);
}
function checkGoal(w) {
  if (!w.goalMet && goalProgress(w).met) {
    w.goalMet = true; sfx.dusk();
    toast(w, 'Day goal met! The ledger is proud. Fish on for coins, or end the day (N).');
  }
}
function advanceClock(w, minutes) {
  const wasDusk = isDusk(w);
  w.clock += minutes;
  if (!wasDusk && isDusk(w)) say(w, 'Lamp-light. The shade wakes up — rare fish move now.', 4);
  if (w.clock >= DAY_END && !w.dayOver) {
    w.dayOver = true;
    if (w.phase !== 'fight' && w.phase !== 'landed') endDay(w);
    else say(w, 'Last light! Land this one and the day is done.', 4);
  }
}
export function endDay(w) {
  w.screen = 'summary'; w.panel = null; w.phase = 'aim'; w.bobber = null; w.fight = null;
}
export function nextDay(w) {
  w.day++; w.clock = DAY_START + 60; w.earnedToday = 0; w.caughtToday = 0;
  w.rareToday = 0; w.goalMet = false; w.dayOver = false; w.screen = 'play';
  w.phase = 'aim'; w.lastCatch = null;
  say(w, `Day ${w.day} on Embermere. Goal: ${goalOf(w).fish} fish, a rare, ${goalOf(w).coins} coins.`, 4.5);
}

export function buyGear(w, id) {
  const g = GEAR.find((x) => x.id === id);
  if (!g || w.gear[id]) return false;
  if (w.coins < g.cost) { sfx.deny(); say(w, `Not enough coins for ${g.name} (${g.cost}).`); return false; }
  w.coins -= g.cost; w.gear[id] = true; sfx.buy();
  toast(w, `${g.name} fitted. ${g.effect}`);
  return true;
}

export function updateWorld(w, dt) {
  w.time += dt;
  if (w.messageT > 0) w.messageT -= dt;
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 14);
  for (const p of w.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  w.particles = w.particles.filter((p) => p.life > 0);
  for (const r of w.ripples) { r.r += dt * 46; r.life -= dt; }
  w.ripples = w.ripples.filter((r) => r.life > 0);
  if (w.screen !== 'play' || w.panel) return;

  if (w.phase === 'charge') {
    w.power += w.chargeDir * dt * 0.85;
    if (w.power >= 1) { w.power = 1; w.chargeDir = -1; }
    if (w.power <= 0) { w.power = 0; w.chargeDir = 1; }
  } else if (w.phase === 'cast') {
    w.castT += dt * 1.35;
    if (w.castT >= 1) landCast(w);
  } else if (w.phase === 'wait') {
    w.waitT += dt;
    for (const s of w.shadowFish) {
      s.x += s.vx * dt;
      if (s.x < 340 || s.x > 1240) s.vx *= -1;
      // One shadow drifts toward the bobber as the bite nears.
      if (w.waitT > w.biteAt - 1.6) s.x = lerp(s.x, w.bobber.x + Math.sin(w.time * 2 + s.ph) * 40, dt * 0.8);
    }
    w.bobber.dip = Math.max(0, w.bobber.dip - dt * 3);
    while (w.nibbles.length && w.waitT >= w.nibbles[0]) {
      w.nibbles.shift(); w.bobber.dip = 1; sfx.nibble();
      w.ripples.push({ x: w.bobber.x, y: w.bobber.y, r: 4, life: 1 });
    }
    if (w.waitT >= w.biteAt) {
      if (!w.landingSpot && w.rng() < 0.55) {
        w.phase = 'aim'; w.bobber = null;
        say(w, 'Nothing out there. Cast into reeds, shade or the deep channel.');
        advanceClock(w, 10);
      } else {
        w.phase = 'bite'; w.biteWindow = 0.95; w.bobber.dip = 2.2;
        splashAt(w, w.bobber.x, w.bobber.y, 18, 130); sfx.bite(); w.shake = 2.5;
      }
    }
  } else if (w.phase === 'bite') {
    w.biteWindow -= dt;
    if (w.biteWindow <= 0) {
      w.phase = 'aim'; w.bobber = null;
      say(w, 'Gone. Strike the instant the bobber plunges.');
      advanceClock(w, 6);
    }
  } else if (w.phase === 'fight') {
    fightStep(w, dt);
  }
  if (w.dayOver && (w.phase === 'aim' || w.phase === 'lost')) endDay(w);
}

export function dismissCatch(w) {
  if (w.phase === 'landed' || w.phase === 'lost') {
    w.phase = 'aim'; w.fight = null; w.bobber = null; w.lastCatch = null;
    if (w.dayOver) endDay(w);
  }
}
