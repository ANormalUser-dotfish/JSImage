/* ==========================================================================
   events.js — ARCHIVO COMPLETO Y SINCRONIZADO PARA JSIMAGE
   ========================================================================== */

function triggerDownload(dataUrl, filename) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function getAllFramesList() {
  const sc = getActiveScene();
  if (!sc) return new Array();
  if (STATE.exportScope === "current") return sc.frames;
  return STATE.scenes.flatMap(s => s.frames);
}

function composeFrameWithBg(frameObj) {
  const out = document.createElement("canvas");
  out.width = CURVE_RES;
  out.height = CURVE_RES;
  const octx = out.getContext("2d");

  if (STATE.exportBg === "white") {
    octx.fillStyle = "#ffffff";
    octx.fillRect(0, 0, out.width, out.height);
  } else if (STATE.exportBg === "black") {
    octx.fillStyle = "#000000";
    octx.fillRect(0, 0, out.width, out.height);
  }

  if (frameObj && frameObj.pixel && frameObj.curve) {
    octx.imageSmoothingEnabled = false;
    octx.drawImage(frameObj.pixel, 0, 0, out.width, out.height);
    octx.imageSmoothingEnabled = true;
    octx.drawImage(frameObj.curve, 0, 0, out.width, out.height);
  }
  return out;
}

function executeExport(fmt) {
  STATE.exportFormat = fmt;
  const frames = getAllFramesList();
  const activeFr = getActiveFrame();
  if (!activeFr) return;
  const baseName = (STATE.projectId || "JSImage").toLowerCase();

  if (fmt === "png" || fmt === "jpg" || fmt === "webp") {
    const composed = composeFrameWithBg(activeFr);
    const mime = fmt === "jpg" ? "image/jpeg" : `image/${fmt}`;
    triggerDownload(composed.toDataURL(mime, 0.95), `${baseName}.${fmt}`);
    showToast(t("savedMsg"));
  } else if (fmt === "svg") {
    const composed = composeFrameWithBg(activeFr);
    const dataUrl = composed.toDataURL("image/png");
    const svg = `<svg xmlns="http://w3.org" width="${composed.width}" height="${composed.height}" shape-rendering="crispEdges"><image href="${dataUrl}" width="${composed.width}" height="${composed.height}"/></svg>`;
    const blob = new Blob(new Array(svg), { type: "image/svg+xml" });
    triggerDownload(URL.createObjectURL(blob), `${baseName}.svg`);
    showToast(t("savedMsg"));
  } else if (fmt === "sheet" || fmt === "tileset") {
    const cols = fmt === "tileset" ? Math.ceil(Math.sqrt(frames.length)) : frames.length;
    const rows = Math.ceil(frames.length / cols);
    const sheet = document.createElement("canvas");
    sheet.width = cols * STATE.canvasSize;
    sheet.height = rows * STATE.canvasSize;
    const sctx = sheet.getContext("2d");
    frames.forEach((fr, idx) => {
      const c = idx % cols;
      const r = Math.floor(idx / cols);
      sctx.drawImage(composeFrameWithBg(fr), c * STATE.canvasSize, r * STATE.canvasSize, STATE.canvasSize, STATE.canvasSize);
    });
    triggerDownload(sheet.toDataURL("image/png"), `${baseName}_${fmt}.png`);
    showToast(t("savedMsg"));
  } else if (fmt === "mp4" || fmt === "webm" || fmt === "gif") {
    const recCanvas = document.createElement("canvas");
    recCanvas.width = CURVE_RES;
    recCanvas.height = CURVE_RES;
    const rctx = recCanvas.getContext("2d");
    const stream = recCanvas.captureStream(STATE.fps);
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
    const chunks = new Array();
    recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      triggerDownload(URL.createObjectURL(blob), `${baseName}.${fmt === "mp4" ? "mp4" : "webm"}`);
      showToast(t("savedMsg"));
    };
    recorder.start();
    let idx = 0;
    const interval = setInterval(() => {
      if (idx >= frames.length) {
        clearInterval(interval);
        recorder.stop();
        return;
      }
      rctx.clearRect(0, 0, recCanvas.width, recCanvas.height);
      rctx.drawImage(composeFrameWithBg(frames.at(idx)), 0, 0);
      idx++;
    }, 1000 / STATE.fps);
  } else if (fmt === "json") {
    const payload = {
      app: "JSImage",
      projectId: STATE.projectId,
      canvasSize: STATE.canvasSize,
      fps: STATE.fps,
      scenes: STATE.scenes.map(sc => ({
        name: sc.name,
        pixel: sc.frames.map(f => f.pixel.toDataURL("image/png")),
        curve: sc.frames.map(f => f.curve.toDataURL("image/png"))
      }))
    };
    const blob = new Blob(new Array(JSON.stringify(payload)), { type: "application/json" });
    triggerDownload(URL.createObjectURL(blob), `${baseName}.json`);
    showToast(t("savedMsg"));
  }
}

