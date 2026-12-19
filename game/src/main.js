// POS MALAM NUSANTARA — fly the night mail across the archipelago:
// drop parcels into golden rings, dodge storms, land before dawn.
import { W, H, ISLANDS, STORMS, CANISTERS, TARGETS, drawWorld, drawParcel, project } from './world.js';
import { createPlaneState, updatePlane, drawPlane } from './plane.js';
import { drawHUD } from './hud.js';
import { applyShot } from './shots.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function freshState() {
  return {
    ...createPlaneState(),
    mode: 'title', score: 0, fuel: 100, hull: 3, parcels: 2, delivered: 0,
    targetIndex: 0, timeTotal: 90, timeLeft: 90,
    shake: 0, hurtCooldown: 0, parcelFall: null,
    prompt: '', message: '', messageUntil: 0, warning: '',
    loseReason: '', forceBolt: false, paused: false,
  };
}
let state = freshState();
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) applyShot(state, shotName);

const keys = new Set();
const mouse = { x: W / 2, y: H / 2, active: false };
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  audio.ensureAudio();
  if (e.code === 'Enter') startOrRestart();
  if (e.code === 'KeyM') toast(audio.toggleMute() ? '🔇 SUARA MATI' : '🔊 SUARA HIDUP');
  if (e.code === 'KeyP' && state.mode === 'play') state.paused = !state.paused;
  if (e.code === 'Space' && !e.repeat) tryDrop();
});
addEventListener('keyup', e => keys.delete(e.code));
canvas.addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) / r.width * W;
  mouse.y = (e.clientY - r.top) / r.height * H;
  mouse.active = true;
});
canvas.addEventListener('pointerdown', () => {
  audio.ensureAudio();
  if (state.mode === 'play') tryDrop(); else startOrRestart();
});

function toast(msg, secs = 2.6) {
  state.message = msg; state.messageUntil = performance.now() / 1000 + secs;
}
function startOrRestart() {
  if (state.mode === 'play') return;
  for (const can of CANISTERS) can.taken = false;
  state = freshState();
  state.mode = 'play';
  toast('📦 ANTAR PAKET KE LOMBOK!', 3);
  statusEl.textContent = 'Misi dimulai. Antar paket ke Lombok, lalu Flores, mendarat di Timor sebelum fajar.';
}
function targetIsland() { return ISLANDS[TARGETS[state.targetIndex]]; }
function distToTarget() {
  const t = targetIsland();
  return Math.hypot(t.x - state.x, t.y - state.y);
}

function tryDrop() {
  if (state.mode !== 'play' || state.parcelFall) return;
  if (state.targetIndex >= TARGETS.length - 1) { toast('🏁 LEG TERAKHIR: MENDARAT DI TIMOR!'); return; }
  if (distToTarget() < targetIsland().r + 190) {
    state.parcelFall = { t: 0 };
    audio.sfxDrop();
  } else {
    toast('🎯 TUNGGU SAMPAI DI ATAS RING EMAS!');
  }
}

function hurt(reason) {
  if (state.hurtCooldown > 0 || state.mode !== 'play') return;
  state.hurtCooldown = 1.8;
  state.hull -= 1;
  state.shake = 1;
  audio.sfxHit(); audio.sfxThunder();
  toast(reason, 2.2);
  if (state.hull <= 0) lose('PESAWAT RUSAK DI TENGAH MALAM!');
}
function lose(reason) {
  state.mode = 'lose'; state.loseReason = reason;
  audio.sfxLose(); audio.setEngine(0, false);
  statusEl.textContent = `Kalah. ${reason} Skor ${state.score}.`;
}
function win() {
  state.score += 1500 + Math.round(state.timeLeft) * 20 + Math.round(state.fuel) * 10 + state.hull * 250;
  state.mode = 'win';
  audio.sfxWin(); audio.setEngine(0, false);
  statusEl.textContent = `Menang! Semua paket terkirim dan mendarat sebelum fajar. Skor ${state.score}.`;
}

function readInput() {
  let pitch = 0, turn = 0;
  if (keys.has('ArrowUp') || keys.has('KeyW')) pitch += 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) pitch -= 1;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) turn -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) turn += 1;
  if (mouse.active && pitch === 0 && turn === 0) {
    turn = Math.max(-1, Math.min(1, (mouse.x - W / 2) / 330));
    pitch = Math.max(-1, Math.min(1, (H * 0.46 - mouse.y) / 260));
    if (Math.abs(turn) < 0.08) turn = 0;
    if (Math.abs(pitch) < 0.08) pitch = 0;
  }
  return { pitch, turn, boost: keys.has('ShiftLeft') || keys.has('ShiftRight') };
}

