// Dusk Harbor — an original spot-the-difference game.
// Two painted harbour panels hide a handful of changes; find them all
// before the light runs out. Mouse, touch and keyboard all play.
import { LEVELS, SCENE_W, SCENE_H, differencesForLevel } from './scenes.js';
import { paintScene } from './paint.js';
import * as sfx from './audio.js';

const W = 1280;
const H = 720;
const PANEL_Y = 116;
const LEFT_X = 28;
const RIGHT_X = W - 28 - SCENE_W;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const game = {
  state: 'title', // title | playing | paused | clear | over | victory
  level: 0,
  diffs: [],
  timeLeft: 0,
  score: 0,
  hints: 0,
  mistakes: 0,
  streak: 0,
  foundAt: new Map(),
  wrongMarks: [],
  particles: [],
  hintId: null,
  hintUntil: 0,
  message: '',
  messageUntil: 0,
  shakeUntil: 0,
  cross: { x: SCENE_W / 2, y: SCENE_H / 2, side: 0, visible: false },
  freeze: Boolean(shot),
  lastClearBonus: 0,
};

function announce(text) { statusEl.textContent = text; }
function remaining() { return game.diffs.filter((d) => !d.found).length; }

function startLevel(index, keepScore = true) {
  game.level = index;
  game.diffs = differencesForLevel(index);
  game.timeLeft = LEVELS[index].seconds;
  game.hints = LEVELS[index].hints;
  game.mistakes = 0;
  game.streak = 0;
  game.foundAt.clear();
  game.wrongMarks = [];
  game.particles = [];
  game.hintId = null;
  if (!keepScore) game.score = 0;
  game.state = 'playing';
  game.message = `Level ${index + 1}: ${LEVELS[index].name} — find ${game.diffs.length} differences`;
  game.messageUntil = performance.now() + 2600;
  announce(game.message);
}

function startRun() {
  game.score = 0;
  startLevel(0, false);
  sfx.soundClick();
}

function burst(sceneX, sceneY) {
  for (const ox of [LEFT_X, RIGHT_X]) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      game.particles.push({
        x: ox + sceneX, y: PANEL_Y + sceneY,
        vx: Math.cos(a) * (40 + (i % 5) * 22), vy: Math.sin(a) * (40 + (i % 3) * 26) - 30,
        born: performance.now(), life: 620,
        col: ['#ffd166', '#06d6a0', '#ef476f', '#ffffff'][i % 4],
      });
    }
  }
}

function markAt(sceneX, sceneY) {
  if (game.state !== 'playing') return;
  const now = performance.now();
  const hit = game.diffs.find((d) => !d.found && Math.hypot(d.x - sceneX, d.y - sceneY) <= d.r + 14);
  if (hit) {
    hit.found = true;
    game.foundAt.set(hit.id, now);
    game.streak += 1;
    const gained = 100 + (game.streak - 1) * 25;
    game.score += gained;
    if (game.hintId === hit.id) game.hintId = null;
    burst(hit.x, hit.y);
    sfx.soundFound(game.streak);
    game.message = `Found: ${hit.label}  (+${gained})`;
    game.messageUntil = now + 2200;
    announce(`${game.message}. ${remaining()} remaining.`);
    if (remaining() === 0) {
      game.lastClearBonus = Math.round(game.timeLeft) * 5;
      game.score += game.lastClearBonus;
      game.state = game.level >= LEVELS.length - 1 ? 'victory' : 'clear';
      sfx.soundLevelClear();
      announce(game.state === 'victory' ? 'You cleared every harbour!' : 'Level complete!');
    }
  } else {
    game.mistakes += 1;
    game.streak = 0;
    game.score = Math.max(0, game.score - 30);
    game.timeLeft = Math.max(0, game.timeLeft - 5);
    game.wrongMarks.push({ x: sceneX, y: sceneY, born: now });
    game.shakeUntil = now + 220;
    sfx.soundWrong();
    game.message = 'Not there — minus 5 seconds';
    game.messageUntil = now + 1600;
    announce(game.message);
  }
}

function useHint() {
  if (game.state !== 'playing' || game.hints <= 0) return;
  const open = game.diffs.filter((d) => !d.found);
  if (!open.length) return;
  const pick = open[Math.floor(Math.random() * open.length)];
  game.hints -= 1;
  game.score = Math.max(0, game.score - 50);
  game.hintId = pick.id;
  game.hintUntil = performance.now() + 2400;
  game.streak = 0;
  sfx.soundHint();
  game.message = 'Hint: watch the pulsing ring';
  game.messageUntil = performance.now() + 2000;
  announce(game.message);
}

// ---------- layout / drawing ----------
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function viewTransform() {
  const scale = Math.min(canvas.width / W, canvas.height / H);
  return { scale, ox: (canvas.width - W * scale) / 2, oy: (canvas.height - H * scale) / 2 };
}

