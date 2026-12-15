/**
 * BRONZE GAZE — Main entry, fixed-step render/animation loop, scene switching, and battle controller.
 */

import { applyAction, createBattle } from './rules/battleState.js';
import { reachableTiles, pathTo } from './rules/pathfinding.js';
import { getUnitAbilities } from './rules/unitAbilities.js';
import { forecast, previewIntents } from './rules/combatForecast.js';
import { unitAt } from './rules/battlefield.js';
import { getMission } from './campaign/missionMaps.js';
import {
  UPGRADE_PAIRS,
  chooseUpgrade,
  loadSave,
  recordVictory,
  resetSave,
} from './campaign/campaignProgression.js';
import { createCamera, fitBoardCamera, updateCamera } from './render/isoProjection.js';
import { loadAllAssets } from './render/assetLoader.js';
import { drawBackdrop, drawBattlefield } from './render/battlefieldRenderer.js';
import { renderColossusHead } from './render/colossusArt.js';
import { drawGroundOverlays, drawTopOverlays } from './render/tacticalOverlays.js';
import { drawActiveBeams } from './render/beamVfx.js';
import { createParticlePool } from './render/particles.js';
import { createCombatAnimator } from './render/combatAnimator.js';
import { createAudio } from './audio.js';
import { createBattleHud } from './ui/battleHud.js';
import { summarizeEnemyEvents } from './ui/forecastPanel.js';
import { renderCampaignScreen, renderTitleScreen, renderVictoryScreen } from './ui/screens.js';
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
const audio = createAudio();
const animator = createCombatAnimator(particles, cam, audio);

let save = loadSave();
let currentScreen = 'title';
let currentMissionId = 'm1';
let pendingUpgradeMissionId = null;
let state = createBattle(getMission('m1'), save.upgrades);
let hud = null;

const ui = {
  selectedUnitId: 'ysolde',
  selectedUnit: null,
  activeAbility: null,
  validTargets: [],
  abilityThreatTargets: [],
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
  muted: false,
  hintDismissed: false,
  showHelp: false,
  timeMs: 0,
  intentPreview: null,
  busy: false,
  animatingEnemyPhase: false,
  enemyPhaseSummary: [],
  drawGroundOverlays: null,
};

let hudDirty = true;

