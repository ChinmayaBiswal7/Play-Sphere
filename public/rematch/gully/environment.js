import { FIELD } from './config.js';

/**
 * Gully Cricket 3D — Hyper-Detailed Indian Mohalla Gully Street Environment
 * Features PBR procedural plaster/asphalt/chalk textures, multi-story weathered houses
 * with framed glass windows & iron security grills, wooden doors, balconies, drainpipes,
 * AC units, rooftop black water tanks, sagging overhead electric wires, shop shutters,
 * parked retro scooter & car, potted plants, clotheslines, plastic chairs, dustbin & street dog.
 */
export class GullyEnvironment {
  constructor(scene) {
    this.scene = scene;
    this.windows = []; // { x, y, z, mesh, broken }
    this.stumps = [];  // { mesh, baseX, baseZ, vx, vy, vz, hit }
    this.lamps = [];
    this.group = new THREE.Group();
    scene.add(this.group);
    this.stadiumGroup = new THREE.Group();
    this.stadiumGroup.visible = false;
    scene.add(this.stadiumGroup);

    this._buildTextures();
    this._buildStreetGround();
    this._buildBoundaryWalls();
    this._buildMohallaHouses();
    this._buildOverheadWires();
    this._buildStreetProps();
    this._buildStumps();
  }

