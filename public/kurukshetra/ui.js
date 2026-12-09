import { CARDS, DECK_ORDER, FORMATIONS } from './config.js';

/**
 * Kurukshetra: Astra Clash 3D — AAA Vedic War Council Splash/Hub + Clash Royale Strategy HUD
 */
export class KurukshetraUI {
  constructor(root, handlers) {
    this.root = root;
    this.h = handlers;
    this.settings = { mode: 'clash', diff: 'commander', formation: 'SHIELD_WALL' };
    this._injectStyles();
    this._mountDOM();
    this._bindEvents();
    this._runSplash();
  }

  _injectStyles() {
    const s = document.createElement('style');
    s.textContent = `
      * { box-sizing: border-box; user-select: none; -webkit-tap-highlight-color: transparent; }
      html, body, #root { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #140b06; font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; color: #fef3c7; }
      #kr-canvas { width: 100%; height: 100%; display: block; outline: none; touch-action: none; }

      /* ---- BATTLE HUD ---- */
      .kr-hud { position: absolute; inset: 0; pointer-events: none; z-index: 10; display: flex; flex-direction: column; justify-content: space-between; padding: 12px 16px; }
      .kr-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
      .kr-card-panel { background: rgba(20, 12, 7, 0.86); backdrop-filter: blur(10px); border: 1px solid rgba(245, 158, 11, 0.38); border-radius: 14px; padding: 8px 14px; box-shadow: 0 10px 26px rgba(0,0,0,0.55); pointer-events: auto; }
      .kr-scorebug { display: flex; align-items: center; gap: 18px; margin: 0 auto; }
      .kr-crown-val { font-family: 'Orbitron', sans-serif; font-size: 22px; font-weight: 900; }
      .kr-timer { font-family: 'Orbitron', sans-serif; font-size: 20px; font-weight: 900; color: #fde047; }
      .kr-icon-btn { background: rgba(20,12,7,0.88); border: 1px solid rgba(251,191,36,0.3); color: #fef3c7; border-radius: 9px; padding: 7px 11px; font-size: 11px; font-weight: 800; cursor: pointer; pointer-events: auto; }
      .kr-icon-btn:hover { background: rgba(245,158,11,0.25); border-color: #fbbf24; }
      .kr-toast { position: fixed; top: 15%; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, rgba(217,119,6,0.94), rgba(124,45,18,0.94)); border: 2px solid #fde047; color: #fff; font-family: 'Cinzel Decorative', serif; font-size: 17px; font-weight: 700; padding: 7px 22px; border-radius: 999px; z-index: 20; pointer-events: none; box-shadow: 0 8px 26px rgba(0,0,0,0.6); }

      /* Bottom Command Deck */
      .kr-bottom { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; }
      .kr-vyuh-box { display: flex; flex-direction: column; gap: 6px; min-width: 190px; }
      .kr-vyuh-btn { padding: 8px 12px; border-radius: 10px; border: 1.5px solid #fbbf24; background: linear-gradient(135deg, rgba(245,158,11,0.22), rgba(20,12,7,0.9)); color: #fff; font-size: 12px; font-weight: 800; cursor: pointer; text-align: left; }
      .kr-shankh-btn { padding: 9px 12px; border-radius: 10px; border: 1.5px solid #38bdf8; background: linear-gradient(135deg, #0284c7, #0369a1); color: #fff; font-size: 12px; font-weight: 900; cursor: pointer; }
      .kr-shankh-btn:disabled { opacity: 0.45; cursor: not-allowed; filter: grayscale(0.7); }

      .kr-hand-deck { margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 7px; padding: 10px 14px; }
      .kr-cards-row { display: flex; gap: 8px; align-items: flex-end; }
      .kr-hand-card { width: 88px; height: 108px; border-radius: 12px; border: 2px solid rgba(251,191,36,0.35); background: linear-gradient(160deg, #29180d 0%, #140c06 100%); display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 6px 5px; cursor: pointer; position: relative; transition: transform 0.12s, border-color 0.12s; }
      .kr-hand-card:hover { transform: translateY(-4px); border-color: #fde047; }
      .kr-hand-card.selected { transform: translateY(-9px); border-color: #4ade80; box-shadow: 0 0 20px rgba(74,222,128,0.55); }
      .kr-hand-card.locked { opacity: 0.45; filter: grayscale(0.6); }
      .kr-cost-orb { position: absolute; top: -7px; left: -6px; width: 24px; height: 24px; border-radius: 50%; background: linear-gradient(135deg, #a855f7, #6d28d9); border: 2px solid #fde047; font-size: 12px; font-weight: 900; display: flex; align-items: center; justify-content: center; color: #fff; }
      .kr-karma-wrap { width: 100%; max-width: 380px; display: flex; align-items: center; gap: 10px; }
      .kr-karma-bar { flex: 1; height: 14px; background: rgba(0,0,0,0.72); border-radius: 999px; border: 1.5px solid rgba(192,132,252,0.6); overflow: hidden; }
      .kr-karma-fill { height: 100%; width: 50%; background: linear-gradient(90deg, #9333ea, #c084fc, #f472b6); transition: width 0.06s linear; }

      /* ---- SPLASH & WAR COUNCIL HUB ---- */
      .kr-splash { position: absolute; inset: 0; z-index: 50; background: radial-gradient(circle at 50% 35%, #381e0d 0%, #110905 82%); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; text-align: center; transition: opacity 0.35s; }
      .kr-crest { width: 94px; height: 94px; border-radius: 26px; background: linear-gradient(135deg, #f59e0b, #b45309); display: flex; align-items: center; justify-content: center; font-size: 46px; box-shadow: 0 0 48px rgba(245,158,11,0.45); margin-bottom: 18px; }
      .kr-load-track { width: 340px; max-width: 85vw; height: 8px; background: rgba(255,255,255,0.12); border-radius: 999px; overflow: hidden; margin-top: 20px; border: 1px solid rgba(251,191,36,0.3); }
      .kr-load-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #f59e0b, #fde047); transition: width 0.1s linear; }

      .kr-home { position: absolute; inset: 0; z-index: 35; background: linear-gradient(135deg, rgba(17,9,5,0.88) 0%, rgba(38,20,10,0.62) 55%, rgba(17,9,5,0.92) 100%); backdrop-filter: blur(5px); display: flex; flex-direction: column; justify-content: space-between; padding: 18px 26px; pointer-events: auto; }
      .kr-home-hdr { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(251,191,36,0.22); padding-bottom: 12px; gap: 12px; }
      .kr-tabs { display: flex; gap: 8px; }
      .kr-tab { padding: 8px 16px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.16); background: rgba(255,255,255,0.05); color: #fde68a; font-family: 'Orbitron', sans-serif; font-size: 12px; font-weight: 800; cursor: pointer; }
      .kr-tab.active { background: rgba(245,158,11,0.28); border-color: #fbbf24; color: #fff; }
      .kr-home-body { flex: 1; display: grid; grid-template-columns: 1.55fr 1fr; gap: 20px; padding: 18px 0; overflow-y: auto; align-items: start; }
      .kr-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .kr-mode-card { background: rgba(24,14,8,0.88); border: 1.5px solid rgba(255,255,255,0.14); border-radius: 16px; padding: 16px; cursor: pointer; text-align: left; position: relative; transition: all 0.15s; }
      .kr-mode-card.active { border-color: #fbbf24; background: linear-gradient(145deg, rgba(217,119,6,0.26), rgba(20,12,7,0.92)); box-shadow: 0 0 22px rgba(245,158,11,0.24); }
      .kr-roster-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
      .kr-btn-gold { background: linear-gradient(135deg, #f59e0b, #d97706); color: #fff; border: none; border-radius: 12px; padding: 11px 28px; font-size: 15px; font-weight: 900; letter-spacing: 0.7px; cursor: pointer; box-shadow: 0 6px 20px rgba(217,119,6,0.45); pointer-events: auto; }
      .kr-btn-sec { background: rgba(255,255,255,0.1); color: #fef3c7; border: 1px solid rgba(255,255,255,0.22); border-radius: 12px; padding: 10px 20px; font-size: 13px; font-weight: 700; cursor: pointer; pointer-events: auto; }
      .kr-pill-row { display: flex; gap: 8px; margin: 8px 0 14px; }
      .kr-pill { flex: 1; padding: 8px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.16); background: rgba(255,255,255,0.05); color: #fef3c7; font-weight: 700; font-size: 12px; cursor: pointer; text-align: center; }
      .kr-pill.active { background: rgba(245,158,11,0.28); border-color: #fbbf24; color: #fff; }
      .kr-modal-bg { position: absolute; inset: 0; background: rgba(12,7,4,0.82); backdrop-filter: blur(8px); z-index: 45; display: flex; align-items: center; justify-content: center; padding: 18px; pointer-events: auto; }
      .kr-modal { background: linear-gradient(160deg, #28170c 0%, #140b06 100%); border: 1px solid rgba(251,191,36,0.45); border-radius: 22px; padding: 26px 32px; max-width: 480px; width: 100%; text-align: center; }
      .kr-hidden { display: none !important; }
      @media (max-width: 820px) {
        .kr-home-body { grid-template-columns: 1fr; }
        .kr-roster-grid { grid-template-columns: repeat(2, 1fr); }
        .kr-hand-card { width: 70px; height: 92px; }
      }
    `;
    document.head.appendChild(s);
  }

