import { FIELD, DIRECTIONS, SHOTS, DELIVERIES } from './config.js';
import { GullyAudio } from './audio.js';
import { GullyEnvironment } from './environment.js';
import { HumanCricketer } from './characters.js';
import { CricketCamera } from './camera.js';
import { CricketPhysics } from './physics.js';
import { BattingController } from './batting.js';
import { BowlingController } from './bowling.js';
import { GullyFieldingAI } from './ai.js';
import { GullyUI } from './ui.js';

/**
 * Gully Cricket 3D — Main Game Entry Orchestrator
 * Ties Three.js scene, lighting modes, realistic characters, Cricket 07 cameras,
 * deterministic bowling, player-controlled batting, gully rules & SFX together.
 */
(function () {
  'use strict';

  const root = document.getElementById('root');
  if (!root || typeof THREE === 'undefined') {
    console.error('[GullyCricket3D] Missing #root or THREE library');
    return;
  }

  const audio = new GullyAudio();

  // ---------- PlaySphere Phone Controller Socket.IO + Haptics Bridge ----------
  let pcSocket = null;
  let phoneState = { aimX: 0, aimY: 0, footX: 0, footZ: 0, lastTel: 0 };
  const activeRoom = new URLSearchParams(window.location.search).get('room') || sessionStorage.getItem('activeRoomCode') || '';

  function emitHaptic(pattern) {
    if (pcSocket && activeRoom) {
      pcSocket.emit('trigger-vibration', { pattern });
    }
  }

  if (typeof window.io === 'function' && activeRoom) {
    try {
      pcSocket = window.io();
      pcSocket.on('connect', () => {
        pcSocket.emit('join-room-pc', { roomCode: activeRoom });
        pcSocket.emit('layout-change', { layout: 'gullycricket' });
      });
      pcSocket.on('phone-connected', () => {
        if (pcSocket) pcSocket.emit('layout-change', { layout: 'gullycricket' });
      });
      pcSocket.on('controller-input', (data) => {
        if (!data) return;
        const g = data.type === 'gully-input' ? (data.payload || data) : data;
        if (g.aimX !== undefined) phoneState.aimX = g.aimX;
        if (g.aimY !== undefined) phoneState.aimY = g.aimY;
        if (g.footX !== undefined) phoneState.footX = g.footX;
        if (g.footZ !== undefined) phoneState.footZ = g.footZ;
        if (g.shotCmd && matchState.role === 'BATTING') executeBattingCommand(g.shotCmd);
        if (g.actionRunOrBowl) {
          if (matchState.role === 'BOWLING') handlePrimaryAction();
          else startRunSingle();
        }
        if (g.delivery && DELIVERIES[g.delivery]) {
          bowlCtrl.selectedDeliveryId = g.delivery;
          const d = DELIVERIES[g.delivery];
          bowlCtrl.pitchTargetZ = d.defaultLenZ;
          pitchMarker.position.set(bowlCtrl.pitchTargetX, 0.03, bowlCtrl.pitchTargetZ);
          ui.renderModeControls('BOWLING', matchState.activeCmd, g.delivery);
        }
        if (g.pause) togglePause();
      });
    } catch (e) {}
  }
  let matchState = {
    phase: 'MENU', // 'MENU' | 'PRE_BALL' | 'BOWLING_RUNUP' | 'BALL_FLIGHT' | 'BALL_HIT' | 'REPLAY' | 'PAUSED' | 'INNINGS_OVER' | 'MATCH_OVER'
    prevPhase: 'PRE_BALL',
    innings: 1,
    role: 'BATTING', // 'BATTING' | 'BOWLING'
    oversLimit: 2,
    difficulty: 'pro',
    rules: { oneTipOneHand: true, overWallOut: false, windowOut: true, oneBounceOut: false },
    runs: 0,
    wickets: 0,
    maxWickets: 4,
    legalBalls: 0,
    target: null,
    overPills: [],
    waitTimer: 0,
    replayTimer: 0,
    runsOnCurrentBall: 0,
    runningBetween: false,
    runProg: 0,
    activeCmd: 'GROUND',
    bowlMeterVal: 0.5,
    bowlMeterDir: 1,
    batters: [
      { name: 'Aarav', runs: 0, balls: 0 },
      { name: 'Kabir', runs: 0, balls: 0 }
    ],
    bowlerStat: { name: 'Rohan', wkts: 0, runs: 0 }
  };

  let ui, scene, renderer, sunLight, hemiLight, camCtrl, env, physics, batCtrl, bowlCtrl, fieldAI;
  let batsman, nonStriker, bowler, keeper;
  let ballMesh, pitchMarker;

  const ball = {
    x: 0, y: 1.4, z: FIELD.BOWLER_Z,
    vx: 0, vy: 0, vz: 0,
    swing: 0, spin: 0, bounceMul: 0.65,
    bounces: 0, wallTouched: false,
    isWide: false, isNoBall: false,
    checkLBW: false, lbwTriggered: false,
    lengthType: 'GOOD', batsmanX: -0.22, batsmanZ: FIELD.BATSMAN_Z,
    phase: 'READY'
  };

  ui = new GullyUI(root, {
    onAimAngleChange: (rad) => {
      batCtrl.setAimAngle(rad);
    },
    onStrokeCommand: (cmd) => {
      matchState.activeCmd = cmd;
      if (matchState.role === 'BATTING') {
        if (matchState.phase === 'BALL_FLIGHT') {
          executeBattingCommand(cmd);
        } else {
          ui.renderModeControls('BATTING', cmd, bowlCtrl.selectedDeliveryId);
          audio.uiClick();
        }
      } else {
        handlePrimaryAction();
      }
    },
    onSelectDelivery: (delId) => {
      bowlCtrl.selectedDeliveryId = delId;
      const d = DELIVERIES[delId];
      if (d) {
        bowlCtrl.pitchTargetZ = d.defaultLenZ;
        pitchMarker.position.set(bowlCtrl.pitchTargetX, 0.03, bowlCtrl.pitchTargetZ);
      }
      audio.uiClick();
    },
    onChangeLighting: (mode) => applyLighting(mode),
    onChangeVenue: (venue) => env && env.setVenue(venue),
    onToggleSfx: () => { audio.enabled = !audio.enabled; return audio.enabled; },
    onTogglePause: () => togglePause(),
    onStartMatch: (cfg) => startMatch(cfg),
    onPrimaryAction: () => handlePrimaryAction(),
    onRunAction: () => startRunSingle(),
    onMainMenu: () => { matchState.phase = 'MENU'; camCtrl.setMode('MENU_ORBIT'); },
    onModalNext: () => handleModalNext()
  });

  // ---------- Three.js Renderer, Scene & Lighting ----------
  const canvas = document.getElementById('gc-canvas');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.FogExp2(0x9dc7e8, 0.0085);

  hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x475569, 0.65);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xfff4d6, 1.35);
  sunLight.position.set(-14, 24, -10);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 65;
  sunLight.shadow.camera.left = -18;
  sunLight.shadow.camera.right = 18;
  sunLight.shadow.camera.top = 24;
  sunLight.shadow.camera.bottom = -20;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);

  function applyLighting(mode) {
    if (mode === 'morning') {
      scene.background.setHex(0xfde68a);
      scene.fog.color.setHex(0xfef3c7);
      sunLight.color.setHex(0xffd28a);
      sunLight.intensity = 1.25;
      sunLight.position.set(18, 15, 6);
      hemiLight.intensity = 0.72;
    } else if (mode === 'evening') {
      scene.background.setHex(0x1e293b);
      scene.fog.color.setHex(0x1e293b);
      sunLight.color.setHex(0xff9e5e);
      sunLight.intensity = 0.75;
      sunLight.position.set(-12, 18, 12);
      hemiLight.intensity = 0.55;
    } else {
      scene.background.setHex(0x7cc4f5);
      scene.fog.color.setHex(0xa8d5f7);
      sunLight.color.setHex(0xfff5db);
      sunLight.intensity = 1.35;
      sunLight.position.set(-14, 24, -10);
      hemiLight.intensity = 0.68;
    }
  }

  // ---------- Environment, Cameras, Physics & Characters ----------
  env = new GullyEnvironment(scene);
  camCtrl = new CricketCamera(window.innerWidth / window.innerHeight);
  camCtrl.setMode('MENU_ORBIT', true);
  physics = new CricketPhysics(audio, env);
  batCtrl = new BattingController(audio);
  bowlCtrl = new BowlingController();

  // Detailed Realistic Human Cricketers (Kids/Teens/Adults, NO LEGO!)
  batsman = new HumanCricketer({ scale: 1.0, shirtColor: 0x2563eb, pantColor: 0x1e293b, hasBat: true, wearCap: true, capColor: 0x1d4ed8 });
  scene.add(batsman.root);

  nonStriker = new HumanCricketer({ scale: 0.96, shirtColor: 0x2563eb, pantColor: 0x334155, hasBat: true });
  scene.add(nonStriker.root);

  bowler = new HumanCricketer({ scale: 1.03, shirtColor: 0xea580c, pantColor: 0x1e293b, shorts: false });
  scene.add(bowler.root);

  keeper = new HumanCricketer({ scale: 0.95, shirtColor: 0xf97316, pantColor: 0x334155, shorts: true, wearCap: true, capColor: 0xc2410c });
  scene.add(keeper.root);

  const fielderRigs = [
    new HumanCricketer({ scale: 0.92, shirtColor: 0xf97316, pantColor: 0x1e293b, shorts: true }),
    new HumanCricketer({ scale: 0.98, shirtColor: 0xea580c, pantColor: 0x334155 }),
    new HumanCricketer({ scale: 0.88, shirtColor: 0xf59e0b, pantColor: 0x1e293b, shorts: true }),
    new HumanCricketer({ scale: 1.01, shirtColor: 0xdc2626, pantColor: 0x1e3a8a })
  ].map((rig) => {
    scene.add(rig.root);
    return { rig, x: 0, z: 0, diving: false, diveTimer: 0, hasBall: false };
  });
  fieldAI = new GullyFieldingAI(fielderRigs);

  // Kids / Neighbour cheering spectators sitting near side props
  const spectator1 = new HumanCricketer({ scale: 0.84, shirtColor: 0x16a34a, pantColor: 0x1e293b, shorts: true });
  spectator1.root.position.set(5.9, 0, -7.2);
  spectator1.root.rotation.y = -Math.PI / 2;
  scene.add(spectator1.root);

  // Neon-Green Stitched Cosco Tennis Ball
  ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 18, 16),
    new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x365314, emissiveIntensity: 0.35, roughness: 0.65 })
  );
  ballMesh.castShadow = true;
  scene.add(ballMesh);

  // Interactive Pitch Target Ring (visible when User is Bowling!)
  pitchMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.29, 28),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide })
  );
  pitchMarker.rotation.x = -Math.PI / 2;
  pitchMarker.position.set(0.08, 0.03, -4.2);
  pitchMarker.visible = false;
  scene.add(pitchMarker);

  // ---------- Pitch Target Dragging & Keyboard Controls ----------
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let draggingPitch = false;

  function updatePitchFromPointer(clientX, clientY) {
    if (matchState.role !== 'BOWLING' || matchState.phase !== 'PRE_BALL') return;
    const ndc = new THREE.Vector2((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camCtrl.camera);
    const hitPt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
      bowlCtrl.pitchTargetX = THREE.MathUtils.clamp(hitPt.x, -1.35, 1.35);
      bowlCtrl.pitchTargetZ = THREE.MathUtils.clamp(hitPt.z, -7.9, -1.2);
      pitchMarker.position.set(bowlCtrl.pitchTargetX, 0.03, bowlCtrl.pitchTargetZ);
    }
  }

  const heldKeys = {};
  canvas.addEventListener('pointerdown', (e) => {
    if (matchState.role === 'BOWLING' && matchState.phase === 'PRE_BALL') {
      draggingPitch = true;
      updatePitchFromPointer(e.clientX, e.clientY);
    } else if (matchState.role === 'BATTING' && matchState.phase === 'BALL_FLIGHT') {
      if (e.button === 2) executeBattingCommand('LOFT');
      else if (e.button === 0) executeBattingCommand(matchState.activeCmd || 'GROUND');
    }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointermove', (e) => {
    if (draggingPitch) updatePitchFromPointer(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', () => { draggingPitch = false; });

  // Fixed Cricket 24 Shot Shortcuts + Analog Wheel Keys
  window.addEventListener('keydown', (e) => {
    heldKeys[e.code] = true;
    if (['MENU', 'INNINGS_OVER', 'MATCH_OVER'].includes(matchState.phase)) return;
    if (e.code === 'Escape') { togglePause(); return; }

    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      startRunSingle();
      return;
    }

    if (matchState.role === 'BATTING') {
      if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'Digit2') {
        e.preventDefault();
        executeBattingCommand(e.code === 'KeyJ' || e.code === 'Digit2' ? 'GROUND' : (matchState.activeCmd || 'GROUND'));
        return;
      }
      if (e.code === 'KeyK' || e.code === 'Digit3') {
        executeBattingCommand('LOFT');
        return;
      }
      if (e.code === 'KeyL' || e.code === 'Digit1') {
        executeBattingCommand('DEFENSIVE');
        return;
      }
      if (e.code === 'KeyH' || e.code === 'KeyU' || e.code === 'Digit4') {
        executeBattingCommand('SPECIAL');
        return;
      }
    } else if (matchState.role === 'BOWLING' && matchState.phase === 'PRE_BALL') {
      if (e.code === 'Space') { e.preventDefault(); handlePrimaryAction(); return; }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') bowlCtrl.pitchTargetX = THREE.MathUtils.clamp(bowlCtrl.pitchTargetX + 0.16, -1.35, 1.35);
      if (e.code === 'ArrowRight' || e.code === 'KeyD') bowlCtrl.pitchTargetX = THREE.MathUtils.clamp(bowlCtrl.pitchTargetX - 0.16, -1.35, 1.35);
      if (e.code === 'ArrowUp' || e.code === 'KeyW') bowlCtrl.pitchTargetZ = THREE.MathUtils.clamp(bowlCtrl.pitchTargetZ - 0.35, -7.9, -1.2);
      if (e.code === 'ArrowDown' || e.code === 'KeyS') bowlCtrl.pitchTargetZ = THREE.MathUtils.clamp(bowlCtrl.pitchTargetZ + 0.35, -7.9, -1.2);
      pitchMarker.position.set(bowlCtrl.pitchTargetX, 0.03, bowlCtrl.pitchTargetZ);
    }
  });
  window.addEventListener('keyup', (e) => { heldKeys[e.code] = false; });

  // ---------- Match Loop Helpers ----------
  function startMatch(cfg) {
    if (env && cfg.venue) env.setVenue(cfg.venue);
    matchState.oversLimit = cfg.overs;
    matchState.difficulty = cfg.diff;
    matchState.rules = {
      oneTipOneHand: cfg.oneTipOneHand,
      overWallOut: cfg.overWallOut,
      windowOut: cfg.windowOut,
      oneBounceOut: false
    };
    matchState.innings = 1;
    matchState.role = 'BATTING';
    matchState.runs = 0;
    matchState.wickets = 0;
    matchState.legalBalls = 0;
    matchState.target = null;
    matchState.overPills = [];
    const uTeam = cfg.userTeam || { color: 0x2563eb, captain: 'Aarav', vice: 'Kabir' };
    const oTeam = cfg.oppTeam  || { color: 0xea580c, captain: 'Rohan', vice: 'Vikram' };
    matchState.batters = [
      { name: uTeam.captain, runs: 0, balls: 0 },
      { name: uTeam.vice,    runs: 0, balls: 0 }
    ];
    matchState.bowlerStat = { name: oTeam.captain, wkts: 0, runs: 0 };

    // Apply selected team jersey colors to realistic 3D kits!
    batsman.shirtMat.color.setHex(uTeam.color);
    nonStriker.shirtMat.color.setHex(uTeam.color);
    bowler.shirtMat.color.setHex(oTeam.color);
    keeper.shirtMat.color.setHex(oTeam.color);
    fielderRigs.forEach(f => f.rig.shirtMat.color.setHex(oTeam.color));

    applyLighting(cfg.time);
    ui.renderModeControls('BATTING', matchState.activeCmd, bowlCtrl.selectedDeliveryId);
    prepareNextBall();
  }

  function prepareNextBall() {
    if (matchState.legalBalls >= matchState.oversLimit * 6 ||
        matchState.wickets >= matchState.maxWickets ||
        (matchState.target !== null && matchState.runs >= matchState.target)) {
      endInnings();
      return;
    }

    env.resetStumps();
    batCtrl.resetForBall();
    fieldAI.resetPositions();
    ui.setReplayVisible(false);

    matchState.runsOnCurrentBall = 0;
    matchState.runningBetween = false;
    matchState.runProg = 0;
    ball.batsmanX = -0.22;
    ball.batsmanZ = FIELD.BATSMAN_Z;

    // Position realistic cricketers cleanly
    batsman.root.position.set(ball.batsmanX, 0, ball.batsmanZ);
    batsman.root.rotation.y = 0;
    batsman.setPose('BATTING_STANCE');

    nonStriker.root.position.set(-0.95, 0, FIELD.BOWLER_Z - 0.4);
    nonStriker.root.rotation.y = Math.PI;
    nonStriker.setPose('IDLE_STANCE');

    bowler.root.position.set(0.32, 0, FIELD.BOWLER_RUNUP_Z);
    bowler.root.rotation.y = Math.PI;
    bowler.setPose('IDLE_STANCE');

    keeper.root.position.set(0.05, 0, FIELD.STUMPS_BAT_Z - 1.9);
    keeper.root.rotation.y = 0;
    keeper.setPose('IDLE_STANCE');

    ball.phase = 'READY';
    ball.x = 0.14; ball.y = 1.15; ball.z = FIELD.BOWLER_RUNUP_Z - 0.25;
    ballMesh.position.set(ball.x, ball.y, ball.z);

    if (matchState.role === 'BATTING') {
      camCtrl.setMode('BATTING_DEFAULT');
      pitchMarker.visible = false;
      matchState.phase = 'PRE_BALL';
      matchState.waitTimer = 0.85; // Guaranteed automatic AI bowler start!
      ui.updateScoreboard(buildHUDPayload('Bowler walking back to his mark...'));
    } else {
      camCtrl.setMode('BOWLING_DEFAULT');
      pitchMarker.visible = true;
      matchState.phase = 'PRE_BALL';
      ui.updateScoreboard(buildHUDPayload('Drag pitch target & click BOWL / press SPACE!'));
    }
  }

  function executeBattingCommand(cmd) {
    matchState.activeCmd = cmd;
    ui.renderModeControls('BATTING', cmd, bowlCtrl.selectedDeliveryId);
    if (matchState.role === 'BATTING' && matchState.phase === 'BALL_FLIGHT') {
      const res = batCtrl.executeSwing(ball, batsman, matchState.difficulty, cmd);
      if (res) {
        ui.showToast(res.label);
        if (res.hit) {
          emitHaptic(res.label.startsWith('PERFECT') ? [35, 20, 65] : [25]);
          matchState.phase = 'BALL_HIT';
          camCtrl.setMode('BALL_FOLLOW');
        } else {
          emitHaptic([12]);
        }
      }
    }
  }

  function handlePrimaryAction() {
    if (matchState.role === 'BATTING') {
      executeBattingCommand(matchState.activeCmd || 'GROUND');
    } else if (matchState.role === 'BOWLING' && matchState.phase === 'PRE_BALL') {
      // User triggers run-up with accuracy from oscillating bowling meter
      const err = Math.abs(matchState.bowlMeterVal - 0.5);
      const acc = err < 0.10 ? 1.0 : Math.max(0.45, 1.0 - err * 1.1);
      const isNoBall = err > 0.44;
      pitchMarker.visible = false;
      matchState.phase = 'BOWLING_RUNUP';
      bowlCtrl.startRunup(bowlCtrl.selectedDeliveryId, bowlCtrl.pitchTargetX, bowlCtrl.pitchTargetZ, acc, isNoBall);
      ui.updateScoreboard(buildHUDPayload(`Running in to bowl ${DELIVERIES[bowlCtrl.selectedDeliveryId].label}!`));
    }
  }

  function startRunSingle() {
    if (matchState.phase !== 'BALL_HIT' || matchState.runningBetween) return;
    matchState.runningBetween = true;
    matchState.runProg = 0;
    batsman.setPose('SPRINT_RUN');
    nonStriker.setPose('SPRINT_RUN');
    audio.uiClick();
  }

  function recordBallOutcome({ runs = 0, isWicket = false, extraType = null, pill = '•', summary = 'Dot ball', doReplay = false }) {
    if (matchState.phase === 'REPLAY' || matchState.phase === 'PRE_BALL') return;

    ball.phase = 'DEAD';
    matchState.runningBetween = false;

    if (extraType === 'WD' || extraType === 'NB') {
      matchState.runs += 1 + runs;
      matchState.bowlerStat.runs += 1 + runs;
      matchState.overPills.push(extraType);
      summary = extraType === 'WD' ? 'WIDE BALL! +1 Extra' : 'NO BALL! +1 Extra';
    } else {
      matchState.legalBalls += 1;
      matchState.runs += runs;
      matchState.batters[0].balls += 1;
      matchState.bowlerStat.runs += runs;
      if (isWicket) {
        emitHaptic([120, 40, 140]);
        matchState.wickets += 1;
        matchState.bowlerStat.wkts += 1;
        matchState.batters[0] = { name: `Bat #${matchState.wickets + 2}`, runs: 0, balls: 0 };
        audio.wicketGroan();
        batsman.setPose('DISAPPOINTED');
        bowler.setPose('CELEBRATE');
      } else {
        if (runs === 6) emitHaptic([80, 35, 110, 35, 70]);
        else if (runs === 4) emitHaptic([45, 25, 45]);
        matchState.batters[0].runs += runs;
        if (runs % 2 === 1) {
          const tmp = matchState.batters[0];
          matchState.batters[0] = matchState.batters[1];
          matchState.batters[1] = tmp;
        }
        if (runs >= 4) {
          audio.crowdCheer();
          batsman.setPose('CELEBRATE');
        }
      }
      if (matchState.legalBalls % 6 === 0) {
        const tmp = matchState.batters[0];
        matchState.batters[0] = matchState.batters[1];
        matchState.batters[1] = tmp;
      }
      matchState.overPills.push(pill);
      if (matchState.overPills.length > 6) matchState.overPills = [pill];
    }

    if (doReplay) {
      matchState.phase = 'REPLAY';
      matchState.replayTimer = 2.0;
      camCtrl.setMode('REPLAY');
      ui.setReplayVisible(true);
    } else {
      matchState.phase = 'PRE_BALL';
      matchState.waitTimer = 1.45;
      matchState._pendingNextReset = true;
    }

    ui.showToast(summary, 1500);
    ui.updateScoreboard(buildHUDPayload(summary, summary));
  }

  function endInnings() {
    if (matchState.innings === 1) {
      matchState.phase = 'INNINGS_OVER';
      matchState.target = matchState.runs + 1;
      ui.showModal(
        '1ST INNINGS COMPLETE',
        `TARGET: ${matchState.target} RUNS`,
        `You scored ${matchState.runs}/${matchState.wickets} in ${Math.floor(matchState.legalBalls / 6)}.${matchState.legalBalls % 6} overs. Step up to bowl & defend it!`,
        'START BOWLING'
      );
    } else {
      matchState.phase = 'MATCH_OVER';
      const won = matchState.runs < matchState.target;
      ui.showModal(
        'MATCH RESULT',
        won ? 'MOHALLA VICTORY!' : 'OPPONENTS WIN!',
        won
          ? `Brilliant street bowling! Defended ${matchState.target - 1} — opponents finished ${matchState.runs}/${matchState.wickets}.`
          : `Opponents reached ${matchState.runs}/${matchState.wickets} chasing ${matchState.target}.`,
        'PLAY AGAIN'
      );
    }
  }

  function handleModalNext() {
    if (matchState.phase === 'PAUSED') {
      matchState.phase = matchState.prevPhase;
      return;
    }
    if (matchState.phase === 'INNINGS_OVER') {
      matchState.innings = 2;
      matchState.role = 'BOWLING';
      matchState.runs = 0;
      matchState.wickets = 0;
      matchState.legalBalls = 0;
      matchState.overPills = [];
      const uTeam = ui.settings.userTeam || { color: 0x2563eb, captain: 'Aarav', vice: 'Kabir' };
      const oTeam = ui.settings.oppTeam  || { color: 0xea580c, captain: 'Rohan', vice: 'Vikram' };
      matchState.batters = [{ name: oTeam.captain, runs: 0, balls: 0 }, { name: oTeam.vice, runs: 0, balls: 0 }];
      matchState.bowlerStat = { name: uTeam.captain, wkts: 0, runs: 0 };
      batsman.shirtMat.color.setHex(oTeam.color);
      nonStriker.shirtMat.color.setHex(oTeam.color);
      bowler.shirtMat.color.setHex(uTeam.color);
      keeper.shirtMat.color.setHex(uTeam.color);
      fielderRigs.forEach(f => f.rig.shirtMat.color.setHex(uTeam.color));

      ui.renderModeControls('BOWLING', matchState.activeCmd, bowlCtrl.selectedDeliveryId);
      prepareNextBall();
      return;
    }
    startMatch(ui.settings);
  }

  function togglePause() {
    if (matchState.phase === 'PAUSED') {
      matchState.phase = matchState.prevPhase;
      ui.elResModal.classList.add('gc-hidden');
    } else if (!['MENU', 'INNINGS_OVER', 'MATCH_OVER'].includes(matchState.phase)) {
      matchState.prevPhase = matchState.phase;
      matchState.phase = 'PAUSED';
      ui.showModal('PAUSED', 'MATCH PAUSED', 'Catch your breath before stepping back onto the pitch.', 'RESUME');
    }
  }

  function buildHUDPayload(commentary, lastBall) {
    const dirObj = batCtrl.getDirection();
    const shotObj = batCtrl.getShot();
    const delObj = DELIVERIES[bowlCtrl.selectedDeliveryId];
    return {
      innings: matchState.innings,
      role: matchState.role,
      runs: matchState.runs,
      wickets: matchState.wickets,
      legalBalls: matchState.legalBalls,
      oversLimit: matchState.oversLimit,
      target: matchState.target,
      overPills: matchState.overPills,
      commentary,
      lastBall,
      cursorPct: matchState.role === 'BATTING' ? batCtrl.getTimingProgress(ball) * 100 : matchState.bowlMeterVal * 100,
      canRun: matchState.phase === 'BALL_HIT' && matchState.role === 'BATTING' && !matchState.runningBetween,
      runningNow: matchState.runningBetween,
      bat1: matchState.batters[0],
      bat2: matchState.batters[1],
      bowlerStat: matchState.bowlerStat
    };
  }

  // ---------- Main Frame Loop ----------
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());

    // Update character animators & flying stumps
    batsman.update(dt, matchState.runningBetween ? 6.5 : 0);
    nonStriker.update(dt, matchState.runningBetween ? 6.5 : 0);
    bowler.update(dt, bowlCtrl.state === 'RUNUP' ? 5.8 : 0);
    keeper.update(dt, 0);
    spectator1.update(dt, 0);
    env.stepStumps(dt);

    if (matchState.phase === 'MENU') {
      camCtrl.update({ x: 0, y: 1, z: 0 }, dt);
      renderer.render(scene, camCtrl.camera);
      return;
    }
    if (['PAUSED', 'INNINGS_OVER', 'MATCH_OVER'].includes(matchState.phase)) {
      renderer.render(scene, camCtrl.camera);
      return;
    }

    // 1. WASD steers the 360° Aim Wheel; 2. ARROW KEYS physically move the Batsman inside the crease!
    if (matchState.role === 'BATTING') {
      let ax = phoneState.aimX || 0, ay = phoneState.aimY || 0;
      if (heldKeys['KeyW']) ay += 1;
      if (heldKeys['KeyS']) ay -= 1;
      if (heldKeys['KeyD']) ax += 1;
      if (heldKeys['KeyA']) ax -= 1;
      if (Math.hypot(ax, ay) > 0.15) {
        const targetAng = Math.atan2(ax, ay);
        let diff = targetAng - batCtrl.aimAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        batCtrl.setAimAngle(batCtrl.aimAngle + diff * Math.min(1, dt * 8.5));
      }

      if (matchState.phase === 'PRE_BALL' || matchState.phase === 'BOWLING_RUNUP' || matchState.phase === 'BALL_FLIGHT') {
        let moveX = phoneState.footX || 0, moveZ = phoneState.footZ || 0;
        // Facing +Z: screen right is -X, screen left is +X!
        if (heldKeys['ArrowRight']) moveX -= 1;
        if (heldKeys['ArrowLeft'])  moveX += 1;
        if (heldKeys['ArrowUp'])    moveZ += 1;
        if (heldKeys['ArrowDown'])  moveZ -= 1;
        if (moveX !== 0 || moveZ !== 0) {
          ball.batsmanX = THREE.MathUtils.clamp(ball.batsmanX + moveX * 2.4 * dt, -0.85, 0.62);
          ball.batsmanZ = THREE.MathUtils.clamp(ball.batsmanZ + moveZ * 2.4 * dt, FIELD.BATSMAN_Z - 0.55, FIELD.BATSMAN_Z + 1.25);
          batsman.root.position.set(ball.batsmanX, 0, ball.batsmanZ);
        }
      }

      ui.drawFieldMinimap(batCtrl.aimAngle, batCtrl.getDirection().label, fieldAI.fielders, { x: keeper.root.position.x, z: keeper.root.position.z }, ball);
    } else if (matchState.role === 'BOWLING' && matchState.phase === 'PRE_BALL') {
      // Allow phone thumbstick to move Pitch Target smoothly!
      if (Math.abs(phoneState.aimX) > 0.12 || Math.abs(phoneState.aimY) > 0.12) {
        bowlCtrl.pitchTargetX = THREE.MathUtils.clamp(bowlCtrl.pitchTargetX - phoneState.aimX * 2.2 * dt, -1.35, 1.35);
        bowlCtrl.pitchTargetZ = THREE.MathUtils.clamp(bowlCtrl.pitchTargetZ + phoneState.aimY * 3.5 * dt, -7.9, -1.2);
        pitchMarker.position.set(bowlCtrl.pitchTargetX, 0.03, bowlCtrl.pitchTargetZ);
      }
    }

    // Relay live telemetry to Phone DualSense HUD (~15Hz)
    const nowMs = performance.now();
    if (pcSocket && activeRoom && nowMs - phoneState.lastTel > 65) {
      phoneState.lastTel = nowMs;
      const ov = Math.floor(matchState.legalBalls / 6), bi = matchState.legalBalls % 6;
      pcSocket.emit('gully-telemetry', {
        roomCode: activeRoom,
        teamShort: (matchState.role === 'BATTING' ? ui.settings.userTeam.short : ui.settings.oppTeam.short),
        runs: matchState.runs,
        wickets: matchState.wickets,
        oversText: `${ov}.${bi}/${matchState.oversLimit >= 50 ? 'NET' : matchState.oversLimit}`,
        role: matchState.role,
        cursorPct: matchState.role === 'BATTING' ? batCtrl.getTimingProgress(ball) * 100 : matchState.bowlMeterVal * 100,
        status: `${batCtrl.getDirection().label} • ${matchState.phase === 'BALL_FLIGHT' ? 'SWING NOW!' : 'READY'}`
      });
    }

    // Oscillate Bowling Accuracy Meter when user is about to bowl
    if (matchState.role === 'BOWLING' && matchState.phase === 'PRE_BALL') {
      matchState.bowlMeterVal += matchState.bowlMeterDir * dt * 1.45;
      if (matchState.bowlMeterVal >= 1) { matchState.bowlMeterVal = 1; matchState.bowlMeterDir = -1; }
      if (matchState.bowlMeterVal <= 0) { matchState.bowlMeterVal = 0; matchState.bowlMeterDir = 1; }
    }

    // State Machine
    if (matchState.phase === 'PRE_BALL') {
      matchState.waitTimer -= dt;
      if (matchState.waitTimer <= 0) {
        if (matchState._pendingNextReset) {
          matchState._pendingNextReset = false;
          prepareNextBall();
        } else if (matchState.role === 'BATTING') {
          const del = bowlCtrl.startAIRunup(matchState.difficulty);
          matchState.phase = 'BOWLING_RUNUP';
          ui.updateScoreboard(buildHUDPayload(`Bowler running in with ${del.label}...`));
        }
      }
    } else if (matchState.phase === 'BOWLING_RUNUP') {
      bowlCtrl.step(dt, bowler, ball, () => {
        matchState.phase = 'BALL_FLIGHT';
      });
    } else if (matchState.phase === 'BALL_FLIGHT') {
      const ev = physics.stepDelivery(ball, dt);
      // AI Batsman Decision when User is Bowling
      if (matchState.role === 'BOWLING' && !batCtrl.hasSwungThisBall && ball.z <= FIELD.BATSMAN_Z + 0.55) {
        batCtrl.hasSwungThisBall = true;
        if (ball.isWide) {
          batsman.setPose('IDLE_STANCE');
        } else {
          const dec = fieldAI.chooseAIBatSwing(ball, matchState.difficulty);
          if (dec.swing) {
            batsman.setPose(dec.shot.anim);
            audio.batHit('GOOD');
            ball.phase = 'HIT_IN_PLAY';
            ball.bounces = 0; ball.wallTouched = false;
            ball.vx = dec.vx; ball.vy = dec.vy; ball.vz = dec.vz;
            matchState.phase = 'BALL_HIT';
            camCtrl.setMode('BALL_FOLLOW');
          }
        }
      }

      if (ev && ev.event === 'BOWLED') {
        env.smashStumps();
        audio.stumpSmash();
        recordBallOutcome({ isWicket: true, pill: 'W', summary: 'CLEAN BOWLED! Stumps shattered!', doReplay: true });
      } else if (ev && ev.event === 'PAST_KEEPER') {
        if (ball.isNoBall) {
          recordBallOutcome({ runs: 0, extraType: 'NB', summary: 'NO BALL! Overstepped crease!' });
        } else if (ball.isWide) {
          recordBallOutcome({ runs: 0, extraType: 'WD', summary: 'WIDE BALL! +1 Extra' });
        } else if (ball.lbwTriggered) {
          recordBallOutcome({ isWicket: true, pill: 'W', summary: 'OUT LBW! Plumb in front of middle stump!', doReplay: true });
        } else {
          recordBallOutcome({ runs: 0, pill: '•', summary: 'Dot ball! Safely collected by keeper.' });
        }
      }
    } else if (matchState.phase === 'BALL_HIT') {
      // Sprint batsmen if user chose to run between wickets!
      if (matchState.runningBetween) {
        matchState.runProg += dt * 0.62; // ~1.6s to cross 16m gully pitch!
        const zBat = THREE.MathUtils.lerp(FIELD.BATSMAN_Z, FIELD.BOWLER_Z, Math.min(1, matchState.runProg));
        const zNon = THREE.MathUtils.lerp(FIELD.BOWLER_Z, FIELD.BATSMAN_Z, Math.min(1, matchState.runProg));
        batsman.root.position.set(-0.25, 0, zBat);
        nonStriker.root.position.set(-0.95, 0, zNon);
        if (matchState.runProg >= 1.0) {
          matchState.runsOnCurrentBall += 1;
          matchState.runningBetween = false;
          batsman.setPose('IDLE_STANCE');
          nonStriker.setPose('IDLE_STANCE');
          ui.showToast(`COMPLETED ${matchState.runsOnCurrentBall} RUN!`);
        }
      }

      if (ball.phase === 'THROW_BACK') {
        // Ball thrown by fielder toward striker stumps -> Run-Out check!
        ball.vy -= 17.5 * dt;
        ball.x += ball.vx * dt;
        ball.y = Math.max(0.09, ball.y + ball.vy * dt);
        ball.z += ball.vz * dt;
        if (Math.hypot(ball.x, ball.z - FIELD.STUMPS_BAT_Z) < 0.7) {
          if (matchState.runningBetween && matchState.runProg < 0.92) {
            env.smashStumps();
            audio.stumpSmash();
            recordBallOutcome({ isWicket: true, pill: 'W', summary: 'RUN OUT! Direct throw caught outside crease!', doReplay: true });
          } else {
            const r = matchState.runsOnCurrentBall;
            recordBallOutcome({ runs: r, pill: String(r), summary: r > 0 ? `Good running — ${r} run!` : 'Dot ball! Sharp fielding stop.' });
          }
        }
      } else {
        const hitEv = physics.stepHitBall(ball, dt, matchState.rules);
        if (hitEv) {
          if (hitEv.event === 'FOUR') {
            recordBallOutcome({ runs: 4, pill: '4', summary: `FOUR! ${hitEv.reason}` });
          } else if (hitEv.event === 'SIX') {
            recordBallOutcome({ runs: 6, pill: '6', summary: `SIX! ${hitEv.reason}`, doReplay: true });
          } else if (hitEv.event === 'OVER_WALL_OUT') {
            recordBallOutcome({ isWicket: true, pill: 'W', summary: 'OUT! Into neighbour’s house (Over Wall Rule)!', doReplay: true });
          } else if (hitEv.event === 'WINDOW_HIT') {
            if (matchState.rules.windowOut) {
              recordBallOutcome({ isWicket: true, pill: 'W', summary: 'GLASS SMASHED! You hit the window — OUT!', doReplay: true });
            } else {
              matchState.runs = Math.max(0, matchState.runs - 2);
              recordBallOutcome({ runs: 0, pill: '•', summary: 'GLASS SMASHED! -2 Penalty Runs!' });
            }
          } else if (hitEv.event === 'STOPPED') {
            const r = matchState.runsOnCurrentBall || (Math.abs(ball.z - FIELD.BATSMAN_Z) > 10 ? 1 : 0);
            recordBallOutcome({ runs: r, pill: r ? String(r) : '•', summary: r ? `${r} Run scored cleanly.` : 'Stopped inside the gully — Dot.' });
          }
        } else {
          const fldEv = fieldAI.updateFielders(ball, dt, matchState.rules, matchState.difficulty, matchState.runningBetween);
          if (fldEv && (fldEv.event === 'CAUGHT' || fldEv.event === 'ONE_TIP_CAUGHT')) {
            recordBallOutcome({ isWicket: true, pill: 'W', summary: fldEv.reason, doReplay: true });
          }
        }
      }
    } else if (matchState.phase === 'REPLAY') {
      matchState.replayTimer -= dt;
      if (matchState.replayTimer <= 0) {
        ui.setReplayVisible(false);
        prepareNextBall();
      }
    }

    ballMesh.position.set(ball.x, ball.y, ball.z);
    camCtrl.update({ x: ball.x, y: ball.y, z: ball.z }, dt);
    ui.updateScoreboard(buildHUDPayload());
    renderer.render(scene, camCtrl.camera);
  }

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camCtrl.setAspect(window.innerWidth / window.innerHeight);
  });

  animate();
})();
