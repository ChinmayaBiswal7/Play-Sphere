// Animation System Module (FBX Mixers & procedural joints override)
function getFBXBones(mesh) {
  if (!mesh) return {};
  if (!mesh._fbxBones) {
    const getBone = (window.FBXPlayers && window.FBXPlayers.getBone) ? window.FBXPlayers.getBone : (m, n) => m.getObjectByName('mixamorig:' + n) || m.getObjectByName('mixamorig' + n);
    mesh._fbxBones = {
      hips: getBone(mesh, 'Hips'),
      spine: getBone(mesh, 'Spine'),
      spine1: getBone(mesh, 'Spine1'),
      leftUpLeg: getBone(mesh, 'LeftUpLeg'),
      rightUpLeg: getBone(mesh, 'RightUpLeg'),
      leftLeg: getBone(mesh, 'LeftLeg'),
      rightLeg: getBone(mesh, 'RightLeg'),
      leftArm: getBone(mesh, 'LeftArm'),
      rightArm: getBone(mesh, 'RightArm'),
      leftForeArm: getBone(mesh, 'LeftForeArm'),
      rightForeArm: getBone(mesh, 'RightForeArm'),
      leftHand: getBone(mesh, 'LeftHand'),
      rightHand: getBone(mesh, 'RightHand'),
      head: getBone(mesh, 'Head'),
      bat: mesh.getObjectByName('BatPivot')
    };
  }
  return mesh._fbxBones;
}

const SHOTS = {
  coverDrive: {
    rightArm:      { x: -0.5, y: 0.2,  z: -1.2 },
    rightForeArm:  { x: -0.6, y: 0.0,  z: 0.0 },
    leftArm:       { x: -0.4, y: -0.2, z:  1.2 },
    leftForeArm:   { x: -0.5, y: 0.0,  z: 0.0 },
    spine:         { y:  0.2 },
    bat:           { x: -0.6, y: 0.0,  z:  0.0 }
  },
  pullShot: {
    rightArm:      { x: -0.4, y: -1.2, z: -0.7 },
    rightForeArm:  { x: -0.8, y: 0.0,  z: 0.0 },
    leftArm:       { x: -0.5, y: -0.6, z:  0.9 },
    leftForeArm:   { x: -0.4, y: 0.0,  z: 0.0 },
    spine:         { y: -0.5 },
    bat:           { x: -1.2, y: 0.0,  z: -0.2 }
  },
  loftedDrive: {
    rightArm:      { x: -1.0, y: 0.0,  z: -0.8 },
    rightForeArm:  { x: -0.5, y: 0.0,  z: 0.0 },
    leftArm:       { x: -0.8, y: 0.0,  z:  0.8 },
    leftForeArm:   { x: -0.3, y: 0.0,  z: 0.0 },
    spine:         { y:  0.1 },
    bat:           { x: -0.8, y: 0.0,  z:  0.0 }
  },
  defense: {
    rightArm:      { x: -0.3, y: 0.1,  z: -1.35 },
    rightForeArm:  { x: -0.8, y: 0.0,  z: 0.0 },
    leftArm:       { x: -0.3, y: -0.2, z:  1.35 },
    leftForeArm:   { x: -0.8, y: 0.0,  z: 0.0 },
    spine:         { y:  0.0 },
    bat:           { x:  0.2, y: 0.0,  z:  0.0 }
  },
  helicopter: {
    rightArm:      { x: -1.5, y: 1.5,  z: -0.5 },
    rightForeArm:  { x: -0.4, y: 0.0,  z: 0.0 },
    leftArm:       { x: -1.2, y: 1.0,  z:  0.5 },
    leftForeArm:   { x: -0.2, y: 0.0,  z: 0.0 },
    spine:         { y:  0.5 },
    bat:           { x: -1.5, y: 0.0,  z: -0.5 }
  }
};

