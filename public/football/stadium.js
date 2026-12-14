/**
 * Football Legends - Next-Gen 3D Stadium, Volumetric Floodlights, Instanced Crowd,
 * Tunnel Arch, Exterior Arrival Plaza & Matchday Props
 */

import { gameState, PITCH_LENGTH, PITCH_WIDTH, GOAL_WIDTH, GOAL_HEIGHT } from './state.js';

export const particles = [];
export const confetti = [];

const stadiumRuntime = {
  crowdMesh: null,
  crowdBaseTransforms: [],
  dummy: null,
  flashPoints: null,
  flashOpacities: null,
  ledStrips: [],
  flagMeshes: [],
  jumbotronCanvas: null,
  jumbotronCtx: null,
  jumbotronTex: null,
  lastScoreboardKey: '',
  crowdTime: 0,
};

/* ─── PITCH TEXTURE ────────────────────────────────────────────────────────── */
export function createStripePitchTexture() {
  const W = 2048, H = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Rich FIFA-grade alternating emerald mowing stripes (12 crisp bands)
  const stripeCount = 12;
  const stripeW = W / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#184417' : '#21581c';
    ctx.fillRect(i * stripeW, 0, stripeW, H);
  }

  // Subtle cross-cut mow checkerboard modulation
  const crossBands = 8;
  const crossH = H / crossBands;
  for (let j = 0; j < crossBands; j++) {
    if (j % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.025)';
      ctx.fillRect(0, j * crossH, W, crossH);
    }
  }

  // Fine organic turf speckle
  for (let i = 0; i < 22000; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const r = Math.random() * 1.4;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(220,255,200,0.045)' : 'rgba(10,30,10,0.05)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle goal-mouth & center traffic patina
  const wearGrd = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.28);
  wearGrd.addColorStop(0, 'rgba(205, 185, 110, 0.05)');
  wearGrd.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = wearGrd;
  ctx.fillRect(0, 0, W, H);

  // Crisp bright pitch chalk markings
  const line = (x1, y1, x2, y2, w = 8) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  const margin = 72;
  const fieldW = W - margin * 2;
  const fieldH = H - margin * 2;

  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 8;
  ctx.strokeRect(margin, margin, fieldW, fieldH);

  // Halfway line
  line(W / 2, margin, W / 2, H - margin);

  // Centre circle & spot
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, fieldH * 0.165, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 10, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes
  const penW = fieldW * 0.155;
  const penH = fieldH * 0.44;
  const goalBoxW = fieldW * 0.058;
  const goalBoxH = fieldH * 0.20;
  const penSpotDist = fieldW * 0.105;
  const penSpotR = 8;

  // Left
  ctx.strokeRect(margin, H / 2 - penH / 2, penW, penH);
  ctx.strokeRect(margin, H / 2 - goalBoxH / 2, goalBoxW, goalBoxH);
  ctx.beginPath();
  ctx.arc(margin + penSpotDist, H / 2, penSpotR, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(margin + penSpotDist, H / 2, fieldH * 0.155, Math.PI * -0.38, Math.PI * 0.38);
  ctx.stroke();

  // Right
  ctx.strokeRect(W - margin - penW, H / 2 - penH / 2, penW, penH);
  ctx.strokeRect(W - margin - goalBoxW, H / 2 - goalBoxH / 2, goalBoxW, goalBoxH);
  ctx.beginPath();
  ctx.arc(W - margin - penSpotDist, H / 2, penSpotR, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(W - margin - penSpotDist, H / 2, fieldH * 0.155, Math.PI * 0.62, Math.PI * 1.38);
  ctx.stroke();

  // Corner arcs
  const cornerR = fieldH * 0.025;
  [margin, W - margin].forEach(cx => {
    [margin, H - margin].forEach(cy => {
      const startAngle = cx === margin ? (cy === margin ? 0 : Math.PI * 1.5) : (cy === margin ? Math.PI * 0.5 : Math.PI);
      ctx.beginPath();
      ctx.arc(cx, cy, cornerR, startAngle, startAngle + Math.PI * 0.5);
      ctx.stroke();
    });
  });

  // Broadcast floodlight vignette on corners
  const vgrd = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.74);
  vgrd.addColorStop(0, 'rgba(255,255,255,0.03)');
  vgrd.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = vgrd;
  ctx.fillRect(0, 0, W, H);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 16;
  return texture;
}

/* ─── SKY DOME & HDR-LIKE ENVIRONMENT REFLECTION ───────────────────────────── */
function createAtmosphereAndEnv(scene, renderer) {
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 512;
  skyCanvas.height = 256;
  const ctx = skyCanvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#020612');
  grad.addColorStop(0.42, '#071226');
  grad.addColorStop(0.75, '#0f2744');
  grad.addColorStop(1.0, '#050b16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle glowing floodlight haze spots near horizon for realistic reflections
  const addGlow = (x, y, r, color) => {
    const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  addGlow(95, 165, 58, 'rgba(186, 230, 253, 0.55)');
  addGlow(205, 165, 58, 'rgba(219, 234, 254, 0.55)');
  addGlow(330, 165, 58, 'rgba(186, 230, 253, 0.55)');
  addGlow(445, 165, 58, 'rgba(224, 242, 254, 0.55)');

  // Stars in upper dome
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.65})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 115, 1.4, 1.4);
  }

  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.mapping = THREE.EquirectangularReflectionMapping;

  const skyGeo = new THREE.SphereGeometry(420, 32, 20);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromEquirectangular(skyTex);
    scene.environment = envRT.texture;
    pmrem.dispose();
  } catch (e) {
    // Graceful fallback if driver rejects PMREM
  }
}

