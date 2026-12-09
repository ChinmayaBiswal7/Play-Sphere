/**
 * BLOCK ZONE: Procedural Loot Spawning, Death Crates & Air Supply Drops (1200x1200 Island)
 */
class LootSystem {
  constructor(scene, worldSize = 1200) {
    this.scene = scene;
    this.worldSize = worldSize;
    this.lootItems = [];
    this._boxGeo = new THREE.BoxGeometry(1.15, 0.85, 1.15);
    this._beamGeo = new THREE.CylinderGeometry(0.08, 0.28, 4.5, 6);
    this._mats = {};
    this._beamMats = {};
  }

  _getSharedMat(colorHex) {
    if (!this._mats[colorHex]) {
      this._mats[colorHex] = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.45,
        roughness: 0.4
      });
    }
    return this._mats[colorHex];
  }

  _getSharedBeamMat(colorHex) {
    if (!this._beamMats[colorHex]) {
      this._beamMats[colorHex] = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.22,
        depthWrite: false
      });
    }
    return this._beamMats[colorHex];
  }

  scatter(world) {
    this.clear();

    const pool = [
      { type: 'WEAPON', val: 'ASSAULT' },
      { type: 'WEAPON', val: 'SMG' },
      { type: 'WEAPON', val: 'SHOTGUN' },
      { type: 'WEAPON', val: 'SNIPER' },
      { type: 'MEDKIT', val: 1 },
      { type: 'SHIELD', val: 35 },
      { type: 'AMMO', val: 45 }
    ];

    // Dense compound loot around all 7 named PUBG landmarks
    const landmarks = (world && world.landmarkPoints) ? world.landmarkPoints : [{ x: 0, z: 0 }];
    landmarks.forEach(lm => {
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
        const rad = 10 + Math.random() * 48;
        const lx = lm.x + Math.cos(ang) * rad;
        const lz = lm.z + Math.sin(ang) * rad;
        const pick = pool[i % pool.length];
        const gy = world ? world.getGroundY(lx, lz) : 0;
        this.spawnLoot(lx, lz, pick.type, pick.val, gy);
      }
    });

    // Scatter 45 additional crates across the long map
    for (let i = 0; i < 45; i++) {
      const rx = (Math.random() - 0.5) * (this.worldSize - 140);
      const rz = (Math.random() - 0.5) * (this.worldSize - 140);
      const t = pool[Math.floor(Math.random() * pool.length)];
      const gy = world ? world.getGroundY(rx, rz) : 0;
      if (gy < 0.0) continue;
      this.spawnLoot(rx, rz, t.type, t.val, gy);
    }
  }

  spawnDeathCrate(x, z, weaponKey, world) {
    const gy = world ? world.getGroundY(x, z) : 0;
    this.spawnLoot(x, z, 'WEAPON', weaponKey || 'ASSAULT', gy);
    this.spawnLoot(x + 1.4, z, 'MEDKIT', 1, gy);
  }

  spawnLoot(x, z, type, val, groundY = 0) {
    const configs = window.WEAPON_CONFIGS || {};
    let colorHex = 0xfacc15;
    let label = 'Loot Crate';

    if (type === 'WEAPON') {
      const conf = configs[val];
      colorHex = conf ? conf.color : 0xfacc15;
      label = conf ? conf.name : val;
    } else if (type === 'MEDKIT') {
      colorHex = 0x22c55e;
      label = 'First Aid Medkit (+45 HP)';
    } else if (type === 'SHIELD') {
      colorHex = 0x38bdf8;
      label = 'Kevlar Armor Plate (+35 SP)';
    } else if (type === 'AMMO') {
      colorHex = 0xf97316;
      label = `Ammo Pack (+${val})`;
    }

    const group = new THREE.Group();
    const baseY = groundY + 0.85;
    group.position.set(x, baseY, z);

    const box = new THREE.Mesh(this._boxGeo, this._getSharedMat(colorHex));
    group.add(box);

    // Subtle upward vertical loot beam for long-distance spotting
    const beam = new THREE.Mesh(this._beamGeo, this._getSharedBeamMat(colorHex));
    beam.position.y = 2.4;
    group.add(beam);

    this.scene.add(group);
    this.lootItems.push({ mesh: group, type, val, label, initialY: baseY, active: true });
  }

  checkPickup(player, dt = 0.016) {
    if (!player || !player.mesh || player.isDead) return;
    const time = performance.now() / 1000;
    const pPos = player.mesh.position;

    for (let i = this.lootItems.length - 1; i >= 0; i--) {
      const item = this.lootItems[i];
      if (!item.active) continue;

      const dx = pPos.x - item.mesh.position.x;
      const dz = pPos.z - item.mesh.position.z;
      const distSq = dx * dx + dz * dz;
      if (distSq > 22500) continue; // cull animations >150m away

      item.mesh.rotation.y += dt * 2.0;
      item.mesh.position.y = item.initialY + Math.sin(time * 3.5 + i) * 0.16;

      if (distSq < 6.76) {
        this.collectLoot(item, player);
      }
    }
  }

  collectLoot(item, player) {
    if (!item || !item.active) return;
    item.active = false;
    this.scene.remove(item.mesh);

    if (item.type === 'WEAPON') {
      if (typeof player.equipWeapon === 'function') player.equipWeapon(item.val);
    } else if (item.type === 'MEDKIT') {
      player.medkits = (player.medkits || 0) + item.val;
    } else if (item.type === 'SHIELD') {
      player.shield = Math.min(player.maxShield || 100, (player.shield || 0) + item.val);
    } else if (item.type === 'AMMO') {
      if (typeof player.addAmmo === 'function') player.addAmmo(item.val);
    }

    if (window.audioManager) window.audioManager.playPickup();
    if (window.gameInstance && window.gameInstance.hud) {
      window.gameInstance.hud.showLootPickup(item.label || item.type);
    }
  }

  clear() {
    this.lootItems.forEach(item => {
      if (item.mesh) this.scene.remove(item.mesh);
    });
    this.lootItems = [];
  }
}
