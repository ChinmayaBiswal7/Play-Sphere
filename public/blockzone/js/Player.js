/**
 * BLOCK ZONE: Player — Visible Articulated Character, 3D Parachute Canopy, Weapons, Combat & Inventory
 */
class Player {
  constructor(scene) {
    this.scene = scene;
    this.mesh = new THREE.Group();
    this.name = 'YOU';
    this.isPlayer = true;

    this.velocity = new THREE.Vector3();
    this.isGrounded = false;
    this.isJumping = false;
    this.isSprinting = false;
    this.isCrouching = false;

    this.hp = 100;
    this.shield = 50;
    this.maxHp = 100;
    this.maxShield = 100;
    this.kills = 0;
    this.isDead = false;
    this.medkits = 2;

    // Weapon slots + Combat state
    this.weapons = ['PISTOL'];
    this.currentWeapon = 'PISTOL';
    this.ammoByWeapon = { PISTOL: 12 };
    this.reserveByWeapon = { PISTOL: 36 };
    this.isReloading = false;
    this.reloadTimer = 0;
    this.lastFireTime = 0;
    this.isFiring = false;

    this.moveSpeed = 9.5;
    this.sprintMult = 1.55;
    this.crouchMult = 0.55;
    this.jumpForce = 10.5;
    this.gravity = -24;
    this.worldLimit = 580;

    this.keys = {};
    this._initInput();
    this._buildCharacter();
    this._buildParachute();

    this.mesh.position.set(0, -250, 0);
    this.scene.add(this.mesh);
  }

  // Unified health alias so BotAI / WeaponSystem work seamlessly
  get health() { return this.hp; }
  set health(val) { this.hp = Math.max(0, Math.min(this.maxHp, val)); }

  get ammo() { return this.ammoByWeapon[this.currentWeapon] || 0; }
  set ammo(val) { this.ammoByWeapon[this.currentWeapon] = Math.max(0, val); }

  get reserveAmmo() { return this.reserveByWeapon[this.currentWeapon] || 0; }
  set reserveAmmo(val) { this.reserveByWeapon[this.currentWeapon] = Math.max(0, val); }