/* ─── STADIUM BOWL, CROWD, TUNNEL ARCH, DUGOUTS & JUMBOTRON ───────────────── */
export function createSpectators(scene) {
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x151e2e, roughness: 0.88, metalness: 0.15 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 });
  const fasciaMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9 });
  const fasciaLimeMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 });
  stadiumRuntime.ledStrips.push(fasciaMat, fasciaLimeMat);

  const roofGlassMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.55,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide
  });

  const crowdPositions = [];
  const crowdColors = [];
  const palette = [
    new THREE.Color(0xef4444),
    new THREE.Color(0x3b82f6),
    new THREE.Color(0xfacc15),
    new THREE.Color(0xf8fafc),
    new THREE.Color(0x22c55e),
    new THREE.Color(0x94a3b8)
  ];

  // Helper to construct layered seating tiers + collect 3D fan coordinates
  const buildStandSection = ({ cx, cz, span, depth, rotY, tiers = 2, hasRoof = true, skipCenterGap = 0 }) => {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    group.rotation.y = rotY;

    // Concrete deck tiers rising away from pitch (-Z local faces pitch, +Z local goes outward)
    const stepsPerTier = 6;
    const stepDepth = depth / stepsPerTier;
    const lowerStepRise = 0.82;

    for (let t = 0; t < tiers; t++) {
      const baseH = t === 0 ? 1.4 : 1.4 + stepsPerTier * lowerStepRise + 2.8;
      const baseZ = t === 0 ? 0 : depth * 0.52;
      const tierStepD = t === 0 ? stepDepth : stepDepth * 0.92;
      const rise = t === 0 ? lowerStepRise : 1.05;

      for (let s = 0; s < stepsPerTier; s++) {
        const y = baseH + s * rise;
        const z = baseZ + s * tierStepD;

        if (skipCenterGap > 0 && t === 0 && s < 2) {
          // Leave opening for the Center Walkout Tunnel Arch on North Stand
          const wingW = (span - skipCenterGap) / 2;
          [-1, 1].forEach(side => {
            const riser = new THREE.Mesh(new THREE.BoxGeometry(wingW, y, tierStepD + 0.15), concreteMat);
            riser.position.set(side * (skipCenterGap / 2 + wingW / 2), y / 2, z);
            riser.receiveShadow = true;
            group.add(riser);
          });
        } else {
          const riser = new THREE.Mesh(new THREE.BoxGeometry(span, y, tierStepD + 0.15), concreteMat);
          riser.position.set(0, y / 2, z);
          riser.receiveShadow = true;
          group.add(riser);
        }

        // Populate 3D fan coordinates along this riser
        const cols = Math.floor(span / 1.45);
        for (let c = 0; c < cols; c++) {
          const lx = -span / 2 + 1.0 + c * 1.45 + (Math.random() - 0.5) * 0.35;
          if (skipCenterGap > 0 && t === 0 && s < 2 && Math.abs(lx) < skipCenterGap / 2 + 0.5) continue;
          if (Math.random() < 0.08) continue; // realistic small aisles
          const lz = z + (Math.random() - 0.5) * 0.35;
          const worldPt = new THREE.Vector3(lx, y + 0.55, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
          worldPt.x += cx;
          worldPt.z += cz;
          crowdPositions.push({
            pos: worldPt,
            rotY: rotY + Math.PI + (Math.random() - 0.5) * 0.25,
            phase: Math.random() * Math.PI * 2,
            scale: 0.92 + Math.random() * 0.22
          });
          crowdColors.push(palette[Math.floor(Math.random() * palette.length)]);
        }
      }

      // LED Ribbon fascia on tier front
      const ribbonY = t === 0 ? 1.25 : 1.4 + stepsPerTier * lowerStepRise + 1.85;
      const ribbonZ = baseZ - tierStepD * 0.52;
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(span, 0.42, 0.2), t === 0 ? fasciaMat : fasciaLimeMat);
      ribbon.position.set(0, ribbonY, ribbonZ);
      group.add(ribbon);
    }

    // Back outer structural wall
    const topY = tiers > 1 ? 19.5 : 11.5;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(span + 2, topY, 1.4), darkMetalMat);
    backWall.position.set(0, topY / 2, depth + (tiers > 1 ? 8.5 : 2.5));
    group.add(backWall);

    if (hasRoof) {
      const roofY = tiers > 1 ? 23.0 : 16.0;
      const roofDepth = tiers > 1 ? depth + 13 : depth + 6;
      const roof = new THREE.Mesh(new THREE.PlaneGeometry(span + 2, roofDepth), roofGlassMat);
      roof.rotation.x = Math.PI / 2 + 0.08;
      roof.position.set(0, roofY, depth * 0.42);
      group.add(roof);

      // Steel roof truss ribs
      const trussCount = Math.max(4, Math.floor(span / 16));
      for (let r = 0; r <= trussCount; r++) {
        const tx = -span / 2 + (r / trussCount) * span;
        const truss = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.1, roofDepth), darkMetalMat);
        truss.position.set(tx, roofY + 0.45, depth * 0.42);
        truss.rotation.x = 0.08;
        group.add(truss);
      }
    }

    scene.add(group);
  };

  // North Stand (far side behind tunnel arch, towering 2-tier main grandstand)
  buildStandSection({
    cx: 0,
    cz: -PITCH_WIDTH / 2 - 12.5,
    span: PITCH_LENGTH + 20,
    depth: 13.5,
    rotY: Math.PI, // Local +Z faces away from pitch (-Z world)
    tiers: 2,
    hasRoof: true,
    skipCenterGap: 10.5
  });

  // South Stand (behind broadcast camera — pushed back & open-front so camera never clips!)
  buildStandSection({
    cx: 0,
    cz: PITCH_WIDTH / 2 + 30.0,
    span: PITCH_LENGTH + 22,
    depth: 11.0,
    rotY: 0,
    tiers: 1,
    hasRoof: false
  });

  // West Stand (behind Left Goal)
  buildStandSection({
    cx: -PITCH_LENGTH / 2 - 14.0,
    cz: 0,
    span: PITCH_WIDTH + 18,
    depth: 12.5,
    rotY: -Math.PI / 2,
    tiers: 2,
    hasRoof: true
  });

  // East Stand (behind Right Goal + Jumbotron)
  buildStandSection({
    cx: PITCH_LENGTH / 2 + 14.0,
    cz: 0,
    span: PITCH_WIDTH + 18,
    depth: 12.5,
    rotY: Math.PI / 2,
    tiers: 2,
    hasRoof: true
  });

  // ── 3D INSTANCED CROWD MESH ──
  const personGeo = new THREE.CylinderGeometry(0.24, 0.30, 0.92, 6);
  const personMat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.08 });
  const instancedCrowd = new THREE.InstancedMesh(personGeo, personMat, crowdPositions.length);
  const dummy = new THREE.Object3D();

  crowdPositions.forEach((info, idx) => {
    dummy.position.copy(info.pos);
    dummy.rotation.set(0, info.rotY, 0);
    dummy.scale.set(info.scale, info.scale, info.scale);
    dummy.updateMatrix();
    instancedCrowd.setMatrixAt(idx, dummy.matrix);
    instancedCrowd.setColorAt(idx, crowdColors[idx]);
  });
  instancedCrowd.instanceMatrix.needsUpdate = true;
  if (instancedCrowd.instanceColor) instancedCrowd.instanceColor.needsUpdate = true;

  scene.add(instancedCrowd);
  stadiumRuntime.crowdMesh = instancedCrowd;
  stadiumRuntime.crowdBaseTransforms = crowdPositions;
  stadiumRuntime.dummy = dummy;

  // Preserve compatibility reference (safely null so legacy points loop doesn't touch geometry)
  window.spectatorMesh = null;
  window.spectatorsOriginalY = [];

  // ── WAVING SUPPORTER FLAGS ON NORTH & GOAL ENDS ──
  const flagColors = [0xef4444, 0x3b82f6, 0xa3e635, 0xfacc15, 0xec4899, 0x38bdf8];
  for (let i = 0; i < 16; i++) {
    const isNorth = i < 8;
    const fx = isNorth ? (-46 + i * 13) : (i % 2 === 0 ? -PITCH_LENGTH / 2 - 15.5 : PITCH_LENGTH / 2 + 15.5);
    const fz = isNorth ? (-PITCH_WIDTH / 2 - 13.5) : (-24 + (i - 8) * 7.5);
    const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 6), darkMetalMat);
    fPole.position.set(fx, 4.4, fz);
    scene.add(fPole);

    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.3),
      new THREE.MeshBasicMaterial({ color: flagColors[i % flagColors.length], side: THREE.DoubleSide })
    );
    cloth.position.set(fx + 1.1, 5.4, fz);
    scene.add(cloth);
    stadiumRuntime.flagMeshes.push({ mesh: cloth, baseRot: cloth.rotation.y, phase: i * 0.9 });
  }

  // ── PRESS CAMERA FLASHES IN STANDS ──
  const flashCount = 48;
  const flashPos = new Float32Array(flashCount * 3);
  for (let i = 0; i < flashCount; i++) {
    const pick = crowdPositions[Math.floor(Math.random() * crowdPositions.length)];
    flashPos[i * 3] = pick ? pick.pos.x : 0;
    flashPos[i * 3 + 1] = pick ? pick.pos.y + 0.7 : 6;
    flashPos[i * 3 + 2] = pick ? pick.pos.z : -52;
  }
  const flashGeo = new THREE.BufferGeometry();
  flashGeo.setAttribute('position', new THREE.BufferAttribute(flashPos, 3));
  const flashMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 1.6,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const flashes = new THREE.Points(flashGeo, flashMat);
  scene.add(flashes);
  stadiumRuntime.flashPoints = flashes;

  // ── CENTER WALKOUT ILLUMINATED TUNNEL ARCH & CORRIDOR (NORTH TOUCHLINE) ──
  buildTunnelArch(scene, darkMetalMat);

  // ── TECHNICAL TEAM DUGOUTS (NORTH TOUCHLINE) ──
  buildDugouts(scene, darkMetalMat, roofGlassMat);

  // ── GIANT STADIUM JUMBOTRON SCOREBOARD (EAST END) ──
  buildJumbotron(scene, darkMetalMat);

  // ── EXTERIOR MATCHDAY BUS ARRIVAL PLAZA (NORTH EXTERIOR) ──
  buildExteriorArrivalPlaza(scene, concreteMat, darkMetalMat);
}

