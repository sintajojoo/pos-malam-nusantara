// The night archipelago: islands, storm cells, fuel canisters, and the
// pseudo-3D chase-view projection that puts terrain ahead of the plane.
export const W = 1280, H = 800, HORIZON = 318;

export const ISLANDS = [
  { name: 'BALI',    x: 0,    y: 0,    r: 270, volcano: 0.8 },
  { name: 'LOMBOK',  x: 1500, y: -380, r: 310, volcano: 1.0 },
  { name: 'SUMBAWA', x: 2950, y: -720, r: 300, volcano: 0.7 },
  { name: 'FLORES',  x: 4350, y: -330, r: 330, volcano: 0.9 },
  { name: 'TIMOR',   x: 5850, y: 260,  r: 380, volcano: 0.55 },
  { name: 'JAWA',    x: -1500, y: -560, r: 420, volcano: 0.9 },
  { name: 'SUMBA',   x: 4400, y: 980,  r: 300, volcano: 0.35 },
  { name: 'ALOR',    x: 5250, y: -820, r: 240, volcano: 0.8 },
];
export const TARGETS = [1, 3, 4]; // LOMBOK -> FLORES -> TIMOR (final landing)

export const STORMS = [
  { x: 820,  y: -760, r: 400, drift: 0.5 },
  { x: 2250, y: 260,  r: 430, drift: -0.4 },
  { x: 3950, y: -820, r: 450, drift: 0.35 },
  { x: 5050, y: 760,  r: 420, drift: -0.5 },
  { x: 1500, y: 700,  r: 360, drift: 0.3 },
];

export const CANISTERS = [
  { x: 760, y: -90 }, { x: 2150, y: -560 }, { x: 3650, y: -430 },
  { x: 5100, y: -60 }, { x: 2900, y: -180 },
];

// Deterministic pseudo-random from an integer seed (stable stars/lights).
export function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

// Project a world point into chase-view screen space. f = metres ahead,
// l = metres to the right; scale shrinks with distance.
export function project(state, x, y) {
  const h = state.heading * Math.PI / 180;
  const dx = x - state.x, dy = y - state.y;
  const f = dx * Math.sin(h) - dy * Math.cos(h);
  const l = dx * Math.cos(h) + dy * Math.sin(h);
  const scale = 860 / Math.max(180, f + 500);
  const sx = W / 2 + l * scale * 1.12;
  const groundY = HORIZON + (900 + state.alt * 0.55) * 180 / Math.max(180, f + 500);
  return { f, l, scale, sx, groundY, dist: Math.hypot(dx, dy) };
}

export function bearingTo(state, x, y) {
  const deg = Math.atan2(x - state.x, -(y - state.y)) * 180 / Math.PI;
  return (deg + 360) % 360;
}
export function angleDiff(a, b) { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; }

