/* ==========================================================================
   engine.js — ESTADO GLOBAL, ESCENAS, DIBUJO PIXEL/CURVA, BOTE Y PARTÍCULAS
   ========================================================================== */

const canvas = document.getElementById("appCanvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const STATE = {
  lang: "es",
  view: "home",
  modal: null,
  user: null,
  savedAccounts: JSON.parse(localStorage.getItem("jsi_accounts") || "null") || new Array(),
  communityPosts: JSON.parse(localStorage.getItem("jsi_posts") || "null") || new Array(),
  galleryFilter: "recent",
  selectedArt: null,
  toast: { text: "", timer: 0 },

  projectId: null,
  canvasSize: 64,
  customSizeInput: 48,
  scenes: new Array(),
  currentScene: 0,
  currentFrame: 0,

  drawMode: "pixel",
  tool: "brush",
   drawMode: "pixel",
  tool: "brush",
  color: "#ff3b5c",
  hue: 350,
  sat: 100,
  val: 100,
  alpha: 1,
  brushSize: 1,
  mirror: false,
  onionCount: 1,
  playing: false,
  playMode: "all",
  fps: 8,
  lastFrameTime: 0,

  exportScope: "current",
  exportBg: "transparent",
  exportFormat: "png",
  importTargetPx: 64,
  importPreviewCanvas: null,
  importPreviewFrames: null,
  importPreviewJson: null,

  mouse: { x: -100, y: -100, down: false, insideCanvas: false },
  lastPt: null,
  shapeStart: null,
  currentPt: null,
  particles: new Array(),
  uiButtons: new Array()
};
function updateColorFromHSV() {
  const h = STATE.hue;
  const s = STATE.sat / 100;
  const v = STATE.val / 100;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r1 = 0, g1 = 0, b1 = 0;

  if (h < 60) { r1 = c; g1 = x; b1 = 0; }
  else if (h < 120) { r1 = x; g1 = c; b1 = 0; }
  else if (h < 180) { r1 = 0; g1 = c; b1 = x; }
  else if (h < 240) { r1 = 0; g1 = x; b1 = c; }
  else if (h < 300) { r1 = x; g1 = 0; b1 = c; }
  else { r1 = c; g1 = 0; b1 = x; }

  const r = Math.round((r1 + m) * 255);
  const g = Math.round((g1 + m) * 255);
  const b = Math.round((b1 + m) * 255);
  const a = Math.round(STATE.alpha * 100) / 100;

  STATE.color = `rgba(${r}, ${g}, ${b}, ${a})`;
}

function t(key) {
  return (I18N[STATE.lang] && I18N[STATE.lang][key]) || I18N.es[key] || key;
}

function showToast(msg) {
  STATE.toast.text = msg;
  STATE.toast.timer = 150;
}

const CURVE_RES = 512;

function createBlankFrame(size) {
  const p = document.createElement("canvas");
  p.width = size;
  p.height = size;
  p.getContext("2d").imageSmoothingEnabled = false;

  const c = document.createElement("canvas");
  c.width = CURVE_RES;
  c.height = CURVE_RES;
  c.getContext("2d").imageSmoothingEnabled = true;

  return { pixel: p, curve: c, width: size, height: size };
}

function cloneCanvas(src) {
  const copy = createBlankFrame(src.width);
  copy.pixel.getContext("2d").drawImage(src.pixel, 0, 0);
  copy.curve.getContext("2d").drawImage(src.curve, 0, 0);
  return copy;
}

function initNewProject(size) {
  const cleanSize = Math.max(8, Math.min(256, parseInt(size) || 64));
  STATE.canvasSize = cleanSize;
  STATE.projectId = "JSI-" + Math.random().toString(36).substring(2, 8).toUpperCase();

  const firstFrame = createBlankFrame(cleanSize);
  const firstScene = {
    name: "1",
    frames: new Array(firstFrame),
    undo: new Array(),
    redo: new Array()
  };

  STATE.scenes = new Array(firstScene);
  STATE.currentScene = 0;
  STATE.currentFrame = 0;
  STATE.playing = false;
  STATE.modal = null;
  STATE.view = "studio";

  if (typeof canvas !== "undefined") {
    spawnParticles(canvas.width / 2, canvas.height / 2, "#ffe600", 25, "star");
  }
}

function getActiveScene() {
  return STATE.scenes.at(STATE.currentScene);
}

function getActiveFrame() {
  const sc = getActiveScene();
  return sc ? sc.frames.at(STATE.currentFrame) : null;
}

function pushUndo() {
  const sc = getActiveScene();
  const fr = getActiveFrame();
  if (!sc || !fr) return;
  sc.undo.push({ frameIdx: STATE.currentFrame, data: cloneCanvas(fr) });
  if (sc.undo.length > 25) sc.undo.shift();
  sc.redo = new Array();
}

