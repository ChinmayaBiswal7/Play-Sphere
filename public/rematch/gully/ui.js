import { DELIVERIES, FIELD } from './config.js';

export const TEAMS = [
  { id: 'mohalla', name: 'MOHALLA XI',     short: 'MOH', color: 0x2563eb, hex: '#2563eb', bat: 88, bowl: 84, captain: 'Aarav', vice: 'Kabir' },
  { id: 'kings',   name: 'GULLY KINGS',    short: 'GKG', color: 0xdc2626, hex: '#dc2626', bat: 86, bowl: 87, captain: 'Rohan', vice: 'Vikram' },
  { id: 'blazers', name: 'BAZAAR BLAZERS', short: 'BZB', color: 0x16a34a, hex: '#16a34a', bat: 90, bowl: 81, captain: 'Zaid',  vice: 'Dev' },
  { id: 'rebels',  name: 'METRO REBELS',   short: 'MTR', color: 0x7c3aed, hex: '#7c3aed', bat: 85, bowl: 89, captain: 'Arjun', vice: 'Karan' }
];

export const MODES = [
  { id: 'quick',      title: 'QUICK MATCH',     sub: 'Standard 2/5 Over Gully Match', overs: 2, badge: 'POPULAR', limitless: false },
  { id: 'tournament', title: 'MOHALLA CUP',     sub: '3-Match Knockout Championship', overs: 2, badge: 'TROPHY',  limitless: false },
  { id: 'superover',  title: 'SUPER OVER BLITZ',sub: 'High-Voltage 1-Over Decider',   overs: 1, badge: '1 OVER',  limitless: false },
  { id: 'practice',   title: 'NET PRACTICE',    sub: 'Unlimited Balls • Timing Lab',  overs: 99, badge: 'OPEN',   limitless: true }
];

/**
 * Gully Cricket 3D — AAA Splash Loading Screen, Multi-Tab Home Hub,
 * Bottom TV Broadcast Scoreboard Ticker, Bottom-Left Aim Wheel, & Bottom-Right Shot Keybinds.
 */
export class GullyUI {
  constructor(root, handlers) {
    this.root = root;
    this.h = handlers;
    this.settings = {
      mode: 'quick',
      overs: 2,
      diff: 'pro',
      time: 'afternoon',
      venue: 'gully',
      userTeam: TEAMS[0],
      oppTeam: TEAMS[1],
      oneTipOneHand: true,
      overWallOut: false,
      windowOut: true
    };
    this._injectStyles();
    this._mountDOM();
    this._bindEvents();
    this._runSplashSequence();
  }

