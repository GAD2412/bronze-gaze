/**
 * Mouse-to-isometric-tile picking and tactical keyboard bindings.
 */

import { screenToTile } from './render/isoProjection.js';

export function attachInput(canvas, getBoard, getCam, handlers) {
  let lastTileKey = '';

  function tileFromPointer(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    return screenToTile(sx, sy, getBoard(), getCam());
  }

  function onMouseMove(e) {
    const tile = tileFromPointer(e);
    const key = tile ? `${tile.x},${tile.y}` : 'none';
    if (key !== lastTileKey) {
      lastTileKey = key;
      handlers.onHoverTile(tile);
    }
  }

  function onClick(e) {
    handlers.onUserGesture?.();
    if (e.button !== 0) return;
    const tile = tileFromPointer(e);
    handlers.onClickTile(tile);
  }

  function onContextMenu(e) {
    e.preventDefault();
    handlers.onCancel();
  }

  function onKeyDown(e) {
    handlers.onUserGesture?.();
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.key;
    if (k === '1') handlers.onAbilityHotkey(0);
    else if (k === '2') handlers.onAbilityHotkey(1);
    else if (k === 'Tab') {
      e.preventDefault();
      handlers.onNextUnit();
    } else if (k === 'r' || k === 'R') {
      handlers.onRotateMirror();
    } else if (k === 'z' || k === 'Z') {
      handlers.onUndoMove();
    } else if (k === ' ' || k === 'Enter') {
      e.preventDefault();
      handlers.onEndTurn();
    } else if (k === 'Escape') {
      handlers.onCancel();
    } else if (k === 'f' || k === 'F') {
      handlers.onToggleFast();
    } else if (k === 'm' || k === 'M') {
      handlers.onToggleMute?.();
    } else if (k === 'h' || k === 'H') {
      handlers.onToggleHelp();
    }
  }

  function onPointerDown() {
    handlers.onUserGesture?.();
  }

  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);

  return () => {
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('click', onClick);
    canvas.removeEventListener('contextmenu', onContextMenu);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('keydown', onKeyDown);
  };
}