  _buildCharacter() {
    const skin = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.6 });
    const vest = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.55 });
    const tactical = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    const boots = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.35 });

    // Ground shadow disc
    this.shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.65, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false })
    );
    this.shadowDisc.rotation.x = -Math.PI / 2;
    this.shadowDisc.position.y = 0.04;
    this.mesh.add(this.shadowDisc);

    this.head = this._box(0.54, 0.56, 0.54, skin);
    this.head.name = 'head';
    this.head.position.set(0, 1.98, 0);
    this.head.castShadow = true;

    this.helmet = this._box(0.60, 0.28, 0.60, helmetMat);
    this.helmet.position.set(0, 2.22, 0);
    this.helmet.castShadow = true;

    // Backpack
    this.backpack = this._box(0.58, 0.72, 0.34, new THREE.MeshStandardMaterial({ color: 0x4b5320, roughness: 0.8 }));
    this.backpack.position.set(0, 1.32, 0.36);

    this.torso = this._box(0.76, 0.84, 0.44, vest);
    this.torso.position.set(0, 1.28, 0);
    this.torso.castShadow = true;

    this.leftArm = this._box(0.26, 0.74, 0.28, tactical);
    this.rightArm = this._box(0.26, 0.74, 0.28, tactical);
    this.leftArm.position.set(-0.52, 1.26, 0);
    this.rightArm.position.set(0.52, 1.26, 0);

    this.hips = this._box(0.70, 0.24, 0.40, pants);
    this.hips.position.set(0, 0.74, 0);

    this.leftLeg = this._box(0.30, 0.74, 0.34, pants);
    this.rightLeg = this._box(0.30, 0.74, 0.34, pants);
    this.leftLeg.position.set(-0.20, 0.38, 0);
    this.rightLeg.position.set(0.20, 0.38, 0);

    this.leftBoot = this._box(0.32, 0.18, 0.40, boots);
    this.rightBoot = this._box(0.32, 0.18, 0.40, boots);
    this.leftBoot.position.set(-0.20, 0.09, -0.04);
    this.rightBoot.position.set(0.20, 0.09, -0.04);

    // 3D held weapon group
    this.gunGroup = new THREE.Group();
    this.gunBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.18, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.3 })
    );
    this.gunBody.position.set(0, 0, -0.35);
    this.gunGroup.add(this.gunBody);
    this.gunGroup.position.set(0.46, 1.32, -0.22);

    [
      this.head, this.helmet, this.backpack, this.torso,
      this.leftArm, this.rightArm, this.hips,
      this.leftLeg, this.rightLeg, this.leftBoot, this.rightBoot,
      this.gunGroup
    ].forEach(m => this.mesh.add(m));

    this.mesh.userData.isPlayer = true;
  }

  _buildParachute() {
    this.chuteGroup = new THREE.Group();
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xf97316, side: THREE.DoubleSide, roughness: 0.65 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, side: THREE.DoubleSide, roughness: 0.65 });

    // Curved ram-air paraglider canopy
    const center = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 2.2), wingMat);
    center.position.y = 4.6;
    const leftTip = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 2.0), trimMat);
    leftTip.position.set(-2.8, 4.1, 0);
    leftTip.rotation.z = 0.42;
    const rightTip = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 2.0), trimMat);
    rightTip.position.set(2.8, 4.1, 0);
    rightTip.rotation.z = -0.42;
    this.chuteGroup.add(center, leftTip, rightTip);

    // Risers down to player shoulders
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    [[-3.0, -0.8], [-3.0, 0.8], [3.0, -0.8], [3.0, 0.8]].forEach(([cx, cz]) => {
      const len = 3.2;
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, len, 4), lineMat);
      line.position.set(cx * 0.55, 2.9, cz * 0.55);
      line.rotation.z = cx > 0 ? -0.45 : 0.45;
      this.chuteGroup.add(line);
    });

    this.chuteGroup.visible = false;
    this.mesh.add(this.chuteGroup);
  }

  setParachuteOpen(isOpen) {
    if (this.chuteGroup) this.chuteGroup.visible = !!isOpen;
    this.mesh.visible = true;
    this.shadowDisc.visible = !isOpen;
  }

  _box(w, h, d, mat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  _initInput() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      const gi = window.gameInstance;
      if (!gi || gi.state !== 'PLAYING' || this.isDead) return;

      if (e.code === 'KeyR') this.reload();
      if (e.code === 'KeyH' || e.code === 'Digit4') this.useMedkit();
      if (e.code === 'Digit1' && this.weapons[0]) this.selectWeapon(this.weapons[0]);
      if (e.code === 'Digit2' && this.weapons[1]) this.selectWeapon(this.weapons[1]);
      if (e.code === 'Digit3' && this.weapons[2]) this.selectWeapon(this.weapons[2]);
      if (e.code === 'KeyV' && gi.camera) {
        const mode = gi.camera.togglePerspective();
        if (window.hud) window.hud.showLootPickup(`CAMERA: ${mode}`);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener('mousedown', (e) => {
      if (e.target && e.target.closest && e.target.closest('button, a, .end-btn, #home-screen, #drop-screen')) return;
      if (e.button === 0) this.isFiring = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.isFiring = false;
    });
  }

  equipWeapon(weaponKey) {
    const conf = (typeof WEAPON_CONFIGS !== 'undefined' && WEAPON_CONFIGS[weaponKey]) || { magSize: 30, reserveAmmo: 90 };
    if (!this.weapons.includes(weaponKey)) {
      if (this.weapons.length >= 3) {
        const idx = Math.max(0, this.weapons.indexOf(this.currentWeapon));
        this.weapons[idx] = weaponKey;
      } else {
        this.weapons.push(weaponKey);
      }
    }
    this.ammoByWeapon[weaponKey] = conf.magSize;
    this.reserveByWeapon[weaponKey] = (this.reserveByWeapon[weaponKey] || 0) + (conf.reserveAmmo || conf.magSize * 3);
    this.selectWeapon(weaponKey);
  }

  selectWeapon(weaponKey) {
    this.currentWeapon = weaponKey;
    this.isReloading = false;
    const conf = (typeof WEAPON_CONFIGS !== 'undefined' && WEAPON_CONFIGS[weaponKey]);
    if (this.gunBody && conf) {
      this.gunBody.material.color.setHex(conf.color || 0x1e293b);
      this.gunBody.scale.z = weaponKey === 'SNIPER' ? 1.45 : (weaponKey === 'PISTOL' ? 0.55 : 1.0);
    }
    if (window.hud && conf) {
      window.hud.setWeapon(conf.name, this.ammo, this.reserveAmmo);
    }
  }

  addAmmo(amount) {
    this.reserveByWeapon[this.currentWeapon] = (this.reserveByWeapon[this.currentWeapon] || 0) + amount;
    if (window.hud && typeof WEAPON_CONFIGS !== 'undefined') {
      const conf = WEAPON_CONFIGS[this.currentWeapon];
      window.hud.setWeapon(conf ? conf.name : this.currentWeapon, this.ammo, this.reserveAmmo);
    }
  }

  useMedkit() {
    if (this.medkits <= 0 || this.hp >= this.maxHp) return false;
    this.medkits--;
    this.hp = Math.min(this.maxHp, this.hp + 45);
    if (window.audioManager) window.audioManager.playPickup();
    if (window.hud) window.hud.showLootPickup(`MEDKIT APPLIED (+45 HP) • ${this.medkits} LEFT`);
    return true;
  }

  reload() {
    if (this.isReloading) return;
    const conf = (typeof WEAPON_CONFIGS !== 'undefined' && WEAPON_CONFIGS[this.currentWeapon]);
    if (!conf) return;
    if (this.ammo >= conf.magSize || this.reserveAmmo <= 0) return;

    this.isReloading = true;
    this.reloadTimer = 1.25;
    if (window.audioManager) window.audioManager.playReload();
    if (window.hud) window.hud.showLootPickup(`RELOADING ${conf.name.toUpperCase()}...`);
  }

  update(dt, cameraRig, world, weaponSystem) {
    if (this.isDead) return;
    this.mesh.visible = !(cameraRig.mode === 'FPP');

    // Handle active reload countdown
    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        const conf = WEAPON_CONFIGS[this.currentWeapon];
        const needed = conf.magSize - this.ammo;
        const take = Math.min(needed, this.reserveAmmo);
        this.ammo += take;
        this.reserveAmmo -= take;
        if (window.hud) window.hud.setWeapon(conf.name, this.ammo, this.reserveAmmo);
      }
    }

    const forward = cameraRig.getForwardDir();
    const right = cameraRig.getRightDir();

    const moveDir = new THREE.Vector3();
    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveDir.add(forward);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveDir.add(forward.clone().negate());
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveDir.add(right.clone().negate());
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveDir.add(right);

    const isMoving = moveDir.lengthSq() > 0;
    this.isSprinting = isMoving && (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && !cameraRig.isAiming;
    this.isCrouching = !!(this.keys['KeyC'] || this.keys['ControlLeft']);

    let speed = this.moveSpeed;
    if (this.isSprinting) speed *= this.sprintMult;
    if (this.isCrouching) speed *= this.crouchMult;

    if (isMoving) {
      moveDir.normalize().multiplyScalar(speed);
      this.velocity.x = moveDir.x;
      this.velocity.z = moveDir.z;
    } else {
      this.velocity.x *= 0.65;
      this.velocity.z *= 0.65;
    }

    // Face camera aim yaw smoothly when fighting (Three.js character front = -Z when yaw=0!)
    this.mesh.rotation.y = cameraRig.yaw;

    // Jump
    if (this.keys['Space'] && this.isGrounded) {
      this.velocity.y = this.jumpForce;
      this.isGrounded = false;
      this.isJumping = true;
    }

    this.velocity.y += this.gravity * dt;

    const prevPos = this.mesh.position.clone();
    this.mesh.position.x += this.velocity.x * dt;
    this.mesh.position.y += this.velocity.y * dt;
    this.mesh.position.z += this.velocity.z * dt;

    // World wall/obstacle collision + hill ground following
    if (world && world.resolveCollision) {
      world.resolveCollision(this.mesh.position, prevPos, 0.65);
    }

    const groundY = world ? world.getGroundY(this.mesh.position.x, this.mesh.position.z) : 0;
    if (this.mesh.position.y <= groundY) {
      this.mesh.position.y = groundY;
      this.velocity.y = 0;
      this.isGrounded = true;
      this.isJumping = false;
    }

    this.mesh.position.x = THREE.MathUtils.clamp(this.mesh.position.x, -this.worldLimit, this.worldLimit);
    this.mesh.position.z = THREE.MathUtils.clamp(this.mesh.position.z, -this.worldLimit, this.worldLimit);

    // Firing Weapon (Mouse Left Button OR KeyE fallback if mouse unclicked)
    if ((this.isFiring || this.keys['KeyG']) && weaponSystem) {
      const aimDir = cameraRig.getAimDir();
      const muzzlePos = (cameraRig.mode === 'FPP')
        ? cameraRig.getCameraPosition().addScaledVector(aimDir, 0.8).add(new THREE.Vector3(0, -0.15, 0))
        : this.mesh.position.clone().add(new THREE.Vector3(0, 1.48, 0)).addScaledVector(aimDir, 0.8);

      const fired = weaponSystem.fire(this, muzzlePos, aimDir, this.currentWeapon);
      if (fired) {
        cameraRig.addRecoil(this.currentWeapon === 'SNIPER' ? 0.09 : (this.currentWeapon === 'SHOTGUN' ? 0.07 : 0.022));
        const conf = WEAPON_CONFIGS[this.currentWeapon];
        if (window.hud && conf) window.hud.setWeapon(conf.name, this.ammo, this.reserveAmmo);
      }
    }

    this._animateLegs(isMoving, dt);
    const crouchScale = this.isCrouching ? 0.72 : 1.0;
    this.mesh.scale.y = THREE.MathUtils.lerp(this.mesh.scale.y, crouchScale, 0.18);
  }

  _animateLegs(isMoving, dt) {
    if (!this._legTimer) this._legTimer = 0;
    if (isMoving) this._legTimer += dt * (this.isSprinting ? 11 : 6.8);
    else this._legTimer = THREE.MathUtils.lerp(this._legTimer, 0, 0.15);

    const swing = Math.sin(this._legTimer) * 0.45;
    if (this.leftLeg) this.leftLeg.rotation.x = swing;
    if (this.rightLeg) this.rightLeg.rotation.x = -swing;
    if (this.leftArm) this.leftArm.rotation.x = -swing * 0.45;
  }

  takeDamage(amount, shooter = null) {
    if (this.isDead) return;
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, amount);
      this.shield -= absorbed;
      amount -= absorbed;
    }
    this.hp = Math.max(0, this.hp - amount);
    if (window.hud && window.hud.showDamageFlash) window.hud.showDamageFlash();
    if (this.hp <= 0) {
      this.isDead = true;
      this.killerName = shooter ? shooter.name : 'The Blue Zone';
      this.mesh.rotation.z = Math.PI / 2;
      if (window.audioManager) window.audioManager.playEliminated();
    }
  }

  respawn(x, y, z) {
    this.mesh.position.set(x, y, z);
    this.mesh.rotation.set(0, 0, 0);
    this.mesh.scale.set(1, 1, 1);
    this.mesh.visible = true;
    this.setParachuteOpen(false);
    this.velocity.set(0, 0, 0);
    this.hp = this.maxHp;
    this.shield = 50;
    this.kills = 0;
    this.medkits = 2;
    this.weapons = ['PISTOL'];
    this.ammoByWeapon = { PISTOL: 12 };
    this.reserveByWeapon = { PISTOL: 36 };
    this.selectWeapon('PISTOL');
    this.isDead = false;
    this.isGrounded = false;
    this.isReloading = false;
  }

  getPosition() { return this.mesh.position.clone(); }
}