function syncDerivedUi() {
  ui.selectedUnit =
    state.units.find((u) => u.id === ui.selectedUnitId && u.hp > 0 && u.alive !== false) || null;

  const isEnemyPhase = Boolean(ui.animatingEnemyPhase || state.phase === 'enemy');
  if (!isEnemyPhase && ui.selectedUnit && ui.selectedUnit.side === 'squad' && state.phase === 'player') {
    ui.reachable =
      !ui.selectedUnit.moved && !ui.selectedUnit.acted
        ? reachableTiles(state, ui.selectedUnit)
        : null;
  } else {
    ui.reachable = null;
  }

  if (!isEnemyPhase && ui.selectedUnit && ui.selectedUnit.side === 'squad' && state.phase === 'player' && !ui.selectedUnit.acted) {
    const abs = getUnitAbilities(state, ui.selectedUnit);
    const seen = new Set();
    const threats = [];
    for (const ab of abs) {
      for (const t of ab.validTargets(state, ui.selectedUnit)) {
        const k = `${t.x},${t.y}`;
        if (!seen.has(k)) {
          seen.add(k);
          threats.push(t);
        }
      }
    }
    ui.abilityThreatTargets = threats;
  } else {
    ui.abilityThreatTargets = [];
  }

  if (!isEnemyPhase && ui.selectedUnit && ui.activeAbility) {
    const abs = getUnitAbilities(state, ui.selectedUnit);
    ui.activeAbility = abs.find((a) => a.id === ui.activeAbility.id) || null;
    ui.validTargets = ui.activeAbility ? ui.activeAbility.validTargets(state, ui.selectedUnit) : [];
  } else {
    if (isEnemyPhase) ui.activeAbility = null;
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

  if (ui.animatingEnemyPhase || state.phase === 'enemy') {
    ui.hintMessage = '';
    return;
  }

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
  ui.hintDismissed = true;
  animator.enqueue(res.events, boardSnapshot);
  if (action.type === 'endTurn') {
    ui.animatingEnemyPhase = true;
    ui.enemyPhaseSummary = summarizeEnemyEvents(res.events, state);
    ui.hintMessage = '';
    animator.showBanner('ENEMY PHASE', 650);
  }
  if (state.phase === 'won' && state.missionId !== 'm5') audio.playVictory();
  else if (state.phase === 'lost') audio.playDefeat();
  syncDerivedUi();
  return true;
}

function showTitle() {
  currentScreen = 'title';
  hud = null;
  renderTitleScreen(hudRoot, save, {
    onOpenCampaign: () => showCampaign(null),
    onResetCampaign: () => {
      save = resetSave();
      showCampaign(null);
    },
  });
}

function showVictory(stats) {
  currentScreen = 'victory';
  hud = null;
  renderVictoryScreen(hudRoot, save, stats, {
    onPlayAgain: () => {
      save = resetSave();
      showCampaign(null);
    },
    onOpenCampaign: () => showCampaign(null),
  });
}

function showCampaign(upgradeMissionId = null) {
  currentScreen = 'campaign';
  pendingUpgradeMissionId = upgradeMissionId;
  hud = null;
  renderCampaignScreen(hudRoot, save, pendingUpgradeMissionId, {
    onStartMission: (missionId) => startMission(missionId),
    onResetCampaign: () => {
      save = resetSave();
      showCampaign(null);
    },
    onBackToTitle: () => showTitle(),
    onChooseUpgrade: (mId, upgradeId) => {
      save = chooseUpgrade(save, mId, upgradeId);
      showCampaign(null);
    },
  });
}

function mountBattleHud() {
  hud = createBattleHud(hudRoot, {
    onSelectUnit(id) {
      if (animator.isBusy()) return;
      audio.unlock();
      audio.playSelect();
      ui.selectedUnitId = id;
      ui.activeAbility = null;
      syncDerivedUi();
    },
    onSelectAbility(abilityId) {
      if (animator.isBusy() || !ui.selectedUnit || ui.selectedUnit.acted) return;
      audio.unlock();
      audio.playSelect();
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
      audio.unlock();
      executeAction({ type: 'endTurn' });
    },
    onToggleFast() {
      ui.fastMode = !ui.fastMode;
      animator.setFastMode(ui.fastMode);
      hudDirty = true;
    },
    onToggleMute() {
      audio.unlock();
      ui.muted = audio.toggleMute();
      hudDirty = true;
    },
    onDismissHint() {
      ui.hintDismissed = true;
      hudDirty = true;
    },
    onToggleHelp() {
      ui.showHelp = !ui.showHelp;
      hudDirty = true;
    },
    onOpenCampaign() {
      if (animator.isBusy()) return;
      showCampaign(null);
    },
    onRetry() {
      startMission(currentMissionId);
    },
    onPlayAgain() {
      save = resetSave();
      showCampaign(null);
    },
    onPostBattle(isWin) {
      if (isWin) {
        const mission = getMission(currentMissionId);
        save = recordVictory(save, currentMissionId, mission.number);
        if (currentMissionId === 'm5') {
          const lostCount = state.units.filter((u) => u.side === 'squad' && (u.hp <= 0 || u.alive === false)).length;
          showVictory({ turns: state.turn, unitsLost: lostCount });
          return;
        }
        const pair = UPGRADE_PAIRS[currentMissionId];
        const hasChosenFromPair = pair?.options.some((o) => save.upgrades.includes(o.id));
        showCampaign(pair && !hasChosenFromPair ? currentMissionId : null);
      } else {
        showCampaign(null);
      }
    },
  });
}

function startMission(missionId) {
  currentMissionId = missionId;
  currentScreen = 'battle';
  state = createBattle(getMission(missionId), save.upgrades);
  ui.selectedUnitId = 'ysolde';
  ui.activeAbility = null;
  ui.hoverTile = null;
  ui.showHelp = false;
  ui.hintDismissed = false;
  ui.animatingEnemyPhase = false;
  mountBattleHud();
  resize();
  syncDerivedUi();
}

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
      if (currentScreen !== 'battle') return;
      ui.hoverTile = tile;
      updateHoverEvaluation();
      hudDirty = true;
    },
    onClickTile(tile) {
      if (currentScreen !== 'battle' || animator.isBusy() || state.phase !== 'player' || !tile) return;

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
        audio.playSelect();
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
      if (currentScreen !== 'battle') return;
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
      if (currentScreen !== 'battle' || !ui.selectedUnit || ui.selectedUnit.acted || animator.isBusy()) return;
      const abs = getUnitAbilities(state, ui.selectedUnit);
      if (abs[idx]) {
        ui.activeAbility = abs[idx];
        syncDerivedUi();
      }
    },
    onNextUnit() {
      if (currentScreen !== 'battle' || animator.isBusy()) return;
      const squad = state.units.filter((u) => u.side === 'squad' && u.hp > 0 && !u.acted);
      if (squad.length === 0) return;
      const idx = squad.findIndex((u) => u.id === ui.selectedUnitId);
      ui.selectedUnitId = squad[(idx + 1) % squad.length].id;
      ui.activeAbility = null;
      syncDerivedUi();
    },
    onRotateMirror() {
      if (currentScreen !== 'battle') return;
      ui.mirrorOrient = ui.mirrorOrient === '/' ? '\\' : '/';
      updateHoverEvaluation();
      hudDirty = true;
    },
    onUndoMove() {
      if (currentScreen === 'battle' && ui.selectedUnit) {
        executeAction({ type: 'undoMove', unitId: ui.selectedUnit.id });
      }
    },
    onEndTurn() {
      if (currentScreen === 'battle' && state.phase === 'player') executeAction({ type: 'endTurn' });
    },
    onToggleFast() {
      if (currentScreen !== 'battle') return;
      ui.fastMode = !ui.fastMode;
      animator.setFastMode(ui.fastMode);
      hudDirty = true;
    },
    onToggleMute() {
      audio.unlock();
      ui.muted = audio.toggleMute();
      hudDirty = true;
    },
    onUserGesture() {
      audio.unlock();
    },
    onToggleHelp() {
      if (currentScreen !== 'battle') return;
      ui.showHelp = !ui.showHelp;
      hudDirty = true;
    },
  },
);

