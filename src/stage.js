import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadComputeCore } from './compute-core.js';
import { createSignalLink } from './signal-link.js';

const smooth = THREE.MathUtils.smoothstep;

// The shell samples the same circuit image the page uses behind the canvas.
const lensMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: {
    backdrop: { value: null },
    resolution: { value: new THREE.Vector2() },
    backdropScale: { value: new THREE.Vector2(1,1) },
    backdropOffset: { value: new THREE.Vector2() },
    strength: { value: 1 }
  },
  vertexShader: `
    varying vec3 normalView;
    varying vec3 viewPosition;
    varying vec3 localPosition;
    void main() {
      vec4 v = modelViewMatrix * vec4(position, 1.);
      viewPosition = v.xyz;
      normalView = normalize(normalMatrix * normal);
      localPosition = position;
      gl_Position = projectionMatrix * v;
    }`,
  fragmentShader: `
    uniform sampler2D backdrop;
    uniform vec2 resolution, backdropScale, backdropOffset;
    uniform float strength;
    varying vec3 normalView;
    varying vec3 viewPosition;
    varying vec3 localPosition;
    void main() {
      vec3 n = normalize(normalView);
      vec3 eye = normalize(-viewPosition);
      float face = clamp(dot(n, eye), 0., 1.);
      float rim = pow(1.-face, 1.7);
      vec2 screen = gl_FragCoord.xy / resolution;
      vec2 refracted = screen - n.xy * (.05 + .12 * rim);
      vec2 uv = refracted * backdropScale + backdropOffset;
      vec3 circuit = texture2D(backdrop, clamp(uv, .002, .998)).rgb;
      vec3 col = mix(circuit * vec3(1.,1.10,1.24), vec3(.16,.42,.70), .20 + face * .06);
      float edge = pow(1.-face, 6.);
      col = mix(col,vec3(.60,.88,1.),edge);
      float highlight = pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.6,.8,.38)))),55.);
      float sheen = pow(max(0.,dot(n,normalize(vec3(-.64,.64,.42)))),24.);
      col += vec3(.94,.98,1.) * (highlight*.67 + sheen*.17);
      float alpha = .095 + .58*rim + .28*edge + .16*highlight;
      gl_FragColor = vec4(col,clamp(alpha*strength,0.,1.));
      #include <colorspace_fragment>
    }`
});

