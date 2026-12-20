/* ==========================================================================
   render.js — RENDERIZADO CANVAS (LOGO JSI, INICIO, ESTUDIO Y CURSORES)
   ========================================================================== */

const JSI_GLYPHS = {
  J: ["11111", "00010", "00010", "00010", "10010", "10010", "01100"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"]
};

function drawJSILetters(x, y, scale, color = "#ffffff") {
  const letters = ["J", "S", "I"];
  letters.forEach((ch, li) => {
    const map = JSI_GLYPHS[ch];
    const ox = x + li * (6 * scale);
    ctx.fillStyle = "#000000";
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (map[r][c] === "1") ctx.fillRect(ox + c * scale + 2, y + r * scale + 2, scale, scale);
      }
    }
    ctx.fillStyle = color;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (map[r][c] === "1") ctx.fillRect(ox + c * scale, y + r * scale, scale, scale);
      }
    }
  });
}

function drawBrandLogoAndTitle(x, y) {
  // Logo cuadrado JSI
  ctx.fillStyle = "#1d1d2b";
  ctx.fillRect(x, y, 42, 32);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 42, 32);
  drawJSILetters(x + 6, y + 6, 2, "#ffe600");

  // Título principal: JSI estilo Deltarune + mage en cursiva bien separado
  const jsiX = x + 56;
  drawJSILetters(jsiX, y + 5, 3, "#ffffff");

  ctx.save();
  ctx.font = "italic bold 27px Georgia, 'Times New Roman', cursive";
  ctx.fillStyle = "#ff5c8a";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  // 58px de separación desde el inicio de JSI para que "mage" no choque con la "I"
  ctx.fillText("mage", jsiX + 58, y + 26);
  ctx.restore();
}

function drawPixelCat(x, y, scale = 2) {
  const cat = [
    "010000000010",
    "011000000110",
    "012111111210",
    "011111111110",
    "111311113111",
    "111311113111",
    "111112211111",
    "011111111110",
    "001111111100",
    "000111111000"
  ];
  const palette = { "1": "#f4a261", "2": "#ff8fa3", "3": "#111118" };
  for (let r = 0; r < cat.length; r++) {
    for (let c = 0; c < cat[r].length; c++) {
      const v = cat[r][c];
      if (v !== "0") {
        ctx.fillStyle = palette[v];
        ctx.fillRect(x + c * scale, y + r * scale, scale, scale);
      }
    }
  }
}

function drawPixelHeart(cx, cy, scale = 5) {
  const heart = [
    "01100110",
    "11111111",
    "11111111",
    "11111111",
    "01111110",
    "00111100",
    "00011000"
  ];
  const ox = cx - (4 * scale);
  const oy = cy - (3.5 * scale);
  for (let r = 0; r < heart.length; r++) {
    for (let c = 0; c < heart[r].length; c++) {
      if (heart[r][c] === "1") {
        ctx.fillStyle = (r === 1 && c === 1) ? "#ff9ebb" : "#ff1e42";
        ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
      }
    }
  }
}

function registerBtn(id, x, y, w, h, label, active = false, color = "#262638", textColor = "#ffffff", effect = "pixel") {
  const hover = STATE.mouse.x >= x && STATE.mouse.x <= x + w && STATE.mouse.y >= y && STATE.mouse.y <= y + h;
  ctx.fillStyle = active ? "#ff3b5c" : (hover ? "#383854" : color);
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = active ? "#ffe600" : (hover ? "#ffffff" : "#6c6c8a");
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  if (label) {
    ctx.fillStyle = textColor;
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w / 2, y + h / 2);
  }
  STATE.uiButtons.push({ id, x, y, w, h, effect });
}

