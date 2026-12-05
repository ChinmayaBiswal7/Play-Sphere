/**
 * Football Pro 2026 - Ball Physics, Cleats Tackling & Goalkeeper Diving AI Module
 */

import { gameState, TEAMS, PITCH_LENGTH, PITCH_WIDTH, GOAL_WIDTH, GOAL_HEIGHT } from './state.js';
import { AudioSynth } from './audio.js';
import { spawnKickFlash, spawnGrassPuff } from './stadium.js';
import { triggerGoalScored, triggerSetPiece } from './game.js';

// ── CANNON.JS RIGID-BODY FOOTBALL ENGINE ────────────────────────────────────────
let cannonWorld = null;
let cannonBallBody = null;

function ensurePhysicsWorld() {
  if (cannonWorld && cannonBallBody) return true;
  if (typeof CANNON === 'undefined' || !gameState.ballMesh) return false;

  cannonWorld = new CANNON.World();
  cannonWorld.gravity.set(0, -9.81 * 1.35, 0);
  cannonWorld.broadphase = new CANNON.SAPBroadphase(cannonWorld);
  cannonWorld.solver.iterations = 8;

  const turfMat = new CANNON.Material('turf');
  const ballMat = new CANNON.Material('ball');
  const postMat = new CANNON.Material('post');

  cannonWorld.addContactMaterial(new CANNON.ContactMaterial(ballMat, turfMat, {
    friction: 0.35,
    restitution: 0.56
  }));
  cannonWorld.addContactMaterial(new CANNON.ContactMaterial(ballMat, postMat, {
    friction: 0.15,
    restitution: 0.78
  }));

  // Pitch ground plane
  const groundBody = new CANNON.Body({ mass: 0, material: turfMat });
  groundBody.addShape(new CANNON.Plane());
  groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
  cannonWorld.addBody(groundBody);

  // Rigid goalposts & crossbars at both ends
  const postR = 0.20;
  [-PITCH_LENGTH / 2, PITCH_LENGTH / 2].forEach((gx) => {
    [-GOAL_WIDTH / 2, GOAL_WIDTH / 2].forEach((gz) => {
      const post = new CANNON.Body({ mass: 0, material: postMat });
      post.addShape(new CANNON.Box(new CANNON.Vec3(postR, GOAL_HEIGHT / 2, postR)));
      post.position.set(gx, GOAL_HEIGHT / 2, gz);
      post.isGoalPost = true;
      cannonWorld.addBody(post);
    });
    const crossbar = new CANNON.Body({ mass: 0, material: postMat });
    crossbar.addShape(new CANNON.Box(new CANNON.Vec3(postR, postR, GOAL_WIDTH / 2)));
    crossbar.position.set(gx, GOAL_HEIGHT, 0);
    crossbar.isGoalPost = true;
    cannonWorld.addBody(crossbar);
  });

  // FIFA regulation 0.43 kg match ball rigid body
  cannonBallBody = new CANNON.Body({
    mass: 0.43,
    shape: new CANNON.Sphere(gameState.ballRadius || 0.34),
    material: ballMat,
    linearDamping: 0.08,
    angularDamping: 0.25
  });
  cannonBallBody.position.set(0, gameState.ballRadius || 0.34, 0);
  cannonBallBody.addEventListener('collide', (e) => {
    if (e.body && e.body.isGoalPost) {
      AudioSynth.playPost();
      window.footballCameraShake = Math.max(window.footballCameraShake || 0, 0.45);
      if (typeof window.triggerFootballHaptic === 'function') {
        window.triggerFootballHaptic(220, 0.90, 0.65, [90, 30, 80]);
      }
    } else if (Math.abs(cannonBallBody.velocity.y) > 2.2) {
      AudioSynth.playKick();
    }
  });
  cannonWorld.addBody(cannonBallBody);
  gameState.cannonWorld = cannonWorld;
  gameState.cannonBallBody = cannonBallBody;
  return true;
}

