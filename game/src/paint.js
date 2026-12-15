// Procedural harbour painting. Both panels call paintScene with the same
// theme and clock; the right panel also passes the set of difference ids
// whose element must change. Everything is drawn with canvas shapes.
import { SCENE_W, SCENE_H } from './scenes.js';

const THEMES = [
  { sky: ['#ffd9a0', '#ffb4a2', '#cdb4db'], sea: ['#2a9d8f', '#1d6f77'], hill: '#7d6b9e', hill2: '#5d4e7e',
    sun: '#fff3b0', sunCore: '#ffd166', roof: '#bc4749', wall: '#fefae0', wall2: '#faedcd', sail: '#ffffff',
    sailStripe: '#e63946', hull: '#6a4c93', dock: '#8a5a44', dockDark: '#6f4533', night: 0 },
  { sky: ['#aee1f9', '#d8f3dc', '#fefae0'], sea: ['#48cae4', '#0077b6'], hill: '#74a57f', hill2: '#52796f',
    sun: '#fff9c4', sunCore: '#ffe066', roof: '#386641', wall: '#ffffff', wall2: '#fefae0', sail: '#fff8e7',
    sailStripe: '#2a9d8f', hull: '#bc4749', dock: '#9c6644', dockDark: '#7f5539', night: 0 },
  { sky: ['#ffcf87', '#ff9e6d', '#c86b98'], sea: ['#4361ee', '#3a0ca3'], hill: '#6d597a', hill2: '#4a3a5c',
    sun: '#ffe5b4', sunCore: '#ffb703', roof: '#9d0208', wall: '#fff1d6', wall2: '#ffe5c4', sail: '#fff6ec',
    sailStripe: '#fb8500', hull: '#023047', dock: '#7f5539', dockDark: '#5e3f2a', night: 0.25 },
  { sky: ['#5a4a8a', '#9d6bc2', '#f2a65a'], sea: ['#26547c', '#173753'], hill: '#46365e', hill2: '#322549',
    sun: '#ffd6a5', sunCore: '#ff9e5e', roof: '#7f2d3e', wall: '#f4e3c8', wall2: '#ecd9b8', sail: '#f7ead9',
    sailStripe: '#d90429', hull: '#3c2a4d', dock: '#6f4533', dockDark: '#54331f', night: 0.55 },
  { sky: ['#0b1d3a', '#173a5e', '#26547c'], sea: ['#123c5e', '#0a2740'], hill: '#1d3557', hill2: '#14273f',
    sun: '#f4f1de', sunCore: '#e9e4c8', roof: '#5e2b3e', wall: '#d9d2bd', wall2: '#c9c0a5', sail: '#e8e3d3',
    sailStripe: '#457b9d', hull: '#2b2d42', dock: '#54331f', dockDark: '#3d2415', night: 1 },
];

