import "./../style.css";
import { createParticleSystem } from "./particles";
import { createScene } from "./scene";
import { initUI } from "./ui";
import { createHandGestureDetector } from "./handGesture";

const state = {
  shape: "sphere",
  particleCount: 8000,
  particleSize: 0.028,
  color: "#36d8ff",
  gestureControl: false,
  gestureSensitivity: 1.0,
  gestureSmoothing: 0.5
};

const sceneContainer = document.getElementById("scene-root");
const statusElement = document.getElementById("status");

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function setStatus(message, type = "info") {
  if (!statusElement) {
    return;
  }
  statusElement.textContent = message;
  statusElement.dataset.type = type;
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch (error) {
    setStatus("当前环境不支持全屏。", "warning");
    console.error(error);
  }
}

if (!sceneContainer) {
  throw new Error("缺少必要的页面元素。");
}

const { scene, camera, renderer, dispose: disposeScene } = createScene(sceneContainer);

const particles = createParticleSystem(scene, {
  count: state.particleCount,
  size: state.particleSize,
  color: state.color,
  shape: state.shape
});

let gestureControlValue = 0.5;

const handGesture = createHandGestureDetector({
  sensitivity: state.gestureSensitivity,
  smoothing: state.gestureSmoothing,
  onControlValue(value) {
    gestureControlValue = value;
  },
  onStatus: setStatus
});

setStatus("环境动效模式已启动。");

const ui = initUI(state, {
  onShapeChange(value) {
    particles.setShape(value);
  },
  onColorChange(value) {
    particles.setColor(value);
  },
  onParticleCountChange(value) {
    particles.setParticleCount(value);
  },
  onParticleSizeChange(value) {
    particles.setParticleSize(value);
  },
  onToggleFullscreen: toggleFullscreen,
  async onGestureControlChange(enabled) {
    if (enabled) {
      const success = await handGesture.start();
      if (!success) {
        state.gestureControl = false;
        ui.updateDisplay();
      }
    } else {
      handGesture.stop();
    }
  },
  onGestureSensitivityChange(value) {
    handGesture.setSensitivity(value);
  },
  onGestureSmoothingChange(value) {
    handGesture.setSmoothing(value);
  }
});

let animationFrameId = 0;
let lastTime = performance.now();

const animate = (time) => {
  const dt = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;

  const ambientControl = clamp(
    0.5 + Math.sin(time * 0.0009) * 0.14 + Math.sin(time * 0.00031 + 0.8) * 0.08,
    0,
    1
  );

  const controlValue = state.gestureControl ? gestureControlValue : ambientControl;
  particles.setControl(controlValue);
  particles.update(dt);
  renderer.render(scene, camera);
  animationFrameId = requestAnimationFrame(animate);
};

animationFrameId = requestAnimationFrame(animate);

window.addEventListener("beforeunload", () => {
  cancelAnimationFrame(animationFrameId);
  ui.destroy();
  handGesture.stop();
  particles.dispose();
  disposeScene();
});