export function kickBall(directionVec, force, spinVec = null) {
  AudioSynth.playKick();
  spawnKickFlash(gameState.ballMesh.position);

  if (gameState.ballDribbler) {
    gameState.lastTouchTeam = gameState.ballDribbler.team;
    gameState.lastTouchPlayer = gameState.ballDribbler;
    if (typeof gameState.ballDribbler.triggerKick === 'function') {
      gameState.ballDribbler.triggerKick(force / 22.0);
    }
  }
  gameState.ballVelocity.copy(directionVec).multiplyScalar(force);
  gameState.ballDribbler = null;

  if (!gameState.ballSpin) {
    gameState.ballSpin = new THREE.Vector3();
  }
  if (spinVec) {
    gameState.ballSpin.copy(spinVec);
  } else {
    gameState.ballSpin.set(0, 0, 0);
  }

  if (ensurePhysicsWorld()) {
    const bp = gameState.ballMesh.position;
    cannonBallBody.position.set(bp.x, Math.max(gameState.ballRadius, bp.y), bp.z);
    cannonBallBody.velocity.set(gameState.ballVelocity.x, gameState.ballVelocity.y, gameState.ballVelocity.z);
    cannonBallBody.angularVelocity.set(
      gameState.ballSpin.x * 2.5,
      gameState.ballSpin.y * 2.5,
      gameState.ballSpin.z * 2.5
    );
  }

  if (force > 24.0) {
    window.footballCameraShake = Math.max(window.footballCameraShake || 0, 0.22);
  }
  if (typeof window.triggerFootballHaptic === 'function') {
    const kickRatio = Math.min(1.0, Math.max(0.25, force / 32.0));
    window.triggerFootballHaptic(Math.round(45 + kickRatio * 115), 0.3 + kickRatio * 0.6, 0.2 + kickRatio * 0.4, Math.round(25 + kickRatio * 45));
  }
}