function updateBowlerAnimation(dt) {
  if (window.tossCutsceneActive || window.entranceCutsceneActive || window.wicketCutsceneActive || window.drsActive || window.runoutActive) return;

  // Guard: if bowler is currently fielding (running, collecting, etc.), skip bowler animation overrides
  const isBowlerFielding = window.fielders && window.fielders.some(f => f.mesh === window.bowlerMesh && f.state !== 'idle');
  if (isBowlerFielding) return;

  const THREE = window.THREE;
  const isPlaying = (window.gameState !== window.STATES.SPLASH && window.gameState !== window.STATES.MAIN_MENU && window.gameState !== window.STATES.WAITING_FOR_PHONE);
  if (!isPlaying) {
    window.bowlerAnimState = window.BOWLER_ANIM_STATES.IDLE;
  }

  // Handle PvP bowling R2 trigger
  if (window.gameState === window.STATES.BOWL_READY && window.matchMode === window.MODES.PVP && window.bowlerAnimState === window.BOWLER_ANIM_STATES.IDLE) {
    if (window.controllerInput.btnR2 && !window.bowlerReleased) {
      window.bowlerAnimState = window.BOWLER_ANIM_STATES.RUNUP;
      window.bowlerAnimTime = 0;
    }
  }

  if (window.bowlerMesh && window.bowlerMesh.isFBX) {
    if (window.bowlerAnimState === window.BOWLER_ANIM_STATES.IDLE) {
      window.bowlerMesh.position.z = (window.gameState === window.STATES.BOWL_READY) ? -38.0 : -22.0;
      window.bowlerMesh.playAnimation('idle', { crossFade: 0.3 });
      return;
    }

    const bones = getFBXBones(window.bowlerMesh);

    let targetLeftLegX = 0;
    let targetRightLegX = 0;
    let targetLeftLowerLegX = 0;
    let targetRightLowerLegX = 0;

    let targetLeftArmY = 0;
    let targetLeftArmZ = Math.PI * 0.45;
    let targetRightArmY = 0;
    let targetRightArmZ = -Math.PI * 0.45;

    const isSpinner = window.isBowlerSpinner(window.MATCH ? window.MATCH.bowlerName : null);
    const startZ = isSpinner ? -26.0 : -38.0;
    const runDistance = isSpinner ? 3.2 : 15.2;

    let targetLeftForearmX = -0.2;
    let targetRightForearmX = -0.2;
    let targetSpineX = 0;
    let targetTorsoZ = startZ;

    if (window.bowlerAnimState === window.BOWLER_ANIM_STATES.RUNUP) {
      window.bowlerAnimTime += dt;
      
      let runDuration = 1.5;
      if (isSpinner) {
        runDuration = (window.matchMode === window.MODES.SOLO && !window.MATCH.userIsBatting) ? 1.2 : ((window.matchMode === window.MODES.SOLO) ? 1.0 : 0.9);
      } else {
        runDuration = (window.matchMode === window.MODES.SOLO && !window.MATCH.userIsBatting) ? 2.5 : ((window.matchMode === window.MODES.SOLO) ? 1.8 : 1.5);
      }
      
      const runProgress = Math.min(1, window.bowlerAnimTime / runDuration);
      targetTorsoZ = startZ + runProgress * runDistance;

      if (!window.MATCH.userIsBatting && window.matchMode === window.MODES.SOLO) {
        if (!window.MATCH.bowlerReleasePressed) {
          const sweepVal = 0.5 - 0.5 * Math.cos(window.bowlerAnimTime * (Math.PI / (runDuration * 0.5)));
          window.MATCH.bowlerRunupProgress = sweepVal;
          
          const meterIndicator = document.getElementById('bowling-meter-indicator');
          if (meterIndicator) {
            meterIndicator.style.bottom = `${sweepVal * 100}%`;
          }
        }

        if (runProgress >= 1.0 && !window.MATCH.bowlerReleasePressed) {
          if (typeof window.triggerBowlingRelease === 'function') window.triggerBowlingRelease('noball');
        }
      }

      if (isSpinner) {
        window.bowlerMesh.playAnimation('walk', { crossFade: 0.2, timeScale: 1.1 });
      } else {
        window.bowlerMesh.playAnimation('fastRun', { crossFade: 0.2, timeScale: 1.3 });
      }

      const cycle = window.bowlerAnimTime * (isSpinner ? 9 : 14);
      targetLeftLegX = Math.sin(cycle) * 0.6;
      targetRightLegX = -Math.sin(cycle) * 0.6;
      targetLeftLowerLegX = -Math.max(0, Math.sin(cycle + Math.PI / 2)) * 0.5;
      targetRightLowerLegX = -Math.max(0, Math.sin(cycle - Math.PI / 2)) * 0.5;

      targetLeftArmY = Math.sin(cycle + Math.PI) * 0.5;
      targetLeftArmZ = Math.PI * 0.45;
      targetRightArmY = -Math.sin(cycle) * 0.5;
      targetRightArmZ = -Math.PI * 0.45;

      targetLeftForearmX = -0.4;
      targetRightForearmX = -0.4;
      targetSpineX = 0.15;

      if (runProgress >= 1.0) {
        if (window.MATCH.userIsBatting || window.MATCH.bowlerReleasePressed || window.matchMode === window.MODES.PVP) {
          window.bowlerAnimState = window.BOWLER_ANIM_STATES.LOADUP;
          window.bowlerAnimTime = 0;
        } else {
          // User never pressed the release — auto-fire as noball so the game doesn't freeze
          if (typeof window.triggerBowlingRelease === 'function') window.triggerBowlingRelease('noball');
        }
      }
    }
    else if (window.bowlerAnimState === window.BOWLER_ANIM_STATES.LOADUP) {
      window.bowlerAnimTime += dt;
      const loadDuration = 0.15;
      const progress = Math.min(1, window.bowlerAnimTime / loadDuration);
      targetTorsoZ = -22.8;

      window.bowlerMesh.playAnimation('throw', { loop: false, crossFade: 0.1, timeScale: 1.5 });

      targetLeftLegX = -0.3;
      targetRightLegX = 0.2;
      targetLeftLowerLegX = -0.4;
      targetRightLowerLegX = -0.3;

      targetRightArmY = Math.PI * 0.4;
      targetRightArmZ = -Math.PI * 0.45;
      targetRightForearmX = -0.2;

      targetLeftArmY = -Math.PI * 0.3;
      targetLeftArmZ = Math.PI * 0.4;
      targetLeftForearmX = -0.2;

      targetSpineX = -0.15;

      if (progress >= 1.0) {
        window.bowlerAnimState = window.BOWLER_ANIM_STATES.RELEASE;
        window.bowlerAnimTime = 0;
      }
    }
    else if (window.bowlerAnimState === window.BOWLER_ANIM_STATES.RELEASE) {
      window.bowlerAnimTime += dt;
      const releaseDuration = 0.12;
      const progress = Math.min(1, window.bowlerAnimTime / releaseDuration);
      targetTorsoZ = -22.8;

      window.bowlerMesh.playAnimation('throw', { loop: false, crossFade: 0.1, timeScale: 1.5 });

      targetRightArmY = THREE.MathUtils.lerp(Math.PI * 0.4, -Math.PI * 0.6, progress);
      targetRightArmZ = THREE.MathUtils.lerp(-Math.PI * 0.45, -Math.PI * 0.95, progress);
      targetRightForearmX = -0.1;

      targetLeftArmY = THREE.MathUtils.lerp(-Math.PI * 0.3, -Math.PI * 0.8, progress);
      targetLeftArmZ = THREE.MathUtils.lerp(Math.PI * 0.4, Math.PI * 0.15, progress);
      targetLeftForearmX = -0.5;

      targetSpineX = THREE.MathUtils.lerp(-0.15, 0.35, progress);

      if (progress >= 0.6 && !window.bowlerReleased) {
        window.bowlerReleased = true;
        if (window.matchMode === window.MODES.SOLO) {
          if (typeof window.bowlBall === 'function') window.bowlBall();
        } else {
          let delType = 'fast';
          if (window.controllerInput.btnCircle) delType = 'spin';
          if (window.controllerInput.btnTriangle) delType = 'bouncer';
          if (window.controllerInput.btnSquare) delType = 'yorker';
          if (typeof window.bowlBall === 'function') window.bowlBall(window.controllerInput.joystickX, delType);
        }
      }

      if (progress >= 1.0) {
        window.bowlerAnimState = window.BOWLER_ANIM_STATES.FOLLOWTHROUGH;
        window.bowlerAnimTime = 0;
      }
    }
    else if (window.bowlerAnimState === window.BOWLER_ANIM_STATES.FOLLOWTHROUGH) {
      window.bowlerAnimTime += dt;
      const followDuration = 0.5;
      const progress = Math.min(1, window.bowlerAnimTime / followDuration);
      targetTorsoZ = -22.8 + progress * 0.8;

      window.bowlerMesh.playAnimation('idle', { crossFade: 0.4 });

      targetLeftLegX = 0.3 * (1 - progress);
      targetRightLegX = -0.4 * (1 - progress);

      targetRightArmY = -Math.PI * 0.6;
      targetRightArmZ = -Math.PI * 0.95 + progress * Math.PI * 0.3;
      targetLeftArmY = -Math.PI * 0.8;
      targetLeftArmZ = Math.PI * 0.15;

      targetSpineX = 0.25 * (1 - progress);

      if (progress >= 1.0) {
        window.bowlerAnimState = window.BOWLER_ANIM_STATES.IDLE;
        window.bowlerAnimTime = 0;
        const container = document.getElementById('bowling-console-hud');
        if (container) container.classList.add('hidden');
      }
    }

    // Apply smooth transforms
    window.bowlerMesh.position.z = THREE.MathUtils.lerp(window.bowlerMesh.position.z, targetTorsoZ, 0.25);
    window.bowlerMesh.position.y = 0.0;
    window.bowlerMesh.position.x = 0.6;

    if (bones.spine) bones.spine.rotation.set(targetSpineX, 0, 0);
    if (bones.leftUpLeg) bones.leftUpLeg.rotation.set(targetLeftLegX, 0, 0);
    if (bones.rightUpLeg) bones.rightUpLeg.rotation.set(targetRightLegX, 0, 0);
    if (bones.leftLeg) bones.leftLeg.rotation.set(targetLeftLowerLegX, 0, 0);
    if (bones.rightLeg) bones.rightLeg.rotation.set(targetRightLowerLegX, 0, 0);

    if (bones.leftArm) bones.leftArm.rotation.set(0, targetLeftArmY, targetLeftArmZ);
    if (bones.rightArm) bones.rightArm.rotation.set(0, targetRightArmY, targetRightArmZ);
    if (bones.leftForeArm) bones.leftForeArm.rotation.set(targetLeftForearmX, 0, 0);
    if (bones.rightForeArm) bones.rightForeArm.rotation.set(targetRightForearmX, 0, 0);

    if (!window.bowlerReleased && (window.bowlerAnimState === window.BOWLER_ANIM_STATES.RUNUP || window.bowlerAnimState === window.BOWLER_ANIM_STATES.LOADUP || window.bowlerAnimState === window.BOWLER_ANIM_STATES.RELEASE)) {
      window.bowlerMesh.updateMatrixWorld(true);
      if (bones.rightHand && window.ballMesh && window.ballBody) {
        const tempPos = new THREE.Vector3();
        bones.rightHand.getWorldPosition(tempPos);
        tempPos.y = Math.max(0.2, tempPos.y);
        tempPos.z = Math.min(-18.0, tempPos.z);
        window.ballMesh.position.copy(tempPos);
        window.ballBody.position.copy(tempPos);
        window.ballBody.velocity.set(0, 0, 0);
        window.ballBody.angularVelocity.set(0, 0, 0);
      }
    }
    return;
  }

  const parts = window.bowlerMesh ? window.bowlerMesh.parts : null;
  if (!parts) return;

  const leftLeg       = parts.leftLeg;
  const rightLeg      = parts.rightLeg;
  const leftLowerLeg  = parts.leftLowerLeg;
  const rightLowerLeg = parts.rightLowerLeg;
  const leftArm       = parts.leftArm;
  const rightArm      = parts.rightArm;
  const leftForearm   = parts.leftForearm;
  const rightForearm  = parts.rightForearm;
  const torso         = parts.torso;
  const head          = parts.head;

  const bowlerName = window.MATCH ? (window.MATCH.bowlerName || '') : '';
  const isSpinner = typeof window.isBowlerSpinner === 'function' ? window.isBowlerSpinner(bowlerName) : false;
  // Subtle per-bowler action variation (high-arm vs slightly slingy)
  const nameHash = bowlerName.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const slingBias = ((nameHash % 5) - 2) * 0.07; // -0.14 to +0.14 rad

  const startZ = isSpinner ? -27.2 : -38.0;
  const releaseZ = -22.5;
  const runDistance = releaseZ - startZ;
  const timeNow = window.clock ? window.clock.getElapsedTime() : 0;

  let targetLeftLegX = -0.14;
  let targetRightLegX = -0.14;
  let targetLeftLowerLegX = 0.24;
  let targetRightLowerLegX = 0.24;
  let targetLeftArmX = 0.22;
  let targetLeftArmZ = -0.12;
  let targetRightArmX = 0.22;
  let targetRightArmZ = 0.12;
  let targetLeftForearmX = -0.35;
  let targetRightForearmX = -0.35;
  let targetTorsoX = 0.06;
  let targetTorsoY = 0.58;
  let targetTorsoRotY = 0.0;
  let targetTorsoRotZ = 0.0;
  let targetHeadX = 0.0;
  let targetHeadY = 0.0;
  let targetTorsoZ = (window.gameState === window.STATES.BOWL_READY) ? startZ : -22.0;

  const isUserBowlingSolo = (window.matchMode === window.MODES.SOLO && !window.MATCH.userIsBatting);

  if (window.bowlerAnimState === window.BOWLER_ANIM_STATES.IDLE) {
    // Athletic ready stance at top of mark: knees flexed, ball in front, subtle breathing
    const breathe = Math.sin(timeNow * 2.2) * 0.012;
    targetTorsoY = 0.58 - breathe * 0.4;
    targetTorsoX = 0.08 + breathe;
    targetLeftLegX = -0.16;
    targetRightLegX = -0.16;
    targetLeftLowerLegX = 0.28;
    targetRightLowerLegX = 0.28;
    targetLeftArmX = -0.25;
    targetRightArmX = -0.25;
    targetLeftForearmX = -0.75;
    targetRightForearmX = -0.75;
    targetTorsoZ = (window.gameState === window.STATES.BOWL_READY) ? startZ : -22.0;
  }
  else if (window.bowlerAnimState === window.BOWLER_ANIM_STATES.RUNUP) {
    window.bowlerAnimTime += dt;
    let runDuration = 1.4;
    if (isSpinner) {
      runDuration = isUserBowlingSolo ? 1.35 : (window.matchMode === window.MODES.SOLO ? 1.05 : 0.95);
    } else {
      runDuration = isUserBowlingSolo ? 2.5 : (window.matchMode === window.MODES.SOLO ? 1.85 : 1.35);
    }
    const runProgress = Math.min(1, window.bowlerAnimTime / runDuration);

    if (isUserBowlingSolo) {
      if (!window.MATCH.bowlerReleasePressed) {
        const sweepVal = 0.5 - 0.5 * Math.cos(window.bowlerAnimTime * (Math.PI / (runDuration * 0.5)));
        window.MATCH.bowlerRunupProgress = sweepVal;
        const meterIndicator = document.getElementById('bowling-meter-indicator');
        if (meterIndicator) {
          meterIndicator.style.bottom = `${sweepVal * 100}%`;
        }
      }
      if (!window.MATCH.bowlerReleasePressed && window.controllerInput.btnR2) {
        const sweepVal = window.MATCH.bowlerRunupProgress;
        let timing = 'perfect';
        if (sweepVal < 0.40 || sweepVal >= 0.92) timing = 'poor';
        else if (sweepVal >= 0.40 && sweepVal < 0.65) timing = 'good';
        else if (sweepVal >= 0.65 && sweepVal < 0.85) timing = 'perfect';
        else if (sweepVal >= 0.85 && sweepVal < 0.92) timing = 'poor';
        if (typeof window.triggerBowlingRelease === 'function') window.triggerBowlingRelease(timing);
      }
    }

    targetTorsoZ = startZ + runProgress * runDistance;

    // Spinners jog rhythmically; fast bowlers accelerate with high knee lift
    const freq = isSpinner ? 8.5 : (11.5 + runProgress * 4.5);
    const strideAmp = isSpinner ? 0.48 : (0.62 + runProgress * 0.25);
    const kneeAmp = isSpinner ? 0.45 : (0.62 + runProgress * 0.22);
    const cycle = window.bowlerAnimTime * freq;

    targetLeftLegX  = Math.sin(cycle) * strideAmp;
    targetRightLegX = Math.sin(cycle + Math.PI) * strideAmp;
    targetLeftLowerLegX  = Math.max(0, Math.sin(cycle + Math.PI * 0.5)) * kneeAmp;
    targetRightLowerLegX = Math.max(0, Math.sin(cycle - Math.PI * 0.5)) * kneeAmp;

    // Opposite arm pump; bowling arm stays tucked closer on approach
    targetLeftArmX  = Math.sin(cycle + Math.PI) * (isSpinner ? 0.45 : 0.72);
    targetRightArmX = Math.sin(cycle) * (isSpinner ? 0.35 : 0.62);
    targetLeftForearmX  = -0.65;
    targetRightForearmX = -0.75;

    targetTorsoY    = 0.58 + Math.abs(Math.sin(cycle * 2)) * (isSpinner ? 0.035 : 0.065);
    targetTorsoX    = isSpinner ? 0.10 : (0.14 + runProgress * 0.08);
    targetTorsoRotY = Math.sin(cycle) * 0.08;
    targetTorsoRotZ = Math.sin(cycle) * 0.04;

    if (runProgress >= 1.0) {
      if (!isUserBowlingSolo || window.MATCH.userIsBatting || window.MATCH.bowlerReleasePressed || window.matchMode === window.MODES.PVP) {
        window.bowlerAnimState = window.BOWLER_ANIM_STATES.LOADUP;
        window.bowlerAnimTime = 0;
      } else {
        if (typeof window.triggerBowlingRelease === 'function') window.triggerBowlingRelease('noball');
      }
    }
  }
  else if (window.bowlerAnimState === window.BOWLER_ANIM_STATES.LOADUP) {
    // Gather & Coil: bound into side-on delivery stride, front arm reaches high
    window.bowlerAnimTime += dt;
    const loadDuration = isSpinner ? 0.24 : 0.28;
    const p = Math.min(1, window.bowlerAnimTime / loadDuration);

    targetTorsoZ = releaseZ - 0.15 + p * 0.15;
    // Back foot (right) plants bent; front leg (left) strides out
    targetLeftLegX  = THREE.MathUtils.lerp(0.1, -0.45, p);
    targetRightLegX = THREE.MathUtils.lerp(-0.1, 0.28, p);
    targetLeftLowerLegX  = THREE.MathUtils.lerp(0.2, 0.55, p);
    targetRightLowerLegX = THREE.MathUtils.lerp(0.2, 0.42, p);

    // Side-on shoulder coil
    targetTorsoRotY = THREE.MathUtils.lerp(0.0, -0.58, p);
    targetTorsoRotZ = THREE.MathUtils.lerp(0.0, -0.14, p);
    targetTorsoX    = THREE.MathUtils.lerp(0.16, -0.18, p);
    targetTorsoY    = THREE.MathUtils.lerp(0.58, 0.53, p);
    targetHeadY     = 0.48 * p; // keep eyes locked on batsman

    // Non-bowling arm points skyward; bowling arm coils back
    targetLeftArmX  = THREE.MathUtils.lerp(0.0, -Math.PI * 0.85, p);
    targetLeftArmZ  = 0.14;
    targetLeftForearmX = -0.12;

    targetRightArmX = THREE.MathUtils.lerp(0.0, Math.PI * 0.48, p);
    targetRightArmZ = -0.18 + slingBias;
    targetRightForearmX = -0.25;

    if (p >= 1.0) {
      window.bowlerAnimState = window.BOWLER_ANIM_STATES.RELEASE;
      window.bowlerAnimTime = 0;
    }
  }
  else if (window.bowlerAnimState === window.BOWLER_ANIM_STATES.RELEASE) {
    // Explosive Delivery Whip: front leg braces, torso snaps forward, bowling arm whips over
    window.bowlerAnimTime += dt;
    const releaseDuration = isSpinner ? 0.24 : 0.20;
    const p = Math.min(1, window.bowlerAnimTime / releaseDuration);

    targetTorsoZ = releaseZ + p * 0.35;
    // Front leg braces hard; back leg drives through
    targetLeftLegX  = THREE.MathUtils.lerp(-0.45, -0.52, p);
    targetLeftLowerLegX = THREE.MathUtils.lerp(0.55, 0.14, p);
    targetRightLegX = THREE.MathUtils.lerp(0.28, 0.48, p);
    targetRightLowerLegX = THREE.MathUtils.lerp(0.42, 0.35, p);

    // Bowling arm sweeps over the top
    targetRightArmX = Math.PI * 0.48 - p * Math.PI * 2.15;
    targetRightArmZ = -0.08 + slingBias;
    targetRightForearmX = -0.08;

    // Front arm pulls sharply down to hip
    targetLeftArmX  = THREE.MathUtils.lerp(-Math.PI * 0.85, 0.55, p);
    targetLeftArmZ  = -0.15;
    targetLeftForearmX = -0.75;

    // Torso uncoils & snaps forward
    targetTorsoRotY = THREE.MathUtils.lerp(-0.58, 0.38, p);
    targetTorsoRotZ = THREE.MathUtils.lerp(-0.14, 0.16, p);
    targetTorsoX    = THREE.MathUtils.lerp(-0.18, 0.38, p);
    targetTorsoY    = 0.55;
    targetHeadY     = THREE.MathUtils.lerp(0.48, -0.30, p);

    // Release ball at top of arc
    if (!window.bowlerReleased && p >= 0.55) {
      window.bowlerReleased = true;
      if (isUserBowlingSolo || window.matchMode === window.MODES.SOLO) {
        if (typeof window.bowlBall === 'function') window.bowlBall();
      } else {
        let delType = 'fast';
        if (window.controllerInput.btnCircle) delType = 'spin';
        if (window.controllerInput.btnTriangle) delType = 'bouncer';
        if (window.controllerInput.btnSquare) delType = 'yorker';
        if (typeof window.bowlBall === 'function') window.bowlBall(window.controllerInput.joystickX, delType);
      }
    }

    if (p >= 1.0) {
      window.bowlerAnimState = window.BOWLER_ANIM_STATES.FOLLOWTHROUGH;
      window.bowlerAnimTime = 0;
    }
  }
  else if (window.bowlerAnimState === window.BOWLER_ANIM_STATES.FOLLOWTHROUGH) {
    // Decelerating follow-through strides & arm across body
    window.bowlerAnimTime += dt;
    const followDuration = isSpinner ? 0.55 : 0.68;
    const p = Math.min(1, window.bowlerAnimTime / followDuration);
    const stepCycle = p * Math.PI * 2.2;

    targetTorsoZ = releaseZ + 0.35 + p * (isSpinner ? 0.65 : 1.45);
    targetLeftLegX  = Math.sin(stepCycle) * 0.45 * (1 - p) - 0.14 * p;
    targetRightLegX = -Math.sin(stepCycle) * 0.45 * (1 - p) - 0.14 * p;
    targetLeftLowerLegX  = Math.max(0, Math.sin(stepCycle + Math.PI * 0.5)) * 0.45 * (1 - p) + 0.24 * p;
    targetRightLowerLegX = Math.max(0, Math.sin(stepCycle - Math.PI * 0.5)) * 0.45 * (1 - p) + 0.24 * p;

    targetRightArmX = THREE.MathUtils.lerp(-Math.PI * 0.55, 0.2, p);
    targetRightArmZ = THREE.MathUtils.lerp(-0.32, 0.12, p);
    targetLeftArmX  = THREE.MathUtils.lerp(0.55, 0.2, p);

    targetTorsoRotY = 0.38 * (1 - p);
    targetTorsoRotZ = 0.16 * (1 - p);
    targetTorsoX    = 0.35 * (1 - p) + 0.08 * p;
    targetTorsoY    = 0.56 + 0.02 * p;

    if (p >= 1.0) {
      window.bowlerAnimState = window.BOWLER_ANIM_STATES.IDLE;
      window.bowlerAnimTime = 0;
      const container = document.getElementById('bowling-console-hud');
      if (container) container.classList.add('hidden');
    }
  }

  // Smoothly interpolate all bowler joints
  const bLerp = (window.bowlerAnimState === window.BOWLER_ANIM_STATES.RELEASE) ? 0.45 : 0.25;
  const bowlerTorsoOffset = (parts.torsoBaseY || 0.6) - 0.6;
  window.bowlerMesh.position.z = THREE.MathUtils.lerp(window.bowlerMesh.position.z, targetTorsoZ, bLerp);
  window.bowlerMesh.position.y = 0.0;
  window.bowlerMesh.position.x = 0.6;
  torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, targetTorsoX, bLerp);
  torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, targetTorsoRotY, bLerp);
  torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, targetTorsoRotZ, bLerp);
  torso.position.y = THREE.MathUtils.lerp(torso.position.y, targetTorsoY + bowlerTorsoOffset, bLerp);

  if (head) {
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, targetHeadX, bLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, targetHeadY, bLerp);
  }

  leftLeg.rotation.x  = THREE.MathUtils.lerp(leftLeg.rotation.x,  targetLeftLegX,  bLerp);
  rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, targetRightLegX, bLerp);
  if (leftLowerLeg)  leftLowerLeg.rotation.x  = THREE.MathUtils.lerp(leftLowerLeg.rotation.x,  targetLeftLowerLegX,  bLerp);
  if (rightLowerLeg) rightLowerLeg.rotation.x = THREE.MathUtils.lerp(rightLowerLeg.rotation.x, targetRightLowerLegX, bLerp);

  leftArm.rotation.x  = THREE.MathUtils.lerp(leftArm.rotation.x,  targetLeftArmX,  bLerp);
  leftArm.rotation.z  = THREE.MathUtils.lerp(leftArm.rotation.z,  targetLeftArmZ,  bLerp);
  rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, targetRightArmX, bLerp);
  rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, targetRightArmZ, bLerp);

  if (leftForearm)  leftForearm.rotation.x  = THREE.MathUtils.lerp(leftForearm.rotation.x,  targetLeftForearmX,  bLerp);
  if (rightForearm) rightForearm.rotation.x = THREE.MathUtils.lerp(rightForearm.rotation.x, targetRightForearmX, bLerp);

  // Animate wrists and ankles dynamically
  const leftHand = parts.leftHand;
  const rightHand = parts.rightHand;
  const leftFoot = parts.leftFoot;
  const rightFoot = parts.rightFoot;

  if (leftFoot) {
    const footTarget = -leftLeg.rotation.x * 0.35 - (leftLowerLeg ? leftLowerLeg.rotation.x * 0.2 : 0);
    leftFoot.rotation.x = THREE.MathUtils.lerp(leftFoot.rotation.x, footTarget, 0.22);
  }
  if (rightFoot) {
    const footTarget = -rightLeg.rotation.x * 0.35 - (rightLowerLeg ? rightLowerLeg.rotation.x * 0.2 : 0);
    rightFoot.rotation.x = THREE.MathUtils.lerp(rightFoot.rotation.x, footTarget, 0.22);
  }

  const targetLeftHandX = -leftArm.rotation.x * 0.3;
  let targetRightHandX = -rightArm.rotation.x * 0.3;
  if (window.bowlerAnimState === window.BOWLER_ANIM_STATES.RELEASE) {
    targetRightHandX = 0.85; // Wrist snap at ball release
  }

  if (leftHand) leftHand.rotation.x = THREE.MathUtils.lerp(leftHand.rotation.x, targetLeftHandX, 0.25);
  if (rightHand) rightHand.rotation.x = THREE.MathUtils.lerp(rightHand.rotation.x, targetRightHandX, 0.25);

  if (window.bowlerMesh && !window.bowlerMesh.isFBX && !window.bowlerReleased && window.ballBody) {
    if (parts.isRealisticRig && rightHand) {
      window.bowlerMesh.updateMatrixWorld(true);
      const wp = new THREE.Vector3();
      rightHand.getWorldPosition(wp);
      window.ballBody.position.set(wp.x, Math.max(0.2, wp.y), wp.z);
    } else {
      const handAngle = rightArm.rotation.x;
      const handY = (torso.position.y + 0.525 + Math.cos(handAngle) * 0.6) * 1.4;
      const handZ = window.bowlerMesh.position.z - Math.sin(handAngle) * 0.6 * 1.4;
      const handX = window.bowlerMesh.position.x + 0.21 * 1.4;
      window.ballBody.position.set(handX, handY, handZ);
    }
    window.ballBody.velocity.set(0, 0, 0);
    window.ballBody.angularVelocity.set(0, 0, 0);
  }
}