  _injectStyles() {
    const s = document.createElement('style');
    s.textContent = `
      * { box-sizing: border-box; user-select: none; -webkit-tap-highlight-color: transparent; }
      html, body, #root { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #070b14; font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; color: #f8fafc; }
      #gc-canvas { width: 100%; height: 100%; display: block; outline: none; touch-action: none; }

      /* ---- IN-GAME HUD (CLEAN CENTER + TV BROADCAST BOTTOM + SIDE DOCK) ---- */
      .gc-hud { position: absolute; inset: 0; pointer-events: none; z-index: 10; display: flex; flex-direction: column; justify-content: space-between; padding: 12px 16px; }
      .gc-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
      .gc-card { background: rgba(9, 14, 26, 0.86); backdrop-filter: blur(10px); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 13px; padding: 8px 13px; box-shadow: 0 8px 24px rgba(0,0,0,0.45); pointer-events: auto; }
      .gc-icon-btn { background: rgba(9, 14, 26, 0.88); border: 1px solid rgba(255,255,255,0.2); color: #f1f5f9; border-radius: 9px; padding: 6px 11px; font-size: 11px; font-weight: 800; cursor: pointer; pointer-events: auto; }
      .gc-icon-btn:hover { background: rgba(56, 189, 248, 0.22); border-color: #38bdf8; }

      .gc-shot-toast { position: fixed; top: 13%; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, rgba(22,163,74,0.94), rgba(15,23,42,0.94)); border: 2px solid #fde047; color: #fff; font-family: 'Orbitron', sans-serif; font-weight: 900; font-size: 17px; padding: 7px 22px; border-radius: 999px; z-index: 20; pointer-events: none; letter-spacing: 1px; box-shadow: 0 10px 28px rgba(0,0,0,0.55); }
      .gc-replay-badge { position: fixed; top: 60px; right: 18px; background: #dc2626; color: #fff; font-size: 11px; font-weight: 900; padding: 5px 12px; border-radius: 7px; letter-spacing: 1.5px; z-index: 18; animation: gcPulse 1s infinite alternate; }
      @keyframes gcPulse { from { opacity: 0.7; } to { opacity: 1; } }

      .gc-bottom { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; width: 100%; }

      /* Bottom-Left Minimap Wheel */
      .gc-radar-card { padding: 8px 10px; display: flex; flex-direction: column; align-items: center; gap: 4px; border-radius: 18px; flex-shrink: 0; }
      #gc-minimap-wheel { width: 142px; height: 142px; border-radius: 50%; cursor: grab; touch-action: none; display: block; border: 2px solid rgba(74, 222, 128, 0.5); background: #0b1324; }
      #gc-minimap-wheel:active { cursor: grabbing; }

      /* Bottom-Center Authentic TV Broadcast Cricket Ticker */
      .gc-tv-ticker { flex: 1; max-width: 680px; margin: 0 auto; pointer-events: auto; background: linear-gradient(180deg, rgba(15,23,42,0.92), rgba(7,11,20,0.96)); border: 1px solid rgba(74, 222, 128, 0.42); border-radius: 14px; padding: 7px 14px; box-shadow: 0 10px 30px rgba(0,0,0,0.65); display: flex; flex-direction: column; gap: 4px; }
      .gc-tv-main-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .gc-tv-batters { display: flex; flex-direction: column; font-size: 11px; line-height: 1.35; min-width: 128px; }
      .gc-tv-batter-active { color: #fde047; font-weight: 800; }
      .gc-tv-batter-idle { color: #94a3b8; font-weight: 600; }
      .gc-tv-center-score { display: flex; align-items: center; gap: 12px; background: rgba(255,255,255,0.06); padding: 4px 14px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.1); }
      .gc-tv-team-badge { font-family: 'Orbitron', sans-serif; font-size: 12px; font-weight: 900; padding: 3px 8px; border-radius: 6px; color: #fff; background: #2563eb; }
      .gc-tv-runs { font-family: 'Orbitron', sans-serif; font-size: 22px; font-weight: 900; color: #4ade80; }
      .gc-tv-meta { font-size: 11px; color: #cbd5e1; font-weight: 700; line-height: 1.3; }
      .gc-tv-bowler-wing { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; min-width: 145px; }
      .gc-over-pills { display: flex; gap: 4px; align-items: center; }
      .gc-pill-ball { width: 19px; height: 19px; border-radius: 50%; font-size: 10px; font-weight: 900; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.2); }
      .gc-pill-ball.four { background: #0284c7; border-color: #38bdf8; }
      .gc-pill-ball.six  { background: #16a34a; border-color: #4ade80; }
      .gc-pill-ball.out  { background: #dc2626; border-color: #f87171; }
      .gc-pill-ball.ext  { background: #d97706; border-color: #fbbf24; }
      .gc-tv-comm { font-size: 11px; color: #94a3b8; font-weight: 700; text-align: center; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

      /* Bottom-Right Corner Shot Keys + Timing Bar Dock */
      .gc-side-dock { width: 274px; flex-shrink: 0; display: flex; flex-direction: column; gap: 7px; padding: 10px 12px; }
      .gc-shot-keys { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
      .gc-key-pill { padding: 6px 8px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.06); color: #e2e8f0; font-size: 11px; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 5px; }
      .gc-key-pill:hover { background: rgba(34, 197, 94, 0.22); border-color: #4ade80; }
      .gc-key-pill.active { background: rgba(34, 197, 94, 0.32); border-color: #4ade80; color: #fff; box-shadow: 0 0 10px rgba(74,222,128,0.35); }
      .gc-kbd { background: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.3); color: #fde047; padding: 1px 5px; border-radius: 4px; font-size: 9px; font-weight: 900; }
      .gc-meter-wrap { width: 100%; height: 15px; background: rgba(0,0,0,0.75); border-radius: 999px; border: 1.5px solid rgba(74, 222, 128, 0.55); position: relative; overflow: hidden; }
      .gc-sweet-zone { position: absolute; top: 0; bottom: 0; left: 76%; width: 16%; background: rgba(34, 197, 94, 0.45); border-left: 2px solid #4ade80; border-right: 2px solid #4ade80; }
      .gc-bowl-sweet { left: 42%; width: 16%; }
      .gc-meter-cursor { position: absolute; top: 1px; bottom: 1px; width: 8px; border-radius: 999px; background: #fde047; box-shadow: 0 0 8px #fde047; transform: translateX(-50%); left: 5%; }

      .gc-btn-primary { background: linear-gradient(135deg, #22c55e, #16a34a); color: #fff; border: none; border-radius: 10px; padding: 8px 14px; font-size: 12px; font-weight: 900; letter-spacing: 0.6px; cursor: pointer; box-shadow: 0 4px 14px rgba(22, 163, 74, 0.4); pointer-events: auto; }
      .gc-btn-primary:hover { filter: brightness(1.08); }
      .gc-btn-warn { background: linear-gradient(135deg, #f59e0b, #d97706); color: #fff; border: none; border-radius: 10px; padding: 7px 12px; font-size: 11px; font-weight: 900; cursor: pointer; pointer-events: auto; }
      .gc-btn-sec { background: rgba(255,255,255,0.1); color: #e2e8f0; border: 1px solid rgba(255,255,255,0.22); border-radius: 10px; padding: 9px 18px; font-size: 13px; font-weight: 700; cursor: pointer; pointer-events: auto; }

      /* ---- AAA SPLASH LOADING SCREEN ---- */
      .gc-splash { position: absolute; inset: 0; z-index: 50; background: radial-gradient(circle at 50% 35%, #162442 0%, #070b14 78%); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; text-align: center; transition: opacity 0.4s; }
      .gc-splash-crest { width: 92px; height: 92px; border-radius: 26px; background: linear-gradient(135deg, #22c55e, #0284c7); display: flex; align-items: center; justify-content: center; font-size: 46px; box-shadow: 0 0 48px rgba(34, 197, 94, 0.45); margin-bottom: 18px; animation: gcFloat 2.2s ease-in-out infinite; }
      @keyframes gcFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
      .gc-splash-title { font-family: 'Orbitron', sans-serif; font-size: 36px; font-weight: 900; letter-spacing: 2px; background: linear-gradient(90deg, #4ade80, #38bdf8); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0 0 6px; }
      .gc-load-track { width: 340px; max-width: 85vw; height: 8px; background: rgba(255,255,255,0.1); border-radius: 999px; overflow: hidden; margin-top: 22px; border: 1px solid rgba(255,255,255,0.15); }
      .gc-load-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #22c55e, #38bdf8); transition: width 0.12s linear; }

      /* ---- AAA ESPORTS HOME HUB DASHBOARD ---- */
      .gc-home { position: absolute; inset: 0; z-index: 35; background: linear-gradient(135deg, rgba(7,11,20,0.82) 0%, rgba(15,23,42,0.55) 55%, rgba(7,11,20,0.88) 100%); backdrop-filter: blur(5px); display: flex; flex-direction: column; justify-content: space-between; padding: 18px 26px; pointer-events: auto; }
      .gc-home-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 12px; }
      .gc-home-tabs { display: flex; gap: 8px; }
      .gc-nav-tab { padding: 8px 16px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.05); color: #cbd5e1; font-family: 'Orbitron', sans-serif; font-size: 12px; font-weight: 800; cursor: pointer; }
      .gc-nav-tab.active { background: rgba(34, 197, 94, 0.25); border-color: #4ade80; color: #fff; box-shadow: 0 0 14px rgba(34,197,94,0.28); }
      .gc-home-body { flex: 1; display: grid; grid-template-columns: 1.55fr 1fr; gap: 20px; padding: 18px 0; overflow-y: auto; align-items: start; }
      .gc-mode-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .gc-mode-card { background: rgba(15, 23, 42, 0.84); border: 1.5px solid rgba(255,255,255,0.14); border-radius: 16px; padding: 16px 18px; cursor: pointer; text-align: left; transition: all 0.15s; position: relative; }
      .gc-mode-card:hover { border-color: #38bdf8; transform: translateY(-2px); }
      .gc-mode-card.active { border-color: #4ade80; background: linear-gradient(145deg, rgba(22,163,74,0.22), rgba(15,23,42,0.92)); box-shadow: 0 0 24px rgba(74,222,128,0.22); }
      .gc-mode-badge { position: absolute; top: 12px; right: 12px; font-size: 10px; font-weight: 900; padding: 2px 8px; border-radius: 999px; background: rgba(56,189,248,0.22); color: #38bdf8; border: 1px solid rgba(56,189,248,0.4); }
      .gc-squad-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .gc-squad-card { background: rgba(15,23,42,0.85); border: 1.5px solid rgba(255,255,255,0.16); border-radius: 14px; padding: 12px; cursor: pointer; text-align: left; }
      .gc-squad-card.active { border-color: #4ade80; box-shadow: 0 0 18px rgba(74,222,128,0.28); }
      .gc-opt-lbl { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 1.3px; color: #4ade80; font-weight: 800; margin: 10px 0 6px; }
      .gc-pills-row { display: flex; gap: 7px; flex-wrap: wrap; }
      .gc-pill { flex: 1; min-width: 88px; padding: 8px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.16); background: rgba(255,255,255,0.05); color: #e2e8f0; font-weight: 700; font-size: 12px; cursor: pointer; text-align: center; }
      .gc-pill.active { background: rgba(34, 197, 94, 0.25); border-color: #4ade80; color: #fff; }
      .gc-home-footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 12px; }

      .gc-modal-bg { position: absolute; inset: 0; background: rgba(8, 12, 22, 0.80); backdrop-filter: blur(8px); z-index: 40; display: flex; align-items: center; justify-content: center; padding: 18px; pointer-events: auto; }
      .gc-modal { background: linear-gradient(160deg, #172033 0%, #0d1322 100%); border: 1px solid rgba(74, 222, 128, 0.42); border-radius: 22px; padding: 24px 28px; max-width: 480px; width: 100%; box-shadow: 0 24px 64px rgba(0,0,0,0.75); text-align: center; }
      .gc-hidden { display: none !important; }
      @media (max-width: 900px) {
        .gc-home-body { grid-template-columns: 1fr; }
        .gc-tv-ticker { display: none; }
        #gc-minimap-wheel { width: 118px; height: 118px; }
        .gc-side-dock { width: 225px; }
      }
    `;
    document.head.appendChild(s);
  }

