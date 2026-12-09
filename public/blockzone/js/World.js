/**
 * BLOCK ZONE: Detailed 1200x1200 PUBG-Scale Battle Royale Island (High-FPS Instanced Architecture)
 * Rich pitched-roof houses with porches, frames, chimneys, courtyards, hangars, watchtowers,
 * cranes, outposts, guardrails, utility poles, wrecked vehicles, shrubs & lush trees.
 */
class World {
  constructor(scene, size = 1200) {
    this.scene = scene;
    this.size = size;
    this.collidables = []; // { x, z, hw, hd, maxY, minY }
    this.landmarkPoints = [
      { name: 'POCHINKI TOWN', x: 0, z: 0 },
      { name: 'MILITARY BASE', x: 320, z: 340 },
      { name: 'GEORGOPOL PORT', x: -340, z: -290 },
      { name: 'SNIPER RIDGE', x: -290, z: 270 },
      { name: 'OLD FARM', x: 310, z: -260 },
      { name: 'INDUSTRIAL YARD', x: 180, z: 140 },
      { name: 'LAKE OVERLOOK', x: -60, z: 330 }
    ];

    // Collect batched transforms per visual category -> flush once to THREE.InstancedMesh!
    this._batches = {};
    this._materials = {};

    this.init();
  }

  _getMat(key, opts) {
    if (!this._materials[key]) {
      this._materials[key] = new THREE.MeshStandardMaterial(opts);
    }
    return this._materials[key];
  }

  _queue(batchKey, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, colorHex = null) {
    if (!this._batches[batchKey]) this._batches[batchKey] = [];
    this._batches[batchKey].push({ x, y, z, sx, sy, sz, rx, ry, rz, colorHex });
  }