function updateBatsmanAnimation(dt) {
  if (window.tossCutsceneActive || window.entranceCutsceneActive || window.wicketCutsceneActive || window.drsActive || window.runoutActive) return;
  const THREE = window.THREE;
  const isPlaying = (window.gameState !== window.STATES.SPLASH && window.gameState !== window.STATES.MAIN_MENU && window.gameState !== window.STATES.WAITING_FOR_PHONE);
  const isLeft = window.MATCH && window.MATCH.batters && window.MATCH.batters[window.MATCH.strikerIndex]?.name === "R. PANT";
  const style = window.currentShotStyle || 'DRIVE';

  // FBX Batsman Animation
  if (window.batsmanMesh && window.batsmanMesh.isFBX) {
    const isReadyStance = (window.gameState === window.STATES.BOWL_READY || window.gameState === window.STATES.BALL_IN_FLIGHT);
    // Arrow keys ONLY move the batsman. Joystick controls shot direction separately.
    const moveDir = (window.MATCH.userIsBatting && window.gameState === window.STATES.BOWL_READY)
      ? (window.keys.arrowLeft || window.keys.a ? -1 : window.keys.arrowRight || window.keys.d ? 1 : 0)
      : 0;
    const isMoving = isPlaying && Math.abs(moveDir) > 0.05 && window.runningState === 'idle';

    const bones = getFBXBones(window.batsmanMesh);

    if (window.runningState !== 'idle') {
      window.batsmanMesh.playAnimation('fastRun', { crossFade: 0.2, timeScale: 1.3 });
      animateRunningCycle(bones, window.clock.getElapsedTime(), 1.3);
    } else if (isMoving && window.swingPhase === 0) {
      window.batsmanMesh.playAnimation('walk', { crossFade: 0.2, timeScale: 1.0 });
      const w = window.clock.getElapsedTime() * 12;
      if (bones.hips) bones.hips.rotation.set(0, isLeft ? -Math.PI / 2 : Math.PI / 2, 0);
      if (bones.leftUpLeg) bones.leftUpLeg.rotation.set(Math.sin(w) * 0.2, 0, 0);
      if (bones.rightUpLeg) bones.rightUpLeg.rotation.set(-Math.sin(w) * 0.2, 0, 0);
      if (bones.leftLeg) bones.leftLeg.rotation.set(Math.max(0, Math.sin(w + Math.PI)) * 0.2, 0, 0);
      if (bones.rightLeg) bones.rightLeg.rotation.set(Math.max(0, Math.sin(w)) * 0.2, 0, 0);
      
      if (isLeft) {
        if (bones.rightArm) bones.rightArm.rotation.set(0.2, 0.1, -1.35);
        if (bones.rightForeArm) bones.rightForeArm.rotation.set(-0.8, 0, 0);
        if (bones.leftArm) bones.leftArm.rotation.set(-0.2, -0.1, 1.35);
        if (bones.leftForeArm) bones.leftForeArm.rotation.set(-0.6, 0, 0);
      } else {
        if (bones.leftArm) bones.leftArm.rotation.set(0.2, -0.1, 1.35);
        if (bones.leftForeArm) bones.leftForeArm.rotation.set(-0.8, 0, 0);
        if (bones.rightArm) bones.rightArm.rotation.set(-0.2, 0.1, -1.35);
        if (bones.rightForeArm) bones.rightForeArm.rotation.set(-0.6, 0, 0);
      }
      if (bones.bat) bones.bat.rotation.set(-1.6, 0.1, 0);
    } else if (window.swingPhase === 0) {
      window.batsmanMesh.playAnimation('idle', { crossFade: 0.3 });
      setBattingGuardPose(bones, isLeft);
      window.batsmanMesh.position.z = THREE.MathUtils.lerp(window.batsmanMesh.position.z, window.BATSMAN_CREASE_Z, 0.15);
    }

    if (window.swingPhase === 1) {
      window.swingT += dt * 10;
      const progress = Math.min(window.swingT, 1);

      if (bones.hips) bones.hips.rotation.set(0, isLeft ? -Math.PI / 2 : Math.PI / 2, 0);

      if (isLeft) {
        const rArmX = THREE.MathUtils.lerp(0.2, 0, progress);
        const rArmY = THREE.MathUtils.lerp(0.1, -Math.PI * 0.15, progress);
        const rArmZ = THREE.MathUtils.lerp(-1.35, -Math.PI * 0.25, progress);
        if (bones.rightArm) bones.rightArm.rotation.set(rArmX, rArmY, rArmZ);

        const rForeX = THREE.MathUtils.lerp(-0.8, -0.3, progress);
        if (bones.rightForeArm) bones.rightForeArm.rotation.set(rForeX, 0, 0);

        const lArmX = THREE.MathUtils.lerp(-0.2, 0, progress);
        const lArmY = THREE.MathUtils.lerp(-0.1, Math.PI * 0.35, progress);
        const lArmZ = THREE.MathUtils.lerp(1.35, Math.PI * 0.3, progress);
        if (bones.leftArm) bones.leftArm.rotation.set(lArmX, lArmY, lArmZ);

        if (bones.leftForeArm) bones.leftForeArm.rotation.set(-0.5, 0, 0);
      } else {
        const rArmX = THREE.MathUtils.lerp(-0.2, 0, progress);
        const rArmY = THREE.MathUtils.lerp(0.1, Math.PI * 0.35, progress);
        const rArmZ = THREE.MathUtils.lerp(-1.35, -Math.PI * 0.3, progress);
        if (bones.rightArm) bones.rightArm.rotation.set(rArmX, rArmY, rArmZ);

        if (bones.rightForeArm) bones.rightForeArm.rotation.set(-0.5, 0, 0);

        const lArmX = THREE.MathUtils.lerp(0.2, 0, progress);
        const lArmY = THREE.MathUtils.lerp(-0.1, -Math.PI * 0.15, progress);
        const lArmZ = THREE.MathUtils.lerp(1.35, Math.PI * 0.25, progress);
        if (bones.leftArm) bones.leftArm.rotation.set(lArmX, lArmY, lArmZ);

        const lForeX = THREE.MathUtils.lerp(-0.8, -0.3, progress);
        if (bones.leftForeArm) bones.leftForeArm.rotation.set(lForeX, 0, 0);
      }

      if (bones.spine) bones.spine.rotation.set(0, isLeft ? 0.4 * progress : -0.4 * progress, 0);
      if (bones.bat) bones.bat.rotation.set(-1.6 + 2.6 * progress, 0.1 - 0.1 * progress, 0);

      window.batsmanMesh.position.z = THREE.MathUtils.lerp(window.batsmanMesh.position.z, window.BATSMAN_CREASE_Z + 0.15, progress);

      if (window.swingT >= 1) { window.swingPhase = 2; window.swingT = 0; }
    } 
    else if (window.swingPhase === 2) {
      window.swingT += dt * 14;
      const progress = Math.min(window.swingT, 1);

      let chosenShot = 'coverDrive';
      if (style === 'DEFENSE') chosenShot = 'defense';
      else if (style === 'LOFT') chosenShot = 'loftedDrive';
      else if (style === 'POWER') chosenShot = 'helicopter';
      else if (style === 'PULL') chosenShot = 'pullShot';

      const cfg = SHOTS[chosenShot] || SHOTS.coverDrive;

      if (bones.hips) bones.hips.rotation.set(0, isLeft ? -Math.PI / 2 : Math.PI / 2, 0);

      if (isLeft) {
        const targetX = cfg.leftArm ? cfg.leftArm.x : 0;
        const targetY = cfg.leftArm ? -cfg.leftArm.y : 0;
        const targetZ = cfg.leftArm ? -cfg.leftArm.z : -Math.PI * 0.45;

        const rArmX = THREE.MathUtils.lerp(0, targetX, progress);
        const rArmY = THREE.MathUtils.lerp(-Math.PI * 0.15, targetY, progress);
        const rArmZ = THREE.MathUtils.lerp(-Math.PI * 0.25, targetZ, progress);
        if (bones.rightArm) bones.rightArm.rotation.set(rArmX, rArmY, rArmZ);

        const rForeX = THREE.MathUtils.lerp(-0.3, cfg.leftForeArm ? cfg.leftForeArm.x : -0.5, progress);
        if (bones.rightForeArm) bones.rightForeArm.rotation.set(rForeX, 0, 0);

        const targetRX = cfg.rightArm.x;
        const targetRY = -cfg.rightArm.y;
        const targetRZ = -cfg.rightArm.z;

        const lArmX = THREE.MathUtils.lerp(0, targetRX, progress);
        const lArmY = THREE.MathUtils.lerp(Math.PI * 0.35, targetRY, progress);
        const lArmZ = THREE.MathUtils.lerp(Math.PI * 0.3, targetRZ, progress);
        if (bones.leftArm) bones.leftArm.rotation.set(lArmX, lArmY, lArmZ);

        const lForeX = THREE.MathUtils.lerp(-0.5, cfg.rightForeArm.x, progress);
        if (bones.leftForeArm) bones.leftForeArm.rotation.set(lForeX, 0, 0);
      } else {
        const rArmX = THREE.MathUtils.lerp(0, cfg.rightArm.x, progress);
        const rArmY = THREE.MathUtils.lerp(Math.PI * 0.35, cfg.rightArm.y, progress);
        const rArmZ = THREE.MathUtils.lerp(-Math.PI * 0.3, cfg.rightArm.z, progress);
        if (bones.rightArm) bones.rightArm.rotation.set(rArmX, rArmY, rArmZ);

        const rForeX = THREE.MathUtils.lerp(-0.5, cfg.rightForeArm.x, progress);
        if (bones.rightForeArm) bones.rightForeArm.rotation.set(rForeX, 0, 0);

        const lArmX = cfg.leftArm ? THREE.MathUtils.lerp(0, cfg.leftArm.x, progress) : 0;
        const lArmY = cfg.leftArm ? THREE.MathUtils.lerp(-Math.PI * 0.15, cfg.leftArm.y, progress) : 0;
        const lArmZ = cfg.leftArm ? THREE.MathUtils.lerp(Math.PI * 0.25, cfg.leftArm.z, progress) : THREE.MathUtils.lerp(Math.PI * 0.25, Math.PI * 0.45, progress);
        if (bones.leftArm) bones.leftArm.rotation.set(lArmX, lArmY, lArmZ);

        const lForeX = THREE.MathUtils.lerp(-0.3, cfg.leftForeArm ? cfg.leftForeArm.x : -0.5, progress);
        if (bones.leftForeArm) bones.leftForeArm.rotation.set(lForeX, 0, 0);
      }

      const spineY = THREE.MathUtils.lerp(isLeft ? 0.4 : -0.4, cfg.spine ? (isLeft ? -cfg.spine.y : cfg.spine.y) : 0, progress);
      const isBackFootShot = (style === 'PULL' || (window.controllerInput && window.controllerInput.backFoot));
      const spineLeanX = isBackFootShot ? 0.08 : 0.34;
      if (bones.spine) bones.spine.rotation.set(THREE.MathUtils.lerp(0.22, spineLeanX, progress), spineY, 0);

      // Authentic Cricket Footwork & Knee Bend Biomechanics (Front-foot stride vs Back-foot weight shift)
      if (isBackFootShot) {
        if (isLeft) {
          if (bones.leftUpLeg) bones.leftUpLeg.rotation.set(THREE.MathUtils.lerp(-0.32, -0.58, progress), 0, 0);
          if (bones.leftLeg) bones.leftLeg.rotation.set(THREE.MathUtils.lerp(0.52, 0.78, progress), 0, 0);
          if (bones.rightUpLeg) bones.rightUpLeg.rotation.set(THREE.MathUtils.lerp(-0.32, -0.15, progress), 0, 0);
        } else {
          if (bones.rightUpLeg) bones.rightUpLeg.rotation.set(THREE.MathUtils.lerp(-0.32, -0.58, progress), 0, 0);
          if (bones.rightLeg) bones.rightLeg.rotation.set(THREE.MathUtils.lerp(0.52, 0.78, progress), 0, 0);
          if (bones.leftUpLeg) bones.leftUpLeg.rotation.set(THREE.MathUtils.lerp(-0.32, -0.15, progress), 0, 0);
        }
      } else {
        // Cover Drive / Straight Drive: front leg strides forward & knee bends, elbows unfold through impact
        if (isLeft) {
          if (bones.rightUpLeg) bones.rightUpLeg.rotation.set(THREE.MathUtils.lerp(-0.32, -0.74, progress), 0, 0);
          if (bones.rightLeg) bones.rightLeg.rotation.set(THREE.MathUtils.lerp(0.52, 0.88, progress), 0, 0);
          if (bones.leftUpLeg) bones.leftUpLeg.rotation.set(THREE.MathUtils.lerp(-0.32, 0.24, progress), 0, 0);
          if (bones.leftLeg) bones.leftLeg.rotation.set(THREE.MathUtils.lerp(0.52, 0.25, progress), 0, 0);
        } else {
          if (bones.leftUpLeg) bones.leftUpLeg.rotation.set(THREE.MathUtils.lerp(-0.32, -0.74, progress), 0, 0);
          if (bones.leftLeg) bones.leftLeg.rotation.set(THREE.MathUtils.lerp(0.52, 0.88, progress), 0, 0);
          if (bones.rightUpLeg) bones.rightUpLeg.rotation.set(THREE.MathUtils.lerp(-0.32, 0.24, progress), 0, 0);
          if (bones.rightLeg) bones.rightLeg.rotation.set(THREE.MathUtils.lerp(0.52, 0.25, progress), 0, 0);
        }
      }

      const batX = THREE.MathUtils.lerp(1.0, cfg.bat.x, progress);
      const batY = THREE.MathUtils.lerp(0, cfg.bat.y, progress);
      const batZ = THREE.MathUtils.lerp(0, cfg.bat.z, progress);
      if (bones.bat) bones.bat.rotation.set(batX, batY, batZ);

      let strideZ = -0.3;
      if (style === 'DRIVE') strideZ = -0.4;
      else if (style === 'PULL') strideZ = -0.1;
      else if (style === 'SWEEP') strideZ = -0.25;
      else if (style === 'FLICK') strideZ = -0.15;
      else if (style === 'DEFENSE') strideZ = -0.2;

      window.batsmanMesh.position.z = THREE.MathUtils.lerp(window.batsmanMesh.position.z, window.BATSMAN_CREASE_Z + strideZ, progress);

      if (window.swingT >= 1) { window.swingPhase = 3; window.swingT = 0; }
    } 
    else if (window.swingPhase === 3) {
      window.swingT += dt * 2.5;
      const progress = Math.min(window.swingT, 1);

      let chosenShot = 'coverDrive';
      if (style === 'DEFENSE') chosenShot = 'defense';
      else if (style === 'LOFT') chosenShot = 'loftedDrive';
      else if (style === 'POWER') chosenShot = 'helicopter';
      else if (style === 'PULL') chosenShot = 'pullShot';

      const cfg = SHOTS[chosenShot] || SHOTS.coverDrive;

      if (bones.hips) bones.hips.rotation.set(0, isLeft ? -Math.PI / 2 : Math.PI / 2, 0);

      if (isLeft) {
        const rArmY = THREE.MathUtils.lerp(-cfg.leftArm.y, Math.PI * 0.7, progress);
        const rArmZ = THREE.MathUtils.lerp(-cfg.leftArm.z, Math.PI * 0.45, progress);
        if (bones.rightArm) bones.rightArm.rotation.set(0, rArmY, rArmZ);
      } else {
        const rArmY = THREE.MathUtils.lerp(cfg.rightArm.y, -Math.PI * 0.7, progress);
        const rArmZ = THREE.MathUtils.lerp(cfg.rightArm.z, -Math.PI * 0.45, progress);
        if (bones.rightArm) bones.rightArm.rotation.set(0, rArmY, rArmZ);
      }

      const spineY = THREE.MathUtils.lerp(cfg.spine ? (isLeft ? -cfg.spine.y : cfg.spine.y) : 0, isLeft ? -0.65 : 0.65, progress);
      if (bones.spine) bones.spine.rotation.set(0, spineY, 0);

      const batX = THREE.MathUtils.lerp(cfg.bat.x, -2.2, progress);
      if (bones.bat) bones.bat.rotation.set(batX, 0, 0);

      if (window.swingT >= 1) { window.swingPhase = 0; window.swingT = 0; }
    }

    const head = bones.head;
    if (head) {
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, isLeft ? Math.PI / 2 : -Math.PI / 2, 0.14);
    }
    return;
  }

  const parts = window.batsmanMesh ? window.batsmanMesh.parts : null;
  if (!parts) return;

  const leftLeg      = parts.leftLeg;
  const rightLeg     = parts.rightLeg;
  const leftLowerLeg = parts.leftLowerLeg;
  const rightLowerLeg= parts.rightLowerLeg;
  const leftArm      = parts.leftArm;
  const rightArm     = parts.rightArm;
  const leftForearm  = parts.leftForearm;
  const rightForearm = parts.rightForearm;
  const leftHand     = parts.leftHand;
  const rightHand    = parts.rightHand;
  const leftFoot     = parts.leftFoot;
  const rightFoot    = parts.rightFoot;
  const torso        = parts.torso;
  const head         = parts.head;
  const bat          = parts.bat;

  const handSign = isLeft ? -1 : 1; // +1 right-handed, -1 left-handed
  const t = window.clock ? window.clock.getElapsedTime() : 0;
  const isBackFootShot = (style === 'PULL' || (window.controllerInput && window.controllerInput.backFoot));
  const isReadyToBat = isPlaying && !window.entranceCutsceneActive && !window.tossCutsceneActive &&
    (window.gameState === window.STATES.BOWL_READY || window.gameState === window.STATES.BALL_IN_FLIGHT);

  // Target joint angles for procedural articulated batsman (default: upright relaxed standing)
  let tLeftLegX = -0.05, tRightLegX = -0.05;
  let tLeftLegZ = -0.08, tRightLegZ = 0.08;
  let tLeftKneeX = 0.10, tRightKneeX = 0.10;
  let tTorsoX = 0.02, tTorsoY = 0.60, tTorsoRotY = 0.0, tTorsoRotZ = 0.0;
  let tHeadY = 0.0;
  let tHeadX = 0.0;
  let tRightArmX = -0.10, tRightArmZ = 0.08 * handSign;
  let tLeftArmX  = -0.08, tLeftArmZ  = -0.08 * handSign;
  let tRightForeX = -0.25, tRightForeZ = 0.0;
  let tLeftForeX  = -0.20, tLeftForeZ  = 0.0;
  let tBatX = 0.15, tBatY = 0.0, tBatZ = 0.0;
  let tRightHandX = 0.0, tLeftHandX = 0.0;

  if (window.swingPhase === 1) {
    // Phase 1: Trigger / Backlift — bat lifts up toward keeper/slips, wrists cock
    window.swingT += dt * 6.5;
    const p = Math.min(window.swingT, 1);

    tHeadY      = handSign * (Math.PI / 2.2);
    tRightArmX  = THREE.MathUtils.lerp(-0.38, -0.85, p);
    tRightArmZ  = THREE.MathUtils.lerp(0.34 * handSign, 0.42 * handSign, p);
    tRightForeX = THREE.MathUtils.lerp(-0.78, -0.50, p);
    tRightForeZ = THREE.MathUtils.lerp(-0.75 * handSign, -0.95 * handSign, p);

    tLeftArmX   = THREE.MathUtils.lerp(-0.46, -0.75, p);
    tLeftArmZ   = THREE.MathUtils.lerp(-0.18 * handSign, -0.10 * handSign, p);
    tLeftForeX  = THREE.MathUtils.lerp(-0.82, -0.55, p);
    tLeftForeZ  = THREE.MathUtils.lerp(0.68 * handSign, 0.85 * handSign, p);

    tTorsoRotY  = THREE.MathUtils.lerp(0.08 * handSign, -0.38 * handSign, p);
    tTorsoX     = THREE.MathUtils.lerp(0.14, 0.16, p);
    tTorsoY     = THREE.MathUtils.lerp(0.56, 0.56, p);

    tLeftLegX   = THREE.MathUtils.lerp(-0.22, -0.20, p);
    tRightLegX  = THREE.MathUtils.lerp(-0.22, -0.34, p);
    tLeftKneeX  = THREE.MathUtils.lerp(0.40,  0.36, p);
    tRightKneeX = THREE.MathUtils.lerp(0.40,  0.58, p);
    tLeftLegZ   = -0.14;
    tRightLegZ  =  0.14;

    tBatX = THREE.MathUtils.lerp(1.05, 1.55, p);
    tBatY = 0.25 * handSign;
    tBatZ = THREE.MathUtils.lerp(-0.58 * handSign, -0.85 * handSign, p);
    tRightHandX = -0.40 * p;
    tLeftHandX  = -0.28 * p;

    window.batsmanMesh.position.z = THREE.MathUtils.lerp(window.batsmanMesh.position.z, window.BATSMAN_CREASE_Z + 0.12, p);
    if (window.swingT >= 1) { window.swingPhase = 2; window.swingT = 0; }
  } else if (window.swingPhase === 2) {
    // Phase 2: Impact / Shot Execution — differentiated by shot style & footwork
    window.swingT += dt * 9.5;
    const p = Math.min(window.swingT, 1);

    tHeadY     = handSign * (Math.PI / 2.2);
    tLeftLegZ  = -0.14;
    tRightLegZ =  0.14;

    if (isBackFootShot) {
      // Pull / Back-foot punch: weight back, back knee bent, horizontal whip
      tLeftLegX   = THREE.MathUtils.lerp(-0.20, -0.15, p);
      tLeftKneeX  = THREE.MathUtils.lerp(0.36,  0.24, p);
      tRightLegX  = THREE.MathUtils.lerp(-0.34, -0.55, p);
      tRightKneeX = THREE.MathUtils.lerp(0.58,  0.80, p);
      tTorsoY     = THREE.MathUtils.lerp(0.56,  0.52, p);
      tTorsoX     = THREE.MathUtils.lerp(0.16,  0.08, p);
      tTorsoRotY  = THREE.MathUtils.lerp(-0.38 * handSign, 0.78 * handSign, p);
      tRightArmX  = THREE.MathUtils.lerp(-0.85, -0.55, p);
      tLeftArmX   = THREE.MathUtils.lerp(-0.75, -0.45, p);
      tRightForeZ = THREE.MathUtils.lerp(-0.95 * handSign, 0.75 * handSign, p);
      tBatX       = THREE.MathUtils.lerp(1.55, -0.35, p);
      tBatZ       = THREE.MathUtils.lerp(-0.85 * handSign, 0.85 * handSign, p);
      window.batsmanMesh.position.z = THREE.MathUtils.lerp(window.batsmanMesh.position.z, window.BATSMAN_CREASE_Z + 0.16, p);
    } else if (style === 'DEFENSE') {
      // Forward defensive press: compact stride, soft hands, dead bat
      tLeftLegX   = THREE.MathUtils.lerp(-0.20, -0.58, p);
      tLeftKneeX  = THREE.MathUtils.lerp(0.36,  0.72, p);
      tRightLegX  = THREE.MathUtils.lerp(-0.34,  0.15, p);
      tRightKneeX = THREE.MathUtils.lerp(0.58,  0.25, p);
      tTorsoY     = THREE.MathUtils.lerp(0.56,  0.52, p);
      tTorsoX     = THREE.MathUtils.lerp(0.16,  0.28, p);
      tTorsoRotY  = THREE.MathUtils.lerp(-0.38 * handSign, 0.14 * handSign, p);
      tRightArmX  = THREE.MathUtils.lerp(-0.85, -0.35, p);
      tLeftArmX   = THREE.MathUtils.lerp(-0.75, -0.30, p);
      tRightForeZ = THREE.MathUtils.lerp(-0.95 * handSign, -0.25 * handSign, p);
      tBatX       = THREE.MathUtils.lerp(1.55,  0.55, p);
      tBatZ       = THREE.MathUtils.lerp(-0.85 * handSign, 0.10 * handSign, p);
      window.batsmanMesh.position.z = THREE.MathUtils.lerp(window.batsmanMesh.position.z, window.BATSMAN_CREASE_Z - 0.22, p);
    } else if (style === 'POWER') {
      // Helicopter / Slog: deep stride, explosive hip rotation, whippy arc
      tLeftLegX   = THREE.MathUtils.lerp(-0.20, -0.68, p);
      tLeftKneeX  = THREE.MathUtils.lerp(0.36,  0.80, p);
      tRightLegX  = THREE.MathUtils.lerp(-0.34,  0.22, p);
      tRightKneeX = THREE.MathUtils.lerp(0.58,  0.30, p);
      tTorsoY     = THREE.MathUtils.lerp(0.56,  0.50, p);
      tTorsoX     = THREE.MathUtils.lerp(0.16,  0.18, p);
      tTorsoRotY  = THREE.MathUtils.lerp(-0.38 * handSign, 0.92 * handSign, p);
      tRightArmX  = THREE.MathUtils.lerp(-0.85,  0.55, p);
      tLeftArmX   = THREE.MathUtils.lerp(-0.75,  0.65, p);
      tRightForeZ = THREE.MathUtils.lerp(-0.95 * handSign, 0.95 * handSign, p);
      tBatX       = THREE.MathUtils.lerp(1.55, -0.95, p);
      tBatZ       = THREE.MathUtils.lerp(-0.85 * handSign, 1.05 * handSign, p);
      window.batsmanMesh.position.z = THREE.MathUtils.lerp(window.batsmanMesh.position.z, window.BATSMAN_CREASE_Z - 0.28, p);
    } else {
      // Cover Drive / Lofted Drive: front-foot stride toward pitch, bat swings through toward bowler
      const isLoft = (style === 'LOFT');
      tLeftLegX   = THREE.MathUtils.lerp(-0.20, -0.70, p);
      tLeftKneeX  = THREE.MathUtils.lerp(0.36,  0.78, p);
      tRightLegX  = THREE.MathUtils.lerp(-0.34,  0.26, p);
      tRightKneeX = THREE.MathUtils.lerp(0.58,  0.22, p);
      tTorsoY     = THREE.MathUtils.lerp(0.56,  0.52, p);
      tTorsoX     = THREE.MathUtils.lerp(0.16,  isLoft ? 0.14 : 0.24, p);
      tTorsoRotY  = THREE.MathUtils.lerp(-0.38 * handSign, 0.50 * handSign, p);
      tRightArmX  = THREE.MathUtils.lerp(-0.85,  isLoft ? 0.45 : 0.22, p);
      tLeftArmX   = THREE.MathUtils.lerp(-0.75,  isLoft ? 0.55 : 0.35, p);
      tRightForeZ = THREE.MathUtils.lerp(-0.95 * handSign, 0.65 * handSign, p);
      tRightForeX = THREE.MathUtils.lerp(-0.50,  0.15, p);
      tBatX       = THREE.MathUtils.lerp(1.55,  isLoft ? -0.90 : -0.45, p);
      tBatZ       = THREE.MathUtils.lerp(-0.85 * handSign, 0.85 * handSign, p);
      window.batsmanMesh.position.z = THREE.MathUtils.lerp(window.batsmanMesh.position.z, window.BATSMAN_CREASE_Z - 0.34, p);
    }

    tRightHandX = 0.55 * p;
    tLeftHandX  = 0.40 * p;
    if (window.swingT >= 1) { window.swingPhase = 3; window.swingT = 0; }
  } else if (window.swingPhase === 3) {
    // Phase 3: Follow-through — high finish & balanced recovery
    window.swingT += dt * 2.5;
    const p = Math.min(window.swingT, 1);
    const isDef = (style === 'DEFENSE');

    tHeadY      = handSign * (Math.PI / 2.2);
    tLeftLegZ   = -0.14;
    tRightLegZ  =  0.14;
    tLeftLegX   = THREE.MathUtils.lerp(isBackFootShot ? -0.15 : -0.65, -0.22, p);
    tLeftKneeX  = THREE.MathUtils.lerp(isBackFootShot ?  0.24 :  0.75,  0.40, p);
    tRightLegX  = THREE.MathUtils.lerp(isBackFootShot ? -0.55 :  0.24, -0.22, p);
    tRightKneeX = THREE.MathUtils.lerp(isBackFootShot ?  0.80 :  0.22,  0.40, p);

    tRightForeZ = THREE.MathUtils.lerp(0.65 * handSign, -0.50 * handSign, p);
    tRightForeX = THREE.MathUtils.lerp(0.15, -0.60, p);
    tRightArmX  = THREE.MathUtils.lerp(0.25, -0.35, p);
    tLeftArmX   = THREE.MathUtils.lerp(0.35, -0.40, p);
    tTorsoRotY  = THREE.MathUtils.lerp(0.50 * handSign, 0.15 * handSign, p);
    tTorsoX     = THREE.MathUtils.lerp(0.22, 0.14, p);
    tTorsoY     = THREE.MathUtils.lerp(0.52, 0.56, p);
    tBatX       = THREE.MathUtils.lerp(isDef ? 0.55 : -0.50, isDef ? 0.90 : 0.85, p);
    tBatZ       = THREE.MathUtils.lerp(0.85 * handSign, -0.45 * handSign, p);
    tRightHandX = 0.30 * (1 - p);
    tLeftHandX  = 0.20 * (1 - p);

    if (window.swingT >= 1) { window.swingPhase = 0; window.swingT = 0; }
  } else if (isReadyToBat) {
    // Phase 0 (Active Ready Guard Stance): side-on, upright-athletic, elbow toward bowler, bat angled back toward keeper
    const tap = Math.sin(t * 4.2) * 0.04;
    const breathe = Math.sin(t * 2.4) * 0.01;

    tHeadY      = handSign * (Math.PI / 2.2); // Turn head to look at bowler over front shoulder!
    tHeadX      = 0.04;
    tLeftLegX   = -0.22;
    tRightLegX  = -0.22;
    tLeftKneeX  =  0.40;
    tRightKneeX =  0.40;
    tLeftLegZ   = -0.14;
    tRightLegZ  =  0.14;

    tTorsoX     =  0.14 + breathe; // Upright athletic poise, NOT hunched!
    tTorsoY     =  0.56 - breathe * 0.4;
    tTorsoRotY  =  0.08 * handSign;

    // Lead arm (+X = bowler side): shoulder & elbow point toward bowler, forearm crosses to grip
    tRightArmX  = -0.38 + tap * 0.4;
    tRightArmZ  =  0.34 * handSign;
    tRightForeX = -0.78 + tap * 0.6;
    tRightForeZ = -0.75 * handSign;

    // Trail arm (-X = keeper side): reaches across to bottom of bat handle
    tLeftArmX   = -0.46 + tap * 0.3;
    tLeftArmZ   = -0.18 * handSign;
    tLeftForeX  = -0.82 + tap * 0.5;
    tLeftForeZ  =  0.68 * handSign;

    // Bat: handle at front hands, blade/toe angled cleanly above the crease (never inside ground)
    tBatX       =  0.72 + tap;
    tBatY       =  0.15 * handSign;
    tBatZ       = -0.35 * handSign;
  } else {
    // Standing / Talking / Main Menu / Between Overs: upright relaxed posture
    const breathe = Math.sin(t * 1.8) * 0.008;
    tTorsoX     = 0.02 + breathe;
    tTorsoY     = 0.60;
    tLeftLegX   = -0.04;
    tRightLegX  = -0.04;
    tLeftKneeX  = 0.08;
    tRightKneeX = 0.08;
    tLeftLegZ   = -0.08;
    tRightLegZ  = 0.08;
    tHeadY      = 0.0;
    tRightArmX  = -0.22;
    tRightArmZ  =  0.10 * handSign;
    tRightForeX = -0.55;
    tLeftArmX   = -0.10;
    tLeftArmZ   = -0.10 * handSign;
    tLeftForeX  = -0.25;
    tBatX       =  0.65;
    tBatZ       =  0.18;
  }

  // Apply stance & running orientation (Arrow keys ONLY move batsman)
  const moveDirX = (window.MATCH.userIsBatting && window.gameState === window.STATES.BOWL_READY)
    ? (window.keys.arrowLeft ? -1 : window.keys.arrowRight ? 1 : 0)
    : 0;
  const moveDirZ = (window.MATCH.userIsBatting && window.gameState === window.STATES.BOWL_READY)
    ? (window.keys.arrowUp ? -1 : window.keys.arrowDown ? 1 : 0)
    : 0;
  const isMoving = isPlaying && (Math.abs(moveDirX) > 0.05 || Math.abs(moveDirZ) > 0.05) && window.runningState === 'idle';

  if (window.runningState !== 'idle') {
    // Running between wickets: biomechanical sprint (hip + knee clearance + elbow flexion + torso twist)
    const runRot = (window.runningState === 'called') ? Math.PI : 0;
    window.batsmanMesh.rotation.y = THREE.MathUtils.lerp(window.batsmanMesh.rotation.y, runRot, 0.2);
    const w = t * 13.5;
    tLeftLegX   = Math.sin(w) * 0.76;
    tRightLegX  = Math.sin(w + Math.PI) * 0.76;
    tLeftKneeX  = Math.max(0.10, 0.44 + Math.sin(w - 0.9) * 0.54);
    tRightKneeX = Math.max(0.10, 0.44 + Math.sin(w + Math.PI - 0.9) * 0.54);
    tLeftArmX   = -Math.sin(w) * 0.62;
    tRightArmX  =  Math.sin(w) * 0.62;
    tLeftForeX  = -0.75 - Math.max(0, -Math.sin(w)) * 0.45;
    tRightForeX = -0.75 - Math.max(0,  Math.sin(w)) * 0.45;
    tLeftForeZ  = 0.0;
    tRightForeZ = 0.0;
    tTorsoX     = 0.16;
    tTorsoY     = 0.58 + Math.abs(Math.cos(w)) * 0.045;
    tTorsoRotY  = -Math.sin(w) * 0.09;
    tHeadY      = 0;
    tBatX       = 0.55;
  } else {
    // Maintain authentic side-on cricket stance orientation while playing
    if (isReadyToBat || window.swingPhase > 0) {
      const guardRotY = handSign * (Math.PI / 2);
      window.batsmanMesh.rotation.y = THREE.MathUtils.lerp(window.batsmanMesh.rotation.y, guardRotY, 0.18);
    }

    if (isMoving && window.swingPhase === 0) {
      // Biomechanical crease walk: thigh, knee bend, ankle & hip counter-sway
      const w = t * 9.5;
      tLeftLegX   = -0.14 + Math.sin(w) * 0.42;
      tRightLegX  = -0.14 + Math.sin(w + Math.PI) * 0.42;
      tLeftKneeX  =  Math.max(0.14, 0.38 + Math.sin(w - 0.85) * 0.40);
      tRightKneeX =  Math.max(0.14, 0.38 + Math.sin(w + Math.PI - 0.85) * 0.40);
      tLeftLegZ   = -0.14;
      tRightLegZ  =  0.14;
      tTorsoY     =  0.57 + Math.abs(Math.cos(w)) * 0.025;
      tTorsoRotZ  =  Math.sin(w) * 0.03;
    }
  }

  // Smoothly interpolate all joints
  const lerpRate = window.swingPhase === 2 ? 0.38 : 0.18;
  const batTorsoOffset = (parts.torsoBaseY || 0.6) - 0.6;
  torso.rotation.x        = THREE.MathUtils.lerp(torso.rotation.x, tTorsoX, lerpRate);
  torso.rotation.y        = THREE.MathUtils.lerp(torso.rotation.y, tTorsoRotY, lerpRate);
  torso.rotation.z        = THREE.MathUtils.lerp(torso.rotation.z, tTorsoRotZ, lerpRate);
  torso.position.y        = THREE.MathUtils.lerp(torso.position.y, tTorsoY + batTorsoOffset, lerpRate);

  leftLeg.rotation.x      = THREE.MathUtils.lerp(leftLeg.rotation.x, tLeftLegX, lerpRate);
  rightLeg.rotation.x     = THREE.MathUtils.lerp(rightLeg.rotation.x, tRightLegX, lerpRate);
  leftLeg.rotation.z      = THREE.MathUtils.lerp(leftLeg.rotation.z, tLeftLegZ, lerpRate);
  rightLeg.rotation.z     = THREE.MathUtils.lerp(rightLeg.rotation.z, tRightLegZ, lerpRate);

  if (leftLowerLeg)  leftLowerLeg.rotation.x  = THREE.MathUtils.lerp(leftLowerLeg.rotation.x,  tLeftKneeX,  lerpRate);
  if (rightLowerLeg) rightLowerLeg.rotation.x = THREE.MathUtils.lerp(rightLowerLeg.rotation.x, tRightKneeX, lerpRate);

  rightArm.rotation.x     = THREE.MathUtils.lerp(rightArm.rotation.x, tRightArmX, lerpRate);
  rightArm.rotation.z     = THREE.MathUtils.lerp(rightArm.rotation.z, tRightArmZ, lerpRate);
  leftArm.rotation.x      = THREE.MathUtils.lerp(leftArm.rotation.x,  tLeftArmX,  lerpRate);
  leftArm.rotation.z      = THREE.MathUtils.lerp(leftArm.rotation.z,  tLeftArmZ,  lerpRate);

  rightForearm.rotation.x = THREE.MathUtils.lerp(rightForearm.rotation.x, tRightForeX, lerpRate);
  rightForearm.rotation.z = THREE.MathUtils.lerp(rightForearm.rotation.z, tRightForeZ, lerpRate);
  leftForearm.rotation.x  = THREE.MathUtils.lerp(leftForearm.rotation.x,  tLeftForeX,  lerpRate);
  leftForearm.rotation.z  = THREE.MathUtils.lerp(leftForearm.rotation.z,  tLeftForeZ,  lerpRate);

  if (head) {
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, tHeadY, 0.16);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, tHeadX, 0.16);
  }

  if (bat) {
    bat.rotation.x = THREE.MathUtils.lerp(bat.rotation.x, tBatX, lerpRate);
    bat.rotation.y = THREE.MathUtils.lerp(bat.rotation.y, tBatY, lerpRate);
    bat.rotation.z = THREE.MathUtils.lerp(bat.rotation.z, tBatZ, lerpRate);
  }

  if (leftHand)  leftHand.rotation.x  = THREE.MathUtils.lerp(leftHand.rotation.x,  tLeftHandX,  0.22);
  if (rightHand) rightHand.rotation.x = THREE.MathUtils.lerp(rightHand.rotation.x, tRightHandX, 0.22);

  if (leftFoot) {
    const footTarget = -leftLeg.rotation.x * 0.35 - (leftLowerLeg ? leftLowerLeg.rotation.x * 0.25 : 0);
    leftFoot.rotation.x = THREE.MathUtils.lerp(leftFoot.rotation.x, footTarget, 0.2);
  }
  if (rightFoot) {
    const footTarget = -rightLeg.rotation.x * 0.35 - (rightLowerLeg ? rightLowerLeg.rotation.x * 0.25 : 0);
    rightFoot.rotation.x = THREE.MathUtils.lerp(rightFoot.rotation.x, footTarget, 0.2);
  }
}