document.getElementById("fileImageInput").addEventListener("change", e => {
  const file = e.target.files.item(0);
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const target = STATE.importTargetPx;
    const out = createBlankFrame(target);
    const octx = out.pixel.getContext("2d");
    octx.imageSmoothingEnabled = false;
    const scale = Math.min(target / img.width, target / img.height);
    const nw = Math.round(img.width * scale);
    const nh = Math.round(img.height * scale);
    const ox = Math.floor((target - nw) / 2);
    const oy = Math.floor((target - nh) / 2);
    octx.drawImage(img, ox, oy, nw, nh);
    STATE.importPreviewCanvas = out.pixel;
    STATE.importPreviewFrames = new Array(out);
    STATE.importPreviewJson = null;
  };
  img.src = URL.createObjectURL(file);
  e.target.value = "";
});

document.getElementById("fileVideoInput").addEventListener("change", e => {
  const file = e.target.files.item(0);
  if (!file) return;
  const vid = document.createElement("video");
  vid.src = URL.createObjectURL(file);
  vid.muted = true;
  vid.onloadedmetadata = async () => {
    const target = STATE.importTargetPx;
    const extracted = new Array();
    const totalSteps = Math.min(12, Math.max(1, Math.floor(vid.duration * 4)));
    for (let i = 0; i < totalSteps; i++) {
      vid.currentTime = (vid.duration / totalSteps) * i;
      await new Promise(r => { vid.onseeked = r; });
      const out = createBlankFrame(target);
      const octx = out.pixel.getContext("2d");
      const scale = Math.min(target / vid.videoWidth, target / vid.videoHeight);
      const nw = Math.round(vid.videoWidth * scale);
      const nh = Math.round(vid.videoHeight * scale);
      octx.drawImage(vid, Math.floor((target - nw) / 2), Math.floor((target - nh) / 2), nw, nh);
      extracted.push(out);
    }
    STATE.importPreviewCanvas = extracted.at(0).pixel;
    STATE.importPreviewFrames = extracted;
    STATE.importPreviewJson = null;
  };
  e.target.value = "";
});

document.getElementById("fileJsonInput").addEventListener("change", e => {
  const file = e.target.files.item(0);
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const data = JSON.parse(ev.target.result);
      if (data && data.scenes) {
        STATE.importPreviewJson = data;
        const preview = new Image();
        preview.onload = () => {
          const c = document.createElement("canvas");
          c.width = data.canvasSize || 64;
          c.height = data.canvasSize || 64;
          c.getContext("2d").drawImage(preview, 0, 0);
          STATE.importPreviewCanvas = c;
        };
        preview.src = data.scenes.at(0).pixel ? data.scenes.at(0).pixel.at(0) : data.scenes.at(0).frames.at(0);
      }
    } catch (_) {}
  };
  reader.readAsText(file);
  e.target.value = "";
});

