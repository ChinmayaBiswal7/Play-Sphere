import { ARENA, CARDS, DECK_ORDER, FORMATIONS } from './config.js';
import { VedicAudio } from './audio.js';
import { buildUnitMesh } from './models.js';
import { KurukshetraArena } from './arena.js';
import { WarlordAI } from './ai.js';
import { KurukshetraUI } from './ui.js';

/**
 * Kurukshetra: Astra Clash 3D — Real-Time 3D Clash Royale + Ancient Vedic Strategy Engine
 */
(function () {
  'use strict';

  const root = document.getElementById('root');
  if (!root || typeof THREE === 'undefined') {
    console.error('[Kurukshetra3D] Missing #root or THREE library');
    return;
  }

  const audio = new VedicAudio();
  const ai = new WarlordAI();

  const state = {
    phase: 'HUB', // 'HUB' | 'PLAYING' | 'PAUSED' | 'ENDED'
    mode: 'clash',
    diff: 'commander',
    formationId: 'SHIELD_WALL',
    karma: 5.0,
    timeLeft: 180,
    speedMul: 1,
    shankhCd: 0,
    shankhSurgeTimer: 0,
    pCrowns: 0,
    eCrowns: 0,
    deck: [...DECK_ORDER],
    hand: DECK_ORDER.slice(0, 4),
    queue: DECK_ORDER.slice(4),
    selectedIdx: 0,
    shakeTimer: 0
  };

  let units = [];
  let projectiles = [];
  let fxMeshes = [];

  const ui = new KurukshetraUI(root, {
    onStartBattle: (cfg) => startBattle(cfg),
    onReturnHub: () => { state.phase = 'HUB'; clearUnits(); },
    onSelectHandCard: (idx) => { state.selectedIdx = idx; refreshHandUI(); audio.bowTwang(); },
    onCycleFormation: () => cycleFormation(),
    onBlowShankh: () => triggerShankhWarcry(),
    onToggleSpeed: () => { state.speedMul = state.speedMul === 1 ? 2 : 1; return state.speedMul; },
    onToggleSfx: () => { audio.enabled = !audio.enabled; return audio.enabled; },
    onTogglePause: () => togglePause(),
    onModalNext: () => {
      if (state.phase === 'PAUSED') { state.phase = 'PLAYING'; return; }
      startBattle(ui.settings);
    }
  });

  // ---------- Three.js Scene & Elevated Clash Isometric Camera ----------
  const canvas = document.getElementById('kr-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2d180c);
  scene.fog = new THREE.FogExp2(0x4a2611, 0.011);

  const hemi = new THREE.HemisphereLight(0xffedd5, 0x451a03, 0.72);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffcf87, 1.4);
  sun.position.set(-16, 30, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -20; sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 24;  sun.shadow.camera.bottom = -24;
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 150);
  const baseCamPos = new THREE.Vector3(0, 26.5, -24.5);
  camera.position.copy(baseCamPos);
  camera.lookAt(0, 0.5, 1.0);

  const arena = new KurukshetraArena(scene);

  // Deploy cursor preview ring on battlefield
  const deployRing = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 0.85, 24),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  deployRing.rotation.x = -Math.PI / 2;
  deployRing.position.set(0, 0.1, -6);
  deployRing.visible = false;
  scene.add(deployRing);

  // ---------- Battlefield Raycast Deployment ----------
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  function getFieldCoords(clientX, clientY) {
    const ndc = new THREE.Vector2((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const pt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, pt)) {
      return {
        x: THREE.MathUtils.clamp(pt.x, -ARENA.WIDTH / 2 + 1.2, ARENA.WIDTH / 2 - 1.2),
        z: THREE.MathUtils.clamp(pt.z, -ARENA.LENGTH / 2 + 1.5, ARENA.LENGTH / 2 - 1.5)
      };
    }
    return null;
  }

  canvas.addEventListener('pointermove', (e) => {
    if (state.phase !== 'PLAYING') { deployRing.visible = false; return; }
    const pt = getFieldCoords(e.clientX, e.clientY);
    if (!pt) return;
    const card = CARDS[state.hand[state.selectedIdx]];
    const zClamped = (card && card.type === 'spell') ? pt.z : Math.min(ARENA.PLAYER_MAX_DEPLOY_Z, pt.z);
    deployRing.position.set(pt.x, 0.1, zClamped);
    deployRing.scale.setScalar(card && card.radius ? card.radius * 0.65 : 1.0);
    deployRing.visible = true;
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'PLAYING' || e.button !== 0) return;
    const pt = getFieldCoords(e.clientX, e.clientY);
    if (!pt) return;
    playSelectedCardAt(pt.x, pt.z);
  });

  window.addEventListener('keydown', (e) => {
    if (state.phase !== 'PLAYING' && state.phase !== 'PAUSED') return;
    if (e.code === 'Escape') { togglePause(); return; }
    if (state.phase !== 'PLAYING') return;
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
      state.selectedIdx = parseInt(e.code.replace('Digit', ''), 10) - 1;
      refreshHandUI();
    } else if (e.code === 'KeyQ') {
      cycleFormation();
    } else if (e.code === 'KeyR') {
      triggerShankhWarcry();
    } else if (e.code === 'Space') {
      e.preventDefault();
      state.speedMul = state.speedMul === 1 ? 2 : 1;
      document.getElementById('kr-btn-spd').textContent = `${state.speedMul}x SPD`;
    }
  });

  // ---------- Card Playing, Spawning & Astra Spells ----------
  function refreshHandUI() {
    ui.renderHand(state.hand, state.queue[0], state.selectedIdx, state.karma);
  }

  function playSelectedCardAt(x, z) {
    const cardId = state.hand[state.selectedIdx];
    const card = CARDS[cardId];
    if (!card || state.karma < card.karma) {
      ui.showToast('NEED MORE KARMA!', 850);
      return;
    }

    state.karma -= card.karma;
    if (card.type === 'spell') {
      castAstraSpell(cardId, x, z, true);
    } else {
      const deployZ = Math.min(ARENA.PLAYER_MAX_DEPLOY_Z, z);
      spawnCardUnits(cardId, x, deployZ, true);
    }

    // Cycle card cleanly
    const used = state.hand[state.selectedIdx];
    state.hand[state.selectedIdx] = state.queue.shift();
    state.queue.push(used);
    refreshHandUI();
  }

  function spawnCardUnits(cardId, x, z, isPlayer) {
    const card = CARDS[cardId];
    if (!card) return;
    audio.warDrum();
    const count = card.count || 1;
    for (let i = 0; i < count; i++) {
      const ox = count > 1 ? (i === 0 ? -0.75 : 0.75) : 0;
      const model = buildUnitMesh(cardId, isPlayer);
      model.root.position.set(x + ox, 0, z);
      model.root.rotation.y = isPlayer ? 0 : Math.PI;
      scene.add(model.root);

      units.push({
        id: Math.random().toString(36).slice(2),
        cardId, card, isPlayer,
        x: x + ox, z,
        hp: card.hp, maxHp: card.hp,
        atkCd: 0,
        charged: !!card.chargeBonus,
        life: card.life || 999,
        healTick: 0,
        mesh: model.root, hpFill: model.hpFill
      });
    }
  }

  function castAstraSpell(cardId, x, z, isPlayer) {
    const card = CARDS[cardId];
    if (!card) return;
    audio.agniBlast();
    state.shakeTimer = 0.35;

    // Expanding glowing Astra Ring VFX
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.4, card.radius, 32),
      new THREE.MeshBasicMaterial({ color: card.color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.25, z);
    scene.add(ring);
    fxMeshes.push({ mesh: ring, life: 0.65, maxLife: 0.65, grow: cardId === 'surya_chakra' });

    // Deal AoE damage to opposing units & towers inside radius!
    units.forEach(u => {
      if (u.isPlayer !== isPlayer && Math.hypot(u.x - x, u.z - z) <= card.radius) {
        u.hp -= card.dmg;
      }
    });
    arena.towers.forEach(t => {
      if (t.alive && t.isPlayer !== isPlayer && Math.hypot(t.x - x, t.z - z) <= card.radius + 1.2) {
        damageTower(t, card.dmg * 0.45);
      }
    });
    ui.showToast(`${card.name.toUpperCase()} CAST!`, 1100);
  }

  function cycleFormation() {
    const order = Object.keys(FORMATIONS);
    const nextIdx = (order.indexOf(state.formationId) + 1) % order.length;
    state.formationId = order[nextIdx];
    audio.bowTwang();
    ui.showToast(`VYUH: ${FORMATIONS[state.formationId].label.toUpperCase()}`, 1100);
  }

  function triggerShankhWarcry() {
    if (state.shankhCd > 0) return;
    state.shankhCd = 28;
    state.shankhSurgeTimer = 6.0;
    audio.shankhHorn();
    state.shakeTimer = 0.28;
    ui.showToast('🐚 PANCHAJANYA SHANKH! DHARMA SURGE!', 1800);

    const wave = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 2.5, 36),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    wave.rotation.x = -Math.PI / 2;
    wave.position.set(0, 0.25, -8);
    scene.add(wave);
    fxMeshes.push({ mesh: wave, life: 0.9, maxLife: 0.9, grow: true, scaleBoost: 7 });
  }

  function damageTower(tower, dmg) {
    if (!tower.alive) return;
    tower.hp = Math.max(0, tower.hp - dmg);
    tower.awakened = true;
    const pct = tower.hp / tower.maxHp;
    tower.hpFill.scale.x = Math.max(0.001, pct);
    tower.hpFill.position.x = -1.24 * (1 - pct);

    if (tower.hp <= 0) {
      tower.alive = false;
      tower.mesh.visible = false;
      audio.towerFall();
      state.shakeTimer = 0.45;

      // Awaken King Citadel immediately if a Watchtower falls!
      arena.towers.filter(x => x.isPlayer === tower.isPlayer && x.isKing).forEach(k => { k.awakened = true; });

      if (tower.isPlayer) state.eCrowns += tower.isKing ? 3 : 1;
      else state.pCrowns += tower.isKing ? 3 : 1;

      if (tower.isKing) {
        endBattle(tower.isPlayer ? 'DEFEAT' : 'VICTORY', tower.isPlayer ? 'Your Citadel fell!' : 'Kaurava Citadel shattered!');
      } else {
        ui.showToast(tower.isPlayer ? 'WATCHTOWER LOST!' : 'ENEMY WATCHTOWER CRUMBLED!', 1500);
      }
    }
  }

  function fireArrow(fromX, fromY, fromZ, target, dmg, colorHex = 0xfacc15) {
    const arrow = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
    arrow.position.set(fromX, fromY, fromZ);
    scene.add(arrow);
    projectiles.push({ mesh: arrow, target, dmg, speed: 17 });
  }

  function clearUnits() {
    units.forEach(u => scene.remove(u.mesh));
    units = [];
    projectiles.forEach(p => scene.remove(p.mesh));
    projectiles = [];
    fxMeshes.forEach(f => scene.remove(f.mesh));
    fxMeshes = [];
  }

  function startBattle(cfg) {
    clearUnits();
    arena.resetTowers();
    ai.reset();

    state.mode = cfg.mode || 'clash';
    state.diff = cfg.diff || 'commander';
    state.formationId = cfg.formation || 'SHIELD_WALL';
    state.karma = 5.5;
    state.timeLeft = 180;
    state.shankhCd = 0;
    state.shankhSurgeTimer = 0;
    state.pCrowns = 0;
    state.eCrowns = 0;
    state.hand = DECK_ORDER.slice(0, 4);
    state.queue = DECK_ORDER.slice(4);
    state.selectedIdx = 0;
    state.phase = 'PLAYING';

    document.getElementById('kr-mode-badge').textContent = state.mode === 'blitz' ? 'MAHAYUDDHA 2X BLITZ' : 'DHARMA CLASH';
    audio.shankhHorn();
    refreshHandUI();
    ui.showToast('BATTLE COMMENCES! DEPLOY ON YOUR SIDE!', 1600);
  }

  function endBattle(result, desc) {
    state.phase = 'ENDED';
    audio.victoryFanfare();
    ui.showModal(
      'KURUKSHETRA RESULT',
      result === 'VICTORY' ? 'DHARMA VICTORY!' : (result === 'DRAW' ? 'STALEMATE DRAW!' : 'KAURAVA TRIUMPH'),
      `${desc} Crowns: You ${state.pCrowns} - ${state.eCrowns} Enemy.`,
      'FIGHT AGAIN'
    );
  }

  function togglePause() {
    if (state.phase === 'PAUSED') {
      state.phase = 'PLAYING';
      document.getElementById('kr-res-modal').classList.add('kr-hidden');
    } else if (state.phase === 'PLAYING') {
      state.phase = 'PAUSED';
      ui.showModal('PAUSED', 'WAR COUNCIL PAUSE', 'Plan your next Vyuh counterpush.', 'RESUME BATTLE');
    }
  }

  // ---------- Main Frame Loop ----------
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const rawDt = Math.min(0.05, clock.getDelta());
    const now = performance.now() / 1000;
    arena.updateVisuals(rawDt, now);

    if (state.phase !== 'PLAYING') {
      renderer.render(scene, camera);
      return;
    }

    const dt = rawDt * state.speedMul;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.shankhCd > 0) state.shankhCd = Math.max(0, state.shankhCd - dt);
    if (state.shankhSurgeTimer > 0) state.shankhSurgeTimer = Math.max(0, state.shankhSurgeTimer - dt);

    const doubleKarma = (state.mode === 'blitz' || state.timeLeft <= 60);
    const prevKarmaInt = Math.floor(state.karma);
    state.karma = Math.min(10, state.karma + dt * 0.42 * (doubleKarma ? 2.0 : 1.0));
    if (Math.floor(state.karma) !== prevKarmaInt) refreshHandUI();

    // Camera impact shake
    if (state.shakeTimer > 0) {
      state.shakeTimer -= rawDt;
      camera.position.set(
        baseCamPos.x + (Math.random() - 0.5) * 0.55,
        baseCamPos.y + (Math.random() - 0.5) * 0.45,
        baseCamPos.z
      );
    } else {
      camera.position.copy(baseCamPos);
    }

    // AI Decision Step
    ai.step(dt, state.diff, doubleKarma ? 2.0 : 1.0, units, spawnCardUnits, castAstraSpell);

    const playerForm = FORMATIONS[state.formationId] || FORMATIONS.SHIELD_WALL;
    const surgeBoost = state.shankhSurgeTimer > 0 ? 1.25 : 1.0;

    // Update Troops & Totems
    for (let i = units.length - 1; i >= 0; i--) {
      const u = units[i];
      if (u.hp <= 0) {
        scene.remove(u.mesh);
        units.splice(i, 1);
        continue;
      }

      if (u.card.type === 'totem') {
        u.life -= dt;
        u.healTick += dt;
        if (u.healTick >= 0.5) {
          u.healTick = 0;
          units.forEach(ally => {
            if (ally.isPlayer === u.isPlayer && Math.hypot(ally.x - u.x, ally.z - u.z) <= u.card.radius) {
              ally.hp = Math.min(ally.maxHp, ally.hp + u.card.healPerSec * 0.5);
            }
          });
        }
        if (u.life <= 0) u.hp = 0;
        continue;
      }

      if (u.atkCd > 0) u.atkCd -= dt;

      // Acquire nearest target (Respects building-only siege elephants!)
      let target = null;
      let bestDist = Infinity;

      if (u.card.targetPref !== 'buildings') {
        units.forEach(other => {
          if (other.isPlayer === u.isPlayer || other.hp <= 0) return;
          if (other.card.lane === 'air' && u.card.range < 3.0 && u.card.lane !== 'air') return;
          const d = Math.hypot(other.x - u.x, other.z - u.z);
          if (d < bestDist && d <= 9.5) { bestDist = d; target = other; }
        });
      }
      if (!target) {
        arena.towers.forEach(t => {
          if (t.isPlayer === u.isPlayer || !t.alive) return;
          const d = Math.hypot(t.x - u.x, t.z - u.z);
          if (d < bestDist) { bestDist = d; target = t; }
        });
      }

      if (target) {
        if (bestDist <= u.card.range + (target.isKing ? 1.4 : (target.maxHp ? 0.8 : 0.2))) {
          // Attack Target!
          u.mesh.rotation.y = Math.atan2(target.x - u.x, target.z - u.z);
          if (u.atkCd <= 0) {
            u.atkCd = u.card.atkRate;
            const dmgMul = u.isPlayer ? (playerForm.dmgMul * surgeBoost) : 1.0;
            const hitDmg = u.card.dmg * dmgMul * (u.charged ? u.card.chargeBonus : 1.0);
            u.charged = false;

            if (u.card.range > 3.5) {
              audio.bowTwang();
              fireArrow(u.x, 1.3, u.z, target, hitDmg, u.isPlayer ? 0x38bdf8 : 0xfb923c);
            } else {
              audio.maceHit();
              if (target.isKing !== undefined) damageTower(target, hitDmg);
              else {
                const armor = target.isPlayer ? playerForm.armMul : 1.0;
                target.hp -= hitDmg * armor;
              }
            }
          }
        } else {
          // March toward target — Ground units funnel across Left/Right Stone Bridges!
          let destX = target.x, destZ = target.z;
          const crossesRiver = (u.z < -0.5 && target.z > 0.5) || (u.z > 0.5 && target.z < -0.5);
          if (u.card.lane !== 'air' && crossesRiver) {
            destX = u.x < 0 ? ARENA.LEFT_BRIDGE_X : ARENA.RIGHT_BRIDGE_X;
            destZ = 0;
          }
          const dx = destX - u.x, dz = destZ - u.z;
          const len = Math.max(0.01, Math.hypot(dx, dz));
          const spdMul = u.isPlayer ? (playerForm.spdMul * surgeBoost) : 1.0;
          u.x += (dx / len) * u.card.speed * spdMul * dt;
          u.z += (dz / len) * u.card.speed * spdMul * dt;
          u.mesh.position.set(u.x, 0, u.z);
          u.mesh.rotation.y = Math.atan2(dx, dz);
        }
      }

      const hpPct = Math.max(0.001, u.hp / u.maxHp);
      u.hpFill.scale.x = hpPct;
    }

    // Tower Defense Arrows
    arena.towers.forEach(t => {
      if (!t.alive || !t.awakened) return;
      if (t.atkCd > 0) { t.atkCd -= dt; return; }
      let bestU = null, bd = Infinity;
      units.forEach(u => {
        if (u.isPlayer !== t.isPlayer && u.hp > 0) {
          const d = Math.hypot(u.x - t.x, u.z - t.z);
          if (d <= t.range && d < bd) { bd = d; bestU = u; }
        }
      });
      if (bestU) {
        t.atkCd = t.atkRate;
        fireArrow(t.x, t.isKing ? 4.5 : 3.4, t.z, bestU, t.dmg, t.isPlayer ? 0x60a5fa : 0xef4444);
      }
    });

    // Update Flying Arrows
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      if (!p.target || p.target.hp <= 0 || p.target.alive === false) {
        scene.remove(p.mesh);
        projectiles.splice(i, 1);
        continue;
      }
      const dx = p.target.x - p.mesh.position.x;
      const dz = p.target.z - p.mesh.position.z;
      const dy = 1.0 - p.mesh.position.y;
      const d = Math.hypot(dx, dy, dz);
      if (d < 0.45) {
        if (p.target.isKing !== undefined) damageTower(p.target, p.dmg);
        else {
          const armor = p.target.isPlayer ? playerForm.armMul : 1.0;
          p.target.hp -= p.dmg * armor;
        }
        scene.remove(p.mesh);
        projectiles.splice(i, 1);
      } else {
        p.mesh.position.x += (dx / d) * p.speed * dt;
        p.mesh.position.y += (dy / d) * p.speed * dt;
        p.mesh.position.z += (dz / d) * p.speed * dt;
      }
    }

    // Update Astra / Shankh Ring FX
    for (let i = fxMeshes.length - 1; i >= 0; i--) {
      const f = fxMeshes[i];
      f.life -= rawDt;
      if (f.grow) {
        const s = 1 + (1 - f.life / f.maxLife) * (f.scaleBoost || 1.8);
        f.mesh.scale.set(s, s, s);
      }
      f.mesh.material.opacity = Math.max(0, f.life / f.maxLife);
      if (f.life <= 0) {
        scene.remove(f.mesh);
        fxMeshes.splice(i, 1);
      }
    }

    if (state.timeLeft <= 0) {
      const res = state.pCrowns > state.eCrowns ? 'VICTORY' : (state.pCrowns < state.eCrowns ? 'DEFEAT' : 'DRAW');
      endBattle(res, 'Time expired on the battlefield of Kurukshetra!');
    }

    ui.updateBattleHUD({
      karma: state.karma,
      timeLeft: state.timeLeft,
      pCrowns: state.pCrowns,
      eCrowns: state.eCrowns,
      doubleKarma,
      formationId: state.formationId,
      shankhReady: state.shankhCd <= 0,
      shankhCd: state.shankhCd
    });

    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });

  animate();
})();