  _buildTextures() {
    // 1. Weathered Cracked Asphalt & White Chalk Pitch Texture
    const rc = document.createElement('canvas');
    rc.width = 1024;
    rc.height = 1024;
    const rctx = rc.getContext('2d');
    rctx.fillStyle = '#383e4a';
    rctx.fillRect(0, 0, 1024, 1024);

    // Tar patches & aggregate grit
    for (let i = 0; i < 8500; i++) {
      rctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.06)' : i % 3 === 1 ? 'rgba(15,20,28,0.22)' : 'rgba(92,86,74,0.12)';
      rctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2 + Math.random() * 4, 2 + Math.random() * 4);
    }
    // Asphalt tar repair patches
    rctx.fillStyle = 'rgba(26, 30, 38, 0.65)';
    rctx.fillRect(260, 320, 120, 90);
    rctx.fillRect(620, 620, 140, 110);

    // Street cracks
    rctx.strokeStyle = 'rgba(15, 18, 25, 0.55)';
    rctx.lineWidth = 2;
    for (let c = 0; c < 14; c++) {
      let cx = Math.random() * 1024, cy = Math.random() * 1024;
      rctx.beginPath();
      rctx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (Math.random() - 0.5) * 65;
        cy += (Math.random() - 0.5) * 65;
        rctx.lineTo(cx, cy);
      }
      rctx.stroke();
    }

    // Center Gully Pitch Strip
    rctx.fillStyle = '#4c5362';
    rctx.fillRect(430, 140, 164, 744);

    // White Chalk Popping Creases & Return Creases
    rctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
    rctx.lineWidth = 6;
    // Striker crease & Bowler crease mapped along pitch
    rctx.strokeRect(410, 260, 204, 52);
    rctx.strokeRect(410, 712, 204, 52);

    // Wide guide chalk lines
    rctx.setLineDash([12, 10]);
    rctx.lineWidth = 3.5;
    rctx.beginPath();
    rctx.moveTo(438, 255); rctx.lineTo(438, 768);
    rctx.moveTo(586, 255); rctx.lineTo(586, 768);
    rctx.stroke();
    rctx.setLineDash([]);

    // Chalk painted "4" marks along lane
    rctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
    rctx.font = 'bold 34px sans-serif';
    rctx.fillText('4', 185, 510);
    rctx.fillText('4', 820, 510);

    this.roadTex = new THREE.CanvasTexture(rc);
    this.roadTex.anisotropy = 8;

    // 2. Weathered Indian Wall Plaster Texture (stains, water streaks, fine cracks)
    const wc = document.createElement('canvas');
    wc.width = 512;
    wc.height = 512;
    const wctx = wc.getContext('2d');
    wctx.fillStyle = '#e5e7eb';
    wctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) {
      wctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.05)';
      wctx.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 7, 3 + Math.random() * 7);
    }
    // Monsoon water streaks near top & bottom damp stain
    const damp = wctx.createLinearGradient(0, 420, 0, 512);
    damp.addColorStop(0, 'rgba(68, 64, 60, 0)');
    damp.addColorStop(1, 'rgba(55, 65, 55, 0.28)');
    wctx.fillStyle = damp;
    wctx.fillRect(0, 420, 512, 92);

    this.plasterTex = new THREE.CanvasTexture(wc);
    this.plasterTex.wrapS = THREE.RepeatWrapping;
    this.plasterTex.wrapT = THREE.RepeatWrapping;

    // 3. Exposed Painted Brick Texture for Compound Walls
    const bc = document.createElement('canvas');
    bc.width = 512;
    bc.height = 256;
    const bctx = bc.getContext('2d');
    bctx.fillStyle = '#9a4f34';
    bctx.fillRect(0, 0, 512, 256);
    bctx.strokeStyle = 'rgba(220, 205, 185, 0.45)';
    bctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 16) {
      bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(512, y); bctx.stroke();
      const offset = (y / 16) % 2 === 0 ? 0 : 18;
      for (let x = offset; x < 512; x += 36) {
        bctx.beginPath(); bctx.moveTo(x, y); bctx.lineTo(x, y + 16); bctx.stroke();
      }
    }
    this.brickTex = new THREE.CanvasTexture(bc);
    this.brickTex.wrapS = THREE.RepeatWrapping;
    this.brickTex.wrapT = THREE.RepeatWrapping;
    this.brickTex.repeat.set(8, 1.5);
  }

  _buildStreetGround() {
    const roadGeo = new THREE.PlaneGeometry(17.5, 42);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTex,
      roughness: 0.90,
      metalness: 0.04
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.z = 3.5;
    road.receiveShadow = true;
    this.group.add(road);

    // Concrete raised sidewalks/curbs along both compound walls
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, map: this.plasterTex, roughness: 0.92 });
    [-FIELD.LANE_HALF_X - 0.65, FIELD.LANE_HALF_X + 0.65].forEach((cx) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 42), curbMat);
      curb.position.set(cx, 0.08, 3.5);
      curb.receiveShadow = true;
      this.group.add(curb);
    });
  }

  _buildBoundaryWalls() {
    const wallMat = new THREE.MeshStandardMaterial({ map: this.brickTex, roughness: 0.88 });
    const copingMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });

    // Left & Right narrow compound walls + concrete coping caps & pillars
    [-FIELD.LANE_HALF_X - 0.35, FIELD.LANE_HALF_X + 0.35].forEach((wx) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.45, FIELD.WALL_HEIGHT, 40), wallMat);
      wall.position.set(wx, FIELD.WALL_HEIGHT / 2, 3.5);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.group.add(wall);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 40.2), copingMat);
      cap.position.set(wx, FIELD.WALL_HEIGHT + 0.07, 3.5);
      this.group.add(cap);

      for (let pz = -14; pz <= 22; pz += 6) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.62, FIELD.WALL_HEIGHT + 0.25, 0.62), copingMat);
        pil.position.set(wx, (FIELD.WALL_HEIGHT + 0.25) / 2, pz);
        pil.castShadow = true;
        this.group.add(pil);
      }
    });

    // End Straight Boundary Wall + Metal Compound Gate behind Bowler
    const endWall = new THREE.Mesh(new THREE.BoxGeometry(15, 2.5, 0.55), wallMat);
    endWall.position.set(0, 1.25, FIELD.STRAIGHT_BOUNDARY_Z + 0.4);
    endWall.castShadow = true;
    endWall.receiveShadow = true;
    this.group.add(endWall);

    // Rear wall behind keeper
    const rearWall = new THREE.Mesh(new THREE.BoxGeometry(15, 2.4, 0.55), wallMat);
    rearWall.position.set(0, 1.2, FIELD.BEHIND_BOUNDARY_Z - 0.4);
    rearWall.castShadow = true;
    this.group.add(rearWall);
  }

  _buildDetailedWindow(parent, lx, ly, lz, rotY, worldCenter) {
    const winGroup = new THREE.Group();
    winGroup.position.set(lx, ly, lz);
    winGroup.rotation.y = rotY;

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.65 });
    const grillMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0xfde68a,
      emissiveIntensity: 0.12,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.85
    });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });

    // Wooden outer frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 0.14), frameMat);
    winGroup.add(frame);

    // Recessed reflective window glass pane
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.20, 0.16), glassMat);
    winGroup.add(glass);

    // Vertical & horizontal iron security grills (classic Indian residential grills)
    [-0.45, -0.15, 0.15, 0.45].forEach((gx) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.22, 6), grillMat);
      bar.position.set(gx, 0, 0.09);
      winGroup.add(bar);
    });
    [-0.32, 0.32].forEach((gy) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.50, 6), grillMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, gy, 0.09);
      winGroup.add(bar);
    });

    // Sloped Concrete Chajja (Sunshade overhang above window) + Sill
    const chajja = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.10, 0.55), concreteMat);
    chajja.position.set(0, 0.78, 0.24);
    chajja.rotation.x = 0.15;
    chajja.castShadow = true;
    winGroup.add(chajja);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.28), concreteMat);
    sill.position.set(0, -0.74, 0.12);
    winGroup.add(sill);

    parent.add(winGroup);

    // Register world-space window hitbox for Glass Shatter rule!
    const sin = Math.sin(rotY), cos = Math.cos(rotY);
    this.windows.push({
      x: worldCenter.x + lx * cos + lz * sin,
      y: ly,
      z: worldCenter.z - lx * sin + lz * cos,
      glassMesh: glass,
      broken: false
    });
  }

  _buildMohallaHouses() {
    const housePal = [0xe8b88a, 0x9ec5d6, 0xe5a39e, 0xe6d690, 0xb8d4ba];
    const trimMat  = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, map: this.plasterTex, roughness: 0.85 });
    const railMat  = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.4 });
    const acMat    = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });
    const pipeMat  = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 });
    const doorMat  = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.72 });
    const tankMat  = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 });
    const shutMat  = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.45, roughness: 0.5 });

    [-11.4, 11.4].forEach((hx, sideIdx) => {
      const facingRotY = hx < 0 ? Math.PI / 2 : -Math.PI / 2;
      const faceX = hx < 0 ? 3.52 : -3.52;

      for (let idx = 0; idx < 4; idx++) {
        const hz = -9 + idx * 9.5;
        const hHeight = 9.2 + ((idx + sideIdx) % 3) * 2.2;
        const hDepth  = 8.6;
        const hWidth  = 7.0;

        const hg = new THREE.Group();
        hg.position.set(hx, 0, hz);

        // Plastered textured main house facade
        const bMat = new THREE.MeshStandardMaterial({
          color: housePal[(idx + sideIdx * 2) % housePal.length],
          map: this.plasterTex,
          roughness: 0.88
        });
        const body = new THREE.Mesh(new THREE.BoxGeometry(hWidth, hHeight, hDepth), bMat);
        body.position.y = hHeight / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        hg.add(body);

        // Rooftop Parapet Rim + Black Sintex Water Tank
        const parapet = new THREE.Mesh(new THREE.BoxGeometry(hWidth + 0.3, 0.75, hDepth + 0.3), trimMat);
        parapet.position.y = hHeight + 0.35;
        hg.add(parapet);

        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 1.35, 16), tankMat);
        tank.position.set(hx < 0 ? -1.1 : 1.1, hHeight + 1.1, (idx % 2 === 0 ? -1.8 : 1.8));
        tank.castShadow = true;
        hg.add(tank);

        // Front Wooden Door or Ground-Floor Rolling Shop Shutter
        const doorX = hx < 0 ? 3.55 : -3.55;
        if (idx === 1 && sideIdx === 1) {
          // Kirana / Tea Shop Shutter
          const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 3.4), shutMat);
          shutter.position.set(doorX, 1.35, 0);
          hg.add(shutter);
          const sign = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.65, 3.8), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 }));
          sign.position.set(doorX + (hx < 0 ? 0.1 : -0.1), 3.05, 0);
          hg.add(sign);
        } else {
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 1.25), doorMat);
          door.position.set(doorX, 1.18, -1.6);
          hg.add(door);
          const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), railMat);
          doorHandle.position.set(doorX + (hx < 0 ? 0.1 : -0.1), 1.15, -1.15);
          hg.add(doorHandle);
        }

        // Multi-floor Concrete Balcony + Steel Railings + Windows with Grills
        for (let fl = 1; fl <= 2; fl++) {
          const fy = fl * 3.45;
          if (fy > hHeight - 1.2) continue;

          // Balcony slab + iron railing
          const balSlab = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 3.6), trimMat);
          balSlab.position.set(faceX + (hx < 0 ? 0.6 : -0.6), fy - 0.85, -1.5);
          balSlab.castShadow = true;
          hg.add(balSlab);

          const balRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 3.6), railMat);
          balRail.position.set(faceX + (hx < 0 ? 1.22 : -1.22), fy - 0.35, -1.5);
          hg.add(balRail);

          // Window with grill & chajja
          this._buildDetailedWindow(hg, faceX, fy + 0.15, 1.85, facingRotY, { x: hx, z: hz });
        }

        // AC Outdoor Compressor Unit + PVC Vertical Drainpipe
        const acUnit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.58, 0.92), acMat);
        acUnit.position.set(faceX + (hx < 0 ? 0.22 : -0.22), 4.2, -0.3);
        hg.add(acUnit);

        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, hHeight, 10), pipeMat);
        pipe.position.set(faceX + (hx < 0 ? 0.08 : -0.08), hHeight / 2, 3.95);
        hg.add(pipe);

        this.group.add(hg);
      }
    });
  }

  _buildOverheadWires() {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.6 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9 });

    [-7.3, 7.3].forEach((px, s) => {
      [-6, 8, 19].forEach((pz) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 7.8, 10), poleMat);
        pole.position.set(px, 3.9, pz);
        pole.castShadow = true;
        this.group.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), poleMat);
        arm.position.set(px + (px < 0 ? 0.45 : -0.45), 7.5, pz);
        this.group.add(arm);

        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bulbMat);
        bulb.position.set(px + (px < 0 ? 0.9 : -0.9), 7.35, pz);
        this.group.add(bulb);
        this.lamps.push(bulb);
      });
    });

    // Sagging overhead black utility wires crossing above street
    [-5, 6, 16].forEach((wz) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-8.2, 7.2, wz),
        new THREE.Vector3(0, 6.2, wz + 0.4),
        new THREE.Vector3(8.2, 7.2, wz)
      ]);
      const wireGeo = new THREE.TubeGeometry(curve, 16, 0.025, 6, false);
      this.group.add(new THREE.Mesh(wireGeo, wireMat));
    });
  }

  _buildStreetProps() {
    // 1. Parked Blue Vintage Scooter near left compound wall
    const scG = new THREE.Group();
    scG.position.set(-5.9, 0, -10.8);
    scG.rotation.y = 0.25;
    const scPaint = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.3 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 1.45), scPaint);
    body.position.y = 0.48; body.castShadow = true;
    scG.add(body);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 0.14), scPaint);
    shield.position.set(0, 0.72, 0.62); shield.rotation.x = -0.2;
    scG.add(shield);
    [-0.52, 0.52].forEach((tz) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 14), tireMat);
      wheel.rotation.z = Math.PI / 2; wheel.position.set(0, 0.24, tz);
      scG.add(wheel);
    });
    this.group.add(scG);

    // 2. Parked Compact White Hatchback Car on right curb edge
    const carG = new THREE.Group();
    carG.position.set(5.4, 0, 15.8);
    const carPaint = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.5 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.62, 3.4), carPaint);
    chassis.position.y = 0.50; chassis.castShadow = true;
    carG.add(chassis);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.56, 1.85), glassMat);
    cabin.position.set(0, 1.06, -0.15);
    carG.add(cabin);
    [[-0.78, -1.05], [0.78, -1.05], [-0.78, 1.05], [0.78, 1.05]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 14), tireMat);
      w.rotation.z = Math.PI / 2; w.position.set(wx, 0.28, wz);
      carG.add(w);
    });
    this.group.add(carG);

    // 3. Green Street Dustbin, Potted Plants & Plastic Monobloc Chairs
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.72, 14), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 }));
    bin.position.set(-6.1, 0.36, 4.5);
    bin.castShadow = true;
    this.group.add(bin);

    [-6.2, 6.2].forEach((px, i) => {
      [-3.5, 9.5].forEach((pz) => {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.34, 12), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 }));
        pot.position.set(px, 0.17, pz);
        this.group.add(pot);
        const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 }));
        shrub.position.set(px, 0.50, pz);
        this.group.add(shrub);
      });
    });

    // Hanging Laundry Clothesline across an upper balcony
    const shirtColors = [0xef4444, 0x3b82f6, 0xfacc15];
    shirtColors.forEach((col, i) => {
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.45), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }));
      cloth.position.set(-7.1, 4.6, -2.5 + i * 0.75);
      this.group.add(cloth);
    });

    // 4. Plastic Spectator Chairs + Friendly Resting Street Dog near side wall
    const chairMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    [0, 1.1].forEach((dz) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.45), chairMat);
      seat.position.set(6.0, 0.21, -7.2 + dz);
      this.group.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.45), chairMat);
      back.position.set(6.2, 0.62, -7.2 + dz);
      this.group.add(back);
    });

    const dogMat = new THREE.MeshStandardMaterial({ color: 0xc2854c, roughness: 0.85 });
    const dogBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.52, 10), dogMat);
    dogBody.rotation.z = Math.PI / 2;
    dogBody.position.set(-5.9, 0.14, 10.5);
    this.group.add(dogBody);
    const dogHead = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), dogMat);
    dogHead.position.set(-5.6, 0.22, 10.5);
    this.group.add(dogHead);
  }

  _buildStumps() {
    // Classic Wooden Gully Stumps + Bails (and Bowler end brick/wood marker)
    const stumpMat = new THREE.MeshStandardMaterial({ color: 0xdeb887, roughness: 0.6 });
    const bailMat  = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 });

    [-0.11, 0, 0.11].forEach((sx) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.72, 10), stumpMat);
      st.position.set(sx, 0.36, FIELD.STUMPS_BAT_Z);
      st.castShadow = true;
      this.group.add(st);
      this.stumps.push({ mesh: st, baseX: sx, baseZ: FIELD.STUMPS_BAT_Z, vx: 0, vy: 0, vz: 0, hit: false });
    });

    [-0.055, 0.055].forEach((bx) => {
      const bail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.10, 8), bailMat);
      bail.rotation.z = Math.PI / 2;
      bail.position.set(bx, 0.73, FIELD.STUMPS_BAT_Z);
      this.group.add(bail);
    });

    // Bowler end stacked brick wicket
    const brickMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.9 });
    for (let i = 0; i < 3; i++) {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.14), brickMat);
      br.position.set(0, 0.05 + i * 0.105, FIELD.STUMPS_BOWL_Z);
      br.castShadow = true;
      this.group.add(br);
    }
  }

  smashStumps() {
    this.stumps.forEach((s, i) => {
      s.hit = true;
      s.vx = (i - 1) * 2.4 + (Math.random() - 0.5) * 1.2;
      s.vy = 4.2 + Math.random() * 1.5;
      s.vz = -3.8 - Math.random() * 1.2;
    });
  }

  resetStumps() {
    this.stumps.forEach((s) => {
      s.hit = false;
      s.vx = s.vy = s.vz = 0;
      s.mesh.position.set(s.baseX, 0.36, s.baseZ);
      s.mesh.rotation.set(0, 0, 0);
    });
  }

  stepStumps(dt) {
    this.stumps.forEach((s) => {
      if (s.hit && (s.mesh.position.y > 0.05 || Math.abs(s.vz) > 0.05)) {
        s.vy -= 16 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y = Math.max(0.04, s.mesh.position.y + s.vy * dt);
        s.mesh.position.z += s.vz * dt;
        s.mesh.rotation.x += dt * 8;
        s.mesh.rotation.z += dt * 6;
        if (s.mesh.position.y <= 0.04) {
          s.vy = 0; s.vx *= 0.85; s.vz *= 0.85;
        }
      }
    });
  }

  setVenue(venue = 'gully') {
    if (venue === 'modi') {
      this.group.visible = false;
      this.stadiumGroup.visible = true;
      if (this.stadiumGroup.children.length === 0) this._buildNarendraModiStadium();
    } else {
      this.group.visible = true;
      this.stadiumGroup.visible = false;
    }
  }

  _buildNarendraModiStadium() {
    const g = this.stadiumGroup;
    // 1. Vast circular emerald outfield + central pitch strip
    const turf = new THREE.Mesh(
      new THREE.CircleGeometry(56, 64),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 })
    );
    turf.rotation.x = -Math.PI / 2;
    turf.receiveShadow = true;
    g.add(turf);

    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 20),
      new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.9 })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0.02;
    pitch.receiveShadow = true;
    g.add(pitch);

    // 2. Vast circular stepped double-tier seating bowl (Motera signature saffron/blue)
    const lowerBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(64, 52, 9, 64, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.78, side: THREE.DoubleSide })
    );
    lowerBowl.position.y = 4.5;
    g.add(lowerBowl);

    const upperBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(74, 64, 10, 64, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.75, side: THREE.DoubleSide })
    );
    upperBowl.position.y = 14;
    g.add(upperBowl);

    // 3. Continuous circular LED floodlight roof ring (no tall isolated towers)
    const roofRing = new THREE.Mesh(
      new THREE.RingGeometry(56, 76, 64),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.25, side: THREE.DoubleSide })
    );
    roofRing.rotation.x = -Math.PI / 2;
    roofRing.position.y = 20.5;
    g.add(roofRing);

    const ledRing = new THREE.Mesh(
      new THREE.TorusGeometry(56.5, 0.5, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = 19.8;
    g.add(ledRing);

    // 4. Instanced crowd around the circular bowl
    const crowdGeo = new THREE.BoxGeometry(0.7, 1.1, 0.7);
    const crowdMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
    const count = 320;
    const crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, count);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const palette = [0x3b82f6, 0xf97316, 0xfacc15, 0xef4444, 0x22c55e];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const tier = i % 2 === 0 ? 57 : 67;
      const y = i % 2 === 0 ? 6.5 : 13.5;
      dummy.position.set(Math.cos(ang) * tier, y, Math.sin(ang) * tier);
      dummy.lookAt(0, y, 0);
      dummy.updateMatrix();
      crowd.setMatrixAt(i, dummy.matrix);
      col.setHex(palette[i % palette.length]);
      crowd.setColorAt(i, col);
    }
    crowd.instanceMatrix.needsUpdate = true;
    if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
    g.add(crowd);

    // 5. Sightscreen & Scoreboard
    const sight = new THREE.Mesh(
      new THREE.BoxGeometry(14, 5.5, 0.6),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    sight.position.set(0, 3.2, -52);
    g.add(sight);
  }
}