function drawTopBar() {
  ctx.fillStyle = "#181824";
  ctx.fillRect(0, 0, canvas.width, 46);
  ctx.fillStyle = "#3a3a52";
  ctx.fillRect(0, 44, canvas.width, 2);

  drawBrandLogoAndTitle(12, 7);

  let rx = canvas.width - 12;

  const profW = 128;
  rx -= profW;
  registerBtn("btn_profile", rx, 7, profW, 32, "", false, "#222234");
  drawPixelCat(rx + 6, 12, 2);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 10px monospace";
  ctx.textAlign = "left";
  ctx.fillText(STATE.user ? STATE.user.name.slice(0, 10) : t("loginHighlight"), rx + 36, 23);

  rx -= 88;
  registerBtn("btn_lang", rx, 7, 82, 32, LANG_NAMES[STATE.lang], false, "#222234", "#72efdd", "star");

  rx -= 74;
  registerBtn("btn_home", rx, 7, 68, 32, "⌂ " + t("homeBtn"), STATE.view === "home");

  if (STATE.projectId) {
    rx -= 118;
    registerBtn("btn_project", rx, 7, 112, 32, t("projectBtn") + ": " + STATE.projectId.slice(4), false, "#222234", "#ffe600");
  }

  if (STATE.view === "studio") {
    rx -= 94;
    registerBtn("btn_export", rx, 7, 88, 32, t("exportBtn"), false, "#2a4d3e", "#80ffdb", "star");
    rx -= 94;
    registerBtn("btn_import", rx, 7, 88, 32, t("importBtn"), false, "#2b3a55", "#90e0ef", "bubble");
  }
}

function drawHomeView() {
  const cx = canvas.width / 2;
  drawPixelHeart(cx, 105, 6);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px monospace";
  ctx.textAlign = "center";
  ctx.fillText(STATE.projectId ? t("hasProj") : t("noProj"), cx, 150);

  registerBtn("btn_create_proj", cx - 105, 168, 210, 36, "+ " + t("createProj"), true, "#ff3b5c", "#ffffff", "star");

  const pad = 20;
  const colW = (canvas.width - pad * 3) / 2;
  const topY = 225;
  const boxH = canvas.height - topY - 20;

  ctx.fillStyle = "#191926";
  ctx.fillRect(pad, topY, colW, boxH);
  ctx.strokeStyle = "#4a4a6a";
  ctx.strokeRect(pad, topY, colW, boxH);

  ctx.fillStyle = "#ffe600";
  ctx.font = "bold 13px monospace";
  ctx.textAlign = "left";
  ctx.fillText("★ " + t("tipsTitle"), pad + 14, topY + 24);

  const tipsArr = t("tips");
  ctx.fillStyle = "#d8d8e8";
  ctx.font = "11px monospace";
  tipsArr.forEach((tip, i) => {
    ctx.fillText(tip, pad + 14, topY + 54 + i * 32, colW - 28);
  });

  const rx = pad * 2 + colW;
  ctx.fillStyle = "#191926";
  ctx.fillRect(rx, topY, colW, boxH);
  ctx.strokeStyle = "#4a4a6a";
  ctx.strokeRect(rx, topY, colW, boxH);

  ctx.fillStyle = "#ff5c8a";
  ctx.font = "bold 13px monospace";
  ctx.fillText("♛ " + t("hallTitle"), rx + 14, topY + 24);

  const fw = Math.floor((colW - 40) / 3);
  registerBtn("flt_recent", rx + 14, topY + 38, fw, 24, t("filterRecent"), STATE.galleryFilter === "recent");
  registerBtn("flt_anim", rx + 20 + fw, topY + 38, fw, 24, t("filterAnim"), STATE.galleryFilter === "anim");
  registerBtn("flt_views", rx + 26 + fw * 2, topY + 38, fw, 24, t("filterViews"), STATE.galleryFilter === "views");

  if (STATE.communityPosts.length === 0) {
    ctx.fillStyle = "#8888a8";
    ctx.font = "11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(t("emptyGallery"), rx + colW / 2, topY + boxH / 2 + 20, colW - 30);
  } else {
    let list = STATE.communityPosts.slice();
    if (STATE.galleryFilter === "anim") list = list.filter(p => p.animated);
    if (STATE.galleryFilter === "views") list.sort((a, b) => b.views - a.views);
    else list.sort((a, b) => b.votes - a.votes);

    list.slice(0, 4).forEach((post, idx) => {
      const py = topY + 74 + idx * 54;
      registerBtn("open_post_" + post.id, rx + 14, py, colW - 28, 46, "", false, "#222234");
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      ctx.font = "bold 11px monospace";
      ctx.fillText(`${post.title} — @${post.author}`, rx + 24, py + 18);
      ctx.fillStyle = "#72efdd";
      ctx.font = "10px monospace";
      ctx.fillText(`♥ ${post.votes}   👁 ${post.views}   💬 ${post.comments.length}`, rx + 24, py + 35);
    });
  }
}