export async function createStage(canvas, update) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .025, 80);
  const studio = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, .035);
  scene.environment = environment.texture;
  scene.environmentIntensity = 1.45;
  studio.dispose();
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xf5fcff, 3.5);
  key.position.set(-3, 5, 5);
  const rimLight = new THREE.DirectionalLight(0x4bbcff, 3);
  rimLight.position.set(3, -1, -1);
  scene.add(key, rimLight);
  const group = new THREE.Group();
  scene.add(group);

  const loader = new GLTFLoader();
  const [gltf, backdrop] = await Promise.all([
    loader.loadAsync(import.meta.env.BASE_URL + 'art/tem.glb'),
    new THREE.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'art/circuit-hero.webp')
  ]);
  backdrop.colorSpace = THREE.SRGBColorSpace;
  lensMaterial.uniforms.backdrop.value = backdrop;
  const emblem = gltf.scene;
  const metals = [];
  emblem.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.material = mesh.material.clone();
    mesh.material.transparent = true;
    mesh.material.metalness = .84;
    mesh.material.roughness = .20;
    metals.push(mesh.material);
  });
  group.add(emblem);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.22, 112, 72), lensMaterial);
  shell.renderOrder = 3;
  group.add(shell);

  let compute;
  let computeRequest;
  let signalLink;
  const signalTarget = new THREE.Vector3();

  function requestCompute() {
    computeRequest ??= loadComputeCore(loader).then(module => {
      compute = module;
      signalLink = createSignalLink(compute.signalContacts);
      signalLink.mesh.visible = false;
      scene.add(compute.group, signalLink.mesh);
      document.documentElement.classList.add('compute-ready');
      update();
    }).catch(error => console.warn('TEM: static compute module is active.', error.message));
  }

  let width = 0, height = 0;
  let viewX, viewY;
  const emblemTint = new THREE.Color(0x5bafff);
  const backdropElement = canvas.parentElement.querySelector('.hero-backdrop');
  const coverScale = new THREE.Vector2();
  const coverOffset = new THREE.Vector2();
  const zoomOrigin = new THREE.Vector2();

  function measureBackdrop(w, h) {
    const layout = getComputedStyle(backdropElement);
    const fit = Math.max(w / backdrop.image.width, h / backdrop.image.height);
    coverScale.set(w / (backdrop.image.width * fit), h / (backdrop.image.height * fit));
    const x = parseFloat(layout.backgroundPositionX) / 100;
    const y = 1 - parseFloat(layout.backgroundPositionY) / 100;
    coverOffset.set((1 - coverScale.x) * x, (1 - coverScale.y) * y);
    const [originX, originY] = layout.transformOrigin.split(' ').map(parseFloat);
    zoomOrigin.set(originX / w, 1 - originY / h);
  }

  function render(progress, reduced, frame) {
    const { width: w, height: h, radius, axisX, axisY, mobile, wordmark, emblemOpacity, circuitOpacity, retreat, time } = frame;
    if (!w || !h) return;
    const resized = w !== width || h !== height;
    if (resized) {
      width=w; height=h;
      const pixelBudget = 2_400_000;
      renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.65, Math.sqrt(pixelBudget / (w * h))));
      renderer.setSize(w,h,false);
      renderer.getDrawingBufferSize(lensMaterial.uniforms.resolution.value);
      measureBackdrop(w,h);
    }
    const chapterTwo = progress >= .88;
    const push = reduced ? 0 : smooth(progress,0,.88);
    const settle = reduced ? 1 : smooth(progress,.88,1);
    // Account for the projected silhouette of the spherical lens.
    const focal = h/(2*Math.tan(THREE.MathUtils.degToRad(17)));
    const startZ = Math.sqrt((1.22*focal/radius)**2 + 1.22**2);
    camera.position.set(0,0,chapterTwo ? startZ*(.85+.15*settle) : THREE.MathUtils.lerp(startZ,.86,push));
    const travel = reduced ? 0 : chapterTwo ? 1-smooth(progress,.82,.995) : .9*push;
    const cx = THREE.MathUtils.lerp(axisX,.5,travel);
    const cy = THREE.MathUtils.lerp(axisY,.5,travel);
    if (resized || cx !== viewX || cy !== viewY) {
      viewX = cx;
      viewY = cy;
      camera.setViewOffset(w,h,(.5-cx)*w,(.5-cy)*h,w,h);
    }
    emblem.rotation.set(-.16, -.51, -.105);
    emblem.visible = emblemOpacity > 0;
    group.position.y = chapterTwo ? 0 : -.11*push;
    shell.visible = !chapterTwo && push<.998;
    lensMaterial.uniforms.strength.value=(1-smooth(progress,.75,.88))*emblemOpacity;
    if (shell.visible) {
      const zoom = 1 + push * .41;
      lensMaterial.uniforms.backdropScale.value.copy(coverScale).divideScalar(zoom);
      lensMaterial.uniforms.backdropOffset.value.copy(zoomOrigin).multiply(coverScale)
        .multiplyScalar(1 - 1 / zoom).add(coverOffset);
    }
    for(const material of metals) {
      material.color.copy(emblemTint);
      material.opacity=emblemOpacity;
    }
    if (progress > .55) requestCompute();
    if (compute) {
      const offset = ((mobile ? .085 : .135) - retreat * .06) * h * camera.position.z / focal;
      compute.group.position.y = -offset + .018 * Math.sin(time * .62);
      compute.group.position.z = retreat * -.37;
      compute.update(circuitOpacity > 0, time);
      // Match the wordmark's screen anchor at a fixed depth in the Three.js scene.
      const signalDepth = .26;
      const unitsPerPixel = (camera.position.z - signalDepth) / focal;
      signalTarget.set(
        (wordmark.x - cx) * w * unitsPerPixel,
        ((cy - wordmark.y) * h - wordmark.width * .188) * unitsPerPixel,
        signalDepth
      );
      signalLink.update(
        compute.group, signalTarget, wordmark.width * unitsPerPixel,
        5.8 * unitsPerPixel, circuitOpacity > 0 ? Math.min(1, wordmark.opacity / circuitOpacity) : 0, time
      );
    }
    renderer.render(scene,camera);
  }
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    document.documentElement.classList.remove('webgl-ready');
    update();
  });
  canvas.addEventListener('webglcontextrestored', () => { update(); document.documentElement.classList.add('webgl-ready'); });
  return render;
}