function handleButtonClick(btn) {
  spawnParticles(btn.x + btn.w / 2, btn.y + btn.h / 2, "#ffe600", 8, btn.effect || "pixel");
  const id = btn.id;

  if (id === "modal_close") STATE.modal = null;
  else if (id === "btn_lang") {
    const idx = LANGS.indexOf(STATE.lang);
    STATE.lang = LANGS.at((idx + 1) % LANGS.length);
  } else if (id === "btn_home") {
    STATE.view = "home";
    STATE.playing = false;
  } else if (id === "btn_project") {
    if (STATE.projectId) STATE.view = "studio";
  } else if (id === "btn_create_proj") {
    STATE.modal = "sizePicker";
  } else if (id.startsWith("pick_sz_")) {
    const val = id.replace("pick_sz_", "");
    if (val === "dec") STATE.customSizeInput = Math.max(16, STATE.customSizeInput - 16);
    else if (val === "inc") STATE.customSizeInput = Math.min(256, STATE.customSizeInput + 16);
    else STATE.customSizeInput = parseInt(val);
  } else if (id === "confirm_new_proj") {
    initNewProject(STATE.customSizeInput);
  } else if (id === "btn_profile") {
    STATE.modal = "login";
    } else if (id.startsWith("auth_")) {
    const prov = id.replace("auth_", "").toUpperCase();
    const email = prompt(`(${prov}) Ingresa tu correo electrónico único:`);
    if (!email || !email.includes("@")) {
      showToast("CORREO NO VÁLIDO");
      return;
    }

    const db = getAllUserRecords();
    const exists = Boolean(db[email.trim().toLowerCase()]);
    let artistName = "";
    if (!exists) {
      artistName = prompt("Elige tu nombre de artista en JSImage:") || email.split("@")[0];
    }
    const password = prompt(exists ? "Ingresa tu contraseña de esta cuenta:" : "Crea una contraseña única para proteger tu cuenta:");
    if (!password || password.length < 3) {
      showToast("CONTRASEÑA MUY CORTA");
      return;
    }

    registerOrVerifyAccount(email, artistName, password, prov).then(res => {
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      STATE.modal = null;
      showToast((res.isNew ? "CUENTA CREADA: " : "BIENVENIDO: ") + res.user.name);

      if (STATE.projectId) {
        const currentRecord = getAllUserRecords()[res.user.email];
        if (currentRecord && !currentRecord.projects.includes(STATE.projectId)) {
          currentRecord.projects.push(STATE.projectId);
          saveUserRecord(currentRecord);
        }
      }
    });

  } else if (id === "open_acc_list") {
    const email = prompt("Ingresa el correo de tu cuenta existente:");
    if (!email) return;
    const db = getAllUserRecords();
    const record = db[email.trim().toLowerCase()];
    if (!record) {
      showToast("NO EXISTE UNA CUENTA CON ESE CORREO");
      return;
    }
    const password = prompt(`Hola ${record.name}, ingresa tu contraseña:`);
    if (!password) return;

    registerOrVerifyAccount(record.email, record.name, password, record.provider).then(res => {
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      STATE.modal = null;
      showToast("SESIÓN INICIADA: " + res.user.name);
    });

  } else if (id === "do_logout") {
    STATE.user = null;
    localStorage.removeItem("jsi_persistent_email");
    localStorage.removeItem("jsi_active_user");
    STATE.modal = null;
    showToast("SESIÓN CERRADA");
  } else if (id.startsWith("switch_acc")) {
    const idx = parseInt(id.replace("switch_acc", ""));
    if (STATE.savedAccounts && STATE.savedAccounts.at(idx)) {
      STATE.user = STATE.savedAccounts.at(idx);
      STATE.modal = null;
    }
  } else if (id === "mode_pixel") STATE.drawMode = "pixel";
else if (id === "mode_curve") STATE.drawMode = "curve";
else if (id.startsWith("tool_")) STATE.tool = id.replace("tool_", "");
else if (id === "btn_mirror") STATE.mirror = !STATE.mirror;
else if (id === "btn_undo") doUndo();
else if (id === "btn_redo") doRedo();
else if (id === "btn_color_picker") STATE.modal = "color";
else if (id.startsWith("pal_")) {
STATE.color = id.replace("pal_", "");
STATE.modal = null;
} else if (id === "size_dec") STATE.brushSize = Math.max(1, STATE.brushSize - 1);
else if (id === "size_inc") STATE.brushSize = Math.min(16, STATE.brushSize + 1);
else if (id.startsWith("onion_")) STATE.onionCount = parseInt(id.replace("onion_", ""));
else if (id === "add_scene") {
STATE.scenes.push({ name: String(STATE.scenes.length + 1), frames: new Array(createBlankFrame(STATE.canvasSize)), undo: new Array(), redo: new Array() });
STATE.currentScene = STATE.scenes.length - 1;
STATE.currentFrame = 0;
} else if (id.startsWith("sel_scene_")) {
STATE.currentScene = parseInt(id.replace("sel_scene_", ""));
STATE.currentFrame = 0;
} else if (id === "frame_add") {
getActiveScene().frames.push(createBlankFrame(STATE.canvasSize));
STATE.currentFrame = getActiveScene().frames.length - 1;
} else if (id === "frame_dup") {
const sc = getActiveScene();
sc.frames.splice(STATE.currentFrame + 1, 0, cloneCanvas(getActiveFrame()));
STATE.currentFrame++;
} else if (id === "frame_del") {
const sc = getActiveScene();
if (sc.frames.length > 1) {
sc.frames.splice(STATE.currentFrame, 1);
STATE.currentFrame = Math.max(0, STATE.currentFrame - 1);
}
} else if (id.startsWith("sel_frame_")) {
STATE.currentFrame = parseInt(id.replace("sel_frame_", ""));
} else if (id === "btn_play_all") {
STATE.playMode = "all";
STATE.currentScene = 0;
STATE.currentFrame = 0;
STATE.playing = true;
} else if (id === "btn_play_here") {
STATE.playMode = "here";
STATE.playing = true;
} else if (id === "btn_stop") STATE.playing = false;
else if (id === "fps_dec") STATE.fps = Math.max(1, STATE.fps - 1);
else if (id === "fps_inc") STATE.fps = Math.min(30, STATE.fps + 1);
else if (id === "btn_export") STATE.modal = "export";
else if (id === "btn_import") {
STATE.importTargetPx = STATE.canvasSize;
STATE.importPreviewCanvas = null;
STATE.modal = "import";
} else if (id === "exp_scope_curr") STATE.exportScope = "current";
else if (id === "exp_scope_all") STATE.exportScope = "all";
else if (id === "exp_bg_trans") STATE.exportBg = "transparent";
else if (id === "exp_bg_white") STATE.exportBg = "white";
else if (id === "exp_bg_black") STATE.exportBg = "black";
else if (id.startsWith("dl_img_")) executeExport(id.replace("dl_img_", ""));
else if (id.startsWith("dl_vid_")) executeExport(id.replace("dl_vid_", ""));
else if (id === "dl_json_proj") executeExport("json");
else if (id.startsWith("imp_px_")) STATE.importTargetPx = parseInt(id.replace("imp_px_", ""));
else if (id === "trigger_imp_img") document.getElementById("fileImageInput").click();
else if (id === "trigger_imp_vid") document.getElementById("fileVideoInput").click();
else if (id === "trigger_imp_json") document.getElementById("fileJsonInput").click();
else if (id === "apply_imported") {
if (STATE.importPreviewJson) {
const d = STATE.importPreviewJson;
STATE.canvasSize = d.canvasSize || 64;
STATE.scenes = d.scenes.map(sc => ({
name: sc.name,
undo: new Array(), redo: new Array(),
frames: (sc.pixel || sc.frames).map((src, i) => {
const fr = createBlankFrame(STATE.canvasSize);
const imP = new Image();
imP.onload = () => fr.pixel.getContext("2d").drawImage(imP, 0, 0);
imP.src = src;
if (sc.curve && sc.curve.at(i)) {
const imC = new Image();
imC.onload = () => fr.curve.getContext("2d").drawImage(imC, 0, 0);
imC.src = sc.curve.at(i);
}
return fr;
})
}));
STATE.currentScene = 0;
STATE.currentFrame = 0;
} else if (STATE.importPreviewFrames) {
pushUndo();
STATE.canvasSize = STATE.importTargetPx;
getActiveScene().frames = STATE.importPreviewFrames;
STATE.currentFrame = 0;
}
STATE.modal = null;
} else if (id === "btn_cloud_save") {
if (!STATE.user) { showToast(t("needLogin")); STATE.modal = "login"; return; }
localStorage.setItem("jsi_cloud_" + STATE.projectId, JSON.stringify({ id: STATE.projectId, size: STATE.canvasSize }));
showToast(t("savedMsg"));
} else if (id === "btn_publish") {
if (!STATE.user) { showToast(t("needLogin")); STATE.modal = "login"; return; }
const dataUrl = composeFrameWithBg(getActiveFrame()).toDataURL("image/png");
const post = {
id: "ART-" + Date.now(),
title: STATE.projectId,
author: STATE.user.name,
dataUrl,
animated: getActiveScene().frames.length > 1 || STATE.scenes.length > 1,
votes: 1,
views: 1,
comments: new Array()
};
STATE.communityPosts.unshift(post);
localStorage.setItem("jsi_posts", JSON.stringify(STATE.communityPosts));
showToast(t("pubSuccess"));
} else if (id.startsWith("flt_")) STATE.galleryFilter = id.replace("flt_", "");
else if (id.startsWith("open_post_")) {
const pid = id.replace("open_post_", "");
const post = STATE.communityPosts.find(p => p.id === pid);
if (post) {
post.views++;
const im = new Image();
im.src = post.dataUrl;
post.imgObj = im;
STATE.selectedArt = post;
STATE.modal = "viewArt";
}
} else if (id === "vote_post" && STATE.selectedArt) {
STATE.selectedArt.votes++;
localStorage.setItem("jsi_posts", JSON.stringify(STATE.communityPosts));
} else if (id === "comment_post" && STATE.selectedArt) {
const msg = prompt(t("commentPrompt"));
if (msg && msg.trim()) {
STATE.selectedArt.comments.push((STATE.user ? STATE.user.name : "Anon") + ": " + msg.trim());
localStorage.setItem("jsi_posts", JSON.stringify(STATE.communityPosts));
}
}
}
function handleHSVDrag(mx, my, isFirstClick) {
  if (STATE.view !== "studio" || STATE.modal || !STATE.hsvBounds) return false;
  const b = STATE.hsvBounds;

  // Detecta el clic inicial dentro de los límites exactos de cada zona
  if (isFirstClick) {
    if (mx >= b.svX && mx <= b.svX + b.innerW && my >= b.svY && my <= b.svY + b.svH) {
      STATE.activeHSVZone = "sv";
    } else if (mx >= b.svX && mx <= b.svX + b.innerW && my >= b.hueY - 4 && my <= b.hueY + b.hueH + 4) {
      STATE.activeHSVZone = "hue";
    } else if (mx >= b.svX && mx <= b.svX + b.innerW && my >= b.alpY - 4 && my <= b.alpY + b.alpH + 4) {
      STATE.activeHSVZone = "alpha";
    }
  }

  if (!STATE.activeHSVZone) return false;

  // Limita X e Y estrictamente entre 0 y 1 hasta los bordes extremos de la caja
  const clampedX = Math.max(b.svX, Math.min(b.svX + b.innerW, mx));
  const clampedY = Math.max(b.svY, Math.min(b.svY + b.svH, my));

  const normX = (clampedX - b.svX) / b.innerW;
  const normY = (clampedY - b.svY) / b.svH;

  if (STATE.activeHSVZone === "sv") {
    STATE.sat = normX * 100;
    STATE.val = (1 - normY) * 100;
  } else if (STATE.activeHSVZone === "hue") {
    STATE.hue = normX * 360;
  } else if (STATE.activeHSVZone === "alpha") {
    STATE.alpha = normX;
  }

  updateColorFromHSV();
  return true;
}