function update(dt, now) {
  if (state.mode !== 'play' || state.paused) { audio.setEngine(0, false); return; }
  const input = readInput();
  updatePlane(state, input, dt);
  audio.setEngine(state.speed / 450, true);

  state.timeLeft -= dt;
  state.fuel -= dt * (0.8 + (input.boost ? 2.1 : 0) + state.speed / 900);
  state.shake = Math.max(0, state.shake - dt * 1.6);
  state.hurtCooldown = Math.max(0, state.hurtCooldown - dt);
  for (const storm of STORMS) storm.x += Math.sin(now * 0.05 + storm.y) * storm.drift * dt * 8;

  if (state.timeLeft <= 0) { state.timeLeft = 0; return lose('FAJAR TIBA — PAKET TERLAMBAT!'); }
  if (state.fuel <= 0) { state.fuel = 0; return lose('FUEL HABIS DI ATAS LAUT!'); }
  state.warning = state.fuel < 20 ? '⚠ FUEL KRITIS!'
    : state.alt < 300 && state.targetIndex < TARGETS.length - 1 ? '⚠ TERLALU RENDAH — NAIK!' : '';

  // Storm cells batter the hull below the cloud tops.
  for (const storm of STORMS) {
    if (Math.hypot(storm.x - state.x, storm.y - state.y) < storm.r * 0.72 && state.alt < 1950) {
      state.warning = '⛈ DI DALAM BADAI — NAIK / KELUAR!';
      hurt('⛈ BADAI MENGHANTAM SAYAP!');
    }
  }
  // Volcano peaks are solid.
  for (const isl of ISLANDS) {
    if (Math.hypot(isl.x - state.x, isl.y - state.y) < isl.r * 0.34 && state.alt < 950) {
      hurt(`🌋 NYARIS MENABRAK GUNUNG ${isl.name}!`);
      state.alt = 980;
    }
  }
  // Floating fuel canisters.
  for (const can of CANISTERS) {
    if (!can.taken && Math.hypot(can.x - state.x, can.y - state.y) < 185) {
      can.taken = true;
      state.fuel = Math.min(100, state.fuel + 34);
      state.score += 150;
      audio.sfxPickup();
      toast('⛽ FUEL +34 · SKOR +150');
    }
  }

  // Parcel delivery / final landing prompts and resolution.
  const dist = distToTarget(), target = targetIsland();
  state.prompt = '';
  if (state.parcelFall) {
    state.parcelFall.t += dt / 1.15;
    state.prompt = '📦 PAKET MELUNCUR KE RING!';
    if (state.parcelFall.t >= 1) {
      state.parcelFall = null;
      state.parcels -= 1; state.delivered += 1;
      state.score += 1000; state.fuel = Math.min(100, state.fuel + 16);
      state.targetIndex += 1;
      audio.sfxDelivered();
      toast(state.targetIndex >= TARGETS.length - 1
        ? '✅ FLORES TERKIRIM! SEKARANG MENDARAT DI TIMOR!'
        : `✅ ${target.name} TERKIRIM! +1000 · LANJUT KE ${targetIsland().name}!`, 3.2);
    }
  } else if (state.targetIndex < TARGETS.length - 1) {
    if (dist < target.r + 190) state.prompt = '🎯 KLIK / SPASI — JATUHKAN PAKET!';
  } else if (dist < target.r + 170) {
    if (state.alt <= 340 && state.speed <= 240) return win();
    state.prompt = state.alt > 340 ? '🛬 TURUN! ALTITUDE < 340 m' : '🛬 PELAN! SPEED < 240 km/h';
  }
}

function bigText(text, x, y, size, color = '#ffffff', align = 'center') {
  ctx.font = `900 ${size}px system-ui, sans-serif`; ctx.textAlign = align;
  ctx.lineWidth = Math.max(4, size / 7); ctx.strokeStyle = 'rgba(5,8,30,0.92)';
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
}
function panel(x, y, w, h, fill = 'rgba(8,12,40,0.78)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3.5; ctx.stroke();
}