function doUndo() {
  const sc = getActiveScene();
  if (!sc || sc.undo.length === 0) return;
  const last = sc.undo.pop();
  sc.redo.push({ frameIdx: last.frameIdx, data: cloneCanvas(sc.frames.at(last.frameIdx)) });
  sc.frames[last.frameIdx] = last.data;
  STATE.currentFrame = last.frameIdx;
}

function doRedo() {
  const sc = getActiveScene();
  if (!sc || sc.redo.length === 0) return;
  const next = sc.redo.pop();
  sc.undo.push({ frameIdx: next.frameIdx, data: cloneCanvas(sc.frames.at(next.frameIdx)) });
  sc.frames[next.frameIdx] = next.data;
  STATE.currentFrame = next.frameIdx;
}

function plotPoint(frameObj, x, y, color, erase = false) {
  const s = STATE.brushSize;
  const half = Math.floor(s / 2);

  if (STATE.drawMode === "pixel") {
    const pctx = frameObj.pixel.getContext("2d");
    pctx.imageSmoothingEnabled = false;
    const drawPx = (px, py) => {
      const rx = Math.floor(px) - half;
      const ry = Math.floor(py) - half;
      if (erase) pctx.clearRect(rx, ry, s, s);
      else {
        pctx.fillStyle = color;
        pctx.fillRect(rx, ry, s, s);
      }
    };
    drawPx(x, y);
    if (STATE.mirror) drawPx(STATE.canvasSize - 1 - x, y);
  } else {
    const cctx = frameObj.curve.getContext("2d");
    const scale = CURVE_RES / STATE.canvasSize;
    const radius = Math.max(2, (s * scale) * 0.5);
    const drawCurveDot = (cx, cy) => {
      cctx.save();
      if (erase) cctx.globalCompositeOperation = "destination-out";
      cctx.fillStyle = color;
      cctx.beginPath();
      cctx.arc(cx, cy, radius, 0, Math.PI * 2);
      cctx.fill();
      cctx.restore();
    };
    drawCurveDot(x, y);
    if (STATE.mirror) drawCurveDot(CURVE_RES - x, y);
  }
}

function drawStrokeLine(frameObj, x0, y0, x1, y1, color, erase = false, ctrlPt = null) {
  if (STATE.drawMode === "curve") {
    const cctx = frameObj.curve.getContext("2d");
    const scale = CURVE_RES / STATE.canvasSize;
    const drawBezier = (ax, ay, bx, by, cx, cy) => {
      cctx.save();
      if (erase) cctx.globalCompositeOperation = "destination-out";
      cctx.strokeStyle = color;
      cctx.lineWidth = Math.max(2, STATE.brushSize * scale);
      cctx.lineCap = "round";
      cctx.lineJoin = "round";
      cctx.beginPath();
      cctx.moveTo(ax, ay);
      if (cx !== null && cy !== null) {
        cctx.quadraticCurveTo(cx, cy, bx, by);
      } else {
        cctx.lineTo(bx, by);
      }
      cctx.stroke();
      cctx.restore();
    };

    if (ctrlPt) {
      drawBezier(x0, y0, x1, y1, ctrlPt.px, ctrlPt.py);
      if (STATE.mirror) drawBezier(CURVE_RES - x0, y0, CURVE_RES - x1, y1, CURVE_RES - ctrlPt.px, ctrlPt.py);
    } else {
      drawBezier(x0, y0, x1, y1, null, null);
      if (STATE.mirror) drawBezier(CURVE_RES - x0, y0, CURVE_RES - x1, y1, null, null);
    }
    return;
  }

  let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, e2;
  while (true) {
    plotPoint(frameObj, x0, y0, color, erase);
    if (x0 === x1 && y0 === y1) break;
    e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

function floodFill(frameObj, startX, startY, fillHex) {
  const targetCanvas = STATE.drawMode === "curve" ? frameObj.curve : frameObj.pixel;
  const w = targetCanvas.width, h = targetCanvas.height;
  const sx = Math.floor(startX), sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;

  const fctx = targetCanvas.getContext("2d");
  const imgData = fctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const tmp = document.createElement("canvas");
  tmp.width = 1; tmp.height = 1;
  const tctx = tmp.getContext("2d");
  tctx.fillStyle = fillHex;
  tctx.fillRect(0, 0, 1, 1);
  const fc = tctx.getImageData(0, 0, 1, 1).data;

  const idx0 = (sy * w + sx) * 4;
  const tr = data[idx0], tg = data[idx0 + 1], tb = data[idx0 + 2], ta = data[idx0 + 3];
  if (tr === fc[0] && tg === fc[1] && tb === fc[2] && ta === fc[3]) return;

  const stack = new Array(new Array(sx, sy));
  const visited = new Uint8Array(w * h);
  while (stack.length) {
    const pt = stack.pop();
    const cx = pt.at(0), cy = pt.at(1);
    const pos = cy * w + cx;
    if (visited[pos]) continue;
    const i = pos * 4;
    if (data[i] === tr && data[i + 1] === tg && data[i + 2] === tb && data[i + 3] === ta) {
      visited[pos] = 1;
      data[i] = fc[0]; data[i + 1] = fc[1]; data[i + 2] = fc[2]; data[i + 3] = fc.at(3);
      if (cx > 0) stack.push(new Array(cx - 1, cy));
      if (cx < w - 1) stack.push(new Array(cx + 1, cy));
      if (cy > 0) stack.push(new Array(cx, cy - 1));
      if (cy < h - 1) stack.push(new Array(cx, cy + 1));
    }
  }
  fctx.putImageData(imgData, 0, 0);
}

function spawnParticles(x, y, color, count = 6, type = "pixel") {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.8 + Math.random() * 2.8;
    STATE.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.5,
      size: type === "star" ? 4 : (2 + Math.floor(Math.random() * 3)),
      color,
      type,
      life: 22 + Math.floor(Math.random() * 14)
    });
  }
}

