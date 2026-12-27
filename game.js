const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W, H, DPR, last = 0, started = false;

// ---------------- UI refs ----------------
const homeNameEl = document.getElementById('homeName');
const awayNameEl = document.getElementById('awayName');
const homeScoreEl = document.getElementById('homeScore');
const awayScoreEl = document.getElementById('awayScore');
const homeCrestEl = document.getElementById('homeCrest');
const awayCrestEl = document.getElementById('awayCrest');
const homePickEl = document.getElementById('homePick');
const awayPickEl = document.getElementById('awayPick');
const teamselEl = document.getElementById('teamsel');
const startBtn = document.getElementById('startBtn');
const menuEl = document.getElementById('menu');
const clockEl = document.getElementById('clock');

// ---------------- Teams (Super League 2025-26) ----------------
const teams = {
  'ΟΣΦΠ': { name: 'Ολυμπιακός',   c1: '#d20e28', c2: '#fff',  code: 'ΟΣΦΠ' },
  'ΠΑΟ':  { name: 'Παναθηναϊκός', c1: '#178d49', c2: '#fff',  code: 'ΠΑΟ'  },
  'ΠΑΟΚ': { name: 'ΠΑΟΚ',         c1: '#111',    c2: '#f1f1f1', code: 'ΠΑΟΚ' },
  'ΑΕΚ':  { name: 'ΑΕΚ',          c1: '#f5c842', c2: '#111',  code: 'ΑΕΚ'  },
  'ΑΡΗΣ': { name: 'Άρης',         c1: '#f0c400', c2: '#111',  code: 'ΑΡΗΣ' },
  'ΠΑΝΑΙΤΩΛΙΚΟΣ': { name: 'Παναιτωλικός', c1: '#17863b', c2: '#f0c91b', code: 'ΠΑΝ' },
  'ΑΣΤΕΡΑΣ': { name: 'Αστέρας Τρίπολης', c1: '#1d1d68', c2: '#f0ae18', code: 'ΑΣΤ' },
  'ΑΤΡΟΜΗΤΟΣ': { name: 'Ατρόμητος', c1: '#2c70bd', c2: '#fff', code: 'ΑΤΡΟΜ' },
  'ΟΦΗ': { name: 'ΟΦΗ', c1: '#111', c2: '#fff', code: 'ΟΦΗ' },
  'ΒΟΛΟΣ': { name: 'Βόλος', c1: '#315da5', c2: '#8cb8df', code: 'ΒΟΛΟΣ' },
  'ΛΑΡΙΣΑ': { name: 'ΑΕ Λάρισα', c1: '#7a2b91', c2: '#d6b12f', code: 'ΛΑΡΙΣΑ' },
  'ΛΕΒΑΔΕΙΑΚΟΣ': { name: 'Λεβαδειακός', c1: '#16863d', c2: '#fff', code: 'ΛΕΒΑΔ' },
  'ΠΑΝΣΕΡΡΑΙΚΟΣ': { name: 'Πανσερραϊκός', c1: '#ef3e36', c2: '#111', code: 'ΠΑΝΣΕΡ' },
  'ΚΗΦΙΣΙΑ': { name: 'Κηφισιά', c1: '#2f55aa', c2: '#fff', code: 'ΚΗΦΙΣ' }
};
const teamCodes = Object.keys(teams);

// ---------------- Crest images (optional) ----------------
const crestImgs = {};
for (const code of teamCodes) {
  const img = new Image();
  img.src = `crests/${code}.png`;
  crestImgs[code] = img;
}

// ---------------- Pitch / world coords (vertical) ----------------
const PW = 1000, PH = 1600;           // virtual pitch size
let scale = 1, ox = 0, oy = 0;        // world -> screen
const PITCH_X = 50, PITCH_W = 900;    // pitch rect in world
const PITCH_Y = 100, PITCH_H = 1400;
const CX = PITCH_X + PITCH_W / 2;     // 500
const CY = PITCH_Y + PITCH_H / 2;     // 800
const GOAL_W = 140;                   // goal width
const GOAL_X = CX - GOAL_W / 2;       // 430
const TOP_GOAL_Y = PITCH_Y;           // 100 (away attacks up)
const BOT_GOAL_Y = PITCH_Y + PITCH_H; // 1500 (home attacks down)

