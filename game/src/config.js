// TUMBLEWORKS — configuration: world size, physics constants, palette.
// One job: every tunable number in one place so the other files stay logic-only.
export const WORLD = {
  width: 1280,
  height: 720,
  groundY: 648,
  gravity: 980,
  maxBodies: 160,
  substeps: 2,
  solverIterations: 6,
  linearDamping: 0.995,
  angularDamping: 0.985,
  sleepSpeed: 6,
};

export const PALETTE = {
  skyTop: '#1d3a5f',
  skyMid: '#2e5d8a',
  skyBottom: '#7fb2d9',
  hillFar: '#3f6b4f',
  hillNear: '#2c5238',
  ground: '#8a6b46',
  groundTop: '#a8875c',
  groundDark: '#6b4f33',
  pit: '#1a1210',
  hudPanel: 'rgba(12, 20, 32, 0.82)',
  hudBorder: 'rgba(255, 255, 255, 0.16)',
  hudText: '#eef4fb',
  hudMuted: '#9db4cc',
  accent: '#ffc53d',
  accent2: '#4dd0e1',
  danger: '#ff5a4e',
  star: '#ffe066',
};

export const TOOL_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export const SCORE = {
  targetToppled: 150,
  challengeComplete: 500,
  chaosPerEnergy: 1,
  starTouch: 250,
};
