/**
 * Title screen, 5-node parchment Campaign Map, and post-victory A/B Upgrade Choice UI.
 */

import { MISSIONS, MISSION_ORDER } from '../campaign/missionMaps.js';
import { UPGRADE_PAIRS, getUpgradeInfo } from '../campaign/campaignProgression.js';
import { SQUAD_DEFS } from '../rules/unitRoster.js';
import { drawUnitPortrait } from '../render/characterArt.js';

const NODE_META = {
  m1: { number: 1, name: 'The Lens Yard', biome: 'Noon Sandstone', objective: 'Destroy all Choir waves' },
  m2: { number: 2, name: 'Hanging Bridges', biome: 'Morning Cliff', objective: 'Defend relays 5 turns' },
  m3: { number: 3, name: 'Coil Gallery', biome: 'Verdigris Hall', objective: 'Destroy 2 Choir Pylons' },
  m4: { number: 4, name: 'Broken Causeway', biome: 'Sunset Plates', objective: 'Defeat Bell Captain (6 turns)' },
  m5: { number: 5, name: 'The Gaze of Aurex', biome: 'Golden Dusk', objective: 'Boss: Destroy the Eye (M6)' },
};

export function renderTitleScreen(container, save, handlers) {
  const hasProgress = save.unlocked > 1 || save.completed.length > 0;
  container.innerHTML = `
    <div class="screen-overlay title-screen">
      <div class="title-card">
        <div class="title-eyebrow">LIGHT-BENDING TACTICS</div>
        <h1 class="title-logo">BRONZE GAZE</h1>
        <p class="title-sub">Reflect enemy beams through mirrors, chain lightning across coils, and turn the Sleeping Colossus's Gaze back into its own eye.</p>
        <div class="title-SquadRow" id="title-portraits"></div>
        <div class="title-actions">
          <button class="btn-gold btn-lg" id="btn-start-campaign">${hasProgress ? 'Continue Campaign' : 'New Campaign'}</button>
          ${hasProgress ? '<button class="btn-subtle btn-lg" id="btn-new-campaign">New Campaign</button>' : ''}
          <button class="btn-subtle btn-lg" id="btn-title-htp">How to Play</button>
        </div>
      </div>
      <div class="modal-backdrop hidden" id="title-htp-modal">
        <div class="modal-box modal-wide">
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
            <button class="btn-gold" id="btn-close-title-htp">Close [Esc]</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const row = container.querySelector('#title-portraits');
  for (const kind of ['shieldwright', 'glasswright', 'hooklancer', 'sunseer']) {
    const def = SQUAD_DEFS[kind];
    const badge = document.createElement('div');
    badge.className = 'title-hero';
    const cvs = document.createElement('canvas');
    cvs.width = 48;
    cvs.height = 48;
    drawUnitPortrait(cvs, kind);
    badge.appendChild(cvs);
    const lbl = document.createElement('span');
    lbl.textContent = def.name;
    badge.appendChild(lbl);
    row.appendChild(badge);
  }

  const htpModal = container.querySelector('#title-htp-modal');
  container.querySelector('#btn-start-campaign').addEventListener('click', () => handlers.onOpenCampaign());
  const newBtn = container.querySelector('#btn-new-campaign');
  if (newBtn) newBtn.addEventListener('click', () => handlers.onResetCampaign());
  container.querySelector('#btn-title-htp').addEventListener('click', () => htpModal.classList.remove('hidden'));
  container.querySelector('#btn-close-title-htp').addEventListener('click', () => htpModal.classList.add('hidden'));
}

export function renderCampaignScreen(container, save, pendingUpgradeMissionId, handlers) {
  container.innerHTML = `
    <div class="screen-overlay campaign-screen">
      <div class="campaign-shell">
        <header class="campaign-header">
          <div>
            <div class="title-eyebrow">GLASSWRIGHTS' GUILD EXPEDITION</div>
            <h2 class="campaign-title">SUNKEN DESERT ROUTE</h2>
          </div>
          <div class="campaign-header-actions">
            <button class="btn-subtle" id="btn-camp-reset">New Campaign</button>
            <button class="btn-subtle" id="btn-camp-title">Title</button>
          </div>
        </header>

        <div class="parchment-map">
          <div class="map-nodes" id="campaign-nodes"></div>
        </div>

        <section class="squad-upgrades" id="campaign-squad"></section>
      </div>
      <div class="modal-backdrop ${pendingUpgradeMissionId ? '' : 'hidden'}" id="upgrade-modal"></div>
    </div>
  `;

  const nodesEl = container.querySelector('#campaign-nodes');
  MISSION_ORDER.forEach((mId, idx) => {
    const meta = NODE_META[mId];
    const missionExists = Boolean(MISSIONS[mId]);
    const isUnlocked = meta.number <= save.unlocked && missionExists;
    const isCompleted = save.completed.includes(mId);

    if (idx > 0) {
      const link = document.createElement('div');
      link.className = `map-connector ${meta.number <= save.unlocked ? 'is-open' : ''}`;
      nodesEl.appendChild(link);
    }

    const card = document.createElement('div');
    card.className = `map-node ${isCompleted ? 'is-done' : isUnlocked ? 'is-open' : 'is-locked'}`;
    card.innerHTML = `
      <div class="node-num">M${meta.number}</div>
      <div class="node-name">${meta.name}</div>
      <div class="node-biome">${meta.biome}</div>
      <div class="node-obj">${meta.objective}</div>
      <div class="node-status">${isCompleted ? 'CLEARED' : isUnlocked ? 'READY' : missionExists ? 'LOCKED' : 'SEALED (M6)'}</div>
    `;
    if (isUnlocked) {
      const playBtn = document.createElement('button');
      playBtn.className = 'btn-gold node-btn';
      playBtn.textContent = isCompleted ? 'Replay' : 'Deploy';
      playBtn.addEventListener('click', () => handlers.onStartMission(mId));
      card.appendChild(playBtn);
    }
    nodesEl.appendChild(card);
  });

  const squadEl = container.querySelector('#campaign-squad');
  for (const kind of ['shieldwright', 'glasswright', 'hooklancer', 'sunseer']) {
    const def = SQUAD_DEFS[kind];
    const heroUpgrades = save.upgrades
      .map((id) => getUpgradeInfo(id))
      .filter((u) => u && u.heroKind === kind);

    const card = document.createElement('div');
    card.className = 'camp-hero-card';
    const cvs = document.createElement('canvas');
    cvs.width = 48;
    cvs.height = 48;
    drawUnitPortrait(cvs, kind);
    card.appendChild(cvs);

    const info = document.createElement('div');
    info.className = 'camp-hero-info';
    info.innerHTML = `
      <div class="camp-hero-name">${def.name} · <span>${def.title}</span></div>
      <div class="camp-hero-upg">${heroUpgrades.length ? heroUpgrades.map((u) => `<span class="upg-badge">${u.name}</span>`).join(' ') : '<span class="upg-none">No forge upgrade yet</span>'}</div>
    `;
    card.appendChild(info);
    squadEl.appendChild(card);
  }

  container.querySelector('#btn-camp-reset').addEventListener('click', () => handlers.onResetCampaign());
  container.querySelector('#btn-camp-title').addEventListener('click', () => handlers.onBackToTitle());

  if (pendingUpgradeMissionId && UPGRADE_PAIRS[pendingUpgradeMissionId]) {
    renderUpgradeModal(
      container.querySelector('#upgrade-modal'),
      pendingUpgradeMissionId,
      (upgradeId) => handlers.onChooseUpgrade(pendingUpgradeMissionId, upgradeId),
    );
  }
}

function renderUpgradeModal(modalEl, missionId, onSelect) {
  const pair = UPGRADE_PAIRS[missionId];
  const box = document.createElement('div');
  box.className = 'modal-box upgrade-modal';
  box.innerHTML = `
    <div class="title-eyebrow">FORGE UPGRADE UNLOCKED</div>
    <h2 class="modal-title">CHOOSE ONE MODIFICATION</h2>
    <p class="modal-text">Select one permanent Glasswright modification for the rest of the expedition.</p>
    <div class="upgrade-grid" id="upg-grid"></div>
  `;

  const grid = box.querySelector('#upg-grid');
  for (const opt of pair.options) {
    const card = document.createElement('button');
    card.className = 'upgrade-option';
    const cvs = document.createElement('canvas');
    cvs.width = 56;
    cvs.height = 56;
    drawUnitPortrait(cvs, opt.heroKind);
    card.appendChild(cvs);

    const text = document.createElement('div');
    text.className = 'upg-opt-text';
    text.innerHTML = `
      <div class="upg-opt-hero">${opt.hero}</div>
      <div class="upg-opt-name">${opt.name}</div>
      <div class="upg-opt-desc">${opt.desc}</div>
    `;
    card.appendChild(text);
    card.addEventListener('click', () => onSelect(opt.id));
    grid.appendChild(card);
  }

  modalEl.innerHTML = '';
  modalEl.appendChild(box);
}

export function renderVictoryScreen(container, save, stats, handlers) {
  const upgrades = (save?.upgrades || [])
    .map((id) => getUpgradeInfo(id))
    .filter(Boolean);
  const turns = stats?.turns ?? '-';
  const unitsLost = stats?.unitsLost ?? 0;

  container.innerHTML = `
    <div class="screen-overlay victory-screen">
      <div class="victory-card">
        <div class="title-eyebrow">AUREX SHATTERED · EXPEDITION COMPLETE</div>
        <h1 class="victory-title">THE GAZE IS BROKEN</h1>
        <p class="title-sub">The Colossus's beam bends back through glass and brass into its own eye. Dawn clears the Sunken Desert.</p>
        <div class="victory-stats">
          <div class="stat-tile">
            <div class="stat-val">${turns}</div>
            <div class="stat-lbl">Turns (Final Battle)</div>
          </div>
          <div class="stat-tile">
            <div class="stat-val">${unitsLost}</div>
            <div class="stat-lbl">Units Lost</div>
          </div>
          <div class="stat-tile">
            <div class="stat-val">${upgrades.length}</div>
            <div class="stat-lbl">Upgrades Forged</div>
          </div>
        </div>
        <div class="victory-upgrades">
          ${upgrades.length ? upgrades.map((u) => `<span class="upg-badge">${u.hero}: ${u.name}</span>`).join(' ') : '<span class="upg-none">Completed without Forge upgrades</span>'}
        </div>
        <div class="title-actions">
          <button class="btn-gold btn-lg" id="btn-play-again">Play again</button>
          <button class="btn-subtle btn-lg" id="btn-vic-campaign">Campaign Map</button>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btn-play-again').addEventListener('click', () => handlers.onPlayAgain());
  container.querySelector('#btn-vic-campaign').addEventListener('click', () => handlers.onOpenCampaign());
}
