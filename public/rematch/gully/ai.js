import { FIELD, DIFFICULTY, SHOTS } from './config.js';

/**
 * Gully Cricket 3D — Fielder, Dive/Catch, One-Tip-One-Hand & Run-Out AI
 */
export class GullyFieldingAI {
  constructor(fielders) {
    // 4 realistic narrow gully fielders positioned inside compound lanes
    this.slots = [
      { x: -4.2, z: -2.0, name: 'Mid-On' },
      { x:  4.2, z: -1.5, name: 'Cover Point' },
      { x: -4.5, z: 10.5, name: 'Long On' },
      { x:  4.5, z: 12.0, name: 'Deep Extra' }
    ];
    this.fielders = fielders; // array of HumanCricketer rigs
    this.fieldedBy = null;
    this.throwInFlight = false;
    this.throwTarget = 'STRIKER';
    this.resetPositions();
  }

  resetPositions() {
    this.fieldedBy = null;
    this.throwInFlight = false;
    this.fielders.forEach((f, idx) => {
      const slot = this.slots[idx];
      f.x = slot.x;
      f.z = slot.z;
      f.diving = false;
      f.diveTimer = 0;
      f.hasBall = false;
      f.rig.root.position.set(f.x, 0, f.z);
      f.rig.root.rotation.y = Math.PI; // face striker
      f.rig.setPose('IDLE_STANCE');
    });
  }

  /** Called every frame while ball is HIT_IN_PLAY. Returns catch/field outcome if intercepted */
  updateFielders(ball, dt, rules, difficultyKey = 'pro', batsmenRunning = false) {
    const diff = DIFFICULTY[difficultyKey] || DIFFICULTY.pro;
    const speed = diff.fielderSpd;

    // Pick closest fielder to ball
    let nearest = null;
    let bestDist = Infinity;
    this.fielders.forEach((f) => {
      const d = Math.hypot(ball.x - f.x, ball.z - f.z);
      if (d < bestDist) { bestDist = d; nearest = f; }
    });

    for (let i = 0; i < this.fielders.length; i++) {
      const f = this.fielders[i];
      if (f.diveTimer > 0) {
        f.diveTimer -= dt;
        f.rig.update(dt, 0);
        continue;
      }

      if (f === nearest && !this.fieldedBy) {
        const dx = ball.x - f.x;
        const dz = ball.z - f.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.35) {
          f.x = THREE.MathUtils.clamp(f.x + (dx / dist) * speed * dt, -(FIELD.LANE_HALF_X - 0.5), FIELD.LANE_HALF_X - 0.5);
          f.z = THREE.MathUtils.clamp(f.z + (dz / dist) * speed * dt, FIELD.BEHIND_BOUNDARY_Z + 1, FIELD.STRAIGHT_BOUNDARY_Z - 1);
          f.rig.root.position.set(f.x, 0, f.z);
          f.rig.root.rotation.y = Math.atan2(dx, dz);
          f.rig.setPose('SPRINT_RUN');

          // Athletic dive attempt on fast boundary balls!
          const ballSpd = Math.hypot(ball.vx, ball.vz);
          if (dist < 1.55 && dist > 0.85 && ballSpd > 8.5 && ball.y < 1.35) {
            f.diveTimer = 0.45;
            f.rig.setPose('FIELDER_DIVE');
          }
        }

        // Intercept check (catch or pickup!)
        if (dist < 0.92 && ball.y < 1.95) {
          this.fieldedBy = f;
          f.hasBall = true;
          f.rig.setPose('THROW_BALL');

          // 1. Clean Direct Catch!
          if (ball.bounces === 0) {
            f.rig.setPose('CELEBRATE');
            return { event: 'CAUGHT', reason: `Caught cleanly in the air by ${this.slots[i].name}!` };
          }
          // 2. Authentic Gully Rule: One-Tip One-Hand / One-Bounce Out!
          if (ball.bounces === 1 && (rules.oneTipOneHand || rules.oneBounceOut) && ball.y > 0.25) {
            f.rig.setPose('CELEBRATE');
            const msg = rules.oneBounceOut
              ? `ONE-BOUNCE OUT! Fielded on first bounce by ${this.slots[i].name}!`
              : `ONE-TIP ONE-HAND! Brilliant street catch by ${this.slots[i].name}!`;
            return { event: 'ONE_TIP_CAUGHT', reason: msg };
          }

          // 3. Ground Fielded -> Throw back toward Keeper Stumps to check Run-Out!
          ball.phase = 'THROW_BACK';
          this.throwInFlight = true;
          const tx = 0;
          const tz = batsmenRunning ? FIELD.STUMPS_BAT_Z : FIELD.STUMPS_BAT_Z;
          const tdx = tx - f.x, tdz = tz - f.z;
          const tdist = Math.max(0.5, Math.hypot(tdx, tdz));
          ball.x = f.x; ball.y = 1.25; ball.z = f.z;
          ball.vx = (tdx / tdist) * 18.0;
          ball.vz = (tdz / tdist) * 18.0;
          ball.vy = 1.6 + tdist * 0.08;
          return { event: 'FIELDED_THROW', fielderName: this.slots[i].name };
        }
      } else {
        f.rig.setPose('IDLE_STANCE');
      }
      f.rig.update(dt, f === nearest ? speed : 0);
    }

    return null;
  }

  /** AI Batsman decision when User is Bowling */
  chooseAIBatSwing(ball, difficultyKey = 'pro') {
    const diff = DIFFICULTY[difficultyKey] || DIFFICULTY.pro;
    const hitChance = diff.aiBatSkill;
    if (Math.random() > hitChance) {
      return { swing: false };
    }
    const dirAngles = [-0.6, -0.25, 0, 0.35, 0.65];
    const angle = dirAngles[Math.floor(Math.random() * dirAngles.length)];
    const shotChoices = ball.lengthType === 'SHORT'
      ? ['PULL', 'CUT', 'DEFENSIVE']
      : ['DRIVE', 'LOFT', 'FLICK', 'DEFENSIVE'];
    const shotId = shotChoices[Math.floor(Math.random() * shotChoices.length)];
    const shot = SHOTS[shotId];
    const power = 15.5 * shot.power * (0.75 + Math.random() * 0.3);
    return {
      swing: true,
      shot,
      vx: Math.sin(angle) * power,
      vz: Math.cos(angle) * power,
      vy: Math.max(1.2, shot.loft * power * 0.56)
    };
  }
}
