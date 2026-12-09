/**
 * Mahabharata 3D — Seamless 800x800 Open-World Ancient Bharata Realm
 * 4 Iconic Exploreable Regions: Hastinapura Citadel, Varanavata Forest & Lakshagriha,
 * Indraprastha Maya Sabha, and Kurukshetra Battlefield Plain.
 */
export class WorldEngine {
  constructor(scene) {
    this.scene = scene;
    this.size = 800;
    this.regions = [
      { id: 'hastinapura', name: 'Hastinapura Citadel', x: 0,    z: 0,    radius: 55 },
      { id: 'varanavata',  name: 'Varanavata Forest',   x: -140, z: -110, radius: 55 },
      { id: 'indraprastha',name: 'Indraprastha Sabha',  x: 150,  z: -105, radius: 55 },
      { id: 'kurukshetra', name: 'Kurukshetra Plain',   x: 0,    z: 165,  radius: 65 }
    ];
    this.colliders = []; // { x, z, hw, hd }
    this.torches = [];

    this._buildSky();
    this._buildTerrain();
    this._buildRoads();
    this._buildHastinapura(0, 0);
    this._buildVaranavata(-140, -110);
    this._buildIndraprastha(150, -105);
    this._buildKurukshetra(0, 165);
    this._buildFoliage();
  }

