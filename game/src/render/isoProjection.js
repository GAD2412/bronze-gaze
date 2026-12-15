/**
 * Isometric tile <-> screen projection, camera fitting, shake, and depth sorting.
 */

import { ISO } from '../config.js';
import { inBounds, tileAt } from '../rules/battlefield.js';

/**
 * Creates a camera fitted to keep the board centered in the left ~66% of the viewport.
 */
export function createCamera() {
  return {
    originX: 420,
    originY: 160,
    scale: 1,
    shakeX: 0,
    shakeY: 0,
    shakeTimer: 0,
    shakeMag: 0,
    phase: 0,
  };
}

/**
 * Fits camera origin and scale for a given board and canvas CSS dimensions.
 * Reserves 360px on the right for the HUD panel and 56px top + 28px bottom bars.
 */
export function fitBoardCamera(cam, board, viewW, viewH) {
  const hudRight = viewW >= 960 ? 372 : 280;
  const availW = Math.max(320, viewW - hudRight - 36);
  const availH = Math.max(260, viewH - 56 - 32);

  const halfW = ISO.tileW / 2;
  const halfH = ISO.tileH / 2;
  const boardSpanX = (board.w + board.h) * halfW;
  const boardSpanY = (board.w + board.h) * halfH + ISO.terraceH + ISO.baseSlabH + 96;

  const scale = Math.min(1.42, Math.max(0.65, Math.min(availW / boardSpanX, availH / boardSpanY)));
  cam.scale = scale;

  const minIsoX = -board.h * halfW;
  const maxIsoX = board.w * halfW;
  const isoCenterX = (minIsoX + maxIsoX) / 2;
  const isoCenterY = ((board.w + board.h) * halfH) / 2;

  const leftAreaCenterX = (viewW - hudRight) / 2 + 12;
  const areaCenterY = 56 + availH / 2 + 16;

  cam.originX = leftAreaCenterX - isoCenterX * scale;
  cam.originY = areaCenterY - isoCenterY * scale;
}

export function triggerShake(cam, mag = 6, duration = 260) {
  cam.shakeMag = Math.max(cam.shakeMag, mag);
  cam.shakeTimer = Math.max(cam.shakeTimer, duration);
}

export function updateCamera(cam, dtMs) {
  cam.phase += dtMs;
  if (cam.shakeTimer > 0) {
    cam.shakeTimer = Math.max(0, cam.shakeTimer - dtMs);
    const decay = cam.shakeTimer / 260;
    const mag = cam.shakeMag * Math.min(1, decay);
    cam.shakeX = Math.sin(cam.phase * 0.08) * mag;
    cam.shakeY = Math.cos(cam.phase * 0.11) * mag * 0.7;
    if (cam.shakeTimer === 0) {
      cam.shakeMag = 0;
      cam.shakeX = 0;
      cam.shakeY = 0;
    }
  }
}

/**
 * Converts grid (x, y, h) into screen pixel coordinates for the diamond center.
 */
export function tileToScreen(x, y, h = 0, cam) {
  const halfW = (ISO.tileW / 2) * cam.scale;
  const halfH = (ISO.tileH / 2) * cam.scale;
  const sx = cam.originX + cam.shakeX + (x - y) * halfW;
  const sy =
    cam.originY +
    cam.shakeY +
    (x + y) * halfH +
    halfH -
    h * ISO.terraceH * cam.scale;
  return { x: sx, y: sy };
}

/**
 * Inverse isometric picking: tests elevated (h=1) tiles first so raised terraces pick accurately.
 */
export function screenToTile(sx, sy, board, cam) {
  const halfW = (ISO.tileW / 2) * cam.scale;
  const halfH = (ISO.tileH / 2) * cam.scale;

  for (const h of [1, 0]) {
    const rx = sx - (cam.originX + cam.shakeX);
    const ry = sy - (cam.originY + cam.shakeY) + h * ISO.terraceH * cam.scale;
    const gx = Math.floor((rx / halfW + ry / halfH) / 2);
    const gy = Math.floor((ry / halfH - rx / halfW) / 2);
    if (inBounds(board, gx, gy)) {
      const tile = tileAt(board, gx, gy);
      if (tile.h === h || h === 0) {
        // Verify point falls inside the diamond
        const center = tileToScreen(gx, gy, tile.h, cam);
        const dx = Math.abs(sx - center.x) / halfW;
        const dy = Math.abs(sy - center.y) / halfH;
        if (dx + dy <= 1.05) return { x: gx, y: gy };
      }
    }
  }
  return null;
}

export function depthKey(x, y, z = 0) {
  return (x + y) * 10 + z;
}