function updateOtherPlayers(dt) {
  if (window.tossCutsceneActive || window.entranceCutsceneActive || window.wicketCutsceneActive || window.drsActive || window.runoutActive) return;
  const THREE = window.THREE;
  const time = window.clock.getElapsedTime();

  // Wicketkeeper crouch / stance
  if (window.keeperMesh) {
    if (window.keeperMesh.isFBX) {
      const kb = getFBXBones(window.keeperMesh);
      if (window.keeperHasBall) {
        if (kb.leftUpLeg) kb.leftUpLeg.rotation.x = -0.6;
        if (kb.rightUpLeg) kb.rightUpLeg.rotation.x = -0.6;
        if (kb.leftLeg) kb.leftLeg.rotation.x = 1.0;
        if (kb.rightLeg) kb.rightLeg.rotation.x = 1.0;
        if (kb.leftArm) kb.leftArm.rotation.set(-1.0, 0.2, 1.25);
        if (kb.rightArm) kb.rightArm.rotation.set(-1.0, -0.2, -1.25);
        if (kb.leftForeArm) kb.leftForeArm.rotation.set(-0.3, 0, 0);
        if (kb.rightForeArm) kb.rightForeArm.rotation.set(-0.3, 0, 0);
      } else {
        setKeeperStance(kb);
        if (window.gameState === window.STATES.MISS && window.ballBody) {
          const ballPos = window.ballBody.position;
          if (ballPos.z > 1.8 && ballPos.z < 3.2) {
            if (kb.leftArm) kb.leftArm.rotation.set(0.9, 0.2, 1.25);
            if (kb.rightArm) kb.rightArm.rotation.set(0.9, -0.2, -1.25);
            if (kb.leftForeArm) kb.leftForeArm.rotation.set(-0.2, 0, 0);
            if (kb.rightForeArm) kb.rightForeArm.rotation.set(-0.2, 0, 0);
          }
        }
      }
    } else if (window.keeperMesh.parts) {
      const p = window.keeperMesh.parts;
      const kBreathe = Math.sin(time * 2.8) * 0.015;
      p.torso.position.y = 0.35 - kBreathe * 0.5;
      p.torso.rotation.x = 0.68 + kBreathe;
      
      p.leftLeg.rotation.set(-0.98, 0, -0.10);
      p.rightLeg.rotation.set(-0.98, 0, 0.10);
      p.leftLowerLeg.rotation.x = 1.22;
      p.rightLowerLeg.rotation.x = 1.22;
      
      p.leftArm.rotation.x = 0.62 + kBreathe;
      p.rightArm.rotation.x = 0.62 + kBreathe;
      p.leftForearm.rotation.x = -0.82;
      p.rightForearm.rotation.x = -0.82;
      if (p.head) p.head.rotation.x = -0.35; // Keep eyes up on the ball
      
      // Animate wrists and ankles for procedural keeper
      if (p.leftHand) p.leftHand.rotation.x = -0.3;
      if (p.rightHand) p.rightHand.rotation.x = -0.3;
      if (p.leftFoot) p.leftFoot.rotation.x = 0.8;
      if (p.rightFoot) p.rightFoot.rotation.x = 0.8;
    }
  }

  // Non-striker runner
  if (window.nonStrikerMesh) {
    const isRunning = (window.runningState === 'called' || window.runningState === 'completing' || window.runningState === 'cancelled');
    if (window.nonStrikerMesh.isFBX) {
      const bones = getFBXBones(window.nonStrikerMesh);
      if (isRunning) {
        animateRunningCycle(bones, time, 1.3);
        const nsTargetRot = (window.runningState === 'called') ? 0 : Math.PI;
        window.nonStrikerMesh.rotation.y = THREE.MathUtils.lerp(window.nonStrikerMesh.rotation.y, nsTargetRot, 0.15);
      } else {
        window.nonStrikerMesh.playAnimation('idle', { crossFade: 0.3 });
        if (bones.hips) bones.hips.rotation.set(0, 0, 0);
        if (bones.spine) bones.spine.rotation.set(0.05, 0, 0);
        if (bones.leftArm) bones.leftArm.rotation.set(0.2, 0, 0.1);
        if (bones.rightArm) bones.rightArm.rotation.set(0.2, 0, -0.1);
        window.nonStrikerMesh.rotation.y = THREE.MathUtils.lerp(window.nonStrikerMesh.rotation.y, 0, 0.15);
        window.nonStrikerMesh.position.z = THREE.MathUtils.lerp(window.nonStrikerMesh.position.z, window.nonStrikerStartZ, 0.15);
      }
    } else if (window.nonStrikerMesh.parts) {
      const p = window.nonStrikerMesh.parts;
      const baseY = p.torsoBaseY || 0.6;
      if (isRunning) {
        const w = time * 13.5;
        p.leftLeg.rotation.x  = Math.sin(w) * 0.74;
        p.rightLeg.rotation.x = Math.sin(w + Math.PI) * 0.74;
        if (p.leftLowerLeg)  p.leftLowerLeg.rotation.x  = Math.max(0.10, 0.44 + Math.sin(w - 0.9) * 0.52);
        if (p.rightLowerLeg) p.rightLowerLeg.rotation.x = Math.max(0.10, 0.44 + Math.sin(w + Math.PI - 0.9) * 0.52);
        p.leftArm.rotation.x  = -Math.sin(w) * 0.58;
        p.rightArm.rotation.x =  Math.sin(w) * 0.58;
        if (p.leftForearm)  p.leftForearm.rotation.x  = -0.75 - Math.max(0, -Math.sin(w)) * 0.42;
        if (p.rightForearm) p.rightForearm.rotation.x = -0.75 - Math.max(0,  Math.sin(w)) * 0.42;
        p.torso.position.y    = baseY + Math.abs(Math.cos(w)) * 0.045;
        p.torso.rotation.y    = -Math.sin(w) * 0.08;
        
        const nsTargetRot = (window.runningState === 'called') ? 0 : Math.PI;
        window.nonStrikerMesh.rotation.y = THREE.MathUtils.lerp(window.nonStrikerMesh.rotation.y, nsTargetRot, 0.15);
      } else {
        p.leftLeg.rotation.x  = THREE.MathUtils.lerp(p.leftLeg.rotation.x,  0, 0.15);
        p.rightLeg.rotation.x = THREE.MathUtils.lerp(p.rightLeg.rotation.x, 0, 0.15);
        if (p.leftLowerLeg)  p.leftLowerLeg.rotation.x  = THREE.MathUtils.lerp(p.leftLowerLeg.rotation.x,  0.08, 0.15);
        if (p.rightLowerLeg) p.rightLowerLeg.rotation.x = THREE.MathUtils.lerp(p.rightLowerLeg.rotation.x, 0.08, 0.15);
        p.leftArm.rotation.x  = THREE.MathUtils.lerp(p.leftArm.rotation.x,  -0.12, 0.15);
        p.rightArm.rotation.x = THREE.MathUtils.lerp(p.rightArm.rotation.x, -0.12, 0.15);
        if (p.leftForearm)  p.leftForearm.rotation.x  = THREE.MathUtils.lerp(p.leftForearm.rotation.x,  -0.30, 0.15);
        if (p.rightForearm) p.rightForearm.rotation.x = THREE.MathUtils.lerp(p.rightForearm.rotation.x, -0.30, 0.15);
        p.torso.position.y    = THREE.MathUtils.lerp(p.torso.position.y, baseY, 0.15);
        p.torso.rotation.y    = THREE.MathUtils.lerp(p.torso.rotation.y, 0, 0.15);
        
        window.nonStrikerMesh.rotation.y = THREE.MathUtils.lerp(window.nonStrikerMesh.rotation.y, 0, 0.15);
        window.nonStrikerMesh.position.z = THREE.MathUtils.lerp(window.nonStrikerMesh.position.z, window.nonStrikerStartZ, 0.15);
      }

      // Animate non-striker runner wrists and ankles dynamically
      if (p.leftFoot) {
        const footTarget = p.leftLeg.rotation.x > 0 ? -0.18 : 0.35 * Math.abs(p.leftLeg.rotation.x);
        p.leftFoot.rotation.x = THREE.MathUtils.lerp(p.leftFoot.rotation.x, footTarget, 0.2);
      }
      if (p.rightFoot) {
        const footTarget = p.rightLeg.rotation.x > 0 ? -0.18 : 0.35 * Math.abs(p.rightLeg.rotation.x);
        p.rightFoot.rotation.x = THREE.MathUtils.lerp(p.rightFoot.rotation.x, footTarget, 0.2);
      }
      if (p.leftHand) {
        p.leftHand.rotation.x = THREE.MathUtils.lerp(p.leftHand.rotation.x, -p.leftArm.rotation.x * 0.35, 0.2);
      }
      if (p.rightHand) {
        p.rightHand.rotation.x = THREE.MathUtils.lerp(p.rightHand.rotation.x, -p.rightArm.rotation.x * 0.35, 0.2);
      }
    }
  }

  // Umpires static stances and signaling
  if (window.umpireMain && window.umpireMain.parts) {
    const p = window.umpireMain.parts;
    p.leftLeg.rotation.x = 0;
    p.rightLeg.rotation.x = 0;
    
    if (window.umpireSignalType === 'four') {
      // Four runs: wave arms down and cross them horizontally
      const cycle = time * 8;
      p.leftArm.rotation.set(-1.0, 0, -1.0 + Math.sin(cycle) * 0.4);
      p.rightArm.rotation.set(-1.0, 0, 1.0 - Math.sin(cycle) * 0.4);
    } else if (window.umpireSignalType === 'six') {
      // Six runs: raise both arms straight up above head
      p.leftArm.rotation.set(-Math.PI * 0.95, 0, 0.05);
      p.rightArm.rotation.set(-Math.PI * 0.95, 0, -0.05);
    } else if (window.umpireSignalType === 'out') {
      // Out: raise right index finger straight up, left arm down
      p.leftArm.rotation.set(-0.3, 0, -0.1);
      p.rightArm.rotation.set(-Math.PI * 0.9, 0, -0.05);
    } else if (window.umpireSignalType === 'third_umpire') {
      // Third umpire: draw a TV screen shape in front of chest (raise arms bent forward)
      p.leftArm.rotation.set(-1.2, 0.3, -0.2);
      p.rightArm.rotation.set(-1.2, -0.3, 0.2);
    } else {
      // Default idle stance
      p.leftArm.rotation.set(-0.3, 0, -0.1);
      p.rightArm.rotation.set(-0.3, 0, 0.1);
    }
  }

  if (window.umpireSquareLeg && window.umpireSquareLeg.parts) {
    const p = window.umpireSquareLeg.parts;
    p.leftLeg.rotation.x = 0;
    p.rightLeg.rotation.x = 0;
    p.leftArm.rotation.set(-0.3, 0, -0.1);
    p.rightArm.rotation.set(-0.3, 0, 0.1);
  }
}

