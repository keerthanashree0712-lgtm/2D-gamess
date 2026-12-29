(function () {
  const CFG = window.SEXTANT_CONFIG;
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI elements
  const hud = document.getElementById("hud");
  const controlsBar = document.getElementById("controlsBar");
  const menuOverlay = document.getElementById("menuOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");

  const scoreValue = document.getElementById("scoreValue");
  const streakValue = document.getElementById("streakValue");
  const angleValue = document.getElementById("angleValue");
  const fixValue = document.getElementById("fixValue");
  const livesDisplay = document.getElementById("livesDisplay");
  const menuBestValue = document.getElementById("menuBestValue");

  const finalScoreValue = document.getElementById("finalScoreValue");
  const finalBestValue = document.getElementById("finalBestValue");
  const finalFixesValue = document.getElementById("finalFixesValue");
  const finalStreakValue = document.getElementById("finalStreakValue");

  const startBtn = document.getElementById("startBtn");
  const restartBtn = document.getElementById("restartBtn");
  const lockBtn = document.getElementById("lockBtn");
  const muteBtn = document.getElementById("muteBtn");
  const muteIcon = document.getElementById("muteIcon");

  let viewWidth = window.innerWidth;
  let viewHeight = window.innerHeight;
  let lastFrameTime = performance.now();

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewWidth = window.innerWidth;
    viewHeight = window.innerHeight;
    canvas.width = Math.round(viewWidth * dpr);
    canvas.height = Math.round(viewHeight * dpr);
    canvas.style.width = `${viewWidth}px`;
    canvas.style.height = `${viewHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
    angleValue.textContent = `${s.currentArmAngle.toFixed(1)}°`;
    fixValue.textContent = s.fixes;
    menuBestValue.textContent = s.bestScore;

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

    hud.classList.toggle("hidden", !isPlaying);
    controlsBar.classList.toggle("hidden", !isPlaying);
    menuOverlay.classList.toggle("hidden", !isMenu);
    gameOverOverlay.classList.toggle("hidden", !isOver);

    if (isOver) {
      finalScoreValue.textContent = s.score;
      finalBestValue.textContent = s.bestScore;
      finalFixesValue.textContent = s.fixes;
      finalStreakValue.textContent = s.bestStreak;
    }
  }

  function handleLock() {
    window.SextantState.attemptLock(viewWidth, viewHeight);
    syncUI();
  }

  function beginGame() {
    window.SextantAudio.unlock();
    window.SextantAudio.playStart();
    window.SextantState.startNewGame();
    syncUI();
  }

  function frame(now) {
    const rawDt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    window.SextantInput.update(dt);
    window.SextantState.update(dt);
    window.SextantRenderer.render(ctx, viewWidth, viewHeight, window.SextantState.get());

    const s = window.SextantState.get();
    if (s.mode === "playing") {
      angleValue.textContent = `${s.currentArmAngle.toFixed(1)}°`;
    }

    requestAnimationFrame(frame);
  }

  // Bind UI events
  startBtn.addEventListener("click", beginGame);
  restartBtn.addEventListener("click", beginGame);
  lockBtn.addEventListener("click", handleLock);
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