function circle(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
}
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
function box(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function line(c, x1, y1, x2, y2, stroke, w = 3) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function roundBox(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill();
}

export function paintScene(c, ox, oy, themeIndex, changed, t) {
  const th = THEMES[themeIndex % THEMES.length];
  c.save();
  c.translate(ox, oy);
  c.beginPath(); c.roundRect(0, 0, SCENE_W, SCENE_H, 14); c.clip();

  // Sky, stars, sun or moon.
  const sky = c.createLinearGradient(0, 0, 0, 330);
  sky.addColorStop(0, th.sky[0]); sky.addColorStop(0.6, th.sky[1]); sky.addColorStop(1, th.sky[2]);
  box(c, 0, 0, SCENE_W, SCENE_H, th.sky[2]);
  c.fillStyle = sky; c.fillRect(0, 0, SCENE_W, 340);
  if (th.night > 0) {
    for (let i = 0; i < 70; i++) {
      const x = (i * 173 + 41) % SCENE_W;
      const y = (i * 97 + 13) % 240;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.001 + i));
      c.globalAlpha = th.night * tw;
      circle(c, x, y, i % 7 === 0 ? 2.2 : 1.3, '#ffffff');
    }
    c.globalAlpha = 1;
  }
  const sunR = changed.has('sun') ? 21 : 34;
  const glow = c.createRadialGradient(108, 92, 8, 108, 92, 86);
  glow.addColorStop(0, th.sun); glow.addColorStop(1, 'rgba(255,255,255,0)');
  c.globalAlpha = 0.75; circle(c, 108, 92, 86, glow); c.globalAlpha = 1;
  circle(c, 108, 92, sunR, th.sunCore);
  if (th.night > 0.7) { // crescent bite at night
    c.globalAlpha = 0.9; circle(c, 122, 80, sunR * 0.82, th.sky[0]); c.globalAlpha = 1;
  }

  // Clouds (the middle one is a difference) and birds.
  const cloud = (x, y, s, alpha) => {
    c.globalAlpha = alpha;
    const col = th.night > 0.5 ? '#8d99c4' : '#ffffff';
    circle(c, x, y, 24 * s, col); circle(c, x + 30 * s, y + 4 * s, 19 * s, col);
    circle(c, x - 30 * s, y + 6 * s, 17 * s, col); circle(c, x + 4 * s, y - 12 * s, 18 * s, col);
    c.globalAlpha = 1;
  };
  cloud(215, 120, 0.8, 0.85);
  if (!changed.has('cloud')) cloud(300, 66, 1.05, 0.95);
  cloud(492, 52, 0.72, 0.8);
  const bird = (x, y, s) => {
    const flap = Math.sin(t * 0.006 + x) * 3;
    line(c, x - 11 * s, y - flap, x, y, '#2b2d42', 2.6);
    line(c, x, y, x + 11 * s, y - flap, '#2b2d42', 2.6);
  };
  bird(404, 84, 1); bird(436, 104, 0.85);
  if (!changed.has('birds')) bird(462, 78, 0.95);
  bird(356, 140, 0.7);

  // Mountains and the snow cap.
  poly(c, [[-10, 322], [86, 208], [146, 262], [196, 176], [262, 268], [332, 214], [420, 322]], th.hill);
  poly(c, [[300, 322], [392, 238], [452, 282], [520, 226], [590, 322]], th.hill2);
  if (!changed.has('snowcap')) {
    poly(c, [[196, 176], [172, 212], [186, 206], [198, 218], [210, 204], [222, 214]], '#ffffff');
  }
  poly(c, [[86, 208], [70, 232], [84, 226], [96, 236], [104, 230]], 'rgba(255,255,255,0.85)');

  // Sea with a sun path and moving sparkles (identical in both panels).
  const sea = c.createLinearGradient(0, 318, 0, 448);
  sea.addColorStop(0, th.sea[0]); sea.addColorStop(1, th.sea[1]);
  c.fillStyle = sea; c.fillRect(0, 318, SCENE_W, 132);
  c.globalAlpha = 0.35;
  for (let i = 0; i < 9; i++) {
    const y = 330 + i * 13;
    const w = 26 + i * 9 + Math.sin(t * 0.002 + i * 1.7) * 8;
    roundBox(c, 108 - w / 2, y, w, 4, 2, th.sunCore);
  }
  c.globalAlpha = 0.5;
  for (let i = 0; i < 26; i++) {
    const x = (i * 149 + Math.sin(t * 0.0012 + i) * 7 + SCENE_W) % SCENE_W;
    const y = 328 + ((i * 53) % 108);
    roundBox(c, x, y, 16 + (i % 4) * 6, 3, 2, '#ffffff');
  }
  c.globalAlpha = 1;

  paintLighthouse(c, th, changed);
  paintCottages(c, th, changed);
  paintBoats(c, th, changed, t);
  paintDock(c, th, changed, t);

  c.restore();
}

