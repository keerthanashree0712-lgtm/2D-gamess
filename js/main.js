(function () {
  const CFG = window.SEXTANT_CONFIG;
  const playArea = document.getElementById("playArea");
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // HUD & overlays
  const menuOverlay = document.getElementById("menuOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const guideOverlay = document.getElementById("guideOverlay");

  const scoreValue = document.getElementById("scoreValue");
  const streakValue = document.getElementById("streakValue");
  const angleValue = document.getElementById("angleValue");
  const panelAngleValue = document.getElementById("panelAngleValue");
  const fixValue = document.getElementById("fixValue");
  const livesDisplay = document.getElementById("livesDisplay");
  const energyValue = document.getElementById("energyValue");
  const energyBar = document.getElementById("energyBar");
  const tempValue = document.getElementById("tempValue");
  const tempBar = document.getElementById("tempBar");
  const menuBestValue = document.getElementById("menuBestValue");
  const targetNameValue = document.getElementById("targetNameValue");
  const statusValue = document.getElementById("statusValue");
  const levelValue = document.getElementById("levelValue");
  const timerValue = document.getElementById("timerValue");
  const progressValue = document.getElementById("progressValue");

  const finalScoreValue = document.getElementById("finalScoreValue");
  const finalBestValue = document.getElementById("finalBestValue");
  const finalFixesValue = document.getElementById("finalFixesValue");
  const finalStreakValue = document.getElementById("finalStreakValue");

  // Buttons & controls
  const startBtn = document.getElementById("startBtn");
  const restartBtn = document.getElementById("restartBtn");
  const lockBtn = document.getElementById("lockBtn");
  const muteBtn = document.getElementById("muteBtn");
  const muteIcon = document.getElementById("muteIcon");

  const navStartBtn = document.getElementById("navStartBtn");
  const navRestartBtn = document.getElementById("navRestartBtn");
  const navGuideBtn = document.getElementById("navGuideBtn");
  const closeGuideBtn = document.getElementById("closeGuideBtn");

  const angleSlider = document.getElementById("angleSlider");
  const panelMirrorValue = document.getElementById("panelMirrorValue");
  const mirrorSlider = document.getElementById("mirrorSlider");
  const mirrorLeftBtn = document.getElementById("mirrorLeftBtn");
  const mirrorFineLeftBtn = document.getElementById("mirrorFineLeftBtn");
  const mirrorZeroBtn = document.getElementById("mirrorZeroBtn");
  const mirrorRightBtn = document.getElementById("mirrorRightBtn");
  const nudgeDownBtn = document.getElementById("nudgeDownBtn");
  const nudgeFineDownBtn = document.getElementById("nudgeFineDownBtn");
  const nudgeFineUpBtn = document.getElementById("nudgeFineUpBtn");
  const nudgeUpBtn = document.getElementById("nudgeUpBtn");

  let viewWidth = 800;
  let viewHeight = 600;
  let lastFrameTime = performance.now();
  let guideOpen = false;

  function resizeCanvas() {
    const rect = playArea.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewWidth = Math.max(200, Math.round(rect.width));
    viewHeight = Math.max(200, Math.round(rect.height));
    canvas.width = Math.round(viewWidth * dpr);
    canvas.height = Math.round(viewHeight * dpr);
    canvas.style.width = `${viewWidth}px`;
    canvas.style.height = `${viewHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = window.SextantState.get();
    s.viewW = viewWidth;
    s.viewH = viewHeight;
  }

  function syncLivesUI(lives) {
    livesDisplay.innerHTML = "";
    for (let i = 0; i < CFG.MAX_LIVES; i++) {
      const pip = document.createElement("span");
      pip.className = "filament-pip" + (i >= lives ? " dim" : "");
      livesDisplay.appendChild(pip);
    }
  }

  function syncUI() {
    const s = window.SextantState.get();
    scoreValue.textContent = s.score;
    streakValue.textContent = s.streak;
    fixValue.textContent = s.fixes;
    menuBestValue.textContent = s.bestScore;
    targetNameValue.textContent = s.star.name;
    levelValue.textContent = s.level === 1 ? "1 — Calm Lanes" : `${s.level} — Active Lab`;

    const angleText = `${s.currentArmAngle.toFixed(1)}°`;
    angleValue.textContent = angleText;
    panelAngleValue.textContent = angleText;
    angleSlider.value = s.targetArmAngle.toFixed(1);

    const mirrorText = `${s.currentMirrorAngle >= 0 ? "+" : ""}${s.currentMirrorAngle.toFixed(1)}°`;
    panelMirrorValue.textContent = mirrorText;
    mirrorSlider.value = s.targetMirrorAngle.toFixed(1);

    if (livesDisplay.childElementCount !== CFG.MAX_LIVES) {
      syncLivesUI(s.lives);
    } else {
      Array.from(livesDisplay.children).forEach((el, idx) => {
        el.classList.toggle("dim", idx >= s.lives);
      });
    }

    const isMenu = s.mode === "menu";
    const isPlaying = s.mode === "playing";
    const isOver = s.mode === "gameover";

    statusValue.textContent = guideOpen
      ? "Guide Open"
      : isPlaying
        ? "Tracking"
        : isOver
          ? "Log Complete"
          : "Standby";

    lockBtn.disabled = !isPlaying || guideOpen;
    lockBtn.style.opacity = isPlaying && !guideOpen ? "1" : "0.5";

    menuOverlay.classList.toggle("hidden", !isMenu || guideOpen);
    gameOverOverlay.classList.toggle("hidden", !isOver || guideOpen);
    guideOverlay.classList.toggle("hidden", !guideOpen);

    navStartBtn.classList.toggle("active", !guideOpen);
    navGuideBtn.classList.toggle("active", guideOpen);

    if (isOver) {
      finalScoreValue.textContent = s.score;
      finalBestValue.textContent = s.bestScore;
      finalFixesValue.textContent = s.fixes;
      finalStreakValue.textContent = s.bestStreak;
    }
  }

  function handleLock() {
    if (guideOpen) return;
    window.SextantState.attemptLock(viewWidth, viewHeight);
    syncUI();
  }

  function beginGame() {
    guideOpen = false;
    window.SextantAudio.unlock();
    window.SextantAudio.playStart();
    window.SextantState.startNewGame();
    syncUI();
  }

  function nudgeAngle(delta) {
    const s = window.SextantState.get();
    window.SextantAudio.unlock();
    window.SextantState.setTargetArmAngle(s.targetArmAngle + delta);
    syncUI();
  }

  function frame(now) {
    const rawDt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (!guideOpen) {
      window.SextantInput.update(dt);
    }
    window.SextantState.update(dt);
    window.SextantRenderer.render(ctx, viewWidth, viewHeight, window.SextantState.get());

    const s = window.SextantState.get();
    scoreValue.textContent = s.score;
    menuBestValue.textContent = s.bestScore;
    const angleText = `${s.currentArmAngle.toFixed(1)}°`;
    angleValue.textContent = angleText;
    panelAngleValue.textContent = angleText;
    if (document.activeElement !== angleSlider) {
      angleSlider.value = s.targetArmAngle.toFixed(1);
    }
    const mirrorText = `${s.currentMirrorAngle >= 0 ? "+" : ""}${s.currentMirrorAngle.toFixed(1)}°`;
    panelMirrorValue.textContent = mirrorText;
    if (document.activeElement !== mirrorSlider) {
      mirrorSlider.value = s.targetMirrorAngle.toFixed(1);
    }

    const energyPct = Math.round(s.energy);
    energyValue.textContent = `${energyPct}%`;
    energyBar.style.width = `${energyPct}%`;
    energyBar.classList.toggle("low", energyPct <= 20);

    const tempPct = Math.round(s.systemTemp);
    tempValue.textContent = s.overheatAlert ? `${tempPct}% !` : `${tempPct}%`;
    tempBar.style.width = `${tempPct}%`;
    tempBar.classList.toggle("hot", s.overheatAlert);

    timerValue.textContent = `${s.fixTimer.toFixed(1)}s`;
    timerValue.style.color = s.fixTimer <= 4 && s.mode === "playing" ? "#ff6b4a" : "";

    const levelFixes = s.fixes % 3;
    progressValue.textContent = `${levelFixes} / 3 to Level ${s.level + 1}`;

    requestAnimationFrame(frame);
  }

  // Bind UI events
  startBtn.addEventListener("click", beginGame);
  restartBtn.addEventListener("click", beginGame);
  navRestartBtn.addEventListener("click", beginGame);
  lockBtn.addEventListener("click", handleLock);

  navStartBtn.addEventListener("click", () => {
    guideOpen = false;
    syncUI();
  });
  navGuideBtn.addEventListener("click", () => {
    guideOpen = true;
    syncUI();
  });
  closeGuideBtn.addEventListener("click", () => {
    guideOpen = false;
    syncUI();
  });

  angleSlider.addEventListener("input", () => {
    window.SextantAudio.unlock();
    window.SextantState.setTargetArmAngle(parseFloat(angleSlider.value));
    syncUI();
  });

  mirrorSlider.addEventListener("input", () => {
    window.SextantAudio.unlock();
    window.SextantState.setTargetMirrorAngle(parseFloat(mirrorSlider.value));
    syncUI();
  });

  mirrorLeftBtn.addEventListener("click", () => {
    const s = window.SextantState.get();
    window.SextantAudio.unlock();
    window.SextantState.setTargetMirrorAngle(s.targetMirrorAngle - 1);
    syncUI();
  });
  mirrorFineLeftBtn.addEventListener("click", () => {
    const s = window.SextantState.get();
    window.SextantAudio.unlock();
    window.SextantState.setTargetMirrorAngle(s.targetMirrorAngle - 0.2);
    syncUI();
  });
  mirrorZeroBtn.addEventListener("click", () => {
    window.SextantAudio.unlock();
    window.SextantState.setTargetMirrorAngle(0);
    syncUI();
  });
  mirrorRightBtn.addEventListener("click", () => {
    const s = window.SextantState.get();
    window.SextantAudio.unlock();
    window.SextantState.setTargetMirrorAngle(s.targetMirrorAngle + 1);
    syncUI();
  });

  nudgeDownBtn.addEventListener("click", () => nudgeAngle(-1));
  nudgeFineDownBtn.addEventListener("click", () => nudgeAngle(-0.2));
  nudgeFineUpBtn.addEventListener("click", () => nudgeAngle(0.2));
  nudgeUpBtn.addEventListener("click", () => nudgeAngle(1));

  muteBtn.addEventListener("click", () => {
    const muted = window.SextantAudio.toggleMute();
    muteBtn.classList.toggle("muted", muted);
    muteIcon.textContent = muted ? "×" : "♪";
  });

  window.addEventListener("resize", resizeCanvas);

  // Boot
  resizeCanvas();
  window.SextantInput.init(canvas, handleLock);
  syncUI();
  requestAnimationFrame(frame);
})();
