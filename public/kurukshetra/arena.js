import { ARENA } from './config.js';

/**
 * Kurukshetra: Astra Clash 3D — Ancient Battlefield Arena, Bridges, Towers & Mashal Torches
 */
export class KurukshetraArena {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.towers = [];
    this.torches = [];
    this.chakraMandala = null;

    this._buildBattlefieldGround();
    this._buildRiverAndBridges();
    this._buildTempleRuinsAndTorches();
    this._buildAllTowers();
  }

  _makeGroundTex() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#a87d4f';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 160, 91, 0.24)' : 'rgba(92, 58, 30, 0.22)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 6, 3 + Math.random() * 6);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 9);
    return tex;
  }

  _buildBattlefieldGround() {
    const plain = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA.WIDTH + 10, ARENA.LENGTH + 14),
      new THREE.MeshStandardMaterial({ map: this._makeGroundTex(), roughness: 0.92 })
    );
    plain.rotation.x = -Math.PI / 2;
    plain.receiveShadow = true;
    this.group.add(plain);

    // Dual stone lane pathways leading cleanly across left & right bridges
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc29b6f, roughness: 0.85 });
    [ARENA.LEFT_BRIDGE_X, ARENA.RIGHT_BRIDGE_X].forEach((lx) => {
      const path = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.06, ARENA.LENGTH - 4), stoneMat);
      path.position.set(lx, 0.03, 0);
      path.receiveShadow = true;
      this.group.add(path);
    });

    // Subtle Player Territory Deploy Zone Line (dashed golden chalk at z = -1.6)
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.45 });
    const borderLine = new THREE.Mesh(new THREE.PlaneGeometry(ARENA.WIDTH, 0.14), lineMat);
    borderLine.rotation.x = -Math.PI / 2;
    borderLine.position.set(0, 0.05, ARENA.PLAYER_MAX_DEPLOY_Z);
    this.group.add(borderLine);

    // Center Rotating Golden Chakra Mandala Rune
    const mand = new THREE.Mesh(
      new THREE.RingGeometry(1.7, 2.2, 32),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    mand.rotation.x = -Math.PI / 2;
    mand.position.set(0, 0.08, 0);
    this.group.add(mand);
    this.chakraMandala = mand;
  }

  _buildRiverAndBridges() {
    // Sacred River cutting horizontally across Z = 0
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA.WIDTH + 12, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.88 })
    );
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, 0.045, ARENA.RIVER_Z);
    this.group.add(river);

    // Two Carved Sandstone Bridges on Left & Right Lanes
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xd6b588, roughness: 0.8 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9a6b3e, roughness: 0.75 });
    [ARENA.LEFT_BRIDGE_X, ARENA.RIGHT_BRIDGE_X].forEach((bx) => {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(ARENA.BRIDGE_WIDTH, 0.35, 4.4), bridgeMat);
      deck.position.set(bx, 0.18, ARENA.RIVER_Z);
      deck.castShadow = true;
      deck.receiveShadow = true;
      this.group.add(deck);

      [-ARENA.BRIDGE_WIDTH / 2 + 0.12, ARENA.BRIDGE_WIDTH / 2 - 0.12].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.65, 4.4), railMat);
        rail.position.set(bx + rx, 0.55, ARENA.RIVER_Z);
        this.group.add(rail);
      });
    });
  }

  _buildTempleRuinsAndTorches() {
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xb48454, roughness: 0.82 });
    const flameMat  = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const flagMat   = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.7 });

    [-ARENA.WIDTH / 2 - 1.2, ARENA.WIDTH / 2 + 1.2].forEach((px) => {
      for (let pz = -15; pz <= 15; pz += 7.5) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 4.2, 10), pillarMat);
        pillar.position.set(px, 2.1, pz);
        pillar.castShadow = true;
        this.group.add(pillar);

        // Bronze Mashal Torch Flame
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 8), flameMat);
        flame.position.set(px, 4.55, pz);
        this.group.add(flame);
        this.torches.push(flame);

        // Saffron War Banner on alternating pillars
        if (Math.abs(pz) === 7.5) {
          const banner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.8, 1.1), flagMat);
          banner.position.set(px + (px < 0 ? 0.5 : -0.5), 3.1, pz);
          this.group.add(banner);
        }
      }
    });
  }

  _createTower(id, isPlayer, isKing, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const stoneMat = new THREE.MeshStandardMaterial({ color: isPlayer ? 0xdbeafe : 0xfee2e2, roughness: 0.75 });
    const roofMat  = new THREE.MeshStandardMaterial({ color: isPlayer ? 0x1d4ed8 : 0xb91c1c, roughness: 0.45 });
    const goldMat  = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.3 });

    const w = isKing ? 3.2 : 2.3;
    const h = isKing ? 3.8 : 2.9;

    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.6, w + 0.5), stoneMat);
    base.position.y = 0.3; base.castShadow = true; base.receiveShadow = true;
    g.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), stoneMat);
    body.position.y = 0.6 + h / 2; body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    // Tiered Vedic Pagoda Roof + Golden Kalash Spire
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.82, isKing ? 2.1 : 1.5, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.6 + h + (isKing ? 1.05 : 0.75);
    roof.castShadow = true;
    g.add(roof);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 0.8, 8), goldMat);
    spire.position.y = 0.6 + h + (isKing ? 2.25 : 1.65);
    g.add(spire);

    // Tower HP Bar
    const hpBg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.24), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
    hpBg.position.set(0, 0.6 + h + (isKing ? 3.0 : 2.3), 0);
    g.add(hpBg);

    const hpFill = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 0.18), new THREE.MeshBasicMaterial({ color: isPlayer ? 0x4ade80 : 0xef4444, side: THREE.DoubleSide }));
    hpFill.position.set(0, hpBg.position.y, 0.03);
    g.add(hpFill);

    this.group.add(g);

    const maxHp = isKing ? 2600 : 1450;
    return {
      id, isPlayer, isKing, x, z,
      hp: maxHp, maxHp,
      range: isKing ? 8.5 : 8.0,
      dmg: isKing ? 75 : 58,
      atkRate: 0.9,
      atkCd: 0,
      alive: true,
      awakened: !isKing, // King fortress awakens when damaged or watchtower falls
      mesh: g, hpFill
    };
  }

  _buildAllTowers() {
    this.towers = [
      // Player Bottom Side (Z < 0)
      this._createTower('p_left',  true, false, ARENA.LEFT_BRIDGE_X,  -11.2),
      this._createTower('p_right', true, false, ARENA.RIGHT_BRIDGE_X, -11.2),
      this._createTower('p_king',  true, true,  0,                    -15.4),
      // Enemy Top Side (Z > 0)
      this._createTower('e_left',  false, false, ARENA.LEFT_BRIDGE_X,  11.2),
      this._createTower('e_right', false, false, ARENA.RIGHT_BRIDGE_X, 11.2),
      this._createTower('e_king',  false, true,  0,                    15.4)
    ];
  }

  resetTowers() {
    this.towers.forEach(t => {
      t.hp = t.maxHp;
      t.alive = true;
      t.awakened = !t.isKing;
      t.atkCd = 0;
      t.mesh.visible = true;
      t.hpFill.scale.x = 1;
      t.hpFill.position.x = 0;
    });
  }

  updateVisuals(dt, now) {
    if (this.chakraMandala) this.chakraMandala.rotation.z += dt * 0.4;
    this.torches.forEach((f, idx) => {
      const s = 0.88 + Math.sin(now * 12 + idx) * 0.16;
      f.scale.set(s, 0.9 + Math.cos(now * 15 + idx) * 0.2, s);
    });
  }
}