function renderFrame(dtMs, nowMs) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  ui.timeMs = nowMs;
  updateCamera(cam, dtMs);
  particles.update(dtMs);

  const palette = currentScreen === 'title' || currentScreen === 'victory'
    ? 'goldenDusk'
    : (state.palette || 'sandstoneNoon');
  drawBackdrop(ctx, w, h, palette, nowMs);

  if (currentScreen === 'title' || currentScreen === 'victory') {
    renderColossusHead(
      ctx,
      w * 0.5,
      h * 0.44,
      Math.min(480, w * 0.42),
      Math.min(340, h * 0.44),
      {
        phase: currentScreen === 'victory' ? 3 : 1,
        isCharging: currentScreen === 'title',
        isDying: currentScreen === 'victory',
        timeMs: nowMs,
        hp: currentScreen === 'victory' ? 0 : 16,
        maxHp: 16,
        showBar: false,
        withCollar: true,
      },
    );
  }

  if (currentScreen === 'battle') {
    const wasBusy = ui.busy;
    const anim = animator.update(dtMs, state);
    ui.busy = animator.isBusy();
    if (!ui.busy && ui.animatingEnemyPhase) {
      ui.animatingEnemyPhase = false;
      ui.enemyPhaseSummary = [];
      syncDerivedUi();
      hudDirty = true;
    }
    if (wasBusy !== ui.busy) hudDirty = true;

    drawBattlefield(ctx, state, cam, anim, ui, nowMs);
    drawTopOverlays(ctx, state, cam, ui);
    drawActiveBeams(ctx, state, cam, anim.activeBeams, anim.activeArcs, nowMs, anim.activeRings, anim.strikeArcs);
    particles.draw(ctx);
    animator.drawPopupsAndBanner(ctx, w, h, Boolean(state.boss));

    if (hudDirty && hud) {
      hud.update(state, ui);
      hudDirty = false;
    }
  }
}

async function boot() {
  await loadAllAssets();
  if (shotId) {
    const scene = buildShotScene(shotId);
    state = scene.state;
    if (scene.screen === 'title') {
      save = scene.save || save;
      resize();
      showTitle();
    } else if (scene.screen === 'victory') {
      save = scene.save || save;
      resize();
      showVictory(scene.stats || { turns: 8, unitsLost: 1 });
    } else if (scene.screen === 'campaign') {
      save = scene.save;
      resize();
      showCampaign(scene.pendingUpgradeMissionId);
    } else {
      currentScreen = 'battle';
      mountBattleHud();
      ui.selectedUnitId = scene.selectedUnitId;
      ui.animatingEnemyPhase = Boolean(scene.animatingEnemyPhase);
      ui.enemyPhaseSummary = ui.animatingEnemyPhase
        ? summarizeEnemyEvents(scene.events, state)
        : [];
      resize();
      if (!ui.animatingEnemyPhase && scene.activeAbilityId) {
        const unit = state.units.find((u) => u.id === ui.selectedUnitId);
        const abs = unit ? getUnitAbilities(state, unit) : [];
        ui.activeAbility = abs.find((a) => a.id === scene.activeAbilityId) || null;
      } else {
        ui.activeAbility = null;
      }
      ui.hoverTile = ui.animatingEnemyPhase ? null : scene.hoverTile;
      syncDerivedUi();
      if (scene.events.length > 0) {
        animator.enqueue(scene.events, state.board);
        for (let t = 0; t < shotTime; t += 16) {
          renderFrame(16, t);
        }
        if (scene.animatingEnemyPhase) {
          ui.animatingEnemyPhase = true;
          ui.enemyPhaseSummary = summarizeEnemyEvents(scene.events, state);
        }
        hudDirty = true;
      }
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
    showTitle();
    let last = performance.now();
    function loop(now) {
      const dt = Math.min(50, now - last);
      last = now;
      renderFrame(dt, now);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }
}

boot();
