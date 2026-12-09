/**
 * BLOCK ZONE: Battle Royale — Main Game Orchestrator (1200x1200 Island, Parachute, Combat, Bots & Zone)
 */
class BlockZoneGame {
  constructor() {
    this.canvas = document.getElementById('bg-canvas');
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'bg-canvas';
      document.body.prepend(this.canvas);
    }

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x162b47, 0.0011);
    this.scene.background = new THREE.Color(0x0c1c36);

    this._setupLighting();

    this.state = 'MENU'; // MENU | DROP | PARACHUTE | PLAYING | DEAD | WIN
    this.clock = new THREE.Clock();
    this.matchTime = 0;
    this.maxTime = 600; // 10-minute match
    this.totalPlayers = 30;
    this.aliveCount = 30;
    this.worldSize = 1200;

    this.camera = new CameraRig(this.canvas);
    this.world = new World(this.scene, this.worldSize);
    this.weaponSystem = new WeaponSystem(this.scene);
    this.player = new Player(this.scene);
    this.hud = new HUD();
    this.bots = [];
    this.entities = [this.player];
    this.plane = null;

    this._dropStartY = 175;
    this._chuteAutoY = 58;
    this._chuteOpen = false;
    this._fallSpeed = -18;
    this._chuteSpeed = 14;

    this.safeZone = new SafeZone(this.scene, this.worldSize);
    this.loot = new LootSystem(this.scene, this.worldSize);

    window.gameInstance = this;
    window.hud = this.hud;
    window.addEventListener('resize', () => this._onResize());

    this._initMenuButtons();
    this._showScreen('home-screen');
    this._animate();
  }

  _setupLighting() {
    const ambient = new THREE.AmbientLight(0x9ec5ff, 0.48);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffad66, 1.35);
    sun.position.set(-110, 140, -90);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 360;
    sun.shadow.camera.left = -95;
    sun.shadow.camera.right = 95;
    sun.shadow.camera.top = 95;
    sun.shadow.camera.bottom = -95;
    sun.shadow.bias = -0.0008;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this._sunLight = sun;

    const hemi = new THREE.HemisphereLight(0x60a5fa, 0x1a381d, 0.55);
    this.scene.add(hemi);
  }

  _initMenuButtons() {
    const dropBtn = document.getElementById('btn-drop-in');
    if (dropBtn) dropBtn.addEventListener('click', () => this.startDrop());

    const jumpBtn = document.getElementById('btn-jump-plane');
    if (jumpBtn) jumpBtn.addEventListener('click', () => this._jump());

    document.querySelectorAll('.persp-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.textContent.trim().toUpperCase();
        this.camera.setMode(mode === 'FPP' ? 'FPP' : 'TPP');
      });
    });

    const playAgainDeath = document.getElementById('btn-play-again-death');
    if (playAgainDeath) playAgainDeath.onclick = () => this.startDrop();
    const playAgainWin = document.getElementById('btn-play-again-win');
    if (playAgainWin) playAgainWin.onclick = () => this.startDrop();

    const menuDeath = document.getElementById('btn-menu-death');
    if (menuDeath) menuDeath.onclick = () => this._backToMenu();
    const menuWin = document.getElementById('btn-menu-win');
    if (menuWin) menuWin.onclick = () => this._backToMenu();

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && (this.state === 'PLAYING' || this.state === 'PARACHUTE')) {
        if (document.pointerLockElement) {
          try { document.exitPointerLock(); } catch (err) {}
        }
      }
    });
  }

  _showScreen(id) {
    ['home-screen', 'drop-screen', 'death-screen', 'win-screen'].forEach(s => {
      const el = document.getElementById(s);
      if (el) el.classList.add('hidden');
    });

    const gameScr = document.getElementById('game-screen');
    const hud = document.getElementById('hud-overlay');

    if (id === 'home-screen') {
      document.getElementById('home-screen')?.classList.remove('hidden');
      if (gameScr) gameScr.classList.add('hidden');
      if (hud) hud.classList.add('hidden');
    } else if (id === 'drop-screen') {
      document.getElementById('drop-screen')?.classList.remove('hidden');
      if (gameScr) gameScr.classList.remove('hidden');
      if (hud) hud.classList.add('hidden');
    } else if (id === 'hud-overlay') {
      if (gameScr) gameScr.classList.remove('hidden');
      if (hud) hud.classList.remove('hidden');
    } else if (id === 'death-screen') {
      if (gameScr) gameScr.classList.add('hidden');
      document.getElementById('death-screen')?.classList.remove('hidden');
    } else if (id === 'win-screen') {
      if (gameScr) gameScr.classList.add('hidden');
      document.getElementById('win-screen')?.classList.remove('hidden');
    }
  }

  _backToMenu() {
    this.state = 'MENU';
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {}
    this._cleanupMatch();
    this._showScreen('home-screen');
  }

  _cleanupMatch() {
    if (this._jumpHandler) window.removeEventListener('keydown', this._jumpHandler);
    clearTimeout(this._autoJumpTimer);
    if (this.plane) {
      this.plane.dispose();
      this.plane = null;
    }
    this.bots.forEach(b => { if (b.mesh) this.scene.remove(b.mesh); });
    this.bots = [];
    this.entities = [this.player];
    this.player.respawn(0, -250, 0);
    this.matchTime = 0;
    this.aliveCount = this.totalPlayers;
    this.safeZone.reset();
    this.loot.clear();
    this.hud.reset();
  }

  startDrop() {
    this._cleanupMatch();
    this.state = 'DROP';
    if (window.audioManager) window.audioManager.init();

    this._showScreen('drop-screen');
    this.plane = new DropPlane(this.scene, this.worldSize);
    this._spawnBots();
    this.loot.scatter(this.world);
    this.hud.setWeapon('P92 Tactical', this.player.ammo, this.player.reserveAmmo);

    this._jumpHandler = (e) => {
      if ((e.code === 'Space' || e.code === 'KeyF') && this.state === 'DROP') {
        this._jump();
      } else if ((e.code === 'Space' || e.code === 'KeyF') && this.state === 'PARACHUTE' && !this._chuteOpen) {
        this._deployChute();
      }
    };
    window.addEventListener('keydown', this._jumpHandler);

    this._autoJumpTimer = setTimeout(() => {
      if (this.state === 'DROP') this._jump();
    }, 28000);
  }

  _jump() {
    if (this.state !== 'DROP') return;
    this.state = 'PARACHUTE';
    clearTimeout(this._autoJumpTimer);

    const jumpPos = this.plane ? this.plane.getJumpPosition() : new THREE.Vector3(0, this._dropStartY, 0);
    this.player.respawn(jumpPos.x, this._dropStartY, jumpPos.z);
    this._chuteOpen = false;
    this._fallSpeed = -24;

    this._showScreen('hud-overlay');
    this.hud.updateParachute(jumpPos.y, false);
    this.camera.yaw = 0;
    this.camera.pitch = -0.35;
  }

  _deployChute() {
    if (this._chuteOpen) return;
    this._chuteOpen = true;
    this.player.setParachuteOpen(true);
    if (window.audioManager) window.audioManager.playPickup();
  }

  _updateParachute(dt) {
    const pos = this.player.mesh.position;

    if (!this._chuteOpen && pos.y <= this._chuteAutoY) {
      this._deployChute();
    }

    if (this._chuteOpen) {
      this._fallSpeed = THREE.MathUtils.lerp(this._fallSpeed, -this._chuteSpeed, 0.12);
    } else {
      this._fallSpeed = Math.max(-52, this._fallSpeed - 22 * dt);
    }

    pos.y += this._fallSpeed * dt;

    // Responsive WASD glide steering toward desired landmark while falling!
    const glideSpeed = this._chuteOpen ? 24 : 18;
    const fwd = this.camera.getForwardDir();
    const right = this.camera.getRightDir();
    const steer = new THREE.Vector3();
    if (this.player.keys['KeyW'] || this.player.keys['ArrowUp']) steer.add(fwd);
    if (this.player.keys['KeyS'] || this.player.keys['ArrowDown']) steer.add(fwd.clone().negate());
    if (this.player.keys['KeyA'] || this.player.keys['ArrowLeft']) steer.add(right.clone().negate());
    if (this.player.keys['KeyD'] || this.player.keys['ArrowRight']) steer.add(right);

    if (steer.lengthSq() > 0) {
      steer.normalize().multiplyScalar(glideSpeed * dt);
      pos.x += steer.x;
      pos.z += steer.z;
    }

    pos.x = THREE.MathUtils.clamp(pos.x, -this.worldSize * 0.45, this.worldSize * 0.45);
    pos.z = THREE.MathUtils.clamp(pos.z, -this.worldSize * 0.45, this.worldSize * 0.45);

    this.player.mesh.visible = true;
    this.player.mesh.rotation.y = this.camera.yaw;
    this.camera.update(this.player, true);

    const groundY = this.world.getGroundY(pos.x, pos.z);
    this.hud.updateParachute(pos.y - groundY, this._chuteOpen);
    this.hud.update({
      hp: this.player.hp, maxHp: this.player.maxHp,
      shield: this.player.shield, maxShield: this.player.maxShield,
      kills: this.player.kills, alive: this.aliveCount,
      medkits: this.player.medkits,
      timeLeft: this.maxTime, zoneTime: 35,
      playerPos: pos, playerYaw: this.camera.yaw,
      safeZone: this.safeZone.getInfo(),
      landmarks: this.world.landmarkPoints,
      plane: this.plane
    });

    if (pos.y <= groundY + 0.15) {
      pos.y = groundY;
      this._landPlayer();
    }
  }

  _landPlayer() {
    this.state = 'PLAYING';
    if (this._jumpHandler) window.removeEventListener('keydown', this._jumpHandler);
    this.player.setParachuteOpen(false);
    this.player.isGrounded = true;
    this.player.velocity.set(0, 0, 0);
    this.camera.pitch = -0.10;
    this.hud.hideParachute();

    if (this.plane) {
      this.plane.dispose();
      this.plane = null;
    }

    this.hud.show();
    this.safeZone.start();

    setTimeout(() => {
      if (this.state === 'PLAYING' && this.canvas.requestPointerLock) {
        try {
          const p = this.canvas.requestPointerLock();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (err) {}
      }
    }, 250);
  }

  _spawnBots() {
    const count = this.totalPlayers - 1; // 29 bots
    const lms = this.world.landmarkPoints;
    for (let i = 0; i < count; i++) {
      const lm = lms[i % lms.length];
      const ang = Math.random() * Math.PI * 2;
      const rad = 18 + Math.random() * 85;
      const bx = THREE.MathUtils.clamp(lm.x + Math.cos(ang) * rad, -520, 520);
      const bz = THREE.MathUtils.clamp(lm.z + Math.sin(ang) * rad, -520, 520);
      const gy = this.world.getGroundY(bx, bz);
      const bot = new BotAI(this.scene, new THREE.Vector3(bx, gy, bz), i);
      this.bots.push(bot);
    }
    this.entities = [this.player, ...this.bots];
  }

  checkPlayerCount() {
    const aliveBots = this.bots.filter(b => b && b.state !== 'DEAD' && b.health > 0).length;
    this.aliveCount = aliveBots + (this.player.isDead ? 0 : 1);
  }

  _handlePlayerDeath() {
    this.state = 'DEAD';
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {}
    this._showScreen('death-screen');
    const killerEl = document.getElementById('death-killer');
    if (killerEl) killerEl.textContent = this.player.killerName || 'Enemy Fire';
    const killsEl = document.getElementById('death-kills');
    if (killsEl) killsEl.textContent = this.player.kills;
    const placeEl = document.getElementById('death-place');
    if (placeEl) placeEl.textContent = `#${this.aliveCount}`;
  }

  _handleVictory() {
    this.state = 'WIN';
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {}
    if (window.audioManager) window.audioManager.playVictory();
    this._showScreen('win-screen');
    const winKills = document.getElementById('win-kills');
    if (winKills) winKills.textContent = this.player.kills;
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.06);

    switch (this.state) {
      case 'MENU':
        this._updateMenuCamera(dt);
        break;
      case 'DROP':
        if (this.plane) this.plane.update(dt);
        this._updateDropCamera(dt);
        break;
      case 'PARACHUTE':
        if (this.plane) this.plane.update(dt);
        this._updateParachute(dt);
        break;
      case 'PLAYING':
        this._updatePlaying(dt);
        break;
    }

    this.weaponSystem.update(dt);
    this.renderer.render(this.scene, this.camera.camera);
  }

  _updateMenuCamera(dt) {
    if (!this._menuAngle) this._menuAngle = 0;
    this._menuAngle += dt * 0.07;
    this.camera.camera.position.set(
      Math.sin(this._menuAngle) * 180,
      72,
      Math.cos(this._menuAngle) * 180
    );
    this.camera.camera.lookAt(new THREE.Vector3(0, 8, 0));
  }

  _updateDropCamera(dt) {
    if (!this.plane) return;
    const pp = this.plane.mesh.position;
    this.camera.camera.position.set(pp.x - 28, pp.y + 18, pp.z + 36);
    this.camera.camera.lookAt(pp.x + 25, pp.y - 12, pp.z);
    this.hud._drawMinimap(pp, 0, this.safeZone.getInfo(), this.world.landmarkPoints, this.plane);
  }

  _updatePlaying(dt) {
    this.matchTime += dt;

    this.player.update(dt, this.camera, this.world, this.weaponSystem);
    this.camera.update(this.player, false);

    if (this._sunLight) {
      const pp = this.player.mesh.position;
      this._sunLight.target.position.set(pp.x, pp.y, pp.z);
      this._sunLight.position.set(pp.x - 110, pp.y + 140, pp.z - 90);
    }

    this.entities = [this.player, ...this.bots];
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (bot && bot.state !== 'DEAD') {
        bot.update(dt, this.entities, this.world, this.weaponSystem, this.safeZone);
      }
    }

    const inZone = this.safeZone.update(dt, this.entities, this.player);
    if (!inZone) {
      this.player.takeDamage(this.safeZone.getCurrentDps() * dt, { name: 'The Blue Zone' });
    }

    this.loot.checkPickup(this.player, dt);

    this.bots = this.bots.filter(b => b && b.state !== 'DEAD' && b.health > 0);
    this.aliveCount = this.bots.length + (this.player.isDead ? 0 : 1);

    if (this.bots.length === 0 && !this.player.isDead) {
      this._handleVictory();
      return;
    }

    if (this.player.isDead) {
      this._handlePlayerDeath();
      return;
    }

    this.hud.update({
      hp: this.player.hp, maxHp: this.player.maxHp,
      shield: this.player.shield, maxShield: this.player.maxShield,
      kills: this.player.kills, alive: this.aliveCount,
      medkits: this.player.medkits,
      timeLeft: Math.max(0, this.maxTime - this.matchTime),
      zoneTime: this.safeZone.getTimeToShrink(),
      playerPos: this.player.getPosition(),
      playerYaw: this.camera.yaw,
      safeZone: this.safeZone.getInfo(),
      landmarks: this.world.landmarkPoints,
      plane: null
    });
  }

  _onResize() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.camera.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.camera.updateProjectionMatrix();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new BlockZoneGame();
});