// ---------------- Game state ----------------
let homeCode = 'ΟΣΦΠ', awayCode = 'ΠΑΟ';
let homeScore = 0, awayScore = 0;
let matchTime = 0;                    // seconds (real scaled)
const MATCH_SPEED = 30;               // 1 real sec = 30 match sec
const keys = {};
let players = [];
let ball = { x: CX, y: CY, vx: 0, vy: 0, r: 7, owner: null, z: 0 };
let activePlayer = null;

// ---------------- Resize / fit ----------------
function fit() {
  DPR = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const m = 40;
  scale = Math.min((W - m * 2) / PW, (H - m * 2) / PH);
  ox = (W - PW * scale) / 2;
  oy = (H - PH * scale) / 2;
}
addEventListener('resize', fit);
fit();

function wx(x) { return ox + x * scale; }
function wy(y) { return oy + y * scale; }
function ws(v) { return v * scale; }

// ---------------- Drawing helpers ----------------
function drawCrestEl(el, code, c1, c2) {
  const t = teams[code].code || code;
  const img = crestImgs[code];
  if (img.complete && img.naturalWidth) {
    el.style.backgroundImage = `url('${img.src}')`;
    el.style.backgroundSize = 'cover';
    el.style.backgroundColor = 'transparent';
    el.textContent = '';
    return;
  }
  el.style.backgroundImage = 'none';
  el.style.background = `linear-gradient(180deg, ${c1}, ${shade(c1, -20)})`;
  el.style.color = c2;
  el.textContent = t;
}
function shade(c, p) {
  const n = parseInt(c.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = p > 0 ? 1 - p / 100 : 1 + p / 100;
  const rr = Math.round(r * f), gg = Math.round(g * f), bb = Math.round(b * f);
  return `#${((1 << 24) + (rr << 16) + (gg << 8) + bb).toString(16).slice(1)}`;
}

function drawShield(cx, cy, r, c1, c2, text) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.92, -r * 0.15);
  ctx.arcTo(r, r * 0.25, 0, r * 0.95, r * 0.95);
  ctx.arcTo(-r, r * 0.25, -r * 0.92, -r * 0.15, r * 0.95);
  ctx.lineTo(0, -r);
  ctx.closePath();
  ctx.fillStyle = c1; ctx.fill();
  ctx.strokeStyle = c2; ctx.lineWidth = 2 * scale; ctx.stroke();
  ctx.fillStyle = c2;
  ctx.font = `bold ${r * 0.85}px Arial`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, r * 0.03);
  ctx.restore();
}

function drawStand() {
  // area outside pitch -> stands with crowd
  ctx.fillStyle = '#0b1620';
  ctx.fillRect(0, 0, W, H);
  // crowd palette
  const pal = ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6', '#e67e22', '#ecf0f1', '#7f8c8d'];
  const crowd = (x0, y0, x1, y1) => {
    const stepX = 6 * scale, stepY = 5 * scale;
    for (let yy = y0; yy < y1; yy += stepY) {
      for (let xx = x0; xx < x1; xx += stepX) {
        if (Math.random() > 0.55) continue;
        ctx.fillStyle = pal[Math.floor(Math.random() * pal.length)];
        ctx.globalAlpha = 0.35 + Math.random() * 0.5;
        ctx.fillRect(xx, yy, 3 * scale, 3 * scale);
      }
    }
    ctx.globalAlpha = 1;
  };
  // top stand (above pitch)
  crowd(wx(0), 0, wx(PW), wy(PITCH_Y - 10));
  // bottom stand
  crowd(wx(0), wy(PITCH_Y + PITCH_H + 10), wx(PW), H);
  // left stand
  crowd(0, wy(PITCH_Y), wx(PITCH_X - 10), wy(PITCH_Y + PITCH_H));
  // right stand
  crowd(wx(PITCH_X + PITCH_W + 10), wy(PITCH_Y), W, wy(PITCH_Y + PITCH_H));
}