function updateAndDrawParticles() {
  for (let i = STATE.particles.length - 1; i >= 0; i--) {
    const p = STATE.particles.at(i);
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.06;
    p.life--;
    if (p.life <= 0) {
      STATE.particles.splice(i, 1);
      continue;
    }
    ctx.fillStyle = p.color;
    const px = Math.round(p.x), py = Math.round(p.y);
    if (p.type === "star") {
      ctx.fillRect(px - p.size, py, p.size * 2 + 1, 2);
      ctx.fillRect(px, py - p.size, 2, p.size * 2 + 1);
    } else if (p.type === "bubble") {
      ctx.strokeStyle = p.color;
      ctx.strokeRect(px, py, p.size + 1, p.size + 1);
    } else {
      ctx.fillRect(px, py, p.size, p.size);
    }
  }/* ==========================================================================
   SISTEMA DE CUENTAS ÚNICAS CON SALT, CONTRASEÑA Y PERSISTENCIA POR CORREO
   ========================================================================== */

function generateUniqueSalt() {
  const arr = new Uint8Array(16);
  window.crypto.getRandomValues(arr);
  return Array.from(arr, b => b.toString(16).padStart(2, "0")).join("");
}

async function hashPasswordWithSalt(password, salt) {
  const enc = new TextEncoder();
  const data = enc.encode(salt + "::" + password);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer), b => b.toString(16).padStart(2, "0")).join("");
}

function getAllUserRecords() {
  return JSON.parse(localStorage.getItem("jsi_users_db") || "{}");
}

function saveUserRecord(record) {
  const db = getAllUserRecords();
  db[record.email.toLowerCase()] = record;
  localStorage.setItem("jsi_users_db", JSON.stringify(db));
}

async function registerOrVerifyAccount(email, artistName, password, provider) {
  const cleanEmail = email.trim().toLowerCase();
  const db = getAllUserRecords();
  const existing = db[cleanEmail];

  if (existing) {
    // La cuenta ya existe: verifica que la contraseña coincida con su salt único
    const checkHash = await hashPasswordWithSalt(password, existing.salt);
    if (checkHash !== existing.passHash) {
      return { ok: false, error: "CONTRASEÑA INCORRECTA PARA ESTE CORREO" };
    }
    // Lee únicamente los datos propios de esta cuenta
    STATE.user = existing;
    localStorage.setItem("jsi_persistent_email", cleanEmail);
    return { ok: true, user: existing, isNew: false };
  } else {
    // Crea una cuenta nueva con salt único vinculado exclusivamente a este correo
    const salt = generateUniqueSalt();
    const passHash = await hashPasswordWithSalt(password, salt);
    const newAccount = {
      id: "USR-" + Date.now().toString(36).toUpperCase(),
      email: cleanEmail,
      name: artistName.trim() || cleanEmail.split("@")[0],
      provider: provider,
      salt: salt,
      passHash: passHash,
      projects: new Array(),
      createdAt: Date.now()
    };
    saveUserRecord(newAccount);

    // Sincronizar con Supabase si está configurado
    if (supabaseClient) {
      await supabaseClient.from("perfiles_jsi").upsert({
        email: newAccount.email,
        nombre: newAccount.name,
        salt: newAccount.salt,
        pass_hash: newAccount.passHash,
        proveedor: newAccount.provider
      });
    }

    STATE.user = newAccount;
    localStorage.setItem("jsi_persistent_email", cleanEmail);
    return { ok: true, user: newAccount, isNew: true };
  }
}

// Restaura la sesión automáticamente al abrir o recargar la página leyendo solo los datos de tu correo
function restorePersistentAccount() {
  const savedEmail = localStorage.getItem("jsi_persistent_email");
  if (!savedEmail) return;
  const db = getAllUserRecords();
  const record = db[savedEmail.toLowerCase()];
  if (record) {
    STATE.user = record;
  }
}
restorePersistentAccount();

}
