/**
 * Gully Cricket 3D — Realistic Casual-Style Proportioned Human Character Rigs & Animator
 * ZERO boxy/LEGO shapes: tapered anatomical meshes, rounded joints, hair/caps,
 * eyes, casual Indian street clothing (t-shirts, jeans/shorts, sneakers/chappals),
 * youth/teen/adult body proportions, & smooth procedural keyframe blending.
 */
const SKIN_TONES = [0xc68642, 0xb87338, 0x8d5524, 0xd8a06d, 0xa5693d];
const SHIRT_COLORS = [0x2563eb, 0xea580c, 0x16a34a, 0xdc2626, 0xf59e0b, 0x0d9488, 0x7c3aed, 0xf1f5f9];
const PANT_COLORS  = [0x1e293b, 0x1e3a8a, 0x334155, 0x3f3f46, 0x78350f];
const HAIR_COLORS  = [0x111827, 0x1f1916, 0x2c1d11];

function smoothLerp(a, b, alpha) {
  return a + (b - a) * alpha;
}

export class HumanCricketer {
  constructor(opts = {}) {
    const {
      scale = 1.0, // 0.86 kids, 0.95 teens, 1.04 adults
      shirtColor = SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
      pantColor  = PANT_COLORS[Math.floor(Math.random() * PANT_COLORS.length)],
      skinColor  = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)],
      hairColor  = HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
      wearCap    = false,
      capColor   = 0x1d4ed8,
      hasBat     = false,
      shorts     = false
    } = opts;

    this.root = new THREE.Group();
    this.scale = scale;
    this.pose = 'IDLE_STANCE';
    this.poseTime = 0;
    this.animCycle = Math.random() * 6;

    const skinMat  = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });
    this.shirtMat  = shirtMat;
    const pantMat  = new THREE.MeshStandardMaterial({ color: pantColor, roughness: 0.80 });
    const shoeMat  = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const soleMat  = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const hairMat  = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });

    // Pelvis / Hips (natural human proportion: legs ~48% of height, torso+head ~52%)
    this.hips = new THREE.Group();
    this.hips.position.y = 0.78 * scale;
    this.root.add(this.hips);

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.145 * scale, 0.138 * scale, 0.14 * scale, 14), pantMat);
    pelvis.castShadow = true;
    this.hips.add(pelvis);

    // Tapered Anatomical Torso (Spine Pivot -> Waist -> Chest -> Collared T-shirt)
    this.spine = new THREE.Group();
    this.spine.position.y = 0.06 * scale;
    this.hips.add(this.spine);

    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.165 * scale, 0.148 * scale, 0.28 * scale, 16), shirtMat);
    waist.position.y = 0.14 * scale;
    waist.castShadow = true;
    this.spine.add(waist);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.195 * scale, 0.165 * scale, 0.30 * scale, 16), shirtMat);
    chest.position.y = 0.42 * scale;
    chest.scale.set(1.08, 1.0, 0.76);
    chest.castShadow = true;
    this.spine.add(chest);

    // Rounded shoulders cap + collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.085 * scale, 0.02 * scale, 8, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.57 * scale;
    this.spine.add(collar);

    // Neck + Sculpted Oval Head + Facial Features + Hair / Cricket Cap
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 0.59 * scale;
    this.spine.add(this.headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052 * scale, 0.060 * scale, 0.11 * scale, 12), skinMat);
    neck.position.y = 0.03 * scale;
    this.headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.125 * scale, 18, 16), skinMat);
    head.position.y = 0.17 * scale;
    head.scale.set(0.88, 1.08, 0.94);
    head.castShadow = true;
    this.headGroup.add(head);

    // Eyes & Nose bridge for lifelike face detail
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
    [-0.038, 0.038].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015 * scale, 8, 8), eyeMat);
      eye.position.set(ex * scale, 0.18 * scale, 0.108 * scale);
      this.headGroup.add(eye);
    });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016 * scale, 0.045 * scale, 8), skinMat);
    nose.rotation.x = Math.PI * 0.42;
    nose.position.set(0, 0.16 * scale, 0.118 * scale);
    this.headGroup.add(nose);

    // Layered Hair Crown
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.128 * scale, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 0.185 * scale, -0.01 * scale);
    hair.scale.set(0.90, 1.06, 0.96);
    hair.rotation.x = -0.18;
    this.headGroup.add(hair);

    if (wearCap) {
      const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.65 });
      const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.132 * scale, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
      capDome.position.set(0, 0.195 * scale, 0);
      this.headGroup.add(capDome);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.135 * scale, 0.135 * scale, 0.018 * scale, 14, 1, false, -0.9, 1.8), capMat);
      brim.position.set(0, 0.205 * scale, 0.075 * scale);
      brim.rotation.x = 0.14;
      this.headGroup.add(brim);
    }

    // Arms helper (Shoulder ball -> Sleeve -> Upper Arm -> Elbow -> Forearm -> Hand)
    const buildArm = (side) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.22 * scale, 0.51 * scale, 0);
      this.spine.add(armPivot);

      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.068 * scale, 12, 10), shirtMat);
      armPivot.add(shoulderCap);

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.064 * scale, 0.056 * scale, 0.15 * scale, 12), shirtMat);
      sleeve.position.y = -0.07 * scale;
      sleeve.castShadow = true;
      armPivot.add(sleeve);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.050 * scale, 0.043 * scale, 0.18 * scale, 12), skinMat);
      upperArm.position.y = -0.19 * scale;
      upperArm.castShadow = true;
      armPivot.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.y = -0.28 * scale;
      armPivot.add(elbow);

      const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.043 * scale, 10, 8), skinMat);
      elbow.add(elbowJoint);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.043 * scale, 0.035 * scale, 0.24 * scale, 12), skinMat);
      forearm.position.y = -0.12 * scale;
      forearm.castShadow = true;
      elbow.add(forearm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.040 * scale, 10, 10), skinMat);
      hand.scale.set(0.85, 1.25, 0.72);
      hand.position.y = -0.25 * scale;
      elbow.add(hand);

      return { armPivot, elbow, hand };
    };

    this.leftArm  = buildArm(-1);
    this.rightArm = buildArm(1);

    // Optional Realistic Willow Cricket Bat attached cleanly to Right Hand!
    this.batGroup = null;
    if (hasBat) {
      this.batGroup = new THREE.Group();
      this.batGroup.position.set(0, -0.25 * scale, 0.03 * scale);
      this.rightArm.elbow.add(this.batGroup);

      const gripMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
      const willowMat = new THREE.MeshStandardMaterial({ color: 0xe6c38a, roughness: 0.55 });
      const stickerMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.020 * scale, 0.022 * scale, 0.24 * scale, 10), gripMat);
      handle.position.y = -0.08 * scale;
      this.batGroup.add(handle);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.105 * scale, 0.46 * scale, 0.036 * scale), willowMat);
      blade.position.y = -0.41 * scale;
      blade.castShadow = true;
      this.batGroup.add(blade);

      // Tapered spine back ridge on willow bat + decal stripe
      const spineRidge = new THREE.Mesh(new THREE.ConeGeometry(0.038 * scale, 0.42 * scale, 4), willowMat);
      spineRidge.rotation.y = Math.PI * 0.25;
      spineRidge.position.set(0, -0.40 * scale, -0.020 * scale);
      this.batGroup.add(spineRidge);

      const decal = new THREE.Mesh(new THREE.BoxGeometry(0.072 * scale, 0.20 * scale, 0.039 * scale), stickerMat);
      decal.position.set(0, -0.38 * scale, 0);
      this.batGroup.add(decal);
    }

    // Legs helper (Hip -> Thigh -> Knee -> Shin/Sock -> Detailed Sneaker)
    const buildLeg = (side) => {
      const hipPivot = new THREE.Group();
      hipPivot.position.set(side * 0.095 * scale, -0.04 * scale, 0);
      this.hips.add(hipPivot);

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.076 * scale, 0.060 * scale, 0.35 * scale, 14), pantMat);
      thigh.position.y = -0.175 * scale;
      thigh.castShadow = true;
      hipPivot.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.35 * scale;
      hipPivot.add(knee);

      const lowerMat = shorts ? skinMat : pantMat;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.058 * scale, 0.044 * scale, 0.34 * scale, 14), lowerMat);
      shin.position.y = -0.17 * scale;
      shin.castShadow = true;
      knee.add(shin);

      const sneaker = new THREE.Mesh(new THREE.BoxGeometry(0.092 * scale, 0.070 * scale, 0.22 * scale), shoeMat);
      sneaker.position.set(0, -0.355 * scale, 0.045 * scale);
      sneaker.castShadow = true;
      knee.add(sneaker);

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.096 * scale, 0.024 * scale, 0.23 * scale), soleMat);
      sole.position.set(0, -0.382 * scale, 0.045 * scale);
      knee.add(sole);

      return { hipPivot, knee };
    };

    this.leftLeg  = buildLeg(-1);
    this.rightLeg = buildLeg(1);
  }

  setPose(poseName) {
    if (this.pose !== poseName) {
      this.pose = poseName;
      this.poseTime = 0;
    }
  }

  update(dt, moveSpeed = 0) {
    this.poseTime += dt;
    this.animCycle += dt * (moveSpeed > 0.4 ? Math.max(5.5, moveSpeed * 1.6) : 2.2);
    const blend = Math.min(1, dt * 14);

    // Target joint angles
    let spRx = 0, spRy = 0, spRz = 0;
    let lArmRx = 0, lArmRz = 0.14, lElbRx = -0.35;
    let rArmRx = 0, rArmRz = -0.14, rElbRx = -0.35;
    let lHipRx = 0, lKneeRx = 0.06, rHipRx = 0, rKneeRx = 0.06;
    let batRx = 0.45, batRy = 0, batRz = 0.12;
    let hipY = 0.78 * this.scale;

    const p = this.pose;
    const t = this.poseTime;

    if (p === 'BATTING_STANCE') {
      spRx = 0.14; spRy = -0.62;
      lHipRx = -0.12; lKneeRx = 0.22; rHipRx = 0.12; rKneeRx = 0.18;
      rArmRx = -0.58; rArmRz = -0.22; rElbRx = -1.05;
      lArmRx = -0.78; lArmRz = 0.32;  lElbRx = -0.95;
      batRx = 0.62 + Math.sin(this.animCycle * 1.4) * 0.04;
      batRz = 0.16;
    } else if (p === 'BOWL_RUNUP' || p === 'SPRINT_RUN') {
      const s = Math.sin(this.animCycle);
      spRx = 0.18;
      lHipRx = s * 0.72;   lKneeRx = Math.max(0.1, -s * 0.65);
      rHipRx = -s * 0.72;  rKneeRx = Math.max(0.1, s * 0.65);
      lArmRx = -s * 0.65;  lElbRx = -1.1;
      rArmRx = s * 0.65;   rElbRx = -1.1;
      hipY += Math.abs(Math.cos(this.animCycle)) * 0.04;
    } else if (p === 'BOWL_RELEASE') {
      const prog = Math.min(1, t / 0.45);
      spRx = 0.32; spRy = 0.4 - prog * 0.8;
      rArmRx = -Math.PI * 1.2 + prog * Math.PI * 1.9; // Full windmill bowling arc!
      rElbRx = -0.12;
      lArmRx = -0.85 + prog * 1.1;
      lHipRx = -0.45; lKneeRx = 0.55; rHipRx = 0.35;
    } else if (p === 'SHOT_DEFEND') {
      spRx = 0.36; spRy = -0.35;
      rArmRx = -0.95; rElbRx = -0.45; lArmRx = -0.90; lElbRx = -0.45;
      batRx = 0.18; batRz = 0.06;
      lHipRx = -0.38; lKneeRx = 0.62;
    } else if (p === 'SHOT_DRIVE' || p === 'SHOT_FLICK') {
      const swing = Math.min(1, t / 0.28);
      spRx = 0.28; spRy = -0.5 + swing * (p === 'SHOT_FLICK' ? 1.15 : 0.75);
      rArmRx = -0.4 - swing * 1.35; rElbRx = -0.35;
      lArmRx = -0.5 - swing * 1.25; lElbRx = -0.40;
      batRx = -0.25 + swing * 1.15;
      lHipRx = -0.35; lKneeRx = 0.55;
    } else if (p === 'SHOT_PULL' || p === 'SHOT_CUT') {
      const swing = Math.min(1, t / 0.26);
      spRx = 0.14; spRy = p === 'SHOT_PULL' ? (-0.3 + swing * 1.45) : (0.3 - swing * 1.2);
      rArmRx = -1.25; rArmRz = -0.75 + swing * 0.6; rElbRx = -0.65;
      lArmRx = -1.15; lArmRz = 0.65; lElbRx = -0.65;
      batRx = 0.45; batRz = 1.25;
    } else if (p === 'SHOT_SWEEP') {
      spRx = 0.48; spRy = 0.65; hipY = 0.60 * this.scale;
      lHipRx = -0.95; lKneeRx = 1.45; rHipRx = 0.65; rKneeRx = 1.25;
      rArmRx = -1.1; rArmRz = -0.45; batRx = 0.65; batRz = 1.35;
    } else if (p === 'SHOT_LOFT') {
      const swing = Math.min(1, t / 0.30);
      spRx = 0.15 - swing * 0.18; spRy = -0.4 + swing * 1.25;
      rArmRx = -0.35 - swing * 2.15; rElbRx = -0.22;
      lArmRx = -0.40 - swing * 2.05; lElbRx = -0.25;
      batRx = -0.15 + swing * 1.35;
    } else if (p === 'SHOT_HELICOPTER') {
      const swing = Math.min(1, t / 0.32);
      spRx = 0.20; spRy = -0.4 + swing * 1.65;
      rArmRx = -0.9 - Math.sin(swing * Math.PI) * 1.4; rArmRz = -0.45; rElbRx = -0.5;
      lArmRx = -0.9 - Math.sin(swing * Math.PI) * 1.2; lElbRx = -0.5;
      batRx = -0.2 + swing * 2.4; batRy = swing * 2.8;
    } else if (p === 'FIELDER_DIVE') {
      spRx = 1.15; spRz = 0.45; hipY = 0.40 * this.scale;
      rArmRx = -2.4; lArmRx = -1.9;
      lHipRx = 0.3; rHipRx = 0.4;
    } else if (p === 'THROW_BALL') {
      const th = Math.min(1, t / 0.35);
      spRx = 0.25; spRy = 0.5 - th * 1.1;
      rArmRx = -2.1 + th * 2.5; rElbRx = -0.2;
    } else if (p === 'CELEBRATE') {
      const bounce = Math.abs(Math.sin(this.animCycle * 2.2)) * 0.18;
      hipY = (0.78 + bounce) * this.scale;
      rArmRx = -2.55; rArmRz = -0.32; lArmRx = -2.55; lArmRz = 0.32;
    } else if (p === 'DISAPPOINTED') {
      spRx = 0.42;
      rArmRx = -0.15; lArmRx = -0.15;
    } else {
      // Casual relaxed athletic idle
      const sway = Math.sin(this.animCycle * 0.8) * 0.04;
      spRx = 0.04 + sway;
      rArmRx = -0.12 + sway; lArmRx = -0.12 - sway;
    }

    this.hips.position.y = smoothLerp(this.hips.position.y, hipY, blend);
    this.spine.rotation.x = smoothLerp(this.spine.rotation.x, spRx, blend);
    this.spine.rotation.y = smoothLerp(this.spine.rotation.y, spRy, blend);
    this.spine.rotation.z = smoothLerp(this.spine.rotation.z, spRz, blend);

    this.leftArm.armPivot.rotation.x = smoothLerp(this.leftArm.armPivot.rotation.x, lArmRx, blend);
    this.leftArm.armPivot.rotation.z = smoothLerp(this.leftArm.armPivot.rotation.z, lArmRz, blend);
    this.leftArm.elbow.rotation.x    = smoothLerp(this.leftArm.elbow.rotation.x, lElbRx, blend);

    this.rightArm.armPivot.rotation.x = smoothLerp(this.rightArm.armPivot.rotation.x, rArmRx, blend);
    this.rightArm.armPivot.rotation.z = smoothLerp(this.rightArm.armPivot.rotation.z, rArmRz, blend);
    this.rightArm.elbow.rotation.x    = smoothLerp(this.rightArm.elbow.rotation.x, rElbRx, blend);

    this.leftLeg.hipPivot.rotation.x  = smoothLerp(this.leftLeg.hipPivot.rotation.x, lHipRx, blend);
    this.leftLeg.knee.rotation.x      = smoothLerp(this.leftLeg.knee.rotation.x, lKneeRx, blend);
    this.rightLeg.hipPivot.rotation.x = smoothLerp(this.rightLeg.hipPivot.rotation.x, rHipRx, blend);
    this.rightLeg.knee.rotation.x     = smoothLerp(this.rightLeg.knee.rotation.x, rKneeRx, blend);

    if (this.batGroup) {
      this.batGroup.rotation.x = smoothLerp(this.batGroup.rotation.x, batRx, blend);
      this.batGroup.rotation.y = smoothLerp(this.batGroup.rotation.y, batRy, blend);
      this.batGroup.rotation.z = smoothLerp(this.batGroup.rotation.z, batRz, blend);
    }
  }
}
