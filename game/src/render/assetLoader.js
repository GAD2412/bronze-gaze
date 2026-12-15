/**
 * Asynchronous raster WebP preloader for BRONZE GAZE with deterministic readiness promise
 * and graceful null return when any image is missing (triggers procedural fallback).
 */

const MANIFEST = {
  units: {
    shieldwright: './assets/units/shieldwright.webp',
    glasswright: './assets/units/glasswright.webp',
    hooklancer: './assets/units/hooklancer.webp',
    sunseer: './assets/units/sunseer.webp',
    cogHound: './assets/units/cogHound.webp',
    lensSentinel: './assets/units/lensSentinel.webp',
    bellGolem: './assets/units/bellGolem.webp',
    sparkMoth: './assets/units/sparkMoth.webp',
    bellCaptain: './assets/units/bellCaptain.webp',
    pylon: './assets/units/pylon.webp',
  },
  portraits: {
    shieldwright: './assets/portraits/shieldwright.webp',
    glasswright: './assets/portraits/glasswright.webp',
    hooklancer: './assets/portraits/hooklancer.webp',
    sunseer: './assets/portraits/sunseer.webp',
    cogHound: './assets/portraits/cogHound.webp',
    lensSentinel: './assets/portraits/lensSentinel.webp',
    bellGolem: './assets/portraits/bellGolem.webp',
    sparkMoth: './assets/portraits/sparkMoth.webp',
    bellCaptain: './assets/portraits/bellCaptain.webp',
    pylon: './assets/portraits/pylon.webp',
  },
  boss: {
    headP1: './assets/boss/aurex_head_p1.webp',
    headP3: './assets/boss/aurex_head_p3.webp',
    handL: './assets/boss/aurex_hand_left.webp',
    handR: './assets/boss/aurex_hand_right.webp',
  },
  backdrops: {
    sandstoneNoon: './assets/backdrops/m1.webp',
    morningCliff: './assets/backdrops/m2.webp',
    verdigrisHall: './assets/backdrops/m3.webp',
    sunsetCauseway: './assets/backdrops/m4.webp',
    goldenDusk: './assets/backdrops/m5.webp',
  },
  tiles: {
    sand1: './assets/tiles/sand1.webp',
    sand2: './assets/tiles/sand2.webp',
    sand3: './assets/tiles/sand3.webp',
    bridge: './assets/tiles/bridge.webp',
  },
};

const loaded = {
  units: {},
  portraits: {},
  boss: {},
  backdrops: {},
  tiles: {},
};

let loadPromise = null;

function loadImage(url) {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => (img.naturalWidth > 0 ? resolve(img) : resolve(null));
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function loadAllAssets() {
  if (loadPromise) return loadPromise;
  const tasks = [];
  for (const [cat, entries] of Object.entries(MANIFEST)) {
    for (const [key, url] of Object.entries(entries)) {
      tasks.push(
        loadImage(url).then((img) => {
          if (img) loaded[cat][key] = img;
        }),
      );
    }
  }
  loadPromise = Promise.all(tasks).then(() => loaded);
  return loadPromise;
}

export function getAsset(category, key) {
  return loaded[category]?.[key] || null;
}
