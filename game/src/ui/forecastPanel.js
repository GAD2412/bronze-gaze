/**
 * Renders the FORECAST card inside the right panel from combatForecast output.
 * Uses directional tactical phrasing (never raw grid coordinates).
 */

export function renderForecastPanel(container, forecastResult, invalidReason, activeAbility) {
  container.innerHTML = '';

  const title = document.createElement('div');
  title.className = 'panel-title';
  title.textContent = 'FORECAST';
  container.appendChild(title);

  if (!activeAbility) {
    const idle = document.createElement('div');
    idle.className = 'forecast-muted';
    idle.textContent = 'Select an ability [1 / 2] and hover a target to preview exact damage, pushes, and intent shifts.';
    container.appendChild(idle);
    return;
  }

  if (invalidReason) {
    const err = document.createElement('div');
    err.className = 'forecast-invalid';
    err.textContent = invalidReason;
    container.appendChild(err);
    return;
  }

  if (!forecastResult || !forecastResult.ok) {
    const hint = document.createElement('div');
    hint.className = 'forecast-muted';
    hint.textContent =
      activeAbility.id === 'setGlass'
        ? 'Hover a highlighted floor tile to preview mirror placement. Press [R] to flip / or \\.'
        : 'Hover a highlighted target tile to inspect exact resolution.';
    container.appendChild(hint);
    return;
  }

  if (forecastResult.friendlyFire) {
    const warn = document.createElement('div');
    warn.className = 'forecast-warning';
    warn.textContent = 'WARNING: Friendly fire on squad unit';
    container.appendChild(warn);
  }

  if (forecastResult.unitChanges.length === 0 && forecastResult.structureChanges.length === 0) {
    const note = document.createElement('div');
    note.className = 'forecast-line';
    note.textContent =
      activeAbility.id === 'turnGlass'
        ? 'Mirror rotated — beam paths updated below.'
        : activeAbility.id === 'setGlass'
          ? 'Mirror placed — beam paths updated below.'
          : activeAbility.id === 'bulwark'
            ? 'Bulwark active until next turn (reflects beams, 0 beam dmg).'
            : 'No direct unit damage.';
    container.appendChild(note);
  }

  for (const ch of forecastResult.unitChanges) {
    const row = document.createElement('div');
    row.className = `forecast-unit ${ch.friendlyFire ? 'is-ff' : ''}`;

    const head = document.createElement('div');
    head.className = 'forecast-unit-head';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = ch.name;
    const hpSpan = document.createElement('span');
    hpSpan.className = 'forecast-hp';
    if (ch.fell) {
      hpSpan.innerHTML = `<span class="badge-lethal">FALLS</span>`;
    } else if (ch.killed) {
      hpSpan.innerHTML = `${ch.hpBefore} → 0 <span class="badge-lethal">DESTROYED</span>`;
    } else {
      hpSpan.textContent = `HP ${ch.hpBefore} → ${ch.hpAfter}`;
    }
    head.append(nameSpan, hpSpan);
    row.appendChild(head);

    if (ch.displacementText) {
      const pushLine = document.createElement('div');
      pushLine.className = 'forecast-reason';
      pushLine.textContent = ch.displacementText;
      row.appendChild(pushLine);
    }

    if (ch.reasons.length > 0) {
      const rLine = document.createElement('div');
      rLine.className = 'forecast-reason';
      rLine.textContent = ch.reasons.join(' · ');
      row.appendChild(rLine);
    }
    container.appendChild(row);
  }

  for (const st of forecastResult.structureChanges) {
    const row = document.createElement('div');
    row.className = 'forecast-unit';
    row.innerHTML = `<div class="forecast-unit-head"><span>${st.name}</span><span class="forecast-hp">HP ${st.hpBefore} → ${st.hpAfter}${st.destroyed ? ' <span class="badge-lethal">DESTROYED</span>' : ''}</span></div>`;
    if (st.reasons.length > 0) {
      const rLine = document.createElement('div');
      rLine.className = 'forecast-reason';
      rLine.textContent = st.reasons.join(' · ');
      row.appendChild(rLine);
    }
    container.appendChild(row);
  }

  if (forecastResult.coilChains > 0) {
    const c = document.createElement('div');
    c.className = 'forecast-chip';
    c.textContent = `Coil chain ×${forecastResult.coilChains}`;
    container.appendChild(c);
  }
  if (forecastResult.collapsedBridges.length > 0) {
    const b = document.createElement('div');
    b.className = 'forecast-chip';
    b.textContent = `Bridges collapse: ${forecastResult.collapsedBridges.length}`;
    container.appendChild(b);
  }

  const impTitle = document.createElement('div');
  impTitle.className = 'forecast-subtitle';
  impTitle.textContent = 'NEXT ENEMY PHASE IMPACTS';
  container.appendChild(impTitle);

  const hits = forecastResult.intentPreview?.hits || [];
  if (hits.length === 0) {
    const none = document.createElement('div');
    none.className = 'forecast-reason';
    none.textContent = 'No queued enemy attacks will land.';
    container.appendChild(none);
  } else {
    for (const h of hits.slice(0, 5)) {
      const isBad = h.targetSide === 'squad' || h.targetId.startsWith('relay');
      const line = document.createElement('div');
      line.className = `forecast-impact ${isBad ? 'impact-bad' : 'impact-good'}`;
      const orderTag = h.order ? `#${h.order} ` : '';
      line.textContent = `${orderTag}${h.targetName}: HP ${h.hpBefore} → ${h.hpAfter}${h.killed ? ' (KILL)' : ''}`;
      container.appendChild(line);
    }
  }
}