function paintLighthouse(c, th, changed) {
  // Rocks, tower, stripes, lamp room.
  poly(c, [[448, 438], [472, 392], [512, 378], [548, 398], [566, 438]], '#4a4e69');
  poly(c, [[472, 392], [512, 378], [528, 402], [492, 410]], '#5d617f');
  poly(c, [[482, 382], [488, 196], [516, 196], [522, 382]], '#f8f4ec');
  const stripe = changed.has('stripes') ? '#2a9d8f' : '#e63946';
  poly(c, [[486, 252], [518, 252], [519, 288], [485, 288]], stripe);
  poly(c, [[483, 330], [521, 330], [522, 364], [482, 364]], stripe);
  box(c, 497, 300, 11, 16, '#ffd166'); // tower window
  box(c, 484, 186, 36, 10, '#2b2d42');
  const lampCol = changed.has('lamp') ? '#8ecae6' : '#ffd166';
  if (th.night > 0.2 && !changed.has('lamp')) {
    c.globalAlpha = 0.28 * th.night + 0.1;
    poly(c, [[502, 164], [392, 128], [392, 204]], '#ffe9a3');
    c.globalAlpha = 1;
  }
  roundBox(c, 490, 152, 24, 34, 4, lampCol);
  line(c, 502, 152, 502, 186, '#2b2d42', 3);
  poly(c, [[484, 154], [502, 132], [520, 154]], '#2b2d42');
  circle(c, 502, 130, 4, '#2b2d42');
}

function paintCottages(c, th, changed) {
  // Sandy shore the cottages and palm stand on, lapping into the sea.
  poly(c, [[0, 338], [196, 338], [228, 372], [196, 404], [120, 424], [0, 430]], th.night > 0.5 ? '#6b5b73' : '#e9c46a');
  poly(c, [[0, 338], [196, 338], [212, 356], [0, 360]], th.night > 0.5 ? '#3f5a4c' : '#74a57f');
  c.globalAlpha = 0.55;
  for (let i = 0; i < 7; i++) roundBox(c, 18 + i * 27, 398 + (i % 3) * 8, 18, 4, 2, '#ffffff');
  c.globalAlpha = 1;
  // Palm on the left shore.
  line(c, 38, 356, 46, 238, '#7f5539', 9);
  const frond = (ang, len) => {
    const x2 = 46 + Math.cos(ang) * len, y2 = 232 + Math.sin(ang) * len * 0.55;
    c.beginPath(); c.moveTo(46, 232);
    c.quadraticCurveTo(46 + Math.cos(ang) * len * 0.6, 232 + Math.sin(ang) * len * 0.35 - 16, x2, y2);
    c.strokeStyle = '#2d6a4f'; c.lineWidth = 6; c.lineCap = 'round'; c.stroke();
  };
  frond(-2.9, 58); frond(-2.2, 64); frond(-1.5, 56);
  if (!changed.has('palm')) frond(-0.75, 62);
  frond(-0.15, 50);
  circle(c, 42, 240, 6, '#9c6644'); circle(c, 54, 242, 6, '#9c6644');

  // Two cottages; chimney smoke, a lit window and the flag can change.
  box(c, 52, 282, 76, 72, th.wall);
  poly(c, [[44, 284], [90, 244], [136, 284]], th.roof);
  box(c, 118, 246, 13, 26, '#8d6e63');
  if (!changed.has('smoke')) {
    c.globalAlpha = 0.8;
    circle(c, 128, 232, 8, '#f1faee'); circle(c, 138, 218, 11, '#f1faee'); circle(c, 152, 202, 14, '#f1faee');
    c.globalAlpha = 1;
  }
  const winCol = changed.has('window') ? '#3a4452' : '#ffd166';
  roundBox(c, 68, 292, 30, 26, 3, winCol);
  line(c, 83, 292, 83, 318, '#6f4533', 3); line(c, 68, 305, 98, 305, '#6f4533', 3);
  roundBox(c, 104, 308, 17, 46, 7, '#6a4c93');
  circle(c, 117, 332, 2.6, '#ffd166');
  box(c, 128, 300, 58, 54, th.wall2);
  poly(c, [[122, 302], [157, 272], [192, 302]], th.roof);
  roundBox(c, 140, 312, 20, 18, 3, '#ffd166');
  line(c, 150, 312, 150, 330, '#6f4533', 2.5);
  // Flower boxes under the windows.
  box(c, 64, 320, 38, 8, '#bc4749');
  for (let i = 0; i < 5; i++) circle(c, 70 + i * 8, 318, 3.4, ['#ef476f', '#ffd166', '#f78c6b'][i % 3]);

  // Harbour flag on its pole.
  line(c, 150, 352, 150, 214, '#5e3f2a', 5);
  circle(c, 150, 212, 4.5, '#ffd166');
  const flagCol = changed.has('flag') ? '#4361ee' : '#ef476f';
  poly(c, [[150, 218], [188, 232], [150, 248]], flagCol);
  circle(c, 163, 233, 5, '#ffffff');
}

