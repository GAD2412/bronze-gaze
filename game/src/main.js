/**
 * BRONZE GAZE — Main entry, fixed-step render/animation loop, and battle controller.
 */

import { applyAction, createBattle } from './rules/battleState.js';
import { reachableTiles, pathTo } from './rules/pathfinding.js';
import { getUnitAbilities } from './rules/unitAbilities.js';
import { forecast, previewIntents } from './rules/combatForecast.js';
import { unitAt } from './rules/battlefield.js';
import { getMission } from './campaign/missionMaps.js';
import { createCamera, fitBoardCamera, updateCamera } from './render/isoProjection.js';
import { drawBackdrop, drawBattlefield } from './render/battlefieldRenderer.js';
import { drawGroundOverlays, drawTopOverlays } from './render/tacticalOverlays.js';
import { drawActiveBeams } from './render/beamVfx.js';
import { createParticlePool } from './render/particles.js';
import { createCombatAnimator } from './render/combatAnimator.js';
import { createBattleHud } from './ui/battleHud.js';
import { attachInput } from './input.js';
import { buildShotScene } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotId = params.get('shot');
const shotTime = Number.parseFloat(params.get('t') ?? '240') || 240;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hudRoot = document.getElementById('hud-root');

const cam = createCamera();
const particles = createParticlePool(200);
const animator = createCombatAnimator(particles, cam);

let state = createBattle(getMission('m1'));
const ui = {
  selectedUnitId: 'ysolde',
  selectedUnit: null,
  activeAbility: null,
  validTargets: [],
  reachable: null,
  hoverTile: null,
  hoverPath: null,
  hoverCost: null,
  hoveredEnemy: null,
  forecast: null,
  invalidReason: null,
  hintMessage: '',
  mirrorOrient: '/',
  fastMode: false,
  showHelp: false,
  intentPreview: null,
  busy: false,
  animatingEnemyPhase: false,
  drawGroundOverlays: null,
};

let hudDirty = true;

function syncDerivedUi() {
  ui.selectedUnit =
    state.units.find((u) => u.id === ui.selectedUnitId && u.hp > 0 && u.alive !== false) || null;

  if (ui.selectedUnit && ui.selectedUnit.side === 'squad' && state.phase === 'player') {
    ui.reachable =
      !ui.selectedUnit.moved && !ui.selectedUnit.acted
        ? reachableTiles(state, ui.selectedUnit)
        : null;
  } else {
    ui.reachable = null;
  }

  if (ui.selectedUnit && ui.activeAbility) {
    const abs = getUnitAbilities(state, ui.selectedUnit);
    ui.activeAbility = abs.find((a) => a.id === ui.activeAbility.id) || null;
    ui.validTargets = ui.activeAbility ? ui.activeAbility.validTargets(state, ui.selectedUnit) : [];
  } else {
    ui.validTargets = [];
  }

  ui.intentPreview = previewIntents(state);
  updateHoverEvaluation();
  hudDirty = true;
}

function updateHoverEvaluation() {
  ui.hoverPath = null;
  ui.hoverCost = null;
  ui.forecast = null;
  ui.invalidReason = null;
  ui.hoveredEnemy = null;

  if (!ui.hoverTile) return;
  const { x, y } = ui.hoverTile;
  const occupant = unitAt(state, x, y);
  if (occupant && occupant.side === 'choir') {
    ui.hoveredEnemy = occupant;
  }

  if (ui.selectedUnit && ui.activeAbility) {
    const isValid = ui.validTargets.some((t) => t.x === x && t.y === y);
    if (isValid) {
      const action = ui.activeAbility.buildAction(ui.selectedUnit, ui.hoverTile, {
        orient: ui.mirrorOrient,
      });
      ui.forecast = forecast(state, action);
      ui.hintMessage = `Click to execute ${ui.activeAbility.name} · Right-click or Esc to cancel`;
    } else {
      ui.invalidReason = ui.activeAbility.invalidReason(state, ui.selectedUnit, ui.hoverTile);
      ui.hintMessage = ui.invalidReason;
    }
    return;
  }

  if (ui.selectedUnit && ui.reachable) {
    const path = pathTo(ui.reachable, ui.hoverTile);
    if (path && path.length > 1) {
      ui.hoverPath = path;
      ui.hoverCost = ui.reachable.get(`${x},${y}`).cost;
      ui.hintMessage = `Move ${ui.selectedUnit.name} to (${x},${y}) · Cost ${ui.hoverCost}/${ui.selectedUnit.mov}`;
    } else if (x !== ui.selectedUnit.x || y !== ui.selectedUnit.y) {
      ui.hintMessage = occupant ? `${occupant.name} (HP ${occupant.hp}/${occupant.maxHp})` : 'Tile not reachable';
    }
  }
}

