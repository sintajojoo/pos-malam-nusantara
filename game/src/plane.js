// The little mail plane: flight physics and the big chase-view drawing.
import { W } from './world.js';

export const LIMITS = { minAlt: 120, maxAlt: 3200, minSpeed: 130, maxSpeed: 340, boostSpeed: 450 };

export function createPlaneState() {
  return {
    x: 260, y: 130, heading: 82, alt: 1250, speed: 245,
    bank: 0, pitchVis: 0, travelled: 0,
  };
}

// input: {pitch:-1..1 (1=climb), turn:-1..1 (1=right), boost:boolean}
export function updatePlane(state, input, dt) {
  const targetBank = input.turn * 42;
  state.bank += (targetBank - state.bank) * Math.min(1, dt * 5);
  state.heading = (state.heading + state.bank * dt * 0.85 + 360) % 360;

  const climbRate = input.pitch * 620 - Math.abs(state.bank) * 2.2;
  state.alt = Math.max(LIMITS.minAlt, Math.min(LIMITS.maxAlt, state.alt + climbRate * dt));
  state.pitchVis += ((input.pitch * 0.9) - state.pitchVis) * Math.min(1, dt * 4);

  const targetSpeed = input.boost ? LIMITS.boostSpeed
    : LIMITS.minSpeed + 115 - input.pitch * 45;
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * (input.boost ? 1.4 : 0.8));
  state.speed = Math.max(90, Math.min(LIMITS.boostSpeed, state.speed));

  const h = state.heading * Math.PI / 180;
  const step = state.speed * 0.30 * dt; // world units per second (route ≈ 60-90 s)
  state.x += Math.sin(h) * step;
  state.y -= Math.cos(h) * step;
  state.travelled += step;
  return step;
}