function drawSky(ctx, state, t) {
  const dawn = 1 - Math.max(0, state.timeLeft) / state.timeTotal; // 0 night -> 1 dawn
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  sky.addColorStop(0, '#070b33');
  sky.addColorStop(0.55, dawn > 0.6 ? '#2a2a63' : '#141b52');
  sky.addColorStop(0.88, dawn > 0.6 ? '#b3542e' : '#4a2c63');
  sky.addColorStop(1, dawn > 0.6 ? '#ff9a3c' : '#c75b39');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, HORIZON + 60);

  // Stars, sliding sideways as the plane turns.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 170; i++) {
    const sx = ((hash(i) * 2200 - state.heading * 6) % (W + 40) + W + 40) % (W + 40) - 20;
    const sy = hash(i + 500) * (HORIZON - 70);
    ctx.globalAlpha = (0.35 + hash(i + 900) * 0.65) * (1 - dawn * 0.75) * (0.7 + 0.3 * Math.sin(t * 2 + i));
    const r = hash(i + 1300) > 0.92 ? 2.2 : 1.2;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Big moon, fixed bearing north-east so it sweeps across when turning.
  const moonDiff = angleDiff(32, state.heading);
  if (Math.abs(moonDiff) < 85) {
    const mx = W / 2 + moonDiff * 9.5, my = 108;
    const glow = ctx.createRadialGradient(mx, my, 30, mx, my, 150);
    glow.addColorStop(0, 'rgba(255,244,200,0.5)'); glow.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(mx, my, 150, 0, 7); ctx.fill();
    ctx.fillStyle = '#fdf3cf'; ctx.beginPath(); ctx.arc(mx, my, 46, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(210,190,150,0.55)';
    for (const [cx, cy, cr] of [[-14, -8, 9], [12, 10, 7], [4, -20, 5], [-4, 18, 6]]) {
      ctx.beginPath(); ctx.arc(mx + cx, my + cy, cr, 0, 7); ctx.fill();
    }
  }

  // Distant volcano silhouettes strung along the horizon (parallax by heading).
  ctx.fillStyle = 'rgba(16,18,54,0.9)';
  for (let i = 0; i < 14; i++) {
    const bearing = i * 27 + hash(i + 77) * 14;
    const diff = angleDiff(bearing, state.heading);
    if (Math.abs(diff) > 75) continue;
    const cx = W / 2 + diff * 11, peakH = 42 + hash(i + 31) * 78, halfW = 90 + hash(i + 57) * 130;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, HORIZON + 8); ctx.lineTo(cx - halfW * 0.18, HORIZON - peakH);
    ctx.lineTo(cx + halfW * 0.16, HORIZON - peakH * 0.92); ctx.lineTo(cx + halfW, HORIZON + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,50,0.85)';
    ctx.beginPath(); ctx.arc(cx, HORIZON - peakH + 3, 3.2, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(16,18,54,0.9)';
  }
}

function drawSea(ctx, state, t) {
  const sea = ctx.createLinearGradient(0, HORIZON, 0, H);
  sea.addColorStop(0, '#123a63'); sea.addColorStop(0.35, '#0b2c50'); sea.addColorStop(1, '#061a36');
  ctx.fillStyle = sea; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // Moon glitter + wave sparkles rushing toward the viewer.
  for (let row = 0; row < 26; row++) {
    const p = ((row / 26) + (state.travelled * 0.00035) % (1 / 26) * 26 / 26 + (state.travelled * 0.0009) % 1) % 1;
    const y = HORIZON + 6 + p * p * (H - HORIZON - 10);
    const wdt = 8 + p * 62;
    for (let i = 0; i < 7; i++) {
      const gx = hash(row * 31 + i * 7 + Math.floor(state.travelled / 90)) * W;
      const nearMoon = Math.abs(gx - (W / 2 + angleDiff(32, state.heading) * 9.5)) < 130;
      ctx.strokeStyle = nearMoon ? 'rgba(255,230,160,0.7)' : 'rgba(120,200,235,0.28)';
      ctx.lineWidth = 1 + p * 2.4;
      ctx.beginPath(); ctx.moveTo(gx - wdt / 2, y); ctx.lineTo(gx + wdt / 2, y); ctx.stroke();
    }
  }
}

