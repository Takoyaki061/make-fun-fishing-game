// Species silhouettes: each fish is drawn from its shape so a pike reads
// as a pike and an eel as an eel, in the water and on the catch card.
export function drawFish(ctx, species, x, y, size, flip = 1, bend = 0, alpha = 1) {
  const s = size, sp = species;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip * s, s);
  ctx.rotate(bend);
  ctx.globalAlpha = alpha;
  const body = sp.body, belly = sp.belly, fin = sp.fin;
  const tailWag = Math.sin(bend * 6) * 4;

  function tail(len, hgt) {
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.quadraticCurveTo(-34 - len, -hgt + tailWag, -38 - len, -hgt - 4 + tailWag);
    ctx.quadraticCurveTo(-40 - len * 0.4, tailWag * 0.4, -38 - len, hgt + 4 + tailWag);
    ctx.quadraticCurveTo(-34 - len, hgt + tailWag, -34, 0);
    ctx.fill();
  }
  function eye(ex, ey, r = 3.2) {
    ctx.fillStyle = '#fff8e7'; ctx.beginPath(); ctx.arc(ex, ey, r + 1.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#17202a'; ctx.beginPath(); ctx.arc(ex + 0.8, ey, r, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 1.8, ey - 1.2, 1.1, 0, 6.29); ctx.fill();
  }
  function finShape(points, color = fin) {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath(); ctx.fill();
  }
  function bodyPath(halfLen, halfHgt, noseDrop = 0) {
    ctx.beginPath();
    ctx.moveTo(halfLen, noseDrop);
    ctx.quadraticCurveTo(halfLen * 0.35, -halfHgt, -halfLen * 0.55, -halfHgt * 0.72);
    ctx.quadraticCurveTo(-halfLen, -halfHgt * 0.3, -halfLen, 0);
    ctx.quadraticCurveTo(-halfLen, halfHgt * 0.42, -halfLen * 0.5, halfHgt * 0.8);
    ctx.quadraticCurveTo(halfLen * 0.3, halfHgt, halfLen, noseDrop);
    ctx.fillStyle = body; ctx.fill();
    ctx.beginPath(); // pale belly
    ctx.moveTo(halfLen * 0.92, noseDrop + 2);
    ctx.quadraticCurveTo(halfLen * 0.2, halfHgt * 0.95, -halfLen * 0.7, halfHgt * 0.55);
    ctx.quadraticCurveTo(0, halfHgt * 0.25, halfLen * 0.92, noseDrop + 2);
    ctx.fillStyle = belly; ctx.globalAlpha = alpha * 0.85; ctx.fill();
    ctx.globalAlpha = alpha;
  }
  function stripes(n, color, wdt = 5) {
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const sx = 22 - i * 15;
      ctx.beginPath();
      ctx.moveTo(sx, -13); ctx.lineTo(sx + wdt, -12); ctx.lineTo(sx + wdt - 4, 13); ctx.lineTo(sx - 4, 12);
      ctx.closePath(); ctx.globalAlpha = alpha * 0.5; ctx.fill(); ctx.globalAlpha = alpha;
    }
  }
  function spots(n, color) {
    ctx.fillStyle = color;
    const pts = [[26,-6],[12,3],[2,-9],[-12,2],[-24,-5],[18,7],[-4,9],[-20,8],[32,2]];
    for (let i = 0; i < Math.min(n, pts.length); i++) {
      ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], 2.4, 0, 6.29);
      ctx.globalAlpha = alpha * 0.65; ctx.fill(); ctx.globalAlpha = alpha;
    }
  }

  switch (sp.shape) {
    case 'eel': {
      ctx.strokeStyle = body; ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.lineWidth = pass === 0 ? 17 : 10;
        ctx.strokeStyle = pass === 0 ? fin : body;
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const t = i / 24, ex = 52 - t * 118, ey = Math.sin(t * 7 + bend * 8) * 13 * t;
          if (i === 0) ctx.moveTo(ex, ey); else ctx.lineTo(ex, ey);
        }
        ctx.stroke();
      }
      ctx.fillStyle = belly; ctx.beginPath(); ctx.ellipse(46, 4, 13, 6, 0.2, 0, 6.29); ctx.fill();
      eye(48, -4, 2.6);
      ctx.strokeStyle = '#17202a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(58, 3); ctx.lineTo(48, 6); ctx.stroke();
      break;
    }
    case 'pike': {
      tail(20, 15);
      finShape([[2,-12],[-16,-26],[-24,-9]]); finShape([[0,12],[-18,24],[-26,9]]);
      bodyPath(52, 14, 1);
      // long duck-bill jaw with teeth
      ctx.fillStyle = body; ctx.beginPath();
      ctx.moveTo(38,-6); ctx.lineTo(74,-2); ctx.lineTo(72,3); ctx.lineTo(40,5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = belly; ctx.beginPath();
      ctx.moveTo(40,5); ctx.lineTo(72,3); ctx.lineTo(66,10); ctx.lineTo(42,9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff8e7';
      for (let i = 0; i < 6; i++) { const tx = 48 + i * 4.4;
        ctx.beginPath(); ctx.moveTo(tx, 3); ctx.lineTo(tx + 2, 3); ctx.lineTo(tx + 1, 7); ctx.fill(); }
      spots(9, '#e8e4a0'); eye(36, -5, 3);
      break;
    }
    case 'sturgeon': {
      tail(24, 20);
      finShape([[6,-16],[-18,-30],[-28,-12]]); finShape([[4,15],[-20,28],[-30,11]]);
      bodyPath(56, 19, 4);
      ctx.fillStyle = fin; // scute plates along the back
      for (let i = 0; i < 7; i++) { const sx = 34 - i * 12;
        ctx.beginPath(); ctx.moveTo(sx, -15 + Math.abs(i - 3)); ctx.lineTo(sx + 6, -22 + Math.abs(i - 3)); ctx.lineTo(sx + 11, -14 + Math.abs(i - 3)); ctx.fill(); }
      ctx.strokeStyle = belly; ctx.lineWidth = 2; // barbels
      ctx.beginPath(); ctx.moveTo(50, 10); ctx.quadraticCurveTo(58, 18, 54, 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(44, 11); ctx.quadraticCurveTo(50, 20, 44, 25); ctx.stroke();
      spots(6, '#3c434e'); eye(42, -3, 2.8);
      break;
    }
    case 'carp': case 'bream': {
      tail(18, 19);
      finShape([[8,-20],[-14,-34],[-26,-14]]); finShape([[6,18],[-16,30],[-28,12]]);
      bodyPath(44, 27, 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1.6; // scale arcs
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
        ctx.beginPath(); ctx.arc(24 - c * 13, -12 + r * 12, 7, 0.4, 2.4); ctx.stroke();
      }
      if (sp.shape === 'carp') { // barbels
        ctx.strokeStyle = fin; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(42, 7); ctx.quadraticCurveTo(50, 12, 47, 18); ctx.stroke();
      } else { // lantern glow in the jaw
        const g = ctx.createRadialGradient(36, 6, 1, 36, 6, 17);
        g.addColorStop(0, 'rgba(255,214,120,0.95)'); g.addColorStop(1, 'rgba(255,160,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(36, 6, 17, 0, 6.29); ctx.fill();
      }
      eye(32, -6, 3.4);
      break;
    }
    case 'perch': {
      tail(16, 14);
      finShape([[16,-14],[2,-30],[-16,-15]]); // spiny sail
      ctx.strokeStyle = fin; ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(12 - i * 6, -16); ctx.lineTo(10 - i * 6, -29 + i * 2); ctx.stroke(); }
      bodyPath(42, 18, 0); stripes(4, '#2c405a', 7);
      finShape([[8,13],[-4,27],[-14,12]], '#e07a4a');
      eye(30, -5, 3.4);
      break;
    }
    case 'trout': {
      tail(18, 15);
      finShape([[4,-14],[-14,-27],[-24,-11]]);
      bodyPath(48, 16, 0);
      ctx.fillStyle = '#c4552d'; ctx.globalAlpha = alpha * 0.75; // ember stripe
      ctx.beginPath(); ctx.moveTo(44, 1); ctx.quadraticCurveTo(0, -4, -42, 1);
      ctx.quadraticCurveTo(0, 7, 44, 4); ctx.fill(); ctx.globalAlpha = alpha;
      spots(9, '#24382e'); eye(36, -5, 3.2);
      break;
    }
    default: { // minnow, dace
      tail(14, 11);
      finShape([[2,-10],[-12,-20],[-20,-8]]);
      bodyPath(38, 12, 0);
      ctx.fillStyle = fin; ctx.globalAlpha = alpha * 0.8;
      ctx.beginPath(); ctx.moveTo(34, 0); ctx.quadraticCurveTo(0, -3, -34, 0);
      ctx.quadraticCurveTo(0, 4, 34, 2); ctx.fill(); ctx.globalAlpha = alpha;
      if (sp.shape === 'minnow') spots(5, '#fff3cf');
      eye(27, -4, 3);
    }
  }
  ctx.restore();
}

export function fishDisplaySize(species, weight) {
  const base = { minnow: 0.55, dace: 0.7, perch: 0.8, bream: 1.0, carp: 1.15,
                 eel: 1.05, trout: 1.05, pike: 1.35, sturgeon: 1.8 }[species.shape] || 1;
  return base * (0.75 + Math.min(1.6, weight) * 0.22);
}
