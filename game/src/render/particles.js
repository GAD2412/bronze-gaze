/**
 * Fixed-capacity particle pool for sparks, dust puffs, glass shards, and bronze debris.
 */

export function createParticlePool(capacity = 180) {
  const items = Array.from({ length: capacity }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 1,
    size: 3,
    color: '#FFC94D',
    kind: 'spark',
    rot: 0,
    vrot: 0,
  }));
  let cursor = 0;

  function spawn(opts) {
    const p = items[cursor];
    cursor = (cursor + 1) % items.length;
    p.active = true;
    p.x = opts.x;
    p.y = opts.y;
    p.vx = opts.vx ?? 0;
    p.vy = opts.vy ?? 0;
    p.life = opts.life ?? 320;
    p.maxLife = p.life;
    p.size = opts.size ?? 3;
    p.color = opts.color ?? '#FFC94D';
    p.kind = opts.kind ?? 'spark';
    p.rot = opts.rot ?? 0;
    p.vrot = opts.vrot ?? 0;
  }

  function spawnFan(x, y, angle, count, color, speed = 0.14, kind = 'spark') {
    for (let i = 0; i < count; i++) {
      const offset = ((i / Math.max(1, count - 1)) - 0.5) * 1.1;
      const a = angle + offset;
      const sp = speed * (0.65 + ((i * 37) % 10) / 20);
      spawn({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 0.03,
        life: 240 + (i % 3) * 70,
        size: kind === 'shard' ? 4 : 3,
        color,
        kind,
        rot: a,
        vrot: (i % 2 === 0 ? 1 : -1) * 0.01,
      });
    }
  }

  function update(dtMs) {
    for (const p of items) {
      if (!p.active) continue;
      p.life -= dtMs;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dtMs;
      p.y += p.vy * dtMs;
      if (p.kind === 'plank') p.vy += 0.00042 * dtMs;
      else if (p.kind === 'dust') {
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.size += 0.018 * dtMs;
      } else if (p.kind !== 'spark') {
        p.vy += 0.00025 * dtMs;
      }
      p.rot += p.vrot * dtMs;
    }
  }

  function draw(ctx) {
    for (const p of items) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') {
        ctx.fillRect(-p.size * 1.6, -1, p.size * 3.2, 2);
      } else if (p.kind === 'plank') {
        ctx.fillRect(-p.size * 1.8, -p.size * 0.45, p.size * 3.6, p.size * 0.9);
        ctx.strokeStyle = '#2B1709';
        ctx.lineWidth = 1;
        ctx.strokeRect(-p.size * 1.8, -p.size * 0.45, p.size * 3.6, p.size * 0.9);
      } else if (p.kind === 'dust') {
        ctx.globalAlpha = alpha * 0.52;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.8, p.size * 0.6);
        ctx.lineTo(-p.size * 0.7, p.size * 0.4);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  return { spawn, spawnFan, update, draw };
}
