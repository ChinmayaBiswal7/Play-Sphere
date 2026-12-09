/* ============================================================================
 * LAGORI: 7 STONES 3D — PRO MAX FPP EDITION (Babylon.js Engine)
 * Mounted inside #root by /rematch/index.html?game=lagori
 * True First-Person View (FPP) with articulated 3D forearm & hands holding Pithu
 * ball & carried stones, crosshair aim/charge throw, trajectory preview, Dodge,
 * authentic scatter-delay + carry-to-circle restack logic, & smart Defender AI.
 * ============================================================================ */
(function () {
  'use strict';

  const root = document.getElementById('root');
  if (!root || typeof BABYLON === 'undefined') {
    console.error('[Lagori3D] Missing #root or BABYLON library');
    return;
  }

  // ---------- Clean HUD + Crosshair + FPP Styles ----------
  const style = document.createElement('style');
  style.textContent = `
    * { box-sizing: border-box; user-select: none; }
    html, body, #root { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #140f0b; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #f8fafc; }
    #lagori-canvas { width: 100%; height: 100%; display: block; outline: none; touch-action: none; cursor: crosshair; }
    .lg-overlay { position: absolute; inset: 0; pointer-events: none; z-index: 10; display: flex; flex-direction: column; justify-content: space-between; padding: 14px 18px; }
    .lg-top-bar { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .lg-card { background: rgba(18, 13, 10, 0.82); backdrop-filter: blur(10px); border: 1px solid rgba(251, 191, 36, 0.28); border-radius: 14px; padding: 10px 16px; box-shadow: 0 10px 28px rgba(0,0,0,0.45); pointer-events: auto; }
    .lg-scoreboard { display: flex; align-items: center; gap: 18px; margin: 0 auto; }
    .lg-team { display: flex; flex-direction: column; align-items: center; min-width: 92px; }
    .lg-team-name { font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; font-weight: 800; }
    .lg-team-score { font-size: 28px; font-weight: 900; line-height: 1.05; }
    .lg-orange { color: #fb923c; }
    .lg-cyan { color: #22d3ee; }
    .lg-center-info { text-align: center; padding: 0 14px; border-left: 1px solid rgba(255,255,255,0.12); border-right: 1px solid rgba(255,255,255,0.12); }
    .lg-round-lbl { font-size: 11px; color: #fbbf24; font-weight: 800; letter-spacing: 1.6px; }
    .lg-phase-lbl { font-size: 14px; font-weight: 800; color: #fff; margin-top: 2px; }
    .lg-stones-dots { display: flex; gap: 5px; justify-content: center; margin-top: 6px; }
    .lg-stone-dot { width: 11px; height: 11px; border-radius: 50%; background: rgba(255,255,255,0.14); border: 1px solid rgba(251,191,36,0.4); transition: all 0.2s; }
    .lg-stone-dot.stacked { background: linear-gradient(135deg, #fbbf24, #d97706); box-shadow: 0 0 8px rgba(251,191,36,0.85); transform: scale(1.1); }
    .lg-actions-row { display: flex; gap: 8px; }
    .lg-icon-btn { background: rgba(18, 13, 10, 0.85); border: 1px solid rgba(255,255,255,0.2); color: #f1f5f9; border-radius: 10px; padding: 8px 12px; font-size: 12px; font-weight: 700; cursor: pointer; pointer-events: auto; transition: all 0.15s; }
    .lg-icon-btn:hover { background: rgba(251, 191, 36, 0.22); border-color: #fbbf24; }
    .lg-banner { align-self: center; margin-top: 8px; background: linear-gradient(90deg, rgba(234,88,12,0.92), rgba(217,119,6,0.92)); color: #fff; padding: 8px 22px; border-radius: 999px; font-weight: 900; letter-spacing: 1px; font-size: 13px; box-shadow: 0 8px 25px rgba(234,88,12,0.45); border: 1px solid rgba(255,255,255,0.3); text-align: center; transition: opacity 0.25s; }
    .lg-crosshair-wrap { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); pointer-events: none; z-index: 15; display: flex; align-items: center; justify-content: center; width: 64px; height: 64px; }
    .lg-crosshair-dot { width: 6px; height: 6px; border-radius: 50%; background: #fde047; box-shadow: 0 0 8px rgba(253,224,71,0.9); }
    .lg-crosshair-ring { position: absolute; inset: 4px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.45); transition: transform 0.08s; }
    .lg-charge-bar-mini { position: absolute; bottom: -10px; width: 54px; height: 6px; background: rgba(0,0,0,0.7); border-radius: 99px; border: 1px solid rgba(255,255,255,0.35); overflow: hidden; }
    .lg-charge-fill-mini { height: 100%; width: 0%; background: linear-gradient(90deg, #4ade80, #fbbf24, #ef4444); }
    .lg-danger-vignette { position: fixed; inset: 0; pointer-events: none; z-index: 12; border: 8px solid rgba(239, 68, 68, 0.72); box-shadow: inset 0 0 90px rgba(239, 68, 68, 0.55); opacity: 0; transition: opacity 0.12s; }
    .lg-bottom-bar { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
    .lg-controls-help { font-size: 12px; line-height: 1.55; color: #cbd5e1; max-width: 360px; }
    .lg-key { display: inline-block; background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.25); border-radius: 5px; padding: 1px 6px; font-size: 11px; font-weight: 800; color: #fde68a; margin: 0 2px; }
    .lg-strike-panel { pointer-events: auto; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 8px; min-width: 340px; }
    .lg-meter-wrap { width: 320px; height: 18px; background: rgba(0,0,0,0.65); border-radius: 999px; border: 2px solid rgba(251,191,36,0.5); position: relative; overflow: hidden; }
    .lg-sweet-spot { position: absolute; top: 0; bottom: 0; left: 66%; width: 22%; background: rgba(34, 197, 94, 0.42); border-left: 2px solid #4ade80; border-right: 2px solid #4ade80; }
    .lg-meter-fill { position: absolute; top: 2px; bottom: 2px; left: 2px; width: 0%; border-radius: 999px; background: linear-gradient(90deg, #38bdf8, #fbbf24, #ef4444); }
    .lg-btn-primary { background: linear-gradient(135deg, #f97316, #ea580c); color: #fff; border: none; border-radius: 12px; padding: 11px 26px; font-size: 15px; font-weight: 900; letter-spacing: 0.8px; cursor: pointer; box-shadow: 0 6px 20px rgba(234,88,12,0.45); pointer-events: auto; }
    .lg-btn-primary:hover { transform: translateY(-1px); filter: brightness(1.08); }
    .lg-btn-secondary { background: rgba(255,255,255,0.1); color: #e2e8f0; border: 1px solid rgba(255,255,255,0.22); border-radius: 12px; padding: 11px 22px; font-size: 14px; font-weight: 700; cursor: pointer; pointer-events: auto; }
    .lg-modal-backdrop { position: absolute; inset: 0; background: rgba(10, 8, 6, 0.78); backdrop-filter: blur(8px); z-index: 30; display: flex; align-items: center; justify-content: center; padding: 20px; pointer-events: auto; }
    .lg-modal { background: linear-gradient(160deg, #1f1712 0%, #120d0a 100%); border: 1px solid rgba(251, 191, 36, 0.4); border-radius: 22px; padding: 28px 32px; max-width: 510px; width: 100%; box-shadow: 0 24px 64px rgba(0,0,0,0.75); text-align: center; }
    .lg-title { font-size: 32px; font-weight: 900; margin: 0 0 6px; background: linear-gradient(90deg, #fbbf24, #fb923c); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .lg-subtitle { font-size: 13px; color: #cbd5e1; margin-bottom: 18px; line-height: 1.5; }
    .lg-opt-group { text-align: left; margin-bottom: 15px; }
    .lg-opt-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1.4px; color: #fbbf24; font-weight: 800; margin-bottom: 7px; display: block; }
    .lg-pills { display: flex; gap: 8px; }
    .lg-pill { flex: 1; padding: 9px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.16); background: rgba(255,255,255,0.05); color: #e2e8f0; font-weight: 700; font-size: 13px; cursor: pointer; text-align: center; }
    .lg-pill.active { background: rgba(249, 115, 22, 0.25); border-color: #fb923c; color: #fff; }
    .lg-splash { position: absolute; inset: 0; z-index: 50; background: radial-gradient(circle at 50% 35%, #2b180e 0%, #100906 80%); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; text-align: center; transition: opacity 0.4s; }
    .lg-splash-crest { width: 92px; height: 92px; border-radius: 26px; background: linear-gradient(135deg, #f97316, #fbbf24); display: flex; align-items: center; justify-content: center; font-size: 46px; box-shadow: 0 0 48px rgba(249, 115, 22, 0.45); margin-bottom: 18px; }
    .lg-load-track { width: 340px; max-width: 85vw; height: 8px; background: rgba(255,255,255,0.12); border-radius: 999px; overflow: hidden; margin-top: 20px; border: 1px solid rgba(251,191,36,0.3); }
    .lg-load-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #f97316, #fbbf24); transition: width 0.1s linear; }
    .lg-home { position: absolute; inset: 0; z-index: 30; background: linear-gradient(135deg, rgba(16,10,7,0.86) 0%, rgba(30,18,10,0.58) 55%, rgba(16,10,7,0.9) 100%); backdrop-filter: blur(5px); display: flex; flex-direction: column; justify-content: space-between; padding: 18px 26px; pointer-events: auto; }
    .lg-home-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 1px solid rgba(251,191,36,0.2); padding-bottom: 12px; }
    .lg-home-tabs { display: flex; gap: 8px; }
    .lg-nav-tab { padding: 8px 16px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.05); color: #cbd5e1; font-family: 'Orbitron', sans-serif; font-size: 12px; font-weight: 800; cursor: pointer; }
    .lg-nav-tab.active { background: rgba(249, 115, 22, 0.25); border-color: #fb923c; color: #fff; }
    .lg-home-body { flex: 1; display: grid; grid-template-columns: 1.5fr 1fr; gap: 20px; padding: 18px 0; overflow-y: auto; align-items: start; }
    .lg-mode-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .lg-mode-card { background: rgba(24, 16, 12, 0.86); border: 1.5px solid rgba(255,255,255,0.14); border-radius: 16px; padding: 16px 18px; cursor: pointer; text-align: left; position: relative; transition: all 0.15s; }
    .lg-mode-card:hover { border-color: #fbbf24; transform: translateY(-2px); }
    .lg-mode-card.active { border-color: #fb923c; background: linear-gradient(145deg, rgba(234,88,12,0.25), rgba(18,12,9,0.92)); box-shadow: 0 0 24px rgba(249,115,22,0.24); }
    .lg-mode-badge { position: absolute; top: 12px; right: 12px; font-size: 10px; font-weight: 900; padding: 2px 8px; border-radius: 999px; background: rgba(251,191,36,0.22); color: #fbbf24; border: 1px solid rgba(251,191,36,0.4); }
    .lg-home-footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(251,191,36,0.2); padding-top: 12px; }
    .lg-hidden { display: none !important; }
    .lg-stamina-bar { width: 140px; height: 8px; background: rgba(255,255,255,0.14); border-radius: 99px; overflow: hidden; margin-top: 6px; }
    .lg-stamina-fill { height: 100%; width: 100%; background: linear-gradient(90deg, #22d3ee, #38bdf8); }
  `;
  document.head.appendChild(style);

  // ---------- DOM Mounting ----------
  root.innerHTML = `
    <canvas id="lagori-canvas"></canvas>
    <div class="lg-danger-vignette" id="lg-danger-vignette"></div>

    <div class="lg-crosshair-wrap lg-hidden" id="lg-crosshair">
      <div class="lg-crosshair-ring" id="lg-ch-ring"></div>
      <div class="lg-crosshair-dot"></div>
      <div class="lg-charge-bar-mini lg-hidden" id="lg-ch-charge-wrap">
        <div class="lg-charge-fill-mini" id="lg-ch-charge-fill"></div>
      </div>
    </div>

    <div class="lg-overlay">
      <div class="lg-top-bar">
        <div class="lg-card" style="min-width:180px;">
          <div style="font-size:11px;color:#fbbf24;font-weight:800;letter-spacing:1.2px;" id="lg-role-tag">ROLE: SEEKERS (FPP)</div>
          <div style="font-size:13px;font-weight:700;margin-top:2px;" id="lg-substatus">Throws Left: 3</div>
          <div class="lg-stamina-bar"><div class="lg-stamina-fill" id="lg-stamina-fill"></div></div>
        </div>

        <div class="lg-card lg-scoreboard">
          <div class="lg-team">
            <span class="lg-team-name lg-orange">SEEKERS</span>
            <span class="lg-team-score lg-orange" id="lg-score-seekers">0</span>
          </div>
          <div class="lg-center-info">
            <div class="lg-round-lbl" id="lg-round-lbl">ROUND 1 OF 3</div>
            <div class="lg-phase-lbl" id="lg-phase-lbl">FPP STRIKE TOWER</div>
            <div class="lg-stones-dots" id="lg-stones-dots"></div>
          </div>
          <div class="lg-team">
            <span class="lg-team-name lg-cyan">DEFENDERS</span>
            <span class="lg-team-score lg-cyan" id="lg-score-defenders">0</span>
          </div>
        </div>

        <div class="lg-actions-row">
          <button class="lg-icon-btn" id="lg-btn-cam">VIEW: FPP (V)</button>
          <button class="lg-icon-btn" id="lg-btn-sfx">SFX: ON</button>
          <button class="lg-icon-btn" id="lg-btn-pause">PAUSE</button>
          <button class="lg-icon-btn" id="lg-btn-exit">EXIT</button>
        </div>
      </div>

      <div class="lg-banner" id="lg-banner">FIRST-PERSON VIEW: AIM YOUR CROSSHAIR AT THE 7 STONES & HOLD/PRESS CLICK OR SPACE TO THROW!</div>

      <div class="lg-bottom-bar">
        <div class="lg-card lg-controls-help" id="lg-controls-help">
          <b>LOOK:</b> Drag Mouse or <span class="lg-key">◀</span><span class="lg-key">▶</span> &nbsp;|&nbsp; <b>THROW:</b> Hold <span class="lg-key">CLICK</span>/<span class="lg-key">SPACE</span><br/>
          <b>MOVE:</b> <span class="lg-key">WASD</span> &nbsp;|&nbsp; <b>SPRINT:</b> <span class="lg-key">SHIFT</span> &nbsp;|&nbsp; <b>DODGE:</b> <span class="lg-key">SPACE</span>
        </div>

        <div class="lg-card lg-strike-panel" id="lg-strike-panel">
          <div style="display:flex;align-items:center;justify-content:space-between;width:100%;font-size:12px;font-weight:800;">
            <span style="color:#fbbf24;">FPP THROW POWER (HOLD & RELEASE)</span>
            <span id="lg-aim-deg" style="color:#cbd5e1;">AIM: CENTER</span>
          </div>
          <div class="lg-meter-wrap">
            <div class="lg-sweet-spot"></div>
            <div class="lg-meter-fill" id="lg-meter-fill"></div>
          </div>
          <div style="display:flex;gap:10px;width:100%;justify-content:center;">
            <button class="lg-icon-btn" id="lg-aim-left">◀ TURN LEFT</button>
            <button class="lg-btn-primary" id="lg-btn-throw" style="padding:9px 22px;font-size:14px;">THROW PITHU BALL</button>
            <button class="lg-icon-btn" id="lg-aim-right">TURN RIGHT ▶</button>
          </div>
        </div>

        <div class="lg-card lg-controls-help" style="text-align:right;min-width:225px;" id="lg-action-status">
          <div style="font-size:11px;color:#fbbf24;font-weight:800;letter-spacing:1.2px;">LIVE OBJECTIVE</div>
          <div id="lg-objective-text" style="font-size:13px;font-weight:700;color:#fff;margin-top:3px;">Shatter all 7 stones!</div>
        </div>
      </div>
    </div>

    <!-- 1. AAA Splash Loading Screen -->
    <div class="lg-splash" id="lg-splash">
      <div class="lg-splash-crest">🪨</div>
      <h1 class="lg-title" style="font-family:'Orbitron',sans-serif;font-size:36px;">LAGORI: 7 STONES FPP</h1>
      <div style="font-size:13px;letter-spacing:2px;color:#cbd5e1;font-weight:800;">GOLDEN HOUR MOHALLA COURTYARD • BABYLON 3D</div>
      <div class="lg-load-track"><div class="lg-load-fill" id="lg-load-fill"></div></div>
      <div style="font-size:12px;color:#fde68a;margin-top:14px;">Preparing sculpted terracotta stones, Pithu ball physics & FPP courtyard...</div>
    </div>

    <!-- 2. AAA Multi-Tab Esports Home Hub (Cricket 24 / Football Style) -->
    <div class="lg-home lg-hidden" id="lg-lobby-modal">
      <div class="lg-home-header">
        <div>
          <div style="font-family:'Orbitron',sans-serif;font-size:22px;font-weight:900;background:linear-gradient(90deg,#fbbf24,#fb923c);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">LAGORI: 7 STONES FPP</div>
          <div style="font-size:11px;color:#cbd5e1;font-weight:700;">FIRST-PERSON STREET CHAMPIONSHIP</div>
        </div>
        <div class="lg-home-tabs" id="lg-home-tabs">
          <button class="lg-nav-tab active" data-tab="modes">MODES</button>
          <button class="lg-nav-tab" data-tab="settings">SETTINGS</button>
          <button class="lg-nav-tab" data-tab="controls">CONTROLS</button>
        </div>
        <div class="lg-card" style="padding:6px 12px;font-size:12px;font-weight:800;">
          🏆 MOHALLA RANK: <span style="color:#fbbf24;">COURTYARD PRO</span>
        </div>
      </div>

      <div class="lg-home-body">
        <div>
          <!-- MODES TAB -->
          <div id="lg-pane-modes">
            <div class="lg-mode-grid" id="lg-mode-grid">
              <div class="lg-mode-card active" data-rounds="3" data-startrole="SEEKERS">
                <span class="lg-mode-badge">CLASSIC</span>
                <div style="font-family:'Orbitron',sans-serif;font-size:16px;font-weight:900;color:#fff;margin-bottom:4px;">MOHALLA CUP (BO3)</div>
                <div style="font-size:12px;color:#cbd5e1;">Full alternating Seekers & Defenders rounds in First-Person View.</div>
              </div>
              <div class="lg-mode-card" data-rounds="5" data-startrole="SEEKERS">
                <span class="lg-mode-badge">TOURNAMENT</span>
                <div style="font-family:'Orbitron',sans-serif;font-size:16px;font-weight:900;color:#fff;margin-bottom:4px;">GRAND SERIES (BO5)</div>
                <div style="font-size:12px;color:#cbd5e1;">Extended 5-round courtyard showdown with ruthless AI defenders.</div>
              </div>
              <div class="lg-mode-card" data-rounds="1" data-startrole="DEFENDERS">
                <span class="lg-mode-badge">DEFENSE</span>
                <div style="font-family:'Orbitron',sans-serif;font-size:16px;font-weight:900;color:#fff;margin-bottom:4px;">DEFENDER BLITZ</div>
                <div style="font-size:12px;color:#cbd5e1;">Start directly as Defender! Intercept the Pithu ball & tag Seekers out.</div>
              </div>
              <div class="lg-mode-card" data-rounds="1" data-startrole="SEEKERS">
                <span class="lg-mode-badge">SUDDEN DEATH</span>
                <div style="font-family:'Orbitron',sans-serif;font-size:16px;font-weight:900;color:#fff;margin-bottom:4px;">ONE-SHOT BLITZ</div>
                <div style="font-size:12px;color:#cbd5e1;">1-round winner-take-all courtyard duel.</div>
              </div>
            </div>

            <div class="lg-card" style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-size:11px;color:#fbbf24;font-weight:800;letter-spacing:1.2px;">SELECTED MATCHUP</div>
                <div style="font-size:16px;font-weight:900;margin-top:2px;">ORANGE SEEKERS vs CYAN DEFENDERS</div>
                <div style="font-size:12px;color:#cbd5e1;" id="lg-fixture-meta">Best of 3 • Pro AI • First-Person View</div>
              </div>
              <button class="lg-btn-primary" id="lg-lobby-play">PLAY IN FPP ▶</button>
            </div>
          </div>

          <!-- SETTINGS TAB -->
          <div id="lg-pane-settings" class="lg-hidden">
            <div class="lg-card">
              <div class="lg-opt-group">
                <span class="lg-opt-label">Match Format</span>
                <div class="lg-pills" id="lg-rounds-pills">
                  <div class="lg-pill" data-rounds="1">1 Round Blitz</div>
                  <div class="lg-pill active" data-rounds="3">Best of 3</div>
                  <div class="lg-pill" data-rounds="5">Best of 5</div>
                </div>
              </div>
              <div class="lg-opt-group">
                <span class="lg-opt-label">AI Difficulty</span>
                <div class="lg-pills" id="lg-diff-pills">
                  <div class="lg-pill" data-diff="casual">Casual</div>
                  <div class="lg-pill active" data-diff="pro">Pro</div>
                  <div class="lg-pill" data-diff="champion">Champion</div>
                </div>
              </div>
            </div>
          </div>

          <!-- CONTROLS TAB -->
          <div id="lg-pane-controls" class="lg-hidden">
            <div class="lg-card" style="font-size:13px;line-height:1.75;color:#cbd5e1;">
              <div style="font-family:'Orbitron',sans-serif;color:#fbbf24;font-weight:800;margin-bottom:6px;">FIRST-PERSON CONTROLS</div>
              <div>• <b>Move Mouse:</b> Steer FPP Crosshair & POV Camera smoothly!</div>
              <div>• <b>Hold RIGHT-CLICK:</b> Aim Zoom + Reveal Throw Trajectory Arc!</div>
              <div>• <b>LEFT-CLICK or SPACE (in Green Timing Zone):</b> Throw Pithu Ball!</div>
              <div>• <b>WASD + SHIFT:</b> Run & Sprint for loose stones & center ring</div>
              <div>• <b>SPACE (while running):</b> Dodge Dash vs Defender throws</div>
              <div>• <b>Q (when Defending):</b> Call teammate pass into your hand</div>
            </div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="lg-card">
            <div style="font-size:11px;color:#fbbf24;font-weight:800;letter-spacing:1.3px;">DAILY COURTYARD CHALLENGE</div>
            <div style="font-size:15px;font-weight:800;margin-top:4px;">First-Ball Laser Strike</div>
            <div style="font-size:12px;color:#cbd5e1;margin-top:3px;">Shatter all 7 terracotta stones on your very first Pithu throw!</div>
          </div>
          <div class="lg-card">
            <div style="font-size:11px;color:#22d3ee;font-weight:800;letter-spacing:1.3px;">OFFICIAL LAGORI RULES</div>
            <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Scatter all 7 stones, carry them one-by-one into the gold circle, and shout <b>LAGORI!</b> before a Defender tags you!</div>
          </div>
        </div>
      </div>

      <div class="lg-home-footer">
        <button class="lg-btn-secondary" id="lg-lobby-back">◀ EXIT TO PLAYSPHERE</button>
        <button class="lg-btn-primary" id="lg-home-play2">ENTER COURTYARD (FPP) ▶</button>
      </div>
    </div>

    <!-- End / Pause Modal -->
    <div class="lg-modal-backdrop lg-hidden" id="lg-result-modal">
      <div class="lg-modal">
        <div id="lg-res-tag" style="font-size:12px;font-weight:800;letter-spacing:2px;color:#fbbf24;">HALF-TURN COMPLETE</div>
        <h2 class="lg-title" id="lg-res-title" style="font-size:28px;margin-top:6px;">LAGORI!</h2>
        <p class="lg-subtitle" id="lg-res-desc">Seekers restacked all 7 stones!</p>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:18px;">
          <button class="lg-btn-secondary" id="lg-res-menu">MAIN MENU</button>
          <button class="lg-btn-primary" id="lg-res-next">NEXT TURN</button>
        </div>
      </div>
    </div>
  `;

  // ---------- WebAudio Procedural SFX ----------
  class SoundEngine {
    constructor() { this.enabled = true; this.ctx = null; }
    _ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    playTone(freq, dur, type = 'sine', vol = 0.2, slide = 1) {
      const ctx = this._ensure();
      if (!ctx) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), ctx.currentTime + dur);
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    }
    whoosh() { this.playTone(360, 0.16, 'triangle', 0.16, 0.35); }
    bounce() { this.playTone(170, 0.11, 'sine', 0.2, 0.55); }
    shatter() { [220, 310, 460, 145].forEach((f, i) => setTimeout(() => this.playTone(f, 0.22, 'sawtooth', 0.16, 0.45), i * 28)); }
    stackClink(index) { this.playTone(430 + index * 65, 0.14, 'triangle', 0.22, 1.05); }
    pickupStone() { this.playTone(320, 0.10, 'triangle', 0.18, 1.25); }
    tagHit() { this.playTone(130, 0.26, 'square', 0.24, 0.4); }
    dodge() { this.playTone(540, 0.12, 'sine', 0.14, 1.35); }
    lagoriWin() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.playTone(f, 0.28, 'triangle', 0.22, 1), i * 95)); }
  }
  const sfx = new SoundEngine();

  // ---------- PlaySphere Phone Controller Socket.IO + Haptics Bridge ----------
  let lgSocket = null;
  const lgPhone = { moveX: 0, moveZ: 0, sprint: false, lastTel: 0 };
  const activeRoom = new URLSearchParams(window.location.search).get('room') || sessionStorage.getItem('activeRoomCode') || '';

  function emitLagoriHaptic(pattern) {
    if (lgSocket && activeRoom) {
      lgSocket.emit('trigger-vibration', { pattern });
    }
  }

  if (typeof window.io === 'function' && activeRoom) {
    try {
      lgSocket = window.io();
      lgSocket.on('connect', () => {
        lgSocket.emit('join-room-pc', { roomCode: activeRoom });
        lgSocket.emit('layout-change', { layout: 'lagori' });
      });
      lgSocket.on('phone-connected', () => {
        if (lgSocket) lgSocket.emit('layout-change', { layout: 'lagori' });
      });
      lgSocket.on('controller-input', (data) => {
        if (!data) return;
        const p = data.type === 'lagori-input' ? (data.payload || data) : data;
        if (p.moveX !== undefined) lgPhone.moveX = p.moveX;
        if (p.moveZ !== undefined) lgPhone.moveZ = p.moveZ;
        if (p.sprint !== undefined) lgPhone.sprint = !!p.sprint;
        if (p.lookDx !== undefined || p.lookDy !== undefined) {
          state.userYaw += (p.lookDx || 0) * 0.0045;
          state.userPitch = Math.max(-0.55, Math.min(0.65, state.userPitch + (p.lookDy || 0) * 0.004));
        }
        if (p.aimHold !== undefined) state.isAiming = !!p.aimHold;
        if (p.throwBall) {
          const u = getUserEntity();
          if ((state.mode === 'STRIKE' && state.userRole === 'SEEKERS' && ball.holder === u) ||
              (state.mode === 'DEFEND_CATCH' && state.userRole === 'DEFENDERS' && ball.holder === u)) {
            releaseUserFPPThrow(state.powerVal);
          }
        }
        if (p.dodgeOrPass) {
          if (state.mode === 'SCATTER_REBUILD' && state.userRole === 'SEEKERS') triggerUserDodge();
          else if (state.mode === 'DEFEND_CATCH' && state.userRole === 'DEFENDERS') callTeammatePassToUser();
        }
        if (p.toggleCam) {
          state.camMode = state.camMode === 'FPP' ? 'TACTICAL' : 'FPP';
          document.getElementById('lg-btn-cam').textContent = `VIEW: ${state.camMode} (V)`;
        }
        if (p.pause) togglePause();
      });
    } catch (e) {}
  }

  // ---------- Babylon.js Scene ----------
  const canvas = document.getElementById('lagori-canvas');
  const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, antialias: true });
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.16, 0.11, 0.08, 1);
  scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
  scene.fogColor = new BABYLON.Color3(0.75, 0.50, 0.32);
  scene.fogDensity = 0.0055;

  const hemiLight = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
  hemiLight.intensity = 0.78;
  hemiLight.diffuse = new BABYLON.Color3(1.0, 0.94, 0.84);
  hemiLight.groundColor = new BABYLON.Color3(0.32, 0.22, 0.15);

  const sunLight = new BABYLON.DirectionalLight('sun', new BABYLON.Vector3(-0.55, -0.82, 0.42), scene);
  sunLight.position = new BABYLON.Vector3(24, 34, -18);
  sunLight.intensity = 1.45;
  sunLight.diffuse = new BABYLON.Color3(1.0, 0.86, 0.66);

  const shadowGen = new BABYLON.ShadowGenerator(1024, sunLight);
  shadowGen.useBlurExponentialShadowMap = true;
  shadowGen.blurKernel = 12;

  const glow = new BABYLON.GlowLayer('glow', scene, { blurKernelSize: 28 });
  glow.intensity = 0.6;

  // Dual Cameras: FPP Primary Camera + Lobby/Tactical Camera
  const fppCamera = new BABYLON.UniversalCamera('fppCam', new BABYLON.Vector3(0, 1.68, -11.2), scene);
  fppCamera.minZ = 0.08;
  fppCamera.fov = 1.05;
  scene.activeCamera = fppCamera;

  const tacCamera = new BABYLON.ArcRotateCamera('tacCam', -Math.PI / 2, 0.95, 25, new BABYLON.Vector3(0, 1, 0), scene);

  // ---------- Detailed FPP First-Person Hands & Arm Viewmodel ----------
  const fppRig = new BABYLON.TransformNode('fppRig', scene);
  fppRig.parent = fppCamera;

  const skinMat = new BABYLON.StandardMaterial('fppSkin', scene);
  skinMat.diffuseColor = new BABYLON.Color3(0.78, 0.56, 0.42);
  const sleeveMat = new BABYLON.StandardMaterial('fppSleeve', scene);
  sleeveMat.diffuseColor = BABYLON.Color3.FromHexString('#f97316');

  // Right Throwing Arm & Hand
  const rightArmPivot = new BABYLON.TransformNode('rightArmPivot', scene);
  rightArmPivot.parent = fppRig;
  rightArmPivot.position.set(0.32, -0.26, 0.42);

  const rSleeve = BABYLON.MeshBuilder.CreateCylinder('rSleeve', { diameterTop: 0.095, diameterBottom: 0.115, height: 0.26 }, scene);
  rSleeve.rotation.x = Math.PI / 2.2;
  rSleeve.position.set(0, -0.02, 0.04);
  rSleeve.material = sleeveMat;
  rSleeve.parent = rightArmPivot;

  const rForearm = BABYLON.MeshBuilder.CreateCylinder('rForearm', { diameterTop: 0.075, diameterBottom: 0.092, height: 0.24 }, scene);
  rForearm.rotation.x = Math.PI / 2.3;
  rForearm.position.set(-0.02, 0.03, 0.20);
  rForearm.material = skinMat;
  rForearm.parent = rightArmPivot;

  const rPalm = BABYLON.MeshBuilder.CreateBox('rPalm', { width: 0.095, height: 0.06, depth: 0.10 }, scene);
  rPalm.position.set(-0.03, 0.07, 0.33);
  rPalm.material = skinMat;
  rPalm.parent = rightArmPivot;

  // Articulated Fingers + Thumb on Right Hand
  const rThumb = BABYLON.MeshBuilder.CreateBox('rThumb', { width: 0.03, height: 0.055, depth: 0.035 }, scene);
  rThumb.position.set(-0.075, 0.095, 0.34);
  rThumb.rotation.z = 0.45;
  rThumb.material = skinMat;
  rThumb.parent = rightArmPivot;

  for (let fi = 0; fi < 4; fi++) {
    const f = BABYLON.MeshBuilder.CreateBox('rf' + fi, { width: 0.02, height: 0.055, depth: 0.025 }, scene);
    f.position.set(-0.06 + fi * 0.024, 0.085, 0.39);
    f.rotation.x = 0.55;
    f.material = skinMat;
    f.parent = rightArmPivot;
  }

  // Held Red Pithu Ball Inside Right Hand
  const fppHeldBall = BABYLON.MeshBuilder.CreateSphere('fppBall', { diameter: 0.14 }, scene);
  const fppBallMat = new BABYLON.StandardMaterial('fppBMat', scene);
  fppBallMat.diffuseColor = new BABYLON.Color3(0.95, 0.15, 0.22);
  fppBallMat.emissiveColor = new BABYLON.Color3(0.32, 0.04, 0.06);
  fppHeldBall.material = fppBallMat;
  fppHeldBall.position.set(-0.03, 0.11, 0.36);
  fppHeldBall.parent = rightArmPivot;

  // Left Carrying Arm & Hand (Lifts when carrying a Lagori Stone!)
  const leftArmPivot = new BABYLON.TransformNode('leftArmPivot', scene);
  leftArmPivot.parent = fppRig;
  leftArmPivot.position.set(-0.34, -0.32, 0.44);

  const lForearm = BABYLON.MeshBuilder.CreateCylinder('lForearm', { diameterTop: 0.075, diameterBottom: 0.095, height: 0.26 }, scene);
  lForearm.rotation.x = Math.PI / 2.2;
  lForearm.position.set(0.03, 0.04, 0.22);
  lForearm.material = skinMat;
  lForearm.parent = leftArmPivot;

  const lPalm = BABYLON.MeshBuilder.CreateBox('lPalm', { width: 0.10, height: 0.055, depth: 0.10 }, scene);
  lPalm.position.set(0.04, 0.07, 0.34);
  lPalm.material = skinMat;
  lPalm.parent = leftArmPivot;

  const fppCarriedStone = BABYLON.MeshBuilder.CreateCylinder('fppStone', { diameterTop: 0.20, diameterBottom: 0.23, height: 0.075, tessellation: 16 }, scene);
  const csMat = new BABYLON.StandardMaterial('csMat', scene);
  csMat.diffuseColor = new BABYLON.Color3(0.86, 0.38, 0.12);
  csMat.emissiveColor = new BABYLON.Color3(0.28, 0.12, 0.02);
  fppCarriedStone.material = csMat;
  fppCarriedStone.position.set(0.04, 0.115, 0.36);
  fppCarriedStone.parent = leftArmPivot;
  fppCarriedStone.setEnabled(false);

  // ---------- Sandstone & Chalk Courtyard ----------
  function makeSandstoneTexture() {
    const dt = new BABYLON.DynamicTexture('sandstone', 512, scene, true);
    const ctx = dt.getContext();
    ctx.fillStyle = '#c89b6b';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        const shade = 184 + Math.floor(Math.random() * 28);
        ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.76)}, ${Math.floor(shade * 0.52)})`;
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    dt.update();
    dt.uScale = 8;
    dt.vScale = 8;
    return dt;
  }

  function makeChalkGroundOverlay() {
    const dt = new BABYLON.DynamicTexture('chalk', 1024, scene, true);
    const ctx = dt.getContext();
    ctx.clearRect(0, 0, 1024, 1024);
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.88)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(512, 512, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 240, 210, 0.52)';
    ctx.lineWidth = 8;
    ctx.strokeRect(110, 110, 804, 804);

    const creaseY = 512 + (11 / 20) * 512;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(312, creaseY);
    ctx.lineTo(712, creaseY);
    ctx.stroke();

    dt.hasAlpha = true;
    dt.update();
    return dt;
  }

  const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 42, height: 42 }, scene);
  const gMat = new BABYLON.StandardMaterial('gMat', scene);
  gMat.diffuseTexture = makeSandstoneTexture();
  gMat.specularColor = new BABYLON.Color3(0.12, 0.1, 0.08);
  ground.material = gMat;
  ground.receiveShadows = true;

  const chalkPlane = BABYLON.MeshBuilder.CreateGround('chalk', { width: 40, height: 40 }, scene);
  chalkPlane.position.y = 0.015;
  const cMat = new BABYLON.StandardMaterial('cMat', scene);
  cMat.diffuseTexture = makeChalkGroundOverlay();
  cMat.diffuseTexture.hasAlpha = true;
  cMat.useAlphaFromDiffuseTexture = true;
  cMat.emissiveColor = new BABYLON.Color3(0.55, 0.52, 0.45);
  cMat.specularColor = BABYLON.Color3.Black();
  chalkPlane.material = cMat;

  const centerRing = BABYLON.MeshBuilder.CreateTorus('centerRing', { diameter: 3.7, thickness: 0.10, tessellation: 42 }, scene);
  centerRing.position.y = 0.04;
  const ringMat = new BABYLON.StandardMaterial('ringMat', scene);
  ringMat.emissiveColor = new BABYLON.Color3(0.98, 0.72, 0.18);
  centerRing.material = ringMat;

  // Mohalla Terrace Courtyard Houses & Walls
  const wallMat = new BABYLON.StandardMaterial('wallMat', scene);
  wallMat.diffuseColor = new BABYLON.Color3(0.76, 0.42, 0.28);
  const housePalette = [
    new BABYLON.Color3(0.88, 0.58, 0.34),
    new BABYLON.Color3(0.32, 0.62, 0.74),
    new BABYLON.Color3(0.82, 0.44, 0.46),
    new BABYLON.Color3(0.86, 0.76, 0.40)
  ];

  (function buildCourtyard() {
    const H = 17.5;
    [
      { x: 0, z: H, w: 36, d: 0.8 },
      { x: 0, z: -H, w: 36, d: 0.8 },
      { x: H, z: 0, w: 0.8, d: 36 },
      { x: -H, z: 0, w: 0.8, d: 36 }
    ].forEach((b, idx) => {
      const w = BABYLON.MeshBuilder.CreateBox('bw' + idx, { width: b.w, height: 1.5, depth: b.d }, scene);
      w.position.set(b.x, 0.75, b.z);
      w.material = wallMat;
      w.receiveShadows = true;
    });

    [
      { x: -21, z: -12, w: 7, h: 9, d: 9 },
      { x: -21, z: 0, w: 7, h: 11, d: 10 },
      { x: -21, z: 12, w: 7, h: 8, d: 9 },
      { x: 21, z: -11, w: 7, h: 10, d: 9 },
      { x: 21, z: 1, w: 7, h: 8.5, d: 9 },
      { x: 21, z: 12, w: 7, h: 12, d: 10 },
      { x: -10, z: 22, w: 10, h: 10, d: 7 },
      { x: 2, z: 22, w: 11, h: 12.5, d: 7 },
      { x: 14, z: 22, w: 9, h: 9, d: 7 }
    ].forEach((hc, idx) => {
      const hMesh = BABYLON.MeshBuilder.CreateBox('house' + idx, { width: hc.w, height: hc.h, depth: hc.d }, scene);
      hMesh.position.set(hc.x, hc.h / 2, hc.z);
      const hm = new BABYLON.StandardMaterial('hm' + idx, scene);
      hm.diffuseColor = housePalette[idx % housePalette.length];
      hMesh.material = hm;
      shadowGen.addShadowCaster(hMesh);
    });

    const bulbColors = [new BABYLON.Color3(1, 0.8, 0.25), new BABYLON.Color3(1, 0.45, 0.2), new BABYLON.Color3(0.3, 0.9, 1)];
    for (let i = -3; i <= 3; i++) {
      const bulb = BABYLON.MeshBuilder.CreateSphere('bulb' + i, { diameter: 0.30 }, scene);
      bulb.position.set(i * 4.5, 8.2 - Math.cos(i * 0.35) * 0.6, 15.5);
      const bm = new BABYLON.StandardMaterial('bm' + i, scene);
      bm.emissiveColor = bulbColors[Math.abs(i) % bulbColors.length];
      bulb.material = bm;
    }
  })();

  // ---------- 7 Lagori Stones + Beacon Highlight Rings ----------
  const STONE_COUNT = 7;
  const STONE_HEIGHT = 0.25;
  const stonePalette = ['#c2410c', '#ea580c', '#d97706', '#ca8a04', '#b45309', '#dc2626', '#fbbf24'];
  const stones = [];

  for (let i = 0; i < STONE_COUNT; i++) {
    const rB = 0.74 - i * 0.055;
    const rT = rB * 0.88;
    const mesh = BABYLON.MeshBuilder.CreateCylinder('stone' + i, { diameterTop: rT * 2, diameterBottom: rB * 2, height: STONE_HEIGHT, tessellation: 18 }, scene);
    const sm = new BABYLON.StandardMaterial('smat' + i, scene);
    sm.diffuseColor = BABYLON.Color3.FromHexString(stonePalette[i]);
    sm.emissiveColor = BABYLON.Color3.FromHexString(stonePalette[i]).scale(0.18);
    mesh.material = sm;
    shadowGen.addShadowCaster(mesh);

    const beacon = BABYLON.MeshBuilder.CreateTorus('sbeacon' + i, { diameter: 1.45, thickness: 0.05, tessellation: 20 }, scene);
    beacon.position.y = 0.05;
    const bkm = new BABYLON.StandardMaterial('bkmat' + i, scene);
    bkm.emissiveColor = new BABYLON.Color3(1.0, 0.82, 0.15);
    beacon.material = bkm;
    beacon.setEnabled(false);

    stones.push({
      id: i, mesh, beacon,
      stacked: true, carriedBy: null, pickableDelay: 0,
      x: 0, y: STONE_HEIGHT / 2 + i * STONE_HEIGHT, z: 0,
      vx: 0, vy: 0, vz: 0
    });
  }

  function resetStonesStacked() {
    stones.forEach((s, i) => {
      s.stacked = true;
      s.carriedBy = null;
      s.pickableDelay = 0;
      s.x = 0; s.z = 0;
      s.y = STONE_HEIGHT / 2 + i * STONE_HEIGHT;
      s.vx = s.vy = s.vz = 0;
      s.mesh.position.set(s.x, s.y, s.z);
      s.mesh.rotation.set(0, 0, 0);
      s.mesh.setEnabled(true);
      s.beacon.setEnabled(false);
    });
  }

  // ---------- World Pithu Ball & Trajectory Arc Dots ----------
  const ballMesh = BABYLON.MeshBuilder.CreateSphere('pithuBall', { diameter: 0.42, segments: 20 }, scene);
  const ballMat = new BABYLON.StandardMaterial('ballMat', scene);
  ballMat.diffuseColor = new BABYLON.Color3(0.95, 0.15, 0.22);
  ballMat.emissiveColor = new BABYLON.Color3(0.42, 0.06, 0.08);
  ballMesh.material = ballMat;
  shadowGen.addShadowCaster(ballMesh);

  const ball = {
    mesh: ballMesh,
    x: 0, y: 1.2, z: -11,
    vx: 0, vy: 0, vz: 0,
    state: 'HELD', // 'HELD' | 'FLYING' | 'GROUND'
    holder: null,
    throwKind: 'STRIKE', // 'STRIKE' | 'PASS' | 'TAG'
    throwAge: 0
  };

  const aimDots = [];
  const aimDotMat = new BABYLON.StandardMaterial('aimDotMat', scene);
  aimDotMat.emissiveColor = new BABYLON.Color3(1, 0.85, 0.25);
  for (let i = 0; i < 12; i++) {
    const d = BABYLON.MeshBuilder.CreateSphere('aimDot' + i, { diameter: 0.14 - i * 0.007 }, scene);
    d.material = aimDotMat;
    d.setEnabled(false);
    aimDots.push(d);
  }

  const warningRing = BABYLON.MeshBuilder.CreateTorus('warnRing', { diameter: 1.75, thickness: 0.09, tessellation: 28 }, scene);
  const warnMat = new BABYLON.StandardMaterial('warnMat', scene);
  warnMat.emissiveColor = new BABYLON.Color3(1, 0.18, 0.18);
  warningRing.material = warnMat;
  warningRing.setEnabled(false);

  // ---------- Articulated Third-Person Players ----------
  function createPlayerMesh(name, hexColor) {
    const rootNode = new BABYLON.TransformNode(name, scene);
    const bodyMat = new BABYLON.StandardMaterial(name + 'BMat', scene);
    bodyMat.diffuseColor = BABYLON.Color3.FromHexString(hexColor);
    const sMat = new BABYLON.StandardMaterial(name + 'SMat', scene);
    sMat.diffuseColor = new BABYLON.Color3(0.76, 0.56, 0.42);
    const dMat = new BABYLON.StandardMaterial(name + 'DMat', scene);
    dMat.diffuseColor = new BABYLON.Color3(0.14, 0.16, 0.22);

    const torso = BABYLON.MeshBuilder.CreateBox(name + 'Torso', { width: 0.62, height: 0.78, depth: 0.36 }, scene);
    torso.position.y = 1.16; torso.material = bodyMat; torso.parent = rootNode;
    shadowGen.addShadowCaster(torso);

    const head = BABYLON.MeshBuilder.CreateSphere(name + 'Head', { diameter: 0.46 }, scene);
    head.position.y = 1.82; head.material = sMat; head.parent = rootNode;
    shadowGen.addShadowCaster(head);

    const legL = BABYLON.MeshBuilder.CreateBox(name + 'LegL', { width: 0.22, height: 0.75, depth: 0.24 }, scene);
    legL.position.set(-0.16, 0.4, 0); legL.material = dMat; legL.parent = rootNode;

    const legR = BABYLON.MeshBuilder.CreateBox(name + 'LegR', { width: 0.22, height: 0.75, depth: 0.24 }, scene);
    legR.position.set(0.16, 0.4, 0); legR.material = dMat; legR.parent = rootNode;

    const carryStone = BABYLON.MeshBuilder.CreateCylinder(name + 'Carry', { diameter: 0.6, height: 0.18 }, scene);
    carryStone.position.y = 2.32;
    const cm = new BABYLON.StandardMaterial(name + 'CMat', scene);
    cm.emissiveColor = new BABYLON.Color3(0.95, 0.65, 0.15);
    carryStone.material = cm;
    carryStone.setEnabled(false);
    carryStone.parent = rootNode;

    return { root: rootNode, legL, legR, carryStone };
  }

  const seekers = [];
  const defenders = [];
  for (let i = 0; i < 4; i++) {
    seekers.push({
      id: 'S' + i, team: 'SEEKERS', isUser: i === 0,
      model: createPlayerMesh('seeker' + i, '#f97316'),
      x: 0, z: -11.2, vx: 0, vz: 0, yaw: 0,
      stamina: 100, dodgeTimer: 0, dodgeCooldown: 0, carryingStone: null, animPhase: i
    });
  }
  for (let i = 0; i < 4; i++) {
    defenders.push({
      id: 'D' + i, team: 'DEFENDERS', isUser: false,
      model: createPlayerMesh('defender' + i, '#06b6d4'),
      x: 0, z: 9.0, vx: 0, vz: 0, yaw: Math.PI,
      stamina: 100, dodgeTimer: 0, dodgeCooldown: 0, carryingStone: null, windupTimer: 0, animPhase: i
    });
  }

  // ---------- Game State ----------
  const DIFF_CFG = {
    casual:   { defSpeed: 5.0, throwSpeed: 19, windup: 0.95, aiAimErr: 0.16 },
    pro:      { defSpeed: 6.2, throwSpeed: 23, windup: 0.72, aiAimErr: 0.08 },
    champion: { defSpeed: 7.2, throwSpeed: 26, windup: 0.50, aiAimErr: 0.03 }
  };

  const state = {
    mode: 'LOBBY',
    prevModeBeforePause: 'STRIKE',
    maxRounds: 3,
    startRole: 'SEEKERS',
    difficulty: 'pro',
    round: 1,
    userRole: 'SEEKERS',
    scoreSeekers: 0,
    scoreDefenders: 0,
    throwsLeft: 3,
    userYaw: 0,
    userPitch: 0.05,
    isAiming: false,
    isLocked: false,
    powerVal: 0.5,
    powerDir: 1,
    armThrowAnim: 0,
    camMode: 'FPP', // 'FPP' | 'TACTICAL'
    aiStrikeDelay: 1.5,
    activeDefIndex: 0,
    bannerTimer: 0
  };

  function getUserEntity() {
    return state.userRole === 'SEEKERS' ? seekers[0] : defenders[state.activeDefIndex];
  }

  // ---------- FPP Free Mouse POV + Right-Click Aim + Left-Click Throw ----------
  const keys = {};
  let lastMouseX = null, lastMouseY = null;
  let edgeTurnDir = 0;

  document.addEventListener('pointerlockchange', () => {
    state.isLocked = (document.pointerLockElement === canvas);
    lastMouseX = null;
    lastMouseY = null;
  });

  window.addEventListener('pointerdown', (e) => {
    if (['LOBBY', 'PAUSED', 'ROUND_END', 'MATCH_END'].includes(state.mode)) return;
    if (e.target && e.target.closest && e.target.closest('button, .lg-card, .lg-modal')) return;

    const u = getUserEntity();
    const canUserThrow = (ball.state === 'HELD' && ball.holder === u) &&
      ((state.mode === 'STRIKE' && state.userRole === 'SEEKERS') ||
       (state.mode === 'DEFEND_CATCH' && state.userRole === 'DEFENDERS'));

    if (e.button === 2) {
      state.isAiming = true;
      return;
    }

    if (e.button === 0) {
      if (!state.isLocked && canvas.requestPointerLock) {
        try {
          const p = canvas.requestPointerLock();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (err) {}
      }
      if (canUserThrow) {
        releaseUserFPPThrow(state.powerVal);
      }
    }
  }, { capture: true });

  window.addEventListener('pointermove', (e) => {
    if (['LOBBY', 'PAUSED', 'ROUND_END', 'MATCH_END'].includes(state.mode)) return;
    const sens = state.isAiming ? 0.0022 : 0.0036;

    if (state.isLocked) {
      state.userYaw += (e.movementX || 0) * sens;
      state.userPitch = Math.max(-0.55, Math.min(0.65, state.userPitch + (e.movementY || 0) * sens));
    } else {
      if (lastMouseX !== null && lastMouseY !== null) {
        const dx = Math.max(-60, Math.min(60, e.clientX - lastMouseX));
        const dy = Math.max(-60, Math.min(60, e.clientY - lastMouseY));
        state.userYaw += dx * sens * 1.25;
        state.userPitch = Math.max(-0.55, Math.min(0.65, state.userPitch + dy * sens * 1.25));
      }
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;

      const margin = window.innerWidth * 0.06;
      if (e.clientX < margin) edgeTurnDir = -1;
      else if (e.clientX > window.innerWidth - margin) edgeTurnDir = 1;
      else edgeTurnDir = 0;
    }
  }, { capture: true });

  window.addEventListener('pointerup', (e) => {
    if (e.button === 2) state.isAiming = false;
  }, { capture: true });

  window.addEventListener('mouseleave', () => {
    lastMouseX = null;
    lastMouseY = null;
    edgeTurnDir = 0;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('contextmenu', (e) => {
    if (!['LOBBY', 'PAUSED', 'ROUND_END', 'MATCH_END'].includes(state.mode)) e.preventDefault();
  });

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (['LOBBY', 'ROUND_END', 'MATCH_END'].includes(state.mode)) return;
    if (e.code === 'Escape') { togglePause(); return; }
    if (e.code === 'KeyV') {
      state.camMode = state.camMode === 'FPP' ? 'TACTICAL' : 'FPP';
      document.getElementById('lg-btn-cam').textContent = `VIEW: ${state.camMode} (V)`;
      showBanner(`CAMERA: ${state.camMode}`, 1.2);
    }
    if (e.code === 'Space') {
      e.preventDefault();
      const u = getUserEntity();
      if (state.mode === 'STRIKE' && state.userRole === 'SEEKERS' && ball.holder === u) {
        releaseUserFPPThrow(state.powerVal);
      } else if (state.mode === 'SCATTER_REBUILD' && state.userRole === 'SEEKERS') {
        triggerUserDodge();
      } else if (state.mode === 'DEFEND_CATCH' && state.userRole === 'DEFENDERS') {
        if (ball.holder === u) releaseUserFPPThrow(state.powerVal);
        else callTeammatePassToUser();
      }
    }
    if ((e.code === 'KeyQ' || e.code === 'KeyC') && state.mode === 'DEFEND_CATCH' && state.userRole === 'DEFENDERS') {
      callTeammatePassToUser();
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  // ---------- HUD Refs ----------
  const elRole = document.getElementById('lg-role-tag');
  const elSubstatus = document.getElementById('lg-substatus');
  const elStamina = document.getElementById('lg-stamina-fill');
  const elScoreS = document.getElementById('lg-score-seekers');
  const elScoreD = document.getElementById('lg-score-defenders');
  const elRoundLbl = document.getElementById('lg-round-lbl');
  const elPhaseLbl = document.getElementById('lg-phase-lbl');
  const elDots = document.getElementById('lg-stones-dots');
  const elBanner = document.getElementById('lg-banner');
  const elStrikePanel = document.getElementById('lg-strike-panel');
  const elMeterFill = document.getElementById('lg-meter-fill');
  const elAimDeg = document.getElementById('lg-aim-deg');
  const elObjective = document.getElementById('lg-objective-text');
  const elControlsHelp = document.getElementById('lg-controls-help');
  const elCrosshair = document.getElementById('lg-crosshair');
  const elChChargeWrap = document.getElementById('lg-ch-charge-wrap');
  const elChChargeFill = document.getElementById('lg-ch-charge-fill');
  const elDangerVig = document.getElementById('lg-danger-vignette');
  const elLobbyModal = document.getElementById('lg-lobby-modal');
  const elResultModal = document.getElementById('lg-result-modal');

  function showBanner(msg, sec = 2.5) {
    state.bannerTimer = sec;
    elBanner.textContent = msg;
    elBanner.style.opacity = '1';
  }

  function updateHUD() {
    elScoreS.textContent = state.scoreSeekers;
    elScoreD.textContent = state.scoreDefenders;
    elRoundLbl.textContent = `ROUND ${state.round} OF ${state.maxRounds}`;
    const stacked = stones.filter(s => s.stacked).length;

    let dotsHtml = '';
    for (let i = 0; i < STONE_COUNT; i++) {
      dotsHtml += `<div class="lg-stone-dot ${i < stacked ? 'stacked' : ''}"></div>`;
    }
    elDots.innerHTML = dotsHtml;

    elCrosshair.classList.toggle('lg-hidden', state.mode === 'LOBBY' || state.camMode !== 'FPP');
    const u = getUserEntity();
    const userHoldingBall = (ball.state === 'HELD' && ball.holder === u);
    const showAimMeter = (state.isAiming || userHoldingBall) && (state.mode === 'STRIKE' || state.mode === 'DEFEND_CATCH');
    elChChargeWrap.classList.toggle('lg-hidden', !showAimMeter);
    if (showAimMeter) elChChargeFill.style.width = `${Math.round(state.powerVal * 100)}%`;
    const chRing = document.getElementById('lg-ch-ring');
    if (chRing) {
      const inSweet = state.powerVal >= 0.66 && state.powerVal <= 0.88;
      chRing.style.borderColor = state.isAiming ? (inSweet ? '#4ade80' : '#fbbf24') : 'rgba(255,255,255,0.45)';
      chRing.style.transform = state.isAiming ? 'scale(0.76)' : 'scale(1)';
    }
    elStamina.style.width = `${Math.max(0, Math.round(u.stamina))}%`;

    if (state.userRole === 'SEEKERS') {
      elRole.textContent = 'YOU PLAY: SEEKERS (FPP)';
      elRole.style.color = '#fb923c';
    } else {
      elRole.textContent = 'YOU PLAY: DEFENDERS (FPP)';
      elRole.style.color = '#22d3ee';
    }

    if (state.mode === 'STRIKE') {
      elPhaseLbl.textContent = 'FPP STRIKE TOWER';
      elSubstatus.textContent = `Throws Left: ${state.throwsLeft}`;
      elStrikePanel.classList.toggle('lg-hidden', state.userRole !== 'SEEKERS');
      elObjective.textContent = state.userRole === 'SEEKERS' ? 'Hold Right-Click to Aim, Left-Click in Green Zone!' : 'AI Seeker aiming at tower...';
      elControlsHelp.innerHTML = state.userRole === 'SEEKERS'
        ? `<b>LOOK:</b> Move Mouse &nbsp;|&nbsp; <b>AIM:</b> Hold <span class="lg-key">RIGHT-CLICK</span><br/><b>THROW:</b> <span class="lg-key">LEFT-CLICK</span> / <span class="lg-key">SPACE</span> in Green Zone!`
        : `Get ready in FPP to stop Seekers rebuilding the 7 stones!`;
      elMeterFill.style.width = `${Math.round(state.powerVal * 100)}%`;
      elAimDeg.textContent = `TIMING: ${Math.round(state.powerVal * 100)}%`;
    } else if (state.mode === 'SCATTER_REBUILD') {
      elPhaseLbl.textContent = 'GATHER & REBUILD';
      elSubstatus.textContent = `Stacked: ${stacked} / 7 Stones`;
      elStrikePanel.classList.add('lg-hidden');
      elObjective.textContent = seekers[0].carryingStone
        ? 'Stone in LEFT HAND! Run into gold center ring!'
        : 'Walk to a glowing stone to grab it!';
      elControlsHelp.innerHTML = `<b>MOVE:</b> <span class="lg-key">WASD</span> &nbsp;|&nbsp; <b>LOOK:</b> Move Mouse<br/><b>SPRINT:</b> <span class="lg-key">SHIFT</span> &nbsp;|&nbsp; <b>DODGE:</b> <span class="lg-key">SPACE</span>`;
    } else if (state.mode === 'DEFEND_CATCH') {
      elPhaseLbl.textContent = 'FPP DEFEND & TAG OUT';
      elSubstatus.textContent = `Seekers Stacked: ${stacked} / 7`;
      elStrikePanel.classList.toggle('lg-hidden', ball.holder !== u);
      elMeterFill.style.width = `${Math.round(state.powerVal * 100)}%`;
      elObjective.textContent = ball.holder === u
        ? 'Hold RIGHT-CLICK to Aim, LEFT-CLICK / SPACE to Tag Seeker!'
        : 'Run to Pithu ball or press Q to call for pass!';
      elControlsHelp.innerHTML = `<b>MOVE:</b> <span class="lg-key">WASD</span> &nbsp;|&nbsp; <b>AIM:</b> <span class="lg-key">RIGHT-CLICK</span><br/><b>THROW:</b> <span class="lg-key">LEFT-CLICK</span> / <span class="lg-key">SPACE</span> &nbsp;|&nbsp; <b>PASS:</b> <span class="lg-key">Q</span>`;
    }
  }

  // ---------- Phase & Ball Mechanics ----------
  function setupHalfTurn(role) {
    state.userRole = role;
    state.throwsLeft = 3;
    state.userYaw = role === 'SEEKERS' ? 0 : Math.PI;
    state.userPitch = 0.08;
    state.isAiming = false;
    state.powerVal = 0.5;
    state.powerDir = 1;
    state.armThrowAnim = 0;
    state.aiStrikeDelay = 1.5;
    state.activeDefIndex = 0;
    warningRing.setEnabled(false);
    elDangerVig.style.opacity = '0';

    sleeveMat.diffuseColor = BABYLON.Color3.FromHexString(role === 'SEEKERS' ? '#f97316' : '#06b6d4');
    resetStonesStacked();

    seekers.forEach((s, i) => {
      s.x = i === 0 ? 0 : (-4.2 + i * 2.8);
      s.z = i === 0 ? -11.0 : -13.0;
      s.vx = s.vz = 0;
      s.carryingStone = null;
      s.taggedOut = false;
      s.stamina = 100;
      s.dodgeTimer = 0;
      s.model.carryStone.setEnabled(false);
      s.model.root.position.set(s.x, 0, s.z);
    });

    defenders.forEach((d, i) => {
      d.x = -5.4 + i * 3.6;
      d.z = 8.0 + (i % 2) * 3.0;
      d.vx = d.vz = 0;
      d.isUser = (role === 'DEFENDERS' && i === 0);
      d.windupTimer = 0;
      d.stamina = 100;
      d.model.root.position.set(d.x, 0, d.z);
    });

    ball.holder = seekers[0];
    ball.state = 'HELD';
    ball.throwKind = 'STRIKE';
    state.mode = 'STRIKE';

    showBanner(role === 'SEEKERS'
      ? `ROUND ${state.round}: AIM CROSSHAIR AT 7 STONES & THROW!`
      : `ROUND ${state.round}: PLAY AS DEFENDERS — STOP SEEKERS!`, 2.8);
    updateHUD();
  }

  function releaseUserFPPThrow(power) {
    const u = getUserEntity();
    if (ball.state !== 'HELD' || ball.holder !== u) return;
    sfx.whoosh();
    state.armThrowAnim = 0.34;
    state.isAiming = false;
    aimDots.forEach(d => d.setEnabled(false));

    const inSweet = (power >= 0.66 && power <= 0.88);
    if (inSweet) showBanner('PERFECT TIMING THROW!', 1.2);

    // Launch cleanly along FPP camera's forward aim ray scaled by live timing meter!
    const fwd = fppCamera.getForwardRay(1).direction;
    const speed = state.mode === 'STRIKE'
      ? (13.5 + power * 13.0 + (inSweet ? 1.5 : 0))
      : (21.5 + power * 6.5);

    ball.state = 'FLYING';
    ball.holder = null;
    ball.throwKind = state.mode === 'STRIKE' ? 'STRIKE' : 'TAG';
    ball.throwAge = 0;
    ball.x = u.x + fwd.x * 0.55;
    ball.y = 1.52 + fwd.y * 0.35;
    ball.z = u.z + fwd.z * 0.55;
    ball.vx = fwd.x * speed;
    ball.vy = Math.max(0.5, fwd.y * speed + (state.mode === 'STRIKE' ? (1.8 + power * 0.7) : 1.35));
    ball.vz = fwd.z * speed;
  }

  function executeAIStrikeThrow() {
    if (ball.state !== 'HELD') return;
    sfx.whoosh();
    const cfg = DIFF_CFG[state.difficulty];
    const missChance = state.throwsLeft === 3 ? 0.30 : 0.10;
    const offset = Math.random() < missChance ? (Math.random() > 0.5 ? 0.16 : -0.16) : (Math.random() - 0.5) * cfg.aiAimErr;
    const speed = 22.5;
    ball.state = 'FLYING';
    ball.holder = null;
    ball.throwKind = 'STRIKE';
    ball.throwAge = 0;
    ball.x = seekers[0].x; ball.y = 1.45; ball.z = seekers[0].z + 0.5;
    ball.vx = Math.sin(offset) * speed;
    ball.vz = Math.cos(offset) * speed;
    ball.vy = 2.9;
  }

  function callTeammatePassToUser() {
    const u = getUserEntity();
    if (ball.state === 'HELD' && ball.holder && ball.holder.team === 'DEFENDERS' && ball.holder !== u) {
      const h = ball.holder;
      const dx = u.x - h.x;
      const dz = u.z - h.z;
      const dist = Math.max(0.5, Math.hypot(dx, dz));
      sfx.whoosh();
      ball.state = 'FLYING';
      ball.holder = null;
      ball.throwKind = 'PASS'; // Safe pass! Never triggers a fake tag
      ball.x = h.x; ball.y = 1.45; ball.z = h.z;
      ball.vx = (dx / dist) * 20;
      ball.vz = (dz / dist) * 20;
      ball.vy = 1.5 + dist * 0.08;
      showBanner('TEAMMATE PASSING BALL TO YOU!', 1.5);
    }
  }

  function scatterStonesFromImpact(impactVel) {
    sfx.shatter();
    emitLagoriHaptic([70, 30, 110, 30, 80]);
    stones.forEach((s, i) => {
      s.stacked = false;
      s.carriedBy = null;
      s.pickableDelay = 0.85; // MUST finish flying outward before any Seeker can grab it!
      const angle = (i / STONE_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const startR = 0.7;
      const speed = 6.2 + Math.random() * 4.8 + Math.min(2.5, impactVel * 0.08);
      s.x = Math.cos(angle) * startR;
      s.z = Math.sin(angle) * startR;
      s.y = 0.65 + i * 0.22;
      s.vx = Math.cos(angle) * speed;
      s.vz = Math.sin(angle) * speed;
      s.vy = 4.6 + Math.random() * 3.2;
      s.beacon.setEnabled(true);
    });

    aimDots.forEach(d => d.setEnabled(false));
    if (state.userRole === 'SEEKERS') {
      state.mode = 'SCATTER_REBUILD';
      showBanner('SHATTERED (0/7)! GRAB LOOSE STONES & STACK IN GOLD CIRCLE!', 3.2);
    } else {
      state.mode = 'DEFEND_CATCH';
      showBanner('TOWER DOWN (0/7)! GRAB THE PITHU BALL & TAG A SEEKER!', 3.2);
    }
    updateHUD();
  }

  function triggerUserDodge() {
    const p = seekers[0];
    if (p.dodgeCooldown > 0 || p.stamina < 24) return;
    p.dodgeTimer = 0.46;
    p.dodgeCooldown = 1.05;
    p.stamina = Math.max(0, p.stamina - 26);
    sfx.dodge();
    emitLagoriHaptic([30, 15]);
    showBanner('DODGE SIDESTEP!', 0.85);
  }

  function endHalfTurn(winnerTeam, reasonText) {
    if (winnerTeam === 'SEEKERS') state.scoreSeekers += 1;
    else state.scoreDefenders += 1;

    sfx.lagoriWin();
    emitLagoriHaptic(winnerTeam === 'SEEKERS' ? [60, 30, 60, 30, 150] : [130, 40, 130]);
    warningRing.setEnabled(false);
    elDangerVig.style.opacity = '0';
    updateHUD();

    const elResTag = document.getElementById('lg-res-tag');
    const elResTitle = document.getElementById('lg-res-title');
    const elResDesc = document.getElementById('lg-res-desc');
    const elResNext = document.getElementById('lg-res-next');
    const matchOver = (state.userRole === 'DEFENDERS' && state.round >= state.maxRounds);

    if (matchOver) {
      state.mode = 'MATCH_END';
      elResTag.textContent = 'FINAL MATCH SUMMARY';
      elResTitle.textContent = state.scoreSeekers >= state.scoreDefenders ? 'SEEKERS TRIUMPH!' : 'DEFENDERS DOMINATE!';
      elResDesc.textContent = `${reasonText} Final Score: Seekers ${state.scoreSeekers} - ${state.scoreDefenders} Defenders.`;
      elResNext.textContent = 'PLAY AGAIN';
    } else {
      state.mode = 'ROUND_END';
      elResTag.textContent = `ROUND ${state.round} • ${state.userRole} TURN`;
      elResTitle.textContent = winnerTeam === 'SEEKERS' ? 'LAGORI! +1 SEEKERS' : 'TAGGED OUT! +1 DEFENDERS';
      elResDesc.textContent = reasonText;
      elResNext.textContent = state.userRole === 'SEEKERS' ? 'PLAY AS DEFENDERS' : `START ROUND ${state.round + 1}`;
    }
    elResultModal.classList.remove('lg-hidden');
  }

  function togglePause() {
    if (state.mode === 'PAUSED') {
      state.mode = state.prevModeBeforePause;
      elResultModal.classList.add('lg-hidden');
    } else if (['STRIKE', 'SCATTER_REBUILD', 'DEFEND_CATCH'].includes(state.mode)) {
      state.prevModeBeforePause = state.mode;
      state.mode = 'PAUSED';
      document.getElementById('lg-res-tag').textContent = 'MATCH PAUSED';
      document.getElementById('lg-res-title').textContent = 'PAUSED';
      document.getElementById('lg-res-desc').textContent = 'Resume anytime back into first-person courtyard action.';
      document.getElementById('lg-res-next').textContent = 'RESUME';
      elResultModal.classList.remove('lg-hidden');
    }
  }

  // ---------- Splash Sequence + Home Hub Bindings ----------
  (function runSplash() {
    const splash = document.getElementById('lg-splash');
    const fill = document.getElementById('lg-load-fill');
    let pct = 0;
    const iv = setInterval(() => {
      pct = Math.min(100, pct + 16);
      if (fill) fill.style.width = `${pct}%`;
      if (pct >= 100) {
        clearInterval(iv);
        setTimeout(() => {
          if (splash) splash.style.opacity = '0';
          setTimeout(() => {
            if (splash) splash.classList.add('lg-hidden');
            elLobbyModal.classList.remove('lg-hidden');
          }, 300);
        }, 120);
      }
    }, 80);
  })();

  document.querySelectorAll('#lg-home-tabs .lg-nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#lg-home-tabs .lg-nav-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      ['modes', 'settings', 'controls'].forEach(p => {
        document.getElementById('lg-pane-' + p).classList.toggle('lg-hidden', p !== tab.dataset.tab);
      });
    });
  });

  document.querySelectorAll('#lg-mode-grid .lg-mode-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('#lg-mode-grid .lg-mode-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      state.maxRounds = parseInt(card.dataset.rounds, 10) || 3;
      state.startRole = card.dataset.startrole || 'SEEKERS';
      const meta = document.getElementById('lg-fixture-meta');
      if (meta) meta.textContent = `${state.maxRounds === 1 ? '1 Round Blitz' : `Best of ${state.maxRounds}`} • ${state.difficulty.toUpperCase()} AI • Start: ${state.startRole}`;
    });
  });

  document.querySelectorAll('#lg-rounds-pills .lg-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#lg-rounds-pills .lg-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.maxRounds = parseInt(btn.dataset.rounds, 10) || 3;
    });
  });

  document.querySelectorAll('#lg-diff-pills .lg-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#lg-diff-pills .lg-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.difficulty = btn.dataset.diff || 'pro';
    });
  });

  const startLagoriMatch = () => {
    elLobbyModal.classList.add('lg-hidden');
    state.round = 1;
    state.scoreSeekers = 0;
    state.scoreDefenders = 0;
    setupHalfTurn(state.startRole || 'SEEKERS');
  };
  document.getElementById('lg-lobby-play').addEventListener('click', startLagoriMatch);
  document.getElementById('lg-home-play2').addEventListener('click', startLagoriMatch);

  document.getElementById('lg-lobby-back').addEventListener('click', () => { window.location.href = '/'; });
  document.getElementById('lg-btn-exit').addEventListener('click', () => { window.location.href = '/'; });
  document.getElementById('lg-btn-cam').addEventListener('click', () => {
    state.camMode = state.camMode === 'FPP' ? 'TACTICAL' : 'FPP';
    document.getElementById('lg-btn-cam').textContent = `VIEW: ${state.camMode} (V)`;
  });
  document.getElementById('lg-btn-sfx').addEventListener('click', (e) => {
    sfx.enabled = !sfx.enabled;
    e.currentTarget.textContent = sfx.enabled ? 'SFX: ON' : 'SFX: OFF';
  });
  document.getElementById('lg-btn-pause').addEventListener('click', togglePause);

  document.getElementById('lg-aim-left').addEventListener('click', () => { state.userYaw = Math.max(-0.65, state.userYaw - 0.08); });
  document.getElementById('lg-aim-right').addEventListener('click', () => { state.userYaw = Math.min(0.65, state.userYaw + 0.08); });
  document.getElementById('lg-btn-throw').addEventListener('click', () => {
    if ((state.mode === 'STRIKE' && state.userRole === 'SEEKERS') ||
        (state.mode === 'DEFEND_CATCH' && state.userRole === 'DEFENDERS')) {
      releaseUserFPPThrow(state.powerVal);
    }
  });

  document.getElementById('lg-res-menu').addEventListener('click', () => {
    elResultModal.classList.add('lg-hidden');
    elLobbyModal.classList.remove('lg-hidden');
    state.mode = 'LOBBY';
  });

  document.getElementById('lg-res-next').addEventListener('click', () => {
    elResultModal.classList.add('lg-hidden');
    if (state.mode === 'PAUSED') { state.mode = state.prevModeBeforePause; return; }
    if (state.mode === 'MATCH_END') {
      state.round = 1; state.scoreSeekers = 0; state.scoreDefenders = 0;
      setupHalfTurn('SEEKERS'); return;
    }
    if (state.userRole === 'SEEKERS') setupHalfTurn('DEFENDERS');
    else { state.round += 1; setupHalfTurn('SEEKERS'); }
  });

  // ---------- Movement & Animation Helpers ----------
  function moveEntityTowards(ent, tx, tz, speed, dt) {
    const dx = tx - ent.x, dz = tz - ent.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.08) return true;
    const vx = (dx / dist) * speed, vz = (dz / dist) * speed;
    ent.x = Math.max(-16, Math.min(16, ent.x + vx * dt));
    ent.z = Math.max(-16, Math.min(16, ent.z + vz * dt));
    ent.yaw = Math.atan2(vx, vz);
    return false;
  }

  function animateEntity(ent, dt, isRunning) {
    const isUserFPP = (state.camMode === 'FPP' && ent === getUserEntity() && state.mode !== 'LOBBY');
    ent.model.root.setEnabled(!isUserFPP);
    ent.model.root.position.set(ent.x, ent.dodgeTimer > 0 ? 0.25 : 0, ent.z);
    ent.model.root.rotation.y = ent.yaw;
    if (isRunning) {
      ent.animPhase += dt * 11;
      const swing = Math.sin(ent.animPhase) * 0.45;
      ent.model.legL.rotation.x = swing;
      ent.model.legR.rotation.x = -swing;
    } else {
      ent.model.legL.rotation.x *= 0.85;
      ent.model.legR.rotation.x *= 0.85;
    }
    ent.model.carryStone.setEnabled(!!ent.carryingStone);
  }

  function handleStrikeMiss() {
    state.throwsLeft -= 1;
    if (state.throwsLeft <= 0) {
      endHalfTurn('DEFENDERS', 'Seekers used all 3 throws without shattering the 7-stone tower!');
      return;
    }
    ball.state = 'HELD';
    ball.holder = seekers[0];
    state.aiStrikeDelay = 1.3;
    showBanner(`MISSED! ${state.throwsLeft} THROW${state.throwsLeft > 1 ? 'S' : ''} REMAINING!`, 2.0);
  }

  // ---------- Main Render & Game Loop ----------
  let lastT = performance.now();
  scene.registerBeforeRender(() => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) elBanner.style.opacity = '0.28';
    }

    if (state.mode === 'LOBBY') {
      scene.activeCamera = tacCamera;
      fppRig.setEnabled(false);
      tacCamera.alpha += dt * 0.16;
      tacCamera.setTarget(new BABYLON.Vector3(0, 1.0, 0));
      seekers.forEach(s => { s.model.root.setEnabled(true); });
      defenders.forEach(d => { d.model.root.setEnabled(true); });
      return;
    }
    if (['PAUSED', 'ROUND_END', 'MATCH_END'].includes(state.mode)) return;

    const cfg = DIFF_CFG[state.difficulty];
    const u = getUserEntity();

    // Live Oscillating Timing & Power Bar whenever user holds the Pithu ball!
    const userHoldingBall = (ball.state === 'HELD' && ball.holder === u);
    if (userHoldingBall && (state.mode === 'STRIKE' || state.mode === 'DEFEND_CATCH')) {
      const meterSpeed = state.isAiming ? 1.45 : 1.05;
      state.powerVal += state.powerDir * dt * meterSpeed;
      if (state.powerVal >= 1.0) { state.powerVal = 1.0; state.powerDir = -1; }
      if (state.powerVal <= 0.12) { state.powerVal = 0.12; state.powerDir = 1; }
    }
    if (state.armThrowAnim > 0) state.armThrowAnim = Math.max(0, state.armThrowAnim - dt);

    // Smooth continuous edge turn when cursor is at left/right screen border
    if (!state.isLocked && edgeTurnDir !== 0) {
      state.userYaw += edgeTurnDir * 1.35 * dt;
    }

    // Arrow key look support alongside free mouse POV
    const turnSpd = state.mode === 'STRIKE' ? 0.95 : 1.9;
    if (keys['ArrowLeft']) state.userYaw -= turnSpd * dt;
    if (keys['ArrowRight']) state.userYaw += turnSpd * dt;
    if (keys['ArrowUp']) state.userPitch = Math.max(-0.55, state.userPitch - 1.2 * dt);
    if (keys['ArrowDown']) state.userPitch = Math.min(0.65, state.userPitch + 1.2 * dt);
    if (state.mode === 'STRIKE' && state.userRole === 'SEEKERS') {
      if (keys['KeyA']) state.userYaw = Math.max(-0.55, state.userYaw - 0.85 * dt);
      if (keys['KeyD']) state.userYaw = Math.min(0.55, state.userYaw + 0.85 * dt);
    }

    // 1. Stone Scatter Physics & Pickable Delay Countdown
    stones.forEach((s) => {
      if (s.stacked || s.carriedBy) return;
      if (s.pickableDelay > 0) s.pickableDelay = Math.max(0, s.pickableDelay - dt);
      if (s.y > STONE_HEIGHT / 2 + 0.01 || Math.abs(s.vx) > 0.05 || Math.abs(s.vz) > 0.05) {
        s.vy -= 18.5 * dt;
        s.x += s.vx * dt;
        s.z += s.vz * dt;
        s.y += s.vy * dt;
        if (s.y <= STONE_HEIGHT / 2) {
          s.y = STONE_HEIGHT / 2;
          s.vy = Math.abs(s.vy) > 1.8 ? -s.vy * 0.30 : 0;
          s.vx *= 0.72;
          s.vz *= 0.72;
        }
        s.x = Math.max(-15.5, Math.min(15.5, s.x));
        s.z = Math.max(-15.5, Math.min(15.5, s.z));
        s.mesh.position.set(s.x, s.y, s.z);
        s.beacon.position.set(s.x, 0.06, s.z);
      } else {
        s.beacon.position.set(s.x, 0.06, s.z);
        s.beacon.scaling.setAll(1.0 + Math.sin(now * 0.006 + s.id) * 0.14);
      }
    });

    // 2. Strike Preview Dots / AI Strike
    if (state.mode === 'STRIKE') {
      if (state.userRole === 'SEEKERS' && ball.state === 'HELD') {
        const fwd = fppCamera.getForwardRay(1).direction;
        const speed = 13.5 + state.powerVal * 13.0;
        const vx = fwd.x * speed;
        const vy = Math.max(0.5, fwd.y * speed + (1.8 + state.powerVal * 0.7));
        const vz = fwd.z * speed;
        aimDots.forEach((dot, i) => {
          const t = (i + 1) * 0.048;
          const px = (u.x + fwd.x * 0.55) + vx * t;
          const py = (1.52 + fwd.y * 0.35) + vy * t - 0.5 * 14.5 * t * t;
          const pz = (u.z + fwd.z * 0.55) + vz * t;
          dot.position.set(px, Math.max(0.08, py), pz);
          dot.setEnabled(state.isAiming ? py > 0.05 : i < 6 && py > 0.05);
        });
      } else {
        aimDots.forEach(d => d.setEnabled(false));
        if (ball.state === 'HELD' && state.userRole === 'DEFENDERS') {
          state.aiStrikeDelay -= dt;
          if (state.aiStrikeDelay <= 0) executeAIStrikeThrow();
        }
      }
    }

    // 3. Ball Simulation
    if (ball.state === 'HELD' && ball.holder) {
      ball.mesh.setEnabled(!(state.camMode === 'FPP' && ball.holder === u));
      ball.x = ball.holder.x + Math.sin(ball.holder.yaw + 0.45) * 0.48;
      ball.y = 1.25;
      ball.z = ball.holder.z + Math.cos(ball.holder.yaw + 0.45) * 0.48;
    } else if (ball.state === 'FLYING') {
      ball.mesh.setEnabled(true);
      ball.throwAge += dt;
      ball.vy -= 14.5 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.z += ball.vz * dt;

      if (ball.y <= 0.21) {
        ball.y = 0.21;
        sfx.bounce();
        if (Math.abs(ball.vy) > 2.2) {
          ball.vy = -ball.vy * 0.52;
          ball.vx *= 0.78; ball.vz *= 0.78;
        } else {
          ball.state = 'GROUND';
          ball.vx = ball.vy = ball.vz = 0;
          ball.throwKind = null;
          if (state.mode === 'STRIKE') handleStrikeMiss();
        }
      }

      if (Math.abs(ball.x) > 16.5) { ball.x = Math.sign(ball.x) * 16.5; ball.vx *= -0.65; }
      if (Math.abs(ball.z) > 16.5) {
        ball.z = Math.sign(ball.z) * 16.5;
        ball.vz *= -0.65;
        if (state.mode === 'STRIKE' && ball.z > 15.5) {
          ball.state = 'GROUND';
          ball.vx = ball.vy = ball.vz = 0;
          handleStrikeMiss();
        }
      }

      // Tower collision in STRIKE mode
      if (state.mode === 'STRIKE' && ball.state === 'FLYING') {
        if (Math.hypot(ball.x, ball.z) < 1.18 && ball.y < STONE_COUNT * STONE_HEIGHT + 0.55) {
          const speedMag = Math.hypot(ball.vx, ball.vz);
          ball.vy = 5.2;
          ball.vx *= 0.25;
          ball.vz = Math.max(4.5, Math.abs(ball.vz) * 0.35);
          ball.throwKind = null;
          scatterStonesFromImpact(speedMag);
        }
      }

      // Catch PASS by user Defender!
      if (state.mode === 'DEFEND_CATCH' && ball.throwKind === 'PASS') {
        if (Math.hypot(ball.x - u.x, ball.z - u.z) < 1.35) {
          ball.state = 'HELD';
          ball.holder = u;
          ball.throwKind = null;
          showBanner('CAUGHT PASS! AIM AT A SEEKER & THROW!', 2.0);
        }
      }

      // Authentic TAG check (only 'TAG' throws count!)
      if ((state.mode === 'SCATTER_REBUILD' || state.mode === 'DEFEND_CATCH') && ball.throwKind === 'TAG' && ball.y > 0.26) {
        seekers.forEach((s, idx) => {
          if (s.dodgeTimer > 0) return;
          if (Math.hypot(ball.x - s.x, ball.z - s.z) < 0.85 && ball.y < 2.15) {
            sfx.tagHit();
            endHalfTurn('DEFENDERS', `Seeker #${idx + 1} was cleanly tagged out by the Pithu ball!`);
          }
        });
      }
    } else if (ball.state === 'GROUND') {
      ball.mesh.setEnabled(true);
      ball.x += ball.vx * dt; ball.z += ball.vz * dt;
      ball.vx *= 0.9; ball.vz *= 0.9;
    }
    ball.mesh.position.set(ball.x, ball.y, ball.z);

    // 4. Active Movement, Stone Pickup & Restacking, Defender AI
    let warnActive = false;
    if (state.mode === 'SCATTER_REBUILD' || state.mode === 'DEFEND_CATCH') {
      const fwdX = Math.sin(state.userYaw);
      const fwdZ = Math.cos(state.userYaw);
      const rightX = Math.cos(state.userYaw);
      const rightZ = -Math.sin(state.userYaw);

      seekers.forEach((s) => {
        if (s.dodgeTimer > 0) s.dodgeTimer -= dt;
        if (s.dodgeCooldown > 0) s.dodgeCooldown -= dt;

        let running = false;
        if (s.isUser && state.userRole === 'SEEKERS') {
          let moveF = lgPhone.moveZ || 0, moveR = lgPhone.moveX || 0;
          if (keys['KeyW']) moveF += 1;
          if (keys['KeyS']) moveF -= 1;
          if (keys['KeyD']) moveR += 1;
          if (keys['KeyA']) moveR -= 1;
          const mx = fwdX * moveF + rightX * moveR;
          const mz = fwdZ * moveF + rightZ * moveR;
          const mLen = Math.hypot(mx, mz);
          if (mLen > 0.05) {
            const sprinting = (keys['ShiftLeft'] || keys['ShiftRight'] || lgPhone.sprint) && s.stamina > 4;
            const spd = s.dodgeTimer > 0 ? 12.8 : (sprinting ? 8.8 : 6.2);
            if (sprinting) s.stamina = Math.max(0, s.stamina - dt * 24);
            else s.stamina = Math.min(100, s.stamina + dt * 15);
            s.x = Math.max(-16, Math.min(16, s.x + (mx / mLen) * spd * dt));
            s.z = Math.max(-16, Math.min(16, s.z + (mz / mLen) * spd * dt));
            s.yaw = state.userYaw;
            running = true;
          } else {
            s.stamina = Math.min(100, s.stamina + dt * 20);
          }
        } else {
          // AI Seekers gather settled loose stones -> carry into center circle
          if (!s.carryingStone) {
            let bestSt = null, bestD = Infinity;
            stones.forEach(st => {
              if (!st.stacked && !st.carriedBy && st.pickableDelay <= 0 && st.y < 0.6) {
                const d = Math.hypot(st.x - s.x, st.z - s.z);
                if (d < bestD) { bestD = d; bestSt = st; }
              }
            });
            if (bestSt) { moveEntityTowards(s, bestSt.x, bestSt.z, 5.7, dt); running = true; }
          } else {
            let tx = 0, tz = 0;
            if (ball.holder && ball.holder.team === 'DEFENDERS') {
              const bx = s.x - ball.holder.x, bz = s.z - ball.holder.z;
              const bd = Math.max(1, Math.hypot(bx, bz));
              if (bd < 4.5) { tx += (bx / bd) * 3.2; tz += (bz / bd) * 3.2; }
            }
            moveEntityTowards(s, tx, tz, 6.2, dt);
            running = true;
          }
        }

        // Strict Stone Pickup Check (settled & scatter delay finished)
        if (!s.carryingStone) {
          for (const st of stones) {
            if (!st.stacked && !st.carriedBy && st.pickableDelay <= 0 && st.y < 0.58 &&
                Math.hypot(st.x - s.x, st.z - s.z) < 1.38) {
              st.carriedBy = s;
              st.mesh.setEnabled(false);
              st.beacon.setEnabled(false);
              s.carryingStone = st;
              sfx.pickupStone();
              if (s.isUser && state.userRole === 'SEEKERS') {
                emitLagoriHaptic([28]);
                showBanner('PICKED UP STONE! RUN TO GOLD CENTER CIRCLE!', 2.2);
              }
              break;
            }
          }
        } else if (Math.hypot(s.x, s.z) < 1.85) {
          // Restack stone in center circle!
          const stackedNow = stones.filter(st => st.stacked).length;
          const st = s.carryingStone;
          st.carriedBy = null;
          st.stacked = true;
          st.x = 0; st.z = 0;
          st.y = STONE_HEIGHT / 2 + stackedNow * STONE_HEIGHT;
          st.mesh.position.set(st.x, st.y, st.z);
          st.mesh.rotation.set(0, 0, 0);
          st.mesh.setEnabled(true);
          s.carryingStone = null;
          sfx.stackClink(stackedNow);
          if (s.isUser && state.userRole === 'SEEKERS') {
            emitLagoriHaptic([22, 18, 35]);
            showBanner(`STACKED ${stackedNow + 1} / 7!`, 1.4);
          }
          if (stackedNow + 1 >= STONE_COUNT) {
            endHalfTurn('SEEKERS', 'All 7 Lagori stones cleanly restacked inside the courtyard circle!');
            return;
          }
        }
        animateEntity(s, dt, running);
      });

      defenders.forEach((d, idx) => {
        let running = false;
        if (d.isUser && state.userRole === 'DEFENDERS') {
          let moveF = lgPhone.moveZ || 0, moveR = lgPhone.moveX || 0;
          if (keys['KeyW']) moveF += 1;
          if (keys['KeyS']) moveF -= 1;
          if (keys['KeyD']) moveR += 1;
          if (keys['KeyA']) moveR -= 1;
          const mx = fwdX * moveF + rightX * moveR;
          const mz = fwdZ * moveF + rightZ * moveR;
          const mLen = Math.hypot(mx, mz);
          // Official Lagori pivot rule: slower shuffle when holding ball
          const holdingBall = (ball.holder === d);
          if (mLen > 0.05) {
            const sprinting = !holdingBall && (keys['ShiftLeft'] || keys['ShiftRight'] || lgPhone.sprint) && d.stamina > 4;
            const spd = holdingBall ? 2.4 : (sprinting ? 9.0 : 6.6);
            if (sprinting) d.stamina = Math.max(0, d.stamina - dt * 24);
            else d.stamina = Math.min(100, d.stamina + dt * 15);
            d.x = Math.max(-16, Math.min(16, d.x + (mx / mLen) * spd * dt));
            d.z = Math.max(-16, Math.min(16, d.z + (mz / mLen) * spd * dt));
            d.yaw = state.userYaw;
            running = true;
          } else {
            d.stamina = Math.min(100, d.stamina + dt * 20);
          }

          if (ball.state === 'GROUND' && Math.hypot(ball.x - d.x, ball.z - d.z) < 1.45) {
            ball.state = 'HELD';
            ball.holder = d;
            sfx.pickupStone();
            showBanner('GOT PITHU BALL! AIM CROSSHAIR AT SEEKER & CLICK!', 2.0);
          }
        } else {
          if (ball.state === 'GROUND') {
            moveEntityTowards(d, ball.x, ball.z, cfg.defSpeed, dt);
            running = true;
            if (Math.hypot(ball.x - d.x, ball.z - d.z) < 1.3) {
              ball.state = 'HELD';
              ball.holder = d;
              d.windupTimer = cfg.windup;
            }
          } else if (ball.holder === d) {
            if (state.userRole === 'DEFENDERS') {
              // Automatically pass nicely to user Defender!
              d.windupTimer -= dt;
              if (d.windupTimer <= 0) callTeammatePassToUser();
            } else {
              let bestS = seekers[0], bestDist = Infinity;
              seekers.forEach(s => {
                const sd = Math.hypot(s.x - d.x, s.z - d.z);
                if (sd < bestDist) { bestDist = sd; bestS = s; }
              });
              d.yaw = Math.atan2(bestS.x - d.x, bestS.z - d.z);
              d.windupTimer -= dt;
              warningRing.position.set(bestS.x, 0.08, bestS.z);
              warningRing.setEnabled(true);
              if (bestS.isUser) warnActive = true;

              if (d.windupTimer <= 0) {
                warningRing.setEnabled(false);
                const dx = bestS.x - d.x, dz = bestS.z - d.z;
                const dist = Math.max(0.2, Math.hypot(dx, dz));
                sfx.whoosh();
                ball.state = 'FLYING';
                ball.holder = null;
                ball.throwKind = 'TAG';
                ball.x = d.x; ball.y = 1.45; ball.z = d.z;
                ball.vx = (dx / dist) * cfg.throwSpeed;
                ball.vz = (dz / dist) * cfg.throwSpeed;
                ball.vy = 1.2 + dist * 0.08;
              }
            }
          } else {
            const targetS = seekers[idx % seekers.length];
            moveEntityTowards(d, targetS.x * 0.65, targetS.z * 0.65, cfg.defSpeed * 0.85, dt);
            running = true;
          }
        }
        animateEntity(d, dt, running);
      });
    } else {
      seekers.forEach(s => animateEntity(s, dt, false));
      defenders.forEach(d => animateEntity(d, dt, false));
    }

    elDangerVig.style.opacity = warnActive ? '0.85' : '0';
    if (!warnActive) warningRing.setEnabled(false);

    // 5. Camera & FPP Viewmodel Arm Animation
    if (state.camMode === 'FPP') {
      scene.activeCamera = fppCamera;
      fppRig.setEnabled(true);
      const bob = (keys['KeyW'] || keys['KeyS'] || keys['KeyA'] || keys['KeyD']) && state.mode !== 'STRIKE'
        ? Math.sin(now * 0.012) * 0.03 : 0;
      const desiredFov = state.isAiming ? 0.78 : 1.05;
      fppCamera.fov += (desiredFov - fppCamera.fov) * Math.min(1, dt * 10);
      fppCamera.position.set(u.x, (u.dodgeTimer > 0 ? 1.28 : 1.68) + bob, u.z);
      fppCamera.rotation.set(state.userPitch, state.userYaw, 0);

      // Right hand shows Pithu ball only when holding ball; Left hand shows stone when carrying one!
      const userHasBall = (ball.state === 'HELD' && ball.holder === u);
      fppHeldBall.setEnabled(userHasBall);
      rightArmPivot.setEnabled(userHasBall || state.armThrowAnim > 0);
      if (state.isAiming && userHasBall) {
        rightArmPivot.position.set(0.36, -0.17, 0.22 - state.powerVal * 0.12);
        rightArmPivot.rotation.set(-0.42 * state.powerVal, 0, -0.16);
      } else if (state.armThrowAnim > 0) {
        const p = 1 - state.armThrowAnim / 0.34;
        rightArmPivot.position.set(0.28, -0.22, 0.45 + p * 0.25);
        rightArmPivot.rotation.set(0.65 * p, 0, 0);
      } else {
        rightArmPivot.position.set(0.32, -0.26 + bob * 0.5, 0.42);
        rightArmPivot.rotation.set(0, 0, 0);
      }

      const carrying = !!(u.carryingStone && state.userRole === 'SEEKERS');
      fppCarriedStone.setEnabled(carrying);
      leftArmPivot.setEnabled(carrying);
      if (carrying) leftArmPivot.position.set(-0.32, -0.22 + bob * 0.5, 0.44);
    } else {
      scene.activeCamera = tacCamera;
      fppRig.setEnabled(false);
      tacCamera.setTarget(new BABYLON.Vector3(u.x * 0.5, 1.0, u.z * 0.5));
    }

    updateHUD();

    if (lgSocket && activeRoom && now - lgPhone.lastTel > 80) {
      lgPhone.lastTel = now;
      const stacked = stones.filter(s => s.stacked).length;
      lgSocket.emit('lagori-telemetry', {
        roomCode: activeRoom,
        scoreSeekers: state.scoreSeekers,
        scoreDefenders: state.scoreDefenders,
        stacked,
        role: state.userRole,
        phase: state.mode,
        sub: state.mode === 'STRIKE' ? `Throws Left: ${state.throwsLeft}` : `Stacked: ${stacked} / 7 Stones`
      });
    }
  });

  engine.runRenderLoop(() => scene.render());
  window.addEventListener('resize', () => engine.resize());
})();
