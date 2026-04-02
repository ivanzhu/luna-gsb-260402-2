import * as THREE from "three";
import { generateChristmasTreeTargets, generateSphereTargets } from "./shapes";

const SHAPES = {
  sphere: generateSphereTargets,
  christmasTree: generateChristmasTreeTargets
};

export function createParticleSystem(scene, options = {}) {
  let count = options.count ?? 8000;
  let shape = options.shape ?? "sphere";
  let controlValue = 0.5;
  let elapsed = 0;

  const material = new THREE.PointsMaterial({
    color: options.color ?? "#3ddcff",
    size: options.size ?? 0.028,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const points = new THREE.Points(new THREE.BufferGeometry(), material);
  scene.add(points);

  let positions = new Float32Array(0);
  let baseTargets = new Float32Array(0);

  const clamp = THREE.MathUtils.clamp;
  const lerp = THREE.MathUtils.lerp;

  function generatorFor(name) {
    return SHAPES[name] ?? SHAPES.sphere;
  }

  function buildGeometry() {
    const geometry = new THREE.BufferGeometry();
    positions = new Float32Array(count * 3);
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    points.geometry.dispose();
    points.geometry = geometry;
  }

  function randomizePositions() {
    for (let i = 0; i < positions.length; i += 1) {
      const spread = 0.42 + Math.random() * 0.45;
      positions[i] = baseTargets[i] * spread;
    }
    points.geometry.attributes.position.needsUpdate = true;
  }

  function setShape(nextShape) {
    shape = SHAPES[nextShape] ? nextShape : "sphere";
    baseTargets = generatorFor(shape)(count);
    randomizePositions();
  }

  function setParticleCount(nextCount) {
    const safeCount = Math.max(500, Math.floor(nextCount));
    if (safeCount === count) {
      return;
    }
    count = safeCount;
    buildGeometry();
    setShape(shape);
  }

  buildGeometry();
  setShape(shape);

  return {
    setShape,
    setColor(hex) {
      material.color.set(hex);
    },
    setControl(control01) {
      controlValue = clamp(control01, 0, 1);
    },
    setParticleSize(size) {
      material.size = clamp(Number(size), 0.006, 0.2);
    },
    setParticleCount,
    update(dt) {
      elapsed += dt;
      const scale = lerp(0.26, 1.55, controlValue);
      const pull = 1 - Math.exp(-dt * 10.5);
      const yWave = Math.sin(elapsed * 0.8) * 0.02;

      for (let i = 0; i < positions.length; i += 3) {
        const tx = baseTargets[i] * scale;
        const ty = baseTargets[i + 1] * scale + yWave;
        const tz = baseTargets[i + 2] * scale;

        positions[i] += (tx - positions[i]) * pull;
        positions[i + 1] += (ty - positions[i + 1]) * pull;
        positions[i + 2] += (tz - positions[i + 2]) * pull;
      }

      points.geometry.attributes.position.needsUpdate = true;
      points.rotation.y += dt * 0.09;
      points.rotation.x = Math.sin(elapsed * 0.22) * 0.09;
    },
    dispose() {
      scene.remove(points);
      points.geometry.dispose();
      material.dispose();
    }
  };
}
