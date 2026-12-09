/**
 * BLOCK ZONE: C-130 Cargo Transport Plane — Flies diagonally across the 1200x1200 island
 */
class DropPlane {
  constructor(scene, worldSize = 1200) {
    this.scene = scene;
    this.worldSize = worldSize;
    this.propellers = [];
    this.mesh = this._buildMesh();
    this.scene.add(this.mesh);

    // Slight randomized diagonal flight corridor across the long island
    const offsetZ = (Math.random() - 0.5) * 260;
    this.startPos = new THREE.Vector3(-worldSize * 0.48, 175, offsetZ - 80);
    this.endPos = new THREE.Vector3(worldSize * 0.48, 175, offsetZ + 80);
    this.mesh.position.copy(this.startPos);

    const dir = this.endPos.clone().sub(this.startPos).normalize();
    this.mesh.rotation.y = Math.atan2(dir.x, dir.z);

    this.progress = 0;
    this.flightDuration = 34;

    this._buildShadow();
  }

  _buildMesh() {
    const group = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.4 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 });

    // Local forward = +Z
    const fuse = new THREE.Mesh(new THREE.BoxGeometry(5.5, 5.2, 24), hullMat);
    group.add(fuse);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(2.8, 6.5, 6), hullMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 15;
    group.add(nose);

    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.0, 3.2), glassMat);
    cockpit.position.set(0, 1.3, 12.2);
    group.add(cockpit);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(42, 1.0, 7.5), wingMat);
    wing.position.set(0, 1.5, 1.0);
    group.add(wing);

    const tailV = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.5, 5.0), wingMat);
    tailV.position.set(0, 5.2, -10.5);
    group.add(tailV);

    const tailH = new THREE.Mesh(new THREE.BoxGeometry(14, 0.9, 3.5), wingMat);
    tailH.position.set(0, 2.0, -10.5);
    group.add(tailH);

    // 4 spinning propellers + navigation beacons
    [-14, -7.5, 7.5, 14].forEach(wx => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 4.5, 8), hullMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(wx, 0.8, 3.2);
      group.add(pod);

      const prop = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.28, 0.2),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      prop.position.set(wx, 0.8, 5.6);
      group.add(prop);
      this.propellers.push(prop);
    });

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    beacon.position.set(0, 9.0, -10.5);
    group.add(beacon);

    return group;
  }

  _buildShadow() {
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(14, 14),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.2;
    this.scene.add(this.shadow);
  }

  update(dt) {
    this.progress = Math.min(1, this.progress + dt / this.flightDuration);
    this.mesh.position.lerpVectors(this.startPos, this.endPos, this.progress);
    this.propellers.forEach(p => { p.rotation.z += dt * 36; });
    this.shadow.position.set(this.mesh.position.x, 0.2, this.mesh.position.z);
  }

  getJumpPosition() {
    return this.mesh.position.clone();
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.scene.remove(this.shadow);
  }
}
