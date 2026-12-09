/**
 * Football Legends - Articulated Player Agent Class, Athletic Character Rig & Multi-Movement Kinematics
 */

import { gameState, TEAMS, TEAM_DATA } from './state.js';
import { AudioSynth } from './audio.js';
import { spawnGrassPuff } from './stadium.js';

export function createJerseyTexture(colorHex, number, isGoalkeeper = false, teamType = 'player') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (teamType === 'referee') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 256, 20);
    ctx.fillRect(108, 20, 40, 236);
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  // Base jersey color
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle fabric gradient & collar trim
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.14)');
  grad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  if (isGoalkeeper) {
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(0, 0, 256, 36);
    ctx.fillRect(0, 132, 256, 24);
  } else {
    // Sleek vertical athletic chest & back panel stripe
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(104, 0, 48, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(0, 0, 256, 10);
  }

  // Crisp player numbers
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 4;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Back number
  ctx.font = '900 94px "Orbitron", Arial, sans-serif';
  ctx.strokeText(number.toString(), 190, 128);
  ctx.fillText(number.toString(), 190, 128);

  // Front crest badge + chest number
  ctx.font = '900 38px "Orbitron", Arial, sans-serif';
  ctx.fillText(number.toString(), 64, 92);

  return new THREE.CanvasTexture(canvas);
}

const SKIN_TONES = [0xf6cfb2, 0xe8b48a, 0xc98a5b, 0x8d5524, 0xf1c29b];
const HAIR_COLORS = [0x1c140d, 0x3b2614, 0x0f172a, 0x7c4a1d, 0x111827];