function drawIsland(ctx, state, isl, t, isTarget, isFinal) {
  const p = project(state, isl.x, isl.y);
  if (p.f < -350 || p.sx < -700 || p.sx > W + 700) return;
  const wdt = isl.r * 2 * p.scale, hgt = wdt * 0.30, cx = p.sx, baseY = p.groundY;
  // Sand rim + dark land mass.
  ctx.fillStyle = '#8a6b42';
  ctx.beginPath(); ctx.ellipse(cx, baseY, wdt / 2, hgt / 2, 0, 0, 7); ctx.fill();
  const land = ctx.createLinearGradient(0, baseY - hgt, 0, baseY + hgt / 2);
  land.addColorStop(0, '#14532d'); land.addColorStop(1, '#0a2e1c');
  ctx.fillStyle = land;
  ctx.beginPath(); ctx.ellipse(cx, baseY - hgt * 0.08, wdt * 0.46, hgt * 0.44, 0, 0, 7); ctx.fill();
  // Volcano cone with glowing crater.
  const peakH = hgt * (1.05 + isl.volcano * 1.25), peakX = cx - wdt * 0.16;
  ctx.fillStyle = '#1d2b45';
  ctx.beginPath();
  ctx.moveTo(peakX - wdt * 0.30, baseY - hgt * 0.1);
  ctx.lineTo(peakX - wdt * 0.035, baseY - peakH);
  ctx.lineTo(peakX + wdt * 0.045, baseY - peakH * 0.97);
  ctx.lineTo(peakX + wdt * 0.30, baseY - hgt * 0.1);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,110,40,0.95)';
  ctx.beginPath(); ctx.ellipse(peakX, baseY - peakH, Math.max(2, wdt * 0.035), Math.max(1, wdt * 0.012), 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,140,60,0.55)'; ctx.lineWidth = Math.max(1, wdt * 0.008);
  ctx.beginPath(); ctx.moveTo(peakX, baseY - peakH); ctx.lineTo(peakX + wdt * 0.09, baseY - peakH * 0.45); ctx.stroke();
  // Coastal town lights.
  for (let i = 0; i < 46; i++) {
    const a = hash(i * 3 + isl.x) * Math.PI * 2, rr = 0.55 + hash(i * 7 + isl.y) * 0.4;
    const lx = cx + Math.cos(a) * wdt * 0.44 * rr, ly = baseY - hgt * 0.08 + Math.sin(a) * hgt * 0.4 * rr;
    ctx.fillStyle = i % 5 ? 'rgba(255,205,110,0.95)' : 'rgba(170,225,255,0.95)';
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(1, wdt * 0.006), 0, 7); ctx.fill();
  }
  if (isTarget) {
    // Lit runway strip on the target island, pointing at the viewer.
    const rw = wdt * 0.21, topY = baseY - hgt * 0.34, botY = baseY + hgt * 0.30, rx = cx + wdt * 0.17;
    ctx.fillStyle = '#232733';
    ctx.beginPath();
    ctx.moveTo(rx - rw * 0.32, topY); ctx.lineTo(rx + rw * 0.32, topY);
    ctx.lineTo(rx + rw * 0.85, botY); ctx.lineTo(rx - rw * 0.85, botY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = Math.max(1.5, wdt * 0.006);
    ctx.setLineDash([Math.max(3, wdt * 0.02), Math.max(3, wdt * 0.016)]);
    ctx.beginPath(); ctx.moveTo(rx, topY); ctx.lineTo(rx, botY); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i <= 6; i++) {
      const yy = topY + (botY - topY) * i / 6, spread = rw * (0.36 + 0.55 * i / 6);
      ctx.fillStyle = i % 2 ? '#7df9ff' : '#ffd75e';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(rx + s * spread, yy, Math.max(1.6, wdt * 0.009), 0, 7); ctx.fill(); }
    }
    // Golden target ring + light beam + name.
    const pulse = 1 + Math.sin(t * 4) * 0.05;
    ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = Math.max(3, wdt * 0.016);
    ctx.shadowColor = '#ffb52e'; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.ellipse(cx, baseY - hgt * 0.05, wdt * 0.52 * pulse, hgt * 0.62 * pulse, 0, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
    const beam = ctx.createLinearGradient(0, baseY - 320 * p.scale, 0, baseY);
    beam.addColorStop(0, 'rgba(255,215,94,0)'); beam.addColorStop(1, 'rgba(255,215,94,0.35)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(cx - wdt * 0.05, baseY); ctx.lineTo(cx - wdt * 0.16, baseY - 330 * p.scale);
    ctx.lineTo(cx + wdt * 0.16, baseY - 330 * p.scale); ctx.lineTo(cx + wdt * 0.05, baseY);
    ctx.closePath(); ctx.fill();
    ctx.font = `900 ${Math.max(20, Math.min(54, wdt * 0.11))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(5,8,30,0.85)';
    const label = isFinal ? `🏁 ${isl.name}` : `📦 ${isl.name}`;
    ctx.strokeText(label, cx, baseY - hgt * 1.42 - 18);
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(label, cx, baseY - hgt * 1.42 - 18);
  } else if (p.f > 0 && p.f < 2600 && wdt > 90) {
    ctx.font = `800 ${Math.max(15, Math.min(30, wdt * 0.07))}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(5,8,30,0.8)';
    ctx.strokeText(isl.name, cx, baseY - hgt * 0.8);
    ctx.fillStyle = 'rgba(220,235,255,0.92)'; ctx.fillText(isl.name, cx, baseY - hgt * 0.8);
  }
}