export function updateBallPhysics(dt) {
  // Ensure ball spin is initialized
  if (!gameState.ballSpin) {
    gameState.ballSpin = new THREE.Vector3();
  }

  const hasCannon = ensurePhysicsWorld();

  // ── DRIBBLER BALL-CONTROL: smooth tap-ahead dribble in stride ──
  if (gameState.ballDribbler && !gameState.ballDribbler.isTackling && !gameState.ballDribbler.isStumbling) {
    const dribbler = gameState.ballDribbler;
    if (dribbler.isGoalkeeper && dribbler.isHoldingBall) {
      const forwardOffset = new THREE.Vector3(0, 0, 0.42).applyQuaternion(dribbler.group.quaternion);
      gameState.ballMesh.position.copy(dribbler.group.position).add(forwardOffset);
      gameState.ballMesh.position.y = 1.25;
      gameState.ballVelocity.set(0, 0, 0);
    } else {
      const speed = dribbler.velocity ? dribbler.velocity.length() : 0;
      const isCloseDribble = dribbler.isDribbling;
      // Sprinting pushes the ball slightly ahead with rhythmic foot-tap spacing
      const strideTap = speed > 1.0 ? Math.max(0, Math.sin((dribbler.animTime || 0) * 2.0)) * 0.14 : 0;
      const offset = (isCloseDribble ? 0.42 : 0.62) + strideTap;
      const forwardOffset = new THREE.Vector3(0, 0, offset).applyQuaternion(dribbler.group.quaternion);
      const targetPos = dribbler.group.position.clone().add(forwardOffset);
      targetPos.y = gameState.ballRadius;

      gameState.ballMesh.position.lerp(targetPos, Math.min(1.0, dt * 26.0));
      gameState.ballMesh.position.y = gameState.ballRadius;
      gameState.ballVelocity.set(0, 0, 0);

      if (speed > 0.5) {
        gameState.ballMesh.rotation.x += speed * dt * 2.1;
      }
    }

    if (hasCannon) {
      const bp = gameState.ballMesh.position;
      cannonBallBody.position.set(bp.x, bp.y, bp.z);
      cannonBallBody.velocity.set(0, 0, 0);
      cannonBallBody.angularVelocity.set(0, 0, 0);
    }
    return;
  }

  if (hasCannon) {
    // Sync Cannon body if external code (e.g., kickoff/reset/setpiece) moved ballMesh
    const bp = gameState.ballMesh.position;
    const cp = cannonBallBody.position;
    if (Math.abs(bp.x - cp.x) > 0.35 || Math.abs(bp.z - cp.z) > 0.35 || Math.abs(bp.y - cp.y) > 0.5) {
      cannonBallBody.position.set(bp.x, Math.max(gameState.ballRadius, bp.y), bp.z);
      cannonBallBody.velocity.set(gameState.ballVelocity.x, gameState.ballVelocity.y, gameState.ballVelocity.z);
    }

    // Magnus curve force in flight (real spinning swerve)
    if (cannonBallBody.position.y > gameState.ballRadius + 0.04) {
      const velVec = new THREE.Vector3(cannonBallBody.velocity.x, cannonBallBody.velocity.y, cannonBallBody.velocity.z);
      const magnus = new THREE.Vector3().crossVectors(gameState.ballSpin, velVec).multiplyScalar(0.052);
      cannonBallBody.applyForce(new CANNON.Vec3(magnus.x, magnus.y, magnus.z), cannonBallBody.position);
    } else {
      // Grass rolling deceleration
      const rollDrag = Math.max(0, 1.0 - 1.55 * dt);
      cannonBallBody.velocity.x *= rollDrag;
      cannonBallBody.velocity.z *= rollDrag;
      gameState.ballSpin.multiplyScalar(Math.max(0, 1 - 3.0 * dt));
      if (cannonBallBody.velocity.lengthSquared() < 0.04) {
        cannonBallBody.velocity.set(0, 0, 0);
      }
    }

    cannonWorld.step(1 / 60, Math.min(dt, 0.05), 3);

    // Goal-net soft absorption when ball enters goal cage
    if (Math.abs(cannonBallBody.position.x) > PITCH_LENGTH / 2 &&
        Math.abs(cannonBallBody.position.z) < GOAL_WIDTH / 2 &&
        cannonBallBody.position.y < GOAL_HEIGHT) {
      cannonBallBody.velocity.x *= 0.86;
      cannonBallBody.velocity.z *= 0.86;
      if (typeof window.triggerGoalNetRipple === 'function') {
        window.triggerGoalNetRipple(cannonBallBody.position.x > 0 ? 1 : -1);
      }
    }

    gameState.ballSpin.multiplyScalar(Math.max(0, 1 - 0.75 * dt));
    gameState.ballMesh.position.set(cannonBallBody.position.x, cannonBallBody.position.y, cannonBallBody.position.z);
    gameState.ballMesh.quaternion.set(cannonBallBody.quaternion.x, cannonBallBody.quaternion.y, cannonBallBody.quaternion.z, cannonBallBody.quaternion.w);
    gameState.ballVelocity.set(cannonBallBody.velocity.x, cannonBallBody.velocity.y, cannonBallBody.velocity.z);
  } else {
    // Fallback if Cannon not loaded
    if (gameState.ballMesh.position.y > gameState.ballRadius) {
      gameState.ballVelocity.y -= 9.81 * 1.35 * dt;
      const magnus = new THREE.Vector3().crossVectors(gameState.ballSpin, gameState.ballVelocity).multiplyScalar(0.065);
      gameState.ballVelocity.addScaledVector(magnus, dt);
    } else {
      const rollFriction = 1.6 * dt;
      gameState.ballVelocity.x *= (1 - rollFriction);
      gameState.ballVelocity.z *= (1 - rollFriction);
    }
    gameState.ballMesh.position.addScaledVector(gameState.ballVelocity, dt);
    if (gameState.ballMesh.position.y <= gameState.ballRadius) {
      gameState.ballMesh.position.y = gameState.ballRadius;
      gameState.ballVelocity.y = Math.abs(gameState.ballVelocity.y) > 1.5 ? -gameState.ballVelocity.y * 0.52 : 0;
    }
  }

  // Goal & Out-of-bounds checks (unchanged)
  if (Math.abs(gameState.ballMesh.position.x) > PITCH_LENGTH / 2) {
    if (Math.abs(gameState.ballMesh.position.z) < GOAL_WIDTH / 2 && gameState.ballMesh.position.y < GOAL_HEIGHT) {
      if (!gameState.isGoalScoringPause) {
        const scoringTeam = gameState.ballMesh.position.x > 0 ? TEAMS.RED : TEAMS.BLUE;
        triggerGoalScored(scoringTeam);
      }
    } else {
      // Goal Line Out of Bounds (Corner Kick or Goal Kick)
      gameState.ballVelocity.set(0, 0, 0);
      
      const lastTouch = gameState.lastTouchTeam || TEAMS.RED;
      const xDir = gameState.ballMesh.position.x > 0 ? 1 : -1;
      const defendingTeam = (xDir > 0) ? TEAMS.BLUE : TEAMS.RED;
      const attackingTeam = (defendingTeam === TEAMS.BLUE) ? TEAMS.RED : TEAMS.BLUE;
      
      const ballZ = gameState.ballMesh.position.z;
      const zDir = ballZ > 0 ? 1 : -1;

      if (lastTouch === defendingTeam) {
        // Corner Kick for Attacking Team
        const cornerSpot = new THREE.Vector3(xDir * (PITCH_LENGTH / 2), 0.0, zDir * (PITCH_WIDTH / 2));
        triggerSetPiece('corner', attackingTeam, cornerSpot);
      } else {
        // Goal Kick for Defending Team
        const goalKickSpot = new THREE.Vector3(xDir * (PITCH_LENGTH / 2 - 6.0), 0.0, 0.0);
        triggerSetPiece('goalkick', defendingTeam, goalKickSpot);
      }
    }
  }

  if (Math.abs(gameState.ballMesh.position.z) > PITCH_WIDTH / 2) {
    // Sideline Out of Bounds (Throw-In)
    gameState.ballVelocity.set(0, 0, 0);
    
    const lastTouch = gameState.lastTouchTeam || TEAMS.RED;
    const throwingTeam = (lastTouch === TEAMS.BLUE) ? TEAMS.RED : TEAMS.BLUE;
    
    const zPos = gameState.ballMesh.position.z > 0 ? (PITCH_WIDTH / 2) : (-PITCH_WIDTH / 2);
    const xPos = Math.max(-PITCH_LENGTH / 2 + 2.0, Math.min(PITCH_LENGTH / 2 - 2.0, gameState.ballMesh.position.x));
    const spot = new THREE.Vector3(xPos, 0.0, zPos);
    
    triggerSetPiece('throwin', throwingTeam, spot);
  }
}