function getCanvasPixelCoords(mx, my) {
  const area = getCanvasAreaRect();
  if (STATE.drawMode === "curve") {
    return {
      px: ((mx - area.x) / area.w) * CURVE_RES,
      py: ((my - area.y) / area.h) * CURVE_RES
    };
  }
  return {
    px: Math.floor(((mx - area.x) / area.w) * STATE.canvasSize),
    py: Math.floor(((my - area.y) / area.h) * STATE.canvasSize)
  };
}

window.addEventListener("pointermove", e => {
  STATE.mouse.x = e.clientX;
  STATE.mouse.y = e.clientY;
  drawCustomCursor();
});

canvas.addEventListener("mousemove", e => {
  STATE.mouse.x = e.clientX;
  STATE.mouse.y = e.clientY;

  // Si estás arrastrando en el cuadro HSV o en sus barras, actualiza el color al instante
  if (STATE.mouse.down && handleHSVDrag(e.clientX, e.clientY, false)) {
    return;
  }

  if (STATE.mouse.down && STATE.view === "studio" && !STATE.modal) {
    const { px, py } = getCanvasPixelCoords(e.clientX, e.clientY);
    STATE.currentPt = { px, py };

    if (STATE.mouse.insideCanvas && (STATE.tool === "brush" || STATE.tool === "eraser")) {
      const fr = getActiveFrame();
      if (STATE.lastPt) {
        if (STATE.drawMode === "curve") {
          const midX = (STATE.lastPt.px + px) / 2;
          const midY = (STATE.lastPt.py + py) / 2;
          const startX = STATE.midPt ? STATE.midPt.px : STATE.lastPt.px;
          const startY = STATE.midPt ? STATE.midPt.py : STATE.lastPt.py;
          drawStrokeLine(fr, startX, startY, midX, midY, STATE.color, STATE.tool === "eraser", STATE.lastPt);
          STATE.midPt = { px: midX, py: midY };
        } else {
          drawStrokeLine(fr, STATE.lastPt.px, STATE.lastPt.py, px, py, STATE.color, STATE.tool === "eraser");
        }
      }
      STATE.lastPt = { px, py };
      spawnParticles(e.clientX, e.clientY, STATE.tool === "eraser" ? "#cccccc" : STATE.color, 2, STATE.drawMode === "pixel" ? "pixel" : "bubble");
    }
  }
});