export class PlayerAgent {
  constructor(team, number, initialPos, isGoalkeeper = false) {
    this.team = team;
    this.number = number;
    this.isGoalkeeper = isGoalkeeper;

    this.speed = 11.5;
    this.sprintSpeed = 18.5;
    this.tackleCooldown = 0;
    this.isTackling = false;
    this.tackleTime = 0;
    this.kickCooldown = 0;

    // Stamina System
    this.stamina = 100;
    this.maxStamina = 100;
    this.staminaRecovery = 6.0;
    this.staminaDrainSprint = 15.0;
    this.staminaDrainDribble = 5.0;
    this.staminaDrainTackle = 10.0;

    // Action & Locomotion States
    this.isDribbling = false;
    this.isStumbling = false;
    this.stumbleTime = 0;
    this.stumbleDuration = 0.8;
    this.isHoldingBall = false;
    this.holdBallTime = 0;
    this.yellowCards = 0;
    this.isRedCarded = false;
    this.isFallen = false;
    this.fallTime = 0;

    // Extended multi-movement animation states
    this.isKicking = false;
    this.kickAnimTime = 0;
    this.kickPowerScale = 1.0;
    this.kickStyle = 'shot'; // 'shot' | 'pass'
    this.isHeading = false;
    this.headerTime = 0;
    this.isDiving = false;
    this.diveTime = 0;
    this.diveDir = 1;
    this.celebrateMode = null; // 'slide' | 'arms' | 'fist' | 'handshake' | null
    this.celebrateTimer = 0;

    this.velocity = new THREE.Vector3();
    this.facingDir = new THREE.Vector3(0, 0, 1);
    this.animTime = 0;
    this.scanPhase = Math.random() * Math.PI * 2;

    // Root Group & Ground Contact Shadow
    this.group = new THREE.Group();
    const shadowGeo = new THREE.CircleGeometry(0.68, 16);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.36, depthWrite: false });
    this.groundShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.groundShadow.rotation.x = -Math.PI / 2;
    this.groundShadow.position.y = 0.03;
    this.group.add(this.groundShadow);

    // Resolve team colors safely (even before match setup during lobby!)
    let baseColorHex = '#1e293b';
    let secColorVal = 0xfacc15;
    if (team !== 'referee') {
      const teamCfg = team === TEAMS.RED
        ? (TEAM_DATA[gameState.userTeamName] || { colorHex: '#dc2626', secondary: 0xf8fafc })
        : (TEAM_DATA[gameState.oppTeamName] || { colorHex: '#2563eb', secondary: 0xf8fafc });
      baseColorHex = isGoalkeeper ? '#10b981' : teamCfg.colorHex;
      secColorVal = isGoalkeeper ? 0x064e3b : teamCfg.secondary;
    }

    const skinColor = SKIN_TONES[Math.abs(number) % SKIN_TONES.length];
    const hairColor = HAIR_COLORS[Math.abs(number * 3) % HAIR_COLORS.length];

    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
    const socksPantsMat = new THREE.MeshStandardMaterial({ color: secColorVal, roughness: 0.52 });
    const sockMat = new THREE.MeshStandardMaterial({ color: isGoalkeeper ? 0x065f46 : (team === 'referee' ? 0x0f172a : 0xf8fafc), roughness: 0.48 });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: isGoalkeeper ? 0xfacc15 : (number % 4 === 0 ? 0xf97316 : (number % 3 === 0 ? 0x38bdf8 : 0x18181b)),
      roughness: 0.28,
      metalness: 0.22
    });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.32 });

    // 1. Pelvis / Shorts Bridge
    this.shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.31, 0.30, 16), socksPantsMat);
    this.shorts.scale.set(1.08, 1.0, 0.78);
    this.shorts.position.y = 1.02;
    this.shorts.castShadow = true;
    this.group.add(this.shorts);

    // 2. Articulated Upper Body Pivot
    const jerseyTex = createJerseyTexture(baseColorHex, this.number, this.isGoalkeeper, team === 'referee' ? 'referee' : 'player');
    const bodyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.44, metalness: 0.04 });
    this.torso = new THREE.Group();
    this.torso.position.set(0, 1.12, 0);

    const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.29, 0.80, 16), bodyMat);
    chestMesh.scale.set(1.14, 1.0, 0.74);
    chestMesh.position.y = 0.43;
    chestMesh.castShadow = true;
    chestMesh.receiveShadow = true;
    this.torso.add(chestMesh);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 12), skinMat);
    neck.position.y = 0.86;
    this.torso.add(neck);

    // 3. Head, Hair Variation & Optional Headband
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 1.05;
    this.head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
    this.head.scale.set(0.92, 1.08, 0.98);
    this.head.castShadow = true;
    this.headGroup.add(this.head);

    const hairGeo = new THREE.SphereGeometry(0.252, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.58);
    this.hair = new THREE.Mesh(hairGeo, hairMat);
    this.hair.position.set(0, 0.04, -0.02);
    this.hair.rotation.x = -0.14;
    this.hair.castShadow = true;
    this.headGroup.add(this.hair);

    // Distinct styling (e.g. captain headband on #10 / every 5th player)
    if (team !== 'referee' && (number === 10 || number % 5 === 0)) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.23, 0.024, 6, 18),
        new THREE.MeshBasicMaterial({ color: team === TEAMS.RED ? 0xfacc15 : 0x38bdf8 })
      );
      band.rotation.x = Math.PI / 2 - 0.15;
      band.position.y = 0.08;
      this.headGroup.add(band);
    }

    this.torso.add(this.headGroup);

    // 4. Articulated Arms (+ Captain Armband or Referee Card Prop)
    const buildArm = (side) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.45, 0.77, 0);

      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), bodyMat);
      shoulder.castShadow = true;
      armGroup.add(shoulder);

      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 6, 10), bodyMat);
      upperArm.position.y = -0.18;
      upperArm.castShadow = true;
      armGroup.add(upperArm);

      if (side === -1 && team !== 'referee' && number === 10) {
        const armband = new THREE.Mesh(
          new THREE.CylinderGeometry(0.108, 0.108, 0.10, 12),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 })
        );
        armband.position.y = -0.22;
        armGroup.add(armband);
      }

      const elbowGroup = new THREE.Group();
      elbowGroup.position.y = -0.36;

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), this.isGoalkeeper ? bodyMat : skinMat);
      elbowGroup.add(elbow);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.26, 6, 10), this.isGoalkeeper ? bodyMat : skinMat);
      forearm.position.y = -0.18;
      forearm.castShadow = true;
      elbowGroup.add(forearm);

      const handGeo = this.isGoalkeeper ? new THREE.BoxGeometry(0.14, 0.16, 0.11) : new THREE.SphereGeometry(0.10, 10, 10);
      const hand = new THREE.Mesh(handGeo, this.isGoalkeeper ? gloveMat : skinMat);
      hand.position.y = -0.36;
      elbowGroup.add(hand);

      // Referee held warning/dismissal card on right hand
      if (side === 1 && team === 'referee') {
        const card = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.26, 0.025),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 })
        );
        card.position.set(0, -0.44, 0.06);
        card.visible = false;
        this.refCardMesh = card;
        elbowGroup.add(card);
      }

      armGroup.add(elbowGroup);
      return { armGroup, elbowGroup };
    };

    const lArm = buildArm(-1);
    const rArm = buildArm(1);
    this.leftArm = lArm.armGroup;
    this.leftElbow = lArm.elbowGroup;
    this.rightArm = rArm.armGroup;
    this.rightElbow = rArm.elbowGroup;
    this.torso.add(this.leftArm, this.rightArm);
    this.group.add(this.torso);

    // 5. Articulated Legs (Hip -> Thigh -> Knee -> Shin/Sock -> Cleat)
    const buildLeg = (offsetX) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(offsetX, 0.96, 0);

      const hip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), socksPantsMat);
      legGroup.add(hip);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.30, 6, 12), socksPantsMat);
      thigh.position.y = -0.22;
      thigh.castShadow = true;
      legGroup.add(thigh);

      const kneeGroup = new THREE.Group();
      kneeGroup.position.y = -0.45;

      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), skinMat);
      kneeGroup.add(knee);

      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.30, 6, 12), sockMat);
      calf.position.y = -0.21;
      calf.castShadow = true;
      kneeGroup.add(calf);

      // Molded boot + heel counter
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.36), shoeMat);
      shoe.position.set(0, -0.45, 0.08);
      shoe.castShadow = true;
      kneeGroup.add(shoe);

      legGroup.add(kneeGroup);
      return { legGroup, kneeGroup };
    };

    const lLeg = buildLeg(0.20);
    const rLeg = buildLeg(-0.20);
    this.leftLeg = lLeg.legGroup;
    this.leftKnee = lLeg.kneeGroup;
    this.rightLeg = rLeg.legGroup;
    this.rightKnee = rLeg.kneeGroup;
    this.group.add(this.leftLeg, this.rightLeg);

    // Active selector cone
    const chevronGeo = new THREE.ConeGeometry(0.28, 0.52, 4);
    const chevronMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    this.chevron = new THREE.Mesh(chevronGeo, chevronMat);
    this.chevron.rotation.x = Math.PI;
    this.chevron.position.set(0, 2.98, 0);
    this.chevron.visible = false;
    this.group.add(this.chevron);

    this.group.scale.set(0.76, 0.76, 0.76);
    this.group.position.copy(initialPos);
    gameState.scene.add(this.group);
  }

  setCardType(type) {
    if (!this.refCardMesh) return;
    if (!type) {
      this.refCardMesh.visible = false;
    } else {
      this.refCardMesh.material.color.setHex(type === 'red' ? 0xef4444 : 0xfacc15);
      this.refCardMesh.visible = true;
    }
  }

  update(dt, isUserControlled) {
    this.chevron.visible = isUserControlled;

    if (this.tackleCooldown > 0) this.tackleCooldown -= dt;
    if (this.kickCooldown > 0) this.kickCooldown -= dt;

    // 1. Goalkeeper horizontal diving save animation
    if (this.isDiving) {
      this.diveTime += dt;
      if (this.diveTime >= 0.72) {
        this.isDiving = false;
        this.diveTime = 0;
        this.group.rotation.z = 0;
        this.group.position.y = 0;
      } else {
        const arc = Math.sin((this.diveTime / 0.72) * Math.PI);
        this.group.rotation.z = this.diveDir * arc * 1.28;
        this.group.position.y = arc * 0.62;
        this.leftArm.rotation.set(-2.65 * arc, 0, 0.35);
        this.rightArm.rotation.set(-2.65 * arc, 0, -0.35);
        if (this.leftElbow) this.leftElbow.rotation.x = -0.15;
        if (this.rightElbow) this.rightElbow.rotation.x = -0.15;
        this.leftLeg.rotation.x = 0.25 * arc;
        this.rightLeg.rotation.x = -0.35 * arc;
        if (this.rightKnee) this.rightKnee.rotation.x = 0.65 * arc;
        return;
      }
    }

    // 2. Aerial Header Jump Animation
    if (this.isHeading) {
      this.headerTime += dt * 2.5;
      if (this.headerTime >= 1.0) {
        this.isHeading = false;
        this.headerTime = 0;
        this.group.position.y = 0;
        this.headGroup.rotation.x = 0;
      } else {
        const p = this.headerTime;
        const arc = Math.sin(p * Math.PI);
        this.group.position.y = arc * 1.15;
        if (p < 0.45) {
          const w = p / 0.45;
          this.torso.rotation.x = -0.28 * w;
          this.headGroup.rotation.x = -0.35 * w;
        } else {
          const snap = (p - 0.45) / 0.55;
          this.torso.rotation.x = THREE.MathUtils.lerp(-0.28, 0.34, Math.min(1, snap * 1.6));
          this.headGroup.rotation.x = THREE.MathUtils.lerp(-0.35, 0.42, Math.min(1, snap * 1.8));
        }
        this.leftLeg.rotation.x = 0.32 * arc;
        this.rightLeg.rotation.x = -0.28 * arc;
        if (this.leftKnee) this.leftKnee.rotation.x = 0.65 * arc;
        if (this.rightKnee) this.rightKnee.rotation.x = 0.65 * arc;
        this.leftArm.rotation.set(-0.5 * arc, 0, 0.6 * arc);
        this.rightArm.rotation.set(-0.5 * arc, 0, -0.6 * arc);
        return;
      }
    }

    // 3. Dedicated Celebration Modes (Knee Slide, Jump / Fist Pump, Handshake)
    if (this.celebrateMode) {
      this.celebrateTimer += dt;
      const t = this.celebrateTimer;
      if (this.celebrateMode === 'slide') {
        // Dramatic FIFA-style Knee Slide across the turf!
        this.group.position.y = 0;
        this.torso.position.y = 0.62;
        this.shorts.position.y = 0.52;
        this.leftLeg.position.y = 0.48;
        this.rightLeg.position.y = 0.48;
        this.torso.rotation.x = -0.32;
        this.torso.rotation.z = Math.sin(t * 6) * 0.06;
        this.leftLeg.rotation.x = -0.25;
        this.rightLeg.rotation.x = -0.25;
        if (this.leftKnee) this.leftKnee.rotation.x = 1.48;
        if (this.rightKnee) this.rightKnee.rotation.x = 1.48;
        this.leftArm.rotation.set(-0.4, 0, 1.35 + Math.sin(t * 7) * 0.15);
        this.rightArm.rotation.set(-0.4, 0, -1.35 - Math.sin(t * 7) * 0.15);
        if (this.leftElbow) this.leftElbow.rotation.x = -0.25;
        if (this.rightElbow) this.rightElbow.rotation.x = -0.25;
        return;
      } else if (this.celebrateMode === 'arms' || this.celebrateMode === 'fist') {
        // Restore lowered hip height in case transitioning from slide
        this.torso.position.y = 1.12;
        this.shorts.position.y = 1.02;
        this.leftLeg.position.y = 0.96;
        this.rightLeg.position.y = 0.96;
        const bounce = Math.abs(Math.sin(t * 6.5));
        this.group.position.y = bounce * 0.65;
        this.leftArm.rotation.set(Math.sin(t * 8) * 0.25, 0, Math.PI - 0.35);
        this.rightArm.rotation.set(-Math.sin(t * 8) * 0.25, 0, -Math.PI + 0.35);
        if (this.leftElbow) this.leftElbow.rotation.x = this.celebrateMode === 'fist' ? -0.9 : -0.25;
        if (this.rightElbow) this.rightElbow.rotation.x = this.celebrateMode === 'fist' ? -0.9 : -0.25;
        this.leftLeg.rotation.x = -0.22 * bounce;
        this.rightLeg.rotation.x = 0.22 * bounce;
        if (this.leftKnee) this.leftKnee.rotation.x = 0.45 * bounce;
        if (this.rightKnee) this.rightKnee.rotation.x = 0.45 * bounce;
        this.torso.rotation.x = -0.08 * bounce;
        return;
      } else if (this.celebrateMode === 'handshake') {
        this.rightArm.rotation.set(-0.95 + Math.sin(t * 9) * 0.14, 0, -0.15);
        if (this.rightElbow) this.rightElbow.rotation.x = -0.55;
        this.leftArm.rotation.set(0.08, 0, 0.14);
        this.headGroup.rotation.x = Math.sin(t * 4) * 0.08;
        return;
      }
    } else {
      // Ensure standard anatomical heights when not knee-sliding
      this.shorts.position.y = 1.02;
      this.leftLeg.position.y = 0.96;
      this.rightLeg.position.y = 0.96;
    }

    // 4. Fallen flat animation (Fouled)
    if (this.isFallen) {
      this.fallTime -= dt;
      if (this.fallTime <= 0) {
        this.isFallen = false;
        this.fallTime = 0;
      }
      this.group.rotation.x = THREE.MathUtils.lerp(this.group.rotation.x, -Math.PI / 2.0, 0.12);
      this.torso.rotation.set(0, 0, 0);
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
      if (this.leftKnee) this.leftKnee.rotation.x = 0.2;
      if (this.rightKnee) this.rightKnee.rotation.x = 0.2;
      this.leftArm.rotation.set(0, 0, 0.25);
      this.rightArm.rotation.set(0, 0, -0.25);
      return;
    } else {
      this.group.rotation.x = THREE.MathUtils.lerp(this.group.rotation.x, 0, 0.25);
      this.group.rotation.z = THREE.MathUtils.lerp(this.group.rotation.z, 0, 0.25);
    }

    // 5. Stumble balance loss state
    if (this.isStumbling) {
      this.stumbleTime -= dt;
      if (this.stumbleTime <= 0) {
        this.isStumbling = false;
        this.stumbleTime = 0;
      }
      this.torso.rotation.z = 0.35;
      this.torso.rotation.x = 0.22;
      this.leftLeg.rotation.x = 0.55;
      this.rightLeg.rotation.x = -0.55;
      if (this.leftKnee) this.leftKnee.rotation.x = 0.5;
      if (this.rightKnee) this.rightKnee.rotation.x = 0.6;
      this.leftArm.rotation.x = 0.7;
      this.rightArm.rotation.x = -0.7;
      return;
    } else {
      this.torso.rotation.z = THREE.MathUtils.lerp(this.torso.rotation.z, 0, 0.2);
    }

    // 6. Slide Tackle Animation + Lunge Propulsion
    if (this.isTackling) {
      this.tackleTime += dt;
      if (this.tackleTime > 0.48) {
        this.isTackling = false;
        this.tackleTime = 0;
        this.hasAttemptedTackleHit = false;
        this.torso.position.y = 1.12;
      } else {
        const tNorm = Math.min(1, this.tackleTime / 0.48);
        const p = Math.sin(tNorm * Math.PI);
        if (this.tackleDir && tNorm < 0.72) {
          const slideSpeed = 16.5 * (1 - tNorm / 0.78);
          this.group.position.addScaledVector(this.tackleDir, slideSpeed * dt);
        }
        this.torso.position.y = 1.12 - 0.35 * p;
        this.torso.rotation.x = -0.52 * p;
        this.torso.rotation.z = 0.22 * p;
        this.leftLeg.rotation.x = -1.25 * p;
        if (this.leftKnee) this.leftKnee.rotation.x = 0.1 * p;
        this.rightLeg.rotation.x = 0.25 * p;
        if (this.rightKnee) this.rightKnee.rotation.x = 1.15 * p;
        this.leftArm.rotation.set(-0.7 * p, 0, 0.5 * p);
        this.rightArm.rotation.set(0.6 * p, 0, -0.5 * p);
        return;
      }
    }

    const speed = this.velocity.length();

    // Stamina calculation
    const isSprinting = speed > this.speed + 1.0;
    if (isSprinting) {
      this.stamina = Math.max(0, this.stamina - this.staminaDrainSprint * dt);
    } else if (this.isDribbling) {
      this.stamina = Math.max(0, this.stamina - this.staminaDrainDribble * dt);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaRecovery * dt);
    }

    // 7. Active Pass / Power Shot Wind-Up & Follow-Through
    if (this.isKicking) {
      const rate = this.kickStyle === 'pass' ? 5.8 : 4.4;
      this.kickAnimTime += dt * rate;
      if (this.kickAnimTime >= 1.0) {
        this.isKicking = false;
        this.kickAnimTime = 0;
      } else {
        const k = this.kickAnimTime;
        const kickAmp = this.kickStyle === 'pass' ? 0.62 : this.kickPowerScale;
        if (k < 0.35) {
          const w = k / 0.35;
          this.rightLeg.rotation.x = THREE.MathUtils.lerp(0, 0.65 * kickAmp, w);
          if (this.rightKnee) this.rightKnee.rotation.x = THREE.MathUtils.lerp(0.2, 1.15 * kickAmp, w);
          this.leftLeg.rotation.x = -0.25 * w;
          if (this.leftKnee) this.leftKnee.rotation.x = 0.35 * w;
          this.torso.rotation.y = (this.kickStyle === 'pass' ? -0.20 : -0.38) * w;
          this.leftArm.rotation.set(-0.5 * w, 0, 0.45 * w);
        } else {
          const f = (k - 0.35) / 0.65;
          const arc = Math.sin(f * Math.PI);
          this.rightLeg.rotation.x = THREE.MathUtils.lerp(0.65 * kickAmp, -1.18 * kickAmp, Math.min(1, f * 1.45));
          if (this.rightKnee) this.rightKnee.rotation.x = THREE.MathUtils.lerp(1.15, 0.12, Math.min(1, f * 1.5));
          this.torso.rotation.x = (this.kickStyle === 'pass' ? 0.12 : 0.26) * arc;
          this.torso.rotation.y = THREE.MathUtils.lerp(-0.35, 0.48 * kickAmp, Math.min(1, f * 1.3));
          this.leftArm.rotation.set(-0.72 * arc, 0, 0.58 * arc);
          this.rightArm.rotation.set(0.55 * arc, 0, -0.35 * arc);
        }
        return;
      }
    }

    // 8. Articulated Walk / Jog / Close-Control Dribble / Full Sprint / GK Ready / Idle
    if (speed > 0.2) {
      const freqMult = this.isDribbling ? 1.18 : 0.9;
      this.animTime += speed * dt * freqMult;
      const w = this.animTime;

      const isWalk = speed < 4.5;
      const strideAmp = this.isDribbling
        ? 0.48
        : isWalk
          ? 0.34
          : Math.min(0.92, 0.38 + (speed / this.sprintSpeed) * 0.54);

      this.leftLeg.rotation.x = Math.sin(w) * strideAmp;
      this.rightLeg.rotation.x = -Math.sin(w) * strideAmp;

      const kneePeak = this.isDribbling ? 0.72 : (isWalk ? 0.42 : 1.05);
      if (this.leftKnee) this.leftKnee.rotation.x = Math.max(0.06, Math.sin(w + Math.PI * 0.6) * kneePeak);
      if (this.rightKnee) this.rightKnee.rotation.x = Math.max(0.06, Math.sin(w - Math.PI * 0.4) * kneePeak);

      const armSwing = isWalk ? 0.32 : (this.isDribbling ? 0.55 : 0.72);
      const shieldOut = this.isDribbling ? 0.32 : 0.14;
      this.leftArm.rotation.set(-Math.sin(w) * armSwing, 0, shieldOut);
      this.rightArm.rotation.set(Math.sin(w) * armSwing, 0, -shieldOut);

      const elbowBend = isWalk ? -0.38 : (isSprinting ? -1.05 : -0.82);
      if (this.leftElbow) this.leftElbow.rotation.x = elbowBend - Math.max(0, -Math.sin(w)) * 0.32;
      if (this.rightElbow) this.rightElbow.rotation.x = elbowBend - Math.max(0, Math.sin(w)) * 0.32;

      const targetLean = this.isDribbling
        ? 0.24
        : (isWalk ? 0.04 : 0.10 + (speed / this.sprintSpeed) * 0.18);
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, targetLean, 0.22);
      this.torso.rotation.y = THREE.MathUtils.lerp(this.torso.rotation.y, Math.sin(w) * (this.isDribbling ? 0.14 : 0.08), 0.22);
      this.torso.position.y = (this.isDribbling ? 1.06 : 1.12) + Math.abs(Math.sin(w)) * (isWalk ? 0.025 : 0.055);
      this.headGroup.rotation.y = THREE.MathUtils.lerp(this.headGroup.rotation.y, 0, 0.15);
    } else if (this.isGoalkeeper) {
      // Goalkeeper Athletic Ready Crouch (weight-shifting bounce & wide hands)
      const now = performance.now() * 0.004;
      const bounce = Math.sin(now) * 0.03;
      this.torso.position.y = 1.03 + bounce;
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, 0.28, 0.18);
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, -0.22, 0.18);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0.22, 0.18);
      if (this.leftKnee) this.leftKnee.rotation.x = THREE.MathUtils.lerp(this.leftKnee.rotation.x, 0.45, 0.18);
      if (this.rightKnee) this.rightKnee.rotation.x = THREE.MathUtils.lerp(this.rightKnee.rotation.x, 0.45, 0.18);
      this.leftArm.rotation.set(-0.65, 0, 0.55);
      this.rightArm.rotation.set(-0.65, 0, -0.55);
      if (this.leftElbow) this.leftElbow.rotation.x = -0.85;
      if (this.rightElbow) this.rightElbow.rotation.x = -0.85;
      this.headGroup.rotation.y = Math.sin(now * 0.7) * 0.15;
    } else {
      // Relaxed Athletic Breathing Stance + Subtle Head Scan
      this.animTime = 0;
      const now = performance.now() * 0.003 + this.number;
      const breathe = Math.sin(now) * 0.018;
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, -0.08, 0.18);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0.06, 0.18);
      if (this.leftKnee) this.leftKnee.rotation.x = THREE.MathUtils.lerp(this.leftKnee.rotation.x, 0.18, 0.18);
      if (this.rightKnee) this.rightKnee.rotation.x = THREE.MathUtils.lerp(this.rightKnee.rotation.x, 0.16, 0.18);

      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, 0.06 + breathe, 0.18);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -0.06 - breathe, 0.18);
      this.leftArm.rotation.z = 0.13;
      this.rightArm.rotation.z = -0.13;
      if (this.leftElbow) this.leftElbow.rotation.x = -0.35;
      if (this.rightElbow) this.rightElbow.rotation.x = -0.35;

      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, 0.05 + breathe, 0.18);
      this.torso.rotation.y = THREE.MathUtils.lerp(this.torso.rotation.y, 0, 0.18);
      this.torso.position.y = 1.12;
      this.headGroup.rotation.y = Math.sin(now * 0.55 + this.scanPhase) * 0.16;
    }
  }

  triggerKick(power = 1.0) {
    this.kickStyle = 'shot';
    this.isKicking = true;
    this.kickAnimTime = 0;
    this.kickPowerScale = Math.max(0.65, Math.min(1.28, power));
  }

  triggerPass() {
    this.kickStyle = 'pass';
    this.isKicking = true;
    this.kickAnimTime = 0;
    this.kickPowerScale = 0.72;
  }

  triggerHeader() {
    this.isHeading = true;
    this.headerTime = 0;
  }

  triggerCelebration(mode = 'arms') {
    this.celebrateMode = mode;
    this.celebrateTimer = 0;
  }

  stopCelebration() {
    this.celebrateMode = null;
    this.celebrateTimer = 0;
    this.group.position.y = 0;
  }

  triggerDive(dirSign = 1) {
    this.isDiving = true;
    this.diveTime = 0;
    this.diveDir = dirSign >= 0 ? 1 : -1;
  }

  triggerTackle(lungeDir = null) {
    if (this.isTackling || this.isFallen) return;
    this.isTackling = true;
    this.tackleTime = 0;
    this.hasAttemptedTackleHit = false;
    this.tackleCooldown = 1.15;
    if (lungeDir && lungeDir.lengthSq() > 0.01) {
      this.tackleDir = lungeDir.clone().setY(0).normalize();
      this.facingDir.copy(this.tackleDir);
      this.group.rotation.y = Math.atan2(this.tackleDir.x, this.tackleDir.z);
    } else {
      this.tackleDir = this.facingDir ? this.facingDir.clone().setY(0).normalize() : new THREE.Vector3(0, 0, 1);
    }
    this.stamina = Math.max(0, this.stamina - this.staminaDrainTackle);
    if (typeof AudioSynth.playTackle === 'function') AudioSynth.playTackle();
    else AudioSynth.playKick();
    spawnGrassPuff(this.group.position);
    if (typeof window.triggerFootballHaptic === 'function') {
      window.triggerFootballHaptic(90, 0.45, 0.35, 45);
    }
  }

  triggerStumble() {
    this.isStumbling = true;
    this.stumbleTime = this.stumbleDuration;
  }
}
