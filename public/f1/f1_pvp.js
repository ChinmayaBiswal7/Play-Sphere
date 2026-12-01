/**
 * APEX STARS: Chibi F1 — Real-time Online PvP Sync Module
 * Reuses the native Grand Prix setup screens and launches 1v1 racing directly.
 */
(function () {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const roomCode = params.get('room');

  // Only activate PvP sync if explicitly in PvP mode (from multiplayer lobby or challenge)
  const isActualPvP = (sessionStorage.getItem('ps_match_role') === 'host' || sessionStorage.getItem('ps_match_role') === 'guest' || window.location.hash === '#host' || window.location.hash === '#guest' || params.get('mode') === 'pvp');

  if (!roomCode || !isActualPvP) return;

  console.log(`[F1 PvP] Intercepting startup for PvP Room: ${roomCode}`);

  window.matchMode = 'PVP';
  window.cricketPvPRole = (sessionStorage.getItem('ps_match_role') === 'host' || window.location.hash === '#host') ? 'host' : 'guest';

  // Wait for game state to be ready
  const pollTimer = setInterval(() => {
    if (window.socket && window.f1SetupGame && window.openGrandPrixSetup) {
      clearInterval(pollTimer);
      initF1PvP();
    }
  }, 100);

  function initF1PvP() {
    console.log("[F1 PvP] Initializing network sync layer...");

    // Join the socket room
    window.socket.emit('ps-game-join', {
      roomCode: roomCode,
      game: 'f1',
      isHost: window.cricketPvPRole === 'host'
    });

    // Show native Grand Prix Setup screen
    if (typeof window.openGrandPrixSetup === 'function') {
      window.openGrandPrixSetup();
    }

    // Hijack startGrandPrixWeekend
    const originalStartGP = window.startGrandPrixWeekend;
    window.startGrandPrixWeekend = function () {
      if (window.cricketPvPRole === 'host') {
        window.socket.emit('ps-game-message', {
          roomCode: roomCode,
          event: 'f1-start-race',
          data: {
            trackId: window.weekendConfig.selectedTrackId,
            hostTeamId: window.weekendConfig.selectedTeamId,
            hostDriverId: window.weekendConfig.selectedDriverId,
            raceLaps: window.weekendConfig.raceLaps,
            difficulty: window.weekendConfig.difficulty
          }
        });
        document.getElementById('grandPrixSetupScreen').style.display = 'none';
        launchF1Race(window.weekendConfig.selectedTrackId, window.weekendConfig.selectedTeamId, window.weekendConfig.selectedDriverId, window.weekendConfig.raceLaps);
      }
    };

    // Hijack continue step to update button for guest
    const originalRenderStep = window.gpRenderStep;
    window.gpRenderStep = function (step) {
      if (typeof originalRenderStep === 'function') {
        originalRenderStep(step);
      }

      if (window.cricketPvPRole === 'guest') {
        const contBtn = document.getElementById('gp-btn-continue');
        if (contBtn && step === 4) {
          contBtn.innerText = "WAITING FOR HOST TO START...";
          contBtn.disabled = true;
          contBtn.style.opacity = '0.5';
          contBtn.onclick = null;
        }
      }
    };

    bindPvPSocketListeners();
  }

  let f1SyncInterval = null;

  function launchF1Race(trackId, teamId, driverId, raceLaps) {
    console.log(`[F1 PvP] Launching Race. Track: ${trackId}, Team: ${teamId}, Driver: ${driverId}, Laps: ${raceLaps}`);

    // Lock in configurations
    window.f1SetActiveTrack(trackId);
    window.f1SetSelectedTeamIndex(teamId);
    if (typeof window.f1SetCurrentSessionIndex === 'function') {
      window.f1SetCurrentSessionIndex(2); // Main Grand Prix Race
    }
    if (typeof window.f1SetMaxLaps === 'function' && raceLaps) {
      window.f1SetMaxLaps(raceLaps);
    }
    if (window.weekendConfig) {
      window.weekendConfig.selectedTrackId = trackId;
      window.weekendConfig.selectedTeamId = teamId;
      window.weekendConfig.selectedDriverId = driverId;
      if (raceLaps) window.weekendConfig.raceLaps = raceLaps;
    }

    // Set race session directly
    window.f1SetGameState("RACING");
    window.f1SetupGame();

    // Start network sync loop
    startF1PvPUpdates();
  }

  function startF1PvPUpdates() {
    const socket = window.socket;
    if (f1SyncInterval) clearInterval(f1SyncInterval);

    // Broadcast local kart state to the opponent at 20 Hz
    f1SyncInterval = setInterval(() => {
      const player = window.f1GetPlayerKart ? window.f1GetPlayerKart() : null;
      const state = window.f1GetGameState ? window.f1GetGameState() : null;
      if (player && player.mesh && state === 'RACING') {
        socket.emit('ps-game-message', {
          roomCode: roomCode,
          event: 'f1-pos-sync',
          data: {
            pos: { x: player.mesh.position.x, y: player.mesh.position.y, z: player.mesh.position.z },
            rotY: player.mesh.rotation.y,
            offset: player.currentOffset || 0,
            sideOffset: player.sideOffset || 0,
            speed: player.speed || 0,
            completedLaps: player.completedLaps || 0,
            finished: !!player.finished
          }
        });
      }
    }, 50);
  }

  function bindPvPSocketListeners() {
    const socket = window.socket;
    if (!socket) return;

    socket.off('ps-game-message');
    socket.off('ps-game-opponent-left');

    socket.on('ps-game-opponent-left', () => {
      if (typeof window.speakEngineerRadio === 'function') {
        window.speakEngineerRadio("Your online rival has disconnected from the race.", 90);
      }
    });

    socket.on('ps-game-message', ({ event, data }) => {
      switch (event) {
        case 'f1-start-race':
          document.getElementById('grandPrixSetupScreen').style.display = 'none';
          launchF1Race(data.trackId, data.hostTeamId, data.hostDriverId, data.raceLaps);
          break;

        case 'f1-pos-sync':
          const racers = window.f1GetRacers ? window.f1GetRacers() : null;
          if (racers && racers[1]) {
            const remoteCar = racers[1];
            if (remoteCar.mesh && data.pos) {
              const dx = data.pos.x - remoteCar.mesh.position.x;
              const dz = data.pos.z - remoteCar.mesh.position.z;
              if (dx * dx + dz * dz > 400) {
                remoteCar.mesh.position.set(data.pos.x, data.pos.y, data.pos.z);
              } else {
                remoteCar.mesh.position.x += dx * 0.45;
                remoteCar.mesh.position.y += (data.pos.y - remoteCar.mesh.position.y) * 0.45;
                remoteCar.mesh.position.z += dz * 0.45;
              }
              remoteCar.mesh.rotation.y = data.rotY;
            }
            remoteCar.currentOffset = data.offset;
            if (data.sideOffset !== undefined) remoteCar.sideOffset = data.sideOffset;
            remoteCar.speed = data.speed;
            if (data.completedLaps !== undefined) remoteCar.completedLaps = data.completedLaps;
            if (data.finished !== undefined) remoteCar.finished = data.finished;
          }
          break;
      }
    });
  }

})();