function buildTunnelArch(scene, darkMetalMat) {
  const tunnelGroup = new THREE.Group();
  tunnelGroup.position.set(0, 0, -PITCH_WIDTH / 2 - 6.0);

  // Side walls leading out toward touchline
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.4 });
  [-3.8, 3.8].forEach(wx => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.8, 13.0), wallMat);
    wall.position.set(wx, 1.9, -4.0);
    wall.castShadow = true;
    tunnelGroup.add(wall);
  });

  // Glowing tunnel ceiling arch
  const roof = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.45, 13.0), darkMetalMat);
  roof.position.set(0, 4.0, -4.0);
  tunnelGroup.add(roof);

  // Illuminated matchday arch portal
  const archFrame = new THREE.Mesh(
    new THREE.TorusGeometry(3.8, 0.32, 10, 28, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xa3e635 })
  );
  archFrame.position.set(0, 1.2, 2.3);
  tunnelGroup.add(archFrame);

  // Matchday Header Sign over Tunnel
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 96;
  const sctx = signCanvas.getContext('2d');
  sctx.fillStyle = '#071124';
  sctx.fillRect(0, 0, 512, 96);
  sctx.strokeStyle = '#a3e635';
  sctx.lineWidth = 6;
  sctx.strokeRect(4, 4, 504, 88);
  sctx.fillStyle = '#ffffff';
  sctx.font = '900 34px Orbitron, Arial, sans-serif';
  sctx.textAlign = 'center';
  sctx.fillText('MATCHDAY WALKOUT', 256, 60);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.35),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signCanvas) })
  );
  sign.position.set(0, 5.4, 2.5);
  tunnelGroup.add(sign);

  // Emerald carpet runner leading to pitch
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 15.0),
    new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.75 })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.03, -2.5);
  tunnelGroup.add(carpet);

  // Tunnel warm spotlight
  const tunnelLight = new THREE.PointLight(0xa3e635, 1.8, 22);
  tunnelLight.position.set(0, 3.6, 1.0);
  tunnelGroup.add(tunnelLight);

  scene.add(tunnelGroup);
}

function buildDugouts(scene, darkMetalMat, roofGlassMat) {
  [-15, 15].forEach((dx, idx) => {
    const dug = new THREE.Group();
    dug.position.set(dx, 0, -PITCH_WIDTH / 2 - 4.2);

    const base = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.35, 2.6), darkMetalMat);
    base.position.y = 0.18;
    dug.add(base);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.14, 2.5), roofGlassMat);
    canopy.position.set(0, 2.55, 0);
    canopy.rotation.x = 0.15;
    dug.add(canopy);

    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.4, 0.14), roofGlassMat);
    backPanel.position.set(0, 1.35, -1.2);
    dug.add(backPanel);

    const seatMat = new THREE.MeshStandardMaterial({
      color: idx === 0 ? 0xdc2626 : 0x2563eb,
      roughness: 0.55
    });
    for (let s = -3; s <= 3; s++) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.65), seatMat);
      seat.position.set(s * 1.05, 0.75, -0.45);
      dug.add(seat);
    }

    scene.add(dug);
  });
}

function buildJumbotron(scene, darkMetalMat) {
  const jGroup = new THREE.Group();
  jGroup.position.set(PITCH_LENGTH / 2 + 19.5, 23.5, 0);
  jGroup.rotation.y = -Math.PI / 2;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(24, 9.5, 1.2), darkMetalMat);
  jGroup.add(frame);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);

  stadiumRuntime.jumbotronCanvas = canvas;
  stadiumRuntime.jumbotronCtx = ctx;
  stadiumRuntime.jumbotronTex = tex;

  updateStadiumScoreboard('HOME', 'AWAY', 0, 0, 'MATCHDAY');

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(22.6, 8.2),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  screen.position.z = 0.66;
  jGroup.add(screen);

  // Support pillars
  [-8.5, 8.5].forEach(px => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 10, 8), darkMetalMat);
    leg.position.set(px, -8.5, 0);
    jGroup.add(leg);
  });

  scene.add(jGroup);
}