function drawStorm(ctx, state, storm, t, forceBolt) {
  const p = project(state, storm.x, storm.y);
  if (p.f < -200 || p.sx < -500 || p.sx > W + 500) return;
  const wdt = Math.min(440, storm.r * 1.55 * p.scale), cx = p.sx;
  const cy = Math.max(150, Math.min(302, p.groundY - 300 * p.scale));
  const edgeFade = Math.max(0, Math.min(1, Math.min(cx, W - cx) / 200));
  const distFade = Math.max(0, Math.min(1, (1900 - p.f) / 500));
  if (edgeFade <= 0.02 || distFade <= 0.02) return;
  ctx.save(); ctx.globalAlpha = Math.min(edgeFade, distFade);
  // Rain curtain.
  ctx.strokeStyle = 'rgba(150,190,255,0.4)'; ctx.lineWidth = Math.max(1, wdt * 0.004);
  for (let i = 0; i < 34; i++) {
    const rx = cx - wdt / 2 + hash(i * 13 + storm.x) * wdt;
    const ry = cy + hash(i * 17 + Math.floor(t * 3)) * wdt * 0.34;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - wdt * 0.02, ry + wdt * 0.07); ctx.stroke();
  }
  // Towering dark cloud puffs.
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * Math.PI * 2, rr = wdt * (0.16 + hash(i + storm.y) * 0.2);
    const px = cx + Math.cos(a) * wdt * 0.3, py = cy + Math.sin(a) * wdt * 0.11 - (i % 3) * wdt * 0.07;
    const g = ctx.createRadialGradient(px, py - rr * 0.3, rr * 0.2, px, py, rr);
    g.addColorStop(0, '#2c3560'); g.addColorStop(1, '#0d1129');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rr, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(24,30,58,0.92)';
  ctx.beginPath(); ctx.ellipse(cx, cy + wdt * 0.06, wdt * 0.46, wdt * 0.11, 0, 0, 7); ctx.fill();
  // Lightning: periodic flicker (or forced for the cover shot).
  const boltOn = forceBolt || (Math.sin(t * 1.7 + storm.x) > 0.965);
  if (boltOn) {
    ctx.strokeStyle = '#fff7ae'; ctx.lineWidth = Math.max(2, wdt * 0.012);
    ctx.shadowColor = '#ffe95e'; ctx.shadowBlur = 26;
    let bx = cx + wdt * 0.08, by = cy + wdt * 0.08;
    ctx.beginPath(); ctx.moveTo(bx, by);
    for (let s = 0; s < 5; s++) { bx += (hash(s * 7 + storm.x) - 0.5) * wdt * 0.16; by += wdt * 0.11; ctx.lineTo(bx, by); }
    ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,245,180,0.20)';
    ctx.beginPath(); ctx.ellipse(cx, cy, wdt * 0.55, wdt * 0.3, 0, 0, 7); ctx.fill();
  }
  if (p.f > 0 && p.f < 2200) {
    ctx.font = `900 ${Math.max(16, Math.min(34, wdt * 0.075))}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(5,8,30,0.85)';
    ctx.strokeText('⛈ BADAI', cx, cy - wdt * 0.30);
    ctx.fillStyle = '#ffd75e'; ctx.fillText('⛈ BADAI', cx, cy - wdt * 0.30);
  }
  ctx.restore();
}

function drawCanister(ctx, state, can, t) {
  if (can.taken) return;
  const p = project(state, can.x, can.y);
  if (p.f < 60 || p.f > 3200 || p.sx < -80 || p.sx > W + 80) return;
  const s = Math.max(10, Math.min(58, 90 * p.scale)), cy = p.groundY - 190 * p.scale + Math.sin(t * 2.4 + can.x) * 8;
  ctx.save(); ctx.translate(p.sx, cy);
  ctx.shadowColor = '#ffb52e'; ctx.shadowBlur = 18;
  ctx.fillStyle = '#e2542e';
  ctx.beginPath(); ctx.roundRect(-s * 0.32, -s * 0.42, s * 0.64, s * 0.84, s * 0.1); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = s * 0.07;
  ctx.beginPath(); ctx.moveTo(-s * 0.32, -s * 0.42); ctx.lineTo(s * 0.32, s * 0.42);
  ctx.moveTo(s * 0.32, -s * 0.42); ctx.lineTo(-s * 0.32, s * 0.42); ctx.stroke();
  ctx.fillStyle = '#ffd75e'; ctx.fillRect(-s * 0.2, -s * 0.58, s * 0.4, s * 0.16);
  ctx.restore();
}

// Falling parcel with parachute, from the plane toward the target ring.
export function drawParcel(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 3) * 0.14);
  ctx.fillStyle = '#e2542e';
  ctx.beginPath(); ctx.arc(0, -s * 0.55, s * 0.85, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(0, -s * 0.55, s * 0.85, Math.PI * 1.18, Math.PI * 1.42); ctx.lineTo(0, -s * 0.55); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  for (const sx of [-0.8, -0.3, 0.3, 0.8]) {
    ctx.beginPath(); ctx.moveTo(sx * s, -s * 0.55); ctx.lineTo(0, s * 0.1); ctx.stroke();
  }
  ctx.fillStyle = '#b5793a'; ctx.fillRect(-s * 0.42, s * 0.08, s * 0.84, s * 0.72);
  ctx.strokeStyle = '#7c4f1e'; ctx.lineWidth = 3; ctx.strokeRect(-s * 0.42, s * 0.08, s * 0.84, s * 0.72);
  ctx.fillStyle = '#ffd75e'; ctx.fillRect(-s * 0.09, s * 0.08, s * 0.18, s * 0.72);
  ctx.restore();
}

export function drawWorld(ctx, state, t) {
  ctx.save();
  // Gentle world roll opposite the bank sells the turn.
  ctx.translate(W / 2, HORIZON);
  ctx.rotate(-state.bank * 0.10 * Math.PI / 180);
  ctx.translate(-W / 2, -HORIZON - state.pitchVis * 26);
  drawSky(ctx, state, t);
  drawSea(ctx, state, t);
  const targetIdx = TARGETS[state.targetIndex];
  const sorted = ISLANDS.map((isl, i) => ({ isl, i, f: project(state, isl.x, isl.y).f }))
    .sort((a, b) => b.f - a.f);
  for (const { isl, i } of sorted) {
    drawIsland(ctx, state, isl, t, i === targetIdx, state.targetIndex === TARGETS.length - 1);
  }
  const storms = STORMS.map(s => ({ s, f: project(state, s.x, s.y).f })).sort((a, b) => b.f - a.f);
  for (const { s } of storms) drawStorm(ctx, state, s, t, state.forceBolt);
  for (const can of CANISTERS) drawCanister(ctx, state, can, t);
  ctx.restore();
}
