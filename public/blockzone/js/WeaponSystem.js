/**
 * BLOCK ZONE: Ballistic Raycast Weapon System, Wall Occlusion, Tracers, Sparks & Hitmarkers
 */
const WEAPON_CONFIGS = {
  PISTOL: {
    key: 'PISTOL',
    name: 'P92 Tactical',
    damage: 24,
    fireRate: 0.30,
    magSize: 12,
    reserveAmmo: 48,
    range: 160,
    spread: 0.015,
    pellets: 1,
    color: 0x94a3b8
  },
  SMG: {
    key: 'SMG',
    name: 'UMP-45 SMG',
    damage: 18,
    fireRate: 0.095,
    magSize: 30,
    reserveAmmo: 120,
    range: 130,
    spread: 0.032,
    pellets: 1,
    color: 0x38bdf8
  },
  ASSAULT: {
    key: 'ASSAULT',
    name: 'M416 Assault',
    damage: 28,
    fireRate: 0.13,
    magSize: 30,
    reserveAmmo: 120,
    range: 260,
    spread: 0.018,
    pellets: 1,
    color: 0xfacc15
  },
  SHOTGUN: {
    key: 'SHOTGUN',
    name: 'S12K Shotgun',
    damage: 19,
    fireRate: 0.78,
    magSize: 8,
    reserveAmmo: 32,
    range: 55,
    spread: 0.075,
    pellets: 6,
    color: 0xf97316
  },
  SNIPER: {
    key: 'SNIPER',
    name: 'AWM Sniper',
    damage: 105,
    fireRate: 1.25,
    magSize: 5,
    reserveAmmo: 20,
    range: 520,
    spread: 0.002,
    pellets: 1,
    color: 0xa855f7
  }
};
window.WEAPON_CONFIGS = WEAPON_CONFIGS;

class WeaponSystem {
  constructor(scene) {
    this.scene = scene;
    this.raycaster = new THREE.Raycaster();
    this.tracers = [];
    this.muzzleFlashes = [];
    this.sparks = [];
  }

  fire(shooter, originPos, forwardDir, weaponKey = 'ASSAULT') {
    const config = WEAPON_CONFIGS[weaponKey] || WEAPON_CONFIGS.ASSAULT;
    const now = performance.now() / 1000;

    if (shooter.lastFireTime && now - shooter.lastFireTime < config.fireRate) return false;
    if (shooter.isReloading) return false;
    if ((shooter.ammo || 0) <= 0) {
      if (typeof shooter.reload === 'function') shooter.reload();
      return false;
    }

    shooter.lastFireTime = now;
    shooter.ammo--;

    if (window.audioManager) {
      // Only play full gunshot loudly if player or within 110m
      const playerPos = window.gameInstance?.player?.mesh?.position;
      if (shooter.isPlayer || !playerPos || playerPos.distanceTo(originPos) < 120) {
        window.audioManager.playShot(weaponKey);
      }
    }

    this.createMuzzleFlash(originPos, forwardDir);

    for (let p = 0; p < config.pellets; p++) {
      const spreadX = (Math.random() - 0.5) * config.spread;
      const spreadY = (Math.random() - 0.5) * config.spread;
      const spreadZ = (Math.random() - 0.5) * config.spread;
      const shootDir = forwardDir.clone().add(new THREE.Vector3(spreadX, spreadY, spreadZ)).normalize();
      this.raycastShot(shooter, originPos, shootDir, config);
    }

    return true;
  }

  _wallRayHitDist(origin, dir, maxDist) {
    const world = window.gameInstance?.world;
    if (!world || !world.collidables) return maxDist;

    let closest = maxDist;
    const invX = Math.abs(dir.x) > 1e-5 ? 1 / dir.x : 1e6;
    const invZ = Math.abs(dir.z) > 1e-5 ? 1 / dir.z : 1e6;

    for (let i = 0; i < world.collidables.length; i++) {
      const c = world.collidables[i];
      const t1 = (c.x - c.hw - origin.x) * invX;
      const t2 = (c.x + c.hw - origin.x) * invX;
      const t3 = (c.z - c.hd - origin.z) * invZ;
      const t4 = (c.z + c.hd - origin.z) * invZ;
      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));
      if (tmax >= 0 && tmin <= tmax && tmin > 0.4 && tmin < closest) {
        const hitY = origin.y + dir.y * tmin;
        if (hitY >= c.minY && hitY <= c.maxY) {
          closest = tmin;
        }
      }
    }
    return closest;
  }

  raycastShot(shooter, origin, direction, config) {
    const wallDist = this._wallRayHitDist(origin, direction, config.range);
    this.raycaster.set(origin, direction);
    this.raycaster.far = wallDist;

    const targetMeshes = [];
    const meshToEntityMap = new Map();

    if (window.gameInstance && window.gameInstance.entities) {
      window.gameInstance.entities.forEach(ent => {
        if (ent && ent !== shooter && ent.health > 0 && ent.mesh) {
          ent.mesh.traverse(child => {
            if (child.isMesh && child !== ent.chuteGroup && child !== ent.shadowDisc) {
              targetMeshes.push(child);
              meshToEntityMap.set(child, ent);
            }
          });
        }
      });
    }

    const intersects = this.raycaster.intersectObjects(targetMeshes, false);
    let hitPoint = origin.clone().addScaledVector(direction, wallDist);

    if (intersects.length > 0) {
      const hit = intersects[0];
      hitPoint = hit.point;
      const targetEntity = meshToEntityMap.get(hit.object);

      if (targetEntity) {
        const isHeadshot = hit.object.name === 'head';
        const finalDamage = isHeadshot ? Math.round(config.damage * 1.75) : config.damage;
        targetEntity.takeDamage(finalDamage, shooter);
        this.spawnImpactSparks(hitPoint, isHeadshot ? 0xfacc15 : 0xef4444);

        if (shooter.isPlayer) {
          if (window.audioManager) window.audioManager.playHitMarker();
          if (window.hud && window.hud.showHitMarker) window.hud.showHitMarker(isHeadshot);
        }
      }
    } else if (wallDist < config.range) {
      this.spawnImpactSparks(hitPoint, 0xfbbf24);
    }

    this.createTracer(origin, hitPoint, config.color);
  }

  createMuzzleFlash(pos, dir) {
    const light = new THREE.PointLight(0xffb703, 4.5, 16);
    light.position.copy(pos);
    this.scene.add(light);

    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 })
    );
    flash.position.copy(pos).addScaledVector(dir, 0.15);
    this.scene.add(flash);

    this.muzzleFlashes.push({ light, flash, time: 0.065 });
  }

  spawnImpactSparks(pos, colorHex = 0xfbbf24) {
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 0.12),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 })
      );
      m.position.copy(pos);
      const vel = new THREE.Vector3((Math.random() - 0.5) * 8, 2 + Math.random() * 5, (Math.random() - 0.5) * 8);
      this.scene.add(m);
      this.sparks.push({ mesh: m, vel, life: 0.28 });
    }
  }

  createTracer(start, end, colorHex = 0xfacc15) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.11, initialLife: 0.11 });
  }

  update(dt) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        t.line.material.dispose();
        this.tracers.splice(i, 1);
      } else {
        t.line.material.opacity = (t.life / t.initialLife) * 0.92;
      }
    }

    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      const mf = this.muzzleFlashes[i];
      mf.time -= dt;
      if (mf.time <= 0) {
        this.scene.remove(mf.light);
        if (mf.flash) this.scene.remove(mf.flash);
        this.muzzleFlashes.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
      } else {
        s.vel.y -= 18 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.material.opacity = s.life / 0.28;
      }
    }
  }
}