function paintBoats(c, th, changed, t) {
  const bob = Math.sin(t * 0.0016) * 3;
  // Big sailboat.
  c.save(); c.translate(0, bob);
  line(c, 250, 398, 250, 262, '#5e3f2a', 5);
  const sailCol = changed.has('sail') ? '#90e0a8' : th.sail;
  poly(c, [[256, 268], [256, 384], [316, 384]], sailCol);
  poly(c, [[244, 282], [244, 384], [196, 384]], sailCol);
  poly(c, [[256, 322], [288, 384], [256, 384]], th.sailStripe);
  poly(c, [[250, 262], [276, 270], [250, 280]], '#ffd166');
  poly(c, [[188, 392], [324, 392], [302, 420], [212, 420]], th.hull);
  box(c, 188, 388, 136, 8, '#ffd166');
  for (let i = 0; i < 4; i++) circle(c, 224 + i * 24, 404, 5, '#caf0f8');
  c.restore();

  // Little fishing boat with a cabin light.
  c.save(); c.translate(0, Math.sin(t * 0.0016 + 2) * 2.4);
  poly(c, [[348, 404], [438, 404], [422, 428], [364, 428]], '#bc4749');
  box(c, 348, 400, 90, 7, '#fefae0');
  roundBox(c, 378, 368, 34, 34, 4, '#fefae0');
  poly(c, [[374, 370], [395, 352], [416, 370]], '#386641');
  const bw = changed.has('boatwindow') ? '#3a4452' : '#ffd166';
  roundBox(c, 386, 378, 18, 16, 3, bw);
  line(c, 356, 400, 356, 364, '#5e3f2a', 4);
  circle(c, 356, 360, 5, th.night > 0.3 ? '#ffe9a3' : '#f4a261');
  c.restore();

  // Buoy bobbing near the rocks.
  const by = 420 + Math.sin(t * 0.002 + 1) * 3;
  const buoyCol = changed.has('buoy') ? '#4361ee' : '#e63946';
  poly(c, [[456, by + 16], [484, by + 16], [477, by - 8], [463, by - 8]], buoyCol);
  box(c, 460, by + 2, 20, 7, '#ffffff');
  circle(c, 470, by - 13, 5, '#ffd166');
}