function getCanvasAreaRect() {
  const leftW = 190;
  const rightW = 190;
  const topH = 82;
  const botH = 92;
  const availW = canvas.width - leftW - rightW - 24;
  const availH = canvas.height - topH - botH - 24;
  const size = Math.max(120, Math.min(availW, availH));
  return {
    x: Math.floor(leftW + (availW - size) / 2 + 12),
    y: Math.floor(topH + (availH - size) / 2 + 12),
    w: size,
    h: size
  };
}
function getCanvasAreaRect() {
  const leftW = 190;
  const rightW = 190;
  const topH = 82;
  const botH = 92;
  const availW = canvas.width - leftW - rightW - 24;
  const availH = canvas.height - topH - botH - 24;
  const size = Math.max(120, Math.min(availW, availH));
  return {
    x: Math.floor(leftW + (availW - size) / 2 + 12),
    y: Math.floor(topH + (availH - size) / 2 + 12),
    w: size,
    h: size
  };
}

function drawStudioView() {
  const sc = getActiveScene();
  if (!sc) return;

  // Barra secundaria de escenas y acciones nube
  ctx.fillStyle = "#151520";
  ctx.fillRect(0, 46, canvas.width, 34);
  let sx = 10;
  STATE.scenes.forEach((s, idx) => {
    registerBtn("sel_scene_" + idx, sx, 50, 74, 26, t("sceneLabel") + " " + (idx + 1), idx === STATE.currentScene);
    sx += 78;
  });
  registerBtn("add_scene", sx, 50, 74, 26, t("addScene"), false, "#263849");

  registerBtn("btn_publish", canvas.width - 104, 50, 94, 26, t("publishBtn"), false, "#5a2a4a", "#ffccd5", "star");
  registerBtn("btn_cloud_save", canvas.width - 216, 50, 106, 26, t("cloudSave"), false, "#223843", "#90e0ef", "bubble");

  const sideW = 190;
  const panelH = canvas.height - 172;

  // PANEL IZQUIERDO: Botones expandidos ocupando todo el ancho
  ctx.fillStyle = "#181824";
  ctx.fillRect(0, 80, sideW, panelH);

  const halfW = (sideW - 24) / 2;
  registerBtn("mode_pixel", 8, 88, halfW, 44, t("modePixel"), STATE.drawMode === "pixel");
  registerBtn("mode_curve", 16 + halfW, 88, halfW, 44, t("modeCurve"), STATE.drawMode === "curve");

  const tools = new Array(
    new Array("brush", t("toolBrush"), "pixel"),
    new Array("eraser", t("toolEraser"), "bubble"),
    new Array("fill", t("toolFill"), "star"),
    new Array("picker", t("toolPicker"), "pixel"),
    new Array("line", t("toolLine"), "pixel"),
    new Array("rect", t("toolRect"), "pixel"),
    new Array("circle", t("toolCircle"), "bubble")
  );
  tools.forEach((tl, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const btnW = (i === tools.length - 1 && tools.length % 2 === 1) ? (sideW - 16) : halfW;
    registerBtn("tool_" + tl.at(0), 8 + col * (halfW + 8), 140 + row * 40, btnW, 34, tl.at(1), STATE.tool === tl.at(0), "#262638", "#ffffff", tl.at(2));
  });

  registerBtn("btn_mirror", 8, 306, sideW - 16, 34, t("mirrorBtn") + (STATE.mirror ? ": ON" : ""), STATE.mirror);
  registerBtn("btn_undo", 8, 346, halfW, 34, t("undoBtn"));
  registerBtn("btn_redo", 16 + halfW, 346, halfW, 34, t("redoBtn"));

  // PANEL DERECHO: Pestaña Custom HSV + Opacidad + Controles expandidos
  const rx = canvas.width - sideW;
  ctx.fillStyle = "#181824";
  ctx.fillRect(rx, 80, sideW, panelH);

  const innerW = sideW - 16;
  const svX = rx + 8;
  const svY = 88;
  const svH = 115;

  // 1. Cuadro de referencia HSV (Saturación X / Brillo Y)
  const hueGrad = ctx.createLinearGradient(svX, svY, svX + innerW, svY);
  hueGrad.addColorStop(0, "#ffffff");
  hueGrad.addColorStop(1, `hsl(${STATE.hue}, 100%, 50%)`);
  ctx.fillStyle = hueGrad;
  ctx.fillRect(svX, svY, innerW, svH);

  const valGrad = ctx.createLinearGradient(svX, svY, svX, svY + svH);
  valGrad.addColorStop(0, "rgba(0,0,0,0)");
  valGrad.addColorStop(1, "rgba(0,0,0,1)");
  ctx.fillStyle = valGrad;
  ctx.fillRect(svX, svY, innerW, svH);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.strokeRect(svX, svY, innerW, svH);

  // Mira pixelada de referencia en SV
  const pinX = Math.round(svX + (STATE.sat / 100) * innerW);
  const pinY = Math.round(svY + (1 - STATE.val / 100) * svH);
  ctx.strokeStyle = "#000000";
  ctx.strokeRect(pinX - 5, pinY - 5, 10, 10);
  ctx.strokeStyle = "#ffffff";
  ctx.strokeRect(pinX - 4, pinY - 4, 8, 8);

  // 2. Línea separada: Barra de Matiz (HUE 0-360)
  const hueY = svY + svH + 10;
  const hueH = 18;
  const rainbow = ctx.createLinearGradient(svX, hueY, svX + innerW, hueY);
  rainbow.addColorStop(0.00, "#ff0000");
  rainbow.addColorStop(0.17, "#ffff00");
  rainbow.addColorStop(0.33, "#00ff00");
  rainbow.addColorStop(0.50, "#00ffff");
  rainbow.addColorStop(0.67, "#0000ff");
  rainbow.addColorStop(0.83, "#ff00ff");
  rainbow.addColorStop(1.00, "#ff0000");
  ctx.fillStyle = rainbow;
  ctx.fillRect(svX, hueY, innerW, hueH);
  ctx.strokeStyle = "#ffffff";
  ctx.strokeRect(svX, hueY, innerW, hueH);
  const hueMarkerX = Math.round(svX + (STATE.hue / 360) * innerW);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(hueMarkerX - 2, hueY - 2, 4, hueH + 4);

  // 3. Línea separada: Barra de Opacidad (ALPHA 0-100%)
  const alpY = hueY + hueH + 10;
  const alpH = 18;
  ctx.fillStyle = "#444455";
  ctx.fillRect(svX, alpY, innerW, alpH);
  const alpGrad = ctx.createLinearGradient(svX, alpY, svX + innerW, alpY);
  alpGrad.addColorStop(0, "rgba(255,255,255,0)");
  alpGrad.addColorStop(1, `hsl(${STATE.hue}, ${STATE.sat}%, 50%)`);
  ctx.fillStyle = alpGrad;
  ctx.fillRect(svX, alpY, innerW, alpH);
  ctx.strokeStyle = "#ffffff";
  ctx.strokeRect(svX, alpY, innerW, alpH);
  const alpMarkerX = Math.round(svX + STATE.alpha * innerW);
  ctx.fillStyle = "#ffe600";
  ctx.fillRect(alpMarkerX - 2, alpY - 2, 4, alpH + 4);

  // Muestra activa del color resultante + Lectura HSV
  const prevY = alpY + alpH + 8;
  ctx.fillStyle = STATE.color;
  ctx.fillRect(svX, prevY, innerW, 22);
  ctx.strokeStyle = "#ffffff";
  ctx.strokeRect(svX, prevY, innerW, 22);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 9px monospace";
  ctx.textAlign = "center";
  ctx.fillText(`H:${Math.round(STATE.hue)} S:${Math.round(STATE.sat)}% V:${Math.round(STATE.val)}% A:${Math.round(STATE.alpha * 100)}%`, rx + sideW / 2, prevY + 14);

  // Controles de Grosor y Papel Cebolla ocupando todo el ancho
  const ctrlY = prevY + 32;
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 10px monospace";
  ctx.fillText(`${t("sizeLabel")}: ${STATE.brushSize}PX`, rx + sideW / 2, ctrlY);
  registerBtn("size_dec", svX, ctrlY + 8, halfW, 30, "-");
  registerBtn("size_inc", svX + halfW + 8, ctrlY + 8, halfW, 30, "+");

  const onionY = ctrlY + 52;
  ctx.fillText(`${t("onionBtn")}: ${STATE.onionCount === -1 ? t("onionAll") : STATE.onionCount}`, rx + sideW / 2, onionY);
  const onionOpts = new Array(0, 1, 2, -1);
  const ow = (innerW - 12) / 4;
  onionOpts.forEach((ov, idx) => {
    registerBtn("onion_" + ov, svX + idx * (ow + 4), onionY + 8, ow, 30, ov === -1 ? "ALL" : String(ov), STATE.onionCount === ov);
  });

  // Guardamos las áreas HSV para interacción continua con el mouse
  STATE.hsvBounds = { svX, svY, innerW, svH, hueY, hueH, alpY, alpH };

  // Lienzo blanco central
  const area = getCanvasAreaRect();
  STATE.mouse.insideCanvas = (
    !STATE.modal &&
    STATE.mouse.x >= area.x && STATE.mouse.x <= area.x + area.w &&
    STATE.mouse.y >= area.y && STATE.mouse.y <= area.y + area.h
  );

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(area.x, area.y, area.w, area.h);
  ctx.strokeStyle = "#ffe600";
  ctx.lineWidth = 2;
  ctx.strokeRect(area.x - 2, area.y - 2, area.w + 4, area.h + 4);

  // Papel cebolla
  if (!STATE.playing && STATE.onionCount !== 0 && STATE.currentFrame > 0) {
    const startIdx = STATE.onionCount === -1 ? 0 : Math.max(0, STATE.currentFrame - STATE.onionCount);
    for (let f = startIdx; f < STATE.currentFrame; f++) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sc.frames.at(f).pixel, area.x, area.y, area.w, area.h);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(sc.frames.at(f).curve, area.x, area.y, area.w, area.h);
      ctx.restore();
    }
  }

  // Fotograma activo: Capa Pixel nítida + Capa Curva suave por encima
  const activeFr = getActiveFrame();
  if (activeFr) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(activeFr.pixel, area.x, area.y, area.w, area.h);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(activeFr.curve, area.x, area.y, area.w, area.h);
    ctx.restore();
  }

  // Vista previa explícita: evalúa si está en modo Pixel o Curva antes de dibujar
  if (STATE.mouse.down && STATE.shapeStart && STATE.currentPt && !STATE.modal) {
    const isPixel = (STATE.drawMode === "pixel");
    const isCurve = (STATE.drawMode === "curve");
    const prevFrame = createBlankFrame(STATE.canvasSize);
    const s = STATE.shapeStart;
    const c = STATE.currentPt;

    if (isPixel === true) {
      if (STATE.tool === "line") {
        drawStrokeLine(prevFrame, s.px, s.py, c.px, c.py, STATE.color, false);
      } else if (STATE.tool === "rect") {
        drawStrokeLine(prevFrame, s.px, s.py, c.px, s.py, STATE.color);
        drawStrokeLine(prevFrame, c.px, s.py, c.px, c.py, STATE.color);
        drawStrokeLine(prevFrame, c.px, c.py, s.px, c.py, STATE.color);
        drawStrokeLine(prevFrame, s.px, c.py, s.px, s.py, STATE.color);
      } else if (STATE.tool === "circle") {
        const ri = Math.round(Math.hypot(c.px - s.px, c.py - s.py));
        for (let a = 0; a < 360; a += 4) {
          const rad = (a * Math.PI) / 180;
          plotPoint(prevFrame, Math.round(s.px + Math.cos(rad) * ri), Math.round(s.py + Math.sin(rad) * ri), STATE.color);
        }
      }
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(prevFrame.pixel, area.x, area.y, area.w, area.h);
      ctx.restore();
    } else if (isCurve === true) {
      const cctx = prevFrame.curve.getContext("2d");
      const scale = CURVE_RES / STATE.canvasSize;
      cctx.save();
      cctx.strokeStyle = STATE.color;
      cctx.lineWidth = Math.max(2, STATE.brushSize * scale);
      cctx.lineCap = "round";
      cctx.lineJoin = "round";

      if (STATE.tool === "line") {
        cctx.beginPath();
        cctx.moveTo(s.px, s.py);
        cctx.lineTo(c.px, c.py);
        cctx.stroke();
      } else if (STATE.tool === "rect") {
        cctx.strokeRect(s.px, s.py, c.px - s.px, c.py - s.py);
      } else if (STATE.tool === "circle") {
        const r = Math.hypot(c.px - s.px, c.py - s.py);
        cctx.beginPath();
cctx.arc(s.px, s.py, r, 0, Math.PI * 2);
cctx.stroke();
}
cctx.restore();
ctx.save();
ctx.globalAlpha = 0.85;
ctx.imageSmoothingEnabled = true;
ctx.drawImage(prevFrame.curve, area.x, area.y, area.w, area.h);
ctx.restore();
}
}
// Barra inferior: Línea de tiempo de fotogramas y botones Play / Play Here
const by = canvas.height - 92;
ctx.fillStyle = "#181824";
ctx.fillRect(0, by, canvas.width, 92);
registerBtn("btn_play_all", 10, by + 8, 76, 30, "▶ " + t("playAll"), STATE.playing && STATE.playMode === "all", "#2a4d3e");
registerBtn("btn_play_here", 92, by + 8, 92, 30, "▶ " + t("playHere"), STATE.playing && STATE.playMode === "here", "#2b3a55");
registerBtn("btn_stop", 190, by + 8, 64, 30, "■ " + t("stopBtn"), !STATE.playing);
registerBtn("fps_dec", 270, by + 8, 28, 30, "-");
ctx.fillStyle = "#ffffff";
ctx.textAlign = "center";
ctx.fillText(`${STATE.fps} FPS`, 328, by + 23);
registerBtn("fps_inc", 358, by + 8, 28, 30, "+");
registerBtn("frame_add", canvas.width - 258, by + 8, 80, 30, t("addFrame"));
registerBtn("frame_dup", canvas.width - 172, by + 8, 80, 30, t("dupFrame"));
registerBtn("frame_del", canvas.width - 86, by + 8, 76, 30, t("delFrame"));
// Pestañas de fotogramas
sc.frames.forEach((fr, idx) => {
const fx = 10 + idx * 54;
if (fx + 48 < canvas.width - 10) {
registerBtn("sel_frame_" + idx, fx, by + 44, 48, 40, "", idx === STATE.currentFrame);
ctx.fillStyle = "#ffffff";
ctx.fillRect(fx + 6, by + 48, 36, 32);
ctx.save();
ctx.imageSmoothingEnabled = false;
ctx.drawImage(fr.pixel, fx + 6, by + 48, 36, 32);
ctx.imageSmoothingEnabled = true;
ctx.drawImage(fr.curve, fx + 6, by + 48, 36, 32);
ctx.restore();
}
});
}