export function updateStadiumScoreboard(homeName = 'HOME', awayName = 'AWAY', homeScore = 0, awayScore = 0, clockStr = '00:00') {
  const ctx = stadiumRuntime.jumbotronCtx;
  const tex = stadiumRuntime.jumbotronTex;
  if (!ctx || !tex) return;

  const key = `${homeName}|${awayName}|${homeScore}|${awayScore}|${clockStr}`;
  if (key === stadiumRuntime.lastScoreboardKey) return;
  stadiumRuntime.lastScoreboardKey = key;

  ctx.fillStyle = '#040918';
  ctx.fillRect(0, 0, 512, 192);

  // Subtle top bar accent
  const topGrad = ctx.createLinearGradient(0, 0, 512, 0);
  topGrad.addColorStop(0, '#ef4444');
  topGrad.addColorStop(0.5, '#a3e635');
  topGrad.addColorStop(1, '#3b82f6');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 512, 8);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`FOOTBALL LEGENDS STADIUM • ${clockStr}`, 256, 38);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(homeName).slice(0, 12).toUpperCase(), 28, 108);

  ctx.textAlign = 'right';
  ctx.fillText(String(awayName).slice(0, 12).toUpperCase(), 484, 108);

  // Center score pill
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(198, 72, 116, 62);
  ctx.strokeStyle = '#a3e635';
  ctx.lineWidth = 3;
  ctx.strokeRect(198, 72, 116, 62);

  ctx.fillStyle = '#a3e635';
  ctx.font = '900 42px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${homeScore} - ${awayScore}`, 256, 118);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillText('LIVE BROADCAST FEED', 256, 168);

  tex.needsUpdate = true;
}

function buildExteriorArrivalPlaza(scene, concreteMat, darkMetalMat) {
  const plazaGroup = new THREE.Group();
  plazaGroup.position.set(0, 0, -90);

  // Illuminated asphalt arrival road running East-West outside North Stand
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 26),
    new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.62, metalness: 0.18 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.02;
  road.receiveShadow = true;
  plazaGroup.add(road);

  // White lane dashed markings
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
  for (let x = -72; x <= 72; x += 9) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.35), lineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.04, 0);
    plazaGroup.add(dash);
  }

  // Red carpet & VIP Arrival Portico leading into Stadium Exterior Gate
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 14),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.05, 8);
  plazaGroup.add(carpet);

  const portico = new THREE.Mesh(new THREE.BoxGeometry(16, 0.45, 7), darkMetalMat);
  portico.position.set(0, 5.2, 8.5);
  plazaGroup.add(portico);

  const gateLight = new THREE.PointLight(0x38bdf8, 2.4, 34);
  gateLight.position.set(0, 6.2, 5.5);
  plazaGroup.add(gateLight);

  // Exterior glowing stadium facade ribs along back of North Stand
  const finMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let x = -54; x <= 54; x += 6) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 22, 1.4), darkMetalMat);
    fin.position.set(x, 11, 14.5);
    plazaGroup.add(fin);

    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 20, 0.25), finMat);
    glowStrip.position.set(x, 11, 13.7);
    plazaGroup.add(glowStrip);
  }

  // Bollards + warm street lamps along plaza
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  for (let x = -48; x <= 48; x += 12) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.5, 8), bollardMat);
    post.position.set(x, 2.75, -9.5);
    plazaGroup.add(post);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), bulbMat);
    bulb.position.set(x, 5.65, -9.5);
    plazaGroup.add(bulb);
  }

  scene.add(plazaGroup);
}

/* ─── TEAM BUS GENERATOR (for Bus Arrival Matchday Cutscene) ───────────────── */
export function createTeamBus(colorHex = '#dc2626', teamName = 'HOME CLUB') {
  const bus = new THREE.Group();
  const bodyColor = new THREE.Color(colorHex);

  const hullMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.45, roughness: 0.28 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x09111e, metalness: 0.9, roughness: 0.1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.35 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });

  // Main coach cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.75, 2.95), hullMat);
  cabin.position.y = 1.95;
  cabin.castShadow = true;
  bus.add(cabin);

  // Tinted wrap-around windows band
  const windows = new THREE.Mesh(new THREE.BoxGeometry(10.86, 1.08, 3.0), glassMat);
  windows.position.y = 2.42;
  bus.add(windows);

  // Side livery canvas banner
  const liveryCanvas = document.createElement('canvas');
  liveryCanvas.width = 512;
  liveryCanvas.height = 128;
  const lctx = liveryCanvas.getContext('2d');
  lctx.fillStyle = colorHex;
  lctx.fillRect(0, 0, 512, 128);
  lctx.fillStyle = 'rgba(0,0,0,0.45)';
  lctx.fillRect(0, 18, 512, 92);
  lctx.fillStyle = '#ffffff';
  lctx.font = '900 40px Orbitron, Arial, sans-serif';
  lctx.textAlign = 'center';
  lctx.fillText(String(teamName).slice(0, 14).toUpperCase(), 256, 72);
  lctx.fillStyle = '#a3e635';
  lctx.font = 'bold 20px Arial, sans-serif';
  lctx.fillText('OFFICIAL MATCHDAY COACH', 256, 102);

  const liveryTex = new THREE.CanvasTexture(liveryCanvas);
  const liveryMat = new THREE.MeshBasicMaterial({ map: liveryTex });
  [-1.49, 1.49].forEach(zSide => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.1), liveryMat);
    panel.position.set(0, 1.32, zSide);
    if (zSide < 0) panel.rotation.y = Math.PI;
    bus.add(panel);
  });

  // Lower skirt & bumper
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.5, 3.02), trimMat);
  bumper.position.y = 0.65;
  bus.add(bumper);

  // Glowing front destination board + Headlights (+X front)
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  [-1.05, 1.05].forEach(wz => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.45), headMat);
    hl.position.set(5.45, 0.95, wz);
    bus.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.42), tailMat);
    tl.position.set(-5.45, 1.0, wz);
    bus.add(tl);
  });

  // Actual headlight beam glow pointing +X
  const beamLight = new THREE.SpotLight(0xfef9c3, 2.5, 38, Math.PI / 5, 0.6);
  beamLight.position.set(5.5, 1.1, 0);
  const targetObj = new THREE.Object3D();
  targetObj.position.set(22, 0, 0);
  bus.add(targetObj);
  beamLight.target = targetObj;
  bus.add(beamLight);

  // 4 articulated wheels
  const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.42, 16);
  const rimGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.44, 12);
  bus.userData.wheels = [];
  [[-3.3, -1.42], [-3.3, 1.42], [3.3, -1.42], [3.3, 1.42]].forEach(([wx, wz]) => {
    const w = new THREE.Group();
    w.position.set(wx, 0.56, wz);
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = Math.PI / 2;
    w.add(tire, rim);
    bus.add(w);
    bus.userData.wheels.push(w);
  });

  return bus;
}

