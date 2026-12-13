// Keyboard and mouse: aim, charge/release cast, strike, hold-to-reel,
// spot/bait selection, shop/log/help panels.
import { SPOTS, BAITS, GEAR, VIEW } from './config.js';
import { startCharge, releaseCast, tryHook, dismissCatch, buyGear, nextDay, endDay, toast } from './world.js';
import { setMuted, isMuted } from './audio.js';
import { clamp } from './random.js';

export function attachInput(canvas, w) {
  const keys = {};
  function pressAction() {
    if (w.screen === 'title') { w.screen = 'play'; return; }
    if (w.screen === 'summary') { nextDay(w); return; }
    if (w.panel) return;
    if (w.phase === 'aim') startCharge(w);
    else if (w.phase === 'wait' || w.phase === 'bite') tryHook(w);
    else if (w.phase === 'fight') w.reelHeld = true;
    else if (w.phase === 'landed' || w.phase === 'lost') dismissCatch(w);
  }
  function releaseAction() {
    if (w.phase === 'charge') releaseCast(w);
    w.reelHeld = false;
  }
  canvas.addEventListener('pointerdown', (e) => { canvas.focus(); pressAction(); e.preventDefault(); });
  window.addEventListener('pointerup', releaseAction);
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * VIEW.w;
    if (w.phase === 'aim' || w.phase === 'charge') w.aimX = clamp(x, 340, 1220);
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
    keys[e.code] = true;
    if (e.code === 'Space' || e.code === 'Enter') { pressAction(); e.preventDefault(); return; }
    if (w.screen !== 'play') return;
    if (e.code === 'Escape') { w.panel = null; return; }
    if (e.code === 'KeyM') { setMuted(!isMuted()); toast(w, isMuted() ? 'Sound off.' : 'Sound on.'); return; }
    if (e.code === 'KeyB') { w.panel = w.panel === 'shop' ? null : 'shop'; return; }
    if (e.code === 'KeyL') { w.panel = w.panel === 'log' ? null : 'log'; return; }
    if (e.code === 'KeyH') { w.panel = w.panel === 'help' ? null : 'help'; return; }
    if (w.panel === 'shop' && ['Digit1','Digit2','Digit3','Digit4','Digit5'].includes(e.code)) {
      buyGear(w, GEAR[Number(e.code.slice(-1)) - 1].id); return;
    }
    if (w.panel) return;
    if (['Digit1','Digit2','Digit3'].includes(e.code) && (w.phase === 'aim' || w.phase === 'charge')) {
      w.spot = Number(e.code.slice(-1)) - 1;
      w.aimX = SPOTS[w.spot].x;
      toast(w, `${SPOTS[w.spot].name} — ${SPOTS[w.spot].hint}`);
    }
    if (e.code === 'KeyQ' && w.phase === 'aim') {
      w.bait = (w.bait + 1) % BAITS.length;
      toast(w, `Bait: ${BAITS[w.bait].name} — ${BAITS[w.bait].hint}`);
    }
    if (e.code === 'KeyN' && w.phase === 'aim') endDay(w);
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'Space' || e.code === 'Enter') releaseAction();
  });
  return {
    // A/D nudges the aim marker each frame.
    step(dt) {
      if (w.phase === 'aim' || w.phase === 'charge') {
        if (keys.KeyA || keys.ArrowLeft) w.aimX = clamp(w.aimX - 340 * dt, 340, 1220);
        if (keys.KeyD || keys.ArrowRight) w.aimX = clamp(w.aimX + 340 * dt, 340, 1220);
      }
    },
  };
}