function animateRunningCycle(bones, time, speedMultiplier = 1.0) {
  if (!bones.hips) return;
  bones.hips.rotation.set(0, 0, 0);
  
  const w = time * 14 * speedMultiplier;
  
  // Thigh swing
  if (bones.leftUpLeg) bones.leftUpLeg.rotation.set(Math.sin(w) * 0.75, 0, 0);
  if (bones.rightUpLeg) bones.rightUpLeg.rotation.set(-Math.sin(w) * 0.75, 0, 0);
  
  // Knee bend
  if (bones.leftLeg) bones.leftLeg.rotation.set(Math.max(0, Math.sin(w + Math.PI)) * 0.65, 0, 0);
  if (bones.rightLeg) bones.rightLeg.rotation.set(Math.max(0, Math.sin(w)) * 0.65, 0, 0);
  
  // Arm swing (swing X, Z remains at 1.4 / -1.4 base)
  if (bones.leftArm) bones.leftArm.rotation.set(-Math.sin(w) * 0.58, 0, 1.4 + 0.12);
  if (bones.rightArm) bones.rightArm.rotation.set(Math.sin(w) * 0.58, 0, -1.4 - 0.12);
  
  // Forearms bent
  if (bones.leftForeArm) bones.leftForeArm.rotation.set(-0.4, 0, 0);
  if (bones.rightForeArm) bones.rightForeArm.rotation.set(-0.4, 0, 0);
  
  // Spine lean forward
  if (bones.spine) bones.spine.rotation.set(0.12, 0, 0);
  if (bones.spine1) bones.spine1.rotation.set(0.08, 0, 0);
  
  // Bat Pivot: hold bat forward and down while running
  if (bones.bat) bones.bat.rotation.set(-0.8, 0.1, 0.2);
}

