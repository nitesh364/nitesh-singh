import * as THREE from "./three.module.js";

document.documentElement.classList.add("js-ready");

const canvas = document.querySelector("#webgl");
const isSmallDevice = window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !isSmallDevice });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isSmallDevice ? 1.35 : 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(0, 0, 8);

const sculpture = new THREE.Group();
sculpture.position.set(2.9, 0.15, 0);
sculpture.rotation.set(-0.12, -0.35, -0.08);
scene.add(sculpture);

const globeRadius = 2.15;
const globeGeometry = new THREE.SphereGeometry(globeRadius, isSmallDevice ? 32 : 48, isSmallDevice ? 32 : 48);

function pointInPolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];
    const intersects = ((yi > y) !== (yj > y)) &&
      (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
    if (intersects) inside = !inside;
  }
  return inside;
}

function createDottedMapTexture() {
  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = isSmallDevice ? 512 : 1024;
  mapCanvas.height = isSmallDevice ? 256 : 512;
  const context = mapCanvas.getContext("2d");
  context.fillStyle = "#123f70";
  context.fillRect(0, 0, mapCanvas.width, mapCanvas.height);

  const continents = [
    [[-168,72],[-140,61],[-125,53],[-110,50],[-96,51],[-82,57],[-61,51],[-52,46],[-58,32],[-80,25],[-97,16],[-111,20],[-122,31],[-140,54]],
    [[-81,12],[-71,11],[-61,7],[-51,-2],[-36,-8],[-42,-22],[-54,-34],[-67,-55],[-74,-40],[-78,-18]],
    [[-17,36],[0,37],[12,34],[24,31],[34,31],[42,12],[50,10],[42,-12],[31,-35],[18,-35],[11,-20],[0,-5],[-13,15]],
    [[-10,36],[-5,43],[8,46],[19,55],[30,60],[45,55],[58,52],[70,57],[89,50],[105,53],[125,45],[142,50],[160,60],[170,55],[158,45],[146,38],[130,34],[119,20],[108,10],[96,8],[82,24],[65,26],[51,30],[40,38],[28,40],[15,36]],
    [[112,-11],[122,-18],[135,-13],[148,-21],[153,-35],[143,-40],[129,-32],[115,-25]],
    [[-54,83],[-28,81],[-18,73],[-38,61],[-55,63],[-64,70]],
    [[47,-13],[51,-18],[50,-25],[44,-25],[43,-18]],
    [[130,34],[142,38],[145,43],[139,46],[132,42]],
    [[-180,70],[-155,72],[-135,68],[-115,72],[-90,75],[-65,78],[-40,75],[-20,68],[5,72],[30,75],[55,70],[80,74],[105,70],[130,72],[155,68],[180,70]]
  ];

  const polygons = continents.map((polygon) => polygon.map(([longitude, latitude]) => [
    ((longitude + 180) / 360) * mapCanvas.width,
    ((90 - latitude) / 180) * mapCanvas.height
  ]));

  context.fillStyle = "#67c7ff";
  const dotGap = isSmallDevice ? 7 : 9;
  for (let y = 5; y < mapCanvas.height; y += dotGap) {
    for (let x = 5; x < mapCanvas.width; x += dotGap) {
      const isLand = polygons.some((polygon) => pointInPolygon(x, y, polygon));
      if (isLand) {
        context.beginPath();
        context.arc(x, y, isSmallDevice ? 1.4 : 2.2, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  const texture = new THREE.CanvasTexture(mapCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

const globeMaterial = new THREE.MeshPhongMaterial({
  map: createDottedMapTexture(),
  color: 0xffffff,
  emissive: 0x071827,
  specular: 0x000000,
  shininess: 0,
});
const globe = new THREE.Mesh(globeGeometry, globeMaterial);
sculpture.add(globe);

const pointPositions = [];
const pointCount = isSmallDevice ? 500 : 950;
for (let i = 0; i < pointCount; i += 1) {
  const y = 1 - (i / (pointCount - 1)) * 2;
  const radius = Math.sqrt(1 - y * y);
  const theta = Math.PI * (3 - Math.sqrt(5)) * i;
  pointPositions.push(
    globeRadius * 1.025 * Math.cos(theta) * radius,
    globeRadius * 1.025 * y,
    globeRadius * 1.025 * Math.sin(theta) * radius
  );
}
const pointGeometry = new THREE.BufferGeometry();
pointGeometry.setAttribute("position", new THREE.Float32BufferAttribute(pointPositions, 3));
const pointMaterial = new THREE.PointsMaterial({
  color: 0x67c7ff,
  size: 0.045,
  transparent: true,
  opacity: 0.72,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
sculpture.add(new THREE.Points(pointGeometry, pointMaterial));

scene.add(new THREE.AmbientLight(0xffffff, 1.2));
const keyLight = new THREE.DirectionalLight(0xffffff, 3);
keyLight.position.set(3, 5, 6);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0xc84f32, 5, 12);
rimLight.position.set(-4, -2, 3);
scene.add(rimLight);

let mouseX = 0;
let mouseY = 0;
window.addEventListener("pointermove", (event) => {
  mouseX = (event.clientX / window.innerWidth - 0.5) * 0.6;
  mouseY = (event.clientY / window.innerHeight - 0.5) * 0.6;
});

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  const visibleHeight = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const visibleWidth = visibleHeight * camera.aspect;
  let scale;
  let positionX;

  if (width < 760) {
    scale = Math.min(0.28, (visibleWidth * 0.66) / 7);
    positionX = 0.25;
    sculpture.position.y = 1.15;
  } else if (width < 1100) {
    scale = Math.min(0.48, (visibleWidth * 0.64) / 7);
    positionX = 0.55;
    sculpture.position.y = 0.85;
  } else {
    scale = Math.min(2.2, Math.max(1, width / 1600));
    positionX = visibleWidth * 0.35;
    sculpture.position.y = 1.05;
  }

  sculpture.position.x = positionX;
  sculpture.scale.setScalar(scale);
}
window.addEventListener("resize", resize);
resize();

const clock = new THREE.Clock();
function animate() {
  const elapsed = clock.getElapsedTime();
  sculpture.rotation.y = elapsed * 0.13 + mouseX * 0.28 - 0.35;
  sculpture.rotation.x = -0.12 + mouseY * 0.16;
  const baseY = window.innerWidth < 760 ? 1.15 : window.innerWidth < 1100 ? 0.85 : 1.05;
  sculpture.position.y = baseY;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach((element, index) => {
  element.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
  observer.observe(element);
});

document.querySelector("#year").textContent = new Date().getFullYear();
