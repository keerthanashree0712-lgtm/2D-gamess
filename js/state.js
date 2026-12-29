window.SextantState = (function () {
  const CFG = window.SEXTANT_CONFIG;

  function loadBestScore() {
    try {
      const saved = localStorage.getItem(CFG.STORAGE_KEY);
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch {
      return 0;
    }
  }

  function saveBestScore(score) {
    try {
      localStorage.setItem(CFG.STORAGE_KEY, String(score));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  const STAR_NAMES = [
    "Polaris",
    "Vega",
    "Altair",
    "Arcturus",
    "Capella",
    "Rigel",
    "Procyon",
    "Betelgeuse",
    "Aldebaran",
    "Spica",
    "Antares",
    "Deneb",
    "Fomalhaut",
    "Sirius"
  ];

  function createBackgroundStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random() * 0.62,
        r: 0.5 + Math.random() * 1.4,
        alpha: 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.8,
        warm: Math.random() > 0.55
      });
    }
    return stars;
  }

  const state = {
    mode: "menu", // menu | playing | gameover
    time: 0,
    score: 0,
    bestScore: loadBestScore(),
    streak: 0,
    bestStreak: 0,
    // Level & per-fix timer (tighter in Level 2+)
    fixes: 0,
    level: 1,
    fixTimer: 20,
    fixTimeLimit: 20,
    lives: CFG.MAX_LIVES,

    // Energy resource management (0..100)
    energy: 100,
    energyDrainRate: 0,
    energyActionPulse: 0,

    // Glass anode temperature meter (0..100%)
    systemTemp: 32,
    riskTempHeat: 0,
    overheatAlert: false,

    // Secondary target star for Level 2+ dual-target split lanes
    secondaryStar: null,
    // Cached viewport size for collision particle bursts
    viewW: 800,
    viewH: 600,

    // Sextant arm angles (degrees)
    targetArmAngle: CFG.INITIAL_ANGLE,
    currentArmAngle: CFG.INITIAL_ANGLE,

    // Horizon mirror position (normalized inside canvas) & tilt alignment (degrees, 0 = level)
    mirrorX: 0.5,
    mirrorY: CFG.HORIZON_Y_RATIO,
    targetMirrorAngle: 0,
    currentMirrorAngle: 0,

    // Moving tungsten photon pulses affected by mirror alignment
    photons: [],
    photonTimer: 0,

    // Moving shoal obstacles in the sea lanes
    shoals: [],

    // Angled brass bumper walls for indirect photon ricochets
    bumperWalls: [
      { x1: 0.14, y1: 0.34, x2: 0.25, y2: 0.20, hitFlash: 0 },
      { x1: 0.75, y1: 0.20, x2: 0.86, y2: 0.34, hitFlash: 0 },
      { x1: 0.12, y1: 0.56, x2: 0.22, y2: 0.45, hitFlash: 0 },
      { x1: 0.78, y1: 0.45, x2: 0.88, y2: 0.56, hitFlash: 0 }
    ],

    // Overheating glass anodes (dangerous temperature zones)
    anodes: [
      { x: 0.34, y: 0.28, r: 0.032, dangerR: 0.095, phase: 0.0, temp: 0.5, warning: false },
      { x: 0.66, y: 0.28, r: 0.032, dangerR: 0.095, phase: 2.1, temp: 0.5, warning: false }
    ],
    thermalWarning: false,

    // Current celestial target
    star: {
      name: "Polaris",
      baseAngle: 40,
      liveAngle: 40,
      swayAmp: 0,
      swayFreq: 0.9,
      swayPhase: 0,
      xOffset: 0
    },

    // Visual juice
    flashAlpha: 0,
    flashColor: CFG.COLORS.tungsten,
    shakeTime: 0,
    shakeMag: 0,
    floatingTexts: [],
    particles: [],
    bgStars: createBackgroundStars(120),
    lockCooldown: 0
  };

  function createShoals(count, isBeginner) {
    const shoals = [];
    for (let i = 0; i < count; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      shoals.push({
        // On Level 1, keep shoals calm and spaced gently near the outer lanes
        x: isBeginner ? (i === 0 ? 0.18 : 0.82) : 0.12 + (i / count) * 0.78,
        y: isBeginner ? 0.74 + i * 0.08 : 0.71 + (i % 3) * 0.075,
        w: isBeginner ? 0.068 : 0.075 + Math.random() * 0.05,
        h: isBeginner ? 0.02 : 0.022 + Math.random() * 0.01,
        vx: dir * (isBeginner ? 0.018 : 0.068 + Math.random() * 0.055),
        phase: Math.random() * Math.PI * 2
      });
    }
    return shoals;
  }

  function spawnTargetStar() {
    const difficulty = Math.min(1, state.fixes / 18);
    let nextBase = CFG.MIN_ANGLE + 6 + Math.random() * (CFG.MAX_ANGLE - CFG.MIN_ANGLE - 12);
    // Avoid spawning right on top of the current arm angle
    if (Math.abs(nextBase - state.targetArmAngle) < 8) {
      nextBase = nextBase > 40 ? nextBase - 18 : nextBase + 18;
    }
    nextBase = Math.max(CFG.MIN_ANGLE + 2, Math.min(CFG.MAX_ANGLE - 2, nextBase));

    const name = STAR_NAMES[Math.floor(Math.random() * STAR_NAMES.length)];
    const isLevel1 = state.level === 1;
    state.star = {
      name,
      baseAngle: nextBase,
      liveAngle: nextBase,
      swayAmp: isLevel1 ? 0.35 : 0.6 + difficulty * 3.8,
      swayFreq: isLevel1 ? 0.55 : 0.75 + difficulty * 0.95,
      swayPhase: Math.random() * Math.PI * 2,
      xOffset: (Math.random() - 0.5) * 0.08
    };

    // Gentle mirror offset on Level 1, stronger on higher levels
    const maxOffset = isLevel1 ? 1.2 : 2.0 + difficulty * 4.5;
    const sign = Math.random() < 0.5 ? -1 : 1;
    const offset = sign * ((isLevel1 ? 0.8 : 1.2) + Math.random() * maxOffset);
    state.targetMirrorAngle = Math.max(CFG.MIN_MIRROR_ANGLE, Math.min(CFG.MAX_MIRROR_ANGLE, offset));

    // Reset per-fix countdown (relaxed on Level 1, tighter on Level 2+)
    state.fixTimeLimit = isLevel1 ? 20 : Math.max(8, 12 - (state.level - 2) * 1.5);
    state.fixTimer = state.fixTimeLimit;

    // Spawn a secondary dual target on Level 2+ in the opposite split lane
    if (state.level >= 2) {
      const secName = STAR_NAMES[(Math.floor(Math.random() * STAR_NAMES.length) + 3) % STAR_NAMES.length];
      state.secondaryStar = {
        name: secName,
        baseAngle: Math.max(CFG.MIN_ANGLE + 6, Math.min(CFG.MAX_ANGLE - 6, 80 - nextBase)),
        liveAngle: 80 - nextBase,
        xOffset: state.star.xOffset >= 0 ? -0.14 : 0.14,
        phase: Math.random() * Math.PI * 2
      };
    } else {
      state.secondaryStar = null;
    }
  }

  function addFloatingText(text, subtext, color) {
    state.floatingTexts.push({
      text,
      subtext: subtext || "",
      color,
      life: 1.35,
      maxLife: 1.35,
      yOffset: 0
    });
  }

  function emitParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 140;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: 1.5 + Math.random() * 2.8,
        color,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9
      });
    }
  }

  return {
    get() {
      return state;
    },

    startNewGame() {
      state.mode = "playing";
      state.score = 0;
      state.streak = 0;
      state.bestStreak = 0;
      state.fixes = 0;
      state.level = 1;
      state.lives = CFG.MAX_LIVES;
      state.energy = 100;
      state.energyDrainRate = 0;
      state.energyActionPulse = 0;
      state.systemTemp = 32;
      state.riskTempHeat = 0;
      state.overheatAlert = false;
      state.targetArmAngle = CFG.INITIAL_ANGLE;
      state.currentArmAngle = CFG.INITIAL_ANGLE;
      state.mirrorX = 0.5;
      state.mirrorY = CFG.HORIZON_Y_RATIO;
      state.targetMirrorAngle = 0;
      state.currentMirrorAngle = 0;
      state.photons = [];
      state.photonTimer = 0;
      state.shoals = createShoals(2, true);
      state.floatingTexts = [];
      state.particles = [];
      state.flashAlpha = 0;
      state.shakeTime = 0;
      state.lockCooldown = 0.25;
      spawnTargetStar();
    },

    setTargetArmAngle(deg) {
      const clamped = Math.max(CFG.MIN_ANGLE, Math.min(CFG.MAX_ANGLE, deg));
      const delta = Math.abs(clamped - state.targetArmAngle);
      if (delta > 0.15) {
        window.SextantAudio.tick();
      }
      if (state.mode === "playing" && delta > 0.01) {
        state.energy = Math.max(0, state.energy - delta * 0.28);
        state.energyActionPulse = 0.22;
      }
      state.targetArmAngle = clamped;
    },

    setTargetMirrorAngle(deg) {
      const clamped = Math.max(CFG.MIN_MIRROR_ANGLE, Math.min(CFG.MAX_MIRROR_ANGLE, deg));
      const delta = Math.abs(clamped - state.targetMirrorAngle);
      if (delta > 0.1) {
        window.SextantAudio.tick();
      }
      if (state.mode === "playing" && delta > 0.01) {
        state.energy = Math.max(0, state.energy - delta * 0.55);
        state.energyActionPulse = 0.28;
      }
      state.targetMirrorAngle = clamped;
    },

    setMirrorPosition(nx, ny) {
      const nextX = Math.max(0.18, Math.min(0.82, nx));
      const nextY = Math.max(0.28, Math.min(0.76, ny));
      const dist = Math.hypot(nextX - state.mirrorX, nextY - state.mirrorY);
      if (state.mode === "playing" && dist > 0.001) {
        state.energy = Math.max(0, state.energy - dist * 24);
        state.energyActionPulse = 0.28;
      }
      state.mirrorX = nextX;
      state.mirrorY = nextY;
    },

    update(dt) {
      state.time += dt;

      // Passive energy recharge when not actively adjusting
      if (state.energyActionPulse > 0) {
        state.energyActionPulse = Math.max(0, state.energyActionPulse - dt);
        state.energyDrainRate = 1;
      } else {
        state.energyDrainRate = 0;
        if (state.mode === "playing") {
          state.energy = Math.min(100, state.energy + dt * 5.5);
        }
      }

      // Smooth index arm & horizon mirror interpolation
      const lerpFactor = 1 - Math.exp(-CFG.ANGLE_LERP * dt);
      state.currentArmAngle += (state.targetArmAngle - state.currentArmAngle) * lerpFactor;
      state.currentMirrorAngle += (state.targetMirrorAngle - state.currentMirrorAngle) * lerpFactor;

      // Update moving shoal obstacles in the sea lanes
      for (let i = 0; i < state.shoals.length; i++) {
        const sh = state.shoals[i];
        sh.x += sh.vx * dt;
        if (sh.x > 1.08) sh.x = -0.08;
        if (sh.x < -0.08) sh.x = 1.08;
      }

      // Update overheating glass anodes and reset warning flags
      state.thermalWarning = false;
      let peakAnodeTemp = 0;
      for (let a = 0; a < state.anodes.length; a++) {
        const an = state.anodes[a];
        an.temp = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(state.time * 1.15 + an.phase));
        if (an.temp > peakAnodeTemp) peakAnodeTemp = an.temp;
        an.warning = false;
        // Warn if movable horizon mirror enters the dangerous temperature zone
        const md = Math.hypot(state.mirrorX - an.x, state.mirrorY - an.y);
        if (an.temp > 0.68 && md < an.dangerR + 0.04) {
          an.warning = true;
          state.thermalWarning = true;
          state.riskTempHeat = Math.min(48, state.riskTempHeat + dt * 20);
        }
      }

      // Cool down risk heat slowly when safe, update overall system temperature meter
      if (!state.thermalWarning) {
        state.riskTempHeat = Math.max(0, state.riskTempHeat - dt * 8);
      }
      state.systemTemp = Math.max(15, Math.min(100, peakAnodeTemp * 62 + state.riskTempHeat));
      state.overheatAlert = state.systemTemp >= 78 || state.thermalWarning;

      // Decay bumper wall hit flashes
      for (let w = 0; w < state.bumperWalls.length; w++) {
        if (state.bumperWalls[w].hitFlash > 0) {
          state.bumperWalls[w].hitFlash = Math.max(0, state.bumperWalls[w].hitFlash - dt * 3.2);
        }
      }

      // Emit moving tungsten photon pulses toward the mirror
      state.photonTimer += dt;
      if (state.photonTimer >= 0.42 && state.photons.length < 18) {
        state.photonTimer = 0;
        const startX = 0.5 + (Math.random() - 0.5) * 0.02;
        state.photons.push({
          x: startX,
          y: 0.94,
          vx: (state.mirrorX - startX) * 0.55,
          vy: -0.52,
          bounced: false,
          life: 2.6,
          maxLife: 2.6
        });
      }

      // Mirror surface normal (rotated by currentMirrorAngle * 2.2 to match visual tilt)
      const visualTiltRad = ((state.currentMirrorAngle * 2.2) * Math.PI) / 180;
      const nx = Math.sin(visualTiltRad);
      const ny = -Math.cos(visualTiltRad);

      for (let i = state.photons.length - 1; i >= 0; i--) {
        const p = state.photons[i];
        p.life -= dt;

        // 2 micro-steps per frame for reliable anti-tunneling reflection
        const subSteps = 2;
        const subDt = dt / subSteps;
        let removed = false;

        for (let s = 0; s < subSteps; s++) {
          p.x += p.vx * subDt;
          p.y += p.vy * subDt;

          // Check collision with moving shoals in the sea lanes
          if (!p.bounced) {
            for (let j = 0; j < state.shoals.length; j++) {
              const sh = state.shoals[j];
              if (Math.abs(p.x - sh.x) < sh.w * 0.55 && Math.abs(p.y - sh.y) < sh.h * 0.9) {
                emitParticles(p.x * state.viewW, p.y * state.viewH, "#ff9e5e", 5);
                removed = true;
                break;
              }
            }
            if (removed) break;
          }

          // Check collision with the movable/rotatable horizon mirror
          if (!p.bounced) {
            const dx = p.x - state.mirrorX;
            const dy = p.y - state.mirrorY;
            if (Math.abs(dx) < 0.055 && Math.abs(dy) < 0.035) {
              const dot = p.vx * nx + p.vy * ny;
              p.vx = (p.vx - 2 * dot * nx) * 1.02;
              p.vy = (p.vy - 2 * dot * ny) * 1.02;
              if (p.vy > -0.15) p.vy = -Math.abs(p.vy) - 0.25;
              p.bounced = true;
              p.bounceCount = (p.bounceCount || 0) + 1;
              p.life = Math.min(p.life, 2.0);
              state.energy = Math.min(100, state.energy + 0.8);
              if (state.mode === "playing") {
                state.score += 15;
                if (state.score > state.bestScore) {
                  state.bestScore = state.score;
                  saveBestScore(state.bestScore);
                }
              }
              emitParticles(p.x * state.viewW, p.y * state.viewH, CFG.COLORS.tungstenCore, 6);
              window.SextantAudio.tick();
            }
          }

          // Check proximity/collision with overheating glass anodes
          for (let a = 0; a < state.anodes.length; a++) {
            const an = state.anodes[a];
            const ad = Math.hypot(p.x - an.x, p.y - an.y);
            if (an.temp > 0.62 && ad < an.dangerR) {
              an.warning = true;
              state.thermalWarning = true;
            }
            if (ad < an.r * 0.95 && an.temp > 0.72) {
              emitParticles(p.x * state.viewW, p.y * state.viewH, "#ff683b", 8);
              state.riskTempHeat = Math.min(48, state.riskTempHeat + 3);
              removed = true;
              break;
            }
          }
          if (removed) break;

          // Check collision with angled bumper walls (indirect elastic rebound)
          for (let b = 0; b < state.bumperWalls.length; b++) {
            const wall = state.bumperWalls[b];
            const wx = wall.x2 - wall.x1;
            const wy = wall.y2 - wall.y1;
            const lenSq = wx * wx + wy * wy;
            if (lenSq === 0) continue;
            const t = Math.max(0, Math.min(1, ((p.x - wall.x1) * wx + (p.y - wall.y1) * wy) / lenSq));
            const cx = wall.x1 + t * wx;
            const cy = wall.y1 + t * wy;
            const dx = p.x - cx;
            const dy = p.y - cy;
            const dist = Math.hypot(dx, dy);

            if (dist < 0.018) {
              const len = Math.sqrt(lenSq);
              let wnx = -wy / len;
              let wny = wx / len;
              if (p.vx * wnx + p.vy * wny > 0) {
                wnx = -wnx;
                wny = -wny;
              }
              const dot = p.vx * wnx + p.vy * wny;
              const restitution = 0.96;
              p.vx = (p.vx - 2 * dot * wnx) * restitution;
              p.vy = (p.vy - 2 * dot * wny) * restitution;
              p.x = cx + wnx * 0.022;
              p.y = cy + wny * 0.022;
              p.bounced = true;
              p.bounceCount = (p.bounceCount || 0) + 1;
              wall.hitFlash = 1;
              if (state.mode === "playing" && p.bounceCount === 2) {
                state.score += 25;
                if (state.score > state.bestScore) {
                  state.bestScore = state.score;
                  saveBestScore(state.bestScore);
                }
              }
              emitParticles(cx * state.viewW, cy * state.viewH, CFG.COLORS.tungsten, 5);
              window.SextantAudio.tick();
              break;
            }
          }

          // Outer chamber boundary rebound so deflected photons can chain indirect bounces
          if (p.bounced) {
            if (p.x < 0.02) {
              p.x = 0.02;
              p.vx = Math.abs(p.vx) * 0.92;
            } else if (p.x > 0.98) {
              p.x = 0.98;
              p.vx = -Math.abs(p.vx) * 0.92;
            }
            if (p.y < 0.02) {
              p.y = 0.02;
              p.vy = Math.abs(p.vy) * 0.92;
            }
          }
        }

        if (removed || p.life <= 0 || p.x < -0.05 || p.x > 1.05 || p.y < -0.05 || p.y > 1.05) {
          state.photons.splice(i, 1);
        }
      }

      // Ocean swell sway on star altitude
      if (state.mode === "playing") {
        const sway = Math.sin(state.time * state.star.swayFreq + state.star.swayPhase) * state.star.swayAmp;
        state.star.liveAngle = state.star.baseAngle + sway;

        // Per-fix countdown timer
        state.fixTimer = Math.max(0, state.fixTimer - dt);
        if (state.fixTimer <= 0) {
          state.streak = 0;
          state.lives -= 1;
          state.riskTempHeat = Math.min(48, state.riskTempHeat + 14);
          state.flashAlpha = 0.2;
          state.flashColor = CFG.COLORS.danger;
          addFloatingText("TIME EXPIRED", "Signal lost", CFG.COLORS.danger);
          window.SextantAudio.playFix("miss");
          if (state.lives <= 0) {
            state.mode = "gameover";
            window.SextantAudio.playGameOver();
          } else {
            spawnTargetStar();
          }
        }
      } else {
        state.star.liveAngle = 38 + Math.sin(state.time * 0.5) * 4;
      }

      if (state.lockCooldown > 0) {
        state.lockCooldown = Math.max(0, state.lockCooldown - dt);
      }

      if (state.flashAlpha > 0) {
        state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.4);
      }

      if (state.shakeTime > 0) {
        state.shakeTime = Math.max(0, state.shakeTime - dt);
      }

      // Update floating texts
      for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
        const ft = state.floatingTexts[i];
        ft.life -= dt;
        ft.yOffset -= dt * 36;
        if (ft.life <= 0) state.floatingTexts.splice(i, 1);
      }

      // Update particles
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        if (p.life <= 0) state.particles.splice(i, 1);
      }
    },

    attemptLock(canvasWidth, canvasHeight) {
      if (state.mode !== "playing" || state.lockCooldown > 0) return null;
      state.lockCooldown = 0.35;

      const armError = Math.abs(state.currentArmAngle - state.star.liveAngle);
      const mirrorError = Math.abs(state.currentMirrorAngle);
      const error = armError + mirrorError * 0.7;
      const centerX = canvasWidth * CFG.ARC_CENTER_X_RATIO;
      const horizonY = canvasHeight * CFG.HORIZON_Y_RATIO;

      let quality = "miss";
      let points = 0;

      if (error <= CFG.PERFECT_THRESHOLD) {
        quality = "perfect";
        state.streak += 1;
        state.fixes += 1;
        points = CFG.SCORE_PERFECT + (state.streak - 1) * CFG.STREAK_BONUS;
        state.score += points;
        state.energy = Math.min(100, state.energy + 18);
        state.flashAlpha = 0.22;
        state.flashColor = CFG.COLORS.tungstenCore;
        addFloatingText("PERFECT FIX", `+${points}  (${error.toFixed(1)}° err)`, CFG.COLORS.tungstenCore);
        emitParticles(centerX, horizonY, CFG.COLORS.tungstenCore, 22);
      } else if (error <= CFG.GREAT_THRESHOLD) {
        quality = "great";
        state.streak += 1;
        state.fixes += 1;
        points = CFG.SCORE_GREAT + (state.streak - 1) * Math.round(CFG.STREAK_BONUS * 0.7);
        state.score += points;
        state.energy = Math.min(100, state.energy + 10);
        state.flashAlpha = 0.14;
        state.flashColor = CFG.COLORS.tungsten;
        addFloatingText("GREAT FIX", `+${points}  (${error.toFixed(1)}° err)`, CFG.COLORS.tungsten);
        emitParticles(centerX, horizonY, CFG.COLORS.tungsten, 14);
      } else if (error <= CFG.GOOD_THRESHOLD) {
        quality = "good";
        state.streak += 1;
        state.fixes += 1;
        points = CFG.SCORE_GOOD;
        state.score += points;
        addFloatingText("GOOD FIX", `+${points}  (${error.toFixed(1)}° err)`, CFG.COLORS.brassLight);
        emitParticles(centerX, horizonY, CFG.COLORS.brassLight, 8);
      } else {
        quality = "miss";
        state.streak = 0;
        state.lives -= 1;
        state.riskTempHeat = Math.min(48, state.riskTempHeat + 18);
        state.flashAlpha = 0.2;
        state.flashColor = CFG.COLORS.danger;
        state.shakeTime = 0.22;
        state.shakeMag = 6;
        addFloatingText("OFF HORIZON", `${error.toFixed(1)}° off`, CFG.COLORS.danger);
        emitParticles(centerX, horizonY, CFG.COLORS.danger, 12);
      }

      if (state.streak > state.bestStreak) {
        state.bestStreak = state.streak;
      }

      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        saveBestScore(state.bestScore);
      }

      window.SextantAudio.playFix(quality);

      if (state.lives <= 0) {
        state.mode = "gameover";
        window.SextantAudio.playGameOver();
      } else {
        // Level up every 3 successful fixes
        const nextLevel = 1 + Math.floor(state.fixes / 3);
        if (nextLevel > state.level) {
          state.level = nextLevel;
          state.shoals = createShoals(Math.min(6, state.level === 2 ? 5 : 2 + state.level), false);
          addFloatingText(`LEVEL ${state.level}`, state.level === 2 ? "Split Lanes & Dual Targets!" : "High Velocity Lab!", CFG.COLORS.tungstenCore);
        }
        spawnTargetStar();
      }

      return { quality, error, points };
    }
  };
})();