function roundRectPath(x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function fillRound(x, y, w, h, r, fill) {
  roundRectPath(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
}
function text(str, x, y, size, fill, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = fill; ctx.fillText(str, x, y);
}

const buttons = [];
function button(id, label, x, y, w, h, primary = false) {
  buttons.push({ id, x, y, w, h });
  fillRound(x, y, w, h, 14, primary ? '#ffd166' : 'rgba(255,255,255,0.14)');
  ctx.strokeStyle = primary ? '#f4a261' : 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2; roundRectPath(x, y, w, h, 14); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, 21, primary ? '#432818' : '#ffffff', 'center', 800);
}

function drawHud(now) {
  const level = LEVELS[game.level];
  text('DUSK HARBOR', 30, 34, 27, '#ffd166', 'left', 900);
  text(`Level ${game.level + 1}/${LEVELS.length} · ${level.name}`, 30, 66, 19, '#e9e4ff');
  // Remaining counter: the big readable number in the middle.
  const left = remaining();
  fillRound(W / 2 - 168, 14, 336, 76, 18, 'rgba(10,8,28,0.72)');
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
  roundRectPath(W / 2 - 168, 14, 336, 76, 18); ctx.stroke();
  text(`${left}`, W / 2 - 96, 53, 52, '#ffd166', 'center', 900);
  text(left === 1 ? 'difference\nremaining' : 'differences\nremaining', W / 2 - 52, 53, 19, '#ffffff', 'left', 700);
  // Found pips under the counter text.
  game.diffs.forEach((d, i) => {
    const x = W / 2 + 58 - ((game.diffs.length - 1) * 19) / 2 + i * 19;
    ctx.beginPath(); ctx.arc(x, 76, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = d.found ? '#06d6a0' : 'rgba(255,255,255,0.28)'; ctx.fill();
  });
  text(`Score ${game.score}`, W - 30, 34, 24, '#ffffff', 'right', 800);
  const secs = Math.max(0, Math.ceil(game.timeLeft));
  const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
  const urgent = game.state === 'playing' && secs <= 15;
  text(`⏱ ${mm}:${ss}`, W - 30, 66, 22, urgent && Math.floor(now / 300) % 2 ? '#ef476f' : '#e9e4ff', 'right', 800);
  // Timer bar.
  const frac = Math.max(0, Math.min(1, game.timeLeft / level.seconds));
  fillRound(28, 94, W - 56, 10, 5, 'rgba(255,255,255,0.16)');
  fillRound(28, 94, (W - 56) * frac, 10, 5, frac < 0.18 ? '#ef476f' : '#06d6a0');
}

function drawPanels(now) {
  const changed = new Set(game.diffs.map((d) => d.id));
  const shake = now < game.shakeUntil ? Math.sin(now * 0.09) * 4 : 0;
  for (const [ox, isRight] of [[LEFT_X, false], [RIGHT_X, true]]) {
    ctx.save();
    ctx.translate(shake, 0);
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    fillRound(ox - 5, PANEL_Y - 5, SCENE_W + 10, SCENE_H + 10, 18, '#f8f4ec');
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    paintScene(ctx, ox, PANEL_Y, LEVELS[game.level].theme, isRight ? changed : new Set(), now);
    ctx.restore();
  }
  text('ORIGINAL', LEFT_X + 14, PANEL_Y + 22, 15, 'rgba(20,16,40,0.75)', 'left', 900);
  text('SPOT THE CHANGES', RIGHT_X + SCENE_W - 14, PANEL_Y + 22, 15, 'rgba(20,16,40,0.75)', 'right', 900);

  // Found markers: green ring + tick on both panels.
  for (const d of game.diffs) {
    if (!d.found) continue;
    const age = now - (game.foundAt.get(d.id) || now);
    const pop = age < 320 ? 1 + 0.55 * (1 - age / 320) : 1;
    for (const ox of [LEFT_X, RIGHT_X]) {
      const x = ox + d.x, y = PANEL_Y + d.y, r = Math.min(d.r, 34) * pop;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(6,214,160,0.16)'; ctx.fill();
      ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 11, y); ctx.lineTo(x - 3, y + 9); ctx.lineTo(x + 13, y - 10);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    }
  }
  // Hint pulse.
  if (game.hintId && now < game.hintUntil) {
    const d = game.diffs.find((v) => v.id === game.hintId);
    if (d && !d.found) {
      const r = 26 + 16 * (0.5 + 0.5 * Math.sin(now * 0.012));
      for (const ox of [LEFT_X, RIGHT_X]) {
        ctx.beginPath(); ctx.arc(ox + d.x, PANEL_Y + d.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }
  // Wrong-click crosses fade out.
  game.wrongMarks = game.wrongMarks.filter((m) => now - m.born < 650);
  for (const m of game.wrongMarks) {
    ctx.globalAlpha = 1 - (now - m.born) / 650;
    for (const ox of [LEFT_X, RIGHT_X]) {
      const x = ox + m.x, y = PANEL_Y + m.y;
      ctx.beginPath();
      ctx.moveTo(x - 13, y - 13); ctx.lineTo(x + 13, y + 13);
      ctx.moveTo(x + 13, y - 13); ctx.lineTo(x - 13, y + 13);
      ctx.strokeStyle = '#ef476f'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // Keyboard crosshair (solid on the active panel, ghost on the other).
  if (game.cross.visible && game.state === 'playing') {
    for (const [i, ox] of [LEFT_X, RIGHT_X].entries()) {
      const x = ox + game.cross.x, y = PANEL_Y + game.cross.y;
      ctx.globalAlpha = i === game.cross.side ? 1 : 0.4;
      ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 32, y); ctx.lineTo(x - 10, y); ctx.moveTo(x + 10, y); ctx.lineTo(x + 32, y);
      ctx.moveTo(x, y - 32); ctx.lineTo(x, y - 10); ctx.moveTo(x, y + 10); ctx.lineTo(x, y + 32);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  // Particles.
  game.particles = game.particles.filter((p) => now - p.born < p.life);
  for (const p of game.particles) {
    const dt = (now - p.born) / 1000;
    ctx.globalAlpha = 1 - (now - p.born) / p.life;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * dt, p.y + p.vy * dt + 130 * dt * dt, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = p.col; ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawFooter(now) {
  if (now < game.messageUntil && game.message) {
    text(game.message, W / 2, 664, 22, '#ffd166', 'center', 800);
  } else {
    text('Click or tap a difference in either picture · Arrows + Enter · H hint · P pause · M mute',
      W / 2, 664, 18, 'rgba(233,228,255,0.85)', 'center', 600);
  }
  button('hint', `💡 Hint (${game.hints})`, 28, 648, 150, 46);
  button('pause', game.state === 'paused' ? '▶ Resume' : '⏸ Pause', W - 178, 648, 150, 46);
}

function overlayCard(title, lines, btns) {
  ctx.fillStyle = 'rgba(12,9,30,0.62)';
  ctx.fillRect(0, 0, W, H);
  const cw = 620, ch = 330 + btns.length * 66;
  const x = (W - cw) / 2, y = (H - ch) / 2;
  fillRound(x, y, cw, ch, 26, 'rgba(24,19,52,0.96)');
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  roundRectPath(x, y, cw, ch, 26); ctx.stroke();
  text(title, W / 2, y + 58, 44, '#ffd166', 'center', 900);
  lines.forEach((ln, i) => text(ln, W / 2, y + 116 + i * 34, 21, '#f2efff', 'center', 600));
  btns.forEach((b, i) => {
    button(b.id, b.label, W / 2 - 170, y + ch - 66 * (btns.length - i) - 14, 340, 54, i === 0);
  });
}

function draw(now) {
  const { scale, ox, oy } = viewTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#241b4d'); bg.addColorStop(1, '#120e2a');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  buttons.length = 0;

  if (game.state === 'title') {
    // Preview harbour behind the title card.
    if (!game.diffs.length) { game.diffs = differencesForLevel(2); game.level = 2; game.timeLeft = LEVELS[2].seconds; }
    drawPanels(now);
    overlayCard('DUSK HARBOR', [
      'Two harbour pictures. A handful of sneaky changes.',
      'Click or tap every difference before the light runs out.',
      '5 harbours, from First Light to Harbor Night.',
      'Wrong guesses cost 5 seconds. Hints are precious.',
      'Mouse / touch, or arrows + Enter. H = hint, P = pause.',
    ], [{ id: 'start', label: '▶  Start spotting' }]);
    return;
  }

  drawHud(now);
  drawPanels(now);
  drawFooter(now);

  if (game.state === 'paused') {
    overlayCard('Paused', [`Level ${game.level + 1} · ${remaining()} differences remaining`, `Score ${game.score}`],
      [{ id: 'resume', label: '▶  Resume' }, { id: 'restart', label: '↻  Restart run' }]);
  } else if (game.state === 'clear') {
    overlayCard('Harbour cleared! 🎉', [
      `All ${game.diffs.length} differences found`,
      `Time bonus +${game.lastClearBonus} · Mistakes ${game.mistakes}`,
      `Score ${game.score}`,
      `Next: ${LEVELS[game.level + 1].name} — ${LEVELS[game.level + 1].diffs} differences`,
    ], [{ id: 'next', label: '▶  Next harbour' }]);
  } else if (game.state === 'over') {
    overlayCard('The light ran out 🌙', [
      `${remaining()} difference${remaining() === 1 ? '' : 's'} still hiding`,
      `Reached level ${game.level + 1} · Score ${game.score}`,
    ], [{ id: 'restart', label: '↻  Try again' }]);
  } else if (game.state === 'victory') {
    overlayCard('Master spotter! 🏆', [
      'Every harbour, every difference — found.',
      `Final score ${game.score}`,
    ], [{ id: 'restart', label: '↻  Play again' }]);
  }
}

// ---------- input ----------
function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  const { scale, ox, oy } = viewTransform();
  return { x: (px - ox) / scale, y: (py - oy) / scale };
}

function pressButton(id) {
  if (id === 'start' || id === 'restart') startRun();
  else if (id === 'next') { startLevel(game.level + 1); sfx.soundClick(); }
  else if (id === 'hint') useHint();
  else if (id === 'pause') togglePause();
  else if (id === 'resume') togglePause();
}

function togglePause() {
  if (game.state === 'playing') { game.state = 'paused'; announce('Paused'); }
  else if (game.state === 'paused') { game.state = 'playing'; announce('Resumed'); }
}

canvas.addEventListener('pointerdown', (event) => {
  const p = toLogical(event);
  const btn = [...buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { pressButton(btn.id); return; }
  if (game.state !== 'playing') return;
  for (const ox of [LEFT_X, RIGHT_X]) {
    if (p.x >= ox && p.x <= ox + SCENE_W && p.y >= PANEL_Y && p.y <= PANEL_Y + SCENE_H) {
      markAt(p.x - ox, p.y - PANEL_Y);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  const k = event.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) event.preventDefault();
  if (k === 'm' || k === 'M') { sfx.setMuted(!sfx.isMuted()); announce(sfx.isMuted() ? 'Muted' : 'Sound on'); return; }
  if (k === 'p' || k === 'P' || k === 'Escape') { togglePause(); return; }
  if (game.state === 'title' && (k === 'Enter' || k === ' ')) { startRun(); return; }
  if (game.state === 'clear' && (k === 'Enter' || k === ' ')) { startLevel(game.level + 1); return; }
  if ((game.state === 'over' || game.state === 'victory') && (k === 'Enter' || k === ' ')) { startRun(); return; }
  if (game.state !== 'playing') return;
  const step = event.shiftKey ? 34 : 13;
  const move = (dx, dy) => {
    game.cross.visible = true;
    game.cross.x = Math.max(8, Math.min(SCENE_W - 8, game.cross.x + dx));
    game.cross.y = Math.max(8, Math.min(SCENE_H - 8, game.cross.y + dy));
  };
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') move(-step, 0);
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') move(step, 0);
  else if (k === 'ArrowUp' || k === 'w' || k === 'W') move(0, -step);
  else if (k === 'ArrowDown' || k === 's' || k === 'S') move(0, step);
  else if (k === 'Tab') { event.preventDefault(); game.cross.visible = true; game.cross.side = 1 - game.cross.side; }
  else if (k === 'Enter' || k === ' ') { game.cross.visible = true; markAt(game.cross.x, game.cross.y); }
  else if (k === 'h' || k === 'H') useHint();
});

// ---------- screenshot staging (deterministic states for shots.json) ----------
function stageShot() {
  if (shot === 'title') { game.state = 'title'; return; }
  if (shot === 'cover') {
    startLevel(2, false);
    game.score = 725; game.timeLeft = 74; game.hints = 1;
    game.diffs.slice(0, 3).forEach((d) => { d.found = true; game.foundAt.set(d.id, performance.now() - 2000); });
    game.message = `Found: ${game.diffs[2].label}  (+150)`;
    game.messageUntil = performance.now() + 60000;
  } else if (shot === 'play') {
    startLevel(3, false);
    game.score = 1180; game.timeLeft = 58; game.hints = 2;
    game.diffs.slice(0, 2).forEach((d) => { d.found = true; game.foundAt.set(d.id, performance.now() - 2000); });
    const open = game.diffs.find((d) => !d.found);
    game.hintId = open.id; game.hintUntil = performance.now() + 60000;
    game.cross.visible = true; game.cross.x = 392; game.cross.y = 392; game.cross.side = 1;
    game.message = '';
    game.messageUntil = 0;
  } else if (shot === 'clear') {
    startLevel(1, false);
    game.score = 1640; game.timeLeft = 41; game.lastClearBonus = 205;
    game.diffs.forEach((d) => { d.found = true; game.foundAt.set(d.id, performance.now() - 2000); });
    game.message = ''; game.messageUntil = 0;
    game.state = 'clear';
  }
}
stageShot();

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.state === 'playing' && !game.freeze) {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      game.state = 'over';
      sfx.soundGameOver();
      announce('Time up. Game over.');
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small handle for automated playtests.
window.__duskHarbor = { game, startRun, startLevel, markAt, useHint, remaining };