// Big rear-chase drawing: wings, tail, glowing cockpit, nav lights, cargo pods.
export function drawPlane(ctx, state, t, opts = {}) {
  const shake = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
  const cx = W / 2 + shake, cy = (opts.cy ?? 568) + Math.sin(t * 2.1) * 5 + shake * 0.6;
  const s = opts.scale ?? 1;

  // Landing-light cone reaching toward the runway ahead.
  const cone = ctx.createLinearGradient(cx, cy, cx, cy - 300 * s);
  cone.addColorStop(0, 'rgba(255,240,180,0.20)'); cone.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(cx - 26 * s, cy - 30 * s); ctx.lineTo(cx - 150 * s, cy - 310 * s);
  ctx.lineTo(cx + 150 * s, cy - 310 * s); ctx.lineTo(cx + 26 * s, cy - 30 * s);
  ctx.closePath(); ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.bank * Math.PI / 180);
  ctx.scale(s, s);

  // Exhaust wisps.
  ctx.fillStyle = 'rgba(200,215,255,0.35)';
  for (let i = 0; i < 5; i++) {
    const p = (t * 1.6 + i / 5) % 1;
    ctx.beginPath(); ctx.arc(-38 - p * 30, 46 + p * 66, 5 + p * 13, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(38 + p * 30, 46 + p * 66, 5 + p * 13, 0, 7); ctx.fill();
  }

  // Main wing (wide, slight dihedral) with red tips and parcel pods beneath.
  const wingGrad = ctx.createLinearGradient(-215, 0, 215, 0);
  wingGrad.addColorStop(0, '#c73e2e'); wingGrad.addColorStop(0.18, '#f4f1e6');
  wingGrad.addColorStop(0.5, '#ffffff'); wingGrad.addColorStop(0.82, '#f4f1e6');
  wingGrad.addColorStop(1, '#c73e2e');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-222, -30); ctx.lineTo(-54, -2); ctx.lineTo(54, -2); ctx.lineTo(222, -30);
  ctx.lineTo(214, 8); ctx.lineTo(54, 36); ctx.lineTo(-54, 36); ctx.lineTo(-214, 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,26,60,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  // Gold stripe + registration on the wing.
  ctx.fillStyle = '#ffb52e'; ctx.fillRect(-150, -6, 300, 7);
  ctx.font = '900 25px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#1d2b6b'; ctx.fillText('POS-RI', 0, 29);

  // Twin engine nacelles with blurred prop discs on the leading edge.
  for (const side of [-1, 1]) {
    ctx.fillStyle = 'rgba(220,235,255,0.20)';
    ctx.beginPath(); ctx.ellipse(side * 122, -34, 46, 12, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(side * 122, -34, 46, 12, 0, 0, 7); ctx.stroke();
    const nac = ctx.createLinearGradient(side * 122 - 20, 0, side * 122 + 20, 0);
    nac.addColorStop(0, '#9fb0cc'); nac.addColorStop(0.5, '#ffffff'); nac.addColorStop(1, '#93a5c4');
    ctx.fillStyle = nac;
    ctx.beginPath(); ctx.ellipse(side * 122, -8, 21, 34, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,26,60,0.5)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#c73e2e';
    ctx.beginPath(); ctx.ellipse(side * 122, -36, 9, 8, 0, 0, 7); ctx.fill();
  }

  // Parcel pods under the wings (one per parcel still aboard).
  const pods = opts.parcels ?? 2;
  for (const side of [-1, 1]) {
    if ((side < 0 && pods < 1) || (side > 0 && pods < 2)) continue;
    ctx.fillStyle = '#b5793a';
    ctx.beginPath(); ctx.roundRect(side * 128 - 27, 8, 54, 42, 7); ctx.fill();
    ctx.strokeStyle = '#7c4f1e'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffd75e'; ctx.fillRect(side * 128 - 6, 8, 12, 42);
    ctx.font = '900 19px system-ui, sans-serif'; ctx.fillStyle = '#fff3d6';
    ctx.fillText('✉', side * 128, 38);
  }

  // Fuselage seen from behind-above, tapering toward the tail (toward viewer).
  const body = ctx.createLinearGradient(-52, 0, 52, 0);
  body.addColorStop(0, '#b9c4dd'); body.addColorStop(0.5, '#ffffff'); body.addColorStop(1, '#aebad4');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -92);
  ctx.bezierCurveTo(44, -82, 58, -40, 54, 10);
  ctx.bezierCurveTo(50, 58, 32, 96, 0, 104);
  ctx.bezierCurveTo(-32, 96, -50, 58, -54, 10);
  ctx.bezierCurveTo(-58, -40, -44, -82, 0, -92);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,26,60,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  // Red cheatline.
  ctx.fillStyle = '#c73e2e';
  ctx.beginPath(); ctx.ellipse(0, 36, 53, 13, 0, 0, Math.PI); ctx.fill();

  // Glowing cockpit canopy with pilot silhouette.
  const canopy = ctx.createRadialGradient(-8, -60, 6, 0, -50, 42);
  canopy.addColorStop(0, '#bdf3ff'); canopy.addColorStop(0.6, '#3d9fd8'); canopy.addColorStop(1, '#17507e');
  ctx.fillStyle = canopy;
  ctx.beginPath(); ctx.ellipse(0, -50, 33, 38, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = '#12325e';
  ctx.beginPath(); ctx.arc(0, -44, 13, 0, 7); ctx.fill();          // helmet
  ctx.beginPath(); ctx.ellipse(0, -22, 17, 12, 0, 0, 7); ctx.fill(); // shoulders
  ctx.fillStyle = '#ffd75e'; ctx.fillRect(-13, -52, 26, 5);          // visor glint

  // Propeller blur disc at the nose (far end) + spinner.
  ctx.fillStyle = 'rgba(220,235,255,0.16)';
  ctx.beginPath(); ctx.ellipse(0, -96, 62, 13, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(0, -96, 62, 13, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#c73e2e';
  ctx.beginPath(); ctx.ellipse(0, -94, 12, 9, 0, 0, 7); ctx.fill();

  // Tailplane + tall rudder with gold sun emblem (closest to viewer).
  ctx.fillStyle = '#eef1f8';
  ctx.beginPath();
  ctx.moveTo(-96, 74); ctx.lineTo(-24, 92); ctx.lineTo(24, 92); ctx.lineTo(96, 74);
  ctx.lineTo(92, 94); ctx.lineTo(24, 108); ctx.lineTo(-24, 108); ctx.lineTo(-92, 94);
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(20,26,60,0.5)'; ctx.stroke();
  const rudder = ctx.createLinearGradient(0, -6, 0, 108);
  rudder.addColorStop(0, '#e2542e'); rudder.addColorStop(1, '#a52a1c');
  ctx.fillStyle = rudder;
  ctx.beginPath();
  ctx.moveTo(-7, 108); ctx.lineTo(-9, 6); ctx.quadraticCurveTo(0, -16, 14, 2);
  ctx.lineTo(17, 108); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,10,5,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(4, 44, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(4 + Math.cos(a) * 14, 44 + Math.sin(a) * 14);
    ctx.lineTo(4 + Math.cos(a) * 20, 44 + Math.sin(a) * 20);
    ctx.stroke();
  }

  // Navigation lights: red left, green right, white strobe on the tail.
  const blink = (t * 1.4) % 1 < 0.12;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ff4040'; ctx.shadowColor = '#ff4040';
  ctx.beginPath(); ctx.arc(-214, -22, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#38ff7a'; ctx.shadowColor = '#38ff7a';
  ctx.beginPath(); ctx.arc(214, -22, 7, 0, 7); ctx.fill();
  if (blink) {
    ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 30;
    ctx.beginPath(); ctx.arc(4, 104, 6, 0, 7); ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
}
