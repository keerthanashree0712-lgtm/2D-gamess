window.SextantRenderer = (function () {
  const CFG = window.SEXTANT_CONFIG;
  const C = CFG.COLORS;

  function drawVacuumTube(ctx, x, y, width, height, state, phase, intensity) {
    const capH = Math.max(8, height * 0.08);
    const pulse = 0.86 + 0.14 * Math.sin(state.time * 1.9 + phase);
    const glowStrength = intensity * pulse;

    ctx.save();

    // Outer ambient tungsten bloom
    const bloom = ctx.createRadialGradient(x, y + height * 0.5, width * 0.15, x, y + height * 0.5, height * 0.58);
    bloom.addColorStop(0, `rgba(255, 174, 66, ${0.18 * glowStrength})`);
    bloom.addColorStop(0.5, `rgba(217, 107, 20, ${0.07 * glowStrength})`);
    bloom.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(x - height * 0.6, y - height * 0.1, height * 1.2, height * 1.2);

    // Glass cylinder body
    const glassGrad = ctx.createLinearGradient(x - width * 0.5, y, x + width * 0.5, y);
    glassGrad.addColorStop(0, "rgba(18, 24, 38, 0.72)");
    glassGrad.addColorStop(0.22, "rgba(110, 145, 185, 0.14)");
    glassGrad.addColorStop(0.5, `rgba(255, 182, 85, ${0.16 * glowStrength})`);
    glassGrad.addColorStop(0.82, "rgba(85, 115, 155, 0.12)");
    glassGrad.addColorStop(1, "rgba(12, 16, 26, 0.82)");

    ctx.fillStyle = glassGrad;
    ctx.strokeStyle = "rgba(200, 220, 245, 0.22)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x - width * 0.5, y + capH, width, height - capH * 2, width * 0.22);
    ctx.fill();
    ctx.stroke();

    // Internal glowing tungsten filament helix
    const filTop = y + capH + 10;
    const filBot = y + height - capH - 10;
    ctx.beginPath();
    const coils = 7;
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const fy = filTop + t * (filBot - filTop);
      const fx = x + Math.sin(t * Math.PI * 2 * coils) * (width * 0.19);
      if (i === 0) ctx.moveTo(fx, fy);
      else ctx.lineTo(fx, fy);
    }
    ctx.strokeStyle = `rgba(255, 228, 160, ${0.72 * glowStrength})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Center incandescent core line
    ctx.beginPath();
    ctx.moveTo(x, filTop);
    ctx.lineTo(x, filBot);
    ctx.strokeStyle = `rgba(255, 246, 210, ${0.42 * glowStrength})`;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Horizontal anode rings inside the tube
    ctx.strokeStyle = "rgba(200, 157, 84, 0.35)";
    ctx.lineWidth = 1;
    for (let r = 1; r <= 3; r++) {
      const ry = filTop + (r / 4) * (filBot - filTop);
      ctx.beginPath();
      ctx.moveTo(x - width * 0.36, ry);
      ctx.lineTo(x + width * 0.36, ry);
      ctx.stroke();
    }

    // Specular glass highlight streak
    ctx.fillStyle = "rgba(230, 242, 255, 0.16)";
    ctx.fillRect(x - width * 0.32, y + capH + 6, Math.max(2, width * 0.08), height - capH * 2 - 12);

    // Brass / copper end caps
    const capGrad = ctx.createLinearGradient(x - width * 0.56, y, x + width * 0.56, y);
    capGrad.addColorStop(0, "#3f2c12");
    capGrad.addColorStop(0.35, C.brassMid);
    capGrad.addColorStop(0.65, C.brassLight);
    capGrad.addColorStop(1, "#2f200b");
    ctx.fillStyle = capGrad;
    ctx.fillRect(x - width * 0.56, y, width * 1.12, capH);
    ctx.fillRect(x - width * 0.56, y + height - capH, width * 1.12, capH);

    ctx.restore();
  }

  function drawMiniSextant(ctx, x, y, radius, armDeg, alignmentFactor, flashBoost, phase, time) {
    const minRad = -Math.PI * 0.82;
    const maxRad = -Math.PI * 0.18;
    const t = Math.max(0, Math.min(1, (armDeg - CFG.MIN_ANGLE) / (CFG.MAX_ANGLE - CFG.MIN_ANGLE)));
    const armRad = minRad + t * (maxRad - minRad);
    const pulse = 0.88 + 0.12 * Math.sin(time * 2.4 + phase);
    const glow = Math.min(1, (0.32 + alignmentFactor * 0.68 + flashBoost) * pulse);

    ctx.save();
    ctx.translate(x, y);

    // Subtle tungsten radial aura
    const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 1.45);
    aura.addColorStop(0, `rgba(255, 190, 95, ${0.22 * glow})`);
    aura.addColorStop(1, "rgba(255, 174, 66, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Brass arc segment
    ctx.beginPath();
    ctx.arc(0, 0, radius, minRad, maxRad);
    ctx.strokeStyle = `rgba(255, 200, 110, ${0.35 + glow * 0.55})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Engraved mini ticks
    for (let i = 0; i <= 6; i++) {
      const r = minRad + (i / 6) * (maxRad - minRad);
      ctx.beginPath();
      ctx.moveTo(Math.cos(r) * (radius - 6), Math.sin(r) * (radius - 6));
      ctx.lineTo(Math.cos(r) * (radius + 2), Math.sin(r) * (radius + 2));
      ctx.strokeStyle = `rgba(255, 232, 175, ${0.35 + glow * 0.45})`;
      ctx.lineWidth = i % 3 === 0 ? 1.5 : 0.9;
      ctx.stroke();
    }

    // Responsive glowing index arm
    const tipX = Math.cos(armRad) * (radius + 3);
    const tipY = Math.sin(armRad) * (radius + 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(tipX, tipY);
    ctx.strokeStyle = alignmentFactor > 0.7 ? C.tungstenCore : C.tungsten;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Tip & pivot filament nodes
    ctx.fillStyle = `rgba(255, 244, 207, ${0.55 + glow * 0.45})`;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 2.4 + glow * 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = C.brassLight;
    ctx.beginPath();
    ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawSextantArrays(ctx, w, h, state, horizonY) {
    const error = Math.abs(state.currentArmAngle - state.star.liveAngle) + Math.abs(state.currentMirrorAngle) * 0.7;
    const alignmentFactor = Math.max(0, Math.min(1, 1 - error / 16));
    const flashBoost = Math.min(0.6, state.flashAlpha * 2.2);

    const nodes = [
      { rx: 0.25, ry: 0.28, r: 30, phase: 0.3, offset: -4 },
      { rx: 0.21, ry: 0.56, r: 26, phase: 1.1, offset: 3 },
      { rx: 0.31, ry: 0.42, r: 22, phase: 1.9, offset: -2 },
      { rx: 0.69, ry: 0.42, r: 22, phase: 2.4, offset: 2 },
      { rx: 0.79, ry: 0.56, r: 26, phase: 3.1, offset: -3 },
      { rx: 0.75, ry: 0.28, r: 30, phase: 3.9, offset: 4 }
    ];

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const nx = w * n.rx;
      const ny = horizonY * n.ry + 38;
      // Subtle responsive link line toward central mirror on strong alignment
      if (alignmentFactor > 0.35) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 196, 105, ${(alignmentFactor - 0.35) * 0.22})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(state.mirrorX * w, state.mirrorY * h);
        ctx.stroke();
        ctx.restore();
      }
      drawMiniSextant(
        ctx,
        nx,
        ny,
        n.r,
        state.currentArmAngle + n.offset,
        alignmentFactor,
        flashBoost,
        n.phase,
        state.time
      );
    }
  }

  function drawBackground(ctx, w, h, state, horizonY) {
    // Laboratory chamber backdrop gradient
    const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    wallGrad.addColorStop(0, "#070a11");
    wallGrad.addColorStop(0.55, "#0d131f");
    wallGrad.addColorStop(1, "#182030");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, horizonY);

    // Architectural steel wall panels and subtle blueprint grid
    ctx.save();
    ctx.strokeStyle = "rgba(130, 160, 200, 0.055)";
    ctx.lineWidth = 1;
    const panelStep = Math.max(70, Math.round(w / 14));
    for (let x = 0; x <= w; x += panelStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, horizonY);
      ctx.stroke();
    }
    for (let y = 36; y < horizonY; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();

    // Overhead tungsten light cones from lab gantry
    const lampPositions = [0.22, 0.5, 0.78];
    lampPositions.forEach((ratio, idx) => {
      const lx = w * ratio;
      const cone = ctx.createLinearGradient(lx, 0, lx, horizonY);
      cone.addColorStop(0, idx === 1 ? "rgba(255, 205, 120, 0.16)" : "rgba(255, 174, 66, 0.11)");
      cone.addColorStop(1, "rgba(255, 174, 66, 0)");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx - 26, 0);
      ctx.lineTo(lx + 26, 0);
      ctx.lineTo(lx + Math.min(200, w * 0.2), horizonY);
      ctx.lineTo(lx - Math.min(200, w * 0.2), horizonY);
      ctx.closePath();
      ctx.fill();

      // Overhead pendant bulb housing
      ctx.fillStyle = "#2b2012";
      ctx.fillRect(lx - 22, 0, 44, 9);
      ctx.fillStyle = C.tungstenCore;
      ctx.beginPath();
      ctx.roundRect(lx - 14, 9, 28, 5, 3);
      ctx.fill();
    });

    // Flanking futuristic vacuum tubes
    const tubeSpecs = [
      { rx: 0.08, hRatio: 0.54, w: 36, phase: 0.4, intensity: 1.0 },
      { rx: 0.16, hRatio: 0.4, w: 28, phase: 1.7, intensity: 0.85 },
      { rx: 0.84, hRatio: 0.4, w: 28, phase: 2.5, intensity: 0.85 },
      { rx: 0.92, hRatio: 0.54, w: 36, phase: 3.8, intensity: 1.0 }
    ];
    tubeSpecs.forEach((t) => {
      const th = Math.min(horizonY * t.hRatio, 290);
      const tx = w * t.rx;
      const ty = horizonY - th - 6;
      drawVacuumTube(ctx, tx, ty, t.w, th, state, t.phase, t.intensity);
    });

    // Responsive glowing tungsten sextant arrays across the lab walls
    drawSextantArrays(ctx, w, h, state, horizonY);

    // Ambient floating dust motes illuminated by tungsten glow
    for (let i = 0; i < Math.min(55, state.bgStars.length); i++) {
      const s = state.bgStars[i];
      const mx = ((s.x * w + Math.sin(state.time * 0.25 + s.phase) * 14) + w) % w;
      const my = ((s.y * h - state.time * (3 + s.speed * 1.6)) % horizonY + horizonY) % horizonY;
      const twinkle = 0.45 + 0.55 * Math.sin(state.time * s.speed + s.phase);
      ctx.globalAlpha = s.alpha * 0.42 * twinkle;
      ctx.fillStyle = s.warm ? C.starGold : C.starBlue;
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(0.7, s.r * 0.85), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Reflective dark slate laboratory bench below the calibration horizon
    const benchGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    benchGrad.addColorStop(0, "#121824");
    benchGrad.addColorStop(0.25, "#0b1019");
    benchGrad.addColorStop(1, "#05070c");
    ctx.fillStyle = benchGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Perspective grid lines on the lab optical bench
    ctx.save();
    ctx.strokeStyle = "rgba(200, 157, 84, 0.08)";
    ctx.lineWidth = 1;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 38, horizonY);
      ctx.lineTo(w * 0.5 + i * 115, h);
      ctx.stroke();
    }
    for (let i = 1; i <= 4; i++) {
      const ly = horizonY + Math.pow(i / 4, 1.45) * (h - horizonY);
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(w, ly);
      ctx.stroke();
    }
    ctx.restore();

    // Split-lane optical divider on Level 2+
    if (state.level >= 2) {
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = "rgba(255, 190, 95, 0.28)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, horizonY);
      ctx.lineTo(w * 0.5, h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Moving shoal obstacles in the sea lanes
    for (let i = 0; i < state.shoals.length; i++) {
      const sh = state.shoals[i];
      const sx = sh.x * w;
      const sy = sh.y * h + Math.sin(state.time * 1.4 + sh.phase) * 2.5;
      const rw = sh.w * w * 0.5;
      const rh = sh.h * h * 0.5;

      ctx.save();
      // Subtle warning ripple ring around shoal
      ctx.strokeStyle = `rgba(255, 130, 80, ${0.22 + 0.1 * Math.sin(state.time * 2.5 + sh.phase)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rw + 5, rh + 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Dark reef / shoal body
      const shoalGrad = ctx.createRadialGradient(sx, sy - 2, 2, sx, sy, rw);
      shoalGrad.addColorStop(0, "rgba(72, 48, 28, 0.92)");
      shoalGrad.addColorStop(0.7, "rgba(38, 28, 22, 0.92)");
      shoalGrad.addColorStop(1, "rgba(18, 20, 28, 0.55)");
      ctx.fillStyle = shoalGrad;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brass/amber contour highlight
      ctx.strokeStyle = "rgba(255, 174, 66, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    // Live scientific oscilloscope waveform along the lower background bench
    ctx.save();
    ctx.beginPath();
    const waveBaseY = horizonY + Math.min(46, (h - horizonY) * 0.24);
    for (let x = 0; x <= w; x += 10) {
      const env = Math.sin((x / w) * Math.PI);
      const y =
        waveBaseY +
        (Math.sin(x * 0.025 + state.time * 2.2) * 7 + Math.cos(x * 0.06 - state.time * 3.1) * 3) * env;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(255, 174, 66, 0.2)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // Subtle central tungsten bloom along the calibration horizon
    const glow = ctx.createRadialGradient(w * 0.5, horizonY, 10, w * 0.5, horizonY, Math.max(w, h) * 0.36);
    glow.addColorStop(0, "rgba(255, 190, 90, 0.22)");
    glow.addColorStop(0.45, "rgba(217, 107, 20, 0.07)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, horizonY - 120, w, 240);

    // Glowing optical calibration horizon line
    const lineGrad = ctx.createLinearGradient(0, 0, w, 0);
    lineGrad.addColorStop(0, "rgba(255, 174, 66, 0.06)");
    lineGrad.addColorStop(0.5, "rgba(255, 228, 160, 0.92)");
    lineGrad.addColorStop(1, "rgba(255, 174, 66, 0.06)");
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

      // Dual target star on Level 2+ split lanes
      if (state.secondaryStar) {
        const secX = cx + state.secondaryStar.xOffset * w;
        const secY = degToY(state.secondaryStar.liveAngle + Math.sin(state.time * 1.4 + state.secondaryStar.phase) * 2.2);
        drawStarGlyph(ctx, secX, secY, 3.6, C.tungsten, "rgba(255, 174, 66, 0.4)", 0.65);
        ctx.fillStyle = "rgba(255, 200, 115, 0.55)";
        ctx.fillText(`${state.secondaryStar.name.toUpperCase()} (2)`, secX, secY - 16);
      }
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

    // Interactive movable & rotatable split Horizon Mirror
    const mirrorX = state.mirrorX * w;
    const mirrorY = state.mirrorY * h;
    const mirrorTiltRad = (state.currentMirrorAngle * Math.PI) / 180;
    const mirrorAligned = Math.abs(state.currentMirrorAngle) <= 0.6;
    const mirrorR = 30;

    // Overheating glass anodes & dangerous temperature zone warnings
    for (let i = 0; i < state.anodes.length; i++) {
      const an = state.anodes[i];
      const ax = an.x * w;
      const ay = an.y * h;
      const coreR = an.r * Math.min(w, h);
      const dangerR = an.dangerR * Math.min(w, h);
      const hot = an.temp > 0.68;

      ctx.save();

      // Thermal danger zone ring (dashed red/amber when overheating or warning)
      const zoneAlpha = an.warning ? 0.55 + 0.25 * Math.sin(state.time * 12) : hot ? 0.28 : 0.1;
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = hot ? `rgba(255, 92, 58, ${zoneAlpha})` : `rgba(255, 174, 66, ${zoneAlpha})`;
      ctx.lineWidth = an.warning ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.arc(ax, ay, dangerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Thermal bloom
      const bloom = ctx.createRadialGradient(ax, ay, coreR * 0.2, ax, ay, dangerR * 0.95);
      bloom.addColorStop(0, hot ? `rgba(255, 100, 50, ${0.42 * an.temp})` : `rgba(255, 174, 66, ${0.22 * an.temp})`);
      bloom.addColorStop(1, "rgba(255, 60, 20, 0)");
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(ax, ay, dangerR * 0.95, 0, Math.PI * 2);
      ctx.fill();

      // Glass anode enclosure
      ctx.fillStyle = "rgba(20, 26, 38, 0.72)";
      ctx.strokeStyle = hot ? "rgba(255, 130, 90, 0.65)" : "rgba(200, 220, 245, 0.3)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ax, ay, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Molten glowing anode filament core
      ctx.fillStyle = hot ? "#ff683b" : C.tungsten;
      ctx.beginPath();
      ctx.arc(ax, ay, coreR * (0.42 + an.temp * 0.22), 0, Math.PI * 2);
      ctx.fill();

      // Brass cap ring center
      ctx.strokeStyle = C.brassLight;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ax, ay, coreR * 0.22, 0, Math.PI * 2);
      ctx.stroke();

      // Warning label when an object approaches the dangerous temperature zone
      if (an.warning) {
        ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ff8566";
        ctx.fillText("⚠ OVERHEAT", ax, ay - coreR - 10);
      }

      ctx.restore();
    }

    // Angled brass-and-tungsten bumper walls
    for (let i = 0; i < state.bumperWalls.length; i++) {
      const wall = state.bumperWalls[i];
      const x1 = wall.x1 * w;
      const y1 = wall.y1 * h;
      const x2 = wall.x2 * w;
      const y2 = wall.y2 * h;
      const flash = wall.hitFlash;

      ctx.save();
      // Subtle glow on hit
      if (flash > 0.02) {
        ctx.strokeStyle = `rgba(255, 224, 150, ${flash * 0.55})`;
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Main angled brass deflector bar
      ctx.strokeStyle = flash > 0.2 ? C.tungstenCore : C.brassMid;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Inner tungsten filament strip
      ctx.strokeStyle = flash > 0.1 ? "#ffffff" : C.tungsten;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // End cap nodes
      ctx.fillStyle = C.tungstenCore;
      ctx.beginPath();
      ctx.arc(x1, y1, 3.8, 0, Math.PI * 2);
      ctx.arc(x2, y2, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Render moving tungsten photon pulses deflected by the mirror
    for (let i = 0; i < state.photons.length; i++) {
      const p = state.photons[i];
      const px = p.x * w;
      const py = p.y * h;
      const alpha = Math.max(0, Math.min(1, p.life / 0.8));

      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.strokeStyle = p.bounced ? C.tungstenCore : C.tungsten;
      ctx.lineWidth = p.bounced ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.moveTo(px - p.vx * w * 0.045, py - p.vy * h * 0.045);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = p.bounced ? C.tungstenCore : C.starGold;
      ctx.beginPath();
      ctx.arc(px, py, p.bounced ? 3.2 : 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(mirrorX, mirrorY);

    // Outer gimbal housing ring
    ctx.beginPath();
    ctx.arc(0, 0, mirrorR + 4, 0, Math.PI * 2);
    ctx.strokeStyle = mirrorAligned ? C.tungstenCore : "rgba(200, 157, 84, 0.55)";
    ctx.lineWidth = mirrorAligned ? 2.2 : 1.5;
    ctx.stroke();

    // Tilted mirror glass interior
    ctx.save();
    ctx.rotate(mirrorTiltRad * 2.2); // amplify visually so small tilt is easy to read
    ctx.beginPath();
    ctx.arc(0, 0, mirrorR, 0, Math.PI * 2);
    ctx.clip();

    // Left half: silvered reflective glass tint
    ctx.fillStyle = "rgba(180, 210, 240, 0.14)";
    ctx.fillRect(-mirrorR, -mirrorR, mirrorR, mirrorR * 2);
    // Right half: clear optical glass tint
    ctx.fillStyle = "rgba(255, 195, 105, 0.06)";
    ctx.fillRect(0, -mirrorR, mirrorR, mirrorR * 2);

    // Tilted horizon reference line inside the mirror
    ctx.strokeStyle = mirrorAligned ? C.tungstenCore : C.tungsten;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-mirrorR, 0);
    ctx.lineTo(mirrorR, 0);
    ctx.stroke();

    // Vertical split seam between silvered and clear glass
    ctx.strokeStyle = "rgba(233, 199, 127, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -mirrorR);
    ctx.lineTo(0, mirrorR);
    ctx.stroke();
    ctx.restore();

    // Small brass pivot lugs on left/right of the horizon mirror
    ctx.fillStyle = C.brassLight;
    ctx.beginPath();
    ctx.arc(-mirrorR - 4, 0, 2.5, 0, Math.PI * 2);
    ctx.arc(mirrorR + 4, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle label under mirror when playing
    if (state.mode === "playing") {
      ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = mirrorAligned ? C.tungstenCore : "rgba(244, 235, 216, 0.65)";
      ctx.fillText(`MIRROR ${state.currentMirrorAngle >= 0 ? "+" : ""}${state.currentMirrorAngle.toFixed(1)}°`, 0, mirrorR + 18);
    }

    ctx.restore();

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