/* ─── CHAMPIONSHIP TROPHY PROP (for Full-Time Celebration) ─────────────────── */
export function createTrophyMesh() {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.92, roughness: 0.14 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.4, roughness: 0.5 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.5, 16), baseMat);
  plinth.position.y = 0.25;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.7, 14), goldMat);
  stem.position.y = 0.85;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.22, 0.85, 18), goldMat);
  cup.position.y = 1.55;
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.07, 8, 20), goldMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 1.98;
  g.add(plinth, stem, cup, crown);
  return g;
}

/* ─── GOAL NETS (direction-correct) ─────────────────────────────────────────── */
function addGoalNet(group, xDir, depth) {
  const lineMat = new THREE.LineBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.55 });
  const pts = [];
  const hS = 14, vS = 8, dS = 7;
  const nW = GOAL_WIDTH, nH = GOAL_HEIGHT;

  for (let i = 0; i <= hS; i++) {
    const z = -nW / 2 + (i / hS) * nW;
    pts.push(xDir * depth, 0, z, xDir * depth, nH, z);
  }
  for (let j = 0; j <= vS; j++) {
    const y = (j / vS) * nH;
    pts.push(xDir * depth, y, -nW / 2, xDir * depth, y, nW / 2);
  }
  for (let k = 0; k <= dS; k++) {
    const x = xDir * (k / dS) * depth;
    pts.push(x, 0, -nW / 2, x, nH, -nW / 2);
  }
  for (let j = 0; j <= vS; j++) {
    const y = (j / vS) * nH;
    pts.push(0, y, -nW / 2, xDir * depth, y, -nW / 2);
  }
  for (let k = 0; k <= dS; k++) {
    const x = xDir * (k / dS) * depth;
    pts.push(x, 0, nW / 2, x, nH, nW / 2);
  }
  for (let j = 0; j <= vS; j++) {
    const y = (j / vS) * nH;
    pts.push(0, y, nW / 2, xDir * depth, y, nW / 2);
  }
  for (let i = 0; i <= hS; i++) {
    const z = -nW / 2 + (i / hS) * nW;
    pts.push(0, nH, z, xDir * depth, nH, z);
  }
  for (let k = 0; k <= dS; k++) {
    const x = xDir * (k / dS) * depth;
    pts.push(x, nH, -nW / 2, x, nH, nW / 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const netMesh = new THREE.LineSegments(geo, lineMat);
  if (!window.footballGoalNets) window.footballGoalNets = [];
  window.footballGoalNets.push({ mesh: netMesh, side: xDir, ripple: 0 });
  group.add(netMesh);
}

window.triggerGoalNetRipple = function(side) {
  if (!window.footballGoalNets) return;
  window.footballGoalNets.forEach(n => {
    if (n.side === side) n.ripple = 1.0;
  });
};

export function createGoalPost(scene, xPos) {
  const goalGroup = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.14, metalness: 0.45 });
  const postR = 0.18;
  const netDepth = 2.8;
  const xDir = xPos < 0 ? -1 : 1;

  const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, GOAL_HEIGHT, 18), postMat);
  leftPost.position.set(0, GOAL_HEIGHT / 2, -GOAL_WIDTH / 2);
  leftPost.castShadow = true;
  goalGroup.add(leftPost);

  const rightPost = leftPost.clone();
  rightPost.position.set(0, GOAL_HEIGHT / 2, GOAL_WIDTH / 2);
  goalGroup.add(rightPost);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, GOAL_WIDTH + 0.36, 18), postMat);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0, GOAL_HEIGHT, 0);
  bar.castShadow = true;
  goalGroup.add(bar);

  const addBackSupport = (zOff) => {
    const sup = new THREE.Mesh(new THREE.CylinderGeometry(postR * 0.6, postR * 0.6, GOAL_HEIGHT, 8), postMat);
    sup.position.set(xDir * netDepth, GOAL_HEIGHT / 2, zOff);
    sup.castShadow = true;
    goalGroup.add(sup);
  };
  addBackSupport(-GOAL_WIDTH / 2);
  addBackSupport(GOAL_WIDTH / 2);

  const backBar = new THREE.Mesh(new THREE.CylinderGeometry(postR * 0.6, postR * 0.6, GOAL_WIDTH + 0.36, 18), postMat);
  backBar.rotation.x = Math.PI / 2;
  backBar.position.set(xDir * netDepth, GOAL_HEIGHT, 0);
  goalGroup.add(backBar);

  const diagBar = (zOff) => {
    const start = new THREE.Vector3(0, GOAL_HEIGHT, zOff);
    const end = new THREE.Vector3(xDir * netDepth, GOAL_HEIGHT, zOff);
    const len = end.clone().sub(start).length();
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(postR * 0.5, postR * 0.5, len, 8), postMat);
    mesh.position.copy(mid);
    mesh.rotation.z = Math.PI / 2;
    goalGroup.add(mesh);
  };
  diagBar(-GOAL_WIDTH / 2);
  diagBar(GOAL_WIDTH / 2);

  addGoalNet(goalGroup, xDir, netDepth);

  goalGroup.position.set(xPos, 0, 0);
  scene.add(goalGroup);
  return goalGroup;
}

/* ─── CORNER FLAGS ──────────────────────────────────────────────────────────── */
function addCornerFlags(scene) {
  const corners = [
    [-PITCH_LENGTH / 2, -PITCH_WIDTH / 2],
    [-PITCH_LENGTH / 2, PITCH_WIDTH / 2],
    [PITCH_LENGTH / 2, -PITCH_WIDTH / 2],
    [PITCH_LENGTH / 2, PITCH_WIDTH / 2],
  ];

  const poleMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const flagColors = [0xef4444, 0x3b82f6, 0xfacc15, 0xa3e635];

  corners.forEach(([cx, cz], i) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 8), poleMat);
    pole.position.set(cx, 1.5, cz);
    scene.add(pole);

    const flagMat = new THREE.MeshBasicMaterial({ color: flagColors[i], side: THREE.DoubleSide });
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.48), flagMat);
    flag.position.set(cx + (cx < 0 ? 0.35 : -0.35), 2.85, cz);
    scene.add(flag);
    stadiumRuntime.flagMeshes.push({ mesh: flag, baseRot: 0, phase: i * 1.4 });
  });
}