function drawTitle(t) {
  ctx.fillStyle = 'rgba(5,8,34,0.42)'; ctx.fillRect(0, 0, W, H);
  bigText('✉ POS MALAM', W / 2, 128, 96, '#ffd75e');
  bigText('NUSANTARA', W / 2, 226, 110, '#ffffff');
  bigText('ANTAR PAKET ANTAR PULAU — SEBELUM FAJAR!', W / 2, 278, 33, '#7df9ff');
  panel(W / 2 - 500, 308, 1000, 118);
  bigText('BALI ──📦──▶ LOMBOK ──📦──▶ FLORES ──🏁──▶ TIMOR', W / 2, 362, 32, '#ffe9a8');
  bigText('Jatuhkan paket ke ring emas · hindari ⛈ badai · ambil ⛽ fuel', W / 2, 406, 27, '#ffffff');
  panel(W / 2 - 500, 618, 1000, 128);
  bigText('↑↓ NAIK/TURUN · ←→ BELOK · SHIFT BOOST · KLIK/SPASI JATUHKAN PAKET', W / 2, 668, 25, '#ffffff');
  bigText('Mouse = kemudi halus · M suara · P jeda', W / 2, 706, 25, '#bcd6ff');
  bigText('▶ TEKAN ENTER UNTUK TERBANG ◀', W / 2, 584, 42, Math.sin(t * 3.4) > 0 ? '#38ff7a' : '#b6ffd0');
}

function drawEnd(t) {
  const won = state.mode === 'win';
  ctx.fillStyle = won ? 'rgba(40,22,4,0.34)' : 'rgba(30,4,10,0.44)';
  ctx.fillRect(0, 0, W, H);
  panel(W / 2 - 470, 168, 940, 330, won ? 'rgba(24,30,10,0.85)' : 'rgba(40,10,16,0.87)');
  bigText(won ? '🏆 MISI SELESAI!' : '💥 MISI GAGAL', W / 2, 272, 88, won ? '#ffd75e' : '#ff6b5e');
  bigText(won ? 'Semua paket terkirim. Mendarat mulus sebelum fajar!' : state.loseReason,
    W / 2, 332, 34, '#ffffff');
  const stars = won ? (state.hull === 3 && state.timeLeft > 15 ? '★★★' : state.hull >= 2 ? '★★☆' : '★☆☆') : '☆☆☆';
  bigText(stars, W / 2, 404, 58, '#ffd75e');
  bigText(`SKOR ${state.score} · 📦 ${state.delivered}/2 · ⛽ ${Math.round(state.fuel)}% · ❤️ ${state.hull}/3`,
    W / 2, 462, 36, '#7df9ff');
  bigText('▶ TEKAN ENTER — TERBANG LAGI ◀', W / 2, 586, 40, Math.sin(t * 3.4) > 0 ? '#38ff7a' : '#b6ffd0');
}

function drawParcelFall(t) {
  if (!state.parcelFall) return;
  const target = targetIsland();
  const p = project(state, target.x, target.y);
  const k = Math.min(1, state.parcelFall.t);
  const ease = k * k * (3 - 2 * k);
  const x = (state.parcelFall.fromX ?? W / 2) + (p.sx - (state.parcelFall.fromX ?? W / 2)) * ease;
  const y = (state.parcelFall.fromY ?? 520) + (p.groundY - 30 - (state.parcelFall.fromY ?? 520)) * ease
    - Math.sin(k * Math.PI) * 46;
  drawParcel(ctx, x, y, 58 - k * 26, t);
}

let last = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!shotName) update(dt, now);
  else if (state.mode === 'play') state.shake = Math.max(0, state.shake - dt);

  drawWorld(ctx, state, now);
  drawParcelFall(now);
  drawPlane(ctx, state, now, { parcels: state.parcels, cy: state.mode === 'title' ? 512 : 568 });
  if (state.mode === 'title') drawTitle(now);
  else {
    drawHUD(ctx, state, now);
    if (state.mode === 'win' || state.mode === 'lose') drawEnd(now);
    if (state.paused) {
      ctx.fillStyle = 'rgba(5,8,34,0.55)'; ctx.fillRect(0, 0, W, H);
      bigText('⏸ JEDA — TEKAN P', W / 2, 420, 64, '#ffd75e');
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
