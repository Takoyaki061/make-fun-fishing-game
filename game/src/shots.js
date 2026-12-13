// Deterministic screenshot staging (?shot=cover|cast|shop|landed).
// Each shot is a real game state rendered by the game's own code.
import { SPECIES, VIEW } from './config.js';

function seedProgress(w) {
  w.screen = 'play'; w.day = 2; w.coins = 86; w.earnedToday = 112;
  w.caughtToday = 5; w.rareToday = 1; w.totalCaught = 14;
  const counts = { amberfin: 4, reedghost: 2, cinderwing: 1, duskveil: 3,
                   lanternjaw: 2, emberback: 1, goldmaw: 1 };
  const bests = { amberfin: 0.52, reedghost: 0.94, cinderwing: 2.7, duskveil: 0.81,
                  lanternjaw: 1.66, emberback: 1.9, goldmaw: 3.8 };
  for (const id of Object.keys(counts)) { w.log[id] = counts[id]; w.best[id] = bests[id]; }
  w.gear = { rod: true, reel: true, lamp: true };
}

export function stageShot(w, name) {
  seedProgress(w);
  if (name === 'cover') {
    // Golden hour, a Goldmaw Pike airborne on a taut line, rod bent double.
    w.clock = 18 * 60 + 42; w.spot = 2; w.bait = 1; w.phase = 'fight';
    const pike = SPECIES.find((s) => s.id === 'goldmaw');
    w.fight = { species: pike, weight: 4.1, dist: 0.52, tension: 63, stamina: 40,
      state: 'rest', stateT: 2, telegraph: 0, x: 820, y: VIEW.waterY + 30,
      vx: 0, vy: 0, airborne: 0.30, perfectTime: 1.8, slackT: 0, netSaved: false };
    w.message = 'Goldmaw Pike on! Tired — reel in the green!';
    w.messageT = 99; w.reelHeld = true;
    for (let i = 0; i < 26; i++) {
      w.particles.push({ x: 820 + (w.rng() - 0.5) * 130, y: VIEW.waterY + 4,
        vx: (w.rng() - 0.5) * 160, vy: -80 - w.rng() * 190, life: 0.8, r: 2 + w.rng() * 2.6, kind: 'drop' });
    }
    w.ripples.push({ x: 820, y: VIEW.waterY + 14, r: 52, life: 1.2 });
    w.ripples.push({ x: 820, y: VIEW.waterY + 14, r: 96, life: 1.0 });
  } else if (name === 'cast') {
    // Morning: aiming the deep channel, charge arc and all three spots labelled.
    w.clock = 8 * 60 + 20; w.spot = 2; w.bait = 1; w.phase = 'charge';
    w.aimX = 1085; w.power = 0.78;
    w.message = 'Deep Channel — long cast, heavy fish. Release in the ring!';
    w.messageT = 99;
  } else if (name === 'shop') {
    // Dusk with the shop open over lit water; log totals in the footer.
    w.clock = 19 * 60 + 5; w.spot = 1; w.bait = 2; w.phase = 'aim'; w.panel = 'shop';
    w.aimX = 770;
  } else if (name === 'landed') {
    // Dusk catch card: a rare Cinderwing Carp counted, weighed and sold.
    w.clock = 19 * 60 + 18; w.spot = 0; w.bait = 0; w.phase = 'landed';
    const carp = SPECIES.find((s) => s.id === 'cinderwing');
    w.lastCatch = { species: carp, weight: 2.74, value: 31, perfect: true, newSpecies: false };
    w.fight = null; w.bobber = null;
    w.message = 'Landed! The day is worth 112 coins so far.';
    w.messageT = 99;
  } else if (name === 'log') {
    w.clock = 17 * 60 + 40; w.phase = 'aim'; w.panel = 'log';
  }
  window.__shotReady = true;
}
