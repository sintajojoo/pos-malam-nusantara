// Cockpit HUD: giant lit instruments readable from a thumbnail.
import { W, H, ISLANDS, STORMS, TARGETS, angleDiff, bearingTo } from './world.js';

const FONT = 'system-ui, sans-serif';
function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = 'rgba(8,12,40,0.88)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,94,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function bigText(ctx, text, x, y, size, color = '#ffffff', align = 'center') {
  ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align;
  ctx.lineWidth = Math.max(4, size / 7); ctx.strokeStyle = 'rgba(5,8,30,0.9)';
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
}

function drawCompass(ctx, state) {
  const cx = W / 2, y = 16, w = 560, h = 52;
  panel(ctx, cx - w / 2, y, w, h, 14);
  const names = { 0: 'U', 45: 'TL', 90: 'T', 135: 'TG', 180: 'S', 225: 'BD', 270: 'B', 315: 'BL' };
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 4, y + 3, w - 8, h - 6, 12); ctx.clip();
  for (let d = -80; d <= 80; d += 5) {
    const heading = ((Math.round(state.heading / 5) * 5 + d) % 360 + 360) % 360;
    const x = cx + angleDiff(heading, state.heading) * 3.4;
    if (heading % 45 === 0) {
      bigText(ctx, names[heading], x, y + 36, heading % 90 === 0 ? 30 : 21,
        heading === 0 ? '#ff6b5e' : '#ffe9a8');
    } else if (heading % 15 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(x - 1.5, y + 34, 3, 12);
    }
  }
  // Gold marker for the target bearing.
  const target = ISLANDS[TARGETS[state.targetIndex]];
  const diff = angleDiff(bearingTo(state, target.x, target.y), state.heading);
  if (Math.abs(diff) <= 80) {
    const x = cx + diff * 3.4;
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.moveTo(x, y + h - 4); ctx.lineTo(x - 9, y + h - 20); ctx.lineTo(x + 9, y + h - 20);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#ff4040';
  ctx.beginPath(); ctx.moveTo(cx, y + h + 2); ctx.lineTo(cx - 10, y + h - 14); ctx.lineTo(cx + 10, y + h - 14);
  ctx.closePath(); ctx.fill();
  bigText(ctx, `${String(Math.round(state.heading)).padStart(3, '0')}°`, cx, y + h + 38, 30, '#7df9ff');
}

function drawDial(ctx, cx, cy, r, value, max, label, unit, color, dangerBelow = -1) {
  ctx.fillStyle = 'rgba(8,12,40,0.82)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r - 9, 0, 7); ctx.stroke();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  for (let i = 0; i <= 10; i++) {
    const a = a0 + (a1 - a0) * i / 10;
    ctx.strokeStyle = i % 5 === 0 ? '#ffffff' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = i % 5 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16));
    ctx.lineTo(cx + Math.cos(a) * (r - 30), cy + Math.sin(a) * (r - 30));
    ctx.stroke();
  }
  const frac = Math.max(0, Math.min(1, value / max));
  const na = a0 + (a1 - a0) * frac;
  ctx.strokeStyle = value < dangerBelow ? '#ff4040' : color; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r - 34), cy + Math.sin(na) * (r - 34)); ctx.stroke();
  ctx.shadowBlur = 0; ctx.lineCap = 'butt';
  ctx.fillStyle = '#ffd75e'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7); ctx.fill();
  bigText(ctx, `${Math.round(value)}`, cx, cy + r * 0.52, 44, '#ffffff');
  bigText(ctx, `${label} ${unit}`, cx, cy - r * 0.42, 19, '#ffe9a8');
}

