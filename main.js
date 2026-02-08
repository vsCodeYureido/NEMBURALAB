import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// --- Configuration ---
const CONFIG = {
    scrollSpeed: 0.002, // Rotation speed per scroll pixel
    lerpFactor: 0.05,   // Smoothing factor (0.01 - 0.1)
    bloomStrength: 1.5,
    bloomRadius: 0.4,
    bloomThreshold: 0.85
};

// --- State ---
const state = {
    targetRotationY: 0,
    currentRotationY: 0,
    mouse: new THREE.Vector2(),
    targetMouseRotation: { x: 0, y: 0 }
};

// --- Init Scene ---
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x050505, 0.02); // Slightly less dense fog for depth

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
// Responsive initial camera position
camera.position.z = window.innerWidth < 768 ? 9 : 6;

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true }); // Antialias false for post-processing
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ReinhardToneMapping;
document.body.appendChild(renderer.domElement);

// --- Post-Processing ---
const renderScene = new RenderPass(scene, camera);

const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
bloomPass.threshold = CONFIG.bloomThreshold;
bloomPass.strength = CONFIG.bloomStrength;
bloomPass.radius = CONFIG.bloomRadius;

const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

// --- Texture Loading ---
const textureLoader = new THREE.TextureLoader();
const artTexture = textureLoader.load('artwork.jpg');
artTexture.colorSpace = THREE.SRGBColorSpace;

// Use placeholder textures from reliable sources or colors if offline
const woodTexture = textureLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/hardwood2_diffuse.jpg');
const barkTexture = textureLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/terrain/grasslight-big.jpg'); // Fallback for bark-like noise

// --- Object (The Wood Slice) ---
// CylinderGeometry(radiusTop, radiusBottom, height, radialSegments)
const geometry = new THREE.CylinderGeometry(2.5, 2.5, 0.4, 64);

// FIX UVs for Cylinder Cap: Map them flat (0..1) instead of radial so image is not distorted
const posAttribute = geometry.attributes.position;
const uvAttribute = geometry.attributes.uv;

// We need to iterate over vertices and remap UVs for the top face (y > 0)
// For a standard cylinder, the top vertices are at y = height/2
const radius = 2.5;
for (let i = 0; i < posAttribute.count; i++) {
    const x = posAttribute.getX(i);
    const y = posAttribute.getY(i);
    const z = posAttribute.getZ(i);

    // If it's the top face (allowing for float error, height is 0.4 so half is 0.2)
    if (y > 0.1) {
        // Map X/Z to U/V in range [0, 1]
        // u = (x / (2 * radius)) + 0.5
        // v = (z / (2 * radius)) + 0.5
        // Flip V if image is upside down (often needed in WebGL)
        uvAttribute.setXY(i, (x / (radius * 2)) + 0.5, (z / (radius * 2)) + 0.5);
    }
}
geometry.attributes.uv.needsUpdate = true;


// Material Array for Cylinder: [Side, Top, Bottom]
const barkMaterial = new THREE.MeshStandardMaterial({
    map: barkTexture,
    color: 0x5C4033, // Dark Brown
    roughness: 0.9,
    bumpMap: barkTexture,
    bumpScale: 0.2
});

const artMaterial = new THREE.MeshStandardMaterial({
    map: artTexture,
    color: 0xffffff,
    roughness: 1.0, // Fully matte, no glare
    metalness: 0.0, // No metallic reflection
    bumpMap: woodTexture,
    bumpScale: 0.01 // Reduced bump
});

const woodMaterial = new THREE.MeshStandardMaterial({
    map: woodTexture,
    color: 0x8B4513,
    roughness: 0.8
});

// Cylinder materials are applied to: [Side, Top, Bottom]
const materials = [barkMaterial, artMaterial, woodMaterial];

const artPiece = new THREE.Mesh(geometry, materials);
// Rotate cylinder so the "Top" face points towards the camera (Z-axis)
artPiece.rotation.x = Math.PI / 2;
scene.add(artPiece);

// No wireframe needed for organic wood look

// --- Lighting ---
// Key light - Warm
// --- Lighting (Cyberpunk/Pop Style) ---
// Key light - Neutral
const rectLight = new THREE.RectAreaLight(0xffffff, 2, 5, 5);
rectLight.position.set(0, 0, 5);
rectLight.lookAt(0, 0, 0);
scene.add(rectLight);

// Rim Light 1 - Magenta (Left)
const rimLight1 = new THREE.PointLight(0xff00ff, 10, 20);
rimLight1.position.set(-6, 2, 2);
scene.add(rimLight1);

// Rim Light 2 - Cyan (Right)
const rimLight2 = new THREE.PointLight(0x00ffff, 10, 20);
rimLight2.position.set(6, -2, 2);
scene.add(rimLight2);

// Point light attached to mouse movement (optional interactive lighting)
const mouseLight = new THREE.PointLight(0xffffff, 2, 10);
// Ambient - Dark
const ambientLight = new THREE.AmbientLight(0x111111, 1);
scene.add(ambientLight);

// --- Particles (Embers/Sparks) ---
const particlesGeometry = new THREE.BufferGeometry();
const particlesCount = 300;
const posArray = new Float32Array(particlesCount * 3);

for (let i = 0; i < particlesCount * 3; i++) {
    // Spread
    posArray[i] = (Math.random() - 0.5) * 15;
}

particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));

const particlesMaterial = new THREE.PointsMaterial({
    size: 0.05,
    color: 0xffaa00, // Fire/Gold
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending
});

const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
scene.add(particlesMesh);

// --- Scroll Interaction ---
function onScroll() {
    const scrollY = window.scrollY;
    state.targetRotationY = scrollY * CONFIG.scrollSpeed;
}

window.addEventListener('scroll', onScroll);

// --- Mouse Interaction ---
function onMouseMove(event) {
    state.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    state.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    // Move the mouse light
    mouseLight.position.set(state.mouse.x * 10, state.mouse.y * 10, 5);

    // Subtle tilt
    state.targetMouseRotation.x = state.mouse.y * 0.1;
    state.targetMouseRotation.y = state.mouse.x * 0.1;
}
window.addEventListener('mousemove', onMouseMove);

// --- Resize Handling ---
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    // Adjust distance on resize
    camera.position.z = window.innerWidth < 768 ? 9 : 6;

    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

// --- Animation Loop ---
function animate() {
    requestAnimationFrame(animate);

    // Smooth rotation
    state.currentRotationY += (state.targetRotationY - state.currentRotationY) * CONFIG.lerpFactor;

    // Apply rotations
    // Twist around Y axis (vertical) based on scroll
    artPiece.rotation.y = state.currentRotationY + (state.mouse.x * 0.05);
    // Base rotation of -90deg (or +90deg depending on UVs) to face camera, plus mouse tilt
    artPiece.rotation.x = (Math.PI / 2) + (state.mouse.y * 0.05);

    // Gentle floating
    const time = Date.now() * 0.001;
    artPiece.position.y = Math.sin(time) * 0.1;

    // Animate Particles
    particlesMesh.rotation.y += 0.001; // Slow spin of the whole cloud
    if (state.mouse.x) {
        particlesMesh.rotation.x = -state.mouse.y * 0.1;
        particlesMesh.rotation.y += state.mouse.x * 0.01;
    }

    // Render via composer
    composer.render();
}

animate();