  _mountDOM() {
    this.root.innerHTML = `
      <canvas id="kr-canvas"></canvas>
      <div class="kr-toast kr-hidden" id="kr-toast">SHANKH WARCRY!</div>

      <!-- Battle HUD -->
      <div class="kr-hud kr-hidden" id="kr-hud">
        <div class="kr-top">
          <div class="kr-card-panel">
            <div style="font-size:10px;color:#fbbf24;font-weight:800;letter-spacing:1.2px;" id="kr-mode-badge">DHARMA CLASH</div>
            <div style="font-size:12px;font-weight:800;" id="kr-karma-rate">1x PRANA KARMA</div>
          </div>

          <div class="kr-card-panel kr-scorebug">
            <div style="text-align:center;">
              <div style="font-size:10px;color:#60a5fa;font-weight:800;">PANDAVA (YOU)</div>
              <div class="kr-crown-val" style="color:#60a5fa;" id="kr-p-crowns">👑 0</div>
            </div>
            <div style="text-align:center;border-left:1px solid rgba(255,255,255,0.14);border-right:1px solid rgba(255,255,255,0.14);padding:0 14px;">
              <div style="font-size:10px;color:#cbd5e1;font-weight:800;">BATTLE TIME</div>
              <div class="kr-timer" id="kr-timer">03:00</div>
            </div>
            <div style="text-align:center;">
              <div style="font-size:10px;color:#f87171;font-weight:800;">KAURAVA AI</div>
              <div class="kr-crown-val" style="color:#f87171;" id="kr-e-crowns">👑 0</div>
            </div>
          </div>

          <div style="display:flex;gap:7px;">
            <button class="kr-icon-btn" id="kr-btn-spd">1x SPD</button>
            <button class="kr-icon-btn" id="kr-btn-sfx">SFX: ON</button>
            <button class="kr-icon-btn" id="kr-btn-pause">PAUSE</button>
            <button class="kr-icon-btn" id="kr-btn-exit">EXIT</button>
          </div>
        </div>

        <div class="kr-bottom">
          <!-- Left: Unique Ancient Vyuh Formation + Shankh Warhorn -->
          <div class="kr-card-panel kr-vyuh-box">
            <div style="font-size:10px;color:#fbbf24;font-weight:800;letter-spacing:1px;">VEDIC COMMANDS</div>
            <button class="kr-vyuh-btn" id="kr-btn-vyuh">🛡️ Kavach (Q)<br/><span style="font-size:10px;color:#cbd5e1;font-weight:600;">-25% Incoming Damage</span></button>
            <button class="kr-shankh-btn" id="kr-btn-shankh">🐚 BLOW SHANKH (R)</button>
          </div>

          <!-- Center: Clash Royale 4-Card Hand + Next + Prana Karma Bar -->
          <div class="kr-card-panel kr-hand-deck">
            <div class="kr-cards-row" id="kr-hand-row"></div>
            <div class="kr-karma-wrap">
              <span style="font-family:'Orbitron',sans-serif;font-weight:900;font-size:15px;color:#e879f9;" id="kr-karma-num">5</span>
              <div class="kr-karma-bar"><div class="kr-karma-fill" id="kr-karma-fill"></div></div>
              <span style="font-size:11px;color:#cbd5e1;font-weight:800;" id="kr-next-card">NEXT: 🏹</span>
            </div>
          </div>

          <div class="kr-card-panel" style="min-width:170px;font-size:11px;line-height:1.5;color:#cbd5e1;">
            <b style="color:#fbbf24;">DEPLOY:</b> Select Card (<span style="color:#fde047;">1-4</span>)<br/>then click on Battlefield.<br/>
            <b style="color:#38bdf8;">ASTRAS:</b> Cast anywhere!
          </div>
        </div>
      </div>

      <!-- 1. Splash Screen -->
      <div class="kr-splash" id="kr-splash">
        <div class="kr-crest">☸️</div>
        <h1 style="font-family:'Cinzel Decorative',serif;font-size:38px;margin:0;color:#fde047;">KURUKSHETRA</h1>
        <div style="font-size:13px;letter-spacing:2.4px;color:#fb923c;font-weight:800;margin-top:4px;">ASTRA CLASH 3D • REAL-TIME STRATEGY ARENA</div>
        <div class="kr-load-track"><div class="kr-load-fill" id="kr-load-fill"></div></div>
        <div style="font-size:12px;color:#cbd5e1;margin-top:14px;">Summoning Gajaraja elephants, Ratha chariots & celestial Astras...</div>
      </div>

      <!-- 2. Multi-Tab War Council Hub -->
      <div class="kr-home kr-hidden" id="kr-home">
        <div class="kr-home-hdr">
          <div>
            <div style="font-family:'Cinzel Decorative',serif;font-size:24px;color:#fde047;">KURUKSHETRA 3D</div>
            <div style="font-size:11px;color:#fb923c;font-weight:800;">VEDIC STRATEGY • TWO-BRIDGE CLASH ARENA</div>
          </div>
          <div class="kr-tabs" id="kr-tabs">
            <button class="kr-tab active" data-tab="modes">BATTLE MODES</button>
            <button class="kr-tab" data-tab="cards">ASTRA & TROOP CODEX</button>
            <button class="kr-tab" data-tab="settings">SETTINGS</button>
          </div>
          <div class="kr-card-panel" style="font-size:12px;font-weight:800;">
            ⚔️ RANK: <span style="color:#fde047;">SENAPATI</span>
          </div>
        </div>

        <div class="kr-home-body">
          <div>
            <div id="kr-pane-modes">
              <div class="kr-grid-2" id="kr-mode-grid">
                <div class="kr-mode-card active" data-mode="clash">
                  <div style="font-family:'Orbitron',sans-serif;font-size:16px;font-weight:900;color:#fde047;">DHARMA CLASH</div>
                  <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Classic 3-minute 3-tower strategy duel with Double Karma final minute.</div>
                </div>
                <div class="kr-mode-card" data-mode="blitz">
                  <div style="font-family:'Orbitron',sans-serif;font-size:16px;font-weight:900;color:#fb923c;">MAHAYUDDHA 2X BLITZ</div>
                  <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Double Karma speed from second 1! Non-stop elephants & Agni Astras.</div>
                </div>
              </div>
              <div class="kr-card-panel" style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <div style="font-size:11px;color:#fbbf24;font-weight:800;">WAR COUNCIL ORDERS</div>
                  <div style="font-size:15px;font-weight:900;margin-top:2px;" id="kr-hub-summary">DHARMA CLASH • COMMANDER AI • KAVACH VYUH</div>
                </div>
                <button class="kr-btn-gold" id="kr-play-btn">ENTER BATTLEFIELD ▶</button>
              </div>
            </div>

            <div id="kr-pane-cards" class="kr-hidden">
              <div class="kr-roster-grid">
                ${DECK_ORDER.map(id => {
                  const c = CARDS[id];
                  return `<div class="kr-card-panel" style="text-align:center;padding:10px;">
                    <div style="font-size:26px;">${c.icon}</div>
                    <div style="font-weight:900;font-size:12px;color:#fde047;margin-top:3px;">${c.name}</div>
                    <div style="font-size:10px;color:#c084fc;font-weight:800;">${c.karma} KARMA • ${c.role}</div>
                    <div style="font-size:10px;color:#cbd5e1;margin-top:4px;">${c.desc}</div>
                  </div>`;
                }).join('')}
              </div>
            </div>

            <div id="kr-pane-settings" class="kr-hidden">
              <div class="kr-card-panel">
                <div style="font-size:11px;color:#fbbf24;font-weight:800;">AI WARLORD DIFFICULTY</div>
                <div class="kr-pill-row" id="kr-diff-row">
                  <div class="kr-pill" data-diff="casual">Casual</div>
                  <div class="kr-pill active" data-diff="commander">Commander</div>
                  <div class="kr-pill" data-diff="maharathi">Maharathi</div>
                </div>
                <div style="font-size:11px;color:#fbbf24;font-weight:800;">STARTING VYUH FORMATION</div>
                <div class="kr-pill-row" id="kr-vyuh-row">
                  <div class="kr-pill active" data-vyuh="SHIELD_WALL">🛡️ Kavach (-25% Dmg)</div>
                  <div class="kr-pill" data-vyuh="GARUDA_WEDGE">🦅 Garuda (+28% Spd)</div>
                  <div class="kr-pill" data-vyuh="AGNI_FURY">🔥 Agni (+24% Atk)</div>
                </div>
              </div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="kr-card-panel">
              <div style="font-size:11px;color:#fbbf24;font-weight:800;">UNIQUE VEDIC MECHANICS</div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:4px;line-height:1.5;">
                • <b>Vyuh Formations (Q):</b> Swap battlefield stance dynamically between Shield Wall, Garuda Speed Wedge, and Agni Fury!<br/>
                • <b>Panchajanya Shankh (R):</b> Blow the war conch every 30s to rally all troops with a golden shockwave!
              </div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(251,191,36,0.2);padding-top:12px;">
          <button class="kr-btn-sec" id="kr-hub-exit">◀ BACK TO PLAYSPHERE</button>
          <button class="kr-btn-gold" id="kr-play-btn2">START BATTLE ▶</button>
        </div>
      </div>

      <!-- Result / Pause Modal -->
      <div class="kr-modal-bg kr-hidden" id="kr-res-modal">
        <div class="kr-modal">
          <div id="kr-res-tag" style="font-size:11px;font-weight:800;letter-spacing:2px;color:#fbbf24;">BATTLE ENDED</div>
          <h2 style="font-family:'Cinzel Decorative',serif;font-size:30px;margin:8px 0;color:#fde047;" id="kr-res-title">VICTORY!</h2>
          <p style="font-size:13px;color:#cbd5e1;margin-bottom:18px;" id="kr-res-desc">You shattered the Kaurava Citadel!</p>
          <div style="display:flex;gap:12px;justify-content:center;">
            <button class="kr-btn-sec" id="kr-res-menu">WAR COUNCIL</button>
            <button class="kr-btn-gold" id="kr-res-next">PLAY AGAIN</button>
          </div>
        </div>
      </div>
    `;
  }