function drawMinimap(ctx, state) {
  const x = 22, y = 118, w = 232, h = 158;
  panel(ctx, x, y, w, h, 14);
  bigText(ctx, 'PETA RUTE', x + w / 2, y + 26, 19, '#ffe9a8');
  const mx = wx => x + 16 + (wx + 1700) / 7900 * (w - 32);
  const my = wy => y + 40 + (wy + 1150) / 2350 * (h - 56);
  // Route line Bali -> Lombok -> Flores -> Timor.
  ctx.strokeStyle = 'rgba(255,215,94,0.85)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]);
  ctx.beginPath();
  [0, ...TARGETS].forEach((idx, i) => {
    const isl = ISLANDS[idx];
    if (i === 0) ctx.moveTo(mx(isl.x), my(isl.y)); else ctx.lineTo(mx(isl.x), my(isl.y));
  });
  ctx.stroke(); ctx.setLineDash([]);
  for (const s of STORMS) {
    ctx.fillStyle = 'rgba(140,150,220,0.55)';
    ctx.beginPath(); ctx.arc(mx(s.x), my(s.y), 11, 0, 7); ctx.fill();
  }
  ISLANDS.forEach((isl, i) => {
    const isTarget = i === TARGETS[state.targetIndex];
    ctx.fillStyle = isTarget ? '#ffd75e' : '#3fae6a';
    ctx.beginPath(); ctx.ellipse(mx(isl.x), my(isl.y), isTarget ? 11 : 8, isTarget ? 7 : 5, 0, 0, 7); ctx.fill();
    if (isTarget) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke(); }
  });
  // Plane marker with heading wedge.
  const px = mx(state.x), py = my(state.y), hr = state.heading * Math.PI / 180;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#c73e2e'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + Math.sin(hr) * 13, py - Math.cos(hr) * 13);
  ctx.lineTo(px - Math.cos(hr) * 8, py - Math.sin(hr) * 8);
  ctx.lineTo(px + Math.cos(hr) * 8, py + Math.sin(hr) * 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

export function drawHUD(ctx, state, t) {
  const target = ISLANDS[TARGETS[state.targetIndex]];
  const distKm = Math.hypot(target.x - state.x, target.y - state.y) / 1000;

  drawCompass(ctx, state);
  drawMinimap(ctx, state);

  // Score (top-left) and dawn countdown (top-right), both giant.
  panel(ctx, 22, 16, 232, 88, 14);
  bigText(ctx, 'SKOR', 138, 46, 20, '#ffe9a8');
  bigText(ctx, `${state.score}`, 138, 92, 46, '#ffffff');
  const mins = Math.max(0, Math.floor(state.timeLeft / 60));
  const secs = Math.max(0, Math.floor(state.timeLeft % 60));
  panel(ctx, W - 254, 16, 232, 88, 14);
  bigText(ctx, '🌅 FAJAR', W - 138, 46, 20, '#ffe9a8');
  bigText(ctx, `${mins}:${String(secs).padStart(2, '0')}`,
    W - 138, 92, 46, state.timeLeft < 20 ? '#ff6b5e' : '#ffffff');

  // Target banner under the compass.
  const finalLeg = state.targetIndex === TARGETS.length - 1;
  const arrow = angleDiff(bearingTo(state, target.x, target.y), state.heading);
  const arrowGlyph = Math.abs(arrow) < 18 ? '▲' : arrow > 0 ? '▶' : '◀';
  panel(ctx, W / 2 - 252, 112, 504, 56, 14);
  bigText(ctx, `${arrowGlyph} ${finalLeg ? 'MENDARAT' : 'ANTAR KE'} ${target.name} · ${distKm.toFixed(1)} km`,
    W / 2, 152, 33, '#ffd75e');

  // Giant altimeter + speedometer in the bottom corners.
  drawDial(ctx, 128, 662, 104, state.alt, 3200, 'ALTITUDE', 'm', '#7df9ff', 350);
  drawDial(ctx, W - 128, 662, 104, state.speed, 480, 'SPEED', 'km/h', '#ffb52e');

  // Fuel bar bottom-centre.
  const fx = W / 2 - 215, fy = H - 52, fw = 430;
  panel(ctx, fx - 14, fy - 34, fw + 28, 74, 14);
  bigText(ctx, '⛽', fx + 6, fy + 16, 30, '#ffffff', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(fx + 48, fy - 16, fw - 48, 30, 9); ctx.fill();
  const fuelFrac = Math.max(0, Math.min(1, state.fuel / 100));
  ctx.fillStyle = fuelFrac < 0.22 ? '#ff4040' : fuelFrac < 0.45 ? '#ffb52e' : '#38d977';
  if (fuelFrac > 0.01) {
    ctx.beginPath(); ctx.roundRect(fx + 48, fy - 16, (fw - 48) * fuelFrac, 30, 9); ctx.fill();
  }
  bigText(ctx, `FUEL ${Math.round(state.fuel)}%`, fx + 48 + (fw - 48) / 2, fy + 8, 24, '#ffffff');

  // Hull hearts + parcels remaining, above the fuel bar.
  let hearts = '';
  for (let i = 0; i < 3; i++) hearts += i < state.hull ? '❤️' : '🖤';
  bigText(ctx, hearts, W / 2 - 138, H - 108, 38);
  bigText(ctx, `📦×${state.parcels}`, W / 2 + 132, H - 108, 40, '#ffe9a8');

  // Context prompt (drop / land) pulsing above the plane.
  if (state.prompt) {
    const scale = 1 + Math.sin(t * 6) * 0.04;
    ctx.save(); ctx.translate(W / 2, 366); ctx.scale(scale, scale);
    panel(ctx, -300, -34, 600, 62, 16);
    bigText(ctx, state.prompt, 0, 10, 32, '#7df9ff');
    ctx.restore();
  }
  // Toast message.
  if (state.message && state.messageUntil > t) {
    panel(ctx, W / 2 - 330, 196, 660, 64, 16);
    bigText(ctx, state.message, W / 2, 240, 34, '#ffe9a8');
  }
  // Low-fuel / storm warning flash.
  if (state.warning && Math.sin(t * 7) > -0.2) {
    bigText(ctx, state.warning, W / 2, 300, 40, '#ff6b5e');
  }
}