function setKeeperStance(bones) {
  if (!bones.hips) return;

  // Keeper ready stance with deep crouch
  if (bones.leftUpLeg) bones.leftUpLeg.rotation.x = -0.8;
  if (bones.rightUpLeg) bones.rightUpLeg.rotation.x = -0.8;

  if (bones.leftLeg) bones.leftLeg.rotation.x = 1.3;
  if (bones.rightLeg) bones.rightLeg.rotation.x = 1.3;

  // Lean forward
  if (bones.spine) bones.spine.rotation.x = 0.25;
  if (bones.spine1) bones.spine1.rotation.x = 0.15;

  // Arms forward ready to catch: hang down (z = 1.25 / -1.25) and point forward/up (x = 0.6 / 0.6)
  if (bones.leftArm) bones.leftArm.rotation.set(0.6, 0.2, 1.25);
  if (bones.rightArm) bones.rightArm.rotation.set(0.6, -0.2, -1.25);

  if (bones.leftForeArm) bones.leftForeArm.rotation.set(-0.8, 0, 0);
  if (bones.rightForeArm) bones.rightForeArm.rotation.set(-0.8, 0, 0);

  // Hands inward
  if (bones.leftHand) bones.leftHand.rotation.z = 0.2;
  if (bones.rightHand) bones.rightHand.rotation.z = -0.2;
}

