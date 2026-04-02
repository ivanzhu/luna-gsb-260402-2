const TAU = Math.PI * 2;

function randomCirclePoint(maxRadius) {
  const angle = Math.random() * TAU;
  const radius = Math.sqrt(Math.random()) * maxRadius;
  return {
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius
  };
}

export function generateSphereTargets(count) {
  const targets = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    const u = Math.random();
    const v = Math.random();
    const theta = TAU * u;
    const phi = Math.acos(2 * v - 1);
    const radius = Math.cbrt(Math.random()) * 1.15;
    const sinPhi = Math.sin(phi);

    const index = i * 3;
    targets[index] = radius * sinPhi * Math.cos(theta);
    targets[index + 1] = radius * Math.cos(phi);
    targets[index + 2] = radius * sinPhi * Math.sin(theta);
  }

  return targets;
}

export function generateChristmasTreeTargets(count) {
  const targets = new Float32Array(count * 3);
  const trunkCount = Math.floor(count * 0.16);
  const crownCount = count - trunkCount;

  for (let i = 0; i < crownCount; i += 1) {
    const y = -0.35 + Math.random() * 1.9;
    const maxRadius = Math.max(0.04, (1.55 - y) * 0.52);
    const point = randomCirclePoint(maxRadius);

    const index = i * 3;
    targets[index] = point.x;
    targets[index + 1] = y;
    targets[index + 2] = point.z;
  }

  for (let i = crownCount; i < count; i += 1) {
    const y = -1.2 + Math.random() * 0.9;
    const point = randomCirclePoint(0.13);

    const index = i * 3;
    targets[index] = point.x;
    targets[index + 1] = y;
    targets[index + 2] = point.z;
  }

  return targets;
}