function resolveName(state, id) {
  if (!id) return 'Unknown';
  if (id === 'eye') return 'Aurex Eye';
  if (id === 'handL' || id === 'handR') return 'Aurex Hand';
  const u = state?.units?.find((x) => x.id === id);
  if (u) return u.name;
  const s = state?.structures?.find((x) => x.id === id);
  if (s) return s.name || s.kind || id;
  return id;
}

/**
 * Summarizes enemy-phase rule events into human-readable ENEMY ACTION lines.
 */
export function summarizeEnemyEvents(events, state) {
  const items = [];
  let gazeReflections = 0;
  let gazeBulwark = false;
  let gazeEyeDmg = 0;
  let gazeHits = [];
  let hasGaze = false;
  let shutterBreakPhase = 0;

  let beamSource = null;
  let beamReflects = 0;
  let beamHits = [];

  const flushBeam = () => {
    if (!beamSource) return;
    const parts = [beamSource === 'eye' ? 'Aurex Gaze' : `${resolveName(state, beamSource)} Beam`];
    if (beamReflects > 0) {
      parts.push(beamReflects === 1 ? 'reflected by mirror' : `reflected ×${beamReflects}`);
    }
    if (beamHits.length > 0) {
      parts.push(beamHits.join(', '));
    }
    items.push({ text: parts.join(' → '), emphasis: beamReflects > 0 });
    beamSource = null;
    beamReflects = 0;
    beamHits = [];
  };

  for (const ev of events || []) {
    if (ev.e === 'beamSegment') {
      if (ev.sourceId === 'eye') {
        flushBeam();
        hasGaze = true;
      } else if (ev.sourceId && ev.sourceId !== beamSource) {
        flushBeam();
        beamSource = ev.sourceId;
      }
    } else if (ev.e === 'reflect') {
      if (hasGaze) {
        gazeReflections += 1;
        if (ev.by === 'bulwark') gazeBulwark = true;
      } else if (beamSource) {
        beamReflects += 1;
      }
    } else if (ev.e === 'eyeHit') {
      if (hasGaze) {
        gazeEyeDmg += ev.amount;
      } else {
        items.push({ text: `Aurex Eye −${ev.amount}`, emphasis: true });
      }
    } else if (ev.e === 'phase' && ev.shutterBreak) {
      shutterBreakPhase = ev.phase || 2;
    } else if (ev.e === 'hit' && ev.amount > 0) {
      if (ev.targetId === 'eye') continue;
      const targetName = resolveName(state, ev.targetId);
      const tag = `${targetName} −${ev.amount}`;
      if (hasGaze && ev.source === 'beam') {
        gazeHits.push(tag);
      } else if (beamSource && ev.source === 'beam') {
        beamHits.push(tag);
      } else {
        flushBeam();
        const src = ev.source === 'slam' ? 'Aurex Slam' : ev.source === 'coil' ? 'Coil Arc' : 'Choir Strike';
        items.push({ text: `${src} → ${tag}`, emphasis: false });
      }
    } else if (ev.e === 'fall') {
      flushBeam();
      items.push({ text: `${resolveName(state, ev.unitId)} fell into chasm`, emphasis: true });
    } else if (ev.e === 'bridgeCollapse') {
      flushBeam();
      items.push({ text: 'Bridge collapsed under beam', emphasis: true });
    }
  }

  flushBeam();

  if (hasGaze) {
    const parts = ['Aurex Gaze'];
    if (gazeReflections > 0) {
      parts.push(gazeBulwark ? 'reflected by mirror & Bulwark' : 'reflected by mirror');
    }
    const outcomes = [];
    if (gazeEyeDmg > 0) outcomes.push(`Eye −${gazeEyeDmg}`);
    outcomes.push(...gazeHits);
    if (outcomes.length > 0) parts.push(outcomes.join(', '));
    items.unshift({ text: parts.join(' → '), emphasis: gazeEyeDmg > 0 || gazeReflections > 0 });
  }

  if (shutterBreakPhase > 0) {
    items.push({ text: `THE EYE CRACKS — Phase ${shutterBreakPhase}`, emphasis: true });
  }

  return items;
}

/**
 * Renders the ENEMY ACTION card in the right panel during every enemy-phase frame.
 */
export function renderEnemyActionCard(container, summaryItems) {
  container.innerHTML = '';

  const title = document.createElement('div');
  title.className = 'panel-title panel-title-enemy';
  title.textContent = 'ENEMY ACTION';
  container.appendChild(title);

  const list = Array.isArray(summaryItems) ? summaryItems : [];
  if (list.length === 0) {
    const idle = document.createElement('div');
    idle.className = 'forecast-line';
    idle.textContent = 'Brasswork Choir advances and locks intents…';
    container.appendChild(idle);
    return;
  }

  for (const item of list.slice(0, 5)) {
    const row = document.createElement('div');
    row.className = `enemy-action-row ${item.emphasis ? 'is-emphasis' : ''}`;
    row.textContent = item.text;
    container.appendChild(row);
  }
}