function setBattingGuardPose(bones, isLeft = false) {
  if (!bones.hips) return;

  // Sideways stance: rotate hips by Math.PI / 2 (or -Math.PI / 2 if left-handed)
  bones.hips.rotation.set(0, isLeft ? -Math.PI / 2 : Math.PI / 2, 0);

  // Athletic cricket knee bend & balanced base
  if (bones.leftUpLeg) bones.leftUpLeg.rotation.set(-0.32, 0, 0);
  if (bones.rightUpLeg) bones.rightUpLeg.rotation.set(-0.32, 0, 0);
  if (bones.leftLeg) bones.leftLeg.rotation.set(0.52, 0, 0);
  if (bones.rightLeg) bones.rightLeg.rotation.set(0.52, 0, 0);

  // Athletic forward torso lean over the ball
  if (bones.spine) bones.spine.rotation.set(0.22, 0, 0);
  if (bones.spine1) bones.spine1.rotation.set(0.10, 0, 0);

  if (isLeft) {
    // Lead arm is RightArm (high front elbow), Trail arm is LeftArm
    if (bones.rightArm) bones.rightArm.rotation.set(0.25, 0.12, -1.32);
    if (bones.rightForeArm) bones.rightForeArm.rotation.set(-1.05, 0, 0);

    if (bones.leftArm) bones.leftArm.rotation.set(-0.22, -0.12, 1.32);
    if (bones.leftForeArm) bones.leftForeArm.rotation.set(-0.78, 0, 0);
  } else {
    // Lead arm is LeftArm (high front elbow), Trail arm is RightArm
    if (bones.leftArm) bones.leftArm.rotation.set(0.25, -0.12, 1.32);
    if (bones.leftForeArm) bones.leftForeArm.rotation.set(-1.05, 0, 0);

    if (bones.rightArm) bones.rightArm.rotation.set(-0.22, 0.12, -1.32);
    if (bones.rightForeArm) bones.rightForeArm.rotation.set(-0.78, 0, 0);
  }

  // Bat Pivot - poised ready for tap/backlift
  if (bones.bat) {
    bones.bat.rotation.set(-1.55, 0.12, 0);
  }
}

