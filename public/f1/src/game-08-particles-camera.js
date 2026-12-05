  function updateParticles(delta) {
    updateDebris(delta);
    if (window.particlesEnabled === false) {
      particles.forEach(p => {
        scene.remove(p.mesh);
      });
      particles.length = 0;
      return;
    }
    particles.forEach((p, idx) => {
      p.mesh.position.add(p.velocity.clone().multiplyScalar(delta));
      p.mesh.scale.multiplyScalar(0.92);
      p.life -= p.decay;
      if (p.life <= 0.0) {
        scene.remove(p.mesh);
        particles.splice(idx, 1);
      }
    });
  }

  let lastCameraOwner = null;
  window.claimCameraOwner = function(owner) {
    if (owner !== lastCameraOwner) {
      console.warn(
        "[CAMERA OWNER CHANGE]",
        {
          from: lastCameraOwner,
          to: owner,
          session: typeof currentSessionIndex !== 'undefined' ? ["PRACTICE", "QUALIFYING", "RACE"][currentSessionIndex] : null,
          raceState: typeof raceState !== 'undefined' ? raceState : (window.raceState || null),
          formationActive: typeof window.formationLapActive !== 'undefined' ? window.formationLapActive : null,
          inPitLane: (playerKart ? playerKart.inPitLane : null),
          driveOutAutopilot: (playerKart ? playerKart.driveOutAutopilot : null)
        }
      );
      lastCameraOwner = owner;
    }
    window.__cameraOwnerThisFrame = owner;
  };

  function updateCameraFollow() {
    if (postRaceActive || isStartingSequence) return;

    // Live Spectator Broadcast POV for retired/DNF player
    if (window.spectatorModeActive && window.spectatorTargetCar && window.spectatorTargetCar.mesh) {
      camera.up.set(0, 1, 0);
      if (typeof window.claimCameraOwner === 'function') {
        window.claimCameraOwner("SPECTATOR_POV");
      }
      const tCar = window.spectatorTargetCar;
      const tPos = tCar.mesh.position;
      const rotY = tCar.mesh.rotation.y;
      const forward = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY)).normalize();
      
      const camPos = tPos.clone()
        .add(forward.clone().multiplyScalar(-5.4))
        .add(new THREE.Vector3(0, 2.1, 0));
      camera.position.lerp(camPos, 0.12);
      camera.lookAt(tPos.clone().add(new THREE.Vector3(0, 0.65, 0)));
      camera.updateProjectionMatrix();

      if (typeof updateSpectatorHUD === 'function') {
        updateSpectatorHUD();
      }
      return;
    }

    const pPos = playerKart.mesh.position;
    
    // Cinematic on-board rollout camera inside garage and exiting through doors (Zero Wall Clipping!)
    const inGarage = (playerKart.qualifyingState === "GARAGE");
    const isExitingGarage = Boolean(playerKart.isExitingGarage || (playerKart.inPitLane && playerKart.sideOffset !== undefined && playerKart.sideOffset > 13.0));

    if ((inGarage || isExitingGarage) && pitCurve) {
      camera.up.set(0, 1, 0);
      window.claimCameraOwner("GARAGE_ROLLOUT");

      const hd = playerKart.heading !== undefined ? playerKart.heading : 0;
      const forward = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd)).normalize();

      // Real F1 Broadcast T-Cam position (mounted at roll-hoop apex, y = 1.18, z = +0.18 forward of airbox)
      // Completely avoids showing any airbox or T-cam box in front of the lens!
      const camPos = pPos.clone()
        .add(forward.clone().multiplyScalar(0.18))
        .add(new THREE.Vector3(0, 1.18, 0));

      if (playerKart.mesh && playerKart.mesh.tCam) {
        playerKart.mesh.tCam.visible = false;
      }
      if (playerKart.mesh && playerKart.mesh.playerArrow) {
        playerKart.mesh.playerArrow.visible = false;
      }

      camera.position.copy(camPos);

      // Look straight forward along car's nosecone through the Halo
      const targetLookAt = pPos.clone()
        .add(forward.clone().multiplyScalar(16.0))
        .add(new THREE.Vector3(0, 0.68, 0));

      camera.lookAt(targetLookAt);
      camera.updateProjectionMatrix();
      return;
    }
    
    if (isPitStopActive) {
      // Cinematic TV pit stop camera angle!
      const tang = pitCurve.getTangentAt(pitProgress).normalize();
      const norm = new THREE.Vector3(-tang.z, 0, tang.x).normalize();
      // Place camera in fast lane/pit wall zone (inner side, -6.0m from pitCurve) and slightly behind/ahead (-3.0m)
      const camPos = pPos.clone()
        .add(norm.clone().multiplyScalar(-6.0))
        .add(tang.clone().multiplyScalar(-3.0));
      camPos.y = pPos.y + 2.8;
      
      window.claimCameraOwner("PIT_STOP_CINEMATIC");
      camera.position.lerp(camPos, 0.08);
      camera.lookAt(pPos.clone().add(new THREE.Vector3(0, 0.5, 0)));
      camera.updateProjectionMatrix();
      return;
    }

      camera.up.set(0, 1, 0);

    // Car forward direction derived directly from player's vehicle heading (Never flips backward!):
    const hd = playerKart.heading !== undefined ? playerKart.heading : 0;
    const carForward = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd)).normalize();
    
    const isTcam = (window.cameraDistanceSetting === 'tcam');
    let distMultiplier = -5.4; // default normal (behind car)
    let heightVal = 2.0;       // default normal
    
    if (isTcam) {
      distMultiplier = 0.18; // In front of airbox and T-cam mount looking forward down nose
      heightVal = 1.18;      // Real F1 T-cam cockpit elevation
      if (playerKart.mesh && playerKart.mesh.tCam) {
        playerKart.mesh.tCam.visible = false;
      }
      if (playerKart.mesh && playerKart.mesh.playerArrow) {
        playerKart.mesh.playerArrow.visible = false;
      }
    } else {
      if (playerKart.mesh && playerKart.mesh.tCam) {
        playerKart.mesh.tCam.visible = true;
      }
      if (window.cameraDistanceSetting === 'near') distMultiplier = -3.8;
      else if (window.cameraDistanceSetting === 'far') distMultiplier = -7.0;
      
      if (window.cameraHeightSetting === 'low') heightVal = 1.3;
      else if (window.cameraHeightSetting === 'high') heightVal = 2.8;
    }
    
    // Position camera along car's actual heading vector:
    const backOffset = carForward.clone().multiplyScalar(distMultiplier);
    backOffset.y = heightVal;
 
    const targetCamPos = pPos.clone().add(backOffset);
    window.claimCameraOwner("GAMEPLAY_CHASE");
    
    if (isTcam) {
      camera.position.copy(targetCamPos); // Rock-steady, attached to chassis
    } else {
      const camFollowAlpha = 1.0 - Math.exp(-10.0 * (window._lastFrameDelta || 0.016));
      camera.position.lerp(targetCamPos, camFollowAlpha);
    }
 
    // Smooth dynamic FOV scaling based on speed & base FOV setting
    const maxUpgradeSpeed = 40 + upgrades.speed * 4;
    const speedRatio = Math.min(1.0, Math.abs(playerKart.speed) / maxUpgradeSpeed);
    const baseF = window.baseFOV !== undefined ? window.baseFOV : 65;
    const targetFov = baseF + 13 * speedRatio;
    const nextFov = THREE.MathUtils.lerp(camera.fov, targetFov, 1.0 - Math.exp(-8.0 * (window._lastFrameDelta || 0.016)));
    if (Math.abs(camera.fov - nextFov) > 0.02) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
 
    // Camera shake toggle at high speeds + collision/kerb impact jolt
    const dtCam = window._lastFrameDelta || 0.016;
    if (window.cameraShakeSetting !== false && Math.abs(playerKart.speed) > 28.0) {
      const shakeAmt = (Math.random() - 0.5) * 0.04 * speedRatio;
      camera.position.x += shakeAmt;
      camera.position.y += shakeAmt;
    }
    if (window._cameraImpactShake && window._cameraImpactShake > 0.002) {
      const imp = window._cameraImpactShake;
      camera.position.x += (Math.random() - 0.5) * imp;
      camera.position.y += (Math.random() - 0.5) * imp * 0.75;
      camera.position.z += (Math.random() - 0.5) * imp * 0.5;
      window._cameraImpactShake = Math.max(0, imp - dtCam * 1.8);
    }
 
    if (isTcam) {
      // T-cam looks far ahead along the car's actual nosecone
      const targetLookAt = pPos.clone().add(carForward.clone().multiplyScalar(20.0)).add(new THREE.Vector3(0, 0.75, 0));
      camera.lookAt(targetLookAt);
    } else {
      // Chase camera looks directly ahead through the car
      const targetLookAt = pPos.clone().add(carForward.clone().multiplyScalar(6.0)).add(new THREE.Vector3(0, 0.6, 0));
      camera.lookAt(targetLookAt);
    }
    if (window._cameraImpactRoll && Math.abs(window._cameraImpactRoll) > 0.0005) {
      camera.rotation.z += window._cameraImpactRoll;
      window._cameraImpactRoll *= Math.exp(-10.0 * dtCam);
    }
  }

  // Articulated 3D Humanoid Chibi F1 Driver Model
  function createChibiDriverModel(teamColor) {
    const driverGroup = new THREE.Group();
    
    const suitMat = new THREE.MeshStandardMaterial({ color: teamColor, roughness: 0.5 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });

    // Torso (chest/body root)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.65, 0.28), suitMat);
    torso.position.y = 0.55;
    torso.castShadow = true;
    torso.name = "torso";
    driverGroup.add(torso);

    // Head (Helmet + Visor)
    const headGroup = new THREE.Group();
    headGroup.name = "headGroup";
    headGroup.position.set(0, 0.82, 0);

    const helmetMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.8, roughness: 0.2 });
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), helmetMat);
    helmet.castShadow = true;
    headGroup.add(helmet);

    const visorMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1 });
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.1), visorMat);
    visor.position.set(0, 0.02, 0.20);
    headGroup.add(visor);
    
    driverGroup.add(headGroup);

    // Arm builder helper
    function createArm(side) {
      const shoulderPivot = new THREE.Group();
      shoulderPivot.name = side + "Shoulder";
      
      const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.12), suitMat);
      upperArm.position.y = -0.14;
      upperArm.castShadow = true;
      shoulderPivot.add(upperArm);
      
      const elbowPivot = new THREE.Group();
      elbowPivot.name = side + "Elbow";
      elbowPivot.position.set(0, -0.28, 0);
      upperArm.add(elbowPivot);
      
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.1), suitMat);
      forearm.position.y = -0.11;
      forearm.castShadow = true;
      elbowPivot.add(forearm);
      
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), gloveMat);
      hand.position.y = -0.22;
      forearm.add(hand);
      
      return shoulderPivot;
    }

    // Leg builder helper
    function createLeg(side) {
      const hipPivot = new THREE.Group();
      hipPivot.name = side + "Hip";
      
      const upperLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.14), suitMat);
      upperLeg.position.y = -0.16;
      upperLeg.castShadow = true;
      hipPivot.add(upperLeg);
      
      const kneePivot = new THREE.Group();
      kneePivot.name = side + "Knee";
      kneePivot.position.set(0, -0.32, 0);
      upperLeg.add(kneePivot);
      
      const lowerLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.12), suitMat);
      lowerLeg.position.y = -0.14;
      lowerLeg.castShadow = true;
      kneePivot.add(lowerLeg);
      
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.22), bootMat);
      foot.position.set(0, -0.28, 0.04);
      lowerLeg.add(foot);
      
      return hipPivot;
    }

    // Left Arm
    const leftArm = createArm("Left");
    leftArm.position.set(-0.28, 0.25, 0);
    torso.add(leftArm);

    // Right Arm
    const rightArm = createArm("Right");
    rightArm.position.set(0.28, 0.25, 0);
    torso.add(rightArm);

    // Left Leg
    const leftLeg = createLeg("Left");
    leftLeg.position.set(-0.15, -0.32, 0);
    torso.add(leftLeg);

    // Right Leg
    const rightLeg = createLeg("Right");
    rightLeg.position.set(0.15, -0.32, 0);
    torso.add(rightLeg);

    // Animation properties
    driverGroup.animationState = "IDLE";
    driverGroup.animationTime = 0.0;

    // Cache joint references safely (elbowPivot / kneePivot are children[0] of upper limb)
    driverGroup.joints = {
      torso: torso,
      headGroup: headGroup,
      leftShoulder: leftArm,
      leftElbow: leftArm.getObjectByName("LeftElbow") || (leftArm.children[0] && leftArm.children[0].children[0]),
      rightShoulder: rightArm,
      rightElbow: rightArm.getObjectByName("RightElbow") || (rightArm.children[0] && rightArm.children[0].children[0]),
      leftHip: leftLeg,
      leftKnee: leftLeg.getObjectByName("LeftKnee") || (leftLeg.children[0] && leftLeg.children[0].children[0]),
      rightHip: rightLeg,
      rightKnee: rightLeg.getObjectByName("RightKnee") || (rightLeg.children[0] && rightLeg.children[0].children[0])
    };

    return driverGroup;
  }

  // Animation controller set/reset
  function setDriverAnimation(driver, animation) {
    if (!driver) return;
    if (driver.animationState !== animation) {
      driver.animationState = animation;
      driver.animationTime = 0.0;
      // Reset all joints to defaults first to prevent accumulation
      if (driver.joints) {
        Object.values(driver.joints).forEach(j => {
          if (j && j.rotation) j.rotation.set(0, 0, 0);
        });
      }
    }
  }

  // Joint Animation tick function
  function updateDriverAnimation(driver, dt) {
    if (!driver || !driver.joints) return;
    driver.animationTime += dt;
    const t = driver.animationTime;
    const j = driver.joints;
    if (!j.leftHip || !j.rightHip || !j.leftShoulder || !j.rightShoulder || !j.torso) return;

    switch (driver.animationState) {
      case "WALK":
        // Alternate hips and knees
        j.leftHip.rotation.x = Math.sin(t * 8.0) * 0.45;
        j.rightHip.rotation.x = -Math.sin(t * 8.0) * 0.45;
        j.leftKnee.rotation.x = Math.max(0, Math.sin(t * 8.0 + 1.2) * 0.3);
        j.rightKnee.rotation.x = Math.max(0, -Math.sin(t * 8.0 + 1.2) * 0.3);
        // Swinging arms
        j.leftShoulder.rotation.x = -Math.sin(t * 8.0) * 0.35;
        j.rightShoulder.rotation.x = Math.sin(t * 8.0) * 0.35;
        j.leftElbow.rotation.x = -0.15;
        j.rightElbow.rotation.x = -0.15;
        j.torso.position.y = 0.55 + Math.abs(Math.sin(t * 16.0)) * 0.035;
        break;

      case "RUN":
        // Faster and wider motion
        j.leftHip.rotation.x = Math.sin(t * 12.0) * 0.65;
        j.rightHip.rotation.x = -Math.sin(t * 12.0) * 0.65;
        j.leftKnee.rotation.x = Math.max(0, Math.sin(t * 12.0 + 1.2) * 0.55);
        j.rightKnee.rotation.x = Math.max(0, -Math.sin(t * 12.0 + 1.2) * 0.55);
        j.leftShoulder.rotation.x = -Math.sin(t * 12.0) * 0.6;
        j.rightShoulder.rotation.x = Math.sin(t * 12.0) * 0.6;
        j.leftElbow.rotation.x = -0.4;
        j.rightElbow.rotation.x = -0.4;
        j.torso.position.y = 0.55 + Math.abs(Math.sin(t * 24.0)) * 0.06;
        break;

      case "CELEBRATE":
        // Raising arms in V shape, jumping slightly
        j.leftShoulder.rotation.z = Math.PI / 1.35;
        j.rightShoulder.rotation.z = -Math.PI / 1.35;
        j.leftElbow.rotation.x = -0.2 - Math.abs(Math.sin(t * 10.0)) * 0.25;
        j.rightElbow.rotation.x = -0.2 - Math.abs(Math.sin(t * 10.0)) * 0.25;
        j.torso.position.y = 0.55 + Math.abs(Math.sin(t * 9.0)) * 0.35;
        j.headGroup.rotation.y = Math.sin(t * 5.0) * 0.15;
        break;

      case "HUG":
        // Wrap arms forward
        j.leftShoulder.rotation.y = 0.6;
        j.leftShoulder.rotation.x = -0.3;
        j.rightShoulder.rotation.y = -0.6;
        j.rightShoulder.rotation.x = -0.3;
        j.leftElbow.rotation.y = 0.45;
        j.rightElbow.rotation.y = -0.45;
        j.torso.position.y = 0.55;
        break;

      case "CLAP":
        // Clap hands in front
        j.leftShoulder.rotation.z = Math.PI / 3.8;
        j.rightShoulder.rotation.z = -Math.PI / 3.8;
        j.leftShoulder.rotation.y = 0.3 + Math.sin(t * 18.0) * 0.15;
        j.rightShoulder.rotation.y = -0.3 - Math.sin(t * 18.0) * 0.15;
        j.leftElbow.rotation.x = -0.6;
        j.rightElbow.rotation.x = -0.6;
        j.torso.position.y = 0.55;
        break;

      case "HOLD_TROPHY":
        // Hold trophy in front at chest height
        j.leftShoulder.rotation.x = -0.55;
        j.leftShoulder.rotation.y = 0.4;
        j.rightShoulder.rotation.x = -0.55;
        j.rightShoulder.rotation.y = -0.4;
        j.leftElbow.rotation.x = -0.7;
        j.rightElbow.rotation.x = -0.7;
        j.torso.position.y = 0.55;
        break;

      case "RAISE_TROPHY":
        // Both hands up high holding trophy
        j.leftShoulder.rotation.z = Math.PI / 1.5;
        j.leftShoulder.rotation.y = 0.2;
        j.rightShoulder.rotation.z = -Math.PI / 1.5;
        j.rightShoulder.rotation.y = -0.2;
        j.leftElbow.rotation.x = -0.35 + Math.sin(t * 5.0) * 0.1;
        j.rightElbow.rotation.x = -0.35 + Math.sin(t * 5.0) * 0.1;
        j.torso.position.y = 0.55;
        break;

      case "HOLD_CHAMPAGNE":
        // Hold bottle in one hand, other hand waving
        j.leftShoulder.rotation.x = -0.6;
        j.leftShoulder.rotation.y = 0.2;
        j.leftElbow.rotation.x = -0.8;
        
        j.rightShoulder.rotation.z = -Math.PI / 1.35;
        j.rightShoulder.rotation.x = Math.sin(t * 8.0) * 0.25;
        j.rightElbow.rotation.x = -0.2;
        j.torso.position.y = 0.55;
        break;

      case "SPRAY_CHAMPAGNE":
        // Angle bottle forward, shaking it up and down
        j.leftShoulder.rotation.x = -0.75 + Math.sin(t * 22.0) * 0.18;
        j.leftShoulder.rotation.y = 0.15;
        j.leftElbow.rotation.x = -0.85;
        
        j.rightShoulder.rotation.x = -0.75 + Math.sin(t * 22.0) * 0.18;
        j.rightShoulder.rotation.y = -0.15;
        j.rightElbow.rotation.x = -0.85;
        j.torso.position.y = 0.55;
        break;

      case "IDLE":
      default:
        // Soft breathing idle animation
        j.torso.position.y = 0.55 + Math.sin(t * 2.5) * 0.012;
        j.leftShoulder.rotation.z = Math.sin(t * 2.5) * 0.03;
        j.rightShoulder.rotation.z = -Math.sin(t * 2.5) * 0.03;
        j.leftElbow.rotation.x = -0.05;
        j.rightElbow.rotation.x = -0.05;
        break;
    }
  }

  // 🏆 3D Podium Celebration Ceremony Scene
  // 🏆 3D POST-RACE STATE MACHINE & CINEMATIC SYSTEMS
  let postRaceActive = false;
  let postRaceState = "FINISHING"; // FINISHING, RESULTS, PARC_FERME, CELEBRATION, PODIUM, TROPHY, CHAMPAGNE, FINAL_RESULTS
  let postRaceTimer = 0.0;
  let skipHoldTimer = 0.0;
  let enterKeyPressed = false;
  
  let currentCinematicCar = null;
  let cinematicCarTimer = 0.0;
  
  let cutsceneDrivers = []; // top 3 driver models
  let cutscenePresenter = null;
  let cutsceneTrophy = null;
  let cutsceneCrew = [];
  let cutsceneBlocks = [];
  let champagneBottles = [];
  const champagneParticles = [];

  // Track Enter key specifically for skipped cutscenes
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Enter') enterKeyPressed = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Enter') enterKeyPressed = false;
  });