function drawAdBoards(text) {
  ctx.fillStyle = '#141c24';
  const t = (matchTime * 2) % 22;
  const msg = text[Math.floor(t / 2) % text.length] || 'SUPER LEAGUE 2026';
  const strip = (x, y, w, h, rot) => {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; ctx.strokeRect(0, 0, w, h);
    ctx.fillStyle = '#ffd166'; ctx.font = `bold ${Math.max(10, h * 0.55)}px Arial`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(msg, w / 2, h / 2);
    ctx.restore();
  };
  const bh = 14 * scale;
  strip(wx(0), wy(TOP_GOAL_Y - bh - 4), ws(PW), bh);           // top board
  strip(wx(0), wy(BOT_GOAL_Y + 4), ws(PW), bh);               // bottom board
  strip(wx(PITCH_X - bh - 4), wy(PITCH_Y), bh, ws(PITCH_H), Math.PI / 2); // left
  strip(wx(PITCH_X + PITCH_W + 4), wy(PITCH_Y), bh, ws(PITCH_H), -Math.PI / 2); // right
}

function drawPitch() {
  // grass
  ctx.fillStyle = '#1a6b38';
  ctx.fillRect(wx(PITCH_X), wy(PITCH_Y), ws(PITCH_W), ws(PITCH_H));
  // grass stripes
  for (let i = 0; i <= PITCH_W; i += 28) {
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fillRect(wx(PITCH_X + i), wy(PITCH_Y), ws(2), ws(PITCH_H));
  }
  // lines
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 2.5 * scale;
  ctx.beginPath();
  ctx.rect(wx(PITCH_X), wy(PITCH_Y), ws(PITCH_W), ws(PITCH_H));
  ctx.stroke();
  // center line
  ctx.beginPath();
  ctx.moveTo(wx(CX), wy(PITCH_Y)); ctx.lineTo(wx(CX), wy(BOT_GOAL_Y));
  ctx.stroke();
  // center circle
  ctx.beginPath();
  ctx.arc(wx(CX), wy(CY), ws(100), 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(wx(CX), wy(CY), ws(3), 0, Math.PI * 2);
  ctx.fill();
  // penalty areas
  const pen = (top) => {
    const y = top ? PITCH_Y : BOT_GOAL_Y - 320;
    ctx.strokeRect(wx(PITCH_X + 125), wy(y), ws(650), ws(220));
    // goal area
    ctx.strokeRect(wx(PITCH_X + 300), wy(top ? PITCH_Y : BOT_GOAL_Y - 100), ws(300), ws(100));
    // goal
    ctx.fillStyle = '#fff';
    ctx.fillRect(wx(GOAL_X), wy(top ? PITCH_Y - 6 : PITCH_Y - 6), ws(GOAL_W), ws(12));
    ctx.fillRect(wx(GOAL_X + GOAL_W - 6), wy(top ? PITCH_Y : BOT_GOAL_Y), ws(6), ws(80));
    ctx.fillRect(wx(GOAL_X), wy(top ? PITCH_Y : BOT_GOAL_Y), ws(6), ws(80));
  };
  pen(true);
  pen(false);
  // corners
  const c = 40 * scale;
  [[PITCH_X, PITCH_Y], [PITCH_X + PITCH_W, PITCH_Y], [PITCH_X, BOT_GOAL_Y], [PITCH_X + PITCH_W, BOT_GOAL_Y]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(wx(x), wy(y), c, 0, Math.PI / 2);
    ctx.stroke();
  });
}

// ---------------- Players ----------------
const ROLES = {
  GK: { dy: 0, num: 1 },
  LB: { dy: 0, num: 2 }, CB1: { dy: 0, num: 4 }, CB2: { dy: 0, num: 5 }, RB: { dy: 0, num: 3 },
  LM: { dy: 0, num: 7 }, CM1: { dy: 0, num: 6 }, CM2: { dy: 0, num: 8 }, RM: { dy: 0, num: 11 },
  CF1: { dy: 0, num: 9 }, CF2: { dy: 0, num: 10 }
};