function updateTossCaptainsAnimation(dt) {
  const THREE = window.THREE;
  if (!window.tossCutsceneActive) return;

  const batsman = window.batsmanMesh;
  const bowler = window.bowlerMesh;

  if (batsman) {
    // Position Home Captain at (-0.6, 0, -10.0)
    batsman.position.set(-0.6, 0, -10.0);
    batsman.rotation.set(0, Math.PI / 2, 0); // facing right
    batsman.visible = true;

    // Pose Home Captain
    if (batsman.isFBX) {
      const bones = getFBXBones(batsman);
      if (bones) {
        if (bones.hips) bones.hips.rotation.set(0, 0, 0);
        if (bones.spine) bones.spine.rotation.set(0.05, 0, 0);
        if (bones.leftUpLeg) bones.leftUpLeg.rotation.set(0, 0, 0);
        if (bones.rightUpLeg) bones.rightUpLeg.rotation.set(0, 0, 0);
        // Put hands relaxed at sides or on waist
        if (bones.leftArm) bones.leftArm.rotation.set(0.3, 0, 0.15);
        if (bones.rightArm) bones.rightArm.rotation.set(0.3, 0, -0.15);
        if (bones.leftForeArm) bones.leftForeArm.rotation.set(-0.2, 0, 0);
        if (bones.rightForeArm) bones.rightForeArm.rotation.set(-0.2, 0, 0);
        // Hide bat blade during coin toss if it's attached
        if (bones.bat) bones.bat.scale.set(0, 0, 0);
      }
    } else if (batsman.parts) {
      const p = batsman.parts;
      if (p.leftLeg) p.leftLeg.rotation.x = 0;
      if (p.rightLeg) p.rightLeg.rotation.x = 0;
      if (p.leftArm) p.leftArm.rotation.set(0.1, 0, 0.1);
      if (p.rightArm) p.rightArm.rotation.set(0.1, 0, -0.1);
      if (p.torso) p.torso.position.y = p.torsoBaseY || 0.6;
      if (p.bat) p.bat.scale.set(0, 0, 0);
    }
  }

  if (bowler) {
    // Position Away Captain at (0.6, 0, -10.0)
    bowler.position.set(0.6, 0, -10.0);
    bowler.rotation.set(0, -Math.PI / 2, 0); // facing left
    bowler.visible = true;

    // Calculate dynamic arm rotation based on toss coin state
    const state = window.tossCoinState || 'idle';
    const time = window.tossCoinTime || 0;
    
    // Left arm rotations (X, Y, Z)
    let leftArmRot = { x: 0.2, y: 0.2, z: 0.5 };
    let leftForeArmRot = { x: -0.5, y: 0, z: 0 };
    let simpleLeftArmRot = { x: 0.25, y: 0.2, z: 0.2 };

    if (state === 'idle') {
      // Hold coin forward/up in hand (extended further to match palm sphere at 0.22, 0.93, -10.0)
      leftArmRot = { x: -0.9, y: -0.2, z: 1.25 };
      leftForeArmRot = { x: -0.7, y: 0, z: 0 };
      simpleLeftArmRot = { x: -1.1, y: -0.45, z: 0.4 };
    } else if (state === 'flipping') {
      if (time < 0.25) {
        const t = time / 0.25;
        // Swing arm up
        leftArmRot = {
          x: THREE.MathUtils.lerp(-0.9, -1.9, t),
          y: -0.2,
          z: 1.25
        };
        leftForeArmRot = {
          x: THREE.MathUtils.lerp(-0.7, -0.2, t),
          y: 0,
          z: 0
        };
        simpleLeftArmRot = {
          x: THREE.MathUtils.lerp(-1.1, -2.1, t),
          y: -0.45,
          z: 0.4
        };
      } else {
        const t2 = Math.min(1.0, (time - 0.25) / 0.25);
        // Settle back to relaxed pose
        leftArmRot = {
          x: THREE.MathUtils.lerp(-1.9, 0.2, t2),
          y: THREE.MathUtils.lerp(-0.2, 0.2, t2),
          z: THREE.MathUtils.lerp(1.25, 0.5, t2)
        };
        leftForeArmRot = {
          x: THREE.MathUtils.lerp(-0.2, -0.5, t2),
          y: 0,
          z: 0
        };
        simpleLeftArmRot = {
          x: THREE.MathUtils.lerp(-2.1, 0.25, t2),
          y: THREE.MathUtils.lerp(-0.45, 0.2, t2),
          z: THREE.MathUtils.lerp(0.4, 0.2, t2)
        };
      }
    } else {
      // Relaxed standard pose
      leftArmRot = { x: 0.2, y: 0.2, z: 0.5 };
      leftForeArmRot = { x: -0.5, y: 0, z: 0 };
      simpleLeftArmRot = { x: 0.25, y: 0.2, z: 0.2 };
    }

    // Pose Away Captain
    if (bowler.isFBX) {
      const bones = getFBXBones(bowler);
      if (bones) {
        if (bones.hips) bones.hips.rotation.set(0, 0, 0);
        if (bones.spine) bones.spine.rotation.set(0.05, 0, 0);
        if (bones.leftUpLeg) bones.leftUpLeg.rotation.set(0, 0, 0);
        if (bones.rightUpLeg) bones.rightUpLeg.rotation.set(0, 0, 0);
        
        // Dynamic left arm
        if (bones.leftArm) bones.leftArm.rotation.set(leftArmRot.x, leftArmRot.y, leftArmRot.z);
        if (bones.leftForeArm) bones.leftForeArm.rotation.set(leftForeArmRot.x, leftForeArmRot.y, leftForeArmRot.z);
        
        // Static right arm
        if (bones.rightArm) bones.rightArm.rotation.set(0.2, -0.2, -0.5);
        if (bones.rightForeArm) bones.rightForeArm.rotation.set(-0.5, 0, 0);
        if (bones.bat) bones.bat.scale.set(0, 0, 0);
      }
    } else if (bowler.parts) {
      const p = bowler.parts;
      if (p.leftLeg) p.leftLeg.rotation.x = 0;
      if (p.rightLeg) p.rightLeg.rotation.x = 0;
      
      // Dynamic left arm
      if (p.leftArm) p.leftArm.rotation.set(simpleLeftArmRot.x, simpleLeftArmRot.y, simpleLeftArmRot.z);
      
      // Static right arm
      if (p.rightArm) p.rightArm.rotation.set(0.25, -0.2, -0.2);
      if (p.torso) p.torso.position.y = p.torsoBaseY || 0.6;
      if (p.bat) p.bat.scale.set(0, 0, 0);
    }
  }
}

// Expose globally
window.getFBXBones = getFBXBones;
window.updateBowlerAnimation = updateBowlerAnimation;
window.updateBatsmanAnimation = updateBatsmanAnimation;
window.updateOtherPlayers = updateOtherPlayers;
window.animateRunningCycle = animateRunningCycle;
window.setKeeperStance = setKeeperStance;
window.setBattingGuardPose = setBattingGuardPose;
window.updateTossCaptainsAnimation = updateTossCaptainsAnimation;
