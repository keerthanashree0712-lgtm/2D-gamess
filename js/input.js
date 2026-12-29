window.SextantInput = (function () {
  const CFG = window.SEXTANT_CONFIG;
  const keys = Object.create(null);
  let pointerDown = false;
  let dragMode = "arm"; // "arm" | "mirror"
  let canvasEl = null;
  let onLockCallback = null;

  function updateMirrorFromPointer(clientX, clientY) {
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const x = clientX - rect.left;
    const cx = rect.width * CFG.ARC_CENTER_X_RATIO;
    const dx = x - cx;
    const deg = (dx / 75) * CFG.MAX_MIRROR_ANGLE;
    window.SextantState.setTargetMirrorAngle(deg);
  }

  function updateAngleFromPointer(clientX, clientY) {
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const cx = rect.width * CFG.ARC_CENTER_X_RATIO;
    const cy = rect.height * CFG.ARC_CENTER_Y_RATIO;

    let rad = Math.atan2(y - cy, x - cx);
    // Clamp to the upper hemisphere arc
    const minRad = -Math.PI * 0.84;
    const maxRad = -Math.PI * 0.16;

    if (rad > 0) {
      rad = x < cx ? minRad : maxRad;
    } else {
      rad = Math.max(minRad, Math.min(maxRad, rad));
    }

    const t = (rad - minRad) / (maxRad - minRad);
    const deg = CFG.MIN_ANGLE + t * (CFG.MAX_ANGLE - CFG.MIN_ANGLE);
    window.SextantState.setTargetArmAngle(deg);
  }

  function handlePointerDown(e) {
    if (window.SextantState.get().mode !== "playing") return;
    pointerDown = true;
    window.SextantAudio.unlock();

    const rect = canvasEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = rect.width * CFG.ARC_CENTER_X_RATIO;
    const cy = rect.height * CFG.HORIZON_Y_RATIO;
    const distToMirror = Math.hypot(x - cx, y - cy);

    if (distToMirror <= 46) {
      dragMode = "mirror";
      updateMirrorFromPointer(e.clientX, e.clientY);
    } else {
      dragMode = "arm";
      updateAngleFromPointer(e.clientX, e.clientY);
    }
  }

  function handlePointerMove(e) {
    if (!pointerDown || window.SextantState.get().mode !== "playing") return;
    if (dragMode === "mirror") {
      updateMirrorFromPointer(e.clientX, e.clientY);
    } else {
      updateAngleFromPointer(e.clientX, e.clientY);
    }
  }

  function handlePointerUp() {
    pointerDown = false;
  }

  function handleKeyDown(e) {
    const code = e.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(code)) {
      e.preventDefault();
    }
    keys[code] = true;

    if ((code === "Space" || code === "Enter") && window.SextantState.get().mode === "playing") {
      window.SextantAudio.unlock();
      if (onLockCallback) onLockCallback();
    }
  }

  function handleKeyUp(e) {
    keys[e.code] = false;
  }

  return {
    init(canvas, onLock) {
      canvasEl = canvas;
      onLockCallback = onLock;

      canvas.addEventListener("pointerdown", handlePointerDown);
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", handlePointerUp);
      window.addEventListener("pointercancel", handlePointerUp);
      window.addEventListener("keydown", handleKeyDown, { passive: false });
      window.addEventListener("keyup", handleKeyUp);
    },

    update(dt) {
      const state = window.SextantState.get();
      if (state.mode !== "playing") return;

      const left = keys["ArrowLeft"] || keys["KeyA"] || keys["ArrowDown"] || keys["KeyS"];
      const right = keys["ArrowRight"] || keys["KeyD"] || keys["ArrowUp"] || keys["KeyW"];
      if (!left && !right) return;

      const fine = keys["ShiftLeft"] || keys["ShiftRight"];
      const speed = fine ? CFG.KEY_FINE_SPEED : CFG.KEY_SPEED;
      const dir = (right ? 1 : 0) - (left ? 1 : 0);

      if (dir !== 0) {
        window.SextantState.setTargetArmAngle(state.targetArmAngle + dir * speed * dt);
      }

      // Horizon mirror tilt with Q / E keys
      const mirrorDir = (keys["KeyE"] ? 1 : 0) - (keys["KeyQ"] ? 1 : 0);
      if (mirrorDir !== 0) {
        const mSpeed = fine ? CFG.MIRROR_KEY_SPEED * 0.35 : CFG.MIRROR_KEY_SPEED;
        window.SextantState.setTargetMirrorAngle(state.targetMirrorAngle + mirrorDir * mSpeed * dt);
      }
    }
  };
})();