export function updateBallTrailRibbon() {
  const points = window.ballTrailPoints;
  const line = window.ballTrailLine;
  if (!points || !line) return;

  points.push(gameState.ballMesh.position.clone());
  if (points.length > 25) points.shift();

  const posAttr = line.geometry.attributes.position;
  for (let i = 0; i < 25; i++) {
    const pt = points[i] || gameState.ballMesh.position;
    posAttr.setXYZ(i, pt.x, pt.y, pt.z);
  }
  posAttr.needsUpdate = true;
}

function triggerFoulEvent(offender, victim) {
  AudioSynth.playWhistle();

  // Tripped player falls flat
  victim.isFallen = true;
  victim.fallTime = 4.0;
  victim.velocity.set(0, 0, 0);

  // Stop ball
  gameState.ballVelocity.set(0, 0, 0);
  gameState.ballDribbler = null;

  // Record foul state
  gameState.foulState.active = true;
  gameState.foulState.spot = gameState.ballMesh.position.clone();
  gameState.foulState.offender = offender;
  gameState.foulState.victim = victim;

  if (window.startRefereeFoulCutscene) {
    window.startRefereeFoulCutscene(offender, victim);
  }
}

export function handleDribblingAndTackling(dt) {
  // Player-to-player collision avoidance (separation)
  for (let i = 0; i < gameState.players.length; i++) {
    const p1 = gameState.players[i];
    if (!p1 || p1.isGoalkeeper) continue;
    for (let j = i + 1; j < gameState.players.length; j++) {
      const p2 = gameState.players[j];
      if (!p2 || p2.isGoalkeeper) continue;
      const dist = p1.group.position.distanceTo(p2.group.position);
      const minDist = 1.35; // minimum distance to avoid clumping
      if (dist < minDist) {
        const push = p1.group.position.clone().sub(p2.group.position);
        push.y = 0;
        if (push.lengthSq() < 0.001) {
          push.set(Math.random() - 0.5, 0, Math.random() - 0.5);
        }
        push.normalize().multiplyScalar((minDist - dist) * 0.5);
        p1.group.position.add(push);
        p2.group.position.sub(push);
      }
    }
  }

  // --- UNIFIED TACKLE & FOUL DETECTOR ---
  // Auto-clear kickoffActive once ball leaves center
  if (gameState.kickoffActive) {
    const ballDistFromCenter = Math.sqrt(
      gameState.ballMesh.position.x * gameState.ballMesh.position.x +
      gameState.ballMesh.position.z * gameState.ballMesh.position.z
    );
    if (ballDistFromCenter > 1.5) {
      gameState.kickoffActive = false;
    }
  }

  if (gameState.ballDribbler && !gameState.foulState.active && !gameState.setPiece.active && !gameState.kickoffActive) {
    const carrier = gameState.ballDribbler;
    
    gameState.players.forEach(pl => {
      if (pl.isGoalkeeper || pl.team === carrier.team || pl.isStumbling || pl.isFallen) return;

      const dist = pl.group.position.distanceTo(carrier.group.position);
      
      const isUserTackling = (pl === gameState.userControlledPlayer && pl.isTackling && pl.tackleCooldown <= 0);
      const isAITackling = (dist < 1.35 && pl.tackleCooldown <= 0 && Math.random() < 0.015); // lowered range and rate to prevent constant tackles

      if (isUserTackling || isAITackling) {
        if (dist < 1.15) {
          // 1. CLEAN TACKLE (Inner zone)
          gameState.ballDribbler = pl;
          gameState.passTarget = null;
          if (pl.team === TEAMS.RED) {
            gameState.userControlledPlayer = pl;
          }
          if (typeof AudioSynth.playTackle === 'function') AudioSynth.playTackle();
          else AudioSynth.playKick();
          if (typeof window.triggerFootballHaptic === 'function') {
            window.triggerFootballHaptic(110, 0.60, 0.40, 55);
          }
          window.footballCameraShake = Math.max(window.footballCameraShake || 0, 0.16);
          pl.tackleCooldown = 0.8;
          pl.isTackling = false;
        } else if (dist < 1.35) {
          // 2. OUTER ZONE: 20% chance of foul, 80% chance of clean miss
          pl.isTackling = false;
          if (Math.random() < 0.20) {
            pl.tackleCooldown = 1.8;
            if (typeof window.triggerFootballHaptic === 'function') {
              window.triggerFootballHaptic(240, 0.85, 0.65, [80, 30, 100]);
            }
            window.footballCameraShake = Math.max(window.footballCameraShake || 0, 0.30);
            triggerFoulEvent(pl, carrier);
          } else {
            // Clean miss - no foul!
            pl.tackleCooldown = 1.0;
          }
        }
      }
    });
  }

  // Goalkeepers AI tracking
  [gameState.userGoalKeeper, gameState.opponentGoalKeeper].forEach(gk => {
    if (!gk) return;
    gk.update(dt, false);

    // 1. If currently holding the ball, stand still and tick timer
    if (gk.isHoldingBall) {
      gk.velocity.set(0, 0, 0);
      gk.holdBallTime += dt;
      if (gk.holdBallTime > 2.5) {
        // Release and drop-kick downfield!
        gk.isHoldingBall = false;
        const kickDir = new THREE.Vector3(gk.team === TEAMS.RED ? 1.0 : -1.0, 0.22, (Math.random() - 0.5) * 0.45).normalize();
        kickBall(kickDir, 22.0 + Math.random() * 5.0);
        gk.kickCooldown = 1.5; // prevent immediate recapture
      }
      return;
    }

    // 2. Check if ball is inside this goalie's penalty area
    let inPenaltyArea = false;
    const bPos = gameState.ballMesh.position;
    if (gk.team === TEAMS.RED) {
      inPenaltyArea = (bPos.x < -PITCH_LENGTH / 2 + 16.5 && Math.abs(bPos.z) < 18.0);
    } else {
      inPenaltyArea = (bPos.x > PITCH_LENGTH / 2 - 16.5 && Math.abs(bPos.z) < 18.0);
    }

    // 3. Proximity AI Decision: run to pick it up if loose/pressed inside box
    const distToBall = gk.group.position.distanceTo(bPos);
    const isLoose = !gameState.ballDribbler || gameState.ballDribbler.team !== gk.team;
    
    if (inPenaltyArea && isLoose && bPos.y < 1.8 && distToBall < 5.2 && gk.kickCooldown <= 0) {
      // Go and pick up the ball!
      const toBall = bPos.clone().sub(gk.group.position);
      toBall.y = 0;
      gk.velocity.copy(toBall).normalize().multiplyScalar(gk.speed * 0.82);
      gk.group.position.addScaledVector(gk.velocity, dt);
      gk.group.rotation.y = Math.atan2(toBall.x, toBall.z);

      if (distToBall < 1.1) {
        // Pick it up!
        gk.isHoldingBall = true;
        gk.holdBallTime = 0.0;
        gameState.ballDribbler = gk;
        gameState.ballVelocity.set(0, 0, 0);
        AudioSynth.playWhistle();
      }
      return;
    }

    // 4. Default: defend post and track ball Z
    const targetZ = Math.max(-GOAL_WIDTH/2 + 0.8, Math.min(GOAL_WIDTH/2 - 0.8, gameState.ballMesh.position.z));
    const diffZ = targetZ - gk.group.position.z;
    
    gk.velocity.set(0, 0, THREE.MathUtils.clamp(diffZ * 5.0, -8.0, 8.0));
    gk.group.position.addScaledVector(gk.velocity, dt);
    
    // Dive save AI
    const isShotIncoming = gameState.ballVelocity.length() > 6.0 && Math.sign(gameState.ballVelocity.x) === (gk.team === TEAMS.RED ? -1 : 1);
    
    if (distToBall < 3.8 && isShotIncoming && !gk.isDiving) {
      const diveLeft = (gameState.ballMesh.position.z < gk.group.position.z);
      if (typeof gk.triggerDive === 'function') {
        gk.triggerDive(diveLeft ? 1 : -1);
      }
      
      // Deflect cleanly in Cannon + gameState
      gameState.ballVelocity.x = -gameState.ballVelocity.x * 0.42;
      gameState.ballVelocity.z += (Math.random() - 0.5) * 9.5;
      gameState.ballVelocity.y = 2.6 + Math.random() * 2.5;
      if (cannonBallBody) {
        cannonBallBody.velocity.set(gameState.ballVelocity.x, gameState.ballVelocity.y, gameState.ballVelocity.z);
      }
      
      AudioSynth.playKick();
      spawnGrassPuff(gk.group.position);
      window.footballCameraShake = Math.max(window.footballCameraShake || 0, 0.18);
    }
  });

  // 1. Find nearest outfield players to ball for each team
  let nearestRed = null, minDistRed = Infinity;
  let nearestBlue = null, minDistBlue = Infinity;
  
  gameState.players.forEach(pl => {
    if (pl.isGoalkeeper) return;
    const d = pl.group.position.distanceTo(gameState.ballMesh.position);
    if (pl.team === TEAMS.RED) {
      if (d < minDistRed) { minDistRed = d; nearestRed = pl; }
    } else {
      if (d < minDistBlue) { minDistBlue = d; nearestBlue = pl; }
    }
  });

  // 2. Outfielders updates
  gameState.players.forEach(pl => {
    if (pl.isGoalkeeper) return;
    
    // Update player animations and stamina
    pl.update(dt, pl === gameState.userControlledPlayer);

    // If a set piece OR kickoff is active, freeze all AI movement (only user-controlled player may act)
    if ((gameState.setPiece && gameState.setPiece.active) || gameState.kickoffActive) {
      if (pl !== gameState.userControlledPlayer) {
        pl.velocity.set(0, 0, 0);
      }
      return;
    }

    if (pl.isFallen) {
      pl.velocity.set(0, 0, 0);
      return;
    }

    if (pl.isStumbling) return; // Stumbling disables possession / tackle logic

    const dist = pl.group.position.distanceTo(gameState.ballMesh.position);
    if (dist < 1.2 && !pl.isTackling && pl.kickCooldown <= 0 && gameState.ballMesh.position.y < 1.5) {
      // Pass Protection: If a teammate pass is active, only the receiver can touch it
      if (gameState.passTarget && pl.team === TEAMS.RED && pl !== gameState.passTarget) {
        return;
      }
      if (gameState.passTarget && pl.team === TEAMS.BLUE && pl !== gameState.passTarget) {
        // Also apply pass protection to opponent AI passes
        return;
      }

      if (gameState.ballDribbler === null || gameState.ballDribbler === pl) {
        gameState.lastTouchTeam = pl.team;
        gameState.lastTouchPlayer = pl;
        // Cushion first touch if ball is moving fast
        if (gameState.ballVelocity.length() > 10.0) {
          const cushion = pl.isDribbling ? 0.08 : 0.32;
          gameState.ballVelocity.multiplyScalar(cushion);
          if (cannonBallBody) {
            cannonBallBody.velocity.set(gameState.ballVelocity.x, gameState.ballVelocity.y, gameState.ballVelocity.z);
          }
          pl.stamina = Math.max(0, pl.stamina - 2.0);
          pl.kickCooldown = 0.18;
        } else {
          gameState.ballDribbler = pl;
          // If this is the intended pass receiver, switch control and clear passTarget
          if (pl.team === TEAMS.RED) {
            if (gameState.passTarget === pl || !gameState.passTarget) {
              gameState.userControlledPlayer = pl;
            }
            gameState.passTarget = null;
          }
          if (pl.team === TEAMS.BLUE) {
            gameState.passTarget = null;
          }
          const forwardOffset = new THREE.Vector3(0, 0, 0.42).applyQuaternion(pl.group.quaternion);
          gameState.ballMesh.position.copy(pl.group.position).add(forwardOffset);
          gameState.ballMesh.position.y = gameState.ballRadius;
          gameState.ballVelocity.set(0, 0, 0);
        }
      }
    }

    // User Controlled Outfielder: skip AI logic
    if (pl === gameState.userControlledPlayer) return;

    // AI Logic: Team RED (Teammates)
    if (pl.team === TEAMS.RED) {
      if (gameState.passTarget && gameState.passTarget.team === TEAMS.RED) {
        if (pl === gameState.passTarget) {
          // Only the receiver runs towards the ball
          const diff = gameState.ballMesh.position.clone().sub(pl.group.position);
          const speed = pl.stamina > 15 ? pl.sprintSpeed : pl.speed;
          pl.velocity.copy(diff).normalize().multiplyScalar(speed * 0.76);
          pl.facingDir.copy(pl.velocity).normalize();
          pl.group.position.addScaledVector(pl.velocity, dt);
          pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
        } else {
          // Others maintain formation slots
          const slot = pl.formationSlotPos || { x: -20, z: 0 };
          const target = new THREE.Vector3(slot.x, 0, slot.z);
          const diff = target.sub(pl.group.position);
          if (diff.length() > 2.0) {
            pl.velocity.copy(diff).normalize().multiplyScalar(pl.speed * 0.65);
            pl.facingDir.copy(pl.velocity).normalize();
            pl.group.position.addScaledVector(pl.velocity, dt);
            pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
          }
        }
      } else {
        if (pl === nearestRed) {
          // Chase ball
          const diff = gameState.ballMesh.position.clone().sub(pl.group.position);
          const speed = pl.stamina > 15 ? pl.sprintSpeed : pl.speed;
          pl.velocity.copy(diff).normalize().multiplyScalar(speed * 0.72);
          pl.facingDir.copy(pl.velocity).normalize();
          pl.group.position.addScaledVector(pl.velocity, dt);
          pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
        } else {
          // Return to formation slot
          const slot = pl.formationSlotPos || { x: -20, z: 0 };
          const target = new THREE.Vector3(slot.x, 0, slot.z);
          if (gameState.ballDribbler && gameState.ballDribbler.team === TEAMS.RED) {
            target.x += 14.0; // push forward
          } else if (gameState.ballDribbler && gameState.ballDribbler.team === TEAMS.BLUE) {
            target.x -= 8.0; // pull back
          }
          const diff = target.sub(pl.group.position);
          if (diff.length() > 2.0) {
            pl.velocity.copy(diff).normalize().multiplyScalar(pl.speed * 0.68);
            pl.facingDir.copy(pl.velocity).normalize();
            pl.group.position.addScaledVector(pl.velocity, dt);
            pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
          } else {
            pl.velocity.set(0, 0, 0);
          }
        }
      }
    }

    // AI Logic: Team BLUE (Opponent AI)
    if (pl.team === TEAMS.BLUE) {
      const diffMulti = gameState.gameDifficulty === "easy" ? 0.58 : (gameState.gameDifficulty === "pro" ? 0.85 : 1.15);
      
      if (gameState.ballDribbler === pl) {
        // Attack: Dribble towards user's goal
        const opponentGoalX = -PITCH_LENGTH / 2;
        const goalTarget = new THREE.Vector3(opponentGoalX, 0, 0);
        
        // --- AI PASSING DECISION ---
        // Scan for nearby defenders
        let nearestDefenderDist = Infinity;
        gameState.players.forEach(p => {
          if (p.team === TEAMS.RED && !p.isGoalkeeper) {
            const d = p.group.position.distanceTo(pl.group.position);
            if (d < nearestDefenderDist) nearestDefenderDist = d;
          }
        });

        let shouldPass = false;
        let bestTeammate = null;

        // If defender is closing in, or occasionally to keep play dynamic, look to pass the ball!
        if (nearestDefenderDist < 7.0 || Math.random() < 0.02) {
          let bestScore = -Infinity;

          gameState.players.forEach(tm => {
            if (tm.team === TEAMS.BLUE && tm !== pl && !tm.isGoalkeeper && !tm.isStumbling && !tm.isFallen) {
              const distToTeammate = tm.group.position.distanceTo(pl.group.position);
              // Only pass to teammates in reasonable passing range (7.0 to 36.0 units)
              if (distToTeammate > 7.0 && distToTeammate < 36.0) {
                // Calculate distance to user's goal
                const myDistToGoal = Math.abs(pl.group.position.x - opponentGoalX);
                const tmDistToGoal = Math.abs(tm.group.position.x - opponentGoalX);
                
                // We want to pass FORWARD (teammate closer to target goal)
                const isForward = tmDistToGoal < myDistToGoal;

                if (isForward) {
                  // Count defenders near teammate to avoid passing to marked targets
                  let defendersNearTeammate = 0;
                  gameState.players.forEach(p => {
                    if (p.team === TEAMS.RED && !p.isGoalkeeper) {
                      if (p.group.position.distanceTo(tm.group.position) < 6.5) {
                        defendersNearTeammate++;
                      }
                    }
                  });

                  // Score: positive for forward progress, penalty for defenders near receiver
                  const progress = myDistToGoal - tmDistToGoal;
                  const score = progress - (defendersNearTeammate * 8.0);

                  if (score > bestScore) {
                    bestScore = score;
                    bestTeammate = tm;
                  }
                }
              }
            }
          });

          // If we found a good teammate forward who is relatively open, pass!
          if (bestTeammate && bestScore > -2.0) {
            shouldPass = true;
          }
        }

        if (shouldPass && bestTeammate) {
          pl.kickCooldown = 0.6;
          gameState.ballDribbler = null;
          const passDir = bestTeammate.group.position.clone().sub(gameState.ballMesh.position).normalize();
          const dist = bestTeammate.group.position.distanceTo(pl.group.position);
          
          // Determine speed and loft: longer distance needs a lob
          const passSpeed = Math.min(13.0 + dist * 0.18, 22.0);
          passDir.y = dist > 22.0 ? 0.22 : 0.05; // Lob for long pass, flat for short
          
          kickBall(passDir, passSpeed);
          gameState.passTarget = bestTeammate;
          return;
        }

        // Otherwise, dribble forward
        const diff = goalTarget.clone().sub(pl.group.position);
        pl.velocity.copy(diff).normalize().multiplyScalar(pl.speed * diffMulti);
        pl.facingDir.copy(pl.velocity).normalize();
        pl.group.position.addScaledVector(pl.velocity, dt);
        pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);

        // Shoot if in range
        if (pl.group.position.x < -18 && Math.random() < 0.045) {
          pl.kickCooldown = 1.0;
          gameState.ballDribbler = null;
          const targetDir = goalTarget.clone().sub(gameState.ballMesh.position).normalize();
          targetDir.y += 0.22;
          kickBall(targetDir, 25 + Math.random() * 8);
          gameState.shotTaker = pl;
        }
      } else {
        // If a BLUE teammate pass is active, only the receiver runs towards the ball
        if (gameState.passTarget && gameState.passTarget.team === TEAMS.BLUE) {
          if (pl === gameState.passTarget) {
            const diff = gameState.ballMesh.position.clone().sub(pl.group.position);
            pl.velocity.copy(diff).normalize().multiplyScalar(pl.speed * diffMulti);
            pl.facingDir.copy(pl.velocity).normalize();
            pl.group.position.addScaledVector(pl.velocity, dt);
            pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
          } else {
            // Others return to slots
            const slot = pl.formationSlotPos || { x: -20, z: 0 };
            const target = new THREE.Vector3(-slot.x, 0, -slot.z);
            const diff = target.sub(pl.group.position);
            if (diff.length() > 2.0) {
              pl.velocity.copy(diff).normalize().multiplyScalar(pl.speed * 0.68 * diffMulti);
              pl.facingDir.copy(pl.velocity).normalize();
              pl.group.position.addScaledVector(pl.velocity, dt);
              pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
            }
          }
        } else {
          // Normal behavior: chase ball / press Red ball carrier
          if (pl === nearestBlue) {
            const diff = gameState.ballMesh.position.clone().sub(pl.group.position);
            pl.velocity.copy(diff).normalize().multiplyScalar(pl.speed * diffMulti);
            pl.facingDir.copy(pl.velocity).normalize();
            pl.group.position.addScaledVector(pl.velocity, dt);
            pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
          } else {
            // Return to formation slot
            const slot = pl.formationSlotPos || { x: -20, z: 0 };
            const target = new THREE.Vector3(-slot.x, 0, -slot.z);
            if (gameState.ballDribbler && gameState.ballDribbler.team === TEAMS.BLUE) {
              target.x -= 14.0;
            } else if (gameState.ballDribbler && gameState.ballDribbler.team === TEAMS.RED) {
              target.x += 8.0;
            }
            const diff = target.sub(pl.group.position);
            if (diff.length() > 2.0) {
              pl.velocity.copy(diff).normalize().multiplyScalar(pl.speed * 0.68 * diffMulti);
              pl.facingDir.copy(pl.velocity).normalize();
              pl.group.position.addScaledVector(pl.velocity, dt);
              pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
            } else {
              pl.velocity.set(0, 0, 0);
            }
          }
        }
      }
    }
  });
}