/* ─── LED ADVERTISING BOARDS ────────────────────────────────────────────────── */
function addAdvertisingBoards(scene) {
  const boardH = 1.05;
  const boardThk = 0.14;

  const makeBoard = (w, x, z, rotY, color1 = 0x0ea5e9, color2 = 0xa3e635) => {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x090e1a, metalness: 0.6, roughness: 0.4 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, boardH + 0.14, boardThk + 0.05), frameMat);
    frame.position.set(x, boardH / 2, z);
    frame.rotation.y = rotY;
    scene.add(frame);

    const ledCanvas = document.createElement('canvas');
    ledCanvas.width = 512;
    ledCanvas.height = 64;
    const ctx = ledCanvas.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 512, 0);
    grd.addColorStop(0, '#' + color1.toString(16).padStart(6, '0'));
    grd.addColorStop(0.5, '#0f172a');
    grd.addColorStop(1, '#' + color2.toString(16).padStart(6, '0'));
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('FOOTBALL LEGENDS  •  WORLD SERIES', 256, 41);
    const ledTex = new THREE.CanvasTexture(ledCanvas);

    const ledMat = new THREE.MeshBasicMaterial({ map: ledTex });
    const led = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, boardH, boardThk), ledMat);
    led.position.set(x, boardH / 2, z);
    led.rotation.y = rotY;
    scene.add(led);
  };

  const segments = 5;
  const segLen = PITCH_LENGTH / segments;

  for (let i = 0; i < segments; i++) {
    const xPos = -PITCH_LENGTH / 2 + segLen * i + segLen / 2;
    // Leave gap on center north segment for the Walkout Tunnel Arch!
    if (i !== 2) {
      makeBoard(segLen - 0.6, xPos, -PITCH_WIDTH / 2 - 1.2, 0, 0x0ea5e9, 0xa3e635);
    }
    makeBoard(segLen - 0.6, xPos, PITCH_WIDTH / 2 + 1.2, Math.PI, 0x2563eb, 0x22c55e);
  }
}

/* ─── VFX ─────────────────────────────────────────────────────────────────── */
export function spawnGrassPuff(pos) {
  if (!gameState.scene) return;
  const count = 12;
  const mat = new THREE.MeshBasicMaterial({ color: 0x4d7c0f, transparent: true, opacity: 0.8 });
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + Math.random() * 0.12), mat.clone());
    mesh.position.set(pos.x + (Math.random() - 0.5) * 0.5, 0.1, pos.z + (Math.random() - 0.5) * 0.5);
    const vel = new THREE.Vector3((Math.random() - 0.5) * 4, 2.5 + Math.random() * 3, (Math.random() - 0.5) * 4);
    gameState.scene.add(mesh);
    particles.push({ mesh, vel, type: 'grass', life: 0.6 });
  }
}

export function spawnKickFlash(pos) {
  if (!gameState.scene) return;
  const count = 15;
  const mat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 });
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), mat.clone());
    mesh.position.copy(pos);
    const vel = new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
    gameState.scene.add(mesh);
    particles.push({ mesh, vel, type: 'spark', life: 0.35 });
  }
}

export function spawnPyroBurst(origin) {
  if (!gameState.scene) return;
  const count = 28;
  const colors = [0xfacc15, 0xa3e635, 0xf97316, 0x38bdf8];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: colors[Math.floor(Math.random() * colors.length)],
      transparent: true,
      opacity: 0.95
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), mat);
    mesh.position.copy(origin);
    const vel = new THREE.Vector3(
      (Math.random() - 0.5) * 3.8,
      7.5 + Math.random() * 6.5,
      (Math.random() - 0.5) * 3.8
    );
    gameState.scene.add(mesh);
    particles.push({ mesh, vel, type: 'pyro', life: 0.9 });
  }
}

export function spawnConfetti() {
  if (!gameState.scene) return;
  const count = 180;
  const colors = [0xfacc15, 0x3b82f6, 0xef4444, 0x10b981, 0xec4899, 0xa3e635];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: colors[Math.floor(Math.random() * colors.length)] });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.24), mat);
    mesh.position.set((Math.random() - 0.5) * 38, 12 + Math.random() * 15, (Math.random() - 0.5) * 36);
    const vel = new THREE.Vector3((Math.random() - 0.5) * 5, -3 - Math.random() * 4, (Math.random() - 0.5) * 5);
    gameState.scene.add(mesh);
    confetti.push({ mesh, vel, rotSpeed: Math.random() * 6, life: 3.6 });
  }
}

export function updateVFXParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      gameState.scene.remove(p.mesh);
      particles.splice(i, 1);
    } else {
      p.vel.y -= 9.81 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const maxLife = p.type === 'pyro' ? 0.9 : p.type === 'grass' ? 0.6 : 0.35;
      p.mesh.material.opacity = Math.max(0, p.life / maxLife);
    }
  }

  for (let i = confetti.length - 1; i >= 0; i--) {
    const c = confetti[i];
    c.life -= dt;
    if (c.life <= 0) {
      gameState.scene.remove(c.mesh);
      confetti.splice(i, 1);
    } else {
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.rotSpeed * dt;
      c.mesh.rotation.y += c.rotSpeed * dt;
    }
  }
}

/* ─── STADIUM ATMOSPHERE TICK (CROWD WAVE, FLAGS, FLASHES) ──────────────────── */
export function updateStadiumAtmosphere(time, dt, intensity = 1.0) {
  stadiumRuntime.crowdTime += dt * intensity;

  // Gentle waving supporter & corner flags
  stadiumRuntime.flagMeshes.forEach(f => {
    f.mesh.rotation.y = f.baseRot + Math.sin(time * 5.2 + f.phase) * 0.38;
    f.mesh.rotation.z = Math.cos(time * 3.8 + f.phase) * 0.10;
  });

  // Twinkling press camera flashes in stands
  if (stadiumRuntime.flashPoints && stadiumRuntime.flashPoints.material) {
    const pulse = 0.25 + 0.65 * Math.max(0, Math.sin(time * 13.7) * Math.cos(time * 7.3));
    stadiumRuntime.flashPoints.material.opacity = Math.min(0.95, pulse * (0.6 + intensity * 0.45));
  }

  // Subtle animated 3D crowd wave / jump on excited moments
  const cm = stadiumRuntime.crowdMesh;
  if (cm && stadiumRuntime.dummy) {
    const list = stadiumRuntime.crowdBaseTransforms;
    const step = intensity > 1.5 ? 1 : 3; // Update subset per frame at calm times for max FPS
    const offset = Math.floor(time * 60) % step;
    const dummy = stadiumRuntime.dummy;
    const amp = intensity > 1.5 ? 0.55 : 0.14;
    const freq = intensity > 1.5 ? 11.0 : 4.2;

    for (let i = offset; i < list.length; i += step) {
      const info = list[i];
      const jump = Math.max(0, Math.sin(time * freq + info.phase)) * amp;
      dummy.position.set(info.pos.x, info.pos.y + jump, info.pos.z);
      dummy.rotation.set(0, info.rotY, Math.sin(time * 3.5 + info.phase) * 0.08);
      dummy.scale.set(info.scale, info.scale, info.scale);
      dummy.updateMatrix();
      cm.setMatrixAt(i, dummy.matrix);
    }
    cm.instanceMatrix.needsUpdate = true;
  }
}