const cursorCanvas = document.getElementById("cursorCanvas");
const cCtx = cursorCanvas ? cursorCanvas.getContext("2d") : ctx;

function drawCustomCursor() {
  if (cursorCanvas) {
    if (cursorCanvas.width !== window.innerWidth || cursorCanvas.height !== window.innerHeight) {
      cursorCanvas.width = window.innerWidth;
      cursorCanvas.height = window.innerHeight;
    }
    cCtx.clearRect(0, 0, cursorCanvas.width, cursorCanvas.height);
  }

  const mx = Math.round(STATE.mouse.x);
  const my = Math.round(STATE.mouse.y);
  if (mx < 0 || my < 0) return;

  let touchingWhiteCanvas = false;
  if (STATE.view === "studio" && !STATE.modal) {
    const area = getCanvasAreaRect();
    touchingWhiteCanvas = (
      mx >= area.x && mx <= area.x + area.w &&
      my >= area.y && my <= area.y + area.h
    );
  }

  cCtx.save();
  cCtx.imageSmoothingEnabled = false;

  if (touchingWhiteCanvas) {
    const toolSprites = {
      brush: [
        "00000110",
        "00001221",
        "00012221",
        "00122210",
        "01222100",
        "13321000",
        "13310000",
        "11100000"
      ],
      eraser: [
        "00011110",
        "00133331",
        "01333310",
        "13333100",
        "12231000",
        "12210000",
        "11100000",
        "00000000"
      ],
      fill: [
        "00011000",
        "00122100",
        "01222210",
        "12222221",
        "01222212",
        "00122102",
        "00011002",
        "00000002"
      ],
      picker: [
        "00000111",
        "00001331",
        "00011331",
        "00122110",
        "01221000",
        "12210000",
        "13100000",
        "11000000"
      ],
      line: [
        "00000011",
        "00000121",
        "00001210",
        "00012100",
        "00121000",
        "01210000",
        "12100000",
        "11000000"
      ],
      rect: [
        "11111111",
        "12222221",
        "12000021",
        "12000021",
        "12000021",
        "12222221",
        "11111111",
        "00000000"
      ],
      circle: [
        "00111100",
        "01222210",
        "12000021",
        "12000021",
        "12000021",
        "12000021",
        "01222210",
        "00111100"
      ]
    };

    const sprite = toolSprites[STATE.tool] || toolSprites.brush;
    const offsetY = (STATE.tool === "rect" || STATE.tool === "circle") ? -7 : -14;
    for (let r = 0; r < sprite.length; r++) {
      for (let c = 0; c < sprite[r].length; c++) {
        const v = sprite[r][c];
        if (v === "0") continue;
        cCtx.fillStyle = v === "1" ? "#000000" : (v === "2" ? STATE.color : "#ffffff");
        cCtx.fillRect(mx + c * 2, my + offsetY + r * 2, 2, 2);
      }
    }
  } else {
    const arrow = [
      "1000000",
      "1100000",
      "1210000",
      "1221000",
      "1222100",
      "1222210",
      "1221111",
      "1210000",
      "1100000",
      "1000000"
    ];
    for (let r = 0; r < arrow.length; r++) {
      for (let c = 0; c < arrow[r].length; c++) {
        const v = arrow[r][c];
        if (v === "1") {
          cCtx.fillStyle = "#000000";
          cCtx.fillRect(mx + c * 2, my + r * 2, 2, 2);
        } else if (v === "2") {
          cCtx.fillStyle = "#ffffff";
          cCtx.fillRect(mx + c * 2, my + r * 2, 2, 2);
        }
      }
    }
  }

  cCtx.restore();
}

