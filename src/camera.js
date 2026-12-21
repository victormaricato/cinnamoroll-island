import * as THREE from 'three';
import { terrainHeight } from './terrain.js';
export class FollowCamera {
  constructor(camera) {
    this.camera = camera;
    this.yaw = 0;
    this.pitch = 0.32;
    this.distance = 9;
    this.lastOrbit = 0;
    this.target = new THREE.Vector3();
    this.offset = new THREE.Vector3();
    this.initial = true;
  }
  orbit(x, y) {
    this.yaw -= x;
    this.pitch = THREE.MathUtils.clamp(this.pitch + y, 0.18, 1.12);
    this.lastOrbit = performance.now();
  }
  zoom(d) {
    this.distance = THREE.MathUtils.clamp(this.distance + d, 4.5, 19);
  }
  snap() {
    this.initial = true;
    this.lastOrbit = performance.now();
  }
  update(dt, p, heading, obstacles) {
    if (heading !== null && performance.now() - this.lastOrbit > 4500) {
      const desiredYaw = heading + Math.PI,
        delta = Math.atan2(Math.sin(desiredYaw - this.yaw), Math.cos(desiredYaw - this.yaw));
      if (Math.abs(delta) < 1.2) this.yaw += delta * dt * 0.22;
    }
    const target = new THREE.Vector3(p.x, p.y + 1.5, p.z).add(this.offset);
    if (this.initial) this.target.copy(target);
    else this.target.lerp(target, 1 - Math.exp(-8 * dt));
    const direction = new THREE.Vector3(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      Math.cos(this.yaw) * Math.cos(this.pitch),
    );
    // Preserve horizontal room for both ears on narrow screens before collision checks.
    const portraitZoom = Math.max(1, 0.97 / this.camera.aspect);
    let distance = this.distance * portraitZoom;
    for (const o of obstacles) {
      const center = new THREE.Vector3(o.x, o.y, o.z),
        offset = this.target.clone().sub(center),
        b = offset.dot(direction),
        c = offset.lengthSq() - (o.r + 0.4) ** 2,
        disc = b * b - c;
      if (disc > 0 && c > 0) {
        const hit = -b - Math.sqrt(disc);
        if (hit > 1.5) distance = Math.min(distance, Math.max(2.3, hit - 0.4));
      }
    }
    const desired = this.target.clone().addScaledVector(direction, distance);
    desired.y = Math.max(desired.y, terrainHeight(desired.x, desired.z) + 2.2);
    if (this.initial) this.camera.position.copy(desired);
    else this.camera.position.lerp(desired, 1 - Math.exp(-9 * dt));
    this.camera.lookAt(this.target);
    this.initial = false;
  }
}

export function underwaterPosition(player, yaw, aspect, time) {
  let distance = 6.5 * Math.max(1, 0.8 / aspect);
  let x, z;
  do {
    x = player.x + Math.sin(yaw) * distance;
    z = player.z + Math.cos(yaw) * distance;
    if (terrainHeight(x, z) < 0.05) break;
    distance *= 0.75;
  } while (distance > 0.05);
  return new THREE.Vector3(
    x,
    Math.min(0.5, Math.max(0.12 + Math.sin(time * 1.6) * 0.045, terrainHeight(x, z) + 0.15)),
    z,
  );
}
