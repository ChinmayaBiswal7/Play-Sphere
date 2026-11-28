  function animate(raceId) {
    if (raceId !== currentRaceId) return; // Stale animation loop self-termination guard
    if (!renderer) return;
    animationFrameId = requestAnimationFrame(() => animate(raceId));

    let delta = clock.getDelta();
    if (window.isGamePaused) {
      delta = 0.0;
    } else {
      delta = Math.min(delta, 0.035); // Smooth 35ms ceiling prevents physics stutter spikes
    }
    window._lastFrameDelta = delta;

    if (typeof window.debugPlayerFlowTransitions === 'function') {
      window.debugPlayerFlowTransitions();
    }

    // Skip hold logic and updates for post-race cutscenes
    if (postRaceActive) {
      if (postRaceState !== "FINAL_RESULTS") {
        if (enterKeyPressed) {
          skipHoldTimer = Math.min(1.0, skipHoldTimer + delta);
          const pBar = document.getElementById('skip-progress-bar');
          if (pBar) pBar.style.width = `${skipHoldTimer * 100}%`;
          if (skipHoldTimer >= 1.0) {
            skipCurrentPostRaceState();
          }
        } else {
          skipHoldTimer = Math.max(0.0, skipHoldTimer - delta * 2.0);
          const pBar = document.getElementById('skip-progress-bar');
          if (pBar) pBar.style.width = `${skipHoldTimer * 100}%`;
        }
      }
      updatePostRaceStateMachine(delta);
    }

    // Pulse green pit guide line HSL colors
    if (pitGuideLine && pitGuideLine.material) {
      pitGuideLine.material.color.setHSL(
        0.35,
        1,
        0.45 + 0.18 * Math.sin(clock.getElapsedTime() * 4.5)
      );
    }

    // Cinematic state-driven pit stop animation sequence!
    if (isPitStopActive) {
      const pPos = playerKart.mesh.position;
      if (playerKart.basePitY === undefined) {
        playerKart.basePitY = pPos.y;
      }
      
      if (pitStopPhase === "CREW_RUNNING") {
        let allArrived = true;
        window.crewRunningTimer = (window.crewRunningTimer || 0.0) + delta;
        pitCrew.forEach(c => {
          c.group.position.lerp(c.target, delta * 8.5);
          c.group.lookAt(pPos);
          if (c.group.position.distanceTo(c.target) > 0.20) {
            allArrived = false;
          }
        });
        if (allArrived || window.crewRunningTimer > 0.6) {
          pitStopPhase = "LIFTING";
          window.crewRunningTimer = 0.0;
          window.pitLiftTimer = 0.0;
          const pPrompt = document.getElementById('pit-prompt-text');
          if (pPrompt) pPrompt.innerText = "LIFTING CAR ON JACKS...";
        }
      } 
      else if (pitStopPhase === "LIFTING") {
        window.pitLiftTimer = (window.pitLiftTimer || 0.0) + delta * 3.2;
        const baseY = playerKart.basePitY || 0.1;
        playerKart.mesh.position.y = baseY + THREE.MathUtils.lerp(0.0, 0.32, Math.min(1.0, window.pitLiftTimer));
        if (window.pitLiftTimer >= 1.0) {
          pitStopPhase = "CHANGING_TYRES";
          const pPrompt = document.getElementById('pit-prompt-text');
          if (pPrompt) pPrompt.innerText = "WHEEL GUNS AT WORK // TYRE CHANGE IN PROGRESS...";
          if (window.ApexAudio && typeof window.ApexAudio.playWheelGun === 'function') {
            window.ApexAudio.playWheelGun();
          }
        }
      }
      else if (pitStopPhase === "CHANGING_TYRES") {
        // Smooth automatic progression (2.2s pitstop) + tap boost
        window.pitQTEProgress = (window.pitQTEProgress || 0.0) + delta * 45.0;
        const pFill = document.getElementById('pit-progress-fill');
        if (pFill) pFill.style.width = `${Math.min(100, window.pitQTEProgress)}%`;

        if (window.pitQTEProgress > 45 && !window.pitGunSecondBurstPlayed) {
          window.pitGunSecondBurstPlayed = true;
          if (window.ApexAudio && typeof window.ApexAudio.playWheelGun === 'function') {
            window.ApexAudio.playWheelGun();
          }
        }

        const progress = window.pitQTEProgress;
        if (playerKart.mesh.wheels) {
          playerKart.mesh.wheels.forEach(w => {
            if (progress > 15 && progress < 55) {
              const t = (progress - 15) / 40;
              w.position.x = w.originalX + Math.sign(w.originalX) * 1.5 * t;
            } else if (progress >= 55 && progress < 90) {
              const t = (progress - 55) / 35;
              w.position.x = w.originalX + Math.sign(w.originalX) * 1.5 * (1.0 - t);
            } else if (progress >= 90) {
              w.position.x = w.originalX;
            }
          });
        }

        // Animate tyre carriers delivering and fitting tyres
        pitCrew.forEach(c => {
          if (c.role && c.role.startsWith('carrier_')) {
            if (progress < 60) {
              c.group.position.lerp(c.target, delta * 5.0);
            } else {
              if (c.group.tyreProp) c.group.tyreProp.visible = false;
              c.group.position.lerp(c.standby, delta * 3.5);
            }
          }
        });

        if (window.pitQTEProgress >= 100.0) {
          window.pitQTEProgress = 100.0;
          window.pitGunSecondBurstPlayed = false;
          pitStopPhase = "LOWERING";
          window.pitLowerTimer = 0.0;
          const pPrompt = document.getElementById('pit-prompt-text');
          if (pPrompt) pPrompt.innerText = "LOWERING CAR ON JACKS...";
          if (window.ApexAudio && typeof window.ApexAudio.playJackDrop === 'function') {
            window.ApexAudio.playJackDrop();
          }
        }
      }
      else if (pitStopPhase === "LOWERING") {
        window.pitLowerTimer = (window.pitLowerTimer || 0.0) + delta * 4.2;
        const baseY = playerKart.basePitY || 0.1;
        playerKart.mesh.position.y = baseY + THREE.MathUtils.lerp(0.32, 0.0, Math.min(1.0, window.pitLowerTimer));
        
        if (playerKart.mesh.wheels) {
          playerKart.mesh.wheels.forEach(w => w.position.x = w.originalX);
        }

        // Crew starts jogging back to standby positions
        pitCrew.forEach(c => {
          c.group.position.lerp(c.standby, delta * 5.5);
          c.group.lookAt(c.standby);
        });

        if (window.pitLowerTimer >= 1.0) {
          pitStopPhase = "RELEASED";
          playerKart.basePitY = undefined;
          completePitStop();
        }
      }
    }

    // Animate running-back crew after they are released from active pit stop
    if (runningBackCrew.length > 0) {
      runningBackCrew.forEach(c => {
        c.group.position.lerp(c.standby, delta * 4.5);
        c.group.lookAt(c.standby);
      });
    }

    // Safety Car movement & flashing lights loop
    if (safetyCarActive && safetyCarMesh) {
      const tLen = trackCurve ? trackCurve.getLength() : 5280.0;
      const scStep = (35.0 * delta) / tLen;
      safetyCarOffset = (safetyCarOffset + scStep) % 1.0;
      
      const scPt = trackCurve.getPointAt(safetyCarOffset);
      const scTang = trackCurve.getTangentAt(safetyCarOffset);
      safetyCarMesh.position.copy(scPt);
      safetyCarMesh.lookAt(scPt.clone().add(scTang));

      // Flashing orange/blue warning lights bar
      const scLight = safetyCarMesh.children.find(c => c.geometry && c.geometry.type === 'BoxGeometry' && c.position.y > 1.3);
      if (scLight) {
        scLight.material.color.setHex(Math.floor(clock.getElapsedTime() * 9.0) % 2 === 0 ? 0xf97316 : 0x3b82f6);
      }

      safetyCarTimer -= delta;
      if (safetyCarTimer <= 0.0) {
        endSafetyCarPeriod();
      }
    }

    if (window.preRaceWalkActive && typeof window.updatePreRaceGridWalk === 'function') {
      window.updatePreRaceGridWalk(delta);
    } else if (isStartingSequence || isRaceActive || (postRaceActive && postRaceState === "FINISHING")) {
      if (isStartingSequence && !window.preRaceWalkActive) {
        updateStartingSequence(delta);
        if (playerKart && typeof updatePlayerPhysics === 'function') {
          updatePlayerPhysics(delta);
        }
      } else {
        if (isRaceActive) updateRaceTimer(delta);
      }

      if (isRaceActive && !isStartingSequence) {
        updatePlayerPhysics(delta);
        updateAIPysics(delta);
        
        // Update tyre wear for all cars
        racers.forEach(car => calculateTyreWear(car, delta));

        racers.forEach(car => {
          const inGarage = car.qualifyingState === "GARAGE";
          const isTimingActive = !isStartingSequence && !inGarage;
          if (isTimingActive) {
            car.lapTimeElapsed = (car.lapTimeElapsed || 0.0) + delta;
          }
        });

        racers.forEach(car => updateCarLap(car, delta));

        // Animate realistic wheel rotation for active cars
        racers.forEach(car => {
          if (car.mesh && car.mesh.wheels) {
            const spinDelta = (car.speed || 0.0) * delta * 2.8;
            car.mesh.wheels.forEach(w => {
              if (w.spinner) {
                w.spinner.rotation.x -= spinDelta;
              }
            });
          }
        });
      }

      // Unified position sorting
      updateRacePositions();
      updateHazardsAndRockets(delta);
      updateCollisionDetection();
      updateParticles(delta);
      updateCameraFollow();
      updateWeatherEvent(delta);
      drawMinimap();
      
      const nowMs = performance.now();
      if (!window._lastHudDomUpdate || (nowMs - window._lastHudDomUpdate) > 100) {
        window._lastHudDomUpdate = nowMs;
        updateLeaderboardHUD();
        updateDebugRacePanel();
      }
      updateRaceDirector(delta); // 🏁 Race Director — VSC, Red Flag, Track Limits, Flags

      // Live-update telemetry panel when open
      if (document.getElementById('hud-telemetry-panel')?.classList.contains('show')) {
        updateTelemetryPanelUI();
      }

      // Visual DRS flap / Active Aero wing animation for player kart!
      if (playerKart && playerKart.mesh && playerKart.mesh.drsFlap) {
        let targetRot = 0.0;
        if (window.f1RegulationEra === '2026') {
          const isStraightZone = (playerKart.currentOffset >= 0.02 && playerKart.currentOffset <= 0.22) || (playerKart.currentOffset >= 0.50 && playerKart.currentOffset <= 0.70);
          targetRot = (isStraightZone && !safetyCarActive) ? -Math.PI / 6 : 0.0;
        } else {
          targetRot = drsActive ? -Math.PI / 6 : 0.0;
        }
        playerKart.mesh.drsFlap.rotation.x = THREE.MathUtils.lerp(
          playerKart.mesh.drsFlap.rotation.x,
          targetRot,
          delta * 6.0
        );
      }

      // Voice listener 15-second automatic timeout window countdown
      if (window.keepListeningForVoice) {
        window.micTimeoutTimer -= delta;
        const micBtn = document.getElementById('hud-mic-btn');
        if (micBtn) micBtn.classList.add('listening');

        if (window.micTimeoutTimer <= 0.0) {
          window.keepListeningForVoice = false;
          pendingRadioQuestion = null;
          if (recognition) {
            try { recognition.stop(); } catch(e) {}
          }
          if (micBtn) micBtn.classList.remove('listening');
          speakEngineerRadio("Microphone listening window closed.", 10);
        }
      }

      // Shift blocked telemetry warning display timer
      if (shiftBlockedHUDTimer > 0.0) {
        shiftBlockedHUDTimer -= delta;
      }
    }

    if (window.skyMesh && camera) {
      window.skyMesh.position.copy(camera.position);
    }

    renderer.render(scene, camera);
  }

  function updateRaceTimer(delta) {
    const pad = (num) => String(num).padStart(2, '0');

    // Practice / Qualifying Countdown Session Clock
    if (currentSessionIndex === 0 || currentSessionIndex === 1) {
      // Only decrement timer if it's still running and we haven't already expired
      if (window.sessionTimeRemaining > 0.0) {
        window.sessionTimeRemaining = Math.max(0.0, window.sessionTimeRemaining - delta);
      }
      
      const sessionLabel = currentSessionIndex === 0 ? "PRACTICE" : "QUALIFYING";
      const totalSecs = Math.floor(window.sessionTimeRemaining);
      const minutes = Math.floor(totalSecs / 60);
      const seconds = totalSecs % 60;
      
      const hudTimeEl = document.getElementById('hud-time');
      if (hudTimeEl) {
        hudTimeEl.innerText = `${sessionLabel}: ${pad(minutes)}:${pad(seconds)}`;
      }

      // Show END SESSION button during practice / qualifying
      if (typeof window.updateEndSessionBtnVisibility === 'function') {
        window.updateEndSessionBtnVisibility();
      }

      // Check session expiry — only fire ONCE when timer first hits 0
      if (window.sessionTimeRemaining <= 0.0 && !window._sessionExpiredFired) {
        window._sessionExpiredFired = true;
        if (currentSessionIndex === 0) {
          // Practice: just notify, keep driving
          if (typeof window.finishPractice === 'function') {
            window.finishPractice();
          } else if (typeof finishPractice === 'function') {
            finishPractice();
          }
        } else {
          // Qualifying: check if any car is still on a timed lap
          const activeTimedCars = racers.filter(r => r.isOnTimedLap);
          if (activeTimedCars.length === 0) {
            if (typeof window.finishQualifying === 'function') {
              window.finishQualifying();
            } else if (typeof finishQualifying === 'function') {
              finishQualifying();
            }
          } else {
            // Show HUD banner warning
            const warningEl = document.getElementById('lights-banner-title');
            const overlay = document.getElementById('f1-starting-lights-overlay');
            if (overlay && warningEl) {
              overlay.classList.remove('hidden');
              overlay.style.display = 'flex';
              warningEl.innerText = "SESSION EXPIRED // FINISHING TIMED LAPS";
            }
          }
        }
      }
    } else {
      // Main Grand Prix Forward Race Timer
      if (window.raceState !== "RACING" && !postRaceActive) {
        const hudTimeEl = document.getElementById('hud-time');
        if (hudTimeEl) {
          hudTimeEl.innerText = "00:00.000";
        }
        return;
      }
      raceTimer = clock.getElapsedTime() - startTime;
      const minutes = Math.floor(raceTimer / 60);
      const seconds = Math.floor(raceTimer % 60);
      const ms = Math.floor((raceTimer % 1) * 100);
      
      const hudTimeEl = document.getElementById('hud-time');
      if (hudTimeEl) {
        hudTimeEl.innerText = `${pad(minutes)}:${pad(seconds)}.${pad(ms)}`;
      }
    }

    // Display the current player lap time, best lap time and delta on the new compact timing widget
    const hPanel = document.getElementById('f1-hud-timing-panel');
    if (hPanel && playerKart) {
      // 1. Session & Position
      const sessionNames = ["PRACTICE", "QUALIFYING", "MAIN GP RACE"];
      if (window.raceState === "RACE_FORMATION") {
        document.getElementById('hud-session-title').innerText = "FORMATION LAP";
        document.getElementById('hud-pos-val').innerText = `P${playerKart.qualifyingPosition || playerKart.posRank || 1}`;
        document.getElementById('hud-current-lap').innerText = "GRID RUN";
      } else {
        document.getElementById('hud-session-title').innerText = sessionNames[currentSessionIndex] || "SESSION";
        document.getElementById('hud-pos-val').innerText = `P${playerKart.posRank || 1}`;
      }

      // 2. Current lap time or state
      if (window.raceState === "RACE_FORMATION") {
        // Handled above
      } else if (currentSessionIndex === 0 || currentSessionIndex === 1) {
        if (playerKart.qualifyingState === "GARAGE") {
          document.getElementById('hud-current-lap').innerText = "IN GARAGE";
        } else if (playerKart.qualifyingState === "PIT_EXIT") {
          document.getElementById('hud-current-lap').innerText = "PIT LANE";
        } else if (playerKart.qualifyingState === "OUT_LAP") {
          document.getElementById('hud-current-lap').innerText = "OUT LAP";
        } else if (playerKart.qualifyingState === "IN_LAP") {
          document.getElementById('hud-current-lap').innerText = "IN LAP";
        } else if (playerKart.qualifyingState === "TIMED_LAP") {
          document.getElementById('hud-current-lap').innerText = formatTimeMMSS(playerKart.lapTimeElapsed || 0.0);
        } else {
          document.getElementById('hud-current-lap').innerText = formatTimeMMSS(playerKart.lapTimeElapsed || 0.0);
        }
      } else {
        document.getElementById('hud-current-lap').innerText = formatTimeMMSS(playerKart.lapTimeElapsed || 0.0);
      }

      // 3. Best lap time
      const bestLapVal = currentSessionIndex === 0 ? playerKart.bestPracticeLap : (currentSessionIndex === 1 ? playerKart.bestQualifyingLap : playerKart.bestLapTime);
      if (bestLapVal && bestLapVal !== Infinity && bestLapVal > 0) {
        document.getElementById('hud-best-lap').innerText = formatTimeMMSS(bestLapVal);
      } else {
        document.getElementById('hud-best-lap').innerText = "--:--.---";
      }

      // 4. Delta (compared to best lap time, using track offset)
      if (bestLapVal && bestLapVal !== Infinity && bestLapVal > 0 && (currentSessionIndex === 2 || playerKart.qualifyingState === "TIMED_LAP")) {
        const expected = bestLapVal * playerKart.currentOffset;
        const diff = playerKart.lapTimeElapsed - expected;
        const sign = diff >= 0 ? "+" : "";
        const deltaEl = document.getElementById('hud-delta');
        deltaEl.innerText = `${sign}${diff.toFixed(3)}`;
        deltaEl.style.color = diff >= 0 ? "#ef4444" : "#10b981"; // Red if slower, Green if faster!
      } else {
        document.getElementById('hud-delta').innerText = "+0.000";
        document.getElementById('hud-delta').style.color = "var(--neon-cyan)";
      }

      // 5. Session progress (Time remaining or Lap count)
      const progressEl = document.getElementById('hud-session-progress');
      if (currentSessionIndex === 0) {
        // Practice: show lap number only (no total), plus time
        const pracLap = playerKart ? (playerKart.completedLaps || 0) : 0;
        const totalSecs = Math.floor(window.sessionTimeRemaining);
        const pMin = Math.floor(totalSecs / 60);
        const pSec = totalSecs % 60;
        progressEl.innerText = `LAP ${pracLap}   TIME ${pad(pMin)}:${pad(pSec)}`;
      } else if (currentSessionIndex === 1) {
        const totalSecs = Math.floor(window.sessionTimeRemaining);
        const minutes = Math.floor(totalSecs / 60);
        const seconds = totalSecs % 60;
        progressEl.innerText = `TIME: ${pad(minutes)}:${pad(seconds)}`;
      } else {
        progressEl.innerText = `LAP: ${Math.min(maxLaps, currentLap)} / ${maxLaps}`;
      }
    }

    // 📡 Broadcast live telemetry to connected phone controller (20Hz)
    const _now = performance.now();
    if (!window._lastF1TelemetrySend || (_now - window._lastF1TelemetrySend) > 50) {
      window._lastF1TelemetrySend = _now;
      const sock = window.socket || (window.parent && window.parent.socket);
      if (sock && sock.connected && playerKart) {
        const gearDisplay = (typeof currentGear !== 'undefined') 
          ? (currentGear === 0 ? "N" : (currentGear === -1 ? "R" : String(currentGear)))
          : "N";
        const rpmVal = typeof currentRPM !== 'undefined' ? Math.floor(currentRPM) : 0;
        const kmh = Math.floor(Math.abs(playerKart.speed || 0) * 4);
        const ersVal = typeof ersBattery !== 'undefined' ? ersBattery : (playerKart.ersBattery || 100);

        sock.emit('f1-telemetry', {
          gear: gearDisplay,
          rpm: rpmVal,
          speed: kmh,
          ers: ersVal,
          lap: (currentSessionIndex === 0 ? (playerKart.completedLaps || 0) : Math.min(maxLaps, currentLap)),
          maxLaps: maxLaps,
          delta: (document.getElementById('hud-delta') ? document.getElementById('hud-delta').innerText : "+0.000"),
          drsAct: !!(typeof drsActive !== 'undefined' ? drsActive : playerKart.drsActive),
          drsAvail: !!(typeof drsAvailable !== 'undefined' ? drsAvailable : playerKart.drsAvailable),
          pitLim: !!(playerKart.pitLimiterActive || (typeof isPitLimiterActive !== 'undefined' && isPitLimiterActive))
        });
      }
    }
  }

  function formatTimeMMSS(time) {
    if (time === Infinity || !time || time === 0.0) return "--:--.---";
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    const ms = Math.floor((time % 1) * 1000);
    const pad = (num) => String(num).padStart(2, '0');
    const padMS = (num) => String(num).padStart(3, '0');
    return `${pad(mins)}:${pad(secs)}.${padMS(ms)}`;
  }