function applyJSIFavicon() {
  const favCanvas = document.createElement("canvas");
  favCanvas.width = 64;
  favCanvas.height = 64;
  const fctx = favCanvas.getContext("2d");
  fctx.imageSmoothingEnabled = false;

  // Fondo cuadrado oscuro con borde blanco
  fctx.fillStyle = "#1d1d2b";
  fctx.fillRect(0, 0, 64, 64);
  fctx.strokeStyle = "#ffffff";
  fctx.lineWidth = 4;
  fctx.strokeRect(2, 2, 60, 60);

  // Letras JSI estilo Deltarune en amarillo
  const letters = new Array("J", "S", "I");
  const scale = 3;
  const startX = 6;
  const startY = 21;

  letters.forEach((ch, li) => {
    const map = JSI_GLYPHS[ch];
    const ox = startX + li * (6 * scale);

    // Sombra negra
    fctx.fillStyle = "#000000";
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (map[r][c] === "1") {
          fctx.fillRect(ox + c * scale + 2, startY + r * scale + 2, scale, scale);
        }
      }
    }

    // Letra amarilla
    fctx.fillStyle = "#ffe600";
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (map[r][c] === "1") {
          fctx.fillRect(ox + c * scale, startY + r * scale, scale, scale);
        }
      }
    }
  });

  const link = document.getElementById("dynamicFavicon");
  if (link) {
    link.href = favCanvas.toDataURL("image/png");
  }
}

applyJSIFavicon();