function executeAction(action) {
  if (animator.isBusy()) return false;
  const res = applyAction(state, action);
  if (!res.ok) {
    ui.hintMessage = res.reason;
    hudDirty = true;
    return false;
  }
  const boardSnapshot = state.board;
  state = res.state;
  ui.activeAbility = null;
  animator.enqueue(res.events, boardSnapshot);
  if (action.type === 'endTurn') {
    ui.animatingEnemyPhase = true;
    animator.showBanner('ENEMY PHASE', 650);
  }
  syncDerivedUi();
  return true;
}

const hud = createBattleHud(hudRoot, {
  onSelectUnit(id) {
    if (animator.isBusy()) return;
    ui.selectedUnitId = id;
    ui.activeAbility = null;
    syncDerivedUi();
  },
  onSelectAbility(abilityId) {
    if (animator.isBusy() || !ui.selectedUnit || ui.selectedUnit.acted) return;
    if (ui.activeAbility?.id === abilityId) {
      ui.activeAbility = null;
    } else {
      const abs = getUnitAbilities(state, ui.selectedUnit);
      ui.activeAbility = abs.find((a) => a.id === abilityId) || null;
      if (ui.activeAbility?.id === 'bulwark') {
        ui.hoverTile = { x: ui.selectedUnit.x, y: ui.selectedUnit.y };
      }
    }
    syncDerivedUi();
  },
  onUndoMove() {
    if (!ui.selectedUnit) return;
    executeAction({ type: 'undoMove', unitId: ui.selectedUnit.id });
  },
  onEndTurn() {
    executeAction({ type: 'endTurn' });
  },
  onToggleFast() {
    ui.fastMode = !ui.fastMode;
    animator.setFastMode(ui.fastMode);
    hudDirty = true;
  },
  onToggleHelp() {
    ui.showHelp = !ui.showHelp;
    hudDirty = true;
  },
  onRetry() {
    state = createBattle(getMission('m1'));
    ui.selectedUnitId = 'ysolde';
    ui.activeAbility = null;
    ui.showHelp = false;
    syncDerivedUi();
  },
});

ui.drawGroundOverlays = (c, camera) => drawGroundOverlays(c, state, camera, ui);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  fitBoardCamera(cam, state.board, w, h);
}

window.addEventListener('resize', resize);