  _runSplash() {
    const sp = document.getElementById('kr-splash');
    const fill = document.getElementById('kr-load-fill');
    let pct = 0;
    const iv = setInterval(() => {
      pct = Math.min(100, pct + 16);
      if (fill) fill.style.width = `${pct}%`;
      if (pct >= 100) {
        clearInterval(iv);
        setTimeout(() => {
          sp.style.opacity = '0';
          setTimeout(() => {
            sp.classList.add('kr-hidden');
            document.getElementById('kr-home').classList.remove('kr-hidden');
          }, 280);
        }, 120);
      }
    }, 75);
  }

  _bindEvents() {
    document.querySelectorAll('#kr-tabs .kr-tab').forEach(t => {
      t.addEventListener('click', () => {
        document.querySelectorAll('#kr-tabs .kr-tab').forEach(x => x.classList.remove('active'));
        t.classList.add('active');
        ['modes', 'cards', 'settings'].forEach(p => {
          document.getElementById('kr-pane-' + p).classList.toggle('kr-hidden', p !== t.dataset.tab);
        });
      });
    });

    document.querySelectorAll('#kr-mode-grid .kr-mode-card').forEach(c => {
      c.addEventListener('click', () => {
        document.querySelectorAll('#kr-mode-grid .kr-mode-card').forEach(x => x.classList.remove('active'));
        c.classList.add('active');
        this.settings.mode = c.dataset.mode;
        this._refreshHubSummary();
      });
    });

    document.querySelectorAll('#kr-diff-row .kr-pill').forEach(p => {
      p.addEventListener('click', () => {
        document.querySelectorAll('#kr-diff-row .kr-pill').forEach(x => x.classList.remove('active'));
        p.classList.add('active');
        this.settings.diff = p.dataset.diff;
        this._refreshHubSummary();
      });
    });

    document.querySelectorAll('#kr-vyuh-row .kr-pill').forEach(p => {
      p.addEventListener('click', () => {
        document.querySelectorAll('#kr-vyuh-row .kr-pill').forEach(x => x.classList.remove('active'));
        p.classList.add('active');
        this.settings.formation = p.dataset.vyuh;
        this._refreshHubSummary();
      });
    });

    const launch = () => {
      document.getElementById('kr-home').classList.add('kr-hidden');
      document.getElementById('kr-hud').classList.remove('kr-hidden');
      this.h.onStartBattle(this.settings);
    };
    document.getElementById('kr-play-btn').addEventListener('click', launch);
    document.getElementById('kr-play-btn2').addEventListener('click', launch);
    document.getElementById('kr-hub-exit').addEventListener('click', () => { window.location.href = '/'; });
    document.getElementById('kr-btn-exit').addEventListener('click', () => {
      document.getElementById('kr-hud').classList.add('kr-hidden');
      document.getElementById('kr-home').classList.remove('kr-hidden');
      this.h.onReturnHub();
    });
    document.getElementById('kr-btn-vyuh').addEventListener('click', () => this.h.onCycleFormation());
    document.getElementById('kr-btn-shankh').addEventListener('click', () => this.h.onBlowShankh());
    document.getElementById('kr-btn-spd').addEventListener('click', (e) => {
      const spd = this.h.onToggleSpeed();
      e.currentTarget.textContent = `${spd}x SPD`;
    });
    document.getElementById('kr-btn-sfx').addEventListener('click', (e) => {
      const on = this.h.onToggleSfx();
      e.currentTarget.textContent = on ? 'SFX: ON' : 'SFX: OFF';
    });
    document.getElementById('kr-btn-pause').addEventListener('click', () => this.h.onTogglePause());
    document.getElementById('kr-res-menu').addEventListener('click', () => {
      document.getElementById('kr-res-modal').classList.add('kr-hidden');
      document.getElementById('kr-hud').classList.add('kr-hidden');
      document.getElementById('kr-home').classList.remove('kr-hidden');
      this.h.onReturnHub();
    });
    document.getElementById('kr-res-next').addEventListener('click', () => {
      document.getElementById('kr-res-modal').classList.add('kr-hidden');
      this.h.onModalNext();
    });
  }