  _mountDOM() {
    this.root.innerHTML = `
      <canvas id="gc-canvas"></canvas>
      <div class="gc-shot-toast gc-hidden" id="gc-toast">PERFECT TIMING!</div>
      <div class="gc-replay-badge gc-hidden" id="gc-replay-badge">● ACTION REPLAY</div>

      <!-- In-Game Clean Broadcast HUD -->
      <div class="gc-hud gc-hidden" id="gc-hud">
        <div class="gc-top">
          <div class="gc-card" style="display:flex;align-items:center;gap:10px;">
            <span style="font-family:'Orbitron',sans-serif;font-size:11px;color:#4ade80;font-weight:900;" id="gc-inn-tag">1ST INNINGS • BATTING</span>
            <span style="font-size:11px;color:#94a3b8;" id="gc-rules-txt">1-Tip ON • Wall=6</span>
          </div>
          <div style="display:flex;gap:7px;">
            <button class="gc-icon-btn" id="gc-btn-sfx">SFX: ON</button>
            <button class="gc-icon-btn" id="gc-btn-pause">PAUSE</button>
            <button class="gc-icon-btn" id="gc-btn-exit">MENU</button>
          </div>
        </div>

        <div class="gc-bottom">
          <!-- Bottom-Left: Field Minimap Wheel -->
          <div class="gc-card gc-radar-card" id="gc-dir-card">
            <canvas id="gc-minimap-wheel" width="164" height="164"></canvas>
            <div id="gc-wheel-label" style="font-size:10px;font-weight:800;color:#4ade80;letter-spacing:0.6px;">AIM: STRAIGHT (+0°)</div>
          </div>

          <!-- Bottom-Center: Real TV Cricket Match Scoreboard Strip -->
          <div class="gc-tv-ticker" id="gc-tv-ticker">
            <div class="gc-tv-main-row">
              <div class="gc-tv-batters">
                <div class="gc-tv-batter-active" id="gc-bat1-stat">Aarav* &nbsp; 0 (0)</div>
                <div class="gc-tv-batter-idle" id="gc-bat2-stat">Kabir &nbsp;&nbsp; 0 (0)</div>
              </div>
              <div class="gc-tv-center-score">
                <span class="gc-tv-team-badge" id="gc-team-badge">MOH</span>
                <span class="gc-tv-runs" id="gc-score-val">0 / 0</span>
                <div class="gc-tv-meta">
                  <div id="gc-overs-val">0.0 / 2.0 OV • CRR 0.00</div>
                  <div id="gc-target-txt" style="color:#fde047;">1ST INNINGS</div>
                </div>
              </div>
              <div class="gc-tv-bowler-wing">
                <div style="font-size:11px;font-weight:800;color:#cbd5e1;" id="gc-bowler-stat">Rohan 0-0 (0.0)</div>
                <div class="gc-over-pills" id="gc-over-pills"></div>
              </div>
            </div>
            <div class="gc-tv-comm" id="gc-comm">Arrows: Move Batsman • WASD/Drag Wheel: Aim • Shot Keys: Swing in Green Zone!</div>
          </div>

          <!-- Bottom-Right Corner: Fixed Cricket 24 Shot Keys + Timing Bar -->
          <div class="gc-card gc-side-dock">
            <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:800;color:#94a3b8;">
              <span id="gc-dock-title" style="color:#4ade80;">SHOT KEYS</span>
              <span>ARROWS: MOVE</span>
            </div>
            <div class="gc-shot-keys" id="gc-shot-grid"></div>
            <div class="gc-meter-wrap">
              <div class="gc-sweet-zone" id="gc-sweet-zone"></div>
              <div class="gc-meter-cursor" id="gc-meter-cursor"></div>
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <button class="gc-btn-primary" style="flex:1;" id="gc-btn-action">SWING (SPACE)</button>
              <button class="gc-btn-warn gc-hidden" id="gc-btn-run">RUN (SHIFT)</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 1. AAA Splash Loading Screen -->
      <div class="gc-splash" id="gc-splash">
        <div class="gc-splash-crest">🏏</div>
        <h1 class="gc-splash-title">GULLY CRICKET 26</h1>
        <div style="font-size:13px;letter-spacing:2px;color:#94a3b8;font-weight:800;">MOHALLA STREET CHAMPIONSHIP • THREE.JS ENGINE</div>
        <div class="gc-load-track"><div class="gc-load-fill" id="gc-load-fill"></div></div>
        <div id="gc-load-tip" style="font-size:12px;color:#cbd5e1;margin-top:14px;">Initializing 16m Mohalla lane, brick walls & willow physics...</div>
      </div>

      <!-- 2. AAA Multi-Tab Esports Home Hub (FIFA / Cricket 24 Style) -->
      <div class="gc-home gc-hidden" id="gc-home">
        <div class="gc-home-header">
          <div>
            <div style="font-family:'Orbitron',sans-serif;font-size:22px;font-weight:900;background:linear-gradient(90deg,#4ade80,#38bdf8);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">GULLY CRICKET 26</div>
            <div style="font-size:11px;color:#94a3b8;font-weight:700;">LIVE 3D MOHALLA ARENA • STREET EDITION</div>
          </div>
          <div class="gc-home-tabs" id="gc-home-tabs">
            <button class="gc-nav-tab active" data-tab="play">MODES</button>
            <button class="gc-nav-tab" data-tab="squads">SQUADS</button>
            <button class="gc-nav-tab" data-tab="rules">MATCH RULES</button>
            <button class="gc-nav-tab" data-tab="controls">CONTROLS</button>
          </div>
          <div class="gc-card" style="padding:6px 12px;font-size:12px;font-weight:800;">
            🏆 MOHALLA REP: <span style="color:#fde047;">LVL 12 PRO</span>
          </div>
        </div>

        <div class="gc-home-body">
          <!-- Left Main Tab Content -->
          <div id="gc-tab-panel">
            <!-- MODES TAB -->
            <div id="gc-pane-play">
              <div class="gc-mode-grid" id="gc-mode-grid">
                ${MODES.map((m, idx) => `
                  <div class="gc-mode-card ${idx === 0 ? 'active' : ''}" data-mode="${m.id}">
                    <span class="gc-mode-badge">${m.badge}</span>
                    <div style="font-family:'Orbitron',sans-serif;font-size:16px;font-weight:900;color:#fff;margin-bottom:4px;">${m.title}</div>
                    <div style="font-size:12px;color:#94a3b8;">${m.sub}</div>
                  </div>
                `).join('')}
              </div>

              <div class="gc-card" style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <div style="font-size:11px;color:#4ade80;font-weight:800;letter-spacing:1.2px;">FEATURED STREET FIXTURE</div>
                  <div style="font-size:16px;font-weight:900;margin-top:2px;" id="gc-matchup-preview">MOHALLA XI vs GULLY KINGS</div>
                  <div style="font-size:12px;color:#94a3b8;" id="gc-fixture-meta">2 Overs • Pro Difficulty • Afternoon Sun</div>
                </div>
                <button class="gc-btn-primary" style="padding:12px 28px;font-size:15px;" id="gc-home-play">KICK OFF MATCH ▶</button>
              </div>
            </div>

            <!-- SQUADS TAB -->
            <div id="gc-pane-squads" class="gc-hidden">
              <span class="gc-opt-lbl">Choose Your Street Squad</span>
              <div class="gc-squad-grid" id="gc-squad-grid">
                ${TEAMS.map((t, idx) => `
                  <div class="gc-squad-card ${idx === 0 ? 'active' : ''}" data-team="${t.id}">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span style="width:14px;height:14px;border-radius:50%;background:${t.hex};display:inline-block;"></span>
                      <span style="font-family:'Orbitron',sans-serif;font-size:13px;font-weight:900;">${t.name}</span>
                    </div>
                    <div style="font-size:11px;color:#94a3b8;margin-top:5px;">Openers: ${t.captain} & ${t.vice} • BAT ${t.bat} / BWL ${t.bowl}</div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- RULES TAB -->
            <div id="gc-pane-rules" class="gc-hidden">
              <div class="gc-card">
                <span class="gc-opt-lbl">Innings Overs</span>
                <div class="gc-pills-row" id="gc-overs-row">
                  <div class="gc-pill" data-overs="1">1 Over</div>
                  <div class="gc-pill active" data-overs="2">2 Overs</div>
                  <div class="gc-pill" data-overs="5">5 Overs</div>
                </div>
                <span class="gc-opt-lbl">Difficulty</span>
                <div class="gc-pills-row" id="gc-diff-row">
                  <div class="gc-pill" data-diff="casual">Casual</div>
                  <div class="gc-pill active" data-diff="pro">Pro</div>
                  <div class="gc-pill" data-diff="legend">Legend</div>
                </div>
                <span class="gc-opt-lbl">Stadium / Venue</span>
                <div class="gc-pills-row" id="gc-venue-row">
                  <div class="gc-pill active" data-venue="gully">Mohalla Gully</div>
                  <div class="gc-pill" data-venue="modi">Narendra Modi Stadium</div>
                </div>
                <span class="gc-opt-lbl">Time of Day Lighting</span>
                <div class="gc-pills-row" id="gc-time-row">
                  <div class="gc-pill active" data-time="afternoon">Afternoon Sun</div>
                  <div class="gc-pill" data-time="morning">Morning Gold</div>
                  <div class="gc-pill" data-time="evening">Evening Lamps</div>
                </div>
                <span class="gc-opt-lbl">Gully Rulebook Toggles</span>
                <div class="gc-pills-row">
                  <div class="gc-pill active" id="gc-tog-onetip">One-Tip One-Hand: ON</div>
                  <div class="gc-pill active" id="gc-tog-overwall">Over Wall = SIX</div>
                  <div class="gc-pill active" id="gc-tog-window">Window Break = OUT</div>
                </div>
              </div>
            </div>

            <!-- CONTROLS TAB -->
            <div id="gc-pane-controls" class="gc-hidden">
              <div class="gc-card" style="font-size:13px;line-height:1.75;color:#cbd5e1;">
                <div style="font-family:'Orbitron',sans-serif;color:#4ade80;font-weight:800;margin-bottom:6px;">CRICKET 24 STYLE CONTROLS</div>
                <div>• <b>Arrow Keys (◀ ▲ ▼ ▶):</b> Physically step/move Batsman across & down the crease!</div>
                <div>• <b>WASD or Drag Minimap Wheel:</b> Steer 360° shot direction toward gaps!</div>
                <div>• <b>SPACE / J / Left-Click:</b> Ground Shot (Drive / Cut / Flick / Sweep)</div>
                <div>• <b>K / Right-Click:</b> Lofted Six / Slog over the walls</div>
                <div>• <b>L:</b> Defensive Block &nbsp;|&nbsp; <b>H:</b> Pull / Helicopter Special</div>
                <div>• <b>SHIFT:</b> Sprint single between wickets</div>
              </div>
            </div>
          </div>

          <!-- Right Sidebar Cards -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="gc-card">
              <div style="font-size:11px;color:#fbbf24;font-weight:800;letter-spacing:1.3px;">DAILY STREET CHALLENGE</div>
              <div style="font-size:15px;font-weight:800;margin-top:4px;">Crack 2 Sixes Over Compound Wall</div>
              <div style="font-size:12px;color:#94a3b8;margin-top:3px;">Keep windows intact — breaking neighbour glass ends your knock!</div>
            </div>
            <div class="gc-card">
              <div style="font-size:11px;color:#38bdf8;font-weight:800;letter-spacing:1.3px;">PITCH & WEATHER REPORT</div>
              <div style="font-size:13px;font-weight:700;margin-top:4px;">16m Tar Asphalt Lane • True Tennis Bounce</div>
              <div style="font-size:12px;color:#94a3b8;margin-top:3px;">Side wall on 1 bounce = <b>4</b> • Direct roof clear = <b>6</b>.</div>
            </div>
          </div>
        </div>

        <div class="gc-home-footer">
          <button class="gc-btn-sec" id="gc-lobby-exit">◀ EXIT TO PLAYSPHERE</button>
          <button class="gc-btn-primary" style="padding:12px 34px;font-size:15px;" id="gc-lobby-start">START MATCH ▶</button>
        </div>
      </div>

      <!-- Result / Innings Break / Pause Modal -->
      <div class="gc-modal-bg gc-hidden" id="gc-res-modal">
        <div class="gc-modal">
          <div id="gc-res-tag" style="font-size:11px;font-weight:800;letter-spacing:2px;color:#4ade80;">INNINGS OVER</div>
          <h2 style="font-family:'Orbitron',sans-serif;font-size:26px;font-weight:900;margin:8px 0;" id="gc-res-title">TARGET: 25 RUNS</h2>
          <p style="font-size:13px;color:#cbd5e1;margin-bottom:18px;" id="gc-res-desc">Get ready to defend your total!</p>
          <div style="display:flex;gap:12px;justify-content:center;">
            <button class="gc-btn-sec" id="gc-res-menu">HOME HUB</button>
            <button class="gc-btn-primary" id="gc-res-next">CONTINUE</button>
          </div>
        </div>
      </div>
    `;
  }

  _runSplashSequence() {
    const splash = document.getElementById('gc-splash');
    const fill = document.getElementById('gc-load-fill');
    const home = document.getElementById('gc-home');
    let pct = 0;
    const iv = setInterval(() => {
      pct = Math.min(100, pct + 14);
      fill.style.width = `${pct}%`;
      if (pct >= 100) {
        clearInterval(iv);
        setTimeout(() => {
          splash.style.opacity = '0';
          setTimeout(() => {
            splash.classList.add('gc-hidden');
            home.classList.remove('gc-hidden');
          }, 320);
        }, 120);
      }
    }, 85);
  }

  _bindEvents() {
    this.elToast = document.getElementById('gc-toast');
    this.elReplay = document.getElementById('gc-replay-badge');
    this.elComm = document.getElementById('gc-comm');
    this.elCursor = document.getElementById('gc-meter-cursor');
    this.elSweet = document.getElementById('gc-sweet-zone');
    this.elBtnRun = document.getElementById('gc-btn-run');
    this.elBtnAct = document.getElementById('gc-btn-action');
    this.elDirCard = document.getElementById('gc-dir-card');
    this.elShotGrid = document.getElementById('gc-shot-grid');
    this.elHud = document.getElementById('gc-hud');
    this.elHome = document.getElementById('gc-home');
    this.elResModal = document.getElementById('gc-res-modal');
    this.wheelCanvas = document.getElementById('gc-minimap-wheel');
    this.wheelCtx = this.wheelCanvas.getContext('2d');
    this.elWheelLabel = document.getElementById('gc-wheel-label');

    // Home Hub Tabs
    document.querySelectorAll('#gc-home-tabs .gc-nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#gc-home-tabs .gc-nav-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        ['play', 'squads', 'rules', 'controls'].forEach(p => {
          document.getElementById('gc-pane-' + p).classList.toggle('gc-hidden', p !== tab.dataset.tab);
        });
      });
    });

    // Mode Selection Cards
    document.querySelectorAll('#gc-mode-grid .gc-mode-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('#gc-mode-grid .gc-mode-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        const m = MODES.find(x => x.id === card.dataset.mode);
        if (m) {
          this.settings.mode = m.id;
          this.settings.overs = m.overs;
          this._refreshFixtureSummary();
        }
      });
    });

    // Squad Cards
    document.querySelectorAll('#gc-squad-grid .gc-squad-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('#gc-squad-grid .gc-squad-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        const team = TEAMS.find(t => t.id === card.dataset.team) || TEAMS[0];
        this.settings.userTeam = team;
        this.settings.oppTeam = TEAMS.find(t => t.id !== team.id) || TEAMS[1];
        this._refreshFixtureSummary();
      });
    });

    // Field Minimap Wheel Pointer Drag
    let draggingWheel = false;
    const pickAngleFromPointer = (clientX, clientY) => {
      const rect = this.wheelCanvas.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = clientX - cx;
      const dy = cy - clientY;
      if (Math.hypot(dx, dy) < 4) return;
      this.h.onAimAngleChange(Math.atan2(dx, dy));
    };
    this.wheelCanvas.addEventListener('pointerdown', (e) => { draggingWheel = true; pickAngleFromPointer(e.clientX, e.clientY); });
    window.addEventListener('pointermove', (e) => { if (draggingWheel) pickAngleFromPointer(e.clientX, e.clientY); });
    window.addEventListener('pointerup', () => { draggingWheel = false; });

    // Rule pills
    document.querySelectorAll('#gc-overs-row .gc-pill').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('#gc-overs-row .gc-pill').forEach(p => p.classList.remove('active'));
        b.classList.add('active');
        this.settings.overs = parseInt(b.dataset.overs, 10) || 2;
        this._refreshFixtureSummary();
      });
    });

    document.querySelectorAll('#gc-diff-row .gc-pill').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('#gc-diff-row .gc-pill').forEach(p => p.classList.remove('active'));
        b.classList.add('active');
        this.settings.diff = b.dataset.diff || 'pro';
        this._refreshFixtureSummary();
      });
    });

    document.querySelectorAll('#gc-time-row .gc-pill').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('#gc-time-row .gc-pill').forEach(p => p.classList.remove('active'));
        b.classList.add('active');
        this.settings.time = b.dataset.time || 'afternoon';
        this.h.onChangeLighting(this.settings.time);
        this._refreshFixtureSummary();
      });
    });

    document.querySelectorAll('#gc-venue-row .gc-pill').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('#gc-venue-row .gc-pill').forEach(p => p.classList.remove('active'));
        b.classList.add('active');
        this.settings.venue = b.dataset.venue || 'gully';
        if (this.h.onChangeVenue) this.h.onChangeVenue(this.settings.venue);
        this._refreshFixtureSummary();
      });
    });

    document.getElementById('gc-tog-onetip').addEventListener('click', (e) => {
      this.settings.oneTipOneHand = !this.settings.oneTipOneHand;
      e.currentTarget.classList.toggle('active', this.settings.oneTipOneHand);
      e.currentTarget.textContent = `One-Tip One-Hand: ${this.settings.oneTipOneHand ? 'ON' : 'OFF'}`;
    });

    document.getElementById('gc-tog-overwall').addEventListener('click', (e) => {
      this.settings.overWallOut = !this.settings.overWallOut;
      e.currentTarget.textContent = this.settings.overWallOut ? 'Over Wall = OUT' : 'Over Wall = SIX';
    });

    document.getElementById('gc-tog-window').addEventListener('click', (e) => {
      this.settings.windowOut = !this.settings.windowOut;
      e.currentTarget.classList.toggle('active', this.settings.windowOut);
      e.currentTarget.textContent = this.settings.windowOut ? 'Window Break = OUT' : 'Window Break = -2';
    });

    const launchMatch = () => {
      this.elHome.classList.add('gc-hidden');
      this.elHud.classList.remove('gc-hidden');
      this.h.onStartMatch(this.settings);
    };
    document.getElementById('gc-lobby-start').addEventListener('click', launchMatch);
    document.getElementById('gc-home-play').addEventListener('click', launchMatch);
    document.getElementById('gc-lobby-exit').addEventListener('click', () => { window.location.href = '/'; });

    document.getElementById('gc-btn-exit').addEventListener('click', () => {
      this.elHud.classList.add('gc-hidden');
      this.elHome.classList.remove('gc-hidden');
      this.h.onMainMenu();
    });
    document.getElementById('gc-btn-sfx').addEventListener('click', (e) => {
      const enabled = this.h.onToggleSfx();
      e.currentTarget.textContent = enabled ? 'SFX: ON' : 'SFX: OFF';
    });
    document.getElementById('gc-btn-pause').addEventListener('click', () => this.h.onTogglePause());
    document.getElementById('gc-btn-action').addEventListener('click', () => this.h.onStrokeCommand('GROUND'));
    document.getElementById('gc-btn-run').addEventListener('click', () => this.h.onRunAction());
    document.getElementById('gc-res-menu').addEventListener('click', () => {
      this.elResModal.classList.add('gc-hidden');
      this.elHud.classList.add('gc-hidden');
      this.elHome.classList.remove('gc-hidden');
      this.h.onMainMenu();
    });
    document.getElementById('gc-res-next').addEventListener('click', () => {
      this.elResModal.classList.add('gc-hidden');
      this.h.onModalNext();
    });
  }

  _refreshFixtureSummary() {
    document.getElementById('gc-matchup-preview').textContent = `${this.settings.userTeam.name} vs ${this.settings.oppTeam.name}`;
    const ovTxt = this.settings.overs >= 50 ? 'Unlimited Practice' : `${this.settings.overs} Over${this.settings.overs > 1 ? 's' : ''}`;
    document.getElementById('gc-fixture-meta').textContent = `${ovTxt} • ${this.settings.diff.toUpperCase()} • ${this.settings.time.toUpperCase()}`;
  }

  renderModeControls(role, activeCommand, activeDeliveryId) {
    if (role === 'BATTING') {
      this.elDirCard.classList.remove('gc-hidden');
      this.elSweet.className = 'gc-sweet-zone';
      this.elBtnAct.textContent = 'SWING (SPACE)';
      document.getElementById('gc-dock-title').textContent = 'SHOT KEYS';
      const keyShots = [
        { cmd: 'DEFENSIVE', kbd: 'L',     label: 'Defend' },
        { cmd: 'GROUND',    kbd: 'SPACE', label: 'Ground' },
        { cmd: 'LOFT',      kbd: 'K',     label: 'Loft 6' },
        { cmd: 'SPECIAL',   kbd: 'H',     label: 'Heli/Pull' }
      ];
      this.elShotGrid.innerHTML = keyShots.map(ks =>
        `<button class="gc-key-pill ${ks.cmd === activeCommand ? 'active' : ''}" data-cmd="${ks.cmd}">
          <span class="gc-kbd">${ks.kbd}</span><span>${ks.label}</span>
        </button>`
      ).join('');
      this.elShotGrid.querySelectorAll('.gc-key-pill').forEach(b => {
        b.addEventListener('click', () => this.h.onStrokeCommand(b.dataset.cmd));
      });
    } else {
      this.elDirCard.classList.add('gc-hidden');
      this.elSweet.className = 'gc-sweet-zone gc-bowl-sweet';
      this.elBtnAct.textContent = 'BOWL (SPACE)';
      document.getElementById('gc-dock-title').textContent = 'DELIVERY';
      this.elShotGrid.innerHTML = Object.values(DELIVERIES).map(del =>
        `<button class="gc-key-pill ${del.id === activeDeliveryId ? 'active' : ''}" data-del="${del.id}">${del.label}</button>`
      ).join('');
      this.elShotGrid.querySelectorAll('.gc-key-pill').forEach(b => {
        b.addEventListener('click', () => {
          this.h.onSelectDelivery(b.dataset.del);
          this.renderModeControls('BOWLING', activeCommand, b.dataset.del);
        });
      });
    }
  }

  drawFieldMinimap(aimAngle, dirLabel, fielders, keeperPos, ballPos) {
    const ctx = this.wheelCtx;
    if (!ctx) return;
    const W = 164, H = 164, cx = W / 2, cy = H / 2, R = 74;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0b1324';
    ctx.beginPath(); ctx.arc(cx, cy, R + 6, 0, Math.PI * 2); ctx.fill();

    const mapX = (wx) => cx + (wx / FIELD.LANE_HALF_X) * (R * 0.62);
    const mapZ = (wz) => cy - ((wz - 3.5) / 20.0) * (R * 0.85);

    ctx.fillStyle = '#1e293b';
    const laneLeft = mapX(-FIELD.LANE_HALF_X);
    const laneRight = mapX(FIELD.LANE_HALF_X);
    ctx.fillRect(laneLeft, 10, laneRight - laneLeft, H - 20);

    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(laneLeft, 10); ctx.lineTo(laneLeft, H - 10);
    ctx.moveTo(laneRight, 10); ctx.lineTo(laneRight, H - 10);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - 8, mapZ(FIELD.BOWLER_Z), 16, mapZ(FIELD.BATSMAN_Z) - mapZ(FIELD.BOWLER_Z));

    if (fielders) {
      ctx.fillStyle = '#fb923c';
      fielders.forEach(f => {
        ctx.beginPath(); ctx.arc(mapX(f.x), mapZ(f.z), 4.0, 0, Math.PI * 2); ctx.fill();
      });
    }
    if (keeperPos) {
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(mapX(keeperPos.x), mapZ(keeperPos.z), 3.4, 0, Math.PI * 2); ctx.fill();
    }

    const batY = mapZ(FIELD.BATSMAN_Z);
    const dirX = Math.sin(aimAngle), dirY = -Math.cos(aimAngle);
    ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
    ctx.beginPath();
    ctx.moveTo(cx, batY);
    ctx.lineTo(cx + Math.sin(aimAngle - 0.16) * 58, batY - Math.cos(aimAngle - 0.16) * 58);
    ctx.lineTo(cx + Math.sin(aimAngle + 0.16) * 58, batY - Math.cos(aimAngle + 0.16) * 58);
    ctx.closePath(); ctx.fill();

    const knobX = cx + dirX * 52, knobY = cy + dirY * 52;
    ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx, batY); ctx.lineTo(knobX, knobY); ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(knobX, knobY, 6.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.stroke();

    if (ballPos) {
      ctx.fillStyle = '#a3e635';
      ctx.beginPath(); ctx.arc(mapX(ballPos.x), mapZ(ballPos.z), 3.0, 0, Math.PI * 2); ctx.fill();
    }

    const deg = Math.round(aimAngle * 57.3);
    this.elWheelLabel.textContent = `AIM: ${dirLabel.toUpperCase()} (${deg >= 0 ? '+' : ''}${deg}°)`;
  }

  showToast(msg, durationMs = 1200) {
    this.elToast.textContent = msg;
    this.elToast.classList.remove('gc-hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.elToast.classList.add('gc-hidden'), durationMs);
  }

  setReplayVisible(vis) {
    this.elReplay.classList.toggle('gc-hidden', !vis);
  }

  updateScoreboard({ innings, role, runs, wickets, legalBalls, oversLimit, target, overPills, commentary, cursorPct, canRun, runningNow, bat1, bat2, bowlerStat }) {
    document.getElementById('gc-inn-tag').textContent = `${innings === 1 ? '1ST' : '2ND'} INNINGS • ${role}`;
    const battingTeam = role === 'BATTING' ? this.settings.userTeam : this.settings.oppTeam;
    const badge = document.getElementById('gc-team-badge');
    badge.textContent = battingTeam.short;
    badge.style.background = battingTeam.hex;

    document.getElementById('gc-score-val').textContent = `${runs} / ${wickets}`;
    const ov = Math.floor(legalBalls / 6), bi = legalBalls % 6;
    const crr = legalBalls > 0 ? (runs / (legalBalls / 6)).toFixed(2) : '0.00';
    const ovStr = oversLimit >= 50 ? `${ov}.${bi} OV (NETS)` : `${ov}.${bi} / ${oversLimit}.0 OV`;
    document.getElementById('gc-overs-val').textContent = `${ovStr} • CRR ${crr}`;
    document.getElementById('gc-target-txt').textContent = target !== null
      ? `TARGET ${target} (NEED ${Math.max(0, target - runs)})`
      : `1ST INNINGS • ${this.settings.mode.toUpperCase()}`;

    if (bat1) document.getElementById('gc-bat1-stat').textContent = `${bat1.name}*  ${bat1.runs} (${bat1.balls})`;
    if (bat2) document.getElementById('gc-bat2-stat').textContent = `${bat2.name}   ${bat2.runs} (${bat2.balls})`;
    if (bowlerStat) document.getElementById('gc-bowler-stat').textContent = `${bowlerStat.name} ${bowlerStat.wkts}-${bowlerStat.runs} (${ov}.${bi})`;

    document.getElementById('gc-rules-txt').textContent =
      `${this.settings.oneTipOneHand ? '1-Tip ON' : '1-Tip OFF'} • ${this.settings.overWallOut ? 'Wall=OUT' : 'Wall=6'}`;

    document.getElementById('gc-over-pills').innerHTML = overPills.map(p => {
      const cls = p === '4' ? 'four' : p === '6' ? 'six' : p === 'W' ? 'out' : (p === 'WD' || p === 'NB') ? 'ext' : '';
      return `<div class="gc-pill-ball ${cls}">${p}</div>`;
    }).join('');

    if (commentary) this.elComm.textContent = commentary;
    this.elCursor.style.left = `${Math.max(2, Math.min(98, cursorPct))}%`;
    this.elBtnRun.classList.toggle('gc-hidden', !canRun);
    if (canRun) this.elBtnRun.textContent = runningNow ? 'SPRINTING...' : 'RUN (SHIFT)';
  }

  showModal(tag, title, desc, nextLabel) {
    document.getElementById('gc-res-tag').textContent = tag;
    document.getElementById('gc-res-title').textContent = title;
    document.getElementById('gc-res-desc').textContent = desc;
    document.getElementById('gc-res-next').textContent = nextLabel;
    this.elResModal.classList.remove('gc-hidden');
  }
}