/* ─── TURF BUMP MAP ────────────────────────────────────────────────────────── */
function createTurfBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(256, 256);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const v = 90 + Math.floor(Math.random() * 140);
    imgData.data[i] = v;
    imgData.data[i + 1] = v;
    imgData.data[i + 2] = v;
    imgData.data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 24);
  return tex;
}

/* ─── VOLUMETRIC FLOODLIGHT PYLONS ─────────────────────────────────────────── */
function createFloodlightTowers(scene) {
  const floodlightPositions = [
    [-PITCH_LENGTH / 2 - 11, 34, -PITCH_WIDTH / 2 - 14],
    [PITCH_LENGTH / 2 + 11, 34, -PITCH_WIDTH / 2 - 14],
    [-PITCH_LENGTH / 2 - 11, 34, PITCH_WIDTH / 2 + 14],
    [PITCH_LENGTH / 2 + 11, 34, PITCH_WIDTH / 2 + 14],
  ];

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.055,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  floodlightPositions.forEach(([x, y, z], idx) => {
    // 2 primary hero spots cast shadows for crisp players/ball without tanking frame rate
    const spot = new THREE.SpotLight(0xe0f2fe, idx < 2 ? 2.1 : 1.55, 220, Math.PI / 3.4, 0.58);
    spot.position.set(x, y, z);
    if (idx < 2) {
      spot.castShadow = true;
      spot.shadow.mapSize.width = 1024;
      spot.shadow.mapSize.height = 1024;
      spot.shadow.bias = -0.0008;
    }
    scene.add(spot);

    // Tall tapered steel pylon
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, y, 8), poleMat);
    pole.position.set(x, y / 2, z);
    scene.add(pole);

    // Angled LED floodlight rack facing center pitch
    const rack = new THREE.Group();
    rack.position.set(x, y + 0.6, z);
    rack.lookAt(0, 0, 0);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 0.45), poleMat);
    const leds = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.85, 0.5), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    rack.add(frame, leds);
    scene.add(rack);

    // Subtle volumetric light cone toward center pitch
    const beamLen = 58;
    const beam = new THREE.Mesh(new THREE.ConeGeometry(16, beamLen, 16, 1, true), coneMat);
    const dirToCenter = new THREE.Vector3(-x, -y, -z).normalize();
    beam.position.set(x, y, z).addScaledVector(dirToCenter, beamLen * 0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirToCenter.clone().negate());
    scene.add(beam);
  });
}

