/**
 * Battle HUD controller: Top bar (mission, 40px squad portraits + enemy mini-portrait intent chips,
 * ENEMY PHASE state, End Turn), Right panel (unit card, abilities, forecast), bottom hint, modals.
 */

import { getTurnOrderData } from '../rules/turnOrder.js';
import { getUnitAbilities } from '../rules/unitAbilities.js';
import { SQUAD_DEFS } from '../rules/unitRoster.js';
import { drawUnitPortrait } from '../render/characterArt.js';
import { circledOrder, intentShortLabel } from '../render/tacticalOverlays.js';
import { renderEnemyActionCard, renderForecastPanel } from './forecastPanel.js';

export function createBattleHud(root, handlers) {
  root.innerHTML = `
    <header class="top-bar">
      <div class="top-left">
        <div class="mission-title" id="hud-mission-name"></div>
        <div class="mission-obj" id="hud-mission-obj"></div>
      </div>
      <div class="turn-strip" id="hud-turn-strip"></div>
      <div class="top-actions">
        <button class="btn-subtle" id="btn-campaign" title="Campaign Map">Map</button>
        <button class="btn-subtle" id="btn-fast" title="Toggle fast animations [F]">Fast [F]</button>
        <button class="btn-subtle" id="btn-mute" title="Mute audio [M]">Sound [M]</button>
        <button class="btn-subtle" id="btn-help" title="Controls & Rules [H]">Help [H]</button>
        <button class="btn-gold" id="btn-end-turn">End Turn</button>
      </div>
    </header>
    <aside class="right-panel">
      <section class="unit-card" id="hud-unit-card"></section>
      <section class="forecast-card" id="hud-forecast-card"></section>
    </aside>
    <footer class="bottom-bar" id="hud-hint"></footer>
    <div class="modal-backdrop hidden" id="hud-modal">
      <div class="modal-box" id="hud-modal-box"></div>
    </div>
  `;

  const missionNameEl = root.querySelector('#hud-mission-name');
  const missionObjEl = root.querySelector('#hud-mission-obj');
  const turnStripEl = root.querySelector('#hud-turn-strip');
  const unitCardEl = root.querySelector('#hud-unit-card');
  const forecastCardEl = root.querySelector('#hud-forecast-card');
  const hintEl = root.querySelector('#hud-hint');
  const btnCampaign = root.querySelector('#btn-campaign');
  const btnFast = root.querySelector('#btn-fast');
  const btnMute = root.querySelector('#btn-mute');
  const btnHelp = root.querySelector('#btn-help');
  const btnEndTurn = root.querySelector('#btn-end-turn');
  const modalEl = root.querySelector('#hud-modal');
  const modalBoxEl = root.querySelector('#hud-modal-box');

  btnCampaign.addEventListener('click', () => handlers.onOpenCampaign());
  btnFast.addEventListener('click', () => handlers.onToggleFast());
  btnMute.addEventListener('click', () => handlers.onToggleMute?.());
  btnHelp.addEventListener('click', () => handlers.onToggleHelp());
  btnEndTurn.addEventListener('click', () => handlers.onEndTurn());

  let lastPortraitKey = '';
  let lastStripKey = '';

  function update(state, ui) {
    missionNameEl.textContent = (state.name || 'BRONZE GAZE').toUpperCase();
    let progress = '';
    if (state.objective === 'eliminate') {
      const left = state.units.filter((u) => u.side === 'choir' && u.hp > 0).length;
      progress = `(${left} left)`;
    } else if (state.objective === 'defendRelays') {
      const alive = state.structures.filter((s) => s.kind === 'relay' && s.hp > 0).length;
      const total = state.structures.filter((s) => s.kind === 'relay').length;
      progress = `(Relays ${alive}/${total})`;
    } else if (state.objective === 'destroyPylons') {
      const left = state.structures.filter((s) => s.kind === 'pylon' && s.hp > 0).length;
      progress = `(${left} Pylons left)`;
    } else if (state.objective === 'killCaptain') {
      const cap = state.units.find((u) => u.kind === 'bellCaptain');
      progress = cap ? `(Captain HP ${cap.hp}/${cap.maxHp})` : '';
    } else if (state.objective === 'boss') {
      const eye = state.structures.find((s) => s.kind === 'eye');
      progress = eye ? `(Eye HP ${eye.hp}/${eye.maxHp} · P${state.boss?.phase ?? 1})` : '';
    }
    missionObjEl.textContent = `${state.objectiveText || ''} ${progress}`.trim();

    btnFast.classList.toggle('is-active', ui.fastMode);
    btnMute.textContent = ui.muted ? 'Muted [M]' : 'Sound [M]';
    btnMute.classList.toggle('is-active', Boolean(ui.muted));
    btnEndTurn.disabled = ui.busy || state.phase !== 'player';

    // TURN ORDER strip
    const strip = getTurnOrderData(state);
    const phaseLabel = ui.animatingEnemyPhase
      ? 'ENEMY PHASE'
      : state.phase === 'player'
        ? 'YOUR MOVE'
        : state.phase.toUpperCase();
    const stripKey = JSON.stringify({
      turn: strip.turnLabel,
      phaseLabel,
      sel: ui.selectedUnit?.id || null,
      sq: strip.squad.map((s) => `${s.id}:${s.hp}:${s.acted}:${s.alive}`),
      in: strip.intents.map((i) => `${i.order}:${i.ownerKind}:${i.kind}:${i.damage}:${i.active}`),
    });

    if (stripKey !== lastStripKey) {
      lastStripKey = stripKey;
      turnStripEl.innerHTML = '';

      const turnMeta = document.createElement('div');
      turnMeta.className = `turn-meta ${ui.animatingEnemyPhase ? 'is-enemy-phase' : ''}`;
      turnMeta.innerHTML = `<span>${strip.turnLabel}</span><span>${phaseLabel}</span>`;
      turnStripEl.appendChild(turnMeta);

      const sqWrap = document.createElement('div');
      sqWrap.className = 'strip-group';
      for (const s of strip.squad) {
        const chip = document.createElement('button');
        chip.className = 'strip-unit';
        if (!s.alive) chip.classList.add('is-dead');
        if (s.acted) chip.classList.add('is-acted');
        if (ui.selectedUnit?.id === s.id) chip.classList.add('is-selected');
        chip.title = `${s.name} (HP ${s.hp}/${s.maxHp})`;

        const cvs = document.createElement('canvas');
        cvs.width = 40;
        cvs.height = 40;
        drawUnitPortrait(cvs, s.kind);
        chip.appendChild(cvs);

        chip.addEventListener('click', () => handlers.onSelectUnit(s.id));
        sqWrap.appendChild(chip);
      }
      turnStripEl.appendChild(sqWrap);

      const arrow = document.createElement('span');
      arrow.className = 'strip-arrow';
      arrow.textContent = '▸';
      turnStripEl.appendChild(arrow);

      const enWrap = document.createElement('div');
      enWrap.className = 'strip-group';
      const activeIntents = strip.intents.filter((i) => i.active);
      const compactIntents = activeIntents.length >= 6 || Boolean(strip.boss);
      for (const intent of activeIntents) {
        const chip = document.createElement('div');
        chip.className = 'strip-intent';
        chip.title = `${intent.ownerName}: ${intentShortLabel(intent.kind)} (${intent.damage} dmg)`;

        if (intent.ownerKind !== 'eye' && intent.ownerKind !== 'hand') {
          const mini = document.createElement('canvas');
          mini.width = 24;
          mini.height = 24;
          drawUnitPortrait(mini, intent.ownerKind);
          chip.appendChild(mini);
        }

        const txt = document.createElement('span');
        const label = compactIntents ? '' : ` ${intentShortLabel(intent.kind)}`;
        txt.textContent = `${circledOrder(intent.order)}${label} ${intent.damage}`;
        chip.appendChild(txt);
        enWrap.appendChild(chip);
      }
      turnStripEl.appendChild(enWrap);

      if (strip.boss) {
        const bossArrow = document.createElement('span');
        bossArrow.className = 'strip-arrow';
        bossArrow.textContent = '▸';
        const bossChip = document.createElement('div');
        bossChip.className = 'strip-boss';
        bossChip.textContent = `AUREX · ${strip.boss.gazeLabel}`;
        turnStripEl.append(bossArrow, bossChip);
      }
    }

    // Right panel: unit card or enemy/intent summary
    const isEnemyPhase = Boolean(ui.animatingEnemyPhase || state.phase === 'enemy');
    const sel = !isEnemyPhase ? ui.selectedUnit : null;
    if (sel && sel.hp > 0) {
      const def = SQUAD_DEFS[sel.kind];
      const portraitKey = `${sel.id}:${sel.hp}:${sel.moved}:${sel.acted}:${sel.bulwark}:${sel.charges?.setGlass ?? ''}:${ui.activeAbility?.id || ''}:${ui.mirrorOrient}:${ui.busy}:${state.phase}`;
      if (portraitKey !== lastPortraitKey) {
        lastPortraitKey = portraitKey;
        unitCardEl.innerHTML = '';

        const header = document.createElement('div');
        header.className = 'unit-header';
        const portraitCvs = document.createElement('canvas');
        portraitCvs.width = 64;
        portraitCvs.height = 64;
        portraitCvs.className = 'unit-portrait';
        drawUnitPortrait(portraitCvs, sel.kind);

        const info = document.createElement('div');
        info.className = 'unit-info';
        const title = document.createElement('div');
        title.className = 'unit-name';
        title.textContent = sel.name;
        const sub = document.createElement('div');
        sub.className = 'unit-class';
        sub.textContent = `${def?.title || sel.kind} · MOV ${sel.mov}`;

        const pips = document.createElement('div');
        pips.className = 'hp-pips';
        for (let i = 0; i < sel.maxHp; i++) {
          const pip = document.createElement('span');
          pip.className = `hp-pip ${i < sel.hp ? 'filled' : 'empty'}`;
          pips.appendChild(pip);
        }
        const hpNum = document.createElement('span');
        hpNum.className = 'hp-num';
        hpNum.textContent = `${sel.hp}/${sel.maxHp}`;
        pips.appendChild(hpNum);

        info.append(title, sub, pips);
        if (sel.bulwark) {
          const b = document.createElement('span');
          b.className = 'status-badge';
          b.textContent = 'BULWARK UP';
          info.appendChild(b);
        }
        header.append(portraitCvs, info);
        unitCardEl.appendChild(header);

        const abList = document.createElement('div');
        abList.className = 'ability-list';
        for (const ab of getUnitAbilities(state, sel)) {
          const btn = document.createElement('button');
          btn.className = 'ability-btn';
          if (ui.activeAbility?.id === ab.id) btn.classList.add('is-active');
          const noCharges = ab.id === 'setGlass' && (sel.charges?.setGlass ?? 0) <= 0;
          btn.disabled = sel.acted || ui.busy || noCharges;

          const extra =
            ab.id === 'setGlass'
              ? ` (${sel.charges?.setGlass ?? 0} left · [${ui.mirrorOrient}])`
              : '';
          btn.innerHTML = `
            <div class="ab-head"><span>[${ab.hotkey}] ${ab.name}${extra}</span></div>
            <div class="ab-desc">${ab.description}</div>
          `;
          btn.addEventListener('click', () => handlers.onSelectAbility(ab.id));
          abList.appendChild(btn);
        }

        const undoBtn = document.createElement('button');
        undoBtn.className = 'btn-subtle btn-undo';
        undoBtn.textContent = 'Undo Move [Z]';
        undoBtn.disabled = !sel.moved || sel.acted || ui.busy;
        undoBtn.addEventListener('click', () => handlers.onUndoMove());
        abList.appendChild(undoBtn);

        unitCardEl.appendChild(abList);
      }
    } else {
      unitCardEl.innerHTML = `<div class="panel-title">SQUAD & THREATS</div>`;
      lastPortraitKey = '';
      const summary = document.createElement('div');
      summary.className = 'threat-list';
      if (ui.hoveredEnemy) {
        const he = ui.hoveredEnemy;
        const intent = state.intents.find((i) => i.ownerId === he.id);
        summary.innerHTML = `
          <div class="forecast-unit">
            <div class="forecast-unit-head"><span>${he.name}</span><span class="forecast-hp">HP ${he.hp}/${he.maxHp}</span></div>
            <div class="forecast-reason">MOV ${he.mov} · Armor ${he.armor}${intent ? ` · ${circledOrder(intent.order)} ${intentShortLabel(intent.kind)} ${intent.damage}` : ''}</div>
          </div>`;
      } else {
        for (const intent of strip.intents) {
          if (!intent.active) continue;
          const row = document.createElement('div');
          row.className = 'threat-row';
          row.textContent = `${circledOrder(intent.order)} ${intent.ownerName}: ${intentShortLabel(intent.kind)} ${intent.damage}`;
          summary.appendChild(row);
        }
      }
      unitCardEl.appendChild(summary);
    }

    if (isEnemyPhase) {
      renderEnemyActionCard(forecastCardEl, ui.enemyPhaseSummary);
    } else {
      renderForecastPanel(forecastCardEl, ui.forecast, ui.invalidReason, ui.activeAbility);
    }

    if (isEnemyPhase) {
      hintEl.textContent = 'Enemy phase…';
    } else if (ui.hintMessage) {
      hintEl.textContent = ui.hintMessage;
    } else if (state.missionId === 'm1' && state.turn === 1 && !ui.hintDismissed) {
      hintEl.innerHTML = `<span><strong>First Turn Tip:</strong> Select a unit, rotate or place mirrors to bend enemy beams back into the Choir.</span> <button class="btn-subtle btn-tiny" id="btn-dismiss-hint">Got it</button>`;
      hintEl.querySelector('#btn-dismiss-hint')?.addEventListener('click', () => handlers.onDismissHint?.());
    } else {
      hintEl.textContent =
        'Click unit to select · Hover tile for path · [1/2] Ability · [R] Flip mirror · [Z] Undo · [Tab] Next · [M] Mute · [Space] End Turn';
    }

    if (state.phase === 'won' || state.phase === 'lost') {
      modalEl.classList.remove('hidden');
      const isWin = state.phase === 'won';
      const isFinalWin = isWin && state.missionId === 'm5';
      const lostCount = state.units.filter((u) => u.side === 'squad' && (u.hp <= 0 || u.alive === false)).length;
      const chosenUpgrades = (state.upgrades || []).length;
      modalBoxEl.innerHTML = isFinalWin
        ? `
        <h2 class="modal-title is-win">THE GAZE IS BROKEN</h2>
        <p class="modal-text">${state.objectiveReason || 'The Eye of Aurex is destroyed.'}</p>
        <div class="victory-stats">
          <div class="stat-tile"><div class="stat-val">${state.turn}</div><div class="stat-lbl">Turns</div></div>
          <div class="stat-tile"><div class="stat-val">${lostCount}</div><div class="stat-lbl">Units Lost</div></div>
          <div class="stat-tile"><div class="stat-val">${chosenUpgrades}</div><div class="stat-lbl">Upgrades</div></div>
        </div>
        <div class="modal-actions">
          <button class="btn-gold" id="btn-win-campaign">Campaign Victory</button>
          <button class="btn-subtle" id="btn-play-again-hud">Play again</button>
        </div>
      `
        : `
        <h2 class="modal-title ${isWin ? 'is-win' : 'is-loss'}">
          ${isWin ? 'VICTORY' : 'DEFEAT'}
        </h2>
        <p class="modal-text">${state.objectiveReason || ''} (Turn ${state.turn})</p>
        <div class="modal-actions">
          <button class="btn-subtle" id="btn-retry">Retry Mission</button>
          <button class="btn-gold" id="btn-win-campaign">${isWin ? 'Continue Expedition' : 'Campaign Map'}</button>
        </div>
      `;
      modalBoxEl.querySelector('#btn-retry')?.addEventListener('click', () => handlers.onRetry());
      modalBoxEl.querySelector('#btn-play-again-hud')?.addEventListener('click', () => handlers.onPlayAgain?.());
      modalBoxEl.querySelector('#btn-win-campaign').addEventListener('click', () => handlers.onPostBattle(isWin));
    } else if (ui.showHelp) {
      modalEl.classList.remove('hidden');
      modalBoxEl.innerHTML = `
        <h2 class="modal-title">HOW TO PLAY — BRONZE GAZE</h2>
        <div class="htp-grid">
          <div class="htp-card">
            <h3>1. Telegraphs &amp; Order</h3>
            <p>Enemies lock their attacks before your turn (① ② ③). Push or pull an enemy and its locked beam stays aligned — turning Choir fire onto their own.</p>
          </div>
          <div class="htp-card">
            <h3>2. Mirrors, Coils &amp; Bridges</h3>
            <p>Beams pierce units, ignore Bell armor, reflect 90° off <code>/</code> and <code>\\</code> mirrors, chain 2 dmg off coils, and collapse bridges after impact.</p>
          </div>
          <div class="htp-card">
            <h3>3. Abilities &amp; Forecast</h3>
            <p>Hover any target tile for an exact <strong>100% deterministic Forecast</strong>. Move once + Act once per unit. <code>Z</code> undoes move; <code>M</code> mutes.</p>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn-gold" id="btn-close-help">Close [H / Esc]</button>
        </div>
      `;
      modalBoxEl.querySelector('#btn-close-help').addEventListener('click', () => handlers.onToggleHelp());
    } else {
      modalEl.classList.add('hidden');
    }
  }

  return { update };
}
