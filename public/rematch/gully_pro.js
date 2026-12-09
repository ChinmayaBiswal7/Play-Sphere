/* ============================================================================
 * GULLY CRICKET 3D — PRO MAX EDITION (Babylon.js Engine)
 * Mounted inside #root by /rematch/index.html?game=gullycricket
 * Authentic Indian Street Cricket: apartment balconies, parked scooter/auto,
 * chalked pitch & crease, glowing Cosco green tennis ball, One-Tip One-Hand,
 * Wall-Out / Roof-Six house rules, Batting + Bowling innings, Run Between Wickets.
 * ============================================================================ */
(function () {
  'use strict';

  const root = document.getElementById('root');
  if (!root || typeof BABYLON === 'undefined') {
    console.error('[GullyCricket3D] Missing #root or BABYLON library');
    return;
  }

  // ---------- Broadcast HUD Styles ----------
  const style = document.createElement('style');
  style.textContent = `
    * { box-sizing: border-box; user-select: none; }
    html, body, #root { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #0f172a; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #f8fafc; }
    #gc-canvas { width: 100%; height: 100%; display: block; outline: none; touch-action: none; }
    .gc-overlay { position: absolute; inset: 0; pointer-events: none; z-index: 10; display: flex; flex-direction: column; justify-content: space-between; padding: 14px 18px; }
    .gc-top-bar { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .gc-card { background: rgba(12, 18, 32, 0.85); backdrop-filter: blur(10px); border: 1px solid rgba(56, 189, 248, 0.32); border-radius: 14px; padding: 10px 16px; box-shadow: 0 10px 28px rgba(0,0,0,0.48); pointer-events: auto; }
    .gc-scorebug { display: flex; align-items: center; gap: 20px; margin: 0 auto; border-color: rgba(74, 222, 128, 0.4); }
    .gc-score-main { font-size: 28px; font-weight: 900; color: #4ade80; line-height: 1.05; }
    .gc-over-strip { display: flex; gap: 6px; align-items: center; margin-top: 5px; }
    .gc-ball-pill { width: 22px; height: 22px; border-radius: 50%; font-size: 11px; font-weight: 900; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.22); }
    .gc-ball-pill.four { background: #0284c7; border-color: #38bdf8; }
    .gc-ball-pill.six { background: #16a34a; border-color: #4ade80; }
    .gc-ball-pill.out { background: #dc2626; border-color: #f87171; }
    .gc-icon-btn { background: rgba(12, 18, 32, 0.88); border: 1px solid rgba(255,255,255,0.2); color: #f1f5f9; border-radius: 10px; padding: 8px 12px; font-size: 12px; font-weight: 700; cursor: pointer; pointer-events: auto; transition: all 0.15s; }
    .gc-icon-btn:hover { background: rgba(56, 189, 248, 0.24); border-color: #38bdf8; }
    .gc-commentary { align-self: center; background: linear-gradient(90deg, rgba(15,23,42,0.92), rgba(30,41,59,0.92)); border: 1px solid rgba(74,222,128,0.45); color: #f8fafc; padding: 8px 22px; border-radius: 999px; font-weight: 800; font-size: 14px; letter-spacing: 0.4px; box-shadow: 0 8px 24px rgba(0,0,0,0.45); text-align: center; }
    .gc-bottom-bar { display: flex; align-items: flex-end; justify-content: space-between; gap: 14px; }
    .gc-action-panel { margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 10px; min-width: 380px; }
    .gc-shot-pills { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
    .gc-shot-btn { padding: 7px 14px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.22); background: rgba(255,255,255,0.06); color: #e2e8f0; font-size: 12px; font-weight: 800; cursor: pointer; }
    .gc-shot-btn.active { background: rgba(34, 197, 94, 0.28); border-color: #4ade80; color: #fff; box-shadow: 0 0 12px rgba(74,222,128,0.35); }
    .gc-meter-wrap { width: 340px; height: 22px; background: rgba(0,0,0,0.68); border-radius: 999px; border: 2px solid rgba(74, 222, 128, 0.55); position: relative; overflow: hidden; }
    .gc-sweet-spot { position: absolute; top: 0; bottom: 0; left: 42%; width: 16%; background: rgba(34, 197, 94, 0.45); border-left: 2px solid #4ade80; border-right: 2px solid #4ade80; }
    .gc-meter-cursor { position: absolute; top: 1px; bottom: 1px; width: 10px; border-radius: 999px; background: #fde047; box-shadow: 0 0 8px #fde047; transform: translateX(-50%); }
    .gc-btn-primary { background: linear-gradient(135deg, #22c55e, #16a34a); color: #fff; border: none; border-radius: 12px; padding: 11px 26px; font-size: 15px; font-weight: 900; letter-spacing: 0.7px; cursor: pointer; box-shadow: 0 6px 20px rgba(22, 163, 74, 0.45); pointer-events: auto; }
    .gc-btn-primary:hover { filter: brightness(1.08); transform: translateY(-1px); }
    .gc-btn-warn { background: linear-gradient(135deg, #f59e0b, #d97706); color: #fff; border: none; border-radius: 12px; padding: 11px 24px; font-size: 14px; font-weight: 900; cursor: pointer; pointer-events: auto; }
    .gc-btn-secondary { background: rgba(255,255,255,0.1); color: #e2e8f0; border: 1px solid rgba(255,255,255,0.22); border-radius: 12px; padding: 10px 22px; font-size: 14px; font-weight: 700; cursor: pointer; pointer-events: auto; }
    .gc-key { display: inline-block; background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.25); border-radius: 5px; padding: 1px 6px; font-size: 11px; font-weight: 800; color: #fde68a; margin: 0 2px; }
    .gc-modal-backdrop { position: absolute; inset: 0; background: rgba(8, 12, 22, 0.8); backdrop-filter: blur(8px); z-index: 30; display: flex; align-items: center; justify-content: center; padding: 20px; pointer-events: auto; }
    .gc-modal { background: linear-gradient(160deg, #172033 0%, #0d1322 100%); border: 1px solid rgba(74, 222, 128, 0.42); border-radius: 22px; padding: 26px 32px; max-width: 520px; width: 100%; box-shadow: 0 24px 64px rgba(0,0,0,0.75); text-align: center; }
    .gc-title { font-size: 32px; font-weight: 900; margin: 0 0 6px; background: linear-gradient(90deg, #4ade80, #38bdf8); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .gc-subtitle { font-size: 13px; color: #cbd5e1; margin-bottom: 18px; line-height: 1.5; }
    .gc-opt-group { text-align: left; margin-bottom: 14px; }
    .gc-opt-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1.4px; color: #4ade80; font-weight: 800; margin-bottom: 7px; display: block; }
    .gc-pills { display: flex; gap: 8px; }
    .gc-pill { flex: 1; padding: 9px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.16); background: rgba(255,255,255,0.05); color: #e2e8f0; font-weight: 700; font-size: 13px; cursor: pointer; text-align: center; }
    .gc-pill.active { background: rgba(34, 197, 94, 0.25); border-color: #4ade80; color: #fff; }
    .gc-hidden { display: none !important; }
  `;
  document.head.appendChild(style);

  // ---------- DOM Mounting ----------
  root.innerHTML = `
    <canvas id="gc-canvas"></canvas>
    <div class="gc-overlay">
      <div class="gc-top-bar">
        <div class="gc-card" style="min-width:175px;">
          <div style="font-size:11px;color:#38bdf8;font-weight:800;letter-spacing:1.2px;" id="gc-innings-tag">1ST INNINGS • BATTING</div>
          <div style="font-size:13px;font-weight:700;margin-top:3px;" id="gc-target-txt">Set a huge gully target!</div>
          <div style="font-size:11px;color:#94a3b8;margin-top:3px;" id="gc-rules-badge">1-Tip 1-Hand: ON • Wall Out: ON</div>
        </div>

        <div class="gc-card gc-scorebug">
          <div>
            <div style="font-size:11px;letter-spacing:1.5px;color:#94a3b8;font-weight:800;" id="gc-batting-team">MOHALLA STRIKERS</div>
            <div class="gc-score-main" id="gc-score-txt">0 / 0</div>
          </div>
          <div style="border-left:1px solid rgba(255,255,255,0.14);padding-left:16px;">
            <div style="font-size:12px;font-weight:800;color:#e2e8f0;" id="gc-overs-txt">OVERS: 0.0 / 2.0 &nbsp;•&nbsp; CRR: 0.00</div>
            <div class="gc-over-strip" id="gc-over-strip"></div>
          </div>
        </div>

        <div style="display:flex;gap:8px;">
          <button class="gc-icon-btn" id="gc-btn-cam">CAM (V)</button>
          <button class="gc-icon-btn" id="gc-btn-sfx">SFX: ON</button>
          <button class="gc-icon-btn" id="gc-btn-pause">PAUSE</button>
          <button class="gc-icon-btn" id="gc-btn-exit">EXIT</button>
        </div>
      </div>

      <div class="gc-commentary" id="gc-commentary">Welcome to Mohalla Lane! Select your shot & press SPACE when the ball enters the crease!</div>

      <div class="gc-bottom-bar">
        <div class="gc-card" style="font-size:12px;line-height:1.5;color:#cbd5e1;max-width:300px;" id="gc-controls-box">
          <b>BAT:</b> <span class="gc-key">A</span>/<span class="gc-key">D</span> Direction &nbsp;|&nbsp; <span class="gc-key">SPACE</span> Swing<br/>
          <b>RUN:</b> <span class="gc-key">SHIFT</span> Run Quick Single!
        </div>

        <div class="gc-card gc-action-panel" id="gc-action-panel">
          <div class="gc-shot-pills" id="gc-shot-pills">
            <button class="gc-shot-btn active" data-shot="DRIVE">DRIVE (Straight)</button>
            <button class="gc-shot-btn" data-shot="LOFT">LOFT SIX (Power)</button>
            <button class="gc-shot-btn" data-shot="PULL">PULL / CUT</button>
            <button class="gc-shot-btn" data-shot="DEFEND">DEFEND (Safe)</button>
          </div>

          <div class="gc-meter-wrap" id="gc-meter-wrap">
            <div class="gc-sweet-spot"></div>
            <div class="gc-meter-cursor" id="gc-meter-cursor" style="left:50%;"></div>
          </div>

          <div style="display:flex;gap:10px;align-items:center;">
            <button class="gc-btn-primary" id="gc-btn-action">HIT SHOT (SPACE)</button>
            <button class="gc-btn-warn gc-hidden" id="gc-btn-run">RUN SINGLE (SHIFT)</button>
          </div>
        </div>

        <div class="gc-card" style="text-align:right;min-width:200px;font-size:12px;">
          <div style="color:#4ade80;font-weight:800;letter-spacing:1.2px;">LAST DELIVERY</div>
          <div id="gc-last-ball" style="font-size:14px;font-weight:800;color:#fff;margin-top:3px;">Waiting for Bowler</div>
        </div>
      </div>
    </div>

    <!-- Lobby Modal -->
    <div class="gc-modal-backdrop" id="gc-lobby-modal">
      <div class="gc-modal">
        <div style="font-size:12px;font-weight:800;letter-spacing:2.4px;color:#4ade80;margin-bottom:6px;">PLAYSPHERE 3D STREET CRICKET</div>
        <h1 class="gc-title">GULLY CRICKET 3D</h1>
        <p class="gc-subtitle">Play between apartment walls, parked scooters & balcony crowds with a glowing Cosco tennis ball. Authentic street rules, timing-driven batting, and full bowling innings!</p>

        <div class="gc-opt-group">
          <span class="gc-opt-label">Innings Length</span>
          <div class="gc-pills" id="gc-overs-pills">
            <div class="gc-pill active" data-overs="2">2 Overs</div>
            <div class="gc-pill" data-overs="5">5 Overs</div>
          </div>
        </div>

        <div class="gc-opt-group">
          <span class="gc-opt-label">Authentic Gully Rules</span>
          <div class="gc-pills">
            <div class="gc-pill active" id="gc-rule-onetip">One-Tip One-Hand: ON</div>
            <div class="gc-pill active" id="gc-rule-wallout">Direct Over Wall = OUT</div>
          </div>
        </div>

        <div class="gc-opt-group">
          <span class="gc-opt-label">Difficulty</span>
          <div class="gc-pills" id="gc-diff-pills">
            <div class="gc-pill" data-diff="casual">Casual</div>
            <div class="gc-pill active" data-diff="pro">Mohalla Pro</div>
            <div class="gc-pill" data-diff="legend">Street Legend</div>
          </div>
        </div>

        <div style="display:flex;gap:12px;justify-content:center;margin-top:20px;">
          <button class="gc-btn-secondary" id="gc-lobby-back">BACK TO HUB</button>
          <button class="gc-btn-primary" id="gc-lobby-play">PLAY MATCH</button>
        </div>
      </div>
    </div>

    <!-- Result / Innings / Pause Modal -->
    <div class="gc-modal-backdrop gc-hidden" id="gc-result-modal">
      <div class="gc-modal">
        <div id="gc-res-tag" style="font-size:12px;font-weight:800;letter-spacing:2px;color:#4ade80;">INNINGS COMPLETE</div>
        <h2 class="gc-title" id="gc-res-title" style="font-size:28px;margin-top:6px;">TARGET SET: 28 RUNS</h2>
        <p class="gc-subtitle" id="gc-res-desc">Step up to bowl the chase over in the gully!</p>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:18px;">
          <button class="gc-btn-secondary" id="gc-res-menu">MAIN MENU</button>
          <button class="gc-btn-primary" id="gc-res-next">START BOWLING</button>
        </div>
      </div>
    </div>
  `;

  // ---------- WebAudio SFX ----------
  class SoundFX {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }
    _ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    tone(freq, dur, type = 'sine', vol = 0.2, slide = 1) {
      const ctx = this._ensure();
      if (!ctx) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), ctx.currentTime + dur);
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    }
    batHit(power = 1) {
      this.tone(240 + power * 180, 0.12, 'triangle', 0.3, 0.4);
      this.tone(110, 0.09, 'square', 0.14, 0.5);
    }
    bounce() { this.tone(150, 0.08, 'sine', 0.15, 0.65); }
    stumpSmash() {
      [320, 480, 210].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'sawtooth', 0.2, 0.45), i * 35));
    }
    boundaryCheer() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.18, 1), i * 85));
    }
    wicketOut() {
      this.tone(240, 0.35, 'sawtooth', 0.22, 0.35);
    }
  }
  const sfx = new SoundFX();

  // ---------- Babylon.js 3D Gully Street Scene ----------
  const canvas = document.getElementById('gc-canvas');
  const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, antialias: true });
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.11, 0.15, 0.25, 1);
  scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
  scene.fogColor = new BABYLON.Color3(0.55, 0.62, 0.72);
  scene.fogDensity = 0.0065;

  const hemiLight = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
  hemiLight.intensity = 0.78;
  hemiLight.diffuse = new BABYLON.Color3(1.0, 0.96, 0.88);
  hemiLight.groundColor = new BABYLON.Color3(0.24, 0.26, 0.32);

  const sunLight = new BABYLON.DirectionalLight('sun', new BABYLON.Vector3(-0.45, -0.86, 0.35), scene);
  sunLight.position = new BABYLON.Vector3(18, 36, -15);
  sunLight.intensity = 1.45;
  sunLight.diffuse = new BABYLON.Color3(1.0, 0.92, 0.75);

  const shadowGen = new BABYLON.ShadowGenerator(2048, sunLight);
  shadowGen.useBlurExponentialShadowMap = true;
  shadowGen.blurKernel = 14;

  const glow = new BABYLON.GlowLayer('glow', scene, { blurKernelSize: 28 });
  glow.intensity = 0.65;

  const camera = new BABYLON.ArcRotateCamera('gcCam', -Math.PI / 2, 1.24, 15, new BABYLON.Vector3(0, 1.2, -3), scene);
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 7;
  camera.upperRadiusLimit = 36;
  camera.lowerBetaLimit = 0.35;
  camera.upperBetaLimit = 1.42;
  camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');

  // ---------- Asphalt Lane & Chalk Crease Texture ----------
  function makeAsphaltTexture() {
    const dt = new BABYLON.DynamicTexture('asphalt', 1024, scene, true);
    const ctx = dt.getContext();
    ctx.fillStyle = '#3b4252';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.18)';
      ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 3, 3);
    }
    // Center Cricket Strip
    ctx.fillStyle = '#525b6e';
    ctx.fillRect(425, 160, 174, 704);
    // White Chalk Creases (Batsman & Bowler ends)
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.strokeRect(390, 210, 244, 60); // Striker Popping Crease area
    ctx.strokeRect(390, 754, 244, 60); // Bowler Popping Crease area
    // Wide guidelines
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(435, 190); ctx.lineTo(435, 834);
    ctx.moveTo(589, 190); ctx.lineTo(589, 834);
    ctx.stroke();
    ctx.setLineDash([]);
    // Gully "4" & "6" chalk spray
    ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('4', 180, 120);
    ctx.fillText('4', 820, 120);
    dt.update();
    return dt;
  }

  const roadGround = BABYLON.MeshBuilder.CreateGround('road', { width: 28, height: 48 }, scene);
  const roadMat = new BABYLON.StandardMaterial('roadMat', scene);
  roadMat.diffuseTexture = makeAsphaltTexture();
  roadMat.specularColor = new BABYLON.Color3(0.08, 0.08, 0.1);
  roadGround.material = roadMat;
  roadGround.receiveShadows = true;

  // ---------- Gully Street Apartment Buildings, Balconies, Scooters, Boundary Walls ----------
  const LANE_HALF_X = 11.2;
  const PITCH_BAT_Z = -9.5;
  const PITCH_BOWL_Z = 9.5;

  function buildGullyStreet() {
    const wallMat = new BABYLON.StandardMaterial('gwMat', scene);
    wallMat.diffuseColor = new BABYLON.Color3(0.76, 0.44, 0.30);

    // Side compound walls
    [-LANE_HALF_X - 0.5, LANE_HALF_X + 0.5].forEach((x, idx) => {
      const w = BABYLON.MeshBuilder.CreateBox('sideWall' + idx, { width: 0.9, height: 2.3, depth: 48 }, scene);
      w.position.set(x, 1.15, 0);
      w.material = wallMat;
      w.receiveShadows = true;
      shadowGen.addShadowCaster(w);
    });

    // End boundary wall behind bowler (Straight Boundary)
    const straightWall = BABYLON.MeshBuilder.CreateBox('endWall', { width: 24, height: 2.6, depth: 1.0 }, scene);
    straightWall.position.set(0, 1.3, 23.5);
    straightWall.material = wallMat;
    shadowGen.addShadowCaster(straightWall);

    // Apartment buildings flanking the gully
    const bldgColors = [
      new BABYLON.Color3(0.84, 0.62, 0.42),
      new BABYLON.Color3(0.35, 0.60, 0.75),
      new BABYLON.Color3(0.78, 0.45, 0.48),
      new BABYLON.Color3(0.84, 0.76, 0.48)
    ];

    [-16.5, 16.5].forEach((bx, sideIdx) => {
      for (let k = -16; k <= 18; k += 11) {
        const h = 11 + ((Math.abs(k) + sideIdx * 3) % 5);
        const b = BABYLON.MeshBuilder.CreateBox(`apt_${sideIdx}_${k}`, { width: 8.5, height: h, depth: 9.2 }, scene);
        b.position.set(bx, h / 2, k);
        const bm = new BABYLON.StandardMaterial(`bm_${sideIdx}_${k}`, scene);
        bm.diffuseColor = bldgColors[(Math.abs(k) + sideIdx) % bldgColors.length];
        b.material = bm;
        shadowGen.addShadowCaster(b);

        // Balconies & warm windows
        for (let floor = 1; floor <= 2; floor++) {
          const bal = BABYLON.MeshBuilder.CreateBox(`bal_${sideIdx}_${k}_${floor}`, { width: 1.4, height: 0.9, depth: 4.5 }, scene);
          bal.position.set(bx + (bx < 0 ? 4.3 : -4.3), floor * 3.8, k);
          const balMat = new BABYLON.StandardMaterial(`balm_${sideIdx}_${k}_${floor}`, scene);
          balMat.diffuseColor = new BABYLON.Color3(0.92, 0.9, 0.85);
          bal.material = balMat;

          const win = BABYLON.MeshBuilder.CreateBox(`win_${sideIdx}_${k}_${floor}`, { width: 0.2, height: 1.3, depth: 2.2 }, scene);
          win.position.set(bx + (bx < 0 ? 4.26 : -4.26), floor * 3.8 + 0.7, k);
          const wm = new BABYLON.StandardMaterial(`wm_${sideIdx}_${k}_${floor}`, scene);
          wm.emissiveColor = new BABYLON.Color3(1, 0.82, 0.42);
          win.material = wm;
        }

        // Rooftop Black Water Tank
        const tank = BABYLON.MeshBuilder.CreateCylinder(`tank_${sideIdx}_${k}`, { diameter: 1.8, height: 2.0 }, scene);
        tank.position.set(bx, h + 1.0, k);
        const tm = new BABYLON.StandardMaterial(`tm_${sideIdx}_${k}`, scene);
        tm.diffuseColor = new BABYLON.Color3(0.12, 0.14, 0.18);
        tank.material = tm;
      }
    });

    // Parked Props: Retro Blue Scooter + Yellow-Green Auto-Rickshaw near side wall
    const scooterBody = BABYLON.MeshBuilder.CreateBox('scooter', { width: 0.9, height: 0.95, depth: 2.1 }, scene);
    scooterBody.position.set(-9.7, 0.55, -13.5);
    const scMat = new BABYLON.StandardMaterial('scMat', scene);
    scMat.diffuseColor = new BABYLON.Color3(0.15, 0.58, 0.82);
    scooterBody.material = scMat;
    shadowGen.addShadowCaster(scooterBody);

    const autoBody = BABYLON.MeshBuilder.CreateBox('auto', { width: 1.7, height: 1.7, depth: 2.8 }, scene);
    autoBody.position.set(9.5, 0.9, 13.5);
    const auMat = new BABYLON.StandardMaterial('auMat', scene);
    auMat.diffuseColor = new BABYLON.Color3(0.95, 0.76, 0.12);
    autoBody.material = auMat;
    shadowGen.addShadowCaster(autoBody);

    // Street Lamp Poles with Glowing Bulbs
    [-10.2, 10.2].forEach((lx, i) => {
      [-6, 12].forEach((lz, j) => {
        const pole = BABYLON.MeshBuilder.CreateCylinder(`pole_${i}_${j}`, { diameter: 0.22, height: 7.5 }, scene);
        pole.position.set(lx, 3.75, lz);
        const bulb = BABYLON.MeshBuilder.CreateSphere(`sbulb_${i}_${j}`, { diameter: 0.48 }, scene);
        bulb.position.set(lx + (lx < 0 ? 0.8 : -0.8), 7.2, lz);
        const bmat = new BABYLON.StandardMaterial(`sbmat_${i}_${j}`, scene);
        bmat.emissiveColor = new BABYLON.Color3(1, 0.88, 0.45);
        bulb.material = bmat;
      });
    });
  }
  buildGullyStreet();

  // ---------- Wooden Gully Stumps (Striker & Non-Striker) ----------
  const stumps = [];
  const stumpMat = new BABYLON.StandardMaterial('stumpMat', scene);
  stumpMat.diffuseColor = new BABYLON.Color3(0.92, 0.76, 0.45);
  [-0.16, 0, 0.16].forEach((sx, idx) => {
    const st = BABYLON.MeshBuilder.CreateCylinder('stump' + idx, { diameter: 0.075, height: 1.1 }, scene);
    st.position.set(sx, 0.55, PITCH_BAT_Z - 0.8);
    st.material = stumpMat;
    shadowGen.addShadowCaster(st);
    stumps.push({ mesh: st, baseX: sx, baseZ: PITCH_BAT_Z - 0.8, vx: 0, vy: 0, vz: 0, hit: false });
  });
  // Bowler end stumps
  [-0.16, 0, 0.16].forEach((sx, idx) => {
    const st = BABYLON.MeshBuilder.CreateCylinder('bstump' + idx, { diameter: 0.075, height: 1.1 }, scene);
    st.position.set(sx, 0.55, PITCH_BOWL_Z + 0.6);
    st.material = stumpMat;
  });

  function resetStumps() {
    stumps.forEach(s => {
      s.hit = false;
      s.vx = s.vy = s.vz = 0;
      s.mesh.position.set(s.baseX, 0.55, s.baseZ);
      s.mesh.rotation.set(0, 0, 0);
    });
  }

  // ---------- Glowing Green Cosco Tennis Ball + Bounce Pitch Marker ----------
  const ballMesh = BABYLON.MeshBuilder.CreateSphere('coscoBall', { diameter: 0.30, segments: 18 }, scene);
  const ballMat = new BABYLON.StandardMaterial('cBallMat', scene);
  ballMat.diffuseColor = new BABYLON.Color3(0.62, 0.96, 0.18);
  ballMat.emissiveColor = new BABYLON.Color3(0.24, 0.48, 0.05);
  ballMesh.material = ballMat;
  shadowGen.addShadowCaster(ballMesh);

  const pitchMarker = BABYLON.MeshBuilder.CreateTorus('pitchMarker', { diameter: 0.85, thickness: 0.07, tessellation: 24 }, scene);
  const pmMat = new BABYLON.StandardMaterial('pmMat', scene);
  pmMat.emissiveColor = new BABYLON.Color3(0.2, 0.95, 0.45);
  pitchMarker.material = pmMat;
  pitchMarker.position.set(0, 0.04, -5.5);

  const ball = {
    mesh: ballMesh,
    x: 0, y: 1.4, z: PITCH_BOWL_Z + 1.5,
    vx: 0, vy: 0, vz: 0,
    swingX: 0,
    bounces: 0,
    touchedWall: false,
    phase: 'READY' // 'READY' | 'PITCHED_TO_BAT' | 'HIT_IN_PLAY' | 'DEAD'
  };

  // ---------- Articulated Cricketers (Batsman, Non-Striker, Bowler, Keeper, 4 Fielders) ----------
  function createCricketer(name, shirtHex, hasBat = false) {
    const rootNode = new BABYLON.TransformNode(name, scene);
    const shirtMat = new BABYLON.StandardMaterial(name + 'SM', scene);
    shirtMat.diffuseColor = BABYLON.Color3.FromHexString(shirtHex);
    const skinMat = new BABYLON.StandardMaterial(name + 'SK', scene);
    skinMat.diffuseColor = new BABYLON.Color3(0.75, 0.55, 0.42);
    const pantMat = new BABYLON.StandardMaterial(name + 'PM', scene);
    pantMat.diffuseColor = new BABYLON.Color3(0.16, 0.2, 0.28);

    const torso = BABYLON.MeshBuilder.CreateBox(name + 'T', { width: 0.62, height: 0.82, depth: 0.36 }, scene);
    torso.position.y = 1.18;
    torso.material = shirtMat;
    torso.parent = rootNode;
    shadowGen.addShadowCaster(torso);

    const head = BABYLON.MeshBuilder.CreateSphere(name + 'H', { diameter: 0.46 }, scene);
    head.position.y = 1.85;
    head.material = skinMat;
    head.parent = rootNode;
    shadowGen.addShadowCaster(head);

    const legL = BABYLON.MeshBuilder.CreateBox(name + 'LL', { width: 0.22, height: 0.76, depth: 0.24 }, scene);
    legL.position.set(-0.16, 0.4, 0);
    legL.material = pantMat;
    legL.parent = rootNode;

    const legR = BABYLON.MeshBuilder.CreateBox(name + 'LR', { width: 0.22, height: 0.76, depth: 0.24 }, scene);
    legR.position.set(0.16, 0.4, 0);
    legR.material = pantMat;
    legR.parent = rootNode;

    let batPivot = null;
    if (hasBat) {
      batPivot = new BABYLON.TransformNode(name + 'BatPivot', scene);
      batPivot.position.set(0.32, 1.05, 0.25);
      batPivot.parent = rootNode;
      const batBlade = BABYLON.MeshBuilder.CreateBox(name + 'Bat', { width: 0.22, height: 1.05, depth: 0.08 }, scene);
      batBlade.position.set(0, -0.45, 0.15);
      const batMat = new BABYLON.StandardMaterial(name + 'BM', scene);
      batMat.diffuseColor = new BABYLON.Color3(0.88, 0.68, 0.38);
      batBlade.material = batMat;
      batBlade.parent = batPivot;
      shadowGen.addShadowCaster(batBlade);
    }

    return { root: rootNode, legL, legR, torso, batPivot };
  }

  const batsman = { model: createCricketer('batsman', '#3b82f6', true), x: -0.25, z: PITCH_BAT_Z, swingTimer: 0 };
  batsman.model.root.position.set(batsman.x, 0, batsman.z);

  const nonStriker = { model: createCricketer('nonStriker', '#3b82f6', true), x: -1.1, z: PITCH_BOWL_Z - 0.5 };
  nonStriker.model.root.position.set(nonStriker.x, 0, nonStriker.z);

  const bowler = { model: createCricketer('bowler', '#f97316', false), x: 0.6, z: PITCH_BOWL_Z + 5.0, runPhase: 0 };
  bowler.model.root.position.set(bowler.x, 0, bowler.z);
  bowler.model.root.rotation.y = Math.PI;

  const keeper = { model: createCricketer('keeper', '#f97316', false), x: 0, z: PITCH_BAT_Z - 3.6 };
  keeper.model.root.position.set(keeper.x, 0, keeper.z);

  const fielders = [
    { model: createCricketer('f0', '#ea580c', false), baseX: -7.5, baseZ: 3.5, x: -7.5, z: 3.5 },
    { model: createCricketer('f1', '#ea580c', false), baseX: 7.5, baseZ: 4.5, x: 7.5, z: 4.5 },
    { model: createCricketer('f2', '#ea580c', false), baseX: -6.8, baseZ: 14.5, x: -6.8, z: 14.5 },
    { model: createCricketer('f3', '#ea580c', false), baseX: 6.8, baseZ: 15.5, x: 6.8, z: 15.5 }
  ];
  fielders.forEach(f => {
    f.model.root.position.set(f.x, 0, f.z);
    f.model.root.rotation.y = Math.PI;
  });

  // ---------- Match State Machine ----------
  const DIFF_MAP = {
    casual: { meterSpeed: 1.05, bowlSpd: 18.5, aiBatAcc: 0.55 },
    pro:    { meterSpeed: 1.45, bowlSpd: 23.0, aiBatAcc: 0.72 },
    legend: { meterSpeed: 1.85, bowlSpd: 26.5, aiBatAcc: 0.85 }
  };

  const state = {
    mode: 'LOBBY', // 'LOBBY' | 'PRE_DELIVERY' | 'RUNUP' | 'BALL_IN_FLIGHT' | 'BALL_HIT' | 'INNINGS_BREAK' | 'MATCH_END' | 'PAUSED'
    prevMode: 'PRE_DELIVERY',
    oversLimit: 2,
    ruleOneTip: true,
    ruleWallOut: true,
    difficulty: 'pro',
    innings: 1,
    userRole: 'BATTING', // Innings 1: BATTING, Innings 2: BOWLING
    runs: 0,
    wickets: 0,
    maxWickets: 4,
    legalBalls: 0,
    targetRuns: null,
    overPills: [],
    selectedShot: 'DRIVE',
    selectedDelivery: 'FAST',
    shotAimDir: 0, // -1 left, 0 straight, +1 right
    meterVal: 0.5,
    meterDir: 1,
    pitchX: 0,
    pitchZ: -4.2,
    runningForSingle: false,
    runProgress: 0,
    canRunSingle: false,
    camMode: 'BATTING', // 'BATTING' | 'BROADCAST'
    waitDelay: 0
  };

  // Inputs
  const keys = {};
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (state.mode === 'LOBBY' || state.mode === 'INNINGS_BREAK' || state.mode === 'MATCH_END') return;
    if (e.code === 'Escape') { togglePause(); return; }
    if (e.code === 'KeyV') {
      state.camMode = state.camMode === 'BATTING' ? 'BROADCAST' : 'BATTING';
      setCommentary(`Camera switched to ${state.camMode} view.`);
    }
    if (e.code === 'Space') {
      e.preventDefault();
      handlePrimaryAction();
    }
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && state.canRunSingle && state.userRole === 'BATTING') {
      startQuickSingleRun();
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  // ---------- HUD Elements ----------
  const elInningsTag = document.getElementById('gc-innings-tag');
  const elTargetTxt = document.getElementById('gc-target-txt');
  const elRulesBadge = document.getElementById('gc-rules-badge');
  const elBatTeam = document.getElementById('gc-batting-team');
  const elScoreTxt = document.getElementById('gc-score-txt');
  const elOversTxt = document.getElementById('gc-overs-txt');
  const elOverStrip = document.getElementById('gc-over-strip');
  const elComm = document.getElementById('gc-commentary');
  const elShotPills = document.getElementById('gc-shot-pills');
  const elMeterCursor = document.getElementById('gc-meter-cursor');
  const elBtnAction = document.getElementById('gc-btn-action');
  const elBtnRun = document.getElementById('gc-btn-run');
  const elLastBall = document.getElementById('gc-last-ball');
  const elControlsBox = document.getElementById('gc-controls-box');
  const elLobbyModal = document.getElementById('gc-lobby-modal');
  const elResultModal = document.getElementById('gc-result-modal');

  function setCommentary(text) { elComm.textContent = text; }

  function updateHUD() {
    elRulesBadge.textContent = `1-Tip 1-Hand: ${state.ruleOneTip ? 'ON' : 'OFF'} • Wall Out: ${state.ruleWallOut ? 'ON' : 'OFF'}`;
    elInningsTag.textContent = `${state.innings === 1 ? '1ST' : '2ND'} INNINGS • ${state.userRole}`;
    elBatTeam.textContent = state.userRole === 'BATTING' ? 'YOU (MOHALLA STRIKERS)' : 'AI (GULLY KINGS)';
    elScoreTxt.textContent = `${state.runs} / ${state.wickets}`;

    const oversCompleted = Math.floor(state.legalBalls / 6);
    const ballsInOver = state.legalBalls % 6;
    const totalOversDec = Math.max(0.1, state.legalBalls / 6);
    const crr = state.legalBalls > 0 ? (state.runs / totalOversDec).toFixed(2) : '0.00';
    elOversTxt.textContent = `OVERS: ${oversCompleted}.${ballsInOver} / ${state.oversLimit}.0  •  CRR: ${crr}`;

    if (state.targetRuns !== null) {
      const need = Math.max(0, state.targetRuns - state.runs);
      const ballsLeft = state.oversLimit * 6 - state.legalBalls;
      elTargetTxt.textContent = `Target: ${state.targetRuns} (Need ${need} off ${ballsLeft})`;
    } else {
      elTargetTxt.textContent = `Set a strong ${state.oversLimit}-Over total!`;
    }

    elOverStrip.innerHTML = state.overPills.map(p => {
      const cls = p === '4' ? 'four' : p === '6' ? 'six' : p === 'W' ? 'out' : '';
      return `<div class="gc-ball-pill ${cls}">${p}</div>`;
    }).join('');

    elMeterCursor.style.left = `${Math.round(state.meterVal * 100)}%`;
    elBtnRun.classList.toggle('gc-hidden', !(state.canRunSingle && state.userRole === 'BATTING' && !state.runningForSingle));
  }

  function renderActionButtons() {
    if (state.userRole === 'BATTING') {
      elShotPills.innerHTML = `
        <button class="gc-shot-btn ${state.selectedShot === 'DRIVE' ? 'active' : ''}" data-shot="DRIVE">DRIVE</button>
        <button class="gc-shot-btn ${state.selectedShot === 'LOFT' ? 'active' : ''}" data-shot="LOFT">LOFT SIX</button>
        <button class="gc-shot-btn ${state.selectedShot === 'PULL' ? 'active' : ''}" data-shot="PULL">PULL / CUT</button>
        <button class="gc-shot-btn ${state.selectedShot === 'DEFEND' ? 'active' : ''}" data-shot="DEFEND">DEFEND</button>
      `;
      elShotPills.querySelectorAll('.gc-shot-btn').forEach(b => {
        b.addEventListener('click', () => { state.selectedShot = b.dataset.shot; renderActionButtons(); });
      });
      elBtnAction.textContent = 'HIT SHOT (SPACE)';
      elControlsBox.innerHTML = `<b>BAT:</b> <span class="gc-key">A</span>/<span class="gc-key">D</span> Place Shot &nbsp;|&nbsp; <span class="gc-key">SPACE</span> Time Swing<br/><b>RUN:</b> <span class="gc-key">SHIFT</span> Quick Single`;
    } else {
      elShotPills.innerHTML = `
        <button class="gc-shot-btn ${state.selectedDelivery === 'FAST' ? 'active' : ''}" data-del="FAST">FAST PACE</button>
        <button class="gc-shot-btn ${state.selectedDelivery === 'SWING' ? 'active' : ''}" data-del="SWING">OUTSWING</button>
        <button class="gc-shot-btn ${state.selectedDelivery === 'YORKER' ? 'active' : ''}" data-del="YORKER">YORKER</button>
        <button class="gc-shot-btn ${state.selectedDelivery === 'BOUNCER' ? 'active' : ''}" data-del="BOUNCER">SLOWER</button>
      `;
      elShotPills.querySelectorAll('.gc-shot-btn').forEach(b => {
        b.addEventListener('click', () => { state.selectedDelivery = b.dataset.del; renderActionButtons(); });
      });
      elBtnAction.textContent = 'BOWL DELIVERY (SPACE)';
      elControlsBox.innerHTML = `<b>AIM MARKER:</b> <span class="gc-key">WASD</span> &nbsp;|&nbsp; <b>RELEASE:</b> <span class="gc-key">SPACE</span>`;
    }
  }

  // ---------- Delivery & Shot Resolution ----------
  function resetForNextBall() {
    if (state.legalBalls >= state.oversLimit * 6 || state.wickets >= state.maxWickets || (state.targetRuns !== null && state.runs >= state.targetRuns)) {
      finishInnings();
      return;
    }

    resetStumps();
    state.canRunSingle = false;
    state.runningForSingle = false;
    state.runProgress = 0;
    batsman.x = -0.25; batsman.z = PITCH_BAT_Z;
    nonStriker.x = -1.1; nonStriker.z = PITCH_BOWL_Z - 0.5;
    batsman.model.root.position.set(batsman.x, 0, batsman.z);
    nonStriker.model.root.position.set(nonStriker.x, 0, nonStriker.z);
    if (batsman.model.batPivot) batsman.model.batPivot.rotation.set(0, 0, 0);

    bowler.x = 0.6; bowler.z = PITCH_BOWL_Z + 5.2;
    bowler.model.root.position.set(bowler.x, 0, bowler.z);
    fielders.forEach(f => { f.x = f.baseX; f.z = f.baseZ; f.model.root.position.set(f.x, 0, f.z); });

    ball.phase = 'READY';
    ball.bounces = 0;
    ball.touchedWall = false;
    ball.x = bowler.x - 0.3; ball.y = 1.45; ball.z = bowler.z - 0.3;
    ball.vx = ball.vy = ball.vz = 0;
    ball.mesh.position.set(ball.x, ball.y, ball.z);

    if (state.userRole === 'BATTING') {
      state.mode = 'PRE_DELIVERY';
      state.waitDelay = 0.9;
      pitchMarker.setEnabled(false);
    } else {
      state.mode = 'PRE_DELIVERY';
      state.pitchX = 0; state.pitchZ = -4.2;
      pitchMarker.position.set(state.pitchX, 0.04, state.pitchZ);
      pitchMarker.setEnabled(true);
    }
    updateHUD();
  }

  function handlePrimaryAction() {
    if (state.userRole === 'BATTING') {
      if (state.mode === 'BALL_IN_FLIGHT') {
        executeBatsmanSwing();
      } else if (state.mode === 'PRE_DELIVERY') {
        setCommentary('Wait for bowler to release the ball!');
      }
    } else {
      if (state.mode === 'PRE_DELIVERY') {
        launchUserBowl();
      }
    }
  }

  function startBowlerRunup(aiDel) {
    state.mode = 'RUNUP';
    state.selectedDelivery = aiDel || ['FAST', 'SWING', 'YORKER', 'BOUNCER'][Math.floor(Math.random() * 4)];
    pitchMarker.position.set((Math.random() - 0.5) * 0.75, 0.04, state.selectedDelivery === 'YORKER' ? -7.2 : -3.8);
    pitchMarker.setEnabled(true);
    setCommentary(`Bowler charging in with a ${state.selectedDelivery} delivery!`);
  }

  function releaseBallToBatsman(accuracyFactor = 1.0) {
    const cfg = DIFF_MAP[state.difficulty];
    state.mode = 'BALL_IN_FLIGHT';
    ball.phase = 'PITCHED_TO_BAT';
    ball.bounces = 0;
    ball.x = 0.35;
    ball.y = 1.85;
    ball.z = PITCH_BOWL_Z;

    const targetX = state.userRole === 'BOWLING' ? state.pitchX : pitchMarker.position.x;
    const targetZ = state.userRole === 'BOWLING' ? state.pitchZ : pitchMarker.position.z;
    const speedBase = state.selectedDelivery === 'FAST' ? cfg.bowlSpd : state.selectedDelivery === 'BOUNCER' ? cfg.bowlSpd * 0.8 : cfg.bowlSpd * 0.92;
    const distZ = targetZ - ball.z;
    const flightTime = Math.max(0.32, Math.abs(distZ) / speedBase);

    ball.vx = (targetX - ball.x) / flightTime + (1 - accuracyFactor) * 1.4;
    ball.vz = -speedBase;
    ball.vy = (0.15 - ball.y + 0.5 * 14.5 * flightTime * flightTime) / flightTime;
    ball.swingX = state.selectedDelivery === 'SWING' ? (Math.random() > 0.5 ? 2.4 : -2.4) : 0;

    if (state.userRole === 'BOWLING') {
      // AI batsman auto-times swing when ball gets close!
      ball._aiWillSwing = true;
    }
  }

  function launchUserBowl() {
    const sweetErr = Math.abs(state.meterVal - 0.5);
    const acc = sweetErr < 0.1 ? 1.0 : 0.72;
    state.mode = 'RUNUP';
    state._pendingUserBowlAcc = acc;
    setCommentary('Charging in to bowl...');
  }

  function executeBatsmanSwing() {
    if (ball.phase !== 'PITCHED_TO_BAT') return;
    batsman.swingTimer = 0.35;
    const distToBatZ = Math.abs(ball.z - PITCH_BAT_Z);
    const timingErr = Math.abs(state.meterVal - 0.5);

    // Check timing window + proximity
    if (distToBatZ > 4.2 && state.userRole === 'BATTING') {
      setCommentary('Swung way too early! Keep eyes on the Cosco ball.');
      return;
    }

    const quality = (distToBatZ < 2.2 && timingErr < 0.14) ? 'PERFECT'
      : (distToBatZ < 3.4 && timingErr < 0.25) ? 'GOOD' : 'EDGE';

    const aimBias = state.shotAimDir * 0.55;
    let power = quality === 'PERFECT' ? 25 : quality === 'GOOD' ? 18 : 9;
    let loftY = 3.2;

    if (state.selectedShot === 'LOFT') { power *= 1.15; loftY = quality === 'PERFECT' ? 9.8 : 6.2; }
    else if (state.selectedShot === 'PULL') { power *= 1.02; loftY = 4.6; }
    else if (state.selectedShot === 'DEFEND') { power = 7.5; loftY = 1.4; }

    const spreadAngle = aimBias + (state.selectedShot === 'PULL' ? -0.65 : (Math.random() - 0.5) * 0.55);
    sfx.batHit(quality === 'PERFECT' ? 1 : 0.6);

    ball.phase = 'HIT_IN_PLAY';
    ball.bounces = 0;
    ball.touchedWall = false;
    ball.vx = Math.sin(spreadAngle) * power;
    ball.vz = Math.cos(spreadAngle) * power * 0.92;
    ball.vy = loftY;
    state.mode = 'BALL_HIT';
    state.canRunSingle = true;
    setCommentary(`${quality}! Cracked down the gully lane!`);
  }

  function startQuickSingleRun() {
    if (!state.canRunSingle || state.runningForSingle) return;
    state.runningForSingle = true;
    state.runProgress = 0;
    setCommentary('Running hard between the chalk creases!');
  }

  function awardDeliveryResult(runsScored, pillLabel, textSummary, isWicket = false) {
    ball.phase = 'DEAD';
    pitchMarker.setEnabled(false);
    state.canRunSingle = false;
    state.legalBalls += 1;

    if (isWicket) {
      state.wickets += 1;
      sfx.wicketOut();
    } else {
      state.runs += runsScored;
      if (runsScored >= 4) sfx.boundaryCheer();
    }

    state.overPills.push(pillLabel);
    if (state.overPills.length > 6) state.overPills = [pillLabel];
    elLastBall.textContent = textSummary;
    setCommentary(textSummary);
    updateHUD();

    state.mode = 'PRE_DELIVERY';
    state.waitDelay = 1.45;
    state._needsResetAfterDelay = true;
  }

  function finishInnings() {
    const elResTag = document.getElementById('gc-res-tag');
    const elResTitle = document.getElementById('gc-res-title');
    const elResDesc = document.getElementById('gc-res-desc');
    const elResNext = document.getElementById('gc-res-next');

    if (state.innings === 1) {
      state.mode = 'INNINGS_BREAK';
      state.targetRuns = state.runs + 1;
      elResTag.textContent = '1ST INNINGS COMPLETE';
      elResTitle.textContent = `TARGET: ${state.targetRuns} RUNS`;
      elResDesc.textContent = `You posted ${state.runs}/${state.wickets}. Time to defend it with tight gully bowling!`;
      elResNext.textContent = 'START BOWLING';
    } else {
      state.mode = 'MATCH_END';
      const userWon = state.runs < state.targetRuns;
      elResTag.textContent = 'FULL TIME IN THE GULLY';
      elResTitle.textContent = userWon ? 'YOU WIN THE GULLY CUP!' : 'OPPONENT CHASED IT DOWN!';
      elResDesc.textContent = userWon
        ? `Great bowling! Restricted opponents to ${state.runs}/${state.wickets} chasing ${state.targetRuns}.`
        : `Opponents scored ${state.runs}/${state.wickets} to beat your target of ${state.targetRuns}.`;
      elResNext.textContent = 'PLAY AGAIN';
    }
    elResultModal.classList.remove('gc-hidden');
  }

  function togglePause() {
    if (state.mode === 'PAUSED') {
      state.mode = state.prevMode;
      elResultModal.classList.add('gc-hidden');
    } else if (!['LOBBY', 'INNINGS_BREAK', 'MATCH_END'].includes(state.mode)) {
      state.prevMode = state.mode;
      state.mode = 'PAUSED';
      document.getElementById('gc-res-tag').textContent = 'MATCH PAUSED';
      document.getElementById('gc-res-title').textContent = 'PAUSED';
      document.getElementById('gc-res-desc').textContent = 'Catch your breath before the next delivery.';
      document.getElementById('gc-res-next').textContent = 'RESUME';
      elResultModal.classList.remove('gc-hidden');
    }
  }

  // ---------- Lobby & Modal Handlers ----------
  document.querySelectorAll('#gc-overs-pills .gc-pill').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('#gc-overs-pills .gc-pill').forEach(p => p.classList.remove('active'));
      b.classList.add('active');
      state.oversLimit = parseInt(b.dataset.overs, 10) || 2;
    });
  });

  document.getElementById('gc-rule-onetip').addEventListener('click', (e) => {
    state.ruleOneTip = !state.ruleOneTip;
    e.currentTarget.classList.toggle('active', state.ruleOneTip);
    e.currentTarget.textContent = `One-Tip One-Hand: ${state.ruleOneTip ? 'ON' : 'OFF'}`;
  });
  document.getElementById('gc-rule-wallout').addEventListener('click', (e) => {
    state.ruleWallOut = !state.ruleWallOut;
    e.currentTarget.classList.toggle('active', state.ruleWallOut);
    e.currentTarget.textContent = state.ruleWallOut ? 'Direct Over Wall = OUT' : 'Over Wall = SIX!';
  });

  document.querySelectorAll('#gc-diff-pills .gc-pill').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('#gc-diff-pills .gc-pill').forEach(p => p.classList.remove('active'));
      b.classList.add('active');
      state.difficulty = b.dataset.diff || 'pro';
    });
  });

  function startNewMatch() {
    state.innings = 1;
    state.userRole = 'BATTING';
    state.runs = 0;
    state.wickets = 0;
    state.legalBalls = 0;
    state.targetRuns = null;
    state.overPills = [];
    state._needsResetAfterDelay = false;
    elLobbyModal.classList.add('gc-hidden');
    elResultModal.classList.add('gc-hidden');
    renderActionButtons();
    resetForNextBall();
  }

  document.getElementById('gc-lobby-play').addEventListener('click', startNewMatch);
  document.getElementById('gc-lobby-back').addEventListener('click', () => { window.location.href = '/'; });
  document.getElementById('gc-btn-exit').addEventListener('click', () => { window.location.href = '/'; });
  document.getElementById('gc-btn-cam').addEventListener('click', () => {
    state.camMode = state.camMode === 'BATTING' ? 'BROADCAST' : 'BATTING';
  });
  document.getElementById('gc-btn-sfx').addEventListener('click', (e) => {
    sfx.enabled = !sfx.enabled;
    e.currentTarget.textContent = sfx.enabled ? 'SFX: ON' : 'SFX: OFF';
  });
  document.getElementById('gc-btn-pause').addEventListener('click', togglePause);
  document.getElementById('gc-btn-action').addEventListener('click', handlePrimaryAction);
  document.getElementById('gc-btn-run').addEventListener('click', startQuickSingleRun);

  document.getElementById('gc-res-menu').addEventListener('click', () => {
    elResultModal.classList.add('gc-hidden');
    elLobbyModal.classList.remove('gc-hidden');
    state.mode = 'LOBBY';
  });

  document.getElementById('gc-res-next').addEventListener('click', () => {
    elResultModal.classList.add('gc-hidden');
    if (state.mode === 'PAUSED') {
      state.mode = state.prevMode;
      return;
    }
    if (state.mode === 'INNINGS_BREAK') {
      state.innings = 2;
      state.userRole = 'BOWLING';
      state.runs = 0;
      state.wickets = 0;
      state.legalBalls = 0;
      state.overPills = [];
      state._needsResetAfterDelay = false;
      renderActionButtons();
      resetForNextBall();
      return;
    }
    startNewMatch();
  });

  // ---------- Main Frame Loop ----------
  let lastTime = performance.now();
  scene.registerBeforeRender(() => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (state.mode === 'LOBBY') {
      camera.alpha += dt * 0.14;
      camera.setTarget(new BABYLON.Vector3(0, 1.5, 0));
      return;
    }
    if (['PAUSED', 'INNINGS_BREAK', 'MATCH_END'].includes(state.mode)) return;

    const cfg = DIFF_MAP[state.difficulty];

    // Oscillating Timing Meter
    state.meterVal += state.meterDir * dt * cfg.meterSpeed;
    if (state.meterVal >= 1) { state.meterVal = 1; state.meterDir = -1; }
    if (state.meterVal <= 0) { state.meterVal = 0; state.meterDir = 1; }

    // Aim inputs
    if (state.userRole === 'BATTING') {
      state.shotAimDir = 0;
      if (keys['KeyA'] || keys['ArrowLeft']) state.shotAimDir = -1;
      if (keys['KeyD'] || keys['ArrowRight']) state.shotAimDir = 1;
    } else if (state.mode === 'PRE_DELIVERY') {
      if (keys['KeyA'] || keys['ArrowLeft']) state.pitchX = Math.max(-1.0, state.pitchX - dt * 2.2);
      if (keys['KeyD'] || keys['ArrowRight']) state.pitchX = Math.min(1.0, state.pitchX + dt * 2.2);
      if (keys['KeyW'] || keys['ArrowUp']) state.pitchZ = Math.min(-1.5, state.pitchZ + dt * 3.0);
      if (keys['KeyS'] || keys['ArrowDown']) state.pitchZ = Math.max(-8.2, state.pitchZ - dt * 3.0);
      pitchMarker.position.set(state.pitchX, 0.04, state.pitchZ);
    }

    // Batsman swing animation
    if (batsman.swingTimer > 0) {
      batsman.swingTimer -= dt;
      if (batsman.model.batPivot) {
        batsman.model.batPivot.rotation.x = -Math.sin((0.35 - batsman.swingTimer) * 9) * 1.4;
      }
    }

    // Stump smash physics
    stumps.forEach(s => {
      if (s.hit && s.mesh.position.y > 0.08) {
        s.vy -= 16 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y = Math.max(0.08, s.mesh.position.y + s.vy * dt);
        s.mesh.position.z += s.vz * dt;
        s.mesh.rotation.x += dt * 7;
        s.mesh.rotation.z += dt * 5;
      }
    });

    // Running between wickets animation
    if (state.runningForSingle && state.mode === 'BALL_HIT') {
      state.runProgress += dt * 0.55;
      const zA = PITCH_BAT_Z + (PITCH_BOWL_Z - PITCH_BAT_Z) * Math.min(1, state.runProgress);
      const zB = PITCH_BOWL_Z - (PITCH_BOWL_Z - PITCH_BAT_Z) * Math.min(1, state.runProgress);
      batsman.model.root.position.z = zA;
      nonStriker.model.root.position.z = zB;
      if (state.runProgress >= 1) {
        state.runningForSingle = false;
        awardDeliveryResult(1, '1', 'Crisp single rotated between the chalk creases!');
      }
    }

    // State flow
    if (state.mode === 'PRE_DELIVERY') {
      if (state._needsResetAfterDelay) {
        state.waitDelay -= dt;
        if (state.waitDelay <= 0) {
          state._needsResetAfterDelay = false;
          resetForNextBall();
        }
      } else if (state.userRole === 'BATTING') {
        state.waitDelay -= dt;
        if (state.waitDelay <= 0) startBowlerRunup();
      }
    } else if (state.mode === 'RUNUP') {
      bowler.z -= dt * 7.8;
      bowler.runPhase += dt * 12;
      bowler.model.root.position.z = bowler.z;
      bowler.model.legL.rotation.x = Math.sin(bowler.runPhase) * 0.5;
      bowler.model.legR.rotation.x = -Math.sin(bowler.runPhase) * 0.5;
      ball.x = bowler.x - 0.3; ball.y = 1.45; ball.z = bowler.z - 0.3;
      ball.mesh.position.set(ball.x, ball.y, ball.z);
      if (bowler.z <= PITCH_BOWL_Z) {
        bowler.model.legL.rotation.x = 0;
        bowler.model.legR.rotation.x = 0;
        releaseBallToBatsman(state._pendingUserBowlAcc || 1.0);
      }
    } else if (state.mode === 'BALL_IN_FLIGHT') {
      ball.vy -= 14.5 * dt;
      ball.vx += ball.swingX * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.z += ball.vz * dt;
      if (ball.y <= 0.15) {
        ball.y = 0.15;
        ball.bounces += 1;
        ball.vy = -ball.vy * 0.62;
        sfx.bounce();
      }
      ball.mesh.position.set(ball.x, ball.y, ball.z);

      // AI batsman swings when bowling!
      if (state.userRole === 'BOWLING' && ball._aiWillSwing && ball.z <= PITCH_BAT_Z + 1.2) {
        ball._aiWillSwing = false;
        if (Math.abs(ball.x) < 0.72 && Math.random() < cfg.aiBatAcc) {
          state.selectedShot = Math.random() < 0.3 ? 'LOFT' : 'DRIVE';
          state.shotAimDir = Math.floor(Math.random() * 3) - 1;
          executeBatsmanSwing();
          return;
        }
      }

      // Check clean bowled stumps hit!
      if (Math.abs(ball.z - (PITCH_BAT_Z - 0.8)) < 0.55 && Math.abs(ball.x) < 0.32 && ball.y < 1.15) {
        sfx.stumpSmash();
        stumps.forEach((s, i) => {
          s.hit = true;
          s.vx = (i - 1) * 3.5;
          s.vy = 5.5 + i;
          s.vz = -4.5;
        });
        awardDeliveryResult(0, 'W', 'CLEAN BOWLED! Middle stump flying down the lane!', true);
        return;
      }

      // Past keeper -> Dot ball or Wide!
      if (ball.z < PITCH_BAT_Z - 4.2) {
        if (Math.abs(ball.x) > 1.35) {
          state.runs += 1;
          setCommentary('WIDE BALL! +1 Extra.');
          elLastBall.textContent = 'Wide (+1)';
          state.mode = 'PRE_DELIVERY';
          state.waitDelay = 1.0;
          state._needsResetAfterDelay = true;
        } else {
          awardDeliveryResult(0, '•', 'Dot ball! Safely collected by the keeper.');
        }
      }
    } else if (state.mode === 'BALL_HIT') {
      ball.vy -= 14.5 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.z += ball.vz * dt;

      if (ball.y <= 0.15) {
        ball.y = 0.15;
        ball.bounces += 1;
        sfx.bounce();
        if (Math.abs(ball.vy) > 1.8) {
          ball.vy = -ball.vy * 0.52;
          ball.vx *= 0.82;
          ball.vz *= 0.82;
        } else {
          ball.vy = 0;
          ball.vx *= 0.88;
          ball.vz *= 0.88;
        }
      }

      // Wall collision / Over-Wall Gully Rule!
      if (Math.abs(ball.x) >= LANE_HALF_X) {
        if (ball.y > 2.4 && state.ruleWallOut) {
          awardDeliveryResult(0, 'W', 'OUT! Hit directly over the apartment compound wall!', true);
          return;
        }
        if (ball.y > 2.4 && !state.ruleWallOut) {
          awardDeliveryResult(6, '6', 'MASSIVE GULLY SIX onto the balcony roof!');
          return;
        }
        ball.x = Math.sign(ball.x) * (LANE_HALF_X - 0.1);
        ball.vx = -ball.vx * 0.6;
        ball.touchedWall = true;
        sfx.bounce();
      }

      // Straight Boundary / 4 / 6
      if (ball.z >= 22.8) {
        if (ball.bounces === 0 && ball.y > 2.3) {
          awardDeliveryResult(6, '6', 'MONSTER STRAIGHT SIX! Over the end boundary wall!');
        } else {
          awardDeliveryResult(4, '4', 'CRACKING FOUR! Raced straight to the boundary wall!');
        }
        return;
      }

      ball.mesh.position.set(ball.x, ball.y, ball.z);

      // Fielders chase & One-Tip One-Hand catch check!
      for (const f of fielders) {
        const dx = ball.x - f.x;
        const dz = ball.z - f.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.2) {
          const fspd = 6.2;
          f.x += (dx / d) * fspd * dt;
          f.z += (dz / d) * fspd * dt;
          f.model.root.position.set(f.x, 0, f.z);
          f.model.root.rotation.y = Math.atan2(dx, dz);
        }
        if (d < 1.15 && ball.y < 2.2) {
          if (ball.bounces === 0) {
            awardDeliveryResult(0, 'W', 'CAUGHT OUT! Clean catch in the lane!', true);
            return;
          } else if (ball.bounces === 1 && state.ruleOneTip) {
            awardDeliveryResult(0, 'W', 'ONE-TIP ONE-HAND OUT! Classic gully rule catch!', true);
            return;
          } else {
            // Stopped cleanly after bouncing
            const runsEarned = state.runningForSingle && state.runProgress > 0.65 ? 1 : (Math.abs(ball.z - PITCH_BAT_Z) > 13 ? 2 : 1);
            awardDeliveryResult(runsEarned, String(runsEarned), `Fielded cleanly in the lane — ${runsEarned} run${runsEarned > 1 ? 's' : ''}!`);
            return;
          }
        }
      }

      // Ball came to rest safely -> award 1 run
      if (ball.y <= 0.17 && Math.hypot(ball.vx, ball.vz) < 1.1) {
        awardDeliveryResult(1, '1', 'Placed into the gap for a comfortable single.');
        return;
      }
    }

    // Smart Camera Positioning
    let desiredTarget = new BABYLON.Vector3(0, 1.2, -3.5);
    let desiredBeta = 1.24;
    let desiredRadius = 14.5;
    if (state.camMode === 'BROADCAST') {
      desiredTarget = new BABYLON.Vector3(0, 1.0, 2.0);
      desiredBeta = 0.92;
      desiredRadius = 24;
    } else if (state.mode === 'BALL_HIT') {
      desiredTarget = new BABYLON.Vector3(ball.x * 0.4, 1.0, Math.min(14, Math.max(-6, ball.z * 0.55)));
      desiredBeta = 1.04;
      desiredRadius = 18;
    }
    camera.target = BABYLON.Vector3.Lerp(camera.target, desiredTarget, dt * 4.2);
    camera.beta += (desiredBeta - camera.beta) * dt * 3.2;
    camera.radius += (desiredRadius - camera.radius) * dt * 3.2;

    updateHUD();
  });

  engine.runRenderLoop(() => scene.render());
  window.addEventListener('resize', () => engine.resize());
})();
