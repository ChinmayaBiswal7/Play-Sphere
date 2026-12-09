/**
 * BLOCK ZONE: TPP / FPP PUBG Camera Rig with Pointer Lock + Drag-Look Fallback + ADS Zoom
 */
class CameraRig {
  constructor(canvas) {
    this.canvas = canvas;
    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 1600);
    this.camera.position.set(0, 25, 40);

    this.yaw = 0;        // 0 faces -Z
    this.pitch = -0.14;  // negative = look down slightly
    this.mode = 'TPP';   // 'TPP' | 'FPP'

    this.isLocked = false;
    this.isDragging = false;
    this.isAiming = false;
    this.currentDist = 6.2;
    this.normalDist = 6.2;
    this.aimDist = 2.6;
    this.recoilOffset = 0;

    this.sensitivity = 0.0024;
    this.freeMouseSens = 0.0032;
    this._lastMouseX = null;
    this._lastMouseY = null;
    this._edgeTurnDir = 0;
    this._lookTarget = new THREE.Vector3();
    this._camTarget = new THREE.Vector3();

    this._initEvents();
  }

  _initEvents() {
    window.addEventListener('mousedown', (e) => {
      if (e.target && e.target.closest && e.target.closest('button, a, .end-btn, #home-screen, #drop-screen')) return;
      if (e.button === 0 && window.gameInstance && (window.gameInstance.state === 'PLAYING' || window.gameInstance.state === 'PARACHUTE')) {
        this.isDragging = true;
        if (!this.isLocked && this.canvas.requestPointerLock) {
          try {
            const p = this.canvas.requestPointerLock();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch (err) {}
        }
      }
      if (e.button === 2 && window.gameInstance && window.gameInstance.state === 'PLAYING') {
        this.isAiming = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.isDragging = false;
      if (e.button === 2) this.isAiming = false;
    });

    document.addEventListener('pointerlockchange', () => {
      this.isLocked = (document.pointerLockElement === this.canvas);
      this._lastMouseX = null;
      this._lastMouseY = null;
    });

    document.addEventListener('mousemove', (e) => {
      const gi = window.gameInstance;
      if (!gi || (gi.state !== 'PLAYING' && gi.state !== 'PARACHUTE')) return;

      if (this.isLocked) {
        this.yaw -= (e.movementX || 0) * this.sensitivity;
        this.pitch -= (e.movementY || 0) * this.sensitivity;
      } else {
        // Seamless free mouse POV even without holding click or pointer lock
        if (this._lastMouseX !== null && this._lastMouseY !== null) {
          const dx = Math.max(-60, Math.min(60, e.clientX - this._lastMouseX));
          const dy = Math.max(-60, Math.min(60, e.clientY - this._lastMouseY));
          this.yaw -= dx * this.freeMouseSens;
          this.pitch -= dy * this.freeMouseSens;
        }
        this._lastMouseX = e.clientX;
        this._lastMouseY = e.clientY;

        // Smooth continuous turn when cursor rests near left/right screen edge
        const margin = window.innerWidth * 0.06;
        if (e.clientX < margin) this._edgeTurnDir = 1;
        else if (e.clientX > window.innerWidth - margin) this._edgeTurnDir = -1;
        else this._edgeTurnDir = 0;
      }
      this.pitch = Math.max(-1.05, Math.min(0.85, this.pitch));
    });

    window.addEventListener('mouseleave', () => {
      this._lastMouseX = null;
      this._lastMouseY = null;
      this._edgeTurnDir = 0;
    });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    });

    window.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  addRecoil(amount = 0.028) {
    this.recoilOffset = Math.min(0.18, this.recoilOffset + amount);
  }

  togglePerspective() {
    this.mode = (this.mode === 'TPP') ? 'FPP' : 'TPP';
    return this.mode;
  }

  setMode(mode) {
    this.mode = (mode === 'FPP') ? 'FPP' : 'TPP';
  }

  /** Called every frame with player reference */
  update(player, isParachute = false) {
    if (!player || !player.mesh) return;

    if (!this.isLocked && this._edgeTurnDir !== 0) {
      this.yaw += this._edgeTurnDir * 0.032;
    }

    this.recoilOffset = THREE.MathUtils.lerp(this.recoilOffset, 0, 0.22);
    const activePitch = Math.max(-1.05, Math.min(0.85, this.pitch + this.recoilOffset));

    const isSniper = player.currentWeapon === 'SNIPER';
    const targetDist = isParachute ? 9.5 : (this.mode === 'FPP' ? 0.15 : (this.isAiming ? this.aimDist : this.normalDist));
    this.currentDist = THREE.MathUtils.lerp(this.currentDist, targetDist, 0.2);

    const targetFOV = (this.isAiming && !isParachute) ? (isSniper ? 26 : 46) : (isParachute ? 80 : 72);
    if (Math.abs(this.camera.fov - targetFOV) > 0.1) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFOV, 0.2);
      this.camera.updateProjectionMatrix();
    }

    const px = player.mesh.position.x;
    const py = player.mesh.position.y;
    const pz = player.mesh.position.z;

    const fwd = this.getAimDirWithPitch(activePitch);
    const right = this.getRightDir();

    if (this.mode === 'FPP' && !isParachute) {
      // First-person eye position
      this.camera.position.set(px, py + (player.isCrouching ? 1.35 : 1.85), pz);
      this._lookTarget.copy(this.camera.position).add(fwd);
      this.camera.lookAt(this._lookTarget);
    } else {
      // Over-the-right-shoulder PUBG TPP camera
      const shoulderOffset = isParachute ? 0 : 0.65;
      const pivot = new THREE.Vector3(px + right.x * shoulderOffset, py + (isParachute ? 2.2 : 1.75), pz + right.z * shoulderOffset);
      this._camTarget.copy(pivot).addScaledVector(fwd, -this.currentDist);
      this._camTarget.y = Math.max(py + 0.5, this._camTarget.y);

      this.camera.position.lerp(this._camTarget, 0.32);
      this._lookTarget.copy(pivot).addScaledVector(fwd, 18.0);
      this.camera.lookAt(this._lookTarget);
    }

    // Hide local player head/torso cleanly in FPP only
    if (player.mesh) {
      player.mesh.visible = !(this.mode === 'FPP' && !isParachute);
    }
  }

  /** Horizontal XZ forward direction based on yaw (yaw=0 -> -Z) */
  getForwardDir() {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
  }

  getRightDir() {
    return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();
  }

  getAimDirWithPitch(p = this.pitch) {
    const cp = Math.cos(p);
    return new THREE.Vector3(
      -Math.sin(this.yaw) * cp,
      Math.sin(p),
      -Math.cos(this.yaw) * cp
    ).normalize();
  }

  getAimDir() {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    return dir.normalize();
  }

  getCameraPosition() {
    return this.camera.position.clone();
  }
}
