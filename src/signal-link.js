import * as THREE from 'three';

// The letter stems sit at different offsets within the centered wordmark box.
const letterOffsets = [-.31, -.035, .44];

export function createSignalLink(contacts) {
  const segments = 28;
  const verticesPerStrand = (segments + 1) * 2;
  const count = contacts.length * verticesPerStrand;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const uv = new Float32Array(count * 2);
  const lanes = new Float32Array(count);
  const indices = [];

  for (let strand = 0; strand < contacts.length; strand++) {
    const offset = strand * verticesPerStrand;
    for (let step = 0; step <= segments; step++) {
      const left = offset + step * 2;
      const right = left + 1;
      uv.set([step / segments, 0, step / segments, 1], left * 2);
      lanes[left] = lanes[right] = strand;
      if (step < segments) indices.push(left, right, left + 2, right, right + 2, left + 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute('lane', new THREE.BufferAttribute(lanes, 1));
  geometry.setIndex(indices);

  const uniforms = { opacity: { value: 0 }, time: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute float lane;
      varying vec2 signalUv;
      varying float strand;
      void main() {
        signalUv = uv;
        strand = lane;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float opacity, time;
      varying vec2 signalUv;
      varying float strand;
      void main() {
        float along = signalUv.x;
        float across = abs(2. * signalUv.y - 1.);
        float core = 1. - smoothstep(.06, .31, across);
        float glow = pow(1. - across, 2.);
        float head = fract(time * .29 + .28 - strand * .12);
        float distanceToPulse = (along - head) * 15.;
        float pulse = exp(-distanceToPulse * distanceToPulse);
        float distanceToTrail = (along - head + .11) * 8.;
        float trail = exp(-distanceToTrail * distanceToTrail);
        float envelope = smoothstep(0., .12, head) * (1. - smoothstep(.87, 1., head));
        float signal = (pulse + .26 * trail) * envelope;
        float socket = exp(-along * 24.) + exp(-(1. - along) * 30.);
        vec3 blue = mix(vec3(.22,.52,.94), vec3(.30,.86,1.), 1. - strand * .27);
        vec3 color = mix(blue, vec3(.86,.98,1.), min(1., signal * .69));
        float strength = .57 * core + .26 * glow + signal * (.46 * core + .39 * glow) + .35 * socket * glow;
        gl_FragColor = vec4(color, opacity * min(1., strength));
      }`
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 21;

  const curve = new THREE.CubicBezierCurve3();
  const point = new THREE.Vector3();
  function update(board, target, wordmarkWidth, width, opacity, time) {
    mesh.visible = opacity > 0;
    if (!mesh.visible) return;
    uniforms.opacity.value = opacity;
    uniforms.time.value = time;
    board.updateWorldMatrix(true, false);

    for (let strand = 0; strand < contacts.length; strand++) {
      const offset = letterOffsets[strand] * wordmarkWidth;
      const start = curve.v0.copy(contacts[strand]).applyMatrix4(board.matrixWorld);
      const end = curve.v3.copy(target);
      end.x += offset;
      const lift = end.y - start.y;
      curve.v1.set(start.x + offset * .12, start.y + lift * .46, start.z + .16);
      curve.v2.set(end.x, end.y - lift * .34, end.z + .10);
      for (let step = 0; step <= segments; step++) {
        curve.getPoint(step / segments, point);
        const i = strand * verticesPerStrand + step * 2;
        positions.setXYZ(i, point.x - width, point.y, point.z);
        positions.setXYZ(i + 1, point.x + width, point.y, point.z);
      }
    }
    positions.needsUpdate = true;
  }

  return { mesh, update };
}
