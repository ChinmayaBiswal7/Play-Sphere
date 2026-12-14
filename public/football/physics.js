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
    if (gameState.ballMesh.position.y > 1.15 && typeof gameState.ballDribbler.triggerHeader === 'function') {
      gameState.ballDribbler.triggerHeader();
    } else if (force < 15.5 && typeof gameState.ballDribbler.triggerPass === 'function') {
      gameState.ballDribbler.triggerPass();
    } else if (typeof gameState.ballDribbler.triggerKick === 'function') {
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
  if (!gameState.stats) {
    gameState.stats = { redPossessTime: 0, bluePossessTime: 0, redShots: 0, blueShots: 0, redTackles: 0, blueTackles: 0 };
  }

  // Track real live possession time
  if (gameState.ballDribbler) {
    if (gameState.ballDribbler.team === TEAMS.RED) gameState.stats.redPossessTime += dt;
    else if (gameState.ballDribbler.team === TEAMS.BLUE) gameState.stats.bluePossessTime += dt;
  }

  // Player-to-player collision avoidance (allow close body-to-body tackle contact on carrier)
  for (let i = 0; i < gameState.players.length; i++) {
    const p1 = gameState.players[i];
    if (!p1 || p1.isGoalkeeper || p1.isFallen) continue;
    for (let j = i + 1; j < gameState.players.length; j++) {
      const p2 = gameState.players[j];
      if (!p2 || p2.isGoalkeeper || p2.isFallen) continue;
      const involvingCarrier = (p1 === gameState.ballDribbler || p2 === gameState.ballDribbler || p1.isTackling || p2.isTackling);
      const minDist = involvingCarrier ? 0.72 : 1.35;
      const dist = p1.group.position.distanceTo(p2.group.position);
      if (dist < minDist) {
        const push = p1.group.position.clone().sub(p2.group.position);
        push.y = 0;
        if (push.lengthSq() < 0.001) {
          push.set(Math.random() - 0.5, 0, Math.random() - 0.5);
        }
        push.normalize().multiplyScalar((minDist - dist) * 0.45);
        p1.group.position.add(push);
        p2.group.position.sub(push);
      }
    }
  }

  // --- UNIFIED SLIDE TACKLE, STANDING STEAL & FOUL ENGINE ---
  if (gameState.kickoffActive) {
    const ballDistFromCenter = Math.sqrt(
      gameState.ballMesh.position.x * gameState.ballMesh.position.x +
      gameState.ballMesh.position.z * gameState.ballMesh.position.z
    );
    if (ballDistFromCenter > 1.5) {
      gameState.kickoffActive = false;
    }
  }

  const ballPos = gameState.ballMesh.position;
  if (!gameState.foulState.active && !gameState.setPiece.active && !gameState.kickoffActive) {
    const carrier = gameState.ballDribbler;

    // 1. Active Slide Tackle Hitboxes (User Q/Square & AI lunges)
    gameState.players.forEach(pl => {
      if (!pl || pl.isGoalkeeper || pl.isFallen || !pl.isTackling || pl.hasAttemptedTackleHit) return;
      if (pl.tackleTime > 0.42) return;

      const distBall = pl.group.position.distanceTo(ballPos);

      if (!carrier) {
        // Loose ball slide sweep
        if (distBall < 1.9 && ballPos.y < 1.2) {
          pl.hasAttemptedTackleHit = true;
          gameState.ballDribbler = pl;
          gameState.passTarget = null;
          gameState.ballVelocity.set(0, 0, 0);
          if (pl.team === TEAMS.RED) {
            gameState.userControlledPlayer = pl;
            gameState.stats.redTackles++;
          } else {
            gameState.stats.blueTackles++;
          }
          if (typeof AudioSynth.playTackle === 'function') AudioSynth.playTackle();
        }
        return;
      }

      if (carrier.team === pl.team) return;
      const distCarrier = pl.group.position.distanceTo(carrier.group.position);
      if (distBall < 2.3 || distCarrier < 2.05) {
        pl.hasAttemptedTackleHit = true;
        const toCarrier = carrier.group.position.clone().sub(pl.group.position).setY(0);
        if (toCarrier.lengthSq() > 0.001) toCarrier.normalize();
        const slideDir = pl.tackleDir || pl.facingDir;
        const approachDot = slideDir.dot(toCarrier);
        const isBallFirst = distBall <= distCarrier + 0.42 && approachDot > -0.2;

        if (isBallFirst && Math.random() < 0.88) {
          // Clean dispossess!
          carrier.kickCooldown = 0.72;
          carrier.triggerStumble();
          gameState.ballDribbler = pl;
          gameState.passTarget = null;
          gameState.ballVelocity.set(0, 0, 0);
          pl.kickCooldown = 0.25;
          if (pl.team === TEAMS.RED) {
            gameState.userControlledPlayer = pl;
            gameState.stats.redTackles++;
          } else {
            gameState.stats.blueTackles++;
          }
          if (typeof AudioSynth.playTackle === 'function') AudioSynth.playTackle();
          else AudioSynth.playKick();
          spawnGrassPuff(ballPos);
          if (typeof window.triggerFootballHaptic === 'function') {
            window.triggerFootballHaptic(120, 0.65, 0.45, 55);
          }
          window.footballCameraShake = Math.max(window.footballCameraShake || 0, 0.20);
        } else if (distCarrier < 1.85 && (approachDot < -0.2 || Math.random() < 0.42)) {
          // Late or from-behind trip -> Foul!
          if (typeof window.triggerFootballHaptic === 'function') {
            window.triggerFootballHaptic(240, 0.85, 0.65, [80, 30, 100]);
          }
          window.footballCameraShake = Math.max(window.footballCameraShake || 0, 0.30);
          triggerFoulEvent(pl, carrier);
        } else {
          // Glancing tackle -> knock ball loose
          carrier.kickCooldown = 0.45;
          gameState.ballDribbler = null;
          const knockDir = slideDir.clone().multiplyScalar(8.5);
          knockDir.y = 1.2;
          kickBall(knockDir.normalize(), 9.0);
        }
      }
    });

    // 2. Standing Steal / Body Dispossess & AI Tactical Slide Challenges
    if (gameState.ballDribbler && !gameState.foulState.active) {
      const activeCarrier = gameState.ballDribbler;
      const diffMulti = gameState.gameDifficulty === 'easy' ? 0.45 : (gameState.gameDifficulty === 'pro' ? 0.80 : 1.0);

      for (let i = 0; i < gameState.players.length; i++) {
        const pl = gameState.players[i];
        if (!pl || pl.isGoalkeeper || pl.team === activeCarrier.team || pl.isTackling || pl.isStumbling || pl.isFallen || pl.kickCooldown > 0) continue;

        const distCarrier = pl.group.position.distanceTo(activeCarrier.group.position);
        const distBall = pl.group.position.distanceTo(ballPos);

        // User standing dispossess (closing down ball cleanly)
        if (pl === gameState.userControlledPlayer && (distBall < 1.15 || distCarrier < 1.05)) {
          activeCarrier.kickCooldown = 0.68;
          activeCarrier.triggerStumble();
          gameState.ballDribbler = pl;
          gameState.passTarget = null;
          pl.kickCooldown = 0.18;
          gameState.stats.redTackles++;
          if (typeof AudioSynth.playTackle === 'function') AudioSynth.playTackle();
          if (typeof window.triggerFootballHaptic === 'function') {
            window.triggerFootballHaptic(95, 0.50, 0.35, 45);
          }
          window.footballCameraShake = Math.max(window.footballCameraShake || 0, 0.14);
          break;
        }

        // AI standing steal or tactical slide tackle
        if (pl !== gameState.userControlledPlayer) {
          const stealChance = (activeCarrier.isDribbling ? 0.08 : 0.22) * diffMulti;
          if ((distBall < 1.12 || distCarrier < 1.02) && Math.random() < stealChance) {
            activeCarrier.kickCooldown = 0.72;
            activeCarrier.triggerStumble();
            gameState.ballDribbler = pl;
            gameState.passTarget = null;
            pl.kickCooldown = 0.25;
            if (pl.team === TEAMS.RED) {
              gameState.userControlledPlayer = pl;
              gameState.stats.redTackles++;
            } else {
              gameState.stats.blueTackles++;
            }
            if (typeof AudioSynth.playTackle === 'function') AudioSynth.playTackle();
            if (typeof window.triggerFootballHaptic === 'function') {
              window.triggerFootballHaptic(110, 0.55, 0.40, 50);
            }
            window.footballCameraShake = Math.max(window.footballCameraShake || 0, 0.16);
            break;
          } else if (distBall >= 1.45 && distBall < 2.65 && pl.tackleCooldown <= 0 && Math.random() < 0.022 * diffMulti) {
            const toBall = ballPos.clone().sub(pl.group.position).setY(0);
            if (toBall.lengthSq() > 0.01) {
              pl.triggerTackle(toBall.normalize());
            }
          }
        }
      }
    }
  }

  // Goalkeepers AI tracking
  [gameState.userGoalKeeper, gameState.opponentGoalKeeper].forEach(gk => {
    if (!gk) return;
    gk.update(dt, false);

    // 1. If currently holding the ball, stand still and tick timer (max 8s rule)
    if (gk.isHoldingBall) {
      gk.velocity.set(0, 0, 0);
      gk.holdBallTime += dt;
      // 8-second law: holding > 8s awards a corner kick to the opposing team
      if (gk.holdBallTime > 8.0) {
        gk.isHoldingBall = false;
        gameState.ballDribbler = null;
        const xEnd = gk.team === TEAMS.RED ? -PITCH_LENGTH / 2 + 0.5 : PITCH_LENGTH / 2 - 0.5;
        const zEnd = (gk.group.position.z >= 0 ? 1 : -1) * (PITCH_WIDTH / 2 - 0.5);
        if (window.triggerSetPiece) window.triggerSetPiece('corner', gk.team === TEAMS.RED ? TEAMS.BLUE : TEAMS.RED, new THREE.Vector3(xEnd, 0, zEnd));
        return;
      }
      // AI GK chooses free teammate (short pass) or long kick after 1.6s; User GK waits for PASS/SHOOT (up to 8s)
      if (gk.team === TEAMS.BLUE && gk.holdBallTime > 1.6) {
        gk.isHoldingBall = false;
        const freeMate = gameState.players.filter(p => p.team === TEAMS.BLUE && !p.isGoalkeeper)
          .sort((a, b) => a.group.position.distanceTo(gk.group.position) - b.group.position.distanceTo(gk.group.position))[0];
        const kickDir = (freeMate && freeMate.group.position.distanceTo(gk.group.position) < 22)
          ? freeMate.group.position.clone().sub(gameState.ballMesh.position).setY(0.06).normalize()
          : new THREE.Vector3(-1.0, 0.22, (Math.random() - 0.5) * 0.45).normalize();
        kickBall(kickDir, freeMate ? 15.5 : 23.0);
        gk.kickCooldown = 1.5;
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

    // 3. Proximity AI Decision: run to pick up loose ball inside box (never steal from dribbler)
    const distToBall = gk.group.position.distanceTo(bPos);
    const isLoose = !gameState.ballDribbler;
    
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

  // 1. Find nearest and second-nearest outfield players to ball for each team
  let nearestRed = null, minDistRed = Infinity;
  let nearestBlue = null, minDistBlue = Infinity;
  let secondBlue = null, secondDistBlue = Infinity;

  gameState.players.forEach(pl => {
    if (pl.isGoalkeeper) return;
    const d = pl.group.position.distanceTo(gameState.ballMesh.position);
    if (pl.team === TEAMS.RED) {
      if (d < minDistRed) { minDistRed = d; nearestRed = pl; }
    } else if (pl.team === TEAMS.BLUE) {
      if (d < minDistBlue) {
        secondDistBlue = minDistBlue; secondBlue = nearestBlue;
        minDistBlue = d; nearestBlue = pl;
      } else if (d < secondDistBlue) {
        secondDistBlue = d; secondBlue = pl;
      }
    }
  });

  const clampPlayerToPitch = (pl) => {
    pl.group.position.x = THREE.MathUtils.clamp(pl.group.position.x, -PITCH_LENGTH / 2 - 2.0, PITCH_LENGTH / 2 + 2.0);
    pl.group.position.z = THREE.MathUtils.clamp(pl.group.position.z, -PITCH_WIDTH / 2 - 2.0, PITCH_WIDTH / 2 + 2.0);
  };

  // 2. Outfielders updates
  gameState.players.forEach(pl => {
    if (pl.isGoalkeeper) return;

    // Update player animations and stamina
    pl.update(dt, pl === gameState.userControlledPlayer);
    clampPlayerToPitch(pl);

    // If a set piece OR kickoff is active, freeze all AI movement
    if ((gameState.setPiece && gameState.setPiece.active) || gameState.kickoffActive) {
      if (pl !== gameState.userControlledPlayer) {
        pl.velocity.set(0, 0, 0);
      }
      return;
    }

    if (pl.isFallen || pl.isTackling) {
      if (pl.isFallen) pl.velocity.set(0, 0, 0);
      return;
    }

    if (pl.isStumbling) return;

    const dist = pl.group.position.distanceTo(gameState.ballMesh.position);
    if (dist < 1.32 && pl.kickCooldown <= 0 && gameState.ballMesh.position.y < 2.35) {
      // Pass protection ONLY stops same-team players from stealing a teammate's intended pass; opponents CAN intercept!
      if (gameState.passTarget && pl.team === gameState.passTarget.team && pl !== gameState.passTarget) {
        return;
      }

      if (gameState.ballDribbler === null || gameState.ballDribbler === pl) {
        gameState.lastTouchTeam = pl.team;
        gameState.lastTouchPlayer = pl;
        // High ball -> Aerial header reception / cushion
        if (gameState.ballMesh.position.y > 1.15 && gameState.ballDribbler === null) {
          if (typeof pl.triggerHeader === 'function') pl.triggerHeader();
          gameState.ballVelocity.multiplyScalar(0.22);
          gameState.ballMesh.position.y = gameState.ballRadius + 0.1;
          pl.kickCooldown = 0.22;
          gameState.ballDribbler = pl;
          if (pl.team === TEAMS.RED) gameState.userControlledPlayer = pl;
          gameState.passTarget = null;
        } else if (gameState.ballVelocity.length() > 10.5 && gameState.ballDribbler === null) {
          const cushion = pl.isDribbling ? 0.08 : 0.25;
          gameState.ballVelocity.multiplyScalar(cushion);
          if (cannonBallBody) {
            cannonBallBody.velocity.set(gameState.ballVelocity.x, gameState.ballVelocity.y, gameState.ballVelocity.z);
          }
          pl.stamina = Math.max(0, pl.stamina - 1.5);
          pl.kickCooldown = 0.14;
        } else {
          gameState.ballDribbler = pl;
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

    // AI Logic: Team RED (Teammates making smart runs & pressing)
    if (pl.team === TEAMS.RED) {
      if (gameState.passTarget && gameState.passTarget.team === TEAMS.RED && pl === gameState.passTarget) {
        const diff = gameState.ballMesh.position.clone().sub(pl.group.position).setY(0);
        if (diff.lengthSq() > 0.01) {
          const speed = pl.stamina > 15 ? pl.sprintSpeed * 0.84 : pl.speed;
          pl.velocity.copy(diff).normalize().multiplyScalar(speed);
          pl.facingDir.copy(pl.velocity).normalize();
          pl.group.position.addScaledVector(pl.velocity, dt);
          pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
        }
      } else if (pl === nearestRed && (!gameState.ballDribbler || gameState.ballDribbler.team !== TEAMS.RED)) {
        const diff = gameState.ballMesh.position.clone().sub(pl.group.position).setY(0);
        if (diff.lengthSq() > 0.01) {
          const speed = pl.stamina > 15 ? pl.sprintSpeed * 0.78 : pl.speed;
          pl.velocity.copy(diff).normalize().multiplyScalar(speed);
          pl.facingDir.copy(pl.velocity).normalize();
          pl.group.position.addScaledVector(pl.velocity, dt);
          pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
        }
      } else {
        const slot = pl.formationSlotPos || { x: -20, z: 0 };
        const ballShiftX = THREE.MathUtils.clamp(gameState.ballMesh.position.x * 0.35, -18, 22);
        const attackBoost = (gameState.ballDribbler && gameState.ballDribbler.team === TEAMS.RED) ? 14.0 : -6.0;
        const target = new THREE.Vector3(
          THREE.MathUtils.clamp(slot.x + ballShiftX * 0.5 + attackBoost, -PITCH_LENGTH / 2 + 8, PITCH_LENGTH / 2 - 5),
          0,
          slot.z
        );
        const diff = target.sub(pl.group.position).setY(0);
        if (diff.length() > 2.2) {
          pl.velocity.copy(diff).normalize().multiplyScalar(pl.speed * 0.72);
          pl.facingDir.copy(pl.velocity).normalize();
          pl.group.position.addScaledVector(pl.velocity, dt);
          pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
        } else {
          pl.velocity.set(0, 0, 0);
        }
      }
      clampPlayerToPitch(pl);
    }

    // AI Logic: Team BLUE (Smart Opponent Attacking, Passing, Steering & Pressing)
    if (pl.team === TEAMS.BLUE) {
      const diffMulti = gameState.gameDifficulty === 'easy' ? 0.65 : (gameState.gameDifficulty === 'pro' ? 0.92 : 1.15);

      if (gameState.ballDribbler === pl) {
        const opponentGoalX = -PITCH_LENGTH / 2;
        const gkZ = gameState.userGoalKeeper ? gameState.userGoalKeeper.group.position.z : 0;
        const aimZ = gkZ >= 0 ? -GOAL_WIDTH * 0.32 : GOAL_WIDTH * 0.32;
        const goalTarget = new THREE.Vector3(opponentGoalX, 0, aimZ);

        // Scan ahead for defenders blocking path
        let nearestDefender = null;
        let nearestDefenderDist = Infinity;
        gameState.players.forEach(p => {
          if (p.team === TEAMS.RED && !p.isGoalkeeper && !p.isFallen) {
            const d = p.group.position.distanceTo(pl.group.position);
            if (d < nearestDefenderDist) {
              nearestDefenderDist = d;
              nearestDefender = p;
            }
          }
        });

        // Shooting decision in dangerous range
        if (pl.group.position.x < -15 && Math.abs(pl.group.position.z) < 22 && (pl.group.position.x < -30 || nearestDefenderDist < 4.5 || Math.random() < 0.055)) {
          pl.kickCooldown = 1.0;
          gameState.ballDribbler = null;
          const targetDir = goalTarget.clone().sub(gameState.ballMesh.position).normalize();
          targetDir.y += 0.16 + Math.random() * 0.12;
          kickBall(targetDir.normalize(), 24 + Math.random() * 7);
          gameState.shotTaker = pl;
          gameState.stats.blueShots++;
          return;
        }

        // Passing decision under pressure or buildup
        let bestTeammate = null;
        if (nearestDefenderDist < 6.8 || Math.random() < 0.025) {
          let bestScore = -Infinity;
          const myDistToGoal = Math.abs(pl.group.position.x - opponentGoalX);
          gameState.players.forEach(tm => {
            if (tm.team === TEAMS.BLUE && tm !== pl && !tm.isGoalkeeper && !tm.isStumbling && !tm.isFallen) {
              const distToTeammate = tm.group.position.distanceTo(pl.group.position);
              if (distToTeammate > 6.0 && distToTeammate < 38.0) {
                const tmDistToGoal = Math.abs(tm.group.position.x - opponentGoalX);
                const progress = myDistToGoal - tmDistToGoal;
                if (progress > -4.0) {
                  let defendersNear = 0;
                  gameState.players.forEach(p => {
                    if (p.team === TEAMS.RED && !p.isGoalkeeper && p.group.position.distanceTo(tm.group.position) < 6.0) {
                      defendersNear++;
                    }
                  });
                  const score = progress - defendersNear * 7.0;
                  if (score > bestScore) { bestScore = score; bestTeammate = tm; }
                }
              }
            }
          });
          if (bestTeammate && bestScore > -1.0) {
            pl.kickCooldown = 0.6;
            gameState.ballDribbler = null;
            const passDir = bestTeammate.group.position.clone().sub(gameState.ballMesh.position).normalize();
            const pDist = bestTeammate.group.position.distanceTo(pl.group.position);
            const passSpeed = Math.min(13.5 + pDist * 0.18, 22.0);
            passDir.y = pDist > 22.0 ? 0.22 : 0.04;
            kickBall(passDir, passSpeed);
            gameState.passTarget = bestTeammate;
            return;
          }
        }

        // Smart Dribble Steering: dodge laterally around nearest defender ahead
        const moveDir = new THREE.Vector3(opponentGoalX, 0, 0).sub(pl.group.position).setY(0).normalize();
        if (nearestDefender && nearestDefenderDist < 6.5) {
          const toDef = nearestDefender.group.position.clone().sub(pl.group.position).setY(0).normalize();
          if (moveDir.dot(toDef) > 0.35) {
            const sideSign = (nearestDefender.group.position.z >= pl.group.position.z) ? -1 : 1;
            moveDir.z += sideSign * 0.85;
            moveDir.normalize();
          }
        }
        const dribbleSpeed = nearestDefenderDist > 7.5 ? pl.sprintSpeed * 0.82 * diffMulti : pl.speed * diffMulti;
        pl.velocity.copy(moveDir).multiplyScalar(dribbleSpeed);
        pl.facingDir.copy(moveDir);
        pl.group.position.addScaledVector(pl.velocity, dt);
        pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
      } else {
        if (gameState.passTarget && gameState.passTarget.team === TEAMS.BLUE && pl === gameState.passTarget) {
          const diff = gameState.ballMesh.position.clone().sub(pl.group.position).setY(0);
          if (diff.lengthSq() > 0.01) {
            pl.velocity.copy(diff).normalize().multiplyScalar(pl.sprintSpeed * 0.85 * diffMulti);
            pl.facingDir.copy(pl.velocity).normalize();
            pl.group.position.addScaledVector(pl.velocity, dt);
            pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
          }
        } else if (pl === nearestBlue) {
          // Primary pressegate: sprint & intercept slightly ahead of ball path
          const intercept = gameState.ballMesh.position.clone().addScaledVector(gameState.ballVelocity, 0.14);
          const diff = intercept.sub(pl.group.position).setY(0);
          if (diff.lengthSq() > 0.01) {
            const pressSpeed = (diff.length() > 3.5 ? pl.sprintSpeed * 0.88 : pl.speed * 1.05) * diffMulti;
            pl.velocity.copy(diff).normalize().multiplyScalar(pressSpeed);
            pl.facingDir.copy(pl.velocity).normalize();
            pl.group.position.addScaledVector(pl.velocity, dt);
            pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
          }
        } else if (pl === secondBlue && gameState.ballDribbler && gameState.ballDribbler.team === TEAMS.RED) {
          // Goal-side cover defender tracks halfway between carrier and Blue goal
          const ownGoal = new THREE.Vector3(PITCH_LENGTH / 2 - 8, 0, 0);
          const coverPt = gameState.ballMesh.position.clone().lerp(ownGoal, 0.34);
          const diff = coverPt.sub(pl.group.position).setY(0);
          if (diff.length() > 1.5) {
            pl.velocity.copy(diff).normalize().multiplyScalar(pl.speed * 0.92 * diffMulti);
            pl.facingDir.copy(pl.velocity).normalize();
            pl.group.position.addScaledVector(pl.velocity, dt);
            pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
          }
        } else {
          const slot = pl.formationSlotPos || { x: -20, z: 0 };
          const ballShiftX = THREE.MathUtils.clamp(gameState.ballMesh.position.x * 0.38, -22, 18);
          const pressShift = (gameState.ballDribbler && gameState.ballDribbler.team === TEAMS.BLUE) ? -12.0 : 6.0;
          const target = new THREE.Vector3(
            THREE.MathUtils.clamp(-slot.x + ballShiftX * 0.5 + pressShift, -PITCH_LENGTH / 2 + 5, PITCH_LENGTH / 2 - 8),
            0,
            -slot.z
          );
          const diff = target.sub(pl.group.position).setY(0);
          if (diff.length() > 2.2) {
            pl.velocity.copy(diff).normalize().multiplyScalar(pl.speed * 0.75 * diffMulti);
            pl.facingDir.copy(pl.velocity).normalize();
            pl.group.position.addScaledVector(pl.velocity, dt);
            pl.group.rotation.y = Math.atan2(pl.facingDir.x, pl.facingDir.z);
          } else {
            pl.velocity.set(0, 0, 0);
          }
        }
      }
      clampPlayerToPitch(pl);
    }
  });
}
