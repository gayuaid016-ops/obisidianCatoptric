export const CONFIG = {
  WORLD_WIDTH: 1280,
  WORLD_HEIGHT: 720,
  BACKGROUND_COLOR: '#08090c',
  FIXED_TIMESTEP: 1 / 60, // 60 Hz fixed update step
  MAX_DELTA_TIME: 0.05, // Clamp frame delta (seconds) to avoid spiral of death
  SHOW_DEBUG_HUD: true,
  PALETTE: {
    skyTop: '#07080d',
    skyMid: '#12101c',
    skyHorizon: '#2a1218',
    magmaGlow: '#ff5a26',
    magmaCore: '#ffb347',
    farRidge: '#0e0f17',
    midQuarry: '#141724',
    obsidianBase: '#11141f',
    obsidianDark: '#090b12',
    obsidianFacet: '#1d2233',
    obsidianEdge: '#6ee7f9',
    obsidianViolet: '#9d7cff',
  },
};