canvas.addEventListener("mousedown", e => {
  STATE.mouse.down = true;

  // 1. Primero verifica si el clic cayó dentro del cuadro HSV o sus barras
  if (handleHSVDrag(e.clientX, e.clientY, true)) {
    spawnParticles(e.clientX, e.clientY, STATE.color, 6, "star");
    return;
  }

  // 2. Verifica botones de interfaz
  for (let i = STATE.uiButtons.length - 1; i >= 0; i--) {
    const b = STATE.uiButtons.at(i);
    if (e.clientX >= b.x && e.clientX <= b.x + b.w && e.clientY >= b.y && e.clientY <= b.y + b.h) {
      handleButtonClick(b);
      return;
    }
  }

  // 3. Dibuja sobre el lienzo blanco
  if (STATE.view === "studio" && STATE.mouse.insideCanvas && !STATE.modal) {
    const { px, py } = getCanvasPixelCoords(e.clientX, e.clientY);
    const fr = getActiveFrame();
    if (STATE.tool === "picker") {
      const target = STATE.drawMode === "curve" ? fr.curve : fr.pixel;
      const p = target.getContext("2d").getImageData(Math.floor(px), Math.floor(py), 1, 1).data;
      if (p.at(3) > 0) {
        const hex = new Array(p.at(0), p.at(1), p.at(2)).map(v => v.toString(16).padStart(2, "0")).join("");
        STATE.color = "#" + hex;
      }
      return;
    }
    pushUndo();
    if (STATE.tool === "fill") {
      floodFill(fr, px, py, STATE.color);
      spawnParticles(e.clientX, e.clientY, STATE.color, 14, "star");
    } else if (STATE.tool === "brush" || STATE.tool === "eraser") {
      plotPoint(fr, px, py, STATE.color, STATE.tool === "eraser");
      STATE.lastPt = { px, py };
      STATE.midPt = { px, py };
    } else {
      STATE.shapeStart = { px, py };
      STATE.currentPt = { px, py };
    }
  }
});

