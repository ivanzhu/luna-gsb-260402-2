import "./../style.css";
import { createParticleSystem } from "./particles";
import { createScene } from "./scene";
import { initUI } from "./ui";
import { createHandTracking } from "./handTracking";

const state = {
  shape: "sphere",
  particleCount: 8000,
  particleSize: 0.028,
  color: "#36d8ff",
  controlMode: "ambient",
  gestureSensitivity: 1.0,
  gestureSmoothness: 0.5
};

const sceneContainer = document.getElementById("scene-root");
const statusElement = document.getElementById("status");
const videoElement = document.getElementById("video");
const cameraPreview = document.getElementById("camera-preview");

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

const handTracking = createHandTracking();
let mpCamera = null;

async function startCamera() {
  try {
    const hands = await handTracking.initialize();
    if (!hands) {
      throw new Error("Failed to initialize hands");
    }
    handTracking.setSensitivity(state.gestureSensitivity);
    handTracking.setSmoothness(state.gestureSmoothness);

    videoElement.style.display = "none";
    videoElement.width = 640;
    videoElement.height = 480;

    if (typeof window !== "undefined" && window.Camera) {
      mpCamera = new window.Camera(videoElement, {
        onFrame: async () => {
          if (state.controlMode === "gesture") {
            await hands.send({ image: videoElement });
          }
        },
        width: 640,
        height: 480
      });

      await mpCamera.start();
    } else {
      console.error("MediaPipe Camera not loaded");
      throw new Error("MediaPipe Camera not available");
    }

    cameraPreview.innerHTML = "";
    const previewContainer = document.createElement("div");
    previewContainer.style.width = "100%";
    previewContainer.style.height = "100%";
    previewContainer.style.position = "relative";
    previewContainer.style.overflow = "hidden";
    previewContainer.style.backgroundColor = "#000";

    const canvasPreview = document.createElement("canvas");
    canvasPreview.style.width = "100%";
    canvasPreview.style.height = "100%";
    canvasPreview.style.objectFit = "cover";
    canvasPreview.style.transform = "scaleX(-1)";
    const previewCtx = canvasPreview.getContext("2d");

    previewContainer.appendChild(canvasPreview);
    cameraPreview.appendChild(previewContainer);
    cameraPreview.classList.add("active");

    const updatePreview = () => {
      if (state.controlMode === "gesture" && videoElement.readyState >= 2) {
        canvasPreview.width = videoElement.videoWidth || 640;
        canvasPreview.height = videoElement.videoHeight || 480;
        previewCtx.save();
        previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
        previewCtx.drawImage(videoElement, 0, 0, canvasPreview.width, canvasPreview.height);
        previewCtx.restore();
      }
      if (state.controlMode === "gesture") {
        requestAnimationFrame(updatePreview);
      }
    };
    updatePreview();

    setStatus("摄像头已启动，手势控制模式就绪。");
  } catch (error) {
    console.error("Camera error:", error);
    setStatus("无法访问摄像头，请检查权限设置。", "error");
    state.controlMode = "ambient";
  }
}

function stopCamera() {
  if (mpCamera) {
    mpCamera.stop();
    mpCamera = null;
  }
  cameraPreview.classList.remove("active");
  cameraPreview.innerHTML = "";
  handTracking.resetActive();
  setStatus("环境动效模式已启动。");
}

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
  onControlModeChange(value) {
    state.controlMode = value;
    if (value === "gesture") {
      startCamera();
    } else {
      stopCamera();
    }
  },
  onSensitivityChange(value) {
    state.gestureSensitivity = value;
    handTracking.setSensitivity(value);
  },
  onSmoothnessChange(value) {
    state.gestureSmoothness = value;
    handTracking.setSmoothness(value);
  }
});

let animationFrameId = 0;
let lastTime = performance.now();

const animate = (time) => {
  const dt = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;

  let controlValue;

  if (state.controlMode === "gesture" && handTracking.isActive()) {
    controlValue = handTracking.getControlValue();
  } else {
    controlValue = clamp(
      0.5 + Math.sin(time * 0.0009) * 0.14 + Math.sin(time * 0.00031 + 0.8) * 0.08,
      0,
      1
    );
  }

  particles.setControl(controlValue);
  particles.update(dt);
  renderer.render(scene, camera);
  animationFrameId = requestAnimationFrame(animate);
};

animationFrameId = requestAnimationFrame(animate);

window.addEventListener("beforeunload", () => {
  cancelAnimationFrame(animationFrameId);
  stopCamera();
  handTracking.dispose();
  ui.destroy();
  particles.dispose();
  disposeScene();
});
