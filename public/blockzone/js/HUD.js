/**
 * BLOCK ZONE: PUBG-Grade HUD, 1200x1200 Tactical Minimap, Hitmarkers, Damage Vignette & Parachute Telemetry
 */
class HUD {
  constructor() {
    this._alive = document.getElementById('hud-alive');
    this._time = document.getElementById('hud-match-time');
    this._kills = document.getElementById('hud-kills');

    this._hpBar = document.getElementById('hp-bar');
    this._hpNum = document.getElementById('hp-num');
    this._shldBar = document.getElementById('shield-bar');
    this._shldNum = document.getElementById('shield-num');

    this._weaponName = document.getElementById('hud-weapon-name');
    this._ammo = document.getElementById('hud-ammo');
    this._medkitEl = document.getElementById('hud-medkits');

    this._zoneWarn = document.getElementById('hud-zone-warning');
    this._zoneTimer = document.getElementById('hud-zone-timer');

    this._killfeed = document.getElementById('hud-killfeed');
    this._minimap = document.getElementById('minimap-canvas');
    this._mmCtx = this._minimap ? this._minimap.getContext('2d') : null;

    this._zoneFlash = document.getElementById('zone-flash');
    this._damageFlash = document.getElementById('damage-flash');
    this._hitmarker = document.getElementById('hud-hitmarker');
    this._parachuteHud = document.getElementById('parachute-hud');
    this._chuteText = document.getElementById('chute-text');
    this._chuteAlt = document.getElementById('chute-alt');
    this._lootPopup = document.getElementById('loot-popup');
  }

  show() {
    const el = document.getElementById('hud-overlay');
    if (el) el.classList.remove('hidden');
    this.hideParachute();
  }

  reset() {
    if (this._hpBar) this._hpBar.style.width = '100%';
    if (this._shldBar) this._shldBar.style.width = '50%';
    if (this._hpNum) this._hpNum.textContent = '100';
    if (this._shldNum) this._shldNum.textContent = '50';
    if (this._alive) this._alive.textContent = '30';
    if (this._kills) this._kills.textContent = '0';
    if (this._medkitEl) this._medkitEl.textContent = '2';
    if (this._killfeed) this._killfeed.innerHTML = '';
    this.hideParachute();
  }

  update(data) {
    const { hp, maxHp, shield, maxShield, kills, alive, medkits, timeLeft, zoneTime, playerPos, playerYaw, safeZone, landmarks, plane } = data;

    if (this._hpBar) this._hpBar.style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;
    if (this._hpNum) this._hpNum.textContent = Math.ceil(hp);
    if (this._shldBar) this._shldBar.style.width = `${Math.max(0, (shield / maxShield) * 100)}%`;
    if (this._shldNum) this._shldNum.textContent = Math.ceil(shield);

    if (this._alive) this._alive.textContent = alive;
    if (this._kills) this._kills.textContent = kills;
    if (this._medkitEl && medkits !== undefined) this._medkitEl.textContent = medkits;

    if (this._time) {
      const m = Math.floor(timeLeft / 60);
      const s = Math.floor(timeLeft % 60).toString().padStart(2, '0');
      this._time.textContent = `${m}:${s}`;
    }

    if (zoneTime !== undefined && zoneTime < 30 && safeZone && safeZone.state === 'WAITING') {
      if (this._zoneWarn) this._zoneWarn.classList.remove('hidden');
      if (this._zoneTimer) this._zoneTimer.textContent = Math.ceil(zoneTime);
    } else {
      if (this._zoneWarn) this._zoneWarn.classList.add('hidden');
    }

    if (safeZone && playerPos) {
      const dist = Math.hypot(playerPos.x - safeZone.cx, playerPos.z - safeZone.cz);
      const outside = dist > safeZone.radius;
      if (this._zoneFlash) {
        this._zoneFlash.classList.toggle('hidden', !outside);
      }
    }

    this._drawMinimap(playerPos, playerYaw || 0, safeZone, landmarks, plane);
  }

  updateParachute(altitude, chuteDeployed) {
    if (!this._parachuteHud) return;
    this._parachuteHud.classList.remove('hidden');
    if (this._chuteText) this._chuteText.textContent = chuteDeployed ? 'PARACHUTE OPEN' : 'FREE FALL';
    if (this._chuteAlt) this._chuteAlt.textContent = `${Math.max(0, Math.floor(altitude))}m`;
  }