  _refreshHubSummary() {
    const f = FORMATIONS[this.settings.formation];
    document.getElementById('kr-hub-summary').textContent =
      `${this.settings.mode.toUpperCase()} • ${this.settings.diff.toUpperCase()} AI • ${f ? f.label.toUpperCase() : ''}`;
  }

  renderHand(handIds, nextId, selectedIdx, karma) {
    const row = document.getElementById('kr-hand-row');
    row.innerHTML = handIds.map((id, idx) => {
      const c = CARDS[id];
      const sel = idx === selectedIdx ? 'selected' : '';
      const lock = karma < c.karma ? 'locked' : '';
      return `<div class="kr-hand-card ${sel} ${lock}" data-idx="${idx}">
        <span class="kr-cost-orb">${c.karma}</span>
        <span style="font-size:26px;margin-top:8px;">${c.icon}</span>
        <div style="text-align:center;">
          <div style="font-size:10px;font-weight:900;color:#fde047;">${c.name}</div>
          <div style="font-size:9px;color:#cbd5e1;">[${idx + 1}] ${c.role.split(' ')[0]}</div>
        </div>
      </div>`;
    }).join('');
    row.querySelectorAll('.kr-hand-card').forEach(el => {
      el.addEventListener('click', () => this.h.onSelectHandCard(parseInt(el.dataset.idx, 10)));
    });
    const nc = CARDS[nextId];
    document.getElementById('kr-next-card').textContent = `NEXT: ${nc ? nc.icon : ''}`;
  }