class Player {
  constructor(team, role, x, y, number) {
    this.team = team; this.role = role; this.number = number;
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.homeX = x; this.homeY = y;
    this.stamina = 1; this.sprint = false;
    this.state = 'POS';
  }
  get color() { return teams[this.team].c1; }
  get color2() { return teams[this.team].c2; }
  attackingDir() { return this.team === homeCode ? 1 : -1; } // home -> down (+y)
  enemyGoalY() { return this.team === homeCode ? BOT_GOAL_Y : TOP_GOAL_Y; }
  update(dt) {
    const closest = closestTeamPlayer(this.team);
    const amClosest = closest === this;
    const hasBall = ball.owner === this;
    const teamHasBall = ball.owner && ball.owner.team === this.team;
    const d = dist(this, ball);
    const sprinting = this.sprint && this.stamina > 0;
    const maxSpeed = (this.role === 'GK' ? 1.1 : 1.5) * (sprinting ? 1.55 : 1) * (60 / (dt * 60 || 1));
    // human override for active home player
    let tx = this.homeX, ty = this.homeY;
    if (started && this.team === homeCode && this === activePlayer && !hasBall) {
      const ax = keys.horiz || 0, ay = keys.vert || 0;
      if (Math.abs(ax) > 0.15 || Math.abs(ay) > 0.15) {
        tx = this.x + ax * 600;
        ty = this.y + ay * 600;
      }
    }
    // AI logic
    if (started) {
      if (hasBall) {
        // dribble toward enemy goal, keep ball close
        const dir = this.attackingDir();
        const gx = CX, gy = this.enemyGoalY();
        // curve a bit: aim at goal with lateral offset
        const aimX = CX + (Math.sin(matchTime * 0.5 + this.number) * 120);
        tx = this.x + (aimX - this.x) * 0.35 + (gx - CX) * 0.5;
        ty = this.y + (gy - this.y) * 0.55;
        ball.x = this.x + (this.attackingDir() * 22);
        ball.y = this.y + 14;
        ball.owner = this;
        ball.vx = 0; ball.vy = 0;
        // auto shoot when close to enemy goal
        if (Math.abs(this.y - this.enemyGoalY()) < 260 && Math.random() < 0.0025) kick(this, this.enemyGoalY(), CX, 11);
      } else if (!teamHasBall && amClosest && d < 150) {
        tx = ball.x; ty = ball.y; // chase
      } else if (teamHasBall) {
        // support: shift toward ball laterally but keep formation
        const shift = clamp((ball.x - CX) * 0.45, -260, 260);
        const forward = ball.y - CY;
        tx = this.homeX + shift;
        ty = this.homeY + forward * 0.35 * this.attackingDir();
      } else {
        // defend: formation + slight pressure toward ball side
        const shift = clamp((ball.x - CX) * 0.3, -200, 200);
        tx = this.homeX + shift;
        ty = this.homeY;
      }
    }
    // move
    const dx = tx - this.x, dy = ty - this.y;
    const distT = Math.hypot(dx, dy);
    if (distT > 1.5) {
      this.vx += (dx / distT) * 0.22 * (sprinting ? 1.5 : 1);
      this.vy += (dy / distT) * 0.22 * (sprinting ? 1.5 : 1);
    }
    this.vx *= 0.62; this.vy *= 0.62;
    this.x += this.vx; this.y += this.vy;
    // stamina
    if (sprinting) this.stamina = Math.max(0, this.stamina - 0.004);
    else this.stamina = Math.min(1, this.stamina + 0.002);
    // clamp to pitch
    this.x = clamp(this.x, PITCH_X + 22, PITCH_X + PITCH_W - 22);
    this.y = clamp(this.y, PITCH_Y + 22, BOT_GOAL_Y - 22);
    // ball pickup if close and no owner
    if (!ball.owner && d < 26) {
      ball.owner = this;
    }
  }
  draw() {
    const gk = this.role === 'GK';
    const r = gk ? 10 * scale : 9.5 * scale;
    ctx.save();
    ctx.translate(wx(this.x), wy(this.y));
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 2, r * 0.9, r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    // body / shirt
    ctx.fillStyle = gk ? '#f5b301' : this.color;
    ctx.beginPath(); ctx.arc(0, -1, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = this.color2; ctx.lineWidth = 1.6 * scale; ctx.stroke();
    // number
    ctx.fillStyle = this.color2;
    ctx.font = `bold ${r * 0.85}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(this.number), 0, 0);
    // active ring
    if (this === activePlayer) {
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2 * scale; ctx.beginPath();
      ctx.arc(0, 0, r + 4 * scale, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
}

function initPlayers() {
  players = [];
  const h = homeCode, a = awayCode;
  const hDir = 1; // home attacks down
  const aDir = -1; // away attacks up
  const base = (code, dir, sign) => {
    const gkX = CX;
    const gkY = dir === 1 ? BOT_GOAL_Y - 70 : TOP_GOAL_Y + 70;
    const defs = [160, 320, 680, 840].map(x => ({ x, y: dir === 1 ? BOT_GOAL_Y - 250 : TOP_GOAL_Y + 250 }));
    const mids = [220, 380, 620, 780].map(x => ({ x, y: dir === 1 ? BOT_GOAL_Y - 540 : TOP_GOAL_Y + 540 }));
    const fwds = [340, 660].map(x => ({ x, y: dir === 1 ? BOT_GOAL_Y - 860 : TOP_GOAL_Y + 860 }));
    const arr = [];
    arr.push({ role: 'GK', x: gkX, y: gkY, num: 1 });
    let n = 2;
    defs.forEach(p => arr.push({ role: 'DEF', x: p.x, y: p.y, num: n++ }));
    mids.forEach(p => arr.push({ role: 'MID', x: p.x, y: p.y, num: n++ }));
    fwds.forEach(p => arr.push({ role: 'FWD', x: p.x, y: p.y, num: n++ }));
    return arr.map(p => new Player(code, p.role, p.x, p.y, p.num));
  };
  players = [...base(h, 1, 1), ...base(a, -1, -1)];
  activePlayer = null;
}

function closestTeamPlayer(team) {
  let best = null, bd = 1e9;
  for (const p of players) {
    if (p.team !== team) continue;
    const d = dist(p, ball);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function kick(kicker, gy, gx, speed) {
  const dx = gx - kicker.x, dy = gy - kicker.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.owner = null;
}

function passBall() {
  const carrier = activePlayer;
  if (!carrier || carrier.team !== homeCode || ball.owner !== carrier) return;
  let best = null, bd = 1e9;
  for (const p of players) {
    if (p.team !== homeCode || p === carrier) continue;
    const d = dist(p, ball);
    const ahead = (p.y - carrier.y) * carrier.attackingDir();
    if (d < 420 && ahead > 60 && d < bd) { bd = d; best = p; }
  }
  if (best) kick(carrier, best.y, best.x, 9);
  else kick(carrier, carrier.enemyGoalY(), CX, 9);
}

function shootBall() {
  const carrier = activePlayer;
  if (!carrier || carrier.team !== homeCode || ball.owner !== carrier) return;
  kick(carrier, carrier.enemyGoalY(), CX + (Math.random() - 0.5) * 140, 12);
}

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// ---------------- Ball physics ----------------
function updateBall(dt) {
  if (!ball.owner) {
    ball.x += ball.vx; ball.y += ball.vy;
    ball.vx *= 0.968; ball.vy *= 0.968;
    if (Math.abs(ball.vx) < 0.05) ball.vx = 0;
    if (Math.abs(ball.vy) < 0.05) ball.vy = 0;
  }
  if (Math.abs(ball.vx) < 0.05) ball.vx = 0;
  if (Math.abs(ball.vy) < 0.05) ball.vy = 0;
  // carry with owner dribble offset handled in player.update
  // goals
  if (ball.y <= TOP_GOAL_Y && ball.x >= GOAL_X && ball.x <= GOAL_X + GOAL_W) { goal(1); return; } // home scores (attacks down)
  if (ball.y >= BOT_GOAL_Y && ball.x >= GOAL_X && ball.x <= GOAL_X + GOAL_W) { goal(-1); return; } // away scores
  // wall bounce on goal line outside goal
  if (ball.y <= TOP_GOAL_Y && (ball.x < GOAL_X || ball.x > GOAL_X + GOAL_W)) { ball.y = TOP_GOAL_Y + 1; ball.vy *= -0.6; }
  if (ball.y >= BOT_GOAL_Y && (ball.x < GOAL_X || ball.x > GOAL_X + GOAL_W)) { ball.y = BOT_GOAL_Y - 1; ball.vy *= -0.6; }
  // touchlines
  if (ball.x < PITCH_X + 6) { ball.x = PITCH_X + 6; ball.vx *= -0.7; }
  if (ball.x > PITCH_X + PITCH_W - 6) { ball.x = PITCH_X + PITCH_W - 6; ball.vx *= -0.7; }
  // keep on pitch
  ball.y = clamp(ball.y, PITCH_Y + 4, BOT_GOAL_Y - 4);
  ball.x = clamp(ball.x, PITCH_X + 4, PITCH_X + PITCH_W - 4);
}

function goal(side) {
  if (side === 1) homeScore++; else awayScore++;
  homeScoreEl.textContent = homeScore; awayScoreEl.textContent = awayScore;
  resetMatch();
}

function resetMatch() {
  ball.x = CX; ball.y = CY; ball.vx = 0; ball.vy = 0; ball.owner = null;
  for (const p of players) { p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0; }
  activePlayer = null;
}

function drawBall() {
  ctx.save();
  ctx.translate(wx(ball.x), wy(ball.y));
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(0, 0, ws(ball.r), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#bbb'; ctx.lineWidth = 1.5 * scale; ctx.stroke();
  // simple spin lines
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.moveTo(-ws(ball.r), 0); ctx.lineTo(ws(ball.r), 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -ws(ball.r)); ctx.lineTo(0, ws(ball.r)); ctx.stroke();
  ctx.restore();
}

function drawPlayers() {
  // draw back to front by y
  const ordered = [...players].sort((a, b) => a.y - b.y);
  for (const p of ordered) p.draw();
}

// ---------------- Match clock / loop ----------------
let frame = 0;
function update(dt) {
  if (!started) return;
  matchTime += dt * MATCH_SPEED;
  const m = Math.floor(matchTime / 60), s = Math.floor(matchTime % 60);
  clockEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  // update active player selection (home closest to ball)
  if (ball.owner && ball.owner.team === homeCode) activePlayer = ball.owner;
  else activePlayer = closestTeamPlayer(homeCode);
  for (const p of players) p.update(dt);
  updateBall(dt);
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  drawStand();
  drawAdBoards(['SUPER LEAGUE 2026', 'ΕΛΛΑΔΑ ΠΟΔΟΣΦΑΙΡΟ', 'ΚΥΠΕΛΛΟ ΕΛΛΑΔΟΣ', 'SPORTVIEW']);
  drawPitch();
  drawPlayers();
  drawBall();
}
function loop(ts) {
  if (!last) last = ts;
  const dt = Math.min((ts - last) / 1000, 0.05);
  last = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ---------------- Menu / team select ----------------
let picking = 'home'; // 'home' | 'away'
function renderMenu() {
  teamselEl.innerHTML = '';
  for (const code of teamCodes) {
    const t = teams[code];
    const el = document.createElement('div');
    el.className = 'pick';
    el.dataset.code = code;
    const cd = document.createElement('div');
    cd.className = 'crestdiv';
    drawCrestEl(cd, code, t.c1, t.c2);
    const b = document.createElement('b');
    b.textContent = t.code;
    el.appendChild(cd); el.appendChild(b);
    const sel = (picking === 'home' ? homeCode : awayCode) === code;
    if (sel) el.classList.add('sel');
    el.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      if (picking === 'home') { homeCode = code; picking = 'away'; }
      else { awayCode = code; picking = 'home'; }
      updateMenuLabels();
      renderMenu();
    });
    teamselEl.appendChild(el);
  }
}
function updateMenuLabels() {
  const h = teams[homeCode], a = teams[awayCode];
  homePickEl.textContent = h.code; homePickEl.style.background = `linear-gradient(180deg,${h.c1},${shade(h.c1,-20)})`; homePickEl.style.color = h.c2;
  awayPickEl.textContent = a.code; awayPickEl.style.background = `linear-gradient(180deg,${a.c1},${shade(a.c1,-20)})`; awayPickEl.style.color = a.c2;
  drawCrestEl(homeCrestEl, homeCode, h.c1, h.c2);
  drawCrestEl(awayCrestEl, awayCode, a.c1, a.c2);
  homeNameEl.textContent = h.name; awayNameEl.textContent = a.name;
  const hc = document.getElementById('homeCard'), ac = document.getElementById('awayCard');
  hc.style.background = `linear-gradient(135deg,${h.c1},#161d24)`;
  ac.style.background = `linear-gradient(225deg,${a.c1},#161d24)`;
}
startBtn.addEventListener('pointerdown', (ev) => {
  ev.preventDefault();
  if (homeCode === awayCode) return;
  initPlayers();
  homeScore = 0; awayScore = 0;
  homeScoreEl.textContent = '0'; awayScoreEl.textContent = '0';
  matchTime = 0; started = true;
  menuEl.classList.add('hidden');
});

// ---------------- Controls ----------------
keys.horiz = 0; keys.vert = 0; keys.shoot = false; keys.pass = false; keys.run = false;

function onDir(x, y, down) { keys.horiz = down ? x : (keys.horiz === x ? 0 : keys.horiz); keys.vert = down ? y : (keys.vert === y ? 0 : keys.vert); }

// keyboard
addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') onDir(1, 0, true);
  if (e.key === 'ArrowLeft') onDir(-1, 0, true);
  if (e.key === 'ArrowDown') onDir(0, 1, true);
  if (e.key === 'ArrowUp') onDir(0, -1, true);
  if (e.key === 'Shift') keys.run = true;
  if (e.key === ' ') { keys.shoot = true; shootBall(); }
  if (e.key === 'p' || e.key === 'Π') { keys.pass = true; passBall(); }
});
addEventListener('keyup', e => {
  if (e.key === 'ArrowRight') onDir(1, 0, false);
  if (e.key === 'ArrowLeft') onDir(-1, 0, false);
  if (e.key === 'ArrowDown') onDir(0, 1, false);
  if (e.key === 'ArrowUp') onDir(0, -1, false);
  if (e.key === 'Shift') keys.run = false;
});

// touch dpad
const dpad = document.getElementById('dpad');
function wireDir(el, x, y) {
  const press = () => { onDir(x, y, true); el.classList.add('active'); };
  const release = () => { onDir(x, y, false); el.classList.remove('active'); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); press(); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('lostpointercapture', release);
}
wireDir(document.querySelector('[data-dir="up"]'), 0, -1);
wireDir(document.querySelector('[data-dir="down"]'), 0, 1);
wireDir(document.querySelector('[data-dir="left"]'), -1, 0);
wireDir(document.querySelector('[data-dir="right"]'), 1, 0);

document.getElementById('sprintBtn').addEventListener('pointerdown', e => { e.preventDefault(); keys.run = true; });
document.getElementById('sprintBtn').addEventListener('pointerup', () => keys.run = false);
document.getElementById('sprintBtn').addEventListener('pointercancel', () => keys.run = false);
document.getElementById('sprintBtn').addEventListener('lostpointercapture', () => keys.run = false);

document.getElementById('shootBtn').addEventListener('pointerdown', e => { e.preventDefault(); shootBall(); });
document.getElementById('passBtn').addEventListener('pointerdown', e => { e.preventDefault(); passBall(); });

// apply sprint to active player each frame (read keys.run)
const origUpdate = Player.prototype.update;
Player.prototype.update = function(dt) {
  this.sprint = keys.run && (this === activePlayer);
  origUpdate.call(this, dt);
};

updateMenuLabels();
renderMenu();
menuEl.classList.remove('hidden');