/* ─── ENGINE INIT ────────────────────────────────────────────────────────────── */
export function initEngine3D() {
  if (window.__footballEngineInitialized && gameState.renderer) return;
  window.__footballEngineInitialized = true;

  const container = document.getElementById('canvas-container');
  if (container) container.innerHTML = '';

  gameState.scene = new THREE.Scene();
  gameState.scene.background = new THREE.Color(0x040914);
  gameState.scene.fog = new THREE.FogExp2(0x040914, 0.0028);

  gameState.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 1200);
  gameState.camera.position.set(0, 36, 48);

  gameState.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  gameState.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  gameState.renderer.setSize(window.innerWidth, window.innerHeight);
  gameState.renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;';
  gameState.renderer.shadowMap.enabled = true;
  gameState.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  gameState.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  gameState.renderer.toneMappingExposure = 1.15;
  if (container) container.appendChild(gameState.renderer.domElement);

  // Night Sky Dome + PMREM Environment Reflection Map
  createAtmosphereAndEnv(gameState.scene, gameState.renderer);

  gameState.orbitControls = new THREE.OrbitControls(gameState.camera, gameState.renderer.domElement);
  gameState.orbitControls.enableDamping = true;
  gameState.orbitControls.dampingFactor = 0.05;
  gameState.orbitControls.maxPolarAngle = Math.PI / 2.05;
  gameState.orbitControls.enabled = false;

  // Broadcast 3-point stadium lighting
  const ambientLight = new THREE.AmbientLight(0xcbe2ff, 0.42);
  gameState.scene.add(ambientLight);

  const hemi = new THREE.HemisphereLight(0x5275a8, 0x0f2614, 0.55);
  gameState.scene.add(hemi);

  const keyDir = new THREE.DirectionalLight(0xeef6ff, 0.55);
  keyDir.position.set(-40, 65, -35);
  gameState.scene.add(keyDir);

  window.__fbLights = { ambientLight, hemi, keyDir };
  window.__fbCustomStadiumGroup = new THREE.Group();
  gameState.scene.add(window.__fbCustomStadiumGroup);

  createFloodlightTowers(gameState.scene);

  // Pitch floor with subtle dew specular sheen
  const pitchGeo = new THREE.PlaneGeometry(PITCH_LENGTH + 12, PITCH_WIDTH + 12, 1, 1);
  const pitchTexture = createStripePitchTexture();
  pitchTexture.wrapS = THREE.RepeatWrapping;
  pitchTexture.wrapT = THREE.RepeatWrapping;
  pitchTexture.repeat.set(1, 1);
  const pitchMaterial = new THREE.MeshStandardMaterial({
    map: pitchTexture,
    bumpMap: createTurfBumpTexture(),
    bumpScale: 0.035,
    roughness: 0.68,
    metalness: 0.06
  });
  const pitchFloor = new THREE.Mesh(pitchGeo, pitchMaterial);
  pitchFloor.rotation.x = -Math.PI / 2;
  pitchFloor.receiveShadow = true;
  gameState.scene.add(pitchFloor);

  // UEFA-style deep slate/emerald synthetic surround apron
  const apronGeo = new THREE.PlaneGeometry(PITCH_LENGTH + 26, PITCH_WIDTH + 22, 1, 1);
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x0b2239, roughness: 0.78, metalness: 0.08 });
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.025;
  apron.receiveShadow = true;
  gameState.scene.add(apron);

  // Outer complex ground
  const surroundGeo = new THREE.PlaneGeometry(PITCH_LENGTH + 240, PITCH_WIDTH + 220, 1, 1);
  const surroundMat = new THREE.MeshStandardMaterial({ color: 0x060b14, roughness: 0.92 });
  const surround = new THREE.Mesh(surroundGeo, surroundMat);
  surround.rotation.x = -Math.PI / 2;
  surround.position.y = -0.06;
  surround.receiveShadow = true;
  gameState.scene.add(surround);

  createGoalPost(gameState.scene, -PITCH_LENGTH / 2);
  createGoalPost(gameState.scene, PITCH_LENGTH / 2);
  addCornerFlags(gameState.scene);
  addAdvertisingBoards(gameState.scene);
  createSpectators(gameState.scene);

  // Match Ball (crisp Telstar-style panels + PBR leather gloss)
  const ballGeo = new THREE.SphereGeometry(gameState.ballRadius, 24, 24);
  const canvasBall = document.createElement('canvas');
  canvasBall.width = 256;
  canvasBall.height = 256;
  const cbCtx = canvasBall.getContext('2d');
  cbCtx.fillStyle = '#f8fafc';
  cbCtx.fillRect(0, 0, 256, 256);
  const patchPositions = [[128, 128], [128, 62], [184, 96], [184, 160], [128, 194], [72, 160], [72, 96]];
  cbCtx.fillStyle = '#0f172a';
  patchPositions.slice(0, 4).forEach(([px, py]) => {
    cbCtx.beginPath();
    cbCtx.arc(px, py, 24, 0, Math.PI * 2);
    cbCtx.fill();
  });
  cbCtx.strokeStyle = '#a3e635';
  cbCtx.lineWidth = 4;
  cbCtx.beginPath();
  cbCtx.arc(128, 128, 42, 0, Math.PI * 2);
  cbCtx.stroke();

  const ballTex = new THREE.CanvasTexture(canvasBall);
  const ballMat = new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.22, metalness: 0.12 });
  gameState.ballMesh = new THREE.Mesh(ballGeo, ballMat);
  gameState.ballMesh.position.set(0, gameState.ballRadius, 0);
  gameState.ballMesh.castShadow = true;
  gameState.scene.add(gameState.ballMesh);

  // Dynamic ball ground contact shadow
  const bShadow = new THREE.Mesh(
    new THREE.CircleGeometry(gameState.ballRadius * 1.15, 16),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false })
  );
  bShadow.rotation.x = -Math.PI / 2;
  bShadow.position.set(0, 0.025, 0);
  window.footballBallShadow = bShadow;
  gameState.scene.add(bShadow);

  // Ball trail
  const trailMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, linewidth: 3 });
  const maxTrailPoints = 25;
  const trailPositions = new Float32Array(maxTrailPoints * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  window.ballTrailLine = new THREE.Line(trailGeo, trailMat);
  window.ballTrailPoints = [];
  gameState.scene.add(window.ballTrailLine);

  window.addEventListener('resize', () => {
    gameState.camera.aspect = window.innerWidth / window.innerHeight;
    gameState.camera.updateProjectionMatrix();
    gameState.renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

/* ─── SANTIAGO BERNABÉU & STADIUM/LIGHTING SWITCHER ────────────────────────── */
export function buildSantiagoBernabeu(group) {
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.24 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.35, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  const ledAccentMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // 1. Metallic wraparound outer louver shell (6 sculpted silver bands wrapping 360 deg)
  for (let b = 0; b < 6; b++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(68 + b * 0.6, 0.85, 8, 64), shellMat);
    band.rotation.x = Math.PI / 2;
    band.scale.set(1.22, 0.96, 1);
    band.position.y = 4.5 + b * 3.8;
    group.add(band);
  }
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(70.5, 0.35, 6, 64), ledAccentMat);
  ledRing.rotation.x = Math.PI / 2;
  ledRing.scale.set(1.22, 0.96, 1);
  ledRing.position.y = 14.2;
  group.add(ledRing);

  // 2. Steep royal-blue & white multi-tier upper stands
  const tierBlue = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.72 });
  const tierWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
  [
    { x: 0, z: -43, w: 120, ry: 0 },
    { x: 0, z: 43, w: 120, ry: Math.PI },
    { x: -64, z: 0, w: 80, ry: Math.PI / 2 },
    { x: 64, z: 0, w: 80, ry: -Math.PI / 2 }
  ].forEach(s => {
    const upper = new THREE.Mesh(new THREE.BoxGeometry(s.w, 12, 10), tierBlue);
    upper.position.set(s.x, 19, s.z);
    upper.rotation.y = s.ry;
    group.add(upper);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(s.w, 1.2, 0.6), tierWhite);
    fascia.position.set(s.x * 0.92, 13.5, s.z * 0.92);
    fascia.rotation.y = s.ry;
    group.add(fascia);
  });

  // 3. Retractable roof trusses + outer cantilevered roof canopy
  const roofRing = new THREE.Mesh(new THREE.RingGeometry(42, 76, 64), roofMat);
  roofRing.rotation.x = -Math.PI / 2;
  roofRing.scale.set(1.25, 0.95, 1);
  roofRing.position.y = 29;
  group.add(roofRing);

  // Retractable roof cross-trusses
  [-36, -12, 12, 36].forEach(tx => {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 102), darkSteelMat);
    truss.position.set(tx, 29.6, 0);
    group.add(truss);
  });

  // 4. 360-degree suspended halo scoreboard
  const halo = new THREE.Mesh(new THREE.TorusGeometry(16, 1.2, 8, 40), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 26.5;
  group.add(halo);
  const haloScreen = new THREE.Mesh(new THREE.TorusGeometry(15.2, 0.6, 8, 40), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  haloScreen.rotation.x = Math.PI / 2;
  haloScreen.position.y = 26.5;
  group.add(haloScreen);
}

window.setFootballStadium = function (stadiumId = 'default', lighting = 'night') {
  if (!gameState.scene || !window.__fbCustomStadiumGroup) return;
  const g = window.__fbCustomStadiumGroup;
  while (g.children.length) g.remove(g.children[0]);

  if (stadiumId === 'bernabeu') {
    buildSantiagoBernabeu(g);
  }

  const lights = window.__fbLights;
  if (lights) {
    if (lighting === 'day') {
      gameState.scene.background = new THREE.Color(0x60a5fa);
      gameState.scene.fog = new THREE.FogExp2(0x93c5fd, 0.0016);
      lights.ambientLight.intensity = 0.72;
      lights.hemi.intensity = 0.85;
      lights.keyDir.color.setHex(0xfff7ed);
      lights.keyDir.intensity = 1.25;
    } else {
      gameState.scene.background = new THREE.Color(0x040914);
      gameState.scene.fog = new THREE.FogExp2(0x040914, 0.0028);
      lights.ambientLight.intensity = 0.42;
      lights.hemi.intensity = 0.55;
      lights.keyDir.color.setHex(0xeef6ff);
      lights.keyDir.intensity = 0.55;
    }
  }
};
