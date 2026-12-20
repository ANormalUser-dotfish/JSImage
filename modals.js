/* ==========================================================================
   modals.js — CUADROS MODALES (TAMAÑO, LOGIN, COLOR CUSTOM, EXPORTAR E IMPORTAR)
   ========================================================================== */

function drawModalOverlay(w, h, title) {
  ctx.fillStyle = "rgba(10, 10, 16, 0.78)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const mx = Math.floor((canvas.width - w) / 2);
  const my = Math.floor((canvas.height - h) / 2);
  ctx.fillStyle = "#1c1c2c";
  ctx.fillRect(mx, my, w, h);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.strokeRect(mx, my, w, h);

  ctx.fillStyle = "#ffe600";
  ctx.font = "bold 13px monospace";
  ctx.textAlign = "left";
  ctx.fillText(title, mx + 14, my + 24);

  registerBtn("modal_close", mx + w - 76, my + 8, 66, 24, t("closeBtn"), false, "#5a2030");
  return { mx, my, w, h };
}

function renderActiveModal() {
  if (!STATE.modal) return;

    if (STATE.modal === "sizePicker") {
    const { mx, my, w } = drawModalOverlay(380, 220, t("chooseSize"));
    const sizes = new Array(16, 32, 64, 128);
    sizes.forEach((sz, i) => {
      registerBtn("pick_sz_" + sz, mx + 20 + i * 86, my + 55, 78, 42, `${sz}x${sz}`, STATE.customSizeInput === sz);
    });
    registerBtn("pick_sz_dec", mx + 20, my + 115, 45, 32, "-16");
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(`${t("customPx")}: ${STATE.customSizeInput}x${STATE.customSizeInput}`, mx + w / 2, my + 135);
    registerBtn("pick_sz_inc", mx + w - 65, my + 115, 45, 32, "+16");

    registerBtn("confirm_new_proj", mx + 70, my + 165, 240, 38, t("confirmStart"), true, "#ff3b5c");
  }

  else if (STATE.modal === "login") {
    const { mx, my, w } = drawModalOverlay(380, 260, t("loginPrompt"));
    if (STATE.user) {
      ctx.fillStyle = "#80ffdb";
      ctx.textAlign = "center";
      ctx.fillText(`${STATE.user.name} (${STATE.user.provider})`, mx + w / 2, my + 90);
      registerBtn("do_logout", mx + 90, my + 130, 200, 38, t("logout"), false, "#5a2030");
    } else {
      registerBtn("auth_google", mx + 40, my + 48, 300, 36, "G  GOOGLE (GRATIS)", false, "#2b3a55");
      registerBtn("auth_github", mx + 40, my + 92, 300, 36, "⌨  GITHUB (GRATIS)", false, "#262638");
      registerBtn("auth_discord", mx + 40, my + 136, 300, 36, "◈  DISCORD (GRATIS)", false, "#362b55");

      ctx.fillStyle = "#cccccc";
      ctx.font = "11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(t("haveAccount"), mx + w / 2 - 45, my + 205);
      registerBtn("open_acc_list", mx + w / 2 + 25, my + 188, 125, 26, t("loginHighlight"), true, "#ffe600", "#111118");
    }
  }

  else if (STATE.modal === "accountList") {
    const { mx, my, w } = drawModalOverlay(360, 240, t("selectAccount"));
    if (STATE.savedAccounts.length === 0) {
      ctx.fillStyle = "#aaaacc";
      ctx.textAlign = "center";
      ctx.fillText("0 ACCOUNTS — USE GOOGLE / GITHUB / DISCORD", mx + w / 2, my + 115);
    } else {
      STATE.savedAccounts.forEach((acc, i) => {
        if (i < 3) {
          registerBtn("switch_acc_" + i, mx + 30, my + 50 + i * 48, 300, 38, `${acc.name} [${acc.provider}]`);
        }
      });
    }
  }

  else if (STATE.modal === "color") {
    const { mx, my } = drawModalOverlay(360, 260, t("colorBtn"));
    const palette = new Array(
      "#000000", "#ffffff", "#ff1e42", "#ff7b00", "#ffe600", "#38b000",
      "#00bbf9", "#4361ee", "#7209b7", "#ff8fa3", "#8d5524", "#adb5bd",
      "#590d22", "#1b4332", "#03045e", "#f72585", "#4cc9f0", "#b5e48c"
    );
    palette.forEach((hex, idx) => {
      const col = idx % 6;
      const row = Math.floor(idx / 6);
      registerBtn("pal_" + hex, mx + 22 + col * 54, my + 48 + row * 44, 46, 36, "", STATE.color === hex, hex);
    });
    ctx.fillStyle = STATE.color;
    ctx.fillRect(mx + 22, my + 190, 316, 42);
    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(mx + 22, my + 190, 316, 42);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText("HEX: " + STATE.color.toUpperCase(), mx + 180, my + 215);
  }

  else if (STATE.modal === "export") {
    const { mx, my } = drawModalOverlay(520, 350, t("exportModalTitle"));
    registerBtn("exp_scope_curr", mx + 16, my + 42, 150, 26, t("scopeCurrent"), STATE.exportScope === "current");
    registerBtn("exp_scope_all", mx + 174, my + 42, 150, 26, t("scopeAll"), STATE.exportScope === "all");

    registerBtn("exp_bg_trans", mx + 16, my + 74, 100, 26, t("bgTrans"), STATE.exportBg === "transparent");
    registerBtn("exp_bg_white", mx + 122, my + 74, 98, 26, t("bgWhite"), STATE.exportBg === "white");
    registerBtn("exp_bg_black", mx + 226, my + 74, 98, 26, t("bgBlack"), STATE.exportBg === "black");

    ctx.fillStyle = "#80ffdb";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "left";
    ctx.fillText(t("secImage"), mx + 16, my + 118);
    new Array("png", "jpg", "svg", "webp").forEach((fmt, i) => {
      registerBtn("dl_img_" + fmt, mx + 16 + i * 78, my + 124, 72, 28, fmt.toUpperCase(), STATE.exportFormat === fmt);
    });

    ctx.fillStyle = "#90e0ef";
    ctx.fillText(t("secVideo"), mx + 16, my + 172);
    new Array("mp4", "webm", "gif", "sheet", "tileset").forEach((fmt, i) => {
      registerBtn("dl_vid_" + fmt, mx + 16 + i * 62, my + 178, 58, 28, fmt.toUpperCase(), STATE.exportFormat === fmt);
    });

    ctx.fillStyle = "#ffe600";
    ctx.fillText(t("secJson"), mx + 16, my + 228);
    registerBtn("dl_json_proj", mx + 16, my + 236, 308, 34, "SAVE TO FILE (JSON)", false, "#3a3018", "#ffe600", "star");

    const prevX = mx + 340, prevY = my + 44, prevS = 160;
    if (STATE.exportBg === "transparent") {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#cccccc" : "#888888";
          ctx.fillRect(prevX + c * 20, prevY + r * 20, 20, 20);
        }
      }
    } else {
      ctx.fillStyle = STATE.exportBg === "white" ? "#ffffff" : "#000000";
      ctx.fillRect(prevX, prevY, prevS, prevS);
    }
     const fr = getActiveFrame();
    if (fr && fr.pixel && fr.curve) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(fr.pixel, prevX, prevY, prevS, prevS);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(fr.curve, prevX, prevY, prevS, prevS);
    }

    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(prevX, prevY, prevS, prevS);
  }

  else if (STATE.modal === "import") {
    const { mx, my } = drawModalOverlay(480, 310, t("importModalTitle"));
    ctx.fillStyle = "#ffe600";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "left";
    ctx.fillText(`${t("importPxLabel")}: ${STATE.importTargetPx}PX`, mx + 18, my + 52);

    const importSizes = new Array(16, 32, 64, 128, 256);
    importSizes.forEach((px, i) => {
      registerBtn("imp_px_" + px, mx + 18 + i * 56, my + 60, 50, 26, px + "PX", STATE.importTargetPx === px);
    });

    registerBtn("trigger_imp_img", mx + 18, my + 102, 270, 34, t("impImgBtn"), false, "#2b3a55");
    registerBtn("trigger_imp_vid", mx + 18, my + 144, 270, 34, t("impVidBtn"), false, "#362b55");
    registerBtn("trigger_imp_json", mx + 18, my + 186, 270, 34, t("impJsonBtn"), false, "#3a3018", "#ffe600");

    const pvX = mx + 305, pvY = my + 60, pvS = 155;
    ctx.fillStyle = "#111118";
    ctx.fillRect(pvX, pvY, pvS, pvS);
    ctx.strokeStyle = "#80ffdb";
    ctx.strokeRect(pvX, pvY, pvS, pvS);
    if (STATE.importPreviewCanvas) {
      ctx.drawImage(STATE.importPreviewCanvas, pvX, pvY, pvS, pvS);
      registerBtn("apply_imported", mx + 18, my + 240, 442, 38, t("applyImport"), true, "#2a4d3e", "#80ffdb", "star");
    }
  }

  else if (STATE.modal === "viewArt" && STATE.selectedArt) {
    const post = STATE.selectedArt;
    const { mx, my } = drawModalOverlay(420, 310, `${post.title} — @${post.author}`);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(mx + 20, my + 45, 160, 160);
    if (post.imgObj) ctx.drawImage(post.imgObj, mx + 20, my + 45, 160, 160);

    registerBtn("vote_post", mx + 200, my + 50, 195, 34, `${t("voteBtn")} (${post.votes})`, true);
    registerBtn("comment_post", mx + 200, my + 94, 195, 34, t("commentPrompt"));

    ctx.fillStyle = "#d8d8e8";
    ctx.font = "10px monospace";
    ctx.textAlign = "left";
    post.comments.slice(-4).forEach((c, i) => {
      ctx.fillText("• " + c, mx + 200, my + 150 + i * 22, 195);
    });
  }
}
