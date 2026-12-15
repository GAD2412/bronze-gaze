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
    row.innerHTML = `<div class="forecast-unit-head"><span>${st.name}</span><span class="forecast-hp">${st.hpBefore} → ${st.hpAfter}${st.destroyed ? ' <span class="badge-lethal">DESTROYED</span>' : ''}</span></div>`;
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
