/**
 * BLOCK ZONE: 29 Tactical AI Opponents — Parachuting, Combat, Cover Strafe & SafeZone Rotation
 */
const BOT_NAMES = [
  'Viper_01', 'Shadow_99', 'Ghost_X', 'NinjaBot', 'Blaze_77',
  'Striker_9', 'Alpha_Wolf', 'Titan_88', 'Phoenix_4', 'Storm_Rider',
  'Apex_Pro', 'Cyber_Punk', 'Rogue_X', 'Frost_Byte', 'Spectre_0',
  'Iron_Claw', 'Venom_07', 'Delta_Force', 'Hawk_Eye', 'Kobra_IND',
  'Sniper_Raj', 'Vikram_OP', 'Blitz_22', 'Falcon_7', 'Tornado_X',
  'Reaper_99', 'Nomad_33', 'Vector_Pro', 'Hunter_01'
];

const BOT_COLORS = [
  0xef4444, 0xf97316, 0x10b981, 0x8b5cf6, 0xec4899,
  0x06b6d4, 0xf59e0b, 0x6366f1, 0x14b8a6, 0x84cc16,
  0xd946ef, 0x0ea5e9, 0xf43f5e, 0x64748b, 0xe11d48
];

class BotAI {
  constructor(scene, position, index) {
    this.scene = scene;
    this.name = BOT_NAMES[index] || `Bot_${index + 1}`;
    this.colorHex = BOT_COLORS[index % BOT_COLORS.length];
    this.isPlayer = false;

    this.health = 100;
    this.maxHealth = 100;
    this.shield = 25;
    this.speed = 7.5 + Math.random() * 2.5;

    const weapons = ['ASSAULT', 'SMG', 'SHOTGUN', 'PISTOL', 'SNIPER'];
    this.currentWeapon = weapons[Math.floor(Math.random() * weapons.length)];
    const conf = (window.WEAPON_CONFIGS && window.WEAPON_CONFIGS[this.currentWeapon]) || { magSize: 30, fireRate: 0.25 };
    this.ammo = conf.magSize;
    this.reserveAmmo = 999;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.accuracy = 0.55 + Math.random() * 0.25;

    this.lastFireTime = 0;
    this.state = 'WANDER';
    this.target = null;
    this.wanderTarget = position.clone();
    this.stateTimer = Math.random() * 4;
    this.strafeDir = Math.random() < 0.5 ? 1 : -1;

    this.buildBotModel(position);
  }

