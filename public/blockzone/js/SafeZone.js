/**
 * BLOCK ZONE: Shrinking Storm Safe Zone System (1200x1200 Island Scale)
 */
const ZONE_PHASES = [
  { radius: 460, waitTime: 35, shrinkTime: 28, dps: 2 },
  { radius: 310, waitTime: 30, shrinkTime: 24, dps: 3 },
  { radius: 190, waitTime: 25, shrinkTime: 20, dps: 5 },
  { radius: 105, waitTime: 22, shrinkTime: 18, dps: 8 },
  { radius: 50,  waitTime: 18, shrinkTime: 14, dps: 12 },
  { radius: 15,  waitTime: 15, shrinkTime: 12, dps: 20 }
];

class SafeZone {
  constructor(scene, worldSize = 1200) {
    this.scene = scene;
    this.worldSize = worldSize;
    this.center = new THREE.Vector3(0, 0, 0);
    this.currentRadius = worldSize * 0.49;

    this.currentPhaseIndex = 0;
    this.phaseConfig = ZONE_PHASES[0];
    this.nextCenter = this.getRandomSubCenter(this.center, this.currentRadius, this.phaseConfig.radius);
    this.nextRadius = this.phaseConfig.radius;

    this.state = 'WAITING';
    this.phaseTimer = this.phaseConfig.waitTime;
    this._started = false;

    this.initVisuals();
  }

  initVisuals() {
    const cylGeo = new THREE.CylinderGeometry(1, 1, 220, 64, 1, true);
    const cylMat = new THREE.MeshBasicMaterial({
      color: 0x00d2ff,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.stormMesh = new THREE.Mesh(cylGeo, cylMat);
    this.stormMesh.position.set(this.center.x, 95, this.center.z);
    this.stormMesh.scale.set(this.currentRadius, 1, this.currentRadius);
    this.scene.add(this.stormMesh);
  }

  getRandomSubCenter(currentC, currentR, nextR) {
    const maxOffset = Math.max(0, currentR - nextR * 1.15);
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * maxOffset * 0.72;
    return new THREE.Vector3(
      currentC.x + Math.cos(angle) * dist,
      0,
      currentC.z + Math.sin(angle) * dist
    );
  }

  update(dt, entities, player) {
    if (!this._started) return true;
    this.phaseTimer -= dt;

    if (this.state === 'WAITING') {
      if (this.phaseTimer <= 0) {
        this.state = 'SHRINKING';
        this.phaseTimer = this.phaseConfig.shrinkTime;
        this.shrinkStartRadius = this.currentRadius;
        this.shrinkStartCenter = this.center.clone();
      }
    } else if (this.state === 'SHRINKING') {
      const progress = 1 - Math.max(0, this.phaseTimer / this.phaseConfig.shrinkTime);
      this.currentRadius = THREE.MathUtils.lerp(this.shrinkStartRadius, this.nextRadius, progress);
      this.center.lerpVectors(this.shrinkStartCenter, this.nextCenter, progress);

      if (this.phaseTimer <= 0) {
        this.currentRadius = this.nextRadius;
        this.center.copy(this.nextCenter);
        this.currentPhaseIndex++;
        if (this.currentPhaseIndex < ZONE_PHASES.length) {
          this.phaseConfig = ZONE_PHASES[this.currentPhaseIndex];
          this.state = 'WAITING';
          this.phaseTimer = this.phaseConfig.waitTime;
          this.nextCenter = this.getRandomSubCenter(this.center, this.currentRadius, this.phaseConfig.radius);
          this.nextRadius = this.phaseConfig.radius;
        } else {
          this.state = 'FINAL';
          this.phaseTimer = 999;
        }
      }
    }

    this.stormMesh.position.set(this.center.x, 95, this.center.z);
    this.stormMesh.scale.set(this.currentRadius, 1, this.currentRadius);
    this.stormMesh.material.opacity = 0.16 + Math.sin(performance.now() * 0.004) * 0.04;

    if (player && player.mesh) {
      const pDist = Math.hypot(player.mesh.position.x - this.center.x, player.mesh.position.z - this.center.z);
      return pDist <= this.currentRadius;
    }
    return true;
  }

  start() { this._started = true; }

  reset() {
    this._started = false;
    this.center.set(0, 0, 0);
    this.currentRadius = this.worldSize * 0.49;
    this.currentPhaseIndex = 0;
    this.phaseConfig = ZONE_PHASES[0];
    this.state = 'WAITING';
    this.phaseTimer = this.phaseConfig.waitTime;
    this.nextCenter = this.getRandomSubCenter(this.center, this.currentRadius, this.phaseConfig.radius);
    this.nextRadius = this.phaseConfig.radius;
    if (this.stormMesh) {
      this.stormMesh.position.set(0, 95, 0);
      this.stormMesh.scale.set(this.currentRadius, 1, this.currentRadius);
    }
  }

  getTimeToShrink() { return Math.max(0, this.phaseTimer); }

  getCurrentDps() { return this.phaseConfig ? this.phaseConfig.dps : 4; }

  getInfo() {
    return {
      cx: this.center.x,
      cz: this.center.z,
      radius: this.currentRadius,
      nextCx: this.nextCenter.x,
      nextCz: this.nextCenter.z,
      nextRadius: this.nextRadius,
      state: this.state
    };
  }
}
