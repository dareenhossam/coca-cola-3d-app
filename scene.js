// ============================================================
// SCENE.JS — Full screen 3D Coca-Cola experience
// ============================================================


// ---- SETUP ----

const scene = new THREE.Scene();
// No background colour — the body is black and shows through
scene.background = null;

const container = document.getElementById('threejs-container');

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.z = 3.5;

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true // transparent background so CSS shows through
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setClearColor(0x000000, 0); // fully transparent
container.appendChild(renderer.domElement);


// ---- LIGHTS ----

const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 2);
mainLight.position.set(5, 5, 5);
scene.add(mainLight);

// Red dramatic light from below — makes it look cinematic
const redLight = new THREE.PointLight(0xCC0000, 2, 15);
redLight.position.set(-2, -3, 2);
scene.add(redLight);

// Soft white rim light from behind
const rimLight = new THREE.DirectionalLight(0xffffff, 0.8);
rimLight.position.set(-5, 2, -5);
scene.add(rimLight);

let lightOn = true;


// ---- BUILD COKE / FANTA CAN ----

function buildCan(bodyColor, topColor) {
  const group = new THREE.Group();

  const bodyGeo = new THREE.CylinderGeometry(0.5, 0.5, 1.4, 64);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    metalness: 0.9,
    roughness: 0.15,
    envMapIntensity: 1,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  group.add(body);

  const lidMat = new THREE.MeshStandardMaterial({
    color: topColor,
    metalness: 0.95,
    roughness: 0.1,
  });

  const lidGeo = new THREE.CylinderGeometry(0.48, 0.5, 0.08, 64);
  const lid = new THREE.Mesh(lidGeo, lidMat);
  lid.position.y = 0.74;
  group.add(lid);

  const bottomGeo = new THREE.CylinderGeometry(0.45, 0.5, 0.06, 64);
  const bottom = new THREE.Mesh(bottomGeo, lidMat);
  bottom.position.y = -0.73;
  group.add(bottom);

  const tabGeo = new THREE.TorusGeometry(0.08, 0.02, 8, 16);
  const tabMat = new THREE.MeshStandardMaterial({
    color: 0xcccccc,
    metalness: 1,
    roughness: 0.05,
  });
  const tab = new THREE.Mesh(tabGeo, tabMat);
  tab.position.set(0.1, 0.79, 0);
  tab.rotation.x = Math.PI / 2;
  group.add(tab);

  return group;
}


// ---- BUILD SPRITE BOTTLE ----

function buildBottle(bodyColor, labelColor) {
  const group = new THREE.Group();

  const points = [];
  points.push(new THREE.Vector2(0.28, -1.0));
  points.push(new THREE.Vector2(0.32, -0.85));
  points.push(new THREE.Vector2(0.38, -0.5));
  points.push(new THREE.Vector2(0.40,  0.0));
  points.push(new THREE.Vector2(0.38,  0.4));
  points.push(new THREE.Vector2(0.28,  0.65));
  points.push(new THREE.Vector2(0.18,  0.8));
  points.push(new THREE.Vector2(0.16,  0.95));
  points.push(new THREE.Vector2(0.20,  1.0));

  const bottleGeo = new THREE.LatheGeometry(points, 64);
  const bottleMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    metalness: 0.0,
    roughness: 0.1,
    transparent: true,
    opacity: 0.85,
  });
  const bottle = new THREE.Mesh(bottleGeo, bottleMat);
  group.add(bottle);

  const labelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.7, 64);
  const labelMat = new THREE.MeshStandardMaterial({
    color: labelColor,
    metalness: 0.0,
    roughness: 0.5,
  });
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.y = -0.1;
  group.add(label);

  const capGeo = new THREE.CylinderGeometry(0.19, 0.21, 0.12, 32);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x00CC44,
    metalness: 0.3,
    roughness: 0.4,
  });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = 1.04;
  group.add(cap);

  return group;
}


// ---- SHADER FOR COKE CAN ----