canvas.addEventListener("mouseup", e => {
  if (STATE.mouse.down && STATE.shapeStart && STATE.view === "studio") {
    const isPixel = (STATE.drawMode === "pixel");
    const isCurve = (STATE.drawMode === "curve");
    const { px, py } = getCanvasPixelCoords(e.clientX, e.clientY);
    const fr = getActiveFrame();
    const s = STATE.shapeStart;

    if (isPixel === true) {
      if (STATE.tool === "line") {
        drawStrokeLine(fr, s.px, s.py, px, py, STATE.color, false);
      } else if (STATE.tool === "rect") {
        drawStrokeLine(fr, s.px, s.py, px, s.py, STATE.color);
        drawStrokeLine(fr, px, s.py, px, py, STATE.color);
        drawStrokeLine(fr, px, py, s.px, py, STATE.color);
        drawStrokeLine(fr, s.px, py, s.px, s.py, STATE.color);
      } else if (STATE.tool === "circle") {
        const ri = Math.round(Math.hypot(px - s.px, py - s.py));
        for (let a = 0; a < 360; a += 4) {
          const rad = (a * Math.PI) / 180;
          plotPoint(fr, Math.round(s.px + Math.cos(rad) * ri), Math.round(s.py + Math.sin(rad) * ri), STATE.color);
        }
      }
    } else if (isCurve === true) {
      const cctx = fr.curve.getContext("2d");
      const scale = CURVE_RES / STATE.canvasSize;
      cctx.save();
      cctx.strokeStyle = STATE.color;
      cctx.lineWidth = Math.max(2, STATE.brushSize * scale);
      cctx.lineCap = "round";
      cctx.lineJoin = "round";

      if (STATE.tool === "line") {
        cctx.beginPath();
        cctx.moveTo(s.px, s.py);
        cctx.lineTo(px, py);
        cctx.stroke();
        if (STATE.mirror) {
          cctx.beginPath();
          cctx.moveTo(CURVE_RES - s.px, s.py);
          cctx.lineTo(CURVE_RES - px, py);
          cctx.stroke();
        }
      } else if (STATE.tool === "rect") {
        cctx.strokeRect(s.px, s.py, px - s.px, py - s.py);
        if (STATE.mirror) {
          cctx.strokeRect(CURVE_RES - s.px, s.py, -(px - s.px), py - s.py);
        }
      } else if (STATE.tool === "circle") {
        const r = Math.hypot(px - s.px, py - s.py);
        cctx.beginPath();
        cctx.arc(s.px, s.py, r, 0, Math.PI * 2);
        cctx.stroke();
        if (STATE.mirror) {
          cctx.beginPath();
          cctx.arc(CURVE_RES - s.px, s.py, r, 0, Math.PI * 2);
          cctx.stroke();
        }
      }
      cctx.restore();
    }
  }
  STATE.mouse.down = false;
  STATE.activeHSVZone = null;
  STATE.lastPt = null;
  STATE.midPt = null;
  STATE.shapeStart = null;
  STATE.currentPt = null;
});
;
canvas.addEventListener("mouseup", e => {
if (STATE.mouse.down && STATE.shapeStart && STATE.view === "studio") {
const isPixel = (STATE.drawMode === "pixel");
const isCurve = (STATE.drawMode === "curve");
const { px, py } = getCanvasPixelCoords(e.clientX, e.clientY);
const fr = getActiveFrame();
const s = STATE.shapeStart;
if (isPixel === true) {
if (STATE.tool === "line") {
drawStrokeLine(fr, s.px, s.py, px, py, STATE.color, false);
} else if (STATE.tool === "rect") {
drawStrokeLine(fr, s.px, s.py, px, s.py, STATE.color);
drawStrokeLine(fr, px, s.py, px, py, STATE.color);
drawStrokeLine(fr, px, py, s.px, py, STATE.color);
drawStrokeLine(fr, s.px, py, s.px, s.py, STATE.color);
} else if (STATE.tool === "circle") {
const ri = Math.round(Math.hypot(px - s.px, py - s.py));
for (let a = 0; a < 360; a += 4) {
const rad = (a * Math.PI) / 180;
plotPoint(fr, Math.round(s.px + Math.cos(rad) * ri), Math.round(s.py + Math.sin(rad) * ri), STATE.color);
}
}
} else if (isCurve === true) {
const cctx = fr.curve.getContext("2d");
const scale = CURVE_RES / STATE.canvasSize;
cctx.save();
cctx.strokeStyle = STATE.color;
cctx.lineWidth = Math.max(2, STATE.brushSize * scale);
cctx.lineCap = "round";
cctx.lineJoin = "round";
if (STATE.tool === "line") {
cctx.beginPath();
cctx.moveTo(s.px, s.py);
cctx.lineTo(px, py);
cctx.stroke();
if (STATE.mirror) {
cctx.beginPath();
cctx.moveTo(CURVE_RES - s.px, s.py);
cctx.lineTo(CURVE_RES - px, py);
cctx.stroke();
}
} else if (STATE.tool === "rect") {
cctx.strokeRect(s.px, s.py, px - s.px, py - s.py);
if (STATE.mirror) {
cctx.strokeRect(CURVE_RES - s.px, s.py, -(px - s.px), py - s.py);
}
} else if (STATE.tool === "circle") {
const r = Math.hypot(px - s.px, py - s.py);
cctx.beginPath();
cctx.arc(s.px, s.py, r, 0, Math.PI * 2);
cctx.stroke();
if (STATE.mirror) {
cctx.beginPath();
cctx.arc(CURVE_RES - s.px, s.py, r, 0, Math.PI * 2);
cctx.stroke();
}
}
cctx.restore();
}
}
STATE.mouse.down = false;
STATE.lastPt = null;
STATE.midPt = null;
STATE.shapeStart = null;
STATE.currentPt = null;
});
window.addEventListener("keydown", e => {
if (STATE.view !== "studio" || STATE.modal) return;
const k = e.key.toLowerCase();
if (k === "b") STATE.tool = "brush";
else if (k === "e") STATE.tool = "eraser";
else if (k === "g") STATE.tool = "fill";
else if (k === "i") STATE.tool = "picker";
else if (k === "z") doUndo();
else if (k === "y") doRedo();
else if (k === " ") { e.preventDefault(); STATE.playing = !STATE.playing; }
});
function resize() {
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
ctx.imageSmoothingEnabled = false;
}
window.addEventListener("resize", resize);
resize();
(function restoreProjectFromUrl() {
const savedUser = localStorage.getItem("jsi_active_user");
if (savedUser) {
try { STATE.user = JSON.parse(savedUser); } catch {}
}
const params = new URLSearchParams(window.location.search);
const pid = params.get("proyecto");
if (pid) {
const raw = localStorage.getItem("jsi_session_proj" + pid);
if (raw) {
try {
const d = JSON.parse(raw);
STATE.projectId = d.projectId;
STATE.canvasSize = d.canvasSize || 64;
STATE.fps = d.fps || 8;
STATE.scenes = d.scenes.map(sc => ({
name: sc.name,
undo: new Array(),
redo: new Array(),
frames: sc.pixel.map((pxSrc, i) => {
const fr = createBlankFrame(STATE.canvasSize);
const imP = new Image();
imP.onload = () => fr.pixel.getContext("2d").drawImage(imP, 0, 0);
imP.src = pxSrc;
if (sc.curve && sc.curve.at(i)) {
const imC = new Image();
imC.onload = () => fr.curve.getContext("2d").drawImage(imC, 0, 0);
imC.src = sc.curve.at(i);
}
return fr;
})
}));
STATE.view = "studio";
} catch (_) {}
}
}
})();
function loop(now) {
STATE.uiButtons = new Array();
ctx.fillStyle = "#111118";
ctx.fillRect(0, 0, canvas.width, canvas.height);
if (STATE.playing && STATE.view === "studio" && now - STATE.lastFrameTime >= 1000 / STATE.fps) {
STATE.lastFrameTime = now;
const sc = getActiveScene();
if (STATE.currentFrame + 1 < sc.frames.length) {
STATE.currentFrame++;
} else if (STATE.playMode === "all" && STATE.currentScene + 1 < STATE.scenes.length) {
STATE.currentScene++;
STATE.currentFrame = 0;
} else {
if (STATE.playMode === "all") STATE.currentScene = 0;
STATE.currentFrame = 0;
}
}
  drawTopBar();
  if (STATE.view === "home") {
    drawHomeView();
  } else {
    try {
      drawStudioView();
    } catch (err) {
      console.warn("Aviso en editor:", err);
    }
  }

  renderActiveModal();
  updateAndDrawParticles();
  drawCustomCursor();

if (STATE.toast.timer > 0) {
STATE.toast.timer--;
ctx.fillStyle = "#ffe600";
ctx.fillRect(canvas.width / 2 - 150, 54, 300, 28);
ctx.fillStyle = "#111118";
ctx.font = "bold 11px monospace";
ctx.textAlign = "center";
ctx.fillText(STATE.toast.text, canvas.width / 2, 71);
}
renderActiveModal();
  updateAndDrawParticles();

  if (STATE.toast.timer > 0) {
    STATE.toast.timer--;
    ctx.fillStyle = "#ffe600";
    ctx.fillRect(canvas.width / 2 - 150, 54, 300, 28);
    ctx.fillStyle = "#111118";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(STATE.toast.text, canvas.width / 2, 71);
  }

requestAnimationFrame(loop);
}
requestAnimationFrame(loop);