  _buildSky() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#0f172a');
    g.addColorStop(0.42, '#1e3a5f');
    g.addColorStop(0.75, '#d97706');
    g.addColorStop(0.92, '#f59e0b');
    g.addColorStop(1.0, '#1e293b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(680, 20, 14),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide, fog: false })
    );
    this.scene.add(sky);
  }

  getGroundY(x, z) {
    let h = Math.sin(x * 0.015) * Math.cos(z * 0.015) * 2.8 + Math.sin(x * 0.03 + z * 0.02) * 0.9;
    for (const reg of this.regions) {
      const d = Math.hypot(x - reg.x, z - reg.z);
      if (d < reg.radius) {
        const blend = Math.max(0, Math.min(1, (d - reg.radius * 0.65) / (reg.radius * 0.35)));
        h *= blend;
      }
    }
    return h;
  }

  _buildTerrain() {
    const geo = new THREE.PlaneGeometry(this.size, this.size, 84, 84);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = this.getGroundY(x, z);
      pos.setY(i, y);
      // Warm dusty gold near Kurukshetra (z > 90), lush green near Varanavata (x < -60)
      if (z > 95) colors.push(0.68, 0.52, 0.32);
      else if (x < -70) colors.push(0.22, 0.45, 0.22);
      else colors.push(0.38, 0.52, 0.28);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  _buildRoads() {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0xb0895c, roughness: 0.88 });
    // Royal Highway linking Hastinapura -> Kurukshetra, Varanavata, and Indraprastha
    const link = (x1, z1, x2, z2) => {
      const steps = 16;
      for (let i = 0; i < steps; i++) {
        const t = (i + 0.5) / steps;
        const x = THREE.MathUtils.lerp(x1, x2, t);
        const z = THREE.MathUtils.lerp(z1, z2, t);
        const segLen = Math.hypot(x2 - x1, z2 - z1) / steps + 1;
        const ang = Math.atan2(x2 - x1, z2 - z1);
        const m = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.14, segLen), roadMat);
        m.position.set(x, this.getGroundY(x, z) + 0.05, z);
        m.rotation.y = ang;
        m.receiveShadow = true;
        this.scene.add(m);
      }
    };
    link(0, 0, 0, 165);
    link(0, 0, -140, -110);
    link(0, 0, 150, -105);
  }

  _addCol(x, z, hw, hd) { this.colliders.push({ x, z, hw, hd }); }

  _buildPalaceHall(cx, cz, wallHex, domeHex, scale = 1) {
    const y = this.getGroundY(cx, cz);
    const g = new THREE.Group();
    g.position.set(cx, y, cz);

    const stone = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.72 });
    const dome  = new THREE.MeshStandardMaterial({ color: domeHex, metalness: 0.5, roughness: 0.35 });
    const gold  = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.3 });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(18 * scale, 1.2, 16 * scale), stone);
    plinth.position.y = 0.6; plinth.receiveShadow = true; g.add(plinth);

    // Pillared Colonnade
    for (let px = -7; px <= 7; px += 3.5) {
      for (let pz = -6; pz <= 6; pz += 12) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 6.2 * scale, 10), stone);
        col.position.set(px * scale, 1.2 + 3.1 * scale, pz * scale);
        col.castShadow = true;
        g.add(col);
      }
    }

    const core = new THREE.Mesh(new THREE.BoxGeometry(11 * scale, 6.2 * scale, 9 * scale), stone);
    core.position.y = 1.2 + 3.1 * scale; core.castShadow = true; g.add(core);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(17.5 * scale, 0.9, 15.5 * scale), stone);
    roof.position.y = 1.2 + 6.4 * scale; g.add(roof);

    const shikhara = new THREE.Mesh(new THREE.ConeGeometry(4.2 * scale, 5.2 * scale, 8), dome);
    shikhara.position.y = 1.6 + 9.0 * scale; shikhara.castShadow = true; g.add(shikhara);

    const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.55 * scale, 10, 8), gold);
    kalash.position.y = 1.6 + 11.8 * scale; g.add(kalash);

    this.scene.add(g);
    this._addCol(cx, cz, 5.8 * scale, 4.8 * scale);
  }

  _addTorch(x, z) {
    const y = this.getGroundY(x, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    pole.position.set(x, y + 1.6, z);
    this.scene.add(pole);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    flame.position.set(x, y + 3.55, z);
    this.scene.add(flame);
    this.torches.push(flame);
  }

  _buildHastinapura(cx, cz) {
    this._buildPalaceHall(cx, cz - 14, 0xf3d5b5, 0xd97706, 1.15);
    this._addTorch(cx - 12, cz + 4);
    this._addTorch(cx + 12, cz + 4);
    this._addTorch(cx - 12, cz + 18);
    this._addTorch(cx + 12, cz + 18);
  }

  _buildVaranavata(cx, cz) {
    // Lakshagriha (House of Lac) & Rishi Ashram Hut
    this._buildPalaceHall(cx, cz - 12, 0xd97706, 0x991b1b, 0.85);
    this._addTorch(cx - 8, cz);
    this._addTorch(cx + 8, cz);
  }

  _buildIndraprastha(cx, cz) {
    // Maya Sabha Crystal Palace + Reflecting Lotus Pool
    this._buildPalaceHall(cx, cz - 14, 0xe0f2fe, 0x0284c7, 1.1);
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(10, 28),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.45 })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(cx, this.getGroundY(cx, cz + 12) + 0.12, cz + 12);
    this.scene.add(pool);
  }

  _buildKurukshetra(cx, cz) {
    // Sacred Chakravyuh Chakra Floor Rings + War Braziers
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.55 });
    [12, 22, 34].forEach(r => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.5, r, 48), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(cx, this.getGroundY(cx, cz) + 0.12, cz);
      this.scene.add(ring);
    });
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      this._addTorch(cx + Math.cos(ang) * 26, cz + Math.sin(ang) * 26);
    }
  }

  _buildFoliage() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
    const leafMat  = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
    const count = 260;
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.65, 5.0, 6), trunkMat, count);
    const leaves = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(3.1, 0), leafMat, count);
    trunks.castShadow = true;
    leaves.castShadow = true;

    const dummy = new THREE.Object3D();
    let p = 0;
    for (let i = 0; i < 800 && p < count; i++) {
      const x = (Math.random() - 0.5) * 620;
      const z = (Math.random() - 0.5) * 620;
      if (this.regions.some(r => Math.hypot(x - r.x, z - r.z) < 42)) continue;
      const y = this.getGroundY(x, z);
      const s = 0.85 + Math.random() * 0.7;
      dummy.position.set(x, y + 2.4 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(p, dummy.matrix);

      dummy.position.set(x, y + 5.6 * s, z);
      dummy.updateMatrix();
      leaves.setMatrixAt(p, dummy.matrix);
      p++;
    }
    trunks.count = p; leaves.count = p;
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    this.scene.add(trunks, leaves);
  }

  resolveCollision(pos, radius = 0.75) {
    for (const c of this.colliders) {
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const ox = c.hw + radius - Math.abs(dx);
      const oz = c.hd + radius - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) pos.x += dx >= 0 ? ox : -ox;
        else pos.z += dz >= 0 ? oz : -oz;
      }
    }
  }

  update(now) {
    this.torches.forEach((f, idx) => {
      const s = 0.9 + Math.sin(now * 10 + idx) * 0.16;
      f.scale.set(s, 0.95 + Math.cos(now * 13 + idx) * 0.18, s);
    });
  }
}
