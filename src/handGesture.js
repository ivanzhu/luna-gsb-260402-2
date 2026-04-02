export function createHandGestureDetector(options = {}) {
  let video = null;
  let hands = null;
  let isReady = false;
  let isRunning = false;
  let lastHandOpenness = 0.5;
  let smoothedOpenness = 0.5;
  let onStatusChange = options.onStatusChange || (() => {});
  let onOpennessChange = options.onOpennessChange || (() => {});
  let sensitivity = options.sensitivity ?? 1.0;
  let smoothing = options.smoothing ?? 0.85;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (a, b, t) => a + (b - a) * t;

  function calculateDistance(p1, p2) {
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    const dz = p1.z - p2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  function calculateHandOpenness(landmarks) {
    const wrist = landmarks[0];
    const fingertips = [4, 8, 12, 16, 20].map(i => landmarks[i]);
    const fingerBases = [2, 5, 9, 13, 17].map(i => landmarks[i]);

    let totalOpenness = 0;
    for (let i = 0; i < 5; i++) {
      const tipDistance = calculateDistance(fingertips[i], wrist);
      const baseDistance = calculateDistance(fingerBases[i], wrist);
      totalOpenness += tipDistance / baseDistance;
    }

    const averageRatio = totalOpenness / 5;
    const baseClosed = 1.2;
    const baseOpen = 2.2;
    const range = baseOpen - baseClosed;

    let normalizedOpenness = (averageRatio - baseClosed) / range;
    normalizedOpenness = 0.5 + (normalizedOpenness - 0.5) * sensitivity;

    return clamp(normalizedOpenness, 0, 1);
  }

  async function loadScripts() {
    return new Promise((resolve, reject) => {
      if (window.Hands) {
        resolve();
        return;
      }

      const scripts = [
        'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hands.min.js',
        'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils@0.3.1675466862/camera_utils.min.js'
      ];

      let loaded = 0;

      scripts.forEach(src => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => {
          loaded++;
          if (loaded === scripts.length) {
            resolve();
          }
        };
        script.onerror = reject;
        document.head.appendChild(script);
      });
    });
  }

  async function init() {
    try {
      onStatusChange('正在加载手势识别模型...');

      await loadScripts();

      hands = new window.Hands({
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`;
        }
      });

      hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      hands.onResults(onResults);

      video = document.createElement('video');
      video.style.display = 'none';
      document.body.appendChild(video);

      const camera = new window.Camera(video, {
        onFrame: async () => {
          await hands.send({ image: video });
        },
        width: 640,
        height: 480
      });

      await camera.start();

      isReady = true;
      isRunning = true;
      onStatusChange('手势检测已启动，请面对摄像头张开/握拳控制粒子');

    } catch (error) {
      console.error('手势检测初始化失败:', error);
      onStatusChange('手势检测初始化失败，回退到环境动效模式', 'warning');
    }
  }

  function onResults(results) {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      return;
    }

    let totalOpenness = 0;
    for (const landmarks of results.multiHandLandmarks) {
      totalOpenness += calculateHandOpenness(landmarks);
    }

    const averageOpenness = totalOpenness / results.multiHandLandmarks.length;
    lastHandOpenness = averageOpenness;

    smoothedOpenness = lerp(smoothedOpenness, lastHandOpenness, 1 - smoothing);
    onOpennessChange(smoothedOpenness);
  }

  return {
    init,
    setSensitivity(value) {
      sensitivity = value;
    },
    setSmoothing(value) {
      smoothing = value;
    },
    getOpenness() {
      return smoothedOpenness;
    },
    isReady() {
      return isReady;
    },
    isRunning() {
      return isRunning;
    },
    destroy() {
      if (video) {
        video.remove();
      }
    }
  };
}