  buildBotModel(pos) {
    this.mesh = new THREE.Group();
    this.mesh.position.copy(pos);

    const headMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.6 });
    this.head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.56), headMat);
    this.head.name = 'head';
    this.head.position.y = 1.98;
    this.head.castShadow = true;
    this.mesh.add(this.head);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.24, 0.62),
      new THREE.MeshStandardMaterial({ color: this.colorHex, roughness: 0.45 })
    );
    cap.position.y = 0.24;
    this.head.add(cap);

    const bodyMat = new THREE.MeshStandardMaterial({ color: this.colorHex, roughness: 0.55 });
    this.body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.84, 0.44), bodyMat);
    this.body.position.y = 1.28;
    this.body.castShadow = true;
    this.mesh.add(this.body);

    const limbMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    this.leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.74, 0.24), bodyMat);
    this.leftArm.position.set(-0.52, 1.26, 0);
    this.mesh.add(this.leftArm);

    this.rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.74, 0.24), bodyMat);
    this.rightArm.position.set(0.52, 1.26, 0);
    this.mesh.add(this.rightArm);

    const gun = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.16, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 })
    );
    gun.position.set(0, -0.15, -0.35);
    this.rightArm.add(gun);

    this.leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.74, 0.34), limbMat);
    this.leftLeg.position.set(-0.20, 0.38, 0);
    this.mesh.add(this.leftLeg);

    this.rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.74, 0.34), limbMat);
    this.rightLeg.position.set(0.20, 0.38, 0);
    this.mesh.add(this.rightLeg);

    this.scene.add(this.mesh);
  }

  reload() {
    if (this.isReloading) return;
    this.isReloading = true;
    this.reloadTimer = 1.6;
  }

  takeDamage(amount, shooter, isStorm = false) {
    if (this.health <= 0) return;

    let remaining = amount;
    if (!isStorm && this.shield > 0) {
      if (this.shield >= remaining) {
        this.shield -= remaining;
        remaining = 0;
      } else {
        remaining -= this.shield;
        this.shield = 0;
      }
    }

    this.health = Math.max(0, this.health - remaining);

    if (shooter && shooter.health > 0 && this.state !== 'DEAD') {
      this.target = shooter;
      this.state = 'COMBAT';
    }

    if (this.health <= 0) {
      this.die(shooter ? shooter.name : (isStorm ? 'The Blue Zone' : 'Unknown'), shooter);
    }
  }

  die(killerName, killerEntity) {
    this.state = 'DEAD';
    this.scene.remove(this.mesh);

    if (killerEntity && killerEntity.isPlayer) {
      killerEntity.kills = (killerEntity.kills || 0) + 1;
    }

    if (window.hud) {
      window.hud.addKill(killerName || 'Unknown', this.name, !!(killerEntity && killerEntity.isPlayer));
    }

    // Drop real Death Loot Crate on body spot
    if (window.gameInstance && window.gameInstance.loot) {
      window.gameInstance.loot.spawnDeathCrate(
        this.mesh.position.x,
        this.mesh.position.z,
        this.currentWeapon,
        window.gameInstance.world
      );
    }
  }

  update(dt, entities, world, weaponSystem, safeZone) {
    if (this.health <= 0 || this.state === 'DEAD') return;

    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        const conf = (window.WEAPON_CONFIGS && window.WEAPON_CONFIGS[this.currentWeapon]) || { magSize: 30 };
        this.ammo = conf.magSize;
      }
    }

    this.stateTimer += dt;

    if (safeZone) {
      const distToZone = Math.hypot(this.mesh.position.x - safeZone.center.x, this.mesh.position.z - safeZone.center.z);
      if (distToZone > safeZone.currentRadius * 0.90) {
        this.state = 'RUN_TO_ZONE';
      }
      if (distToZone > safeZone.currentRadius) {
        this.takeDamage((safeZone.getCurrentDps ? safeZone.getCurrentDps() : 4) * dt, null, true);
      }
    }

    let isMoving = false;
    if (this.state === 'RUN_TO_ZONE' && safeZone) {
      const toCenter = safeZone.center.clone().sub(this.mesh.position).setY(0).normalize();
      this.moveInDirection(toCenter, dt, world, this.speed * 1.25);
      isMoving = true;
      const dist = Math.hypot(this.mesh.position.x - safeZone.center.x, this.mesh.position.z - safeZone.center.z);
      if (dist < safeZone.currentRadius * 0.65) this.state = 'WANDER';
    } else if (this.state === 'COMBAT') {
      if (!this.target || this.target.health <= 0 || this.target.isDead) {
        this.target = null;
        this.state = 'WANDER';
        return;
      }

      const distToTarget = this.mesh.position.distanceTo(this.target.mesh.position);
      if (distToTarget > 95) {
        this.target = null;
        this.state = 'WANDER';
        return;
      }

      const lookPos = this.target.mesh.position.clone();
      lookPos.y = this.mesh.position.y;
      // Three.js Bot mesh front is -Z, so rotate yaw away from lookPos + PI
      const dx = lookPos.x - this.mesh.position.x;
      const dz = lookPos.z - this.mesh.position.z;
      this.mesh.rotation.y = Math.atan2(-dx, -dz);

      const toTarget = new THREE.Vector3(dx, 0, dz).normalize();
      const perp = new THREE.Vector3(-toTarget.z * this.strafeDir, 0, toTarget.x * this.strafeDir);

      if (Math.floor(this.stateTimer) % 3 === 0 && Math.random() < 0.03) {
        this.strafeDir *= -1;
      }

      if (distToTarget > 28) {
        this.moveInDirection(toTarget.clone().addScaledVector(perp, 0.35).normalize(), dt, world, this.speed);
        isMoving = true;
      } else if (distToTarget < 10) {
        this.moveInDirection(toTarget.clone().negate().addScaledVector(perp, 0.6).normalize(), dt, world, this.speed * 0.85);
        isMoving = true;
      } else {
        this.moveInDirection(perp, dt, world, this.speed * 0.65);
        isMoving = true;
      }

      // Engage with real weaponSystem raycast + tracers + audio!
      if (weaponSystem) {
        const now = performance.now() / 1000;
        const conf = (window.WEAPON_CONFIGS && window.WEAPON_CONFIGS[this.currentWeapon]) || { fireRate: 0.25 };
        if (now - this.lastFireTime >= conf.fireRate + 0.16) {
          const origin = this.mesh.position.clone().add(new THREE.Vector3(0, 1.45, 0));
          const targetPt = this.target.mesh.position.clone().add(new THREE.Vector3(0, 1.25, 0));
          const shootDir = targetPt.sub(origin).normalize();
          const miss = (1 - this.accuracy) * 0.14;
          shootDir.x += (Math.random() - 0.5) * miss;
          shootDir.y += (Math.random() - 0.5) * miss * 0.6;
          shootDir.z += (Math.random() - 0.5) * miss;
          weaponSystem.fire(this, origin, shootDir.normalize(), this.currentWeapon);
        }
      }
    } else {
      // WANDER + Enemy Awareness Scan
      let nearest = null, minD = 70;
      for (let i = 0; i < entities.length; i++) {
        const ent = entities[i];
        if (!ent || ent === this || ent.health <= 0 || ent.isDead || !ent.mesh) continue;
        const d = this.mesh.position.distanceTo(ent.mesh.position);
        if (d < minD) { minD = d; nearest = ent; }
      }
      if (nearest) {
        this.target = nearest;
        this.state = 'COMBAT';
      } else {
        const toWander = this.wanderTarget.clone().sub(this.mesh.position).setY(0);
        if (toWander.length() < 4 || this.stateTimer > 9) {
          this.stateTimer = 0;
          const lim = (world ? world.size : 1200) * 0.40;
          this.wanderTarget.set((Math.random() - 0.5) * 2 * lim, 0, (Math.random() - 0.5) * 2 * lim);
        } else {
          toWander.normalize();
          this.moveInDirection(toWander, dt, world, this.speed);
          isMoving = true;
        }
      }
    }

    // Clamp inside island + follow terrain elevation
    const groundY = world ? world.getGroundY(this.mesh.position.x, this.mesh.position.z) : 0;
    this.mesh.position.y = groundY;

    const time = performance.now() * 0.008;
    if (isMoving) {
      this.leftLeg.rotation.x = Math.sin(time) * 0.48;
      this.rightLeg.rotation.x = -Math.sin(time) * 0.48;
      this.leftArm.rotation.x = -Math.sin(time) * 0.35;
    } else {
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
    }
    this.rightArm.rotation.x = this.state === 'COMBAT' ? -0.9 : 0;
  }

  moveInDirection(dir, dt, world, speed) {
    const prev = this.mesh.position.clone();
    this.mesh.position.x += dir.x * speed * dt;
    this.mesh.position.z += dir.z * speed * dt;
    if (world && world.resolveCollision) {
      world.resolveCollision(this.mesh.position, prev, 0.70);
    }
    if (world && this.mesh.position.distanceTo(prev) < 0.01 && Math.random() < 0.08) {
      const lim = world.size * 0.38;
      this.wanderTarget.set((Math.random() - 0.5) * 2 * lim, 0, (Math.random() - 0.5) * 2 * lim);
    }
    if (this.state !== 'COMBAT') {
      this.mesh.rotation.y = Math.atan2(-dir.x, -dir.z);
    }
  }
}
