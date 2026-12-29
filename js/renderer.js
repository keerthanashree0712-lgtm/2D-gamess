window.SextantRenderer = (function () {
  const CFG = window.SEXTANT_CONFIG;
  const C = CFG.COLORS;

  function drawBackground(ctx, w, h, state, horizonY) {
    // Deep night sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, C.skyTop);
    skyGrad.addColorStop(0.6, C.skyMid);
    skyGrad.addColorStop(1, C.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY);

    // Subtle warm tungsten glow along the horizon center
    const glow = ctx.createRadialGradient(w * 0.5, horizonY, 10, w * 0.5, horizonY, Math.max(w, h) * 0.42);
    glow.addColorStop(0, "rgba(255, 174, 66, 0.22)");
    glow.addColorStop(0.45, "rgba(217, 107, 20, 0.08)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Twinkling background stars
    for (let i = 0; i < state.bgStars.length; i++) {
      const s = state.bgStars[i];
      const twinkle = 0.65 + 0.35 * Math.sin(state.time * s.speed + s.phase);
      ctx.globalAlpha = s.alpha * twinkle;
      ctx.fillStyle = s.warm ? C.starGold : C.starBlue;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Ocean gradient below horizon
    const oceanGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    oceanGrad.addColorStop(0, C.oceanTop);
    oceanGrad.addColorStop(1, C.oceanBottom);
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Gentle animated wave shimmer on the ocean
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const y = horizonY + 14 + i * ((h - horizonY) / 7);
      const amp = 2 + i * 0.6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const waveY = y + Math.sin(x * 0.012 + state.time * (0.9 + i * 0.15) + i) * amp;
        if (x === 0) ctx.moveTo(x, waveY);
        else ctx.lineTo(x, waveY);
      }
      ctx.strokeStyle = `rgba(255, 190, 95, ${0.12 - i * 0.016})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();

    // Glowing horizon line
    const lineGrad = ctx.createLinearGradient(0, 0, w, 0);
    lineGrad.addColorStop(0, "rgba(255, 174, 66, 0.05)");
    lineGrad.addColorStop(0.5, "rgba(255, 224, 150, 0.85)");
    lineGrad.addColorStop(1, "rgba(255, 174, 66, 0.05)");
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w, horizonY);
    ctx.stroke();
  }

  function drawStarGlyph(ctx, x, y, radius, coreColor, glowColor, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;

    const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 3.8);
    halo.addColorStop(0, glowColor);
    halo.addColorStop(0.35, "rgba(255, 174, 66, 0.28)");
    halo.addColorStop(1, "rgba(255, 174, 66, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, radius * 3.8, 0, Math.PI * 2);
    ctx.fill();

    // 4-point diffraction spikes
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - radius * 2.2, y);
    ctx.lineTo(x + radius * 2.2, y);
    ctx.moveTo(x, y - radius * 2.2);
    ctx.lineTo(x, y + radius * 2.2);
    ctx.stroke();

    // Bright core
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawSextantFrame(ctx, w, h, state, horizonY) {
    const cx = w * CFG.ARC_CENTER_X_RATIO;
    const cy = h * CFG.ARC_CENTER_Y_RATIO;
    const radius = Math.min(w * 0.42, h * 0.46, 330);

    // Map altitude degrees [MIN_ANGLE..MAX_ANGLE] to canvas arc above-right/left
    const minRad = -Math.PI * 0.84;
    const maxRad = -Math.PI * 0.16;

    function degToRad(deg) {
      const t = (deg - CFG.MIN_ANGLE) / (CFG.MAX_ANGLE - CFG.MIN_ANGLE);
      return minRad + t * (maxRad - minRad);
    }

    // Outer brass sight ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, minRad - 0.04, maxRad + 0.04);
    ctx.strokeStyle = "rgba(200, 157, 84, 0.35)";
    ctx.lineWidth = 18;
    ctx.stroke();

    // Inner bright rim
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 9, minRad - 0.04, maxRad + 0.04);
    ctx.strokeStyle = C.brassLight;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Degree tick marks along the arc
    for (let deg = CFG.MIN_ANGLE; deg <= CFG.MAX_ANGLE; deg += 1) {
      const rad = degToRad(deg);
      const isMajor = deg % 10 === 0;
      const isMid = deg % 5 === 0 && !isMajor;
      const innerR = radius - (isMajor ? 22 : isMid ? 16 : 12);
      const outerR = radius - 6;

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * innerR, cy + Math.sin(rad) * innerR);
      ctx.lineTo(cx + Math.cos(rad) * outerR, cy + Math.sin(rad) * outerR);
      ctx.strokeStyle = isMajor ? C.tungstenCore : isMid ? C.brassLight : "rgba(200, 157, 84, 0.45)";
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.stroke();

      if (isMajor) {
        const labelR = radius - 36;
        ctx.fillStyle = "rgba(244, 235, 216, 0.72)";
        ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${deg}°`, cx + Math.cos(rad) * labelR, cy + Math.sin(rad) * labelR);
      }
    }

    // Subtle target zone indicator on the arc (shows where the star actually sits)
    const starAngleRad = degToRad(state.star.liveAngle);
    const armAngleRad = degToRad(state.currentArmAngle);
    const error = Math.abs(state.currentArmAngle - state.star.liveAngle);

    // Draw real star position high in the sky above the horizon
    const skySpan = Math.min(horizonY - 56, 340);
    const degToY = (deg) => horizonY - (deg / CFG.MAX_ANGLE) * skySpan;

    const realStarX = cx + state.star.xOffset * w;
    const realStarY = degToY(state.star.liveAngle);
    if (state.mode === "playing") {
      // Faint real star in upper sky
      drawStarGlyph(ctx, realStarX, realStarY, 4.2, C.starBlue, "rgba(180, 215, 255, 0.45)", 0.55);
      ctx.fillStyle = "rgba(207, 228, 255, 0.55)";
      ctx.font = "11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.star.name.toUpperCase(), realStarX, realStarY - 18);
    }

    // Draw the reflected tungsten star that moves down onto the horizon as armAngle approaches star.liveAngle
    const diffDeg = state.star.liveAngle - state.currentArmAngle;
    const reflectedY = horizonY - diffDeg * (skySpan / CFG.MAX_ANGLE);
    const clampedReflectedY = Math.max(36, Math.min(h - 46, reflectedY));

    const alignmentGlow =
      error <= CFG.PERFECT_THRESHOLD
        ? C.tungstenCore
        : error <= CFG.GREAT_THRESHOLD
          ? C.tungsten
          : "rgba(255, 190, 110, 0.85)";

    drawStarGlyph(ctx, cx, clampedReflectedY, error <= CFG.PERFECT_THRESHOLD ? 7.2 : 5.8, C.tungstenCore, alignmentGlow, 1);

    // Subtle vertical alignment guide line inside the sight reticle
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = "rgba(255, 174, 66, 0.2)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, horizonY - 90);
    ctx.lineTo(cx, horizonY + 90);
    ctx.stroke();
    ctx.setLineDash([]);

    // Sight reticle ring at the horizon center
    const reticleColor =
      error <= CFG.PERFECT_THRESHOLD
        ? C.tungstenCore
        : error <= CFG.GREAT_THRESHOLD
          ? C.tungsten
          : "rgba(200, 157, 84, 0.6)";
    ctx.beginPath();
    ctx.arc(cx, horizonY, error <= CFG.PERFECT_THRESHOLD ? 18 : 22, 0, Math.PI * 2);
    ctx.strokeStyle = reticleColor;
    ctx.lineWidth = error <= CFG.PERFECT_THRESHOLD ? 2.2 : 1.4;
    ctx.stroke();

    // Brass index arm sweeping from pivot (cx, cy) to current arm angle
    const armTipX = cx + Math.cos(armAngleRad) * (radius + 6);
    const armTipY = cy + Math.sin(armAngleRad) * (radius + 6);

    const armGrad = ctx.createLinearGradient(cx, cy, armTipX, armTipY);
    armGrad.addColorStop(0, C.brassDark);
    armGrad.addColorStop(0.55, C.brassMid);
    armGrad.addColorStop(1, C.tungstenCore);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(armTipX, armTipY);
    ctx.strokeStyle = armGrad;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.stroke();

    // Glowing tungsten vernier bulb at the tip of the index arm
    drawStarGlyph(ctx, armTipX, armTipY, 5.2, C.tungstenCore, C.tungsten, 0.95);

    // Subtle filament indicator at the target arc angle when playing (small tick glow)
    if (state.mode === "playing") {
      const tx = cx + Math.cos(starAngleRad) * (radius - 1);
      const ty = cy + Math.sin(starAngleRad) * (radius - 1);
      ctx.fillStyle = "rgba(207, 228, 255, 0.55)";
      ctx.beginPath();
      ctx.arc(tx, ty, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center brass pivot hub
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = C.brassDark;
    ctx.fill();
    ctx.strokeStyle = C.brassLight;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  function drawParticles(ctx, state) {
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloatingTexts(ctx, w, horizonY, state) {
    for (let i = 0; i < state.floatingTexts.length; i++) {
      const ft = state.floatingTexts[i];
      const alpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.5)));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = "center";
      ctx.fillStyle = ft.color;
      ctx.font = "600 19px Georgia, serif";
      ctx.fillText(ft.text, w * 0.5, horizonY - 46 + ft.yOffset);
      if (ft.subtext) {
        ctx.font = "13px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillStyle = "rgba(244, 235, 216, 0.85)";
        ctx.fillText(ft.subtext, w * 0.5, horizonY - 26 + ft.yOffset);
      }
      ctx.restore();
    }
  }

  function drawVignette(ctx, w, h) {
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(3, 5, 10, 0.65)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  return {
    render(ctx, width, height, state) {
      const horizonY = height * CFG.HORIZON_Y_RATIO;

      ctx.save();
      // Camera shake on miss
      if (state.shakeTime > 0) {
        const dx = (Math.random() - 0.5) * 2 * state.shakeMag;
        const dy = (Math.random() - 0.5) * 2 * state.shakeMag;
        ctx.translate(dx, dy);
      }

      drawBackground(ctx, width, height, state, horizonY);
      drawSextantFrame(ctx, width, height, state, horizonY);
      drawParticles(ctx, state);
      drawFloatingTexts(ctx, width, horizonY, state);
      drawVignette(ctx, width, height);

      // Brief feedback flash
      if (state.flashAlpha > 0) {
        ctx.fillStyle = state.flashColor;
        ctx.globalAlpha = state.flashAlpha;
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }
  };
})();
