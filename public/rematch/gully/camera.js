import { FIELD } from './config.js';

/**
 * Gully Cricket 3D — Authentic Cricket Camera System
 * Modes: 'BATTING_DEFAULT' (behind batsman), 'BOWLING_DEFAULT' (behind bowler),
 * 'BALL_FOLLOW' (gentle damped chase inside street bounds), 'REPLAY' (wickets & sixes).
 */
export class CricketCamera {
  constructor(aspect) {
    this.camera = new THREE.PerspectiveCamera(52, aspect, 0.1, 220);
    this.mode = 'BATTING_DEFAULT';

    this.pos = new THREE.Vector3(0.28, 2.55, FIELD.BATSMAN_Z - 4.4);
    this.lookAt = new THREE.Vector3(0, 0.95, 3.5);
    this.desiredPos = this.pos.clone();
    this.desiredLook = this.lookAt.clone();
    this.desiredFov = 52;
    this.replayAngle = 0;

    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.lookAt);
  }

  setAspect(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  setMode(mode, instant = false) {
    this.mode = mode;
    if (mode === 'REPLAY') this.replayAngle = 0.6;
    if (instant) {
      this._computeTargets({ x: 0, y: 1, z: 0 });
      this.pos.copy(this.desiredPos);
      this.lookAt.copy(this.desiredLook);
      this.camera.fov = this.desiredFov;
      this.camera.updateProjectionMatrix();
      this.camera.position.copy(this.pos);
      this.camera.lookAt(this.lookAt);
    }
  }

  _clampInGully(vec) {
    // Strictly clamp camera inside the narrow lane so it NEVER clips house walls!
    vec.x = THREE.MathUtils.clamp(vec.x, -(FIELD.LANE_HALF_X - 1.25), FIELD.LANE_HALF_X - 1.25);
    vec.z = THREE.MathUtils.clamp(vec.z, FIELD.BEHIND_BOUNDARY_Z + 1.1, FIELD.STRAIGHT_BOUNDARY_Z - 1.5);
    vec.y = Math.max(1.15, vec.y);
  }

  _computeTargets(ballPos, dt = 0.016) {
    if (this.mode === 'MENU_ORBIT') {
      this.replayAngle += dt * 0.28;
      this.desiredPos.set(Math.sin(this.replayAngle) * 5.2, 4.6, 2.0 + Math.cos(this.replayAngle) * 9.5);
      this.desiredLook.set(0, 1.3, 0);
      this.desiredFov = 55;
      return;
    }

    if (this.mode === 'BATTING_DEFAULT') {
      // Classic Cricket 07 / Real Cricket elevated behind-the-batsman view looking down the pitch
      this.desiredPos.set(0.32, 2.52, FIELD.BATSMAN_Z - 4.35);
      this.desiredLook.set(0.0, 0.92, 4.2);
      this.desiredFov = 50;
    } else if (this.mode === 'BOWLING_DEFAULT') {
      // Classic behind-the-bowler view looking straight at batsman & stumps
      this.desiredPos.set(0.40, 2.85, FIELD.BOWLER_RUNUP_Z + 2.8);
      this.desiredLook.set(0.0, 0.85, FIELD.BATSMAN_Z);
      this.desiredFov = 52;
    } else if (this.mode === 'BALL_FOLLOW') {
      const bx = ballPos ? ballPos.x : 0;
      const by = ballPos ? ballPos.y : 1;
      const bz = ballPos ? ballPos.z : 0;
      // Follow safely from slightly elevated behind-ball lane position
      this.desiredPos.set(bx * 0.45, Math.min(5.2, 2.8 + by * 0.45), bz - 6.8);
      this._clampInGully(this.desiredPos);
      this.desiredLook.set(bx * 0.85, Math.max(0.4, by * 0.75), bz);
      this.desiredFov = 56;
    } else if (this.mode === 'REPLAY') {
      this.replayAngle += dt * 0.85;
      const bx = ballPos ? ballPos.x : 0;
      const bz = ballPos ? ballPos.z : FIELD.STUMPS_BAT_Z;
      this.desiredPos.set(
        THREE.MathUtils.clamp(bx + Math.cos(this.replayAngle) * 4.5, -5.2, 5.2),
        2.3,
        THREE.MathUtils.clamp(bz + Math.sin(this.replayAngle) * 4.5, -12.5, 19.0)
      );
      this.desiredLook.set(bx, 0.75, bz);
      this.desiredFov = 46;
    }
  }

  update(ballPos, dt) {
    this._computeTargets(ballPos, dt);
    const damp = this.mode === 'BALL_FOLLOW' ? Math.min(1, dt * 4.8) : Math.min(1, dt * 6.5);
    this.pos.lerp(this.desiredPos, damp);
    this.lookAt.lerp(this.desiredLook, damp);
    this._clampInGully(this.pos);

    if (Math.abs(this.camera.fov - this.desiredFov) > 0.08) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this.desiredFov, Math.min(1, dt * 6));
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.lookAt);
  }
}
