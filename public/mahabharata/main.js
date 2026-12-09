import { SaveManager } from './engine/SaveManager.js';
import { AudioEngine } from './engine/AudioEngine.js';
import { WorldEngine } from './engine/WorldEngine.js';
import { buildMythicCharacter } from './engine/CharacterBuilder.js';
import { ADHYAS, ADHYA_LIST } from './adhyas/registry.js';

/**
 * MAHABHARATA: DHARMA CHRONICLES 3D — Open-World Action RPG
 * Powered by Three.js + Kaggle Mahabharata Warriors, Parvas & Bhagavad Gita Datasets
 */
(async function () {
  'use strict';

  const root = document.getElementById('root');
  if (!root || typeof THREE === 'undefined') return;

  // Load processed Kaggle datasets cleanly
  const [warriors, gitaVerses, parvasIndex] = await Promise.all([
    fetch('./data/warriors.json').then(r => r.json()).catch(() => []),
    fetch('./data/gita_verses.json').then(r => r.json()).catch(() => []),
    fetch('./data/parvas_index.json').then(r => r.json()).catch(() => [])
  ]);

  const findWarrior = (name) => {
    const nl = (name || '').toLowerCase();
    return warriors.find(w => w.name.toLowerCase() === nl) ||
           warriors.find(w => w.name.toLowerCase().includes(nl)) ||
           { name, role: 'Mahabharata Hero', allegiance: 'Pandavas', weaponType: 'bow', hp: 1200, atk: 120 };
  };

  const saveMgr = new SaveManager();
  const audio = new AudioEngine();

  // ---------- Inject AAA RPG Styles ----------
  const style = document.createElement('style');
  style.textContent = `
    * { box-sizing: border-box; user-select: none; }
    html, body, #root { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #090604; font-family: 'Inter', 'Segoe UI', sans-serif; color: #fef3c7; }
    #mh-canvas { width: 100%; height: 100%; display: block; outline: none; cursor: crosshair; }
    .mh-glass { background: rgba(18, 11, 6, 0.86); backdrop-filter: blur(10px); border: 1px solid rgba(251, 191, 36, 0.35); border-radius: 14px; box-shadow: 0 12px 32px rgba(0,0,0,0.6); }
    .mh-hud { position: absolute; inset: 0; pointer-events: none; z-index: 10; display: flex; flex-direction: column; justify-content: space-between; padding: 14px 18px; }
    .mh-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .mh-bar { height: 10px; background: rgba(0,0,0,0.65); border-radius: 999px; overflow: hidden; border: 1px solid rgba(255,255,255,0.2); margin-top: 4px; }
    .mh-hp-fill { height: 100%; background: linear-gradient(90deg, #dc2626, #ef4444); transition: width 0.12s; }
    .mh-pr-fill { height: 100%; background: linear-gradient(90deg, #0284c7, #38bdf8); transition: width 0.12s; }
    .mh-bottom { display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; }
    .mh-astra-bar { display: flex; gap: 8px; pointer-events: auto; }
    .mh-astra-slot { width: 82px; height: 82px; border-radius: 12px; border: 2px solid rgba(251,191,36,0.45); background: rgba(18,11,6,0.9); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; cursor: pointer; position: relative; font-size: 11px; font-weight: 800; }
    .mh-astra-slot:hover { border-color: #fde047; transform: translateY(-2px); }
    .mh-astra-slot.cd { opacity: 0.45; }
    .mh-interact-prompt { position: fixed; bottom: 130px; left: 50%; transform: translateX(-50%); background: rgba(217,119,6,0.92); color: #fff; padding: 8px 20px; border-radius: 999px; font-weight: 900; font-size: 13px; border: 2px solid #fde047; z-index: 15; pointer-events: none; }
    .mh-toast { position: fixed; top: 15%; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, rgba(217,119,6,0.95), rgba(124,45,18,0.95)); border: 2px solid #fde047; color: #fff; font-family: 'Cinzel Decorative', serif; font-size: 18px; padding: 8px 24px; border-radius: 999px; z-index: 22; pointer-events: none; }
    .mh-btn { background: linear-gradient(135deg, #f59e0b, #d97706); color: #fff; border: none; border-radius: 10px; padding: 9px 18px; font-size: 13px; font-weight: 900; cursor: pointer; pointer-events: auto; }
    .mh-btn-sec { background: rgba(255,255,255,0.1); color: #fef3c7; border: 1px solid rgba(255,255,255,0.22); border-radius: 10px; padding: 8px 14px; font-size: 12px; font-weight: 700; cursor: pointer; pointer-events: auto; }
    .mh-splash { position: absolute; inset: 0; z-index: 60; background: radial-gradient(circle at 50% 35%, #381e0c 0%, #090604 82%); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 24px; }
    .mh-hub { position: absolute; inset: 0; z-index: 40; background: linear-gradient(135deg, rgba(9,6,4,0.92), rgba(32,18,9,0.78)); backdrop-filter: blur(6px); display: flex; flex-direction: column; justify-content: space-between; padding: 20px 28px; pointer-events: auto; }
    .mh-tabs { display: flex; gap: 8px; }
    .mh-tab { padding: 8px 16px; border-radius: 10px; border: 1px solid rgba(251,191,36,0.25); background: rgba(255,255,255,0.05); color: #fde68a; font-family: 'Orbitron', sans-serif; font-size: 12px; font-weight: 800; cursor: pointer; }
    .mh-tab.active { background: rgba(245,158,11,0.3); border-color: #fbbf24; color: #fff; }
    .mh-modal-bg { position: absolute; inset: 0; z-index: 50; background: rgba(8,5,3,0.82); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; padding: 20px; pointer-events: auto; }
    .mh-modal { max-width: 660px; width: 100%; padding: 24px 28px; max-height: 88vh; overflow-y: auto; }
    .mh-hidden { display: none !important; }
  `;
  document.head.appendChild(style);

  // ---------- DOM Mount ----------
  root.innerHTML = `
    <canvas id="mh-canvas"></canvas>
    <div class="mh-toast mh-hidden" id="mh-toast">ADHYA COMPLETE!</div>
    <div class="mh-interact-prompt mh-hidden" id="mh-prompt">Press [E] to Speak</div>

    <!-- In-Game Open World HUD -->
    <div class="mh-hud mh-hidden" id="mh-hud">
      <div class="mh-top">
        <div class="mh-glass" style="padding:10px 14px;min-width:220px;">
          <div style="display:flex;justify-content:space-between;font-weight:900;font-size:13px;color:#fde047;">
            <span id="mh-hero-lbl">ARJUNA • LVL 1</span>
            <span id="mh-dharma-lbl">☸️ 50</span>
          </div>
          <div class="mh-bar"><div class="mh-hp-fill" id="mh-hp-bar" style="width:100%;"></div></div>
          <div class="mh-bar"><div class="mh-pr-fill" id="mh-pr-bar" style="width:100%;"></div></div>
          <div style="font-size:11px;color:#cbd5e1;margin-top:5px;" id="mh-region-lbl">📍 Hastinapura Citadel</div>
        </div>

        <div class="mh-glass" style="padding:10px 16px;max-width:340px;">
          <div style="font-size:10px;color:#fbbf24;font-weight:800;letter-spacing:1.2px;" id="mh-adhya-tag">ADHYA 1 • ADI PARVA</div>
          <div id="mh-quest-list" style="font-size:12px;margin-top:4px;line-height:1.45;"></div>
        </div>

        <div style="display:flex;gap:7px;">
          <button class="mh-btn-sec" id="mh-btn-map">🗺️ MAP (M)</button>
          <button class="mh-btn-sec" id="mh-btn-save">💾 SAVE (F5)</button>
          <button class="mh-btn-sec" id="mh-btn-hub">MENU</button>
        </div>
      </div>

      <div class="mh-bottom">
        <div class="mh-glass" style="padding:8px 12px;font-size:11px;color:#cbd5e1;line-height:1.5;">
          <b>WASD:</b> Move &nbsp;|&nbsp; <b>MOUSE:</b> Look &nbsp;|&nbsp; <b>SHIFT:</b> Sprint<br/>
          <b>L-CLICK:</b> Strike / Bow &nbsp;|&nbsp; <b>E:</b> Talk &nbsp;|&nbsp; <b>1-4:</b> Astras
        </div>

        <div class="mh-astra-bar" id="mh-astra-bar">
          <div class="mh-astra-slot" data-astra="agni_astra"><span style="font-size:24px;">☄️</span><span>[1] Agni</span></div>
          <div class="mh-astra-slot" data-astra="varuna_wave"><span style="font-size:24px;">🌊</span><span>[2] Varuna</span></div>
          <div class="mh-astra-slot" data-astra="brahmastra"><span style="font-size:24px;">☀️</span><span>[3] Brahma</span></div>
          <div class="mh-astra-slot" data-astra="prana_heal"><span style="font-size:24px;">🪷</span><span>[4] Heal</span></div>
        </div>
      </div>
    </div>

    <!-- Splash Screen -->
    <div class="mh-splash" id="mh-splash">
      <div style="font-size:58px;margin-bottom:12px;">☸️</div>
      <h1 style="font-family:'Cinzel Decorative',serif;font-size:40px;color:#fde047;margin:0;">MAHABHARATA 3D</h1>
      <div style="font-size:13px;letter-spacing:2.4px;color:#fb923c;font-weight:800;margin-top:6px;">DHARMA CHRONICLES • OPEN WORLD ACTION RPG</div>
      <div style="font-size:12px;color:#cbd5e1;margin-top:16px;" id="mh-load-info">Loaded ${warriors.length} Warriors, ${gitaVerses.length} Gita Verses & ${parvasIndex.length} Parvas from Kaggle!</div>
    </div>

    <!-- AAA Home Hub + Local Save Slots + Codex -->
    <div class="mh-hub mh-hidden" id="mh-hub">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(251,191,36,0.22);padding-bottom:12px;">
        <div>
          <div style="font-family:'Cinzel Decorative',serif;font-size:26px;color:#fde047;">MAHABHARATA: DHARMA CHRONICLES</div>
          <div style="font-size:11px;color:#fb923c;font-weight:800;">THREE.JS OPEN WORLD • ${warriors.length} WARRIORS • ${gitaVerses.length} GITA VERSES</div>
        </div>
        <div class="mh-tabs" id="mh-tabs">
          <button class="mh-tab active" data-tab="saves">SAVES & HERO</button>
          <button class="mh-tab" data-tab="adhyas">18 PARVAS / ADHYAS</button>
          <button class="mh-tab" data-tab="codex">WARRIOR CODEX</button>
          <button class="mh-tab" data-tab="gita">BHAGAVAD GITA</button>
        </div>
        <button class="mh-btn-sec" id="mh-exit-ps">◀ EXIT TO HUB</button>
      </div>

      <div style="flex:1;overflow-y:auto;padding:18px 0;">
        <div id="mh-pane-saves">
          <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:18px;">
            <div class="mh-glass" style="padding:18px;">
              <div style="font-size:12px;color:#fbbf24;font-weight:800;margin-bottom:10px;">LOCAL SAVE SLOTS (AUTO-SAVED IN BROWSER)</div>
              <div id="mh-slots-list" style="display:flex;flex-direction:column;gap:10px;"></div>
            </div>
            <div class="mh-glass" style="padding:18px;">
              <div style="font-size:12px;color:#fbbf24;font-weight:800;margin-bottom:10px;">SELECT PLAYABLE HERO</div>
              <div id="mh-hero-picks" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"></div>
            </div>
          </div>
        </div>

        <div id="mh-pane-adhyas" class="mh-hidden">
          <div id="mh-adhyas-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;"></div>
        </div>

        <div id="mh-pane-codex" class="mh-hidden">
          <div id="mh-codex-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;"></div>
        </div>

        <div id="mh-pane-gita" class="mh-hidden">
          <div id="mh-gita-list" style="display:flex;flex-direction:column;gap:10px;"></div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(251,191,36,0.22);padding-top:12px;">
        <div style="font-size:12px;color:#cbd5e1;" id="mh-active-save-summary">Slot 1 Ready • Arjuna • Adhya 1</div>
        <button class="mh-btn" style="padding:12px 32px;font-size:15px;" id="mh-enter-world">ENTER OPEN WORLD ▶</button>
      </div>
    </div>

    <!-- Dialogue & Gita Modal -->
    <div class="mh-modal-bg mh-hidden" id="mh-dlg-modal">
      <div class="mh-glass mh-modal">
        <div style="font-size:11px;color:#fbbf24;font-weight:800;" id="mh-dlg-role">SHRI KRISHNA</div>
        <h2 style="font-family:'Cinzel Decorative',serif;color:#fde047;margin:4px 0 10px;" id="mh-dlg-name">Krishna</h2>
        <p style="font-size:14px;line-height:1.6;color:#fef3c7;" id="mh-dlg-text"></p>
        <div id="mh-dlg-gita-box" class="mh-hidden" style="background:rgba(245,158,11,0.14);border:1px solid #fbbf24;border-radius:10px;padding:10px;margin:10px 0;font-size:13px;"></div>
        <div id="mh-dlg-choices" style="display:flex;flex-direction:column;gap:8px;margin-top:14px;"></div>
        <button class="mh-btn-sec" style="margin-top:10px;" id="mh-dlg-close">CLOSE [ESC]</button>
      </div>
    </div>

    <!-- Fast-Travel World Map Modal -->
    <div class="mh-modal-bg mh-hidden" id="mh-map-modal">
      <div class="mh-glass mh-modal">
        <h2 style="font-family:'Cinzel Decorative',serif;color:#fde047;margin:0 0 12px;">ANCIENT BHARATA WORLD MAP</h2>
        <div id="mh-map-regions" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;"></div>
        <button class="mh-btn-sec" style="margin-top:14px;" id="mh-map-close">CLOSE MAP</button>
      </div>
    </div>
  `;

  // ---------- Three.js Scene ----------
  const canvas = document.getElementById('mh-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1e293b);
  scene.fog = new THREE.FogExp2(0x4a2c14, 0.0045);

  const hemi = new THREE.HemisphereLight(0xfde68a, 0x3b2314, 0.68);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffcf87, 1.35);
  sun.position.set(-40, 65, -35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -55; sun.shadow.camera.right = 55;
  sun.shadow.camera.top = 55; sun.shadow.camera.bottom = -55;
  scene.add(sun);
  scene.add(sun.target);

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 750);
  const world = new WorldEngine(scene);

  // Runtime Entities
  let gameMode = 'HUB'; // 'HUB' | 'PLAYING' | 'DIALOGUE' | 'MAP'
  let playerModel = null;
  let camYaw = Math.PI, camPitch = -0.22;
  let lastMx = null, lastMy = null;
  const keys = {};
  let activeNPCs = [];
  let activeEnemies = [];
  let projectiles = [];
  let fxRings = [];
  const astraCooldowns = { agni_astra: 0, varuna_wave: 0, brahmastra: 0, prana_heal: 0 };

  function showToast(msg, ms = 1600) {
    const el = document.getElementById('mh-toast');
    el.textContent = msg;
    el.classList.remove('mh-hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('mh-hidden'), ms);
  }

  // ---------- Populate Hub Tabs from Kaggle Datasets ----------
  function renderHubData() {
    // 1. Save Slots
    const slotsEl = document.getElementById('mh-slots-list');
    slotsEl.innerHTML = saveMgr.listSlots().map(s => `
      <div class="mh-glass" style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;border-color:${s.slot === saveMgr.activeSlot ? '#4ade80' : 'rgba(251,191,36,0.28)'};">
        <div>
          <div style="font-weight:900;font-size:13px;color:#fde047;">SAVE SLOT ${s.slot} ${s.empty ? '(EMPTY)' : `• ${s.heroName} (LVL ${s.level})`}</div>
          <div style="font-size:11px;color:#cbd5e1;">${s.empty ? 'Start a fresh Dharmic Journey' : `${ADHYAS[s.activeAdhya]?.title || s.activeAdhya} • Dharma: ${s.dharma}`}</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="mh-btn" style="padding:6px 12px;font-size:11px;" data-load-slot="${s.slot}">SELECT</button>
          ${!s.empty ? `<button class="mh-btn-sec" style="padding:6px 10px;font-size:11px;" data-del-slot="${s.slot}">DEL</button>` : ''}
        </div>
      </div>
    `).join('');

    slotsEl.querySelectorAll('[data-load-slot]').forEach(b => {
      b.addEventListener('click', () => {
        saveMgr.loadSlot(parseInt(b.dataset.loadSlot, 10));
        renderHubData();
      });
    });
    slotsEl.querySelectorAll('[data-del-slot]').forEach(b => {
      b.addEventListener('click', () => {
        saveMgr.deleteSlot(parseInt(b.dataset.delSlot, 10));
        renderHubData();
      });
    });

    // 2. Hero Picks
    const heroNames = ['Arjuna', 'Bhima', 'Yudhishthira', 'Karna'];
    document.getElementById('mh-hero-picks').innerHTML = heroNames.map(hn => {
      const w = findWarrior(hn);
      const act = saveMgr.data.heroName.toLowerCase() === hn.toLowerCase();
      return `<div class="mh-glass" data-pick-hero="${w.name}" style="padding:10px;cursor:pointer;border-color:${act ? '#4ade80' : 'rgba(251,191,36,0.25)'};">
        <div style="font-weight:900;color:#fde047;font-size:13px;">${w.name}</div>
        <div style="font-size:10px;color:#cbd5e1;margin-top:2px;">${w.weapon}</div>
      </div>`;
    }).join('');
    document.querySelectorAll('[data-pick-hero]').forEach(el => {
      el.addEventListener('click', () => {
        saveMgr.saveNow({ heroName: el.dataset.pickHero, heroId: el.dataset.pickHero.toLowerCase() });
        renderHubData();
      });
    });

    // 3. All 18 Parvas + Playable Adhyas
    const adhyasEl = document.getElementById('mh-adhyas-grid');
    adhyasEl.innerHTML = parvasIndex.map(p => {
      const playable = ADHYA_LIST.find(a => a.parvaNum === p.num);
      return `<div class="mh-glass" style="padding:12px;border-color:${playable ? '#4ade80' : 'rgba(255,255,255,0.12)'};">
        <div style="font-size:10px;color:${playable ? '#4ade80' : '#94a3b8'};font-weight:900;">PARVA ${p.num} ${playable ? '• PLAYABLE ADHYA' : '• ROADMAP CHRONICLE'}</div>
        <div style="font-weight:900;font-size:14px;color:#fde047;margin:3px 0;">${p.name}</div>
        <div style="font-size:11px;color:#cbd5e1;line-height:1.4;">${(playable ? playable.subtitle : p.excerpt).slice(0, 120)}...</div>
        ${playable ? `<button class="mh-btn" style="margin-top:8px;padding:6px 12px;font-size:11px;" data-start-adhya="${playable.id}">PLAY ADHYA</button>` : ''}
      </div>`;
    }).join('');
    adhyasEl.querySelectorAll('[data-start-adhya]').forEach(b => {
      b.addEventListener('click', () => {
        saveMgr.saveNow({ activeAdhya: b.dataset.startAdhya, pos: { ...ADHYAS[b.dataset.startAdhya].spawn, y: 0, yaw: 0 } });
        enterOpenWorld();
      });
    });

    // 4. Warrior Codex (First 24 from Kaggle dataset)
    document.getElementById('mh-codex-grid').innerHTML = warriors.slice(0, 24).map(w => `
      <div class="mh-glass" style="padding:10px;">
        <div style="font-weight:900;color:#fde047;font-size:13px;">${w.name}</div>
        <div style="font-size:10px;color:#38bdf8;font-weight:700;">${w.allegiance} • ${w.weapon}</div>
        <div style="font-size:11px;color:#cbd5e1;margin-top:4px;">${(w.skills || w.role).slice(0, 110)}</div>
      </div>
    `).join('');

    // 5. Bhagavad Gita Verses Browser (Chapter 1 & 2 samples from Kaggle)
    document.getElementById('mh-gita-list').innerHTML = gitaVerses.slice(0, 18).map(v => `
      <div class="mh-glass" style="padding:12px;">
        <div style="font-size:11px;color:#fbbf24;font-weight:900;">${v.chapter} • ${v.title} (${v.verse}) — ${v.speaker}</div>
        <div style="font-size:13px;color:#fef3c7;margin-top:4px;">"${v.text}"</div>
      </div>
    `).join('');

    document.getElementById('mh-active-save-summary').textContent =
      `Slot ${saveMgr.activeSlot} • ${saveMgr.data.heroName} (Lvl ${saveMgr.data.level}) • ${ADHYAS[saveMgr.data.activeAdhya]?.title || 'Adhya 1'}`;
  }

  // ---------- Load Adhya Entities into Open World ----------
  function loadAdhya(adhyaId) {
    activeNPCs.forEach(n => scene.remove(n.model.root));
    activeEnemies.forEach(e => scene.remove(e.model.root));
    activeNPCs = [];
    activeEnemies = [];

    const adhya = ADHYAS[adhyaId] || ADHYAS.adhya_01;
    adhya.npcs.forEach(n => {
      const w = findWarrior(n.warriorName);
      const model = buildMythicCharacter(w);
      const y = world.getGroundY(n.x, n.z);
      model.root.position.set(n.x, y, n.z);
      scene.add(model.root);
      activeNPCs.push({ ...n, warrior: w, model, y });
    });

    adhya.enemies.forEach(en => {
      const w = findWarrior(en.warriorName);
      const model = buildMythicCharacter(w, { overrideArmor: 0x991b1b });
      const y = world.getGroundY(en.x, en.z);
      model.root.position.set(en.x, y, en.z);
      scene.add(model.root);
      activeEnemies.push({ ...en, warrior: w, model, maxHp: en.hp, atkCd: 0, dead: false });
    });

    refreshQuestUI();
  }

  function refreshQuestUI() {
    const adhya = ADHYAS[saveMgr.data.activeAdhya] || ADHYAS.adhya_01;
    document.getElementById('mh-adhya-tag').textContent = `${adhya.parvaName.toUpperCase()} • ${adhya.title.toUpperCase()}`;
    document.getElementById('mh-quest-list').innerHTML = adhya.quests.map(q => {
      const done = saveMgr.data.completedQuests.includes(q.id);
      return `<div style="color:${done ? '#4ade80' : '#fef3c7'};">${done ? '✔' : '◆'} ${q.title}</div>`;
    }).join('');
  }

  function completeQuest(questId) {
    const adhya = ADHYAS[saveMgr.data.activeAdhya] || ADHYAS.adhya_01;
    if (saveMgr.data.completedQuests.includes(questId)) return;
    saveMgr.data.completedQuests.push(questId);
    const q = adhya.quests.find(x => x.id === questId);
    if (q) {
      saveMgr.data.xp += q.xp;
      if (saveMgr.data.xp >= saveMgr.data.level * 250) {
        saveMgr.data.level += 1;
        saveMgr.data.maxHp += 150;
        saveMgr.data.hp = saveMgr.data.maxHp;
      }
    }
    audio.questDone();
    showToast(`QUEST COMPLETE: ${q ? q.title : questId}`, 1800);

    const allDone = adhya.quests.every(x => saveMgr.data.completedQuests.includes(x.id));
    if (allDone && !saveMgr.data.completedAdhyas.includes(adhya.id)) {
      saveMgr.data.completedAdhyas.push(adhya.id);
      if (adhya.rewardAstra && !saveMgr.data.unlockedAstras.includes(adhya.rewardAstra)) {
        saveMgr.data.unlockedAstras.push(adhya.rewardAstra);
      }
      if (adhya.nextAdhya) {
        saveMgr.data.activeAdhya = adhya.nextAdhya;
        showToast(`${adhya.title} COMPLETE! Advancing to ${ADHYAS[adhya.nextAdhya].title}!`, 2600);
        setTimeout(() => loadAdhya(adhya.nextAdhya), 1800);
      }
    }
    saveMgr.saveNow();
    refreshQuestUI();
  }

  function enterOpenWorld() {
    document.getElementById('mh-hub').classList.add('mh-hidden');
    document.getElementById('mh-hud').classList.remove('mh-hidden');
    if (playerModel) scene.remove(playerModel.root);
    const heroW = findWarrior(saveMgr.data.heroName);
    playerModel = buildMythicCharacter(heroW);
    const p = saveMgr.data.pos;
    playerModel.root.position.set(p.x, world.getGroundY(p.x, p.z), p.z);
    scene.add(playerModel.root);
    camYaw = p.yaw || Math.PI;
    loadAdhya(saveMgr.data.activeAdhya);
    audio.shankh();
    gameMode = 'PLAYING';
  }

  // ---------- Splash & Hub Bindings ----------
  setTimeout(() => {
    document.getElementById('mh-splash').classList.add('mh-hidden');
    document.getElementById('mh-hub').classList.remove('mh-hidden');
    saveMgr.loadSlot(1);
    renderHubData();
  }, 900);

  document.querySelectorAll('#mh-tabs .mh-tab').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('#mh-tabs .mh-tab').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      ['saves', 'adhyas', 'codex', 'gita'].forEach(p => {
        document.getElementById('mh-pane-' + p).classList.toggle('mh-hidden', p !== t.dataset.tab);
      });
    });
  });

  document.getElementById('mh-enter-world').addEventListener('click', enterOpenWorld);
  document.getElementById('mh-exit-ps').addEventListener('click', () => { window.location.href = '/'; });
  document.getElementById('mh-btn-hub').addEventListener('click', () => {
    savePosition();
    gameMode = 'HUB';
    document.getElementById('mh-hud').classList.add('mh-hidden');
    document.getElementById('mh-hub').classList.remove('mh-hidden');
    renderHubData();
  });

  function savePosition() {
    if (!playerModel) return;
    saveMgr.saveNow({
      pos: { x: playerModel.root.position.x, y: playerModel.root.position.y, z: playerModel.root.position.z, yaw: camYaw }
    });
  }
  document.getElementById('mh-btn-save').addEventListener('click', () => { savePosition(); showToast('PROGRESS SAVED LOCALLY!'); });

  // World Map Fast Travel
  document.getElementById('mh-btn-map').addEventListener('click', openMap);
  document.getElementById('mh-map-close').addEventListener('click', () => {
    document.getElementById('mh-map-modal').classList.add('mh-hidden');
    gameMode = 'PLAYING';
  });

  function openMap() {
    gameMode = 'MAP';
    document.getElementById('mh-map-regions').innerHTML = world.regions.map(r => `
      <div class="mh-glass" style="padding:12px;cursor:pointer;" data-warp="${r.id}">
        <div style="font-weight:900;color:#fde047;">📍 ${r.name}</div>
        <div style="font-size:11px;color:#cbd5e1;">Click to Fast Travel (${r.x}, ${r.z})</div>
      </div>
    `).join('');
    document.querySelectorAll('[data-warp]').forEach(el => {
      el.addEventListener('click', () => {
        const reg = world.regions.find(r => r.id === el.dataset.warp);
        if (reg && playerModel) {
          playerModel.root.position.set(reg.x, world.getGroundY(reg.x, reg.z + 14), reg.z + 14);
          savePosition();
        }
        document.getElementById('mh-map-modal').classList.add('mh-hidden');
        gameMode = 'PLAYING';
        showToast(`ARRIVED: ${reg.name.toUpperCase()}`);
      });
    });
    document.getElementById('mh-map-modal').classList.remove('mh-hidden');
  }

  // ---------- Dialogue & Gita Interaction ----------
  let gitaIdx = 0;
  function openNPCDialogue(npc) {
    gameMode = 'DIALOGUE';
    document.getElementById('mh-dlg-role').textContent = `${npc.warrior.allegiance.toUpperCase()} • ${npc.warrior.role.slice(0, 48)}`;
    document.getElementById('mh-dlg-name').textContent = npc.warrior.name;
    document.getElementById('mh-dlg-text').textContent = npc.greeting;

    const gBox = document.getElementById('mh-dlg-gita-box');
    if (npc.useGitaDataset && gitaVerses.length > 0) {
      const v = gitaVerses[gitaIdx % gitaVerses.length];
      gitaIdx++;
      gBox.innerHTML = `<b>Bhagavad Gita ${v.verse} (${v.speaker}):</b><br/>"${v.text}"`;
      gBox.classList.remove('mh-hidden');
    } else {
      gBox.classList.add('mh-hidden');
    }

    const chBox = document.getElementById('mh-dlg-choices');
    chBox.innerHTML = npc.choices.map((ch, i) => `
      <button class="mh-btn" data-choice="${i}">${ch.text}</button>
    `).join('');
    chBox.querySelectorAll('[data-choice]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ch = npc.choices[parseInt(btn.dataset.choice, 10)];
        saveMgr.data.dharma += ch.dharma || 5;
        if (ch.rewardQuest) completeQuest(ch.rewardQuest);
        document.getElementById('mh-dlg-modal').classList.add('mh-hidden');
        gameMode = 'PLAYING';
      });
    });
    document.getElementById('mh-dlg-modal').classList.remove('mh-hidden');
  }

  document.getElementById('mh-dlg-close').addEventListener('click', () => {
    document.getElementById('mh-dlg-modal').classList.add('mh-hidden');
    gameMode = 'PLAYING';
  });

  // ---------- Combat & Astras ----------
  function castAstra(astraId) {
    if (gameMode !== 'PLAYING' || astraCooldowns[astraId] > 0) return;
    if (astraId === 'prana_heal') {
      if (saveMgr.data.prana < 20) return;
      saveMgr.data.prana -= 20;
      saveMgr.data.hp = Math.min(saveMgr.data.maxHp, saveMgr.data.hp + 380);
      astraCooldowns.prana_heal = 6;
      audio.heal();
      showToast('🪷 PRANA HEAL (+380 HP)');
      return;
    }

    const cost = astraId === 'brahmastra' ? 45 : 25;
    if (saveMgr.data.prana < cost) { showToast('LOW PRANA!'); return; }
    saveMgr.data.prana -= cost;
    astraCooldowns[astraId] = astraId === 'brahmastra' ? 10 : 5;
    audio.astra();

    const pPos = playerModel.root.position;
    const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
    const tx = pPos.x + fwdX * 7.5, tz = pPos.z + fwdZ * 7.5;
    const color = astraId === 'varuna_wave' ? 0x38bdf8 : (astraId === 'brahmastra' ? 0xfde047 : 0xf97316);
    const rad = astraId === 'brahmastra' ? 6.5 : 4.5;
    const dmg = astraId === 'brahmastra' ? 420 : 260;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.4, rad, 32),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(tx, world.getGroundY(tx, tz) + 0.3, tz);
    scene.add(ring);
    fxRings.push({ mesh: ring, life: 0.65, maxLife: 0.65 });

    activeEnemies.forEach(en => {
      if (!en.dead && Math.hypot(en.x - tx, en.z - tz) <= rad + 1.5) {
        damageEnemy(en, dmg);
      }
    });
  }

  function primaryAttack() {
    if (gameMode !== 'PLAYING' || !playerModel) return;
    const pPos = playerModel.root.position;
    const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
    const heroW = findWarrior(saveMgr.data.heroName);
    if (heroW.weaponType === 'bow') {
      audio.bow();
      const arrow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      arrow.position.set(pPos.x, pPos.y + 1.4, pPos.z);
      scene.add(arrow);
      projectiles.push({ mesh: arrow, vx: fwdX * 32, vz: fwdZ * 32, life: 1.4, dmg: 140 + saveMgr.data.level * 15 });
    } else {
      audio.melee();
      activeEnemies.forEach(en => {
        if (!en.dead && Math.hypot(en.x - pPos.x, en.z - pPos.z) < 4.2) {
          damageEnemy(en, 165 + saveMgr.data.level * 18);
        }
      });
    }
  }

  function damageEnemy(en, dmg) {
    en.hp -= dmg;
    if (en.hp <= 0 && !en.dead) {
      en.dead = true;
      en.model.root.visible = false;
      saveMgr.data.xp += en.rewardXp || 150;
      const adhya = ADHYAS[saveMgr.data.activeAdhya];
      if (adhya) {
        adhya.quests.filter(q => q.targetEnemy === en.id).forEach(q => completeQuest(q.id));
      }
      saveMgr.saveNow();
    }
  }

  // ---------- Input Listeners ----------
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'F5') { e.preventDefault(); savePosition(); showToast('GAME SAVED!'); }
    if (e.code === 'KeyM' && gameMode === 'PLAYING') { openMap(); }
    if (e.code === 'Escape') {
      document.getElementById('mh-dlg-modal').classList.add('mh-hidden');
      document.getElementById('mh-map-modal').classList.add('mh-hidden');
      if (gameMode === 'DIALOGUE' || gameMode === 'MAP') gameMode = 'PLAYING';
    }
    if (gameMode === 'PLAYING') {
      if (e.code === 'Digit1') castAstra('agni_astra');
      if (e.code === 'Digit2') castAstra('varuna_wave');
      if (e.code === 'Digit3') castAstra('brahmastra');
      if (e.code === 'Digit4') castAstra('prana_heal');
      if (e.code === 'KeyE') {
        const pPos = playerModel.root.position;
        const near = activeNPCs.find(n => Math.hypot(n.x - pPos.x, n.z - pPos.z) < 5.5);
        if (near) openNPCDialogue(near);
      }
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  window.addEventListener('mousemove', (e) => {
    if (gameMode !== 'PLAYING') return;
    if (document.pointerLockElement === canvas) {
      camYaw -= (e.movementX || 0) * 0.0028;
      camPitch = Math.max(-0.85, Math.min(0.45, camPitch - (e.movementY || 0) * 0.0024));
    } else {
      if (lastMx !== null && lastMy !== null) {
        camYaw -= Math.max(-45, Math.min(45, e.clientX - lastMx)) * 0.0034;
        camPitch = Math.max(-0.85, Math.min(0.45, camPitch - Math.max(-45, Math.min(45, e.clientY - lastMy)) * 0.003));
      }
      lastMx = e.clientX; lastMy = e.clientY;
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (gameMode !== 'PLAYING') return;
    if (e.button === 0) primaryAttack();
  });

  document.querySelectorAll('#mh-astra-bar [data-astra]').forEach(el => {
    el.addEventListener('click', () => castAstra(el.dataset.astra));
  });

  // ---------- Main Frame Loop ----------
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const now = performance.now() / 1000;
    world.update(now);

    if (gameMode !== 'PLAYING' || !playerModel) {
      if (gameMode === 'HUB') {
        camera.position.set(Math.sin(now * 0.12) * 34, 18, Math.cos(now * 0.12) * 34);
        camera.lookAt(0, 3, 0);
      }
      renderer.render(scene, camera);
      return;
    }

    // Prana Regen & Cooldowns
    saveMgr.data.prana = Math.min(saveMgr.data.maxPrana, saveMgr.data.prana + dt * 6);
    Object.keys(astraCooldowns).forEach(k => { if (astraCooldowns[k] > 0) astraCooldowns[k] = Math.max(0, astraCooldowns[k] - dt); });

    // Player Movement
    let f = 0, r = 0;
    if (keys['KeyW'] || keys['ArrowUp']) f += 1;
    if (keys['KeyS'] || keys['ArrowDown']) f -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) r += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) r -= 1;

    const pPos = playerModel.root.position;
    if (f !== 0 || r !== 0) {
      const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
      const rgtX = Math.cos(camYaw), rgtZ = -Math.sin(camYaw);
      const mx = fwdX * f + rgtX * r, mz = fwdZ * f + rgtZ * r;
      const len = Math.max(0.01, Math.hypot(mx, mz));
      const spd = (keys['ShiftLeft'] || keys['ShiftRight']) ? 14.5 : 8.5;
      pPos.x = THREE.MathUtils.clamp(pPos.x + (mx / len) * spd * dt, -360, 360);
      pPos.z = THREE.MathUtils.clamp(pPos.z + (mz / len) * spd * dt, -360, 360);
      world.resolveCollision(pPos, 0.85);
      playerModel.root.rotation.y = Math.atan2(mx, mz);
    }
    pPos.y = world.getGroundY(pPos.x, pPos.z);

    // Sun shadow follows player
    sun.target.position.copy(pPos);
    sun.position.set(pPos.x - 40, pPos.y + 65, pPos.z - 35);

    // Camera Follow
    const camDist = 7.2;
    const cx = pPos.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
    const cy = pPos.y + 2.4 - Math.sin(camPitch) * camDist * 0.7;
    const cz = pPos.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
    camera.position.lerp(new THREE.Vector3(cx, Math.max(pPos.y + 1.2, cy), cz), Math.min(1, dt * 10));
    camera.lookAt(pPos.x, pPos.y + 1.6, pPos.z);

    // Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.life -= dt;
      pr.mesh.position.x += pr.vx * dt;
      pr.mesh.position.z += pr.vz * dt;
      activeEnemies.forEach(en => {
        if (!en.dead && Math.hypot(en.x - pr.mesh.position.x, en.z - pr.mesh.position.z) < 1.25) {
          damageEnemy(en, pr.dmg);
          pr.life = 0;
        }
      });
      if (pr.life <= 0) { scene.remove(pr.mesh); projectiles.splice(i, 1); }
    }

    // Enemy AI
    activeEnemies.forEach(en => {
      if (en.dead) return;
      const d = Math.hypot(pPos.x - en.x, pPos.z - en.z);
      if (d < 28 && d > 2.4) {
        en.x += ((pPos.x - en.x) / d) * 4.2 * dt;
        en.z += ((pPos.z - en.z) / d) * 4.2 * dt;
        en.model.root.position.set(en.x, world.getGroundY(en.x, en.z), en.z);
        en.model.root.rotation.y = Math.atan2(pPos.x - en.x, pPos.z - en.z);
      } else if (d <= 2.4) {
        if (en.atkCd <= 0) {
          en.atkCd = 1.4;
          saveMgr.data.hp = Math.max(0, saveMgr.data.hp - en.dmg);
          if (saveMgr.data.hp <= 0) {
            saveMgr.data.hp = saveMgr.data.maxHp;
            const sp = ADHYAS[saveMgr.data.activeAdhya].spawn;
            pPos.set(sp.x, world.getGroundY(sp.x, sp.z), sp.z);
            showToast('REVIVED AT ADHYA SANCTUARY');
          }
        }
      }
      if (en.atkCd > 0) en.atkCd -= dt;
    });

    // FX Rings
    for (let i = fxRings.length - 1; i >= 0; i--) {
      const fx = fxRings[i];
      fx.life -= dt;
      fx.mesh.material.opacity = Math.max(0, fx.life / fx.maxLife);
      if (fx.life <= 0) { scene.remove(fx.mesh); fxRings.splice(i, 1); }
    }

    // NPC Interact Prompt + Region Name + HUD Update
    const nearNpc = activeNPCs.find(n => Math.hypot(n.x - pPos.x, n.z - pPos.z) < 5.5);
    const prEl = document.getElementById('mh-prompt');
    prEl.classList.toggle('mh-hidden', !nearNpc);
    if (nearNpc) prEl.textContent = `Press [E] to speak with ${nearNpc.warrior.name}`;

    const reg = world.regions.find(r => Math.hypot(pPos.x - r.x, pPos.z - r.z) < r.radius);
    document.getElementById('mh-region-lbl').textContent = `📍 ${reg ? reg.name : 'Wilderness of Bharata'}`;
    document.getElementById('mh-hero-lbl').textContent = `${saveMgr.data.heroName.toUpperCase()} • LVL ${saveMgr.data.level}`;
    document.getElementById('mh-dharma-lbl').textContent = `☸️ ${saveMgr.data.dharma}`;
    document.getElementById('mh-hp-bar').style.width = `${(saveMgr.data.hp / saveMgr.data.maxHp) * 100}%`;
    document.getElementById('mh-pr-bar').style.width = `${(saveMgr.data.prana / saveMgr.data.maxPrana) * 100}%`;

    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });

  animate();
})();
