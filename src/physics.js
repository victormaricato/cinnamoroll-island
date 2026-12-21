export function jump(p) {
  if (p.grounded || p.swimming) {
    p.vy = 9;
    p.grounded = false;
    p.fluttered = false;
    return 'jump';
  }
  if (!p.fluttered) {
    p.vy = Math.max(p.vy, 0) + 6;
    p.fluttered = true;
    return 'flutter';
  }
  return null;
}
export function stepMotion(p, input, dt, ground, unlocked) {
  const n = Math.max(1, Math.hypot(input.x, input.z));
  const speed = p.swimming ? 4 : input.run ? 10 : 7;
  p.x += (input.x / n) * speed * dt;
  p.z += (input.z / n) * speed * dt;
  p.gliding = !!(unlocked && input.glide && !p.grounded && !p.swimming);
  p.vy -= 18 * dt;
  if (p.gliding) p.vy = Math.max(p.vy, -2.7);
  if (input.updraft && unlocked) p.vy = Math.max(p.vy, 7);
  p.y += p.vy * dt;
  if (p.y <= ground) {
    p.y = ground;
    p.vy = 0;
    p.grounded = true;
    p.fluttered = false;
    p.gliding = false;
  } else p.grounded = false;
  return p;
}

export function platformGround(p, previousY, terrain, platforms) {
  let height = terrain;
  for (const platform of platforms)
    if (
      p.vy <= 0 &&
      previousY >= platform.y - 0.15 &&
      Math.hypot(p.x - platform.x, p.z - platform.z) < platform.r
    )
      height = Math.max(height, platform.y);
  return height;
}