  _flushBatch(batchKey, geometry, material, castShadow = false, receiveShadow = true) {
    const list = this._batches[batchKey];
    if (!list || list.length === 0) return;
    const inst = new THREE.InstancedMesh(geometry, material, list.length);
    inst.castShadow = castShadow;
    inst.receiveShadow = receiveShadow;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let hasColors = false;

    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      dummy.position.set(it.x, it.y, it.z);
      dummy.scale.set(it.sx, it.sy, it.sz);
      dummy.rotation.set(it.rx, it.ry, it.rz);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      if (it.colorHex !== null && it.colorHex !== undefined) {
        color.setHex(it.colorHex);
        inst.setColorAt(i, color);
        hasColors = true;
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (hasColors && inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.scene.add(inst);
  }

  init() {
    this._createSkyDome();
    this.createTerrain();
    this.createRoads();
    this.createCentralVillage(0, 0);
    this.createMilitaryBase(320, 340);
    this.createPort(-340, -290);
    this.createOldFarm(310, -260);
    this.createStoneHill(-290, 270);
    this.createFactory(180, 140);
    this.createBlueLake(-60, 330);
    this.createMidMapOutposts();
    this.createFoliageAndCover();
    this._flushAllArchitecture();
  }

  _createSkyDome() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#0a1930');
    grad.addColorStop(0.45, '#1e4b7a');
    grad.addColorStop(0.75, '#e08944');
    grad.addColorStop(0.88, '#f6ad55');
    grad.addColorStop(1.0, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    const tex = new THREE.CanvasTexture(canvas);
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(1150, 20, 14),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(sky);
  }

  getGroundY(x, z) {
    let h = Math.sin(x * 0.011) * Math.cos(z * 0.011) * 4.5 +
            Math.sin(x * 0.027 + z * 0.019) * 1.5;

    const roadDist = Math.min(Math.abs(x), Math.abs(z));
    if (roadDist < 22) h *= Math.max(0, (roadDist - 10) / 12);

    const flattenAreas = [
      { cx: 0, cz: 0, r: 90, y: 0.4 },
      { cx: 320, cz: 340, r: 100, y: 1.0 },
      { cx: -340, cz: -290, r: 100, y: 0.2 },
      { cx: 310, cz: -260, r: 80, y: 1.2 },
      { cx: 180, cz: 140, r: 75, y: 0.6 },
      { cx: -60, cz: 330, r: 70, y: -1.4 }
    ];

    for (let i = 0; i < flattenAreas.length; i++) {
      const a = flattenAreas[i];
      const d = Math.hypot(x - a.cx, z - a.cz);
      if (d < a.r) {
        const blend = Math.max(0, Math.min(1, (d - a.r * 0.6) / (a.r * 0.4)));
        h = THREE.MathUtils.lerp(a.y, h, blend);
      }
    }

    const ridgeDist = Math.hypot(x + 290, z - 270);
    if (ridgeDist < 88) {
      h += Math.max(0, (1 - ridgeDist / 88)) * 18.0;
    }

    const edge = Math.max(Math.abs(x), Math.abs(z));
    const half = this.size * 0.5;
    if (edge > half - 50) {
      const drop = (edge - (half - 50)) / 50;
      h -= drop * 4.5;
    }

    return Math.max(-2.0, h);
  }

  _makeTerrainTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#3b6434';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(104,154,68,0.28)' : i % 3 === 1 ? 'rgba(30,58,28,0.28)' : 'rgba(130,110,72,0.16)';
      ctx.fillRect(x, y, 2 + Math.random() * 5, 2 + Math.random() * 5);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(28, 28);
    return tex;
  }

  createTerrain() {
    const segs = 96;
    const geo = new THREE.PlaneGeometry(this.size, this.size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.getGroundY(x, z);
      pos.setY(i, y);

      const edge = Math.max(Math.abs(x), Math.abs(z));
      if (y < 0.05 || edge > this.size * 0.455) {
        colors.push(0.79, 0.70, 0.48); // sandy shore
      } else if (y > 9.5) {
        colors.push(0.45, 0.46, 0.44); // mountain stone
      } else {
        const tint = 0.86 + Math.random() * 0.16;
        colors.push(0.25 * tint, 0.46 * tint, 0.22 * tint);
      }
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: this._makeTerrainTexture(),
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02
    });
    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Wide surrounding ocean
    const oceanGeo = new THREE.PlaneGeometry(this.size * 3.2, this.size * 3.2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0e5484,
      roughness: 0.2,
      metalness: 0.35,
      transparent: true,
      opacity: 0.92
    });
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.75;
    this.scene.add(ocean);
  }

  createRoads() {
    const halfLen = this.size * 0.46;
    for (let d = -halfLen; d < halfLen; d += 24) {
      const yNS = this.getGroundY(0, d + 12) + 0.08;
      this._queue('road', 0, yNS, d + 12, 12.5, 0.18, 24.5);

      if (Math.abs(d) % 48 === 0) {
        this._queue('stripe', 0, yNS + 0.03, d + 12, 0.55, 0.18, 9.5);
        // Utility poles + guardrails along highways!
        this._queue('pole', -8.2, yNS + 4.2, d + 12, 0.28, 8.4, 0.28);
        this._queue('poleCross', -7.6, yNS + 7.9, d + 12, 1.8, 0.16, 0.16);
      }

      const yEW = this.getGroundY(d + 12, 0) + 0.08;
      this._queue('road', d + 12, yEW, 0, 24.5, 0.18, 12.5);

      if (Math.abs(d) % 48 === 0) {
        this._queue('stripe', d + 12, yEW + 0.03, 0, 9.5, 0.18, 0.55);
        this._queue('pole', d + 12, yEW + 4.2, -8.2, 0.28, 8.4, 0.28);
      }
    }
  }

  _addBoxCollider(x, z, hw, hd, height, baseY = 0) {
    this.collidables.push({ x, z, hw, hd, minY: baseY, maxY: baseY + height });
  }

  /**
   * Builds a multi-part pitched-roof house with stone foundation, stucco walls,
   * overhang gable roof, porch canopy + pillars, framed warm-lit windows, chimney, and stoop!
   */
  _buildDetailedHouse(cx, cz, w, floorH, d, wallHex, roofHex, floors = 1, rotY = 0) {
    const baseY = this.getGroundY(cx, cz);
    const totalH = floorH * floors;
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const localToWorld = (lx, ly, lz) => ({
      x: cx + lx * cos + lz * sin,
      y: baseY + ly,
      z: cz - lx * sin + lz * cos
    });

    // 1. Concrete Foundation Plinth
    const pl = localToWorld(0, 0.35, 0);
    this._queue('plinth', pl.x, pl.y, pl.z, w + 0.9, 0.7, d + 0.9, 0, rotY, 0);

    // 2. Main Stucco Body
    const bd = localToWorld(0, 0.5 + totalH / 2, 0);
    this._queue('wall', bd.x, bd.y, bd.z, w, totalH, d, 0, rotY, 0, wallHex);

    // Horizontal Mid-Floor Trim Band (Architectural cornice)
    if (floors > 1) {
      const trim = localToWorld(0, 0.5 + floorH, 0);
      this._queue('trim', trim.x, trim.y, trim.z, w + 0.45, 0.35, d + 0.45, 0, rotY, 0);
    }

    // 3. Detailed Pitched Gable Roof (2 sloped planes + gable triangles / ridge beam + brick chimney)
    const eaveY = 0.5 + totalH;
    const roofPitch = 0.46; // ~26 deg slope
    const slopeRun = d * 0.5 + 1.0;
    const slopeLen = slopeRun / Math.cos(roofPitch);
    const rise = Math.tan(roofPitch) * slopeRun * 0.5;

    const r1 = localToWorld(0, eaveY + rise + 0.15, d * 0.25 + 0.35);
    this._queue('roof', r1.x, r1.y, r1.z, w + 1.6, 0.42, slopeLen, roofPitch, rotY, 0, roofHex);
    const r2 = localToWorld(0, eaveY + rise + 0.15, -(d * 0.25 + 0.35));
    this._queue('roof', r2.x, r2.y, r2.z, w + 1.6, 0.42, slopeLen, -roofPitch, rotY, 0, roofHex);

    // Roof Ridge Cap + Brick Chimney
    const ridge = localToWorld(0, eaveY + rise * 2 + 0.1, 0);
    this._queue('trim', ridge.x, ridge.y, ridge.z, w + 1.7, 0.45, 0.55, 0, rotY, 0);
    const chim = localToWorld(w * 0.3, eaveY + rise * 2 + 1.1, -d * 0.18);
    this._queue('brick', chim.x, chim.y, chim.z, 1.1, 2.4, 1.1, 0, rotY, 0);

    // 4. Porch Canopy + 2 Front Support Pillars + Entry Door + Concrete Steps
    const porchD = 2.6;
    const porchW = Math.min(w * 0.65, 6.2);
    const awning = localToWorld(0, 0.5 + 3.4, d / 2 + porchD * 0.5);
    this._queue('roof', awning.x, awning.y, awning.z, porchW, 0.28, porchD, 0.12, rotY, 0, roofHex);

    [-porchW * 0.42, porchW * 0.42].forEach(px => {
      const post = localToWorld(px, 0.5 + 1.65, d / 2 + porchD - 0.3);
      this._queue('wood', post.x, post.y, post.z, 0.26, 3.3, 0.26, 0, rotY, 0);
    });

    const step = localToWorld(0, 0.28, d / 2 + porchD * 0.55);
    this._queue('plinth', step.x, step.y, step.z, porchW + 0.4, 0.56, porchD + 0.5, 0, rotY, 0);

    const doorFrame = localToWorld(0, 0.5 + 1.55, d / 2 + 0.08);
    this._queue('wood', doorFrame.x, doorFrame.y, doorFrame.z, 2.3, 3.1, 0.26, 0, rotY, 0);
    const doorPanel = localToWorld(0, 0.5 + 1.48, d / 2 + 0.12);
    this._queue('darkDoor', doorPanel.x, doorPanel.y, doorPanel.z, 1.85, 2.85, 0.2, 0, rotY, 0);

    // 5. Framed Warm-Lit Windows across every floor (Front, Back & Sides)
    for (let f = 0; f < floors; f++) {
      const wy = 0.5 + f * floorH + floorH * 0.54;
      const xOffsets = w >= 12 ? [-w * 0.32, w * 0.32] : [-w * 0.28, w * 0.28];

      xOffsets.forEach(wx => {
        // Front windows
        if (f > 0 || Math.abs(wx) > 1.8) {
          const wfF = localToWorld(wx, wy, d / 2 + 0.08);
          this._queue('trim', wfF.x, wfF.y, wfF.z, 1.85, 1.55, 0.2, 0, rotY, 0);
          const wgF = localToWorld(wx, wy, d / 2 + 0.12);
          this._queue('glassLit', wgF.x, wgF.y, wgF.z, 1.45, 1.2, 0.14, 0, rotY, 0);
        }
        // Back windows
        const wfB = localToWorld(wx, wy, -(d / 2 + 0.08));
        this._queue('trim', wfB.x, wfB.y, wfB.z, 1.85, 1.55, 0.2, 0, rotY, 0);
        const wgB = localToWorld(wx, wy, -(d / 2 + 0.12));
        this._queue('glassLit', wgB.x, wgB.y, wgB.z, 1.45, 1.2, 0.14, 0, rotY, 0);
      });

      // Side windows
      [-1, 1].forEach(side => {
        const sf = localToWorld(side * (w / 2 + 0.08), wy, 0);
        this._queue('trim', sf.x, sf.y, sf.z, 0.2, 1.55, Math.min(3.4, d * 0.35), 0, rotY, 0);
        const sg = localToWorld(side * (w / 2 + 0.12), wy, 0);
        this._queue('glassLit', sg.x, sg.y, sg.z, 0.14, 1.2, Math.min(2.9, d * 0.28), 0, rotY, 0);
      });
    }

    const hw = Math.abs(cos) * (w / 2 + 0.4) + Math.abs(sin) * (d / 2 + 0.4);
    const hd = Math.abs(sin) * (w / 2 + 0.4) + Math.abs(cos) * (d / 2 + 0.4);
    this._addBoxCollider(cx, cz, hw, hd, totalH + 3.0, baseY);
  }

  /** Military Steel Hangar or Warehouse with Arched Roof, Side Ribs & Giant Doors */
  _buildSteelHangar(cx, cz, w, h, d, bodyHex = 0x475569, roofHex = 0x1e293b) {
    const baseY = this.getGroundY(cx, cz);
    this._queue('plinth', cx, baseY + 0.3, cz, w + 1.2, 0.6, d + 1.2);
    this._queue('metal', cx, baseY + 0.4 + h / 2, cz, w, h, d, 0, 0, 0, bodyHex);
    // Double-sloped industrial monitor roof
    this._queue('roof', cx, baseY + 0.4 + h + 1.1, cz - d * 0.25, w + 1.4, 0.5, d * 0.58, -0.25, 0, 0, roofHex);
    this._queue('roof', cx, baseY + 0.4 + h + 1.1, cz + d * 0.25, w + 1.4, 0.5, d * 0.58, 0.25, 0, 0, roofHex);
    this._queue('trim', cx, baseY + 0.4 + h + 2.2, cz, w * 0.72, 1.2, 2.2); // skylight louver monitor
    // Rolling Steel Blast Doors
    this._queue('darkDoor', cx, baseY + 0.4 + h * 0.42, cz + d / 2 + 0.12, w * 0.52, h * 0.78, 0.25);
    this._queue('darkDoor', cx, baseY + 0.4 + h * 0.42, cz - d / 2 - 0.12, w * 0.52, h * 0.78, 0.25);
    this._addBoxCollider(cx, cz, w / 2, d / 2, h + 2.5, baseY);
  }

  /** Elevated Sniper / Military Watchtower */
  _buildWatchtower(cx, cz) {
    const baseY = this.getGroundY(cx, cz);
    const legH = 10.5;
    [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].forEach(([lx, lz]) => {
      this._queue('metal', cx + lx, baseY + legH / 2, cz + lz, 0.35, legH, 0.35, 0, 0, 0, 0x334155);
    });
    this._queue('plinth', cx, baseY + legH, cz, 5.2, 0.45, 5.2);
    this._queue('metal', cx, baseY + legH + 0.9, cz + 2.4, 5.2, 1.3, 0.25, 0, 0, 0, 0x475569);
    this._queue('metal', cx, baseY + legH + 0.9, cz - 2.4, 5.2, 1.3, 0.25, 0, 0, 0, 0x475569);
    this._queue('roof', cx, baseY + legH + 3.4, cz, 5.8, 0.35, 5.8, 0, 0, 0, 0x1e293b);
    this._addBoxCollider(cx, cz, 2.2, 2.2, legH + 3.5, baseY);
  }

  /** Wrecked Abandoned Vehicle for Highway & Town Cover */
  _addWreckedCar(x, z, rotY = 0, colorHex = 0x7c2d12) {
    const y = this.getGroundY(x, z);
    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    this._queue('metal', x, y + 0.65, z, 2.1, 0.85, 4.4, 0, rotY, 0, colorHex);
    this._queue('metal', x - 0.1 * sin, y + 1.35, z - 0.1 * cos, 1.85, 0.72, 2.2, 0, rotY, 0, colorHex);
    this._addBoxCollider(x, z, 1.2, 2.2, 1.8, y);
  }

  _addSandbagBarrier(x, z, rotY = 0) {
    const y = this.getGroundY(x, z);
    this._queue('sandbag', x, y + 0.68, z, 4.4, 1.36, 1.15, 0, rotY, 0);
    const hw = Math.abs(Math.cos(rotY)) * 2.2 + Math.abs(Math.sin(rotY)) * 0.58;
    const hd = Math.abs(Math.sin(rotY)) * 2.2 + Math.abs(Math.cos(rotY)) * 0.58;
    this._addBoxCollider(x, z, hw, hd, 1.4, y);
  }

  _addContainer(x, z, colorHex, rotY = 0) {
    const y = this.getGroundY(x, z);
    this._queue('container', x, y + 1.8, z, 10, 3.6, 3.6, 0, rotY, 0, colorHex);
    const hw = Math.abs(Math.cos(rotY)) * 5.0 + Math.abs(Math.sin(rotY)) * 1.8;
    const hd = Math.abs(Math.sin(rotY)) * 5.0 + Math.abs(Math.cos(rotY)) * 1.8;
    this._addBoxCollider(x, z, hw, hd, 3.6, y);
  }

  _addCompoundFence(cx, cz, halfW, halfD) {
    const y = this.getGroundY(cx, cz);
    this._queue('plinth', cx - halfW, y + 0.9, cz, 0.45, 1.8, halfD * 2);
    this._queue('plinth', cx + halfW, y + 0.9, cz, 0.45, 1.8, halfD * 2);
    this._queue('plinth', cx, y + 0.9, cz - halfD, halfW * 2, 1.8, 0.45);
  }

  createCentralVillage(cx, cz) {
    this._buildDetailedHouse(cx - 28, cz - 26, 14, 4.4, 11, 0xe7d9c4, 0x9a3412, 2, 0);
    this._buildDetailedHouse(cx + 28, cz - 28, 12, 4.4, 10, 0xdbeafe, 0x334155, 2, Math.PI);
    this._buildDetailedHouse(cx - 30, cz + 28, 14, 4.6, 10, 0xf1f5f9, 0x991b1b, 1, 0);
    this._buildDetailedHouse(cx + 30, cz + 28, 13, 4.4, 12, 0xfef3c7, 0x1e3a8a, 2, Math.PI * 0.5);
    this._buildDetailedHouse(cx - 58, cz - 14, 11, 4.4, 9, 0xe5e7eb, 0x7c2d12, 1, -Math.PI * 0.5);
    this._buildDetailedHouse(cx + 58, cz + 14, 11, 4.4, 10, 0xd6d3d1, 0x78350f, 1, Math.PI * 0.5);
    this._addCompoundFence(cx - 28, cz - 26, 11, 10);
    this._addCompoundFence(cx + 30, cz + 28, 11, 10);
    this._addWreckedCar(cx - 8, cz + 16, 0.45, 0xb91c1c);
    this._addWreckedCar(cx + 9, cz - 14, -0.3, 0x1d4ed8);
    this._addSandbagBarrier(cx - 12, cz - 12, 0.3);
    this._addSandbagBarrier(cx + 12, cz + 12, -0.4);
  }

  createMilitaryBase(cx, cz) {
    this._buildSteelHangar(cx - 32, cz - 22, 24, 8.2, 18, 0x475569, 0x1e293b);
    this._buildSteelHangar(cx + 24, cz - 22, 24, 8.2, 18, 0x475569, 0x1e293b);
    this._buildDetailedHouse(cx, cz + 32, 18, 4.6, 11, 0x94a3b8, 0x334155, 2, Math.PI);
    this._buildWatchtower(cx - 54, cz + 22);
    this._buildWatchtower(cx + 54, cz + 22);
    this._addContainer(cx - 18, cz + 10, 0x15803d, 0);
    this._addContainer(cx + 18, cz + 10, 0x991b1b, 0.4);
    this._addWreckedCar(cx, cz - 8, 1.2, 0x3f6212);
    this._addSandbagBarrier(cx, cz - 42, 0);
  }

  createPort(cx, cz) {
    const palette = [0xdc2626, 0x2563eb, 0xd97706, 0x059669, 0x475569];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        this._addContainer(cx - 26 + col * 24, cz - 20 + row * 16, palette[(row + col) % palette.length], 0);
      }
    }
    this._buildSteelHangar(cx, cz + 38, 22, 7.2, 14, 0x64748b, 0x0f172a);
    // Harbor Crane Gantries!
    [-16, 20].forEach(ox => {
      const cy = this.getGroundY(cx + ox, cz - 46);
      this._queue('container', cx + ox, cy + 10, cz - 46, 2.6, 20, 2.6, 0, 0, 0, 0xdc2626);
      this._queue('container', cx + ox, cy + 19.5, cz - 38, 2.2, 1.8, 22, 0, 0, 0, 0xdc2626);
    });
  }

  createOldFarm(cx, cz) {
    this._buildSteelHangar(cx - 16, cz - 12, 16, 5.8, 12, 0x991b1b, 0x451a03); // Red barn
    this._buildDetailedHouse(cx + 18, cz + 14, 11, 4.4, 9.5, 0xfef3c7, 0x78350f, 2, 0);
    this._addCompoundFence(cx + 18, cz + 14, 10, 9);
    // Farm Hay Bales & Windmill tower
    this._queue('sandbag', cx - 6, this.getGroundY(cx - 6, cz + 18) + 1.0, cz + 18, 2.2, 2.0, 2.2);
    this._queue('sandbag', cx - 10, this.getGroundY(cx - 10, cz + 21) + 1.0, cz + 21, 2.2, 2.0, 2.2);
    this._buildWatchtower(cx - 32, cz + 16);
    this._addSandbagBarrier(cx, cz + 24, 0);
  }

  createStoneHill(cx, cz) {
    this._buildWatchtower(cx, cz);
    this._buildDetailedHouse(cx + 18, cz + 8, 9, 4.0, 8, 0xd6d3d1, 0x334155, 1, -0.6);
    this._addSandbagBarrier(cx - 16, cz, Math.PI / 2);
    this._addSandbagBarrier(cx + 16, cz, Math.PI / 2);
  }

  createFactory(cx, cz) {
    this._buildSteelHangar(cx - 14, cz, 22, 7.2, 16, 0x64748b, 0x0f172a);
    this._queue('brick', cx - 22, this.getGroundY(cx - 22, cz - 14) + 11, cz - 14, 2.4, 22, 2.4); // Smokestack!
    this._addContainer(cx + 18, cz - 10, 0xea580c, Math.PI / 2);
    this._addContainer(cx + 18, cz + 14, 0x2563eb, Math.PI / 2);
    this._addWreckedCar(cx + 14, cz - 26, 0.7, 0x475569);
  }

  createBlueLake(cx, cz) {
    const lake = new THREE.Mesh(
      new THREE.CircleGeometry(46, 28),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.15, metalness: 0.45, transparent: true, opacity: 0.85 })
    );
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(cx, -0.45, cz);
    this.scene.add(lake);
    // Wooden Boat Pier + Lakeside Cabin
    this._queue('wood', cx + 38, 0.25, cz - 18, 12, 0.35, 3.2);
    this._buildDetailedHouse(cx + 52, cz - 22, 9, 4.2, 8, 0xfde68a, 0x78350f, 1, -Math.PI / 2);
  }

  /** Populate mid-map hamlets, roadside gas checkpoints, wrecked cars & cover so zero areas feel barren! */
  createMidMapOutposts() {
    const hamlets = [
      { x: -165, z: 145, wall: 0xe2e8f0, roof: 0x991b1b, rot: 0.3 },
      { x: 165, z: -150, wall: 0xfef3c7, roof: 0x7c2d12, rot: -0.4 },
      { x: -155, z: -145, wall: 0xd6d3d1, roof: 0x1e3a8a, rot: 0.8 },
      { x: 150, z: 245, wall: 0xe7d9c4, roof: 0x78350f, rot: 0 },
      { x: -220, z: 35, wall: 0xcbd5e1, roof: 0x334155, rot: Math.PI / 2 },
      { x: 225, z: -40, wall: 0xf1f5f9, roof: 0x9a3412, rot: -Math.PI / 2 },
      { x: 35, z: -215, wall: 0xfde68a, roof: 0x78350f, rot: 0 },
      { x: -42, z: 185, wall: 0xe2e8f0, roof: 0x991b1b, rot: Math.PI },
      { x: -280, z: -80, wall: 0xdbeafe, roof: 0x1e293b, rot: 0.2 },
      { x: 260, z: 195, wall: 0xd6d3d1, roof: 0x9a3412, rot: -0.5 }
    ];

    hamlets.forEach((h, i) => {
      this._buildDetailedHouse(h.x, h.z, 10.5, 4.3, 8.5, h.wall, h.roof, i % 2 === 0 ? 2 : 1, h.rot);
      this._addSandbagBarrier(h.x + 11, h.z + 9, h.rot + 0.5);
      this._addWreckedCar(h.x - 12, h.z - 8, h.rot, i % 2 === 0 ? 0xb91c1c : 0x0f766e);
      if (i % 3 === 0) this._buildWatchtower(h.x + 18, h.z - 12);
    });

    // Roadside military checkpoints along N-S and E-W axes
    [-260, -130, 130, 260].forEach(d => {
      this._addSandbagBarrier(-9, d, 0.2);
      this._addSandbagBarrier(9, d, -0.2);
      this._addWreckedCar(6, d + 14, 0.4, 0x334155);
      this._addSandbagBarrier(d, -9, Math.PI / 2);
      this._addWreckedCar(d - 16, 6, 1.3, 0x991b1b);
    });
  }

  _flushAllArchitecture() {
    const unitBox = new THREE.BoxGeometry(1, 1, 1);

    this._flushBatch('road', unitBox, this._getMat('road', { color: 0x2a3441, roughness: 0.88 }), false, true);
    this._flushBatch('stripe', unitBox, this._getMat('stripe', { color: 0xfacc15, roughness: 0.6 }), false, false);
    this._flushBatch('pole', unitBox, this._getMat('pole', { color: 0x574232, roughness: 0.9 }), false, true);
    this._flushBatch('poleCross', unitBox, this._getMat('poleCross', { color: 0x475569, roughness: 0.7 }), false, false);

    this._flushBatch('plinth', unitBox, this._getMat('plinth', { color: 0x64748b, roughness: 0.9 }), false, true);
    this._flushBatch('wall', unitBox, this._getMat('wall', { color: 0xffffff, roughness: 0.78 }), true, true);
    this._flushBatch('trim', unitBox, this._getMat('trim', { color: 0xf8fafc, roughness: 0.65 }), false, true);
    this._flushBatch('roof', unitBox, this._getMat('roof', { color: 0xffffff, roughness: 0.72 }), true, true);
    this._flushBatch('brick', unitBox, this._getMat('brick', { color: 0x7c2d12, roughness: 0.88 }), true, true);
    this._flushBatch('wood', unitBox, this._getMat('wood', { color: 0x5c3a21, roughness: 0.82 }), true, true);
    this._flushBatch('darkDoor', unitBox, this._getMat('darkDoor', { color: 0x0f172a, roughness: 0.6 }), false, true);
    this._flushBatch('glassLit', unitBox, this._getMat('glassLit', { color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.55, roughness: 0.25 }), false, false);
    this._flushBatch('metal', unitBox, this._getMat('metal', { color: 0xffffff, roughness: 0.55, metalness: 0.35 }), true, true);
    this._flushBatch('sandbag', unitBox, this._getMat('sandbag', { color: 0xa16207, roughness: 0.92 }), true, true);
    this._flushBatch('container', unitBox, this._getMat('container', { color: 0xffffff, roughness: 0.55, metalness: 0.28 }), true, true);
  }

  createFoliageAndCover() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x16803c, roughness: 0.85 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85 });
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x3f7d20, roughness: 0.9 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });

    const treeCount = 520;
    const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.68, 5.8, 6), trunkMat, treeCount);
    const leafInst = new THREE.InstancedMesh(new THREE.ConeGeometry(3.4, 6.4, 7), leafMat1, treeCount);
    const leafTopInst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.4, 4.6, 7), leafMat2, treeCount);
    trunkInst.castShadow = true;
    leafInst.castShadow = true;

    const dummy = new THREE.Object3D();
    let placed = 0;
    let attempts = 0;
    while (placed < treeCount && attempts < 2200) {
      attempts++;
      const tx = (Math.random() - 0.5) * (this.size - 105);
      const tz = (Math.random() - 0.5) * (this.size - 105);
      if (Math.abs(tx) < 15 || Math.abs(tz) < 15) continue;
      if (this.landmarkPoints.some(lm => Math.hypot(tx - lm.x, tz - lm.z) < 58)) continue;
      const gy = this.getGroundY(tx, tz);
      if (gy < 0.1) continue;

      const s = 0.85 + Math.random() * 0.72;
      dummy.position.set(tx, gy + 2.8 * s, tz);
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(tx, gy + 6.7 * s, tz);
      dummy.updateMatrix();
      leafInst.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(tx, gy + 9.4 * s, tz);
      dummy.updateMatrix();
      leafTopInst.setMatrixAt(placed, dummy.matrix);

      this._addBoxCollider(tx, tz, 0.7 * s, 0.7 * s, 6 * s, gy);
      placed++;
    }
    trunkInst.count = placed;
    leafInst.count = placed;
    leafTopInst.count = placed;
    trunkInst.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    leafTopInst.instanceMatrix.needsUpdate = true;
    this.scene.add(trunkInst, leafInst, leafTopInst);

    // Dense Ground Shrub / Bush Cover
    const shrubCount = 340;
    const shrubInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.4, 0), shrubMat, shrubCount);
    shrubInst.receiveShadow = true;
    let sPlaced = 0;
    for (let i = 0; i < 800 && sPlaced < shrubCount; i++) {
      const sx = (Math.random() - 0.5) * (this.size - 110);
      const sz = (Math.random() - 0.5) * (this.size - 110);
      if (Math.abs(sx) < 14 || Math.abs(sz) < 14) continue;
      const gy = this.getGroundY(sx, sz);
      if (gy < 0.05) continue;
      const sc = 0.7 + Math.random() * 0.9;
      dummy.position.set(sx, gy + 0.55 * sc, sz);
      dummy.scale.set(sc * 1.3, sc * 0.65, sc * 1.1);
      dummy.rotation.set(0, Math.random() * 3, 0);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(sPlaced, dummy.matrix);
      sPlaced++;
    }
    shrubInst.count = sPlaced;
    shrubInst.instanceMatrix.needsUpdate = true;
    this.scene.add(shrubInst);

    // Tactical Boulders
    const rockCount = 190;
    const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.9, 0), rockMat, rockCount);
    rockInst.castShadow = true;
    rockInst.receiveShadow = true;
    let rPlaced = 0;
    for (let i = 0; i < 550 && rPlaced < rockCount; i++) {
      const rx = (Math.random() - 0.5) * (this.size - 115);
      const rz = (Math.random() - 0.5) * (this.size - 115);
      if (Math.abs(rx) < 15 || Math.abs(rz) < 15) continue;
      const gy = this.getGroundY(rx, rz);
      if (gy < 0.0) continue;
      const s = 0.8 + Math.random() * 1.15;
      dummy.position.set(rx, gy + 0.8 * s, rz);
      dummy.scale.set(s * 1.25, s * 0.78, s);
      dummy.rotation.set(Math.random(), Math.random(), Math.random());
      dummy.updateMatrix();
      rockInst.setMatrixAt(rPlaced, dummy.matrix);
      this._addBoxCollider(rx, rz, 1.5 * s, 1.4 * s, 1.8 * s, gy);
      rPlaced++;
    }
    rockInst.count = rPlaced;
    rockInst.instanceMatrix.needsUpdate = true;
    this.scene.add(rockInst);
  }

  checkCollision(pos, radius = 0.65) {
    for (let i = 0; i < this.collidables.length; i++) {
      const c = this.collidables[i];
      if (pos.y > c.maxY - 0.1 || pos.y + 2.0 < c.minY) continue;
      if (Math.abs(pos.x - c.x) < c.hw + radius && Math.abs(pos.z - c.z) < c.hd + radius) {
        return true;
      }
    }
    return false;
  }

  resolveCollision(pos, prevPos, radius = 0.65) {
    for (let i = 0; i < this.collidables.length; i++) {
      const c = this.collidables[i];
      if (pos.y > c.maxY - 0.1 || pos.y + 2.0 < c.minY) continue;
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const ox = c.hw + radius - Math.abs(dx);
      const oz = c.hd + radius - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) pos.x += dx >= 0 ? ox : -ox;
        else pos.z += dz >= 0 ? oz : -oz;
      }
    }
  }
}
