import { FIELD } from './config.js';

/**
 * Gully Cricket 3D — Ball Trajectory & Collision Physics
 * Simulates gravity, air drag, pre-bounce swing, post-bounce spin turn,
 * brick/wooden stump impacts, side compound walls, and apartment window checks.
 */
export class CricketPhysics {
  constructor(audio, environment) {
    this.audio = audio;
    this.env = environment;
    this.gravity = -17.5; // tuned for snappy 16m tennis-ball bounce arc
  }

  stepDelivery(ball, dt) {
    if (ball.phase !== 'DELIVERED') return null;
    const subSteps = 3;
    const h = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      // Pre-bounce aerodynamic swing
      if (ball.bounces === 0) {
        ball.vx += ball.swing * h;
      }
      ball.vy += this.gravity * h;
      ball.x += ball.vx * h;
      ball.y += ball.vy * h;
      ball.z += ball.vz * h;

      // Ground / Asphalt Pitch Bounce
      if (ball.y <= 0.09) {
        ball.y = 0.09;
        ball.bounces += 1;
        this.audio.ballBounce(Math.abs(ball.vy));
        ball.vy = Math.abs(ball.vy) * ball.bounceMul;
        // Apply sharp off-cutter / spin deviation on pitch contact!
        if (ball.bounces === 1) {
          ball.vx += ball.spin;
          ball.vx *= 0.94;
          ball.vz *= 0.94;
        }
      }

      // Check Striker Stumps Hit (z near STUMPS_BAT_Z)
      if (Math.abs(ball.z - FIELD.STUMPS_BAT_Z) < 0.28 &&
          Math.abs(ball.x) < 0.24 &&
          ball.y >= 0.06 && ball.y <= 0.82) {
        return { event: 'BOWLED', impactX: ball.x, impactY: ball.y };
      }

      // Check if ball hit batsman pads right in front of stumps (LBW candidate)
      if (ball.checkLBW && !ball.lbwTriggered &&
          Math.abs(ball.z - FIELD.BATSMAN_Z) < 0.26 &&
          Math.abs(ball.x - ball.batsmanX) < 0.20 &&
          ball.y >= 0.12 && ball.y <= 0.62) {
        ball.lbwTriggered = true;
      }
    }

    if (ball.z < FIELD.BEHIND_BOUNDARY_Z + 0.5) {
      return { event: 'PAST_KEEPER' };
    }
    return null;
  }

  stepHitBall(ball, dt, rules) {
    if (ball.phase !== 'HIT_IN_PLAY') return null;

    const subSteps = 3;
    const h = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      ball.vy += this.gravity * h;
      // Subtle air drag
      ball.vx *= (1 - 0.14 * h);
      ball.vz *= (1 - 0.14 * h);
      ball.x += ball.vx * h;
      ball.y += ball.vy * h;
      ball.z += ball.vz * h;

      // Asphalt Ground Bounce
      if (ball.y <= 0.09) {
        ball.y = 0.09;
        ball.bounces += 1;
        const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
        if (Math.abs(ball.vy) > 1.2) {
          this.audio.ballBounce(speed);
          ball.vy = Math.abs(ball.vy) * 0.58;
          ball.vx *= 0.84;
          ball.vz *= 0.84;
        } else {
          ball.vy = 0;
          ball.vx *= (1 - 2.6 * h);
          ball.vz *= (1 - 2.6 * h);
        }
      }

      // Check Apartment Window Hits (higher up on buildings flanking the gully!)
      if (this.env && this.env.windows) {
        for (let w = 0; w < this.env.windows.length; w++) {
          const win = this.env.windows[w];
          if (Math.abs(ball.x - win.x) < 1.15 &&
              Math.abs(ball.y - win.y) < 0.95 &&
              Math.abs(ball.z - win.z) < 1.1) {
            this.audio.glassShatter();
            return { event: 'WINDOW_HIT', windowObj: win };
          }
        }
      }

      // Left/Right Compound Walls (Narrow Gully Street)
      if (Math.abs(ball.x) >= FIELD.LANE_HALF_X) {
        if (ball.y > FIELD.WALL_HEIGHT) {
          // Went clean over the compound wall / into neighbour's house!
          if (rules.overWallOut) {
            return { event: 'OVER_WALL_OUT' };
          }
          return { event: 'SIX', reason: 'Smashed directly over the apartment compound wall!' };
        }
        // Hit wall inside the gully
        this.audio.wallThud();
        ball.x = Math.sign(ball.x) * (FIELD.LANE_HALF_X - 0.12);
        ball.vx = -ball.vx * 0.56;
        ball.vz *= 0.72;
        if (!ball.wallTouched && ball.bounces >= 1 && Math.hypot(ball.vx, ball.vz) > 4.2) {
          ball.wallTouched = true;
          return { event: 'FOUR', reason: 'Cracked onto the side boundary wall after the bounce!' };
        }
      }

      // Straight End Boundary behind Bowler
      if (ball.z >= FIELD.STRAIGHT_BOUNDARY_Z) {
        if (ball.bounces === 0 && ball.y > 1.6) {
          if (rules.overWallOut && ball.y > 3.2) {
            return { event: 'OVER_WALL_OUT' };
          }
          return { event: 'SIX', reason: 'Monster straight SIX down the gully!' };
        }
        return { event: 'FOUR', reason: 'Raced straight to the end gully boundary!' };
      }

      // Wall behind Wicketkeeper
      if (ball.z <= FIELD.BEHIND_BOUNDARY_Z) {
        this.audio.wallThud();
        ball.z = FIELD.BEHIND_BOUNDARY_Z + 0.12;
        ball.vz = -ball.vz * 0.45;
        if (ball.bounces >= 1 && Math.hypot(ball.vx, ball.vz) > 5.0 && !ball.wallTouched) {
          ball.wallTouched = true;
          return { event: 'FOUR', reason: 'Fine edge races away to the rear wall for 4!' };
        }
      }
    }

    // Stopped dead on the street
    if (ball.y <= 0.11 && Math.hypot(ball.vx, ball.vz) < 0.75) {
      return { event: 'STOPPED' };
    }
    return null;
  }
}