const cokeShaderMaterial = new THREE.ShaderMaterial({
  uniforms: {
    time: { value: 0.0 },
    baseColor: { value: new THREE.Color(0xCC0000) },
  },
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormal;
    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float time;
    uniform vec3 baseColor;
    varying vec2 vUv;
    varying vec3 vNormal;
    void main() {
      float stripe = fract(vUv.y * 8.0);
      float band = smoothstep(0.45, 0.55, stripe);
      vec3 color = mix(baseColor, baseColor * 1.4, band);
      float spec = pow(max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 10.0);
      color += vec3(spec * 0.5);
      float shimmer = sin(vUv.y * 20.0 - time * 2.0) * 0.04 + 0.96;
      color *= shimmer;
      gl_FragColor = vec4(color, 1.0);
    }
  `,
});

function buildCokeCanWithShader() {
  const group = new THREE.Group();

  const bodyGeo = new THREE.CylinderGeometry(0.5, 0.5, 1.4, 64);
  const body = new THREE.Mesh(bodyGeo, cokeShaderMaterial);
  group.add(body);

  const lidMat = new THREE.MeshStandardMaterial({
    color: 0x999999,
    metalness: 0.95,
    roughness: 0.1,
  });
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 0.08, 64), lidMat);
  lid.position.y = 0.74;
  group.add(lid);

  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.06, 64), lidMat);
  bottom.position.y = -0.73;
  group.add(bottom);

  const tabMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 1, roughness: 0.05 });
  const tab = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 16), tabMat);
  tab.position.set(0.1, 0.79, 0);
  tab.rotation.x = Math.PI / 2;
  group.add(tab);

  return group;
}


// ---- MODEL DATA ----

const modelData = {
  coke: {
    build: () => buildCokeCanWithShader(),
    title: 'Coca-Cola Classic',
    description: 'The iconic red can. 330ml of the world\'s most recognised soft drink, first introduced in 1886 by John Pemberton in Atlanta, Georgia.',
    facts: ['First sold: May 8, 1886', 'Sold in: 200+ countries', 'Daily servings: 1.9 billion', 'Recipe: kept in a vault'],
    color: '#CC0000',
  },
  fanta: {
    build: () => buildCan(0xFF6600, 0x888888),
    title: 'Fanta Orange',
    description: 'Originally created in Germany during WWII when Coca-Cola syrup was unavailable. Now sold in over 190 countries.',
    facts: ['Created: 1940, Germany', 'Flavours: 100+', 'Owned by: Coca-Cola Co.', 'Name means: fantasy'],
    color: '#FF6600',
  },
  sprite: {
    build: () => buildBottle(0x00AA44, 0x88ddaa),
    title: 'Sprite',
    description: 'The crisp lemon-lime bottle. Built using LatheGeometry — a 2D profile rotated around the Y axis to form the bottle shape.',
    facts: ['Launched: 1961', 'Flavour: Lemon-lime', 'Caffeine free: yes', 'Rivals: 7UP'],
    color: '#00AA44',
  },
};


// ---- LOAD MODEL ----

let currentMesh = null;

function loadModel(name, event) {
  if (currentMesh) scene.remove(currentMesh);

  const data = modelData[name];
  currentMesh = data.build();
  scene.add(currentMesh);
  currentMesh.rotation.set(0, 0, 0);
  isSpinning = false;

  document.getElementById('model-title').textContent = data.title;
  document.getElementById('model-description').textContent = data.description;

  // Update active button
  document.querySelectorAll('.btn-product').forEach(b => b.classList.remove('active'));
  if (event && event.target) event.target.classList.add('active');

  // Update facts panel with jQuery fade
  $('#product-media').fadeOut(150, function() {
    $(this).html(
      data.facts.map(f => `<li><span>—</span>${f}</li>`).join('')
    ).fadeIn(150);
  });
}


// ---- CONTROLS ----

let wireframeOn = false;
function toggleWireframe() {
  wireframeOn = !wireframeOn;
  document.getElementById('btn-wireframe').classList.toggle('active', wireframeOn);
  if (currentMesh) {
    currentMesh.traverse(child => {
      if (child.isMesh) child.material.wireframe = wireframeOn;
    });
  }
}

function toggleLight() {
  lightOn = !lightOn;
  mainLight.visible = lightOn;
  redLight.visible = lightOn;
  document.getElementById('btn-light').classList.toggle('active', !lightOn);
}

let isSpinning = false;
function triggerAnimation() {
  isSpinning = !isSpinning;
  document.getElementById('btn-spin').classList.toggle('active', isSpinning);
}


// ---- DRAG TO ROTATE ----

let isDragging = false;
let previousMouseX = 0;
let previousMouseY = 0;

renderer.domElement.addEventListener('mousedown', e => {
  isDragging = true;
  previousMouseX = e.clientX;
  previousMouseY = e.clientY;
});

renderer.domElement.addEventListener('mousemove', e => {
  if (!isDragging || !currentMesh) return;
  currentMesh.rotation.y += (e.clientX - previousMouseX) * 0.008;
  currentMesh.rotation.x += (e.clientY - previousMouseY) * 0.008;
  previousMouseX = e.clientX;
  previousMouseY = e.clientY;
});

renderer.domElement.addEventListener('mouseup', () => isDragging = false);
renderer.domElement.addEventListener('mouseleave', () => isDragging = false);


// ---- ANIMATION LOOP ----

function animate() {
  requestAnimationFrame(animate);

  // Gentle auto-rotation when not dragging and not spinning
  if (!isDragging && !isSpinning && currentMesh) {
    currentMesh.rotation.y += 0.003; // very slow gentle spin always on
  }

  if (isSpinning && currentMesh) {
    currentMesh.rotation.y += 0.015; // faster when spin button pressed
  }

  cokeShaderMaterial.uniforms.time.value += 0.016;
  renderer.render(scene, camera);
}


// ---- RESIZE ----

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});


// ---- START ----

loadModel('coke', null);
animate();