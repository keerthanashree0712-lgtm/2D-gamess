window.SEXTANT_CONFIG = {
  // Altitude angle bounds (degrees)
  MIN_ANGLE: 5,
  MAX_ANGLE: 75,
  INITIAL_ANGLE: 32,

  // Horizon mirror tilt bounds (degrees)
  MIN_MIRROR_ANGLE: -8,
  MAX_MIRROR_ANGLE: 8,
  MIRROR_KEY_SPEED: 10, // deg/sec with Q/E

  // Sextant geometry ratios (relative to viewport)
  HORIZON_Y_RATIO: 0.62,
  ARC_CENTER_X_RATIO: 0.5,
  ARC_CENTER_Y_RATIO: 0.62,

  // Difficulty & gameplay
  MAX_LIVES: 3,
  PERFECT_THRESHOLD: 0.9, // degrees
  GREAT_THRESHOLD: 2.2,
  GOOD_THRESHOLD: 4.2,

  // Scoring
  SCORE_PERFECT: 300,
  SCORE_GREAT: 180,
  SCORE_GOOD: 90,
  STREAK_BONUS: 35,

  // Controls
  KEY_SPEED: 28, // deg/sec
  KEY_FINE_SPEED: 8, // deg/sec when holding Shift
  ANGLE_LERP: 14, // smoothing factor

  // Visual palette
  COLORS: {
    skyTop: "#070b13",
    skyMid: "#101726",
    skyHorizon: "#1e273a",
    oceanTop: "#0c1320",
    oceanBottom: "#060910",
    brassLight: "#f0d391",
    brassMid: "#c89d54",
    brassDark: "#6a4c1d",
    tungstenCore: "#fff4cf",
    tungsten: "#ffae42",
    tungstenDeep: "#d96b14",
    starBlue: "#cfe4ff",
    starGold: "#ffe4b0",
    danger: "#ff6b4a",
    textMain: "#f4ebd8",
    textMuted: "#a69b86"
  },

  STORAGE_KEY: "tungsten_glow_sextant_best_v1"
};
