  // ════ 3D RAIN PARTICLE SYSTEM (Three.js LineSegments) ════
  let rainMesh = null;
  const RAIN_COUNT = 1800;
  let rainPositions = null;
  let rainVelocities = null;

  function init3DRainSystem() {
    if (rainMesh || !scene) return;
    const geom = new THREE.BufferGeometry();
    rainPositions = new Float32Array(RAIN_COUNT * 6); // 2 vertices per streak line
    rainVelocities = new Float32Array(RAIN_COUNT);

    const cPos = (camera && camera.position) ? camera.position : new THREE.Vector3();
    for (let i = 0; i < RAIN_COUNT; i++) {
      const x = cPos.x + (Math.random() - 0.5) * 90;
      const y = Math.random() * 32;
      const z = cPos.z + (Math.random() - 0.5) * 90;
      const len = 1.3 + Math.random() * 0.9;
      
      const idx = i * 6;
      rainPositions[idx]     = x;
      rainPositions[idx + 1] = y;
      rainPositions[idx + 2] = z;

      rainPositions[idx + 3] = x - 0.12; // slight wind slant
      rainPositions[idx + 4] = y - len;
      rainPositions[idx + 5] = z - 0.08;

      rainVelocities[i] = 55.0 + Math.random() * 25.0; // falling speed
    }

    geom.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });

    rainMesh = new THREE.LineSegments(geom, mat);
    rainMesh.name = "f1_3d_rain";
    scene.add(rainMesh);
  }
  window.init3DRainSystem = init3DRainSystem;

  function update3DRain(delta) {
    if (!rainMesh || !rainPositions || !camera) return;
    const cPos = camera.position;
    const posAttr = rainMesh.geometry.attributes.position;
    const pos = posAttr.array;

    for (let i = 0; i < RAIN_COUNT; i++) {
      const idx = i * 6;
      const speed = rainVelocities[i];
      const dy = speed * delta;

      pos[idx + 1] -= dy;
      pos[idx + 4] -= dy;

      // Wrap if fallen below ground level or drifted too far from camera
      if (pos[idx + 4] < 0.05 || Math.abs(pos[idx] - cPos.x) > 55 || Math.abs(pos[idx + 2] - cPos.z) > 55) {
        const nx = cPos.x + (Math.random() - 0.5) * 90;
        const ny = 22.0 + Math.random() * 15.0;
        const nz = cPos.z + (Math.random() - 0.5) * 90;
        const len = 1.3 + Math.random() * 0.9;

        pos[idx]     = nx;
        pos[idx + 1] = ny;
        pos[idx + 2] = nz;

        pos[idx + 3] = nx - 0.12;
        pos[idx + 4] = ny - len;
        pos[idx + 5] = nz - 0.08;
      }
    }
    posAttr.needsUpdate = true;
  }
  window.update3DRain = update3DRain;

  function stop3DRainSystem() {
    if (rainMesh && scene) {
      scene.remove(rainMesh);
      if (rainMesh.geometry) rainMesh.geometry.dispose();
      rainMesh = null;
    }
  }
  window.stop3DRainSystem = stop3DRainSystem;

  // ════ SCREEN VISOR RAIN DROPLETS & BLUR EFFECT ════
  const visorDrops = [];
  let visorCanvas = null;
  let visorCtx = null;

  function startRainVisorFX() {
    visorCanvas = document.getElementById('f1-rain-visor-canvas');
    if (!visorCanvas) return;
    visorCanvas.style.display = 'block';
    visorCanvas.width = window.innerWidth;
    visorCanvas.height = window.innerHeight;
    visorCtx = visorCanvas.getContext('2d');
    visorDrops.length = 0;

    for (let i = 0; i < 65; i++) {
      visorDrops.push({
        x: Math.random() * visorCanvas.width,
        y: Math.random() * visorCanvas.height,
        r: 1.5 + Math.random() * 3.5,
        len: 4 + Math.random() * 14,
        speed: 120 + Math.random() * 220,
        alpha: 0.25 + Math.random() * 0.55
      });
    }
  }
  window.startRainVisorFX = startRainVisorFX;

  function updateRainVisorFX(delta) {
    if (!visorCanvas || !visorCtx || !isRainActive) return;
    if (visorCanvas.width !== window.innerWidth || visorCanvas.height !== window.innerHeight) {
      visorCanvas.width = window.innerWidth;
      visorCanvas.height = window.innerHeight;
    }
    visorCtx.clearRect(0, 0, visorCanvas.width, visorCanvas.height);

    // Subtle edge blur vignette during rain
    const grad = visorCtx.createRadialGradient(
      visorCanvas.width / 2, visorCanvas.height / 2, visorCanvas.height * 0.35,
      visorCanvas.width / 2, visorCanvas.height / 2, visorCanvas.height * 0.75
    );
    grad.addColorStop(0, 'rgba(15,23,42,0.0)');
    grad.addColorStop(1, 'rgba(15,23,42,0.32)');
    visorCtx.fillStyle = grad;
    visorCtx.fillRect(0, 0, visorCanvas.width, visorCanvas.height);

    // Falling / sliding droplets on visor
    visorCtx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
    visorCtx.lineWidth = 1.8;
    visorCtx.lineCap = 'round';

    const pSpeed = (playerKart ? Math.abs(playerKart.speed) : 20.0);
    const speedMult = 1.0 + (pSpeed / 30.0);

    visorDrops.forEach(d => {
      d.y += d.speed * speedMult * delta;
      d.x += (Math.random() - 0.5) * 8.0 * delta;

      if (d.y > visorCanvas.height + 20) {
        d.y = -10;
        d.x = Math.random() * visorCanvas.width;
      }

      visorCtx.beginPath();
      visorCtx.moveTo(d.x, d.y - d.len);
      visorCtx.lineTo(d.x, d.y);
      visorCtx.stroke();

      visorCtx.beginPath();
      visorCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      visorCtx.fillStyle = `rgba(255, 255, 255, ${d.alpha})`;
      visorCtx.fill();
    });
  }
  window.updateRainVisorFX = updateRainVisorFX;

  function stopRainVisorFX() {
    visorCanvas = document.getElementById('f1-rain-visor-canvas');
    if (visorCanvas) {
      visorCanvas.style.display = 'none';
      if (visorCtx) visorCtx.clearRect(0, 0, visorCanvas.width, visorCanvas.height);
    }
    visorDrops.length = 0;
  }
  window.stopRainVisorFX = stopRainVisorFX;

  function updateWeatherEvent(delta) {
    if (!isRaceActive) return;
    const elapsed = clock.getElapsedTime() - startTime;
    if (elapsed > rainTriggerTime && !rainAlertTriggered && window.sessionWillRain) {
      rainAlertTriggered = true;
      isRainActive = true;
      if (scene) {
        scene.background = new THREE.Color(0x1e293b);
        if (scene.fog) {
          scene.fog.color = new THREE.Color(0x1e293b);
          scene.fog.near = 35;
          scene.fog.far = 460;
        }
        if (trackMesh) {
          trackMesh.material.roughness = 0.12; // wet shiny track
          trackMesh.material.metalness = 0.35;
        }
      }
      init3DRainSystem();
      startRainVisorFX();
      speakEngineerRadio("Rain is starting! Track is getting wet. Consider boxing for intermediate or wet tyres.", 80, true);
      pendingRadioQuestion = "rain";
    }

    if (isRainActive) {
      update3DRain(delta);
      updateRainVisorFX(delta);
    }
  }

  let isSpeechListening = false;

  // ════ VOICE CONTROL ENGINE (WEB SPEECH API) ════
  function setupVoiceRecognition() {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      return;
    }
    if (recognition) return;

    try {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        isSpeechListening = true;
        const btn = document.getElementById('hud-mic-btn');
        if (btn) btn.classList.add('listening');
        const term = document.getElementById('hud-voice-terminal');
        if (term) { term.classList.remove('hidden'); term.style.display = 'block'; }
        const statusEl = document.getElementById('voice-terminal-status-text');
        if (statusEl) statusEl.textContent = "LISTENING... SPEAK YOUR COMMAND";
        const dot = document.getElementById('voice-terminal-status-dot');
        if (dot) { dot.style.background = '#22c55e'; dot.style.boxShadow = '0 0 10px #22c55e'; }
      };

      recognition.onend = () => {
        isSpeechListening = false;
        const btn = document.getElementById('hud-mic-btn');
        if (btn) btn.classList.remove('listening');
        const statusEl = document.getElementById('voice-terminal-status-text');
        if (statusEl && !window.keepListeningForVoice) {
          statusEl.textContent = "RADIO STANDBY [PRESS V]";
          const dot = document.getElementById('voice-terminal-status-dot');
          if (dot) { dot.style.background = '#eab308'; dot.style.boxShadow = '0 0 10px #eab308'; }
        }
        
        // Auto-restart recognition only if a multi-turn dialogue question is active
        if (window.keepListeningForVoice && pendingRadioQuestion) {
          if (statusEl) statusEl.textContent = "WAITING FOR RESPONSE...";
          setTimeout(() => {
            try {
              if (window.keepListeningForVoice && pendingRadioQuestion && !isSpeechListening) {
                recognition.start();
              }
            } catch(e) {}
          }, 350);
        }
      };

      recognition.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
        isSpeechListening = false;
        const btn = document.getElementById('hud-mic-btn');
        if (btn) btn.classList.remove('listening');
        const statusEl = document.getElementById('voice-terminal-status-text');
        const dot = document.getElementById('voice-terminal-status-dot');
        if (dot) { dot.style.background = '#ef4444'; dot.style.boxShadow = '0 0 10px #ef4444'; }
        if (event.error === 'not-allowed') {
          if (statusEl) statusEl.textContent = "MIC DENIED — CLICK BUTTONS BELOW";
          speakEngineerRadio("Microphone permission denied. Allow mic access in browser or use quick command buttons.", 50, true);
        } else if (event.error === 'no-speech') {
          if (statusEl) statusEl.textContent = "NO SPEECH DETECTED [PRESS V]";
        }
      };

      recognition.onresult = (event) => {
        if (!event.results || !event.results[0] || !event.results[0][0]) return;
        // 🛡️ Drop audio picked up while speech synthesis is speaking out of speakers!
        if (window.speechSynthesis && window.speechSynthesis.speaking) return;
        const text = event.results[0][0].transcript.toLowerCase();
        const drvVal = document.getElementById('voice-driver-val');
        if (drvVal) drvVal.textContent = `"${text}"`;
        parseVoiceCommand(text);
      };
    } catch(e) {
      console.warn("Voice recognition init error:", e);
    }
  }

  window.sendVoiceCommand = (cmd) => {
    const drvVal = document.getElementById('voice-driver-val');
    if (drvVal) drvVal.textContent = `"${cmd}"`;
    const term = document.getElementById('hud-voice-terminal');
    if (term) { term.classList.remove('hidden'); term.style.display = 'block'; }
    if (typeof parseVoiceCommand === 'function') {
      parseVoiceCommand(cmd.toLowerCase());
    }
  };

  window.toggleVoiceListening = () => {
    const term = document.getElementById('hud-voice-terminal');
    const isTermOpen = term && !term.classList.contains('hidden') && term.style.display !== 'none';

    // If terminal is open and currently listening, close/toggle it
    if (isTermOpen && isSpeechListening) {
      window.keepListeningForVoice = false;
      try { if (recognition) recognition.stop(); } catch(e) {}
      if (term) { term.classList.add('hidden'); term.style.display = 'none'; }
      return;
    }

    // Otherwise, ensure terminal is opened and visible!
    if (term) {
      term.classList.remove('hidden');
      term.style.display = 'block';
    }

    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const statusEl = document.getElementById('voice-terminal-status-text');
      if (statusEl) statusEl.textContent = "VOICE NOT SUPPORTED (USE CHIPS BELOW)";
      speakEngineerRadio("Speech recognition is not supported on this browser. Use the clickable radio options.", 50, true);
      return;
    }

    if (!recognition) {
      setupVoiceRecognition();
    }
    if (!recognition) return;

    if (isSpeechListening) {
      window.keepListeningForVoice = false;
      try {
        recognition.stop();
      } catch(e) {}
    } else {
      try {
        if (window.speechSynthesis && window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        recognition.start();
      } catch(e) {
        try { recognition.stop(); } catch(err) {}
      }
    }
  };

  window.toggleTelemetryPanel = () => {
    const panel = document.getElementById('hud-telemetry-panel');
    const btn = document.getElementById('hud-telemetry-btn');
    if (!panel) return;

    panel.classList.toggle('show');
    if (btn) {
      btn.classList.toggle('active');
    }

    if (panel.classList.contains('show')) {
      speakEngineerRadio("Displaying telemetry diagnostics.", 30, true);
      updateTelemetryPanelUI();
    } else {
      speakEngineerRadio("Telemetry feed disconnected.", 30, true);
    }
  };

  function updateTelemetryPanelUI() {
    const panel = document.getElementById('hud-telemetry-panel');
    if (!panel) return;

    // 1. Calculate color based on tyreWear
    const wearVal = Math.floor(tyreWear);
    let tireColor = '#22c55e'; // Green
    if (wearVal >= 65) {
      tireColor = '#ef4444'; // Red
    } else if (wearVal >= 30) {
      tireColor = '#eab308'; // Yellow
    }

    ['telemetry-wheel-fl', 'telemetry-wheel-fr', 'telemetry-wheel-rl', 'telemetry-wheel-rr'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.setAttribute('fill', tireColor);
    });

    // 2. Calculate color based on carDamage
    const damageVal = Math.floor(carDamage);
    let bodyColor = '#22c55e'; // Green
    if (damageVal >= 50) {
      bodyColor = '#ef4444'; // Red
    } else if (damageVal >= 20) {
      bodyColor = '#eab308'; // Yellow
    }

    // Color nose, front wing, body, sidepods, rear wing
    ['telemetry-front-wing', 'telemetry-nose', 'telemetry-body', 'telemetry-sidepod-l', 'telemetry-sidepod-r', 'telemetry-rear-wing'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.setAttribute('fill', bodyColor);
    });

    // 3. Update text details
    const wearBadge = document.getElementById('telemetry-wear-badge');
    if (wearBadge) wearBadge.innerText = `Wear: ${wearVal}%`;

    const dmgVal = document.getElementById('telemetry-damage-val');
    if (dmgVal) {
      dmgVal.innerText = `${damageVal}%`;
      dmgVal.style.color = bodyColor;
    }

    // 4. Update Tyre Compound Badge
    const badge = document.getElementById('telemetry-tyre-badge');
    const nameEl = document.getElementById('telemetry-tyre-name');
    const lapsEl = document.getElementById('telemetry-tyre-laps');

    if (badge && nameEl && lapsEl) {
      const compoundUpper = activeCompound.toUpperCase();
      nameEl.innerText = compoundUpper;
      
      // Letter badge
      let letter = "M";
      let badgeColor = "#eab308"; // Yellow for Medium
      
      if (activeCompound === 'soft') {
        letter = "S";
        badgeColor = "#ef4444"; // Red
      } else if (activeCompound === 'hard') {
        letter = "H";
        badgeColor = "#ffffff"; // White
      } else if (activeCompound === 'intermediate') {
        letter = "I";
        badgeColor = "#22c55e"; // Green
      } else if (activeCompound === 'wet') {
        letter = "W";
        badgeColor = "#3b82f6"; // Blue
      }

      badge.innerText = letter;
      badge.style.borderColor = badgeColor;
      badge.style.color = badgeColor === '#ffffff' ? '#000' : '#fff';
      badge.style.background = badgeColor === '#ffffff' ? '#fff' : 'transparent';

      // Estimate laps completed (simplified as a fraction of currentOffset / laps)
      const tyreLapsCompleted = Math.max(0, Math.floor(currentLap - 1 + playerKart.currentOffset));
      lapsEl.innerText = `${tyreLapsCompleted} LAPS`;
    }
  }

  let radioQueue = [];
  let isRadioSpeaking = false;
  let currentRadioPriority = 0;
  let activeUtterance = null;
  const recentSpokenRadioMessages = new Map();

  function speakEngineerRadio(msg, priorityLevel = 30, isExplicitResponse = false) {
    if (!('speechSynthesis' in window)) return;
    
    // Convert old true/false priorities
    if (priorityLevel === true) priorityLevel = 100;
    else if (priorityLevel === false) priorityLevel = 30;

    // Suppress repeating identical messages within 45 seconds (unless explicit user response)
    const nowTime = Date.now();
    const lastSpoken = recentSpokenRadioMessages.get(msg) || 0;
    if (!isExplicitResponse && (nowTime - lastSpoken) < 45000) {
      return; // Debounce identical voice messages
    }
    recentSpokenRadioMessages.set(msg, nowTime);

    // Display on HUD radio subtitles instantly
    const subEl = document.getElementById('hud-radio-subtitles');
    if (subEl) {
      subEl.innerText = `"${msg}"`;
    }
    const engVal = document.getElementById('voice-engineer-val');
    if (engVal) {
      engVal.textContent = msg;
    }
    const radioBanner = document.getElementById('hud-radio-banner');
    if (radioBanner) {
      radioBanner.classList.add('show');
      // Hide banner after 5.5 seconds
      clearTimeout(window.radioBannerTimeout);
      window.radioBannerTimeout = setTimeout(() => {
        radioBanner.classList.remove('show');
      }, 5500);
    }

    // Suppress speech synthesis only if user explicitly turned it off in settings
    if (window.voiceSpeechEnabled === false && !isExplicitResponse) {
      return;
    }

    // Interrupt if new message has higher priority than current speaking message!
    if (isRadioSpeaking && priorityLevel > currentRadioPriority) {
      window.speechSynthesis.cancel();
      isRadioSpeaking = false;
      currentRadioPriority = 0;
      activeUtterance = null;
    }

    // Remove duplicates or lower-priority pending messages if a higher priority one arrives
    if (priorityLevel >= 70) {
      radioQueue = radioQueue.filter(item => item.priority >= priorityLevel);
    }

    radioQueue.push({ text: msg, priority: priorityLevel });
    // Sort queue by priority (descending)
    radioQueue.sort((a, b) => b.priority - a.priority);

    processRadioQueue();
  }

  function processRadioQueue() {
    if (isRadioSpeaking || radioQueue.length === 0) return;

    if (window.speechSynthesis.paused) {
      try { window.speechSynthesis.resume(); } catch(e) {}
    }

    isRadioSpeaking = true;
    const msgItem = radioQueue.shift();
    currentRadioPriority = msgItem.priority;

    const utterance = new SpeechSynthesisUtterance(msgItem.text);
    activeUtterance = utterance;
    window._activeRadioUtterance = utterance; // Prevent Chrome GC from cutting off speech mid-sentence

    const voices = window.speechSynthesis.getVoices();
    // Prioritize clear, reliable female English voices (local voices first so they never stutter/break)
    const femaleKeywords = ['Female', 'Zira', 'Jenny', 'Aria', 'Samantha', 'Karen', 'Victoria', 'Tessa', 'Veena', 'Susan', 'Hazel', 'Libby', 'Sonia'];
    let bestVoice = voices.find(v => v.lang.startsWith('en') && v.localService && femaleKeywords.some(k => v.name.includes(k)));
    if (!bestVoice) bestVoice = voices.find(v => v.lang.startsWith('en') && femaleKeywords.some(k => v.name.includes(k)));
    if (!bestVoice) bestVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google UK English Female'));
    if (!bestVoice) bestVoice = voices.find(v => v.lang.startsWith('en') && v.localService);
    if (!bestVoice) bestVoice = voices.find(v => v.lang.startsWith('en'));
    
    if (bestVoice) {
      utterance.voice = bestVoice;
    }

    utterance.volume = (typeof window.radioVolume === 'number') ? Math.max(0.25, Math.min(1.0, window.radioVolume)) : 1.0;
    utterance.pitch = 1.06; // Clear, natural female race engineer tone
    utterance.rate = 0.98;

    // Watchdog in case browser speechSynthesis stalls on onend
    clearTimeout(window._radioWatchdogTimer);
    window._radioWatchdogTimer = setTimeout(() => {
      if (isRadioSpeaking) {
        isRadioSpeaking = false;
        currentRadioPriority = 0;
        activeUtterance = null;
        processRadioQueue();
      }
    }, 6500);

    utterance.onstart = () => {
      isRadioSpeaking = true;
      try {
        if (recognition && isSpeechListening) {
          recognition.stop();
          isSpeechListening = false;
        }
      } catch(e) {}
    };

    utterance.onend = () => {
      activeUtterance = null;
      setTimeout(() => {
        isRadioSpeaking = false;
        currentRadioPriority = 0;
        if (window.keepListeningForVoice && pendingRadioQuestion) {
          try {
            if (recognition && !isSpeechListening) {
              recognition.start();
            }
          } catch(e) {}
        }
        processRadioQueue();
      }, 150);
    };

    utterance.onerror = () => {
      activeUtterance = null;
      isRadioSpeaking = false;
      currentRadioPriority = 0;
      processRadioQueue();
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch(err) {
      console.warn("Speech synthesis error:", err);
      isRadioSpeaking = false;
    }
  }

  function parseVoiceCommand(text) {
    console.log("[VOICE COMMAND RECEIVED]", text, "Pending Question:", pendingRadioQuestion);

    // 1. Interactive QTE confirmations
    if (pendingRadioQuestion === 'crash') {
      if (text.includes("yes") || text.includes("yeah") || text.includes("ok") || text.includes("sure")) {
        pendingRadioQuestion = null;
        window.keepListeningForVoice = false;
        pendingPitStop = true; // Schedule pit lane entry
        speakEngineerRadio("Copy that, boxing this lap.", 70, true);
        return;
      } else if (text.includes("no") || text.includes("nope") || text.includes("stay out")) {
        pendingRadioQuestion = null;
        window.keepListeningForVoice = false;
        speakEngineerRadio("Copy, stay out. Keep pushing.", 70, true);
        return;
      }
    }

    if (pendingRadioQuestion === 'tyres') {
      if (text.includes("yes") || text.includes("yeah") || text.includes("box") || text.includes("pit")) {
        pendingRadioQuestion = null;
        window.keepListeningForVoice = false;
        pendingPitStop = true; // Schedule pit lane entry
        speakEngineerRadio("Copy, boxing this lap for fresh rubber.", 70, true);
        return;
      } else if (text.includes("no") || text.includes("stay out")) {
        pendingRadioQuestion = null;
        window.keepListeningForVoice = false;
        speakEngineerRadio("Copy, stay out. Keep pushing.", 70, true);
        return;
      }
    }

    if (pendingRadioQuestion === 'rain') {
      if (text.includes("yes") || text.includes("yeah") || text.includes("ok") || text.includes("sure")) {
        pendingRadioQuestion = null;
        window.keepListeningForVoice = false;
        activeCompound = 'intermediate';
        window.voiceSelectedCompound = 'intermediate';
        speakEngineerRadio("Copy, boxing for intermediates.", 70, true);
        triggerPitStop();
        return;
      } else if (text.includes("no") || text.includes("nope")) {
        pendingRadioQuestion = null;
        window.keepListeningForVoice = false;
        speakEngineerRadio("Copy, stay out. Be careful on the slicks.", 70, true);
        return;
      }
    }

    if (pendingRadioQuestion === 'tyres_choice') {
      let comp = null;
      if (text.includes("soft") || text.includes("red")) comp = 'soft';
      else if (text.includes("medium") || text.includes("med") || text.includes("yellow")) comp = 'medium';
      else if (text.includes("hard") || text.includes("white")) comp = 'hard';
      else if (text.includes("inter") || text.includes("green")) comp = 'intermediate';
      else if (text.includes("wet") || text.includes("blue")) comp = 'wet';

      if (comp) {
        activeCompound = comp;
        window.voiceSelectedCompound = comp;
        pendingRadioQuestion = null;
        window.keepListeningForVoice = false;
        speakEngineerRadio(`${comp.toUpperCase()} tyres confirmed. Box box box.`, 70, true);
        
        if (typeof window.choosePitCompound === 'function') {
          window.choosePitCompound(comp);
        }
        try { if (recognition) recognition.stop(); } catch(e) {}
        setTimeout(() => {
          const term = document.getElementById('hud-voice-terminal');
          if (term && !window.keepListeningForVoice) {
            term.classList.add('hidden');
            term.style.display = 'none';
          }
        }, 1800);
        return;
      } else {
        // Did not catch valid compound yet; keep 15-second window alive so user can repeat
        window.keepListeningForVoice = true;
        window.micTimeoutTimer = 15.0;
      }
    }

    // Default close listening window for standard single-turn commands
    window.keepListeningForVoice = false;

    // 2. Weather command
    if (text.includes("weather") || text.includes("rain") || text.includes("report")) {
      if (isRainActive) {
        speakEngineerRadio("Track is wet. Rain is falling. Get onto wet tyres immediately.", 30, true);
      } else {
        speakEngineerRadio("Track is dry. Weather is clear. Slicks are the fastest choice.", 30, true);
      }
      return;
    }

    // 3. Gap & Race Updates
    if (text.includes("gap") || text.includes("update") || text.includes("position") || text.includes("ahead") || text.includes("behind")) {
      const sorted = [...racers].sort((a, b) => getRacerScore(b) - getRacerScore(a));
      const playerIdx = sorted.findIndex(r => r.isPlayer);
      const pos = playerIdx + 1;
      
      if (playerIdx === 0) {
        const nextCar = sorted[1];
        speakEngineerRadio(`You are leading! P1. ${nextCar ? nextCar.name : 'The field'} is behind. Keep pushing.`, 30, true);
      } else {
        const carAhead = sorted[playerIdx - 1];
        const aheadGap = ((sorted[playerIdx - 1].currentOffset - playerKart.currentOffset) * 20.0).toFixed(1);
        speakEngineerRadio(`You are P${pos}. ${carAhead.name} is ${Math.abs(aheadGap)} seconds ahead. Push now.`, 30, true);
      }
      return;
    }

    // 4. Combined Command: "Box Soft", "Box Medium", etc.
    if ((text.includes("box") || text.includes("pit")) && (text.includes("soft") || text.includes("medium") || text.includes("med") || text.includes("hard") || text.includes("wet") || text.includes("inter") || text.includes("red") || text.includes("yellow") || text.includes("white") || text.includes("green") || text.includes("blue"))) {
      let comp = 'medium';
      if (text.includes("soft") || text.includes("red")) comp = 'soft';
      else if (text.includes("hard") || text.includes("white")) comp = 'hard';
      else if (text.includes("wet") || text.includes("blue")) comp = 'wet';
      else if (text.includes("inter") || text.includes("green")) comp = 'intermediate';
      
      activeCompound = comp;
      window.voiceSelectedCompound = comp;
      pendingPitStop = true;
      pendingRadioQuestion = null;
      window.keepListeningForVoice = false;
      speakEngineerRadio(`${comp.toUpperCase()} confirmed. Box box box.`, 70, true);
      
      if (typeof window.choosePitCompound === 'function') {
        window.choosePitCompound(comp);
      }
      try { if (recognition) recognition.stop(); } catch(e) {}
      setTimeout(() => {
        const term = document.getElementById('hud-voice-terminal');
        if (term && !window.keepListeningForVoice) {
          term.classList.add('hidden');
          term.style.display = 'none';
        }
      }, 1800);
      return;
    }

    // 5. Box / Pit command alone
    if (text.includes("box") || text.includes("pit")) {
      pendingPitStop = true;
      if (window.voiceSelectedCompound) {
        speakEngineerRadio(`Copy, boxing this lap for ${window.voiceSelectedCompound.toUpperCase()} tyres.`, 70, true);
        pendingRadioQuestion = null;
        window.keepListeningForVoice = false;
        try { if (recognition) recognition.stop(); } catch(e) {}
        setTimeout(() => {
          const term = document.getElementById('hud-voice-terminal');
          if (term && !window.keepListeningForVoice) {
            term.classList.add('hidden');
            term.style.display = 'none';
          }
        }, 1800);
        return;
      }
      pendingRadioQuestion = 'tyres_choice';
      speakEngineerRadio("Copy, boxing this lap. Which compound?", 70, true);
      window.keepListeningForVoice = true;
      window.micTimeoutTimer = 15.0;
      return;
    }

    // 6. Tyre choices alone
    if (text.includes("soft") || text.includes("medium") || text.includes("med") || text.includes("hard") || text.includes("wet") || text.includes("inter") || text.includes("intermediate")) {
      let comp = 'medium';
      if (text.includes("soft")) comp = 'soft';
      else if (text.includes("hard")) comp = 'hard';
      else if (text.includes("wet")) comp = 'wet';
      else if (text.includes("inter") || text.includes("intermediate")) comp = 'intermediate';

      activeCompound = comp;
      window.voiceSelectedCompound = comp;
      pendingRadioQuestion = null;
      window.keepListeningForVoice = false;
      speakEngineerRadio(`Copy, tyres changed to ${comp.toUpperCase()} compound.`, 30, true);
      if (typeof window.choosePitCompound === 'function') {
        window.choosePitCompound(comp);
      }
      try { if (recognition) recognition.stop(); } catch(e) {}
      setTimeout(() => {
        const term = document.getElementById('hud-voice-terminal');
        if (term && !window.keepListeningForVoice) {
          term.classList.add('hidden');
          term.style.display = 'none';
        }
      }, 1800);
      return;
    }

    // 7. Stay out / Cancel pit
    if (text.includes("stay out") || text.includes("cancel") || text.includes("no box") || text.includes("no stop")) {
      pendingPitStop = false;
      pendingRadioQuestion = null;
      window.voiceSelectedCompound = null;
      speakEngineerRadio("Copy, cancelling box. Stay out, push now.", 70, true);
      return;
    }

    // 8. Engine Mode voice commands
    if (text.includes("push") || text.includes("attack") || text.includes("standard") || text.includes("fuel save") || text.includes("save fuel") || text.includes("faster") || text.includes("power")) {
      let mode = 'standard';
      if (text.includes("push") || text.includes("faster") || text.includes("power")) mode = 'push';
      if (text.includes("attack")) mode = 'attack';
      else if (text.includes("save") || text.includes("fuel save")) mode = 'fuel_save';

      currentEngineMode = mode;
      speakEngineerRadio(`Copy, engine mode set to ${mode.toUpperCase()}.`, 30, true);
      
      const hMode = document.getElementById('steering-hud-mode');
      if (hMode) {
        hMode.innerText = mode.toUpperCase();
        hMode.style.color = mode === 'push' || mode === 'attack' ? '#ef4444' : '#06b6d4';
      }
      return;
    }

    // 9. Status & Telemetry command
    if (text.includes("status") || text.includes("telemetry") || text.includes("damage") || text.includes("car")) {
      toggleTelemetryPanel();
      const wearVal = Math.floor(tyreWear);
      const dmgVal = Math.floor(carDamage);
      speakEngineerRadio(`Car status: Tyre wear at ${wearVal} percent. Damage at ${dmgVal} percent.`, 30, true);
      return;
    }

    // 10. DRS activation
    if (text.includes("drs") || text.includes("wing")) {
      triggerDRS();
      return;
    }

    // 11. Radio check
    if (text.includes("radio check") || text.includes("hear me") || text.includes("hello")) {
      speakEngineerRadio("Loud and clear. Five by five, radio channel active.", 10, true);
      return;
    }

    // Default fallthrough
    speakEngineerRadio("Radio static. Say again.", 10, true);
  }


  // ════ DYNAMIC 2D MINIMAP ════