function paintDock(c, th, changed, t) {
  // Foreground dock planks and posts.
  box(c, 0, 440, SCENE_W, 80, th.dock);
  for (let x = 0; x < SCENE_W; x += 46) line(c, x, 440, x - 14, 520, th.dockDark, 3);
  line(c, 0, 466, SCENE_W, 466, th.dockDark, 2);
  line(c, 0, 494, SCENE_W, 494, th.dockDark, 2);
  box(c, 0, 436, SCENE_W, 8, th.dockDark);

  // Crates (one can vanish) and a barrel.
  const crate = (x, y, s) => {
    box(c, x, y, s, s, '#c08552');
    c.strokeStyle = '#8a5a33'; c.lineWidth = 3; c.strokeRect(x + 2, y + 2, s - 4, s - 4);
    line(c, x + 3, y + 3, x + s - 3, y + s - 3, '#8a5a33', 2.5);
    line(c, x + s - 3, y + 3, x + 3, y + s - 3, '#8a5a33', 2.5);
  };
  crate(56, 446, 42); crate(100, 458, 34);
  if (!changed.has('crates')) crate(72, 408, 36);
  roundBox(c, 140, 452, 30, 40, 8, '#7f5539');
  line(c, 140, 464, 170, 464, '#54331f', 3); line(c, 140, 480, 170, 480, '#54331f', 3);

  // The dock cat, sitting and watching the boats.
  if (!changed.has('cat')) {
    c.fillStyle = '#343a40';
    c.beginPath(); c.ellipse(212, 484, 17, 13, 0, 0, Math.PI * 2); c.fill();
    circle(c, 226, 468, 11, '#343a40');
    poly(c, [[218, 462], [220, 450], [227, 459]], '#343a40');
    poly(c, [[228, 459], [234, 449], [236, 461]], '#343a40');
    c.beginPath(); c.arc(196, 486, 13, Math.PI * 0.9, Math.PI * 1.9);
    c.strokeStyle = '#343a40'; c.lineWidth = 6; c.stroke();
    circle(c, 230, 467, 1.8, '#ffd166');
  }

  // Two lantern posts; the right-hand lamp can go out.
  const lanternPost = (x, lit) => {
    line(c, x, 500, x, 420, '#343a40', 6);
    if (lit && th.night > 0.15) {
      const g = c.createRadialGradient(x, 408, 4, x, 408, 52);
      g.addColorStop(0, 'rgba(255,214,120,0.85)'); g.addColorStop(1, 'rgba(255,214,120,0)');
      circle(c, x, 408, 52, g);
    }
    roundBox(c, x - 11, 394, 22, 28, 5, lit ? '#ffd166' : '#495057');
    poly(c, [[x - 15, 396], [x, 382], [x + 15, 396]], '#343a40');
  };
  lanternPost(286, true);
  // Difference lantern is centred near (330, 452): a hanging dock lamp.
  line(c, 330, 500, 330, 462, '#343a40', 6);
  const lit = !changed.has('lantern');
  if (lit && th.night > 0.15) {
    const g = c.createRadialGradient(330, 448, 4, 330, 448, 56);
    g.addColorStop(0, 'rgba(255,214,120,0.9)'); g.addColorStop(1, 'rgba(255,214,120,0)');
    circle(c, 330, 448, 56, g);
  }
  roundBox(c, 317, 434, 26, 30, 6, lit ? '#ffd166' : '#495057');
  poly(c, [[313, 436], [330, 420], [347, 436]], '#343a40');

  // Bucket of fish.
  const bucketCol = changed.has('bucket') ? '#ef476f' : '#4361ee';
  poly(c, [[410, 462], [448, 462], [442, 496], [416, 496]], bucketCol);
  box(c, 408, 456, 42, 9, '#ced4da');
  poly(c, [[420, 456], [434, 442], [440, 456]], '#90e0a8');

  // Direction sign; its arrow can flip.
  line(c, 522, 506, 522, 440, '#5e3f2a', 7);
  const dir = changed.has('sign') ? -1 : 1;
  roundBox(c, 486, 446, 72, 30, 6, '#fefae0');
  c.strokeStyle = '#bc4749'; c.lineWidth = 3;
  c.beginPath(); c.roundRect(486, 446, 72, 30, 6); c.stroke();
  const ax = 522 + dir * 18;
  line(c, 522 - dir * 20, 461, ax, 461, '#bc4749', 5);
  poly(c, [[ax, 461], [ax - dir * 12, 452], [ax - dir * 12, 470]], '#bc4749');
}
