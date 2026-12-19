// Deterministic screenshot states (?shot=cover|title|win|lose): the real game
// renderer, parked at a climactic moment. No debug overlays.
import { ISLANDS, TARGETS } from './world.js';

export function applyShot(state, name) {
  if (name === 'cover') {
    // On final approach to FLORES: storm cell to the left with lightning,
    // golden ring + lit runway ahead, parcel already falling toward the ring.
    const target = ISLANDS[TARGETS[1]];
    state.mode = 'play';
    state.x = target.x - 1050; state.y = target.y + 510;
    state.heading = 58; state.bank = -12; state.pitchVis = -0.25;
    state.alt = 1020; state.speed = 268;
    state.targetIndex = 1; state.parcels = 1; state.score = 2450;
    state.fuel = 68; state.hull = 3; state.timeLeft = 47;
    state.forceBolt = true;
    state.parcelFall = { t: 0.38, fromX: 560, fromY: 500 };
    state.prompt = '📦 PAKET MELUNCUR KE RING!';
    state.message = 'LOMBOK TERKIRIM! +1000';
    state.messageUntil = 1e9;
  } else if (name === 'title') {
    state.mode = 'title';
    state.x = -60; state.y = 380; state.heading = 82; state.bank = 8;
    state.alt = 1300; state.speed = 240; state.timeLeft = 90;
  } else if (name === 'win') {
    const target = ISLANDS[TARGETS[2]];
    state.mode = 'win';
    state.x = target.x - 520; state.y = target.y + 90;
    state.heading = 84; state.bank = 0; state.alt = 210; state.speed = 168;
    state.targetIndex = 2; state.parcels = 0; state.score = 4850;
    state.fuel = 34; state.hull = 3; state.timeLeft = 23;
    state.delivered = 2;
  } else if (name === 'lose') {
    state.mode = 'lose';
    state.loseReason = 'FAJAR TIBA — PAKET TERLAMBAT!';
    state.x = 3300; state.y = -520; state.heading = 96; state.bank = 24;
    state.alt = 640; state.speed = 205;
    state.targetIndex = 1; state.parcels = 1; state.score = 1200;
    state.fuel = 9; state.hull = 1; state.timeLeft = 0; state.delivered = 1;
    state.forceBolt = true;
  }
  return state;
}
