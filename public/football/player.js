/**
 * Football Pro 2026 - Human Player Agent Class & Mesh Builder Module
 */

import { gameState, TEAMS, TEAM_DATA } from './state.js';
import { AudioSynth } from './audio.js';
import { spawnGrassPuff } from './stadium.js';

export function createJerseyTexture(colorHex, number, isGoalkeeper = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  
  // Base jersey color
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 128, 128);
  
  if (isGoalkeeper) {
    // Goalkeeper styling stripes
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(0, 0, 128, 26);
    ctx.fillRect(0, 70, 128, 14);
  } else {
    // Stripe detail
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(48, 0, 32, 128);
  }

  // Draw player numbers
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // Back number
  ctx.font = '900 52px "Orbitron", sans-serif';
  ctx.fillText(number.toString(), 96, 64);
  
  // Front number
  ctx.font = '900 20px "Orbitron", sans-serif';
  ctx.fillText(number.toString(), 32, 45);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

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
    
    // States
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
    
    this.velocity = new THREE.Vector3();
    this.facingDir = new THREE.Vector3(0, 0, 1);
    this.animTime = 0;

    // Root Group & Ground Contact Shadow
    this.group = new THREE.Group();
    const shadowGeo = new THREE.CircleGeometry(0.65, 16);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false });
    this.groundShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.groundShadow.rotation.x = -Math.PI / 2;
    this.groundShadow.position.y = 0.03;
    this.group.add(this.groundShadow);

    // Kick & Dive animation timers
    this.isKicking = false;
    this.kickAnimTime = 0;
    this.kickPowerScale = 1.0;
    this.isDiving = false;
    this.diveTime = 0;
    this.diveDir = 1;
    
    // Read Team colors
    let baseColorHex = "#1e293b";
    let secColorVal = 0xfacc15;
    if (team !== 'referee') {
      const teamCfg = team === TEAMS.RED ? TEAM_DATA[gameState.userTeamName] : TEAM_DATA[gameState.oppTeamName];
      baseColorHex = isGoalkeeper ? "#10b981" : teamCfg.colorHex;
      secColorVal = isGoalkeeper ? 0x064e3b : teamCfg.secondary;
    }

    // Materials
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.58 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1610, roughness: 0.85 });
    const socksPantsMat = new THREE.MeshStandardMaterial({ color: secColorVal, roughness: 0.55 });
    const sockMat = new THREE.MeshStandardMaterial({ color: isGoalkeeper ? 0x065f46 : 0xf8fafc, roughness: 0.5 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: isGoalkeeper ? 0xfacc15 : 0x18181b, roughness: 0.3, metalness: 0.15 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });

    // 1. Pelvis / Shorts Bridge (true hip height y = 0.96)
    this.shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.28, 16), socksPantsMat);
    this.shorts.scale.set(1.08, 1.0, 0.78);
    this.shorts.position.y = 1.02;
    this.shorts.castShadow = true;
    this.group.add(this.shorts);

    // 2. Articulated Upper Body Pivot (pivots at lower waist y = 1.12)
    const jerseyTex = createJerseyTexture(baseColorHex, this.number, this.isGoalkeeper);
    const bodyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.45 });
    this.torso = new THREE.Group();
    this.torso.position.set(0, 1.12, 0);

    const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.30, 0.78, 16), bodyMat);
    chestMesh.scale.set(1.12, 1.0, 0.74);
    chestMesh.position.y = 0.42;
    chestMesh.castShadow = true;
    chestMesh.receiveShadow = true;
    this.torso.add(chestMesh);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 12), skinMat);
    neck.position.y = 0.86;
    this.torso.add(neck);

    // 3. Head & Hair (attached to torso so head leans & turns with upper body)
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 1.04;
    this.head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
    this.head.scale.set(0.92, 1.08, 0.98);
    this.head.castShadow = true;
    this.headGroup.add(this.head);

    const hairGeo = new THREE.SphereGeometry(0.25, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
    this.hair = new THREE.Mesh(hairGeo, hairMat);
    this.hair.position.set(0, 0.04, -0.02);
    this.hair.rotation.x = -0.12;
    this.hair.castShadow = true;
    this.headGroup.add(this.hair);
    this.torso.add(this.headGroup);

    // 4. Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand/Glove)
    const buildArm = (side) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.44, 0.76, 0);

      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), bodyMat);
      shoulder.castShadow = true;
      armGroup.add(shoulder);

      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 6, 10), bodyMat);
      upperArm.position.y = -0.18;
      upperArm.castShadow = true;
      armGroup.add(upperArm);

      const elbowGroup = new THREE.Group();
      elbowGroup.position.y = -0.36;

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
      elbowGroup.add(elbow);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.26, 6, 10), this.isGoalkeeper ? bodyMat : skinMat);
      forearm.position.y = -0.18;
      forearm.castShadow = true;
      elbowGroup.add(forearm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), this.isGoalkeeper ? gloveMat : skinMat);
      hand.position.y = -0.36;
      elbowGroup.add(hand);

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

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.34), shoeMat);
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
    this.chevron.position.set(0, 2.95, 0);
    this.chevron.visible = false;
    this.group.add(this.chevron);

    this.group.scale.set(0.76, 0.76, 0.76);
    this.group.position.copy(initialPos);
    gameState.scene.add(this.group);
  }

  update(dt, isUserControlled) {
    this.chevron.visible = isUserControlled;
    
    if (this.tackleCooldown > 0) this.tackleCooldown -= dt;
    if (this.kickCooldown > 0) this.kickCooldown -= dt;

    // Goalkeeper horizontal diving save animation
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
        this.group.position.y = arc * 0.55;
        this.leftArm.rotation.set(-2.6 * arc, 0, 0.35);
        this.rightArm.rotation.set(-2.6 * arc, 0, -0.35);
        if (this.leftElbow) this.leftElbow.rotation.x = -0.15;
        if (this.rightElbow) this.rightElbow.rotation.x = -0.15;
        this.leftLeg.rotation.x = 0.25 * arc;
        this.rightLeg.rotation.x = -0.35 * arc;
        if (this.rightKnee) this.rightKnee.rotation.x = 0.65 * arc;
        return;
      }
    }

    // Fallen flat animation (Fouled)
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

    // Stumble balance loss state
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

    // Slide Tackle Animation (one leg extended, trailing knee bent, leaning back)
    if (this.isTackling) {
      this.tackleTime += dt;
      if (this.tackleTime > 0.45) {
        this.isTackling = false;
        this.tackleTime = 0;
      }
      const p = Math.sin(Math.min(1, this.tackleTime / 0.45) * Math.PI);
      this.torso.rotation.x = -0.45 * p;
      this.torso.rotation.z = 0.22 * p;
      this.leftLeg.rotation.x = -1.25 * p;
      if (this.leftKnee) this.leftKnee.rotation.x = 0.1 * p;
      this.rightLeg.rotation.x = 0.25 * p;
      if (this.rightKnee) this.rightKnee.rotation.x = 1.15 * p;
      this.leftArm.rotation.set(-0.7 * p, 0, 0.5 * p);
      this.rightArm.rotation.set(0.6 * p, 0, -0.5 * p);
      return; 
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

    // Active Pass / Shot Wind-Up & Follow-Through
    if (this.isKicking) {
      this.kickAnimTime += dt * 4.5;
      if (this.kickAnimTime >= 1.0) {
        this.isKicking = false;
        this.kickAnimTime = 0;
      } else {
        const k = this.kickAnimTime;
        const kickAmp = this.kickPowerScale;
        if (k < 0.35) {
          // Backswing: kicking (right) leg cocks back, knee bends
          const w = k / 0.35;
          this.rightLeg.rotation.x = THREE.MathUtils.lerp(0, 0.65 * kickAmp, w);
          if (this.rightKnee) this.rightKnee.rotation.x = THREE.MathUtils.lerp(0.2, 1.15 * kickAmp, w);
          this.leftLeg.rotation.x = -0.25 * w;
          if (this.leftKnee) this.leftKnee.rotation.x = 0.35 * w;
          this.torso.rotation.y = -0.35 * w;
          this.leftArm.rotation.set(-0.5 * w, 0, 0.45 * w);
        } else {
          // Strike & Follow-through
          const f = (k - 0.35) / 0.65;
          const arc = Math.sin(f * Math.PI);
          this.rightLeg.rotation.x = THREE.MathUtils.lerp(0.65 * kickAmp, -1.15 * kickAmp, Math.min(1, f * 1.4));
          if (this.rightKnee) this.rightKnee.rotation.x = THREE.MathUtils.lerp(1.15, 0.12, Math.min(1, f * 1.5));
          this.torso.rotation.x = 0.22 * arc;
          this.torso.rotation.y = THREE.MathUtils.lerp(-0.35, 0.45, Math.min(1, f * 1.3));
          this.leftArm.rotation.set(-0.7 * arc, 0, 0.55 * arc);
          this.rightArm.rotation.set(0.55 * arc, 0, -0.35 * arc);
        }
        return;
      }
    }

    // Articulated Multi-Joint Run / Jog / Athletic Idle Cycle
    if (speed > 0.2) {
      this.animTime += speed * dt * 0.9;
      const w = this.animTime;
      const strideAmp = Math.min(0.88, 0.35 + (speed / this.sprintSpeed) * 0.53);

      this.leftLeg.rotation.x  =  Math.sin(w) * strideAmp;
      this.rightLeg.rotation.x = -Math.sin(w) * strideAmp;

      // Knee bends naturally on swing-through recovery
      if (this.leftKnee)  this.leftKnee.rotation.x  = Math.max(0.08, Math.sin(w + Math.PI * 0.6) * 0.95);
      if (this.rightKnee) this.rightKnee.rotation.x = Math.max(0.08, Math.sin(w - Math.PI * 0.4) * 0.95);

      // Opposite arm drive with bent elbows
      this.leftArm.rotation.set(-Math.sin(w) * 0.65, 0, 0.14);
      this.rightArm.rotation.set(Math.sin(w) * 0.65, 0, -0.14);
      if (this.leftElbow)  this.leftElbow.rotation.x  = -0.85 - Math.max(0, -Math.sin(w)) * 0.35;
      if (this.rightElbow) this.rightElbow.rotation.x = -0.85 - Math.max(0, Math.sin(w)) * 0.35;

      // Athletic sprint lean & subtle stride bounce
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, 0.10 + (speed / this.sprintSpeed) * 0.16, 0.2);
      this.torso.rotation.y = THREE.MathUtils.lerp(this.torso.rotation.y, Math.sin(w) * 0.08, 0.2);
      this.torso.position.y = 1.12 + Math.abs(Math.sin(w)) * 0.05;
    } else {
      // Relaxed athletic ready stance (no stiff T-pose)
      this.animTime = 0;
      const breathe = Math.sin(performance.now() * 0.003 + this.number) * 0.015;
      this.leftLeg.rotation.x  = THREE.MathUtils.lerp(this.leftLeg.rotation.x, -0.08, 0.18);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0.06, 0.18);
      if (this.leftKnee)  this.leftKnee.rotation.x  = THREE.MathUtils.lerp(this.leftKnee.rotation.x, 0.18, 0.18);
      if (this.rightKnee) this.rightKnee.rotation.x = THREE.MathUtils.lerp(this.rightKnee.rotation.x, 0.16, 0.18);

      this.leftArm.rotation.x  = THREE.MathUtils.lerp(this.leftArm.rotation.x, 0.06 + breathe, 0.18);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -0.06 - breathe, 0.18);
      this.leftArm.rotation.z  = 0.12;
      this.rightArm.rotation.z = -0.12;
      if (this.leftElbow)  this.leftElbow.rotation.x  = -0.35;
      if (this.rightElbow) this.rightElbow.rotation.x = -0.35;

      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, 0.05 + breathe, 0.18);
      this.torso.rotation.y = THREE.MathUtils.lerp(this.torso.rotation.y, 0, 0.18);
      this.torso.position.y = 1.12;
    }
  }

  triggerKick(power = 1.0) {
    this.isKicking = true;
    this.kickAnimTime = 0;
    this.kickPowerScale = Math.max(0.65, Math.min(1.25, power));
  }

  triggerDive(dirSign = 1) {
    this.isDiving = true;
    this.diveTime = 0;
    this.diveDir = dirSign >= 0 ? 1 : -1;
  }

  triggerTackle() {
    this.isTackling = true;
    this.tackleTime = 0;
    this.tackleCooldown = 1.8;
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