  updateBattleHUD({ karma, timeLeft, pCrowns, eCrowns, doubleKarma, formationId, shankhReady, shankhCd }) {
    document.getElementById('kr-karma-num').textContent = Math.floor(karma);
    document.getElementById('kr-karma-fill').style.width = `${(karma / 10) * 100}%`;
    const m = Math.floor(timeLeft / 60), s = Math.floor(timeLeft % 60).toString().padStart(2, '0');
    document.getElementById('kr-timer').textContent = `${m}:${s}`;
    document.getElementById('kr-p-crowns').textContent = `👑 ${pCrowns}`;
    document.getElementById('kr-e-crowns').textContent = `👑 ${eCrowns}`;
    document.getElementById('kr-karma-rate').textContent = doubleKarma ? '🔥 2x DOUBLE KARMA!' : '1x PRANA KARMA';

    const f = FORMATIONS[formationId] || FORMATIONS.SHIELD_WALL;
    document.getElementById('kr-btn-vyuh').innerHTML = `${f.icon} ${f.label} (Q)<br/><span style="font-size:10px;color:#cbd5e1;font-weight:600;">${f.desc}</span>`;

    const sh = document.getElementById('kr-btn-shankh');
    sh.disabled = !shankhReady;
    sh.textContent = shankhReady ? '🐚 BLOW SHANKH (R)' : `🐚 SHANKH (${Math.ceil(shankhCd)}s)`;
  }

  showToast(msg, ms = 1400) {
    const el = document.getElementById('kr-toast');
    el.textContent = msg;
    el.classList.remove('kr-hidden');
    clearTimeout(this._t);
    this._t = setTimeout(() => el.classList.add('kr-hidden'), ms);
  }

  showModal(tag, title, desc, nextTxt) {
    document.getElementById('kr-res-tag').textContent = tag;
    document.getElementById('kr-res-title').textContent = title;
    document.getElementById('kr-res-desc').textContent = desc;
    document.getElementById('kr-res-next').textContent = nextTxt;
    document.getElementById('kr-res-modal').classList.remove('kr-hidden');
  }
}