attachInput(
  canvas,
  () => state.board,
  () => cam,
  {
    onHoverTile(tile) {
      ui.hoverTile = tile;
      updateHoverEvaluation();
      hudDirty = true;
    },
    onClickTile(tile) {
      if (animator.isBusy() || state.phase !== 'player' || !tile) return;

      if (ui.selectedUnit && ui.activeAbility) {
        const isValid = ui.validTargets.some((t) => t.x === tile.x && t.y === tile.y);
        if (isValid) {
          const action = ui.activeAbility.buildAction(ui.selectedUnit, tile, {
            orient: ui.mirrorOrient,
          });
          executeAction(action);
        } else {
          ui.hintMessage = ui.activeAbility.invalidReason(state, ui.selectedUnit, tile);
          hudDirty = true;
        }
        return;
      }

      const clickedUnit = unitAt(state, tile.x, tile.y);
      if (clickedUnit && clickedUnit.side === 'squad') {
        ui.selectedUnitId = clickedUnit.id;
        ui.activeAbility = null;
        syncDerivedUi();
        return;
      }

      if (ui.selectedUnit && ui.reachable) {
        const path = pathTo(ui.reachable, tile);
        if (path && path.length > 1) {
          executeAction({ type: 'move', unitId: ui.selectedUnit.id, to: tile });
        } else {
          ui.hintMessage = clickedUnit ? `${clickedUnit.name} (HP ${clickedUnit.hp}/${clickedUnit.maxHp})` : 'Tile not reachable';
          hudDirty = true;
        }
      }
    },
    onCancel() {
      if (ui.showHelp) {
        ui.showHelp = false;
        hudDirty = true;
      } else if (ui.activeAbility) {
        ui.activeAbility = null;
        syncDerivedUi();
      } else {
        ui.selectedUnitId = null;
        syncDerivedUi();
      }
    },
    onAbilityHotkey(idx) {
      if (!ui.selectedUnit || ui.selectedUnit.acted || animator.isBusy()) return;
      const abs = getUnitAbilities(state, ui.selectedUnit);
      if (abs[idx]) {
        ui.activeAbility = abs[idx];
        syncDerivedUi();
      }
    },
    onNextUnit() {
      if (animator.isBusy()) return;
      const squad = state.units.filter((u) => u.side === 'squad' && u.hp > 0 && !u.acted);
      if (squad.length === 0) return;
      const idx = squad.findIndex((u) => u.id === ui.selectedUnitId);
      ui.selectedUnitId = squad[(idx + 1) % squad.length].id;
      ui.activeAbility = null;
      syncDerivedUi();
    },
    onRotateMirror() {
      ui.mirrorOrient = ui.mirrorOrient === '/' ? '\\' : '/';
      updateHoverEvaluation();
      hudDirty = true;
    },
    onUndoMove() {
      if (ui.selectedUnit) executeAction({ type: 'undoMove', unitId: ui.selectedUnit.id });
    },
    onEndTurn() {
      if (state.phase === 'player') executeAction({ type: 'endTurn' });
    },
    onToggleFast() {
      ui.fastMode = !ui.fastMode;
      animator.setFastMode(ui.fastMode);
      hudDirty = true;
    },
    onToggleHelp() {
      ui.showHelp = !ui.showHelp;
      hudDirty = true;
    },
  },
);

function renderFrame(dtMs, nowMs) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  updateCamera(cam, dtMs);
  particles.update(dtMs);
  const wasBusy = ui.busy;
  const anim = animator.update(dtMs, state);
  ui.busy = animator.isBusy();
  if (!ui.busy && ui.animatingEnemyPhase) {
    ui.animatingEnemyPhase = false;
    hudDirty = true;
  }
  if (wasBusy !== ui.busy) hudDirty = true;

  drawBackdrop(ctx, w, h, state.palette || 'sandstoneNoon', nowMs);
  drawBattlefield(ctx, state, cam, anim, ui, nowMs);
  drawTopOverlays(ctx, state, cam, ui);
  drawActiveBeams(ctx, state, cam, anim.activeBeams, anim.activeArcs, nowMs);
  particles.draw(ctx);
  animator.drawPopupsAndBanner(ctx, w, h);

  if (hudDirty) {
    hud.update(state, ui);
    hudDirty = false;
  }
}

if (shotId) {
  const scene = buildShotScene(shotId);
  state = scene.state;
  ui.selectedUnitId = scene.selectedUnitId;
  ui.animatingEnemyPhase = Boolean(scene.animatingEnemyPhase);
  resize();
  if (scene.activeAbilityId) {
    const unit = state.units.find((u) => u.id === ui.selectedUnitId);
    const abs = unit ? getUnitAbilities(state, unit) : [];
    ui.activeAbility = abs.find((a) => a.id === scene.activeAbilityId) || null;
  }
  ui.hoverTile = scene.hoverTile;
  syncDerivedUi();
  if (scene.events.length > 0) {
    animator.enqueue(scene.events, state.board);
    for (let t = 0; t < shotTime; t += 16) {
      renderFrame(16, t);
    }
    if (scene.animatingEnemyPhase) ui.animatingEnemyPhase = true;
    hudDirty = true;
  }
  let paints = 0;
  function paintShot() {
    renderFrame(0, shotTime);
    paints += 1;
    if (paints < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintShot);
} else {
  resize();
  syncDerivedUi();
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(50, now - last);
    last = now;
    renderFrame(dt, now);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