  hideParachute() {
    if (this._parachuteHud) this._parachuteHud.classList.add('hidden');
  }

  showHitMarker(isHeadshot = false) {
    if (!this._hitmarker) return;
    this._hitmarker.style.color = isHeadshot ? '#facc15' : '#ffffff';
    this._hitmarker.classList.remove('hidden');
    clearTimeout(this._hitTimer);
    this._hitTimer = setTimeout(() => {
      if (this._hitmarker) this._hitmarker.classList.add('hidden');
    }, 140);
  }

  showDamageFlash() {
    if (!this._damageFlash) return;
    this._damageFlash.classList.remove('hidden');
    clearTimeout(this._dmgTimer);
    this._dmgTimer = setTimeout(() => {
      if (this._damageFlash) this._damageFlash.classList.add('hidden');
    }, 180);
  }

  _drawMinimap(playerPos, playerYaw, safeZone, landmarks, plane) {
    if (!this._mmCtx) return;
    const ctx = this._mmCtx;
    const W = 180, H = 180;
    const WORLD = 1200;
    const scale = W / WORLD;
    const toMX = (wx) => (wx + WORLD / 2) * scale;
    const toMZ = (wz) => (wz + WORLD / 2) * scale;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0c1f2e';
    ctx.fillRect(0, 0, W, H);

    // Island land square
    const pad = 12;
    ctx.fillStyle = '#24472c';
    ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);

    // Roads cross
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2, pad); ctx.lineTo(W / 2, H - pad);
    ctx.moveTo(pad, H / 2); ctx.lineTo(W - pad, H / 2);
    ctx.stroke();

    // Landmarks
    if (landmarks) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.78)';
      landmarks.forEach(lm => {
        ctx.fillRect(toMX(lm.x) - 2, toMZ(lm.z) - 2, 4, 4);
      });
    }

    // Plane flight path + plane icon
    if (plane && plane.startPos && plane.endPos) {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(toMX(plane.startPos.x), toMZ(plane.startPos.z));
      ctx.lineTo(toMX(plane.endPos.x), toMZ(plane.endPos.z));
      ctx.stroke();
      ctx.setLineDash([]);

      const pmx = toMX(plane.mesh.position.x);
      const pmz = toMZ(plane.mesh.position.z);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(pmx, pmz, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Next White Safe Zone + Current Blue Zone
    if (safeZone) {
      if (safeZone.nextRadius) {
        ctx.beginPath();
        ctx.arc(toMX(safeZone.nextCx), toMZ(safeZone.nextCz), safeZone.nextRadius * scale, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(toMX(safeZone.cx), toMZ(safeZone.cz), safeZone.radius * scale, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Player Marker + Facing Chevron
    if (playerPos) {
      const px = toMX(playerPos.x);
      const pz = toMZ(playerPos.z);
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-playerYaw);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5, 5);
      ctx.lineTo(0, 2);
      ctx.lineTo(-5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Circular mask
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  addKill(killerName, victimName, isPlayerKill = false) {
    if (!this._killfeed) return;
    const entry = document.createElement('div');
    entry.className = 'killfeed-entry';
    if (isPlayerKill) entry.style.borderColor = '#22c55e';
    entry.textContent = `${killerName} ⚔ ${victimName}`;
    this._killfeed.prepend(entry);
    setTimeout(() => { if (entry.parentNode) entry.remove(); }, 5000);
    while (this._killfeed.children.length > 5) {
      this._killfeed.lastChild.remove();
    }
  }

  showLootPickup(itemName) {
    if (!this._lootPopup || !itemName) return;
    this._lootPopup.textContent = `+ ${itemName}`;
    this._lootPopup.classList.remove('hidden');
    clearTimeout(this._lootTimer);
    this._lootTimer = setTimeout(() => {
      if (this._lootPopup) this._lootPopup.classList.add('hidden');
    }, 2000);
  }

  setWeapon(name, ammoClip, ammoReserve) {
    if (this._weaponName) this._weaponName.textContent = name || 'P92 Tactical';
    if (this._ammo) {
      this._ammo.textContent = ammoClip !== undefined ? `${ammoClip} / ${ammoReserve}` : '—';
    }
  }
}
