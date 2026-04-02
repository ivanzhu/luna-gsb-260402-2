import { Hands, VERSION } from "@mediapipe/hands";

export function createHandGestureDetector(options = {}) {
  const config = {
    sensitivity: options.sensitivity ?? 1.0,
    smoothing: options.smoothing ?? 0.5,
    onHandDetected: options.onHandDetected,
    onControlValue: options.onControlValue,
    onStatus: options.onStatus
  };

  let hands = null;
  let videoElement = null;
  let canvasElement = null;
  let isRunning = false;
  let smoothedControlValue = 0.5;
  let animationFrameId = 0;
  const MIN_EXPECTED_DISTANCE = 0.05;
  const MAX_EXPECTED_DISTANCE = 0.8;
  let consecutiveTwoHands = 0;
  let lastValidTwoHandValue = 0.5;

  function calculateHandOpenness(landmarks) {
    if (!landmarks || landmarks.length < 21) {
      return 0.5;
    }

    const palmBase = landmarks[0];
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const middleTip = landmarks[12];
    const ringTip = landmarks[16];
    const pinkyTip = landmarks[20];

    const thumbMcp = landmarks[2];
    const indexPip = landmarks[6];
    const middlePip = landmarks[10];
    const ringPip = landmarks[14];
    const pinkyPip = landmarks[18];

    function distance2d(p1, p2) {
      return Math.sqrt(
        Math.pow(p1.x - p2.x, 2) +
        Math.pow(p1.y - p2.y, 2)
      );
    }

    const thumbOpen = distance2d(thumbTip, thumbMcp) / distance2d(thumbMcp, palmBase);
    const indexOpen = distance2d(indexTip, indexPip) / distance2d(indexPip, palmBase);
    const middleOpen = distance2d(middleTip, middlePip) / distance2d(middlePip, palmBase);
    const ringOpen = distance2d(ringTip, ringPip) / distance2d(ringPip, palmBase);
    const pinkyOpen = distance2d(pinkyTip, pinkyPip) / distance2d(pinkyPip, palmBase);

    const avgOpenness = (thumbOpen + indexOpen + middleOpen + ringOpen + pinkyOpen) / 5;
    const normalizedOpenness = Math.min(1, Math.max(0, (avgOpenness - 1) / 1.5));

    return normalizedOpenness;
  }

  function calculateTwoHandDistance(hand1, hand2) {
    const palm1 = hand1[9];
    const palm2 = hand2[9];
    
    function distance2d(p1, p2) {
      return Math.sqrt(
        Math.pow(p1.x - p2.x, 2) +
        Math.pow(p1.y - p2.y, 2)
      );
    }

    return distance2d(palm1, palm2);
  }

  function onResults(results) {
    if (!isRunning) return;

    const multiHandLandmarks = results.multiHandLandmarks;

    if (multiHandLandmarks && multiHandLandmarks.length > 0) {
      let controlValue = 0;
      let handCount = Math.min(2, multiHandLandmarks.length);

      if (handCount === 2) {
        consecutiveTwoHands++;
        
        const currentDistance = calculateTwoHandDistance(multiHandLandmarks[0], multiHandLandmarks[1]);
        
        const clampedDistance = Math.min(MAX_EXPECTED_DISTANCE, Math.max(MIN_EXPECTED_DISTANCE, currentDistance));
        controlValue = (clampedDistance - MIN_EXPECTED_DISTANCE) / (MAX_EXPECTED_DISTANCE - MIN_EXPECTED_DISTANCE);
        controlValue = Math.min(1, Math.max(0, controlValue));
        
        lastValidTwoHandValue = controlValue;
      } else {
        if (consecutiveTwoHands > 0) {
          consecutiveTwoHands = -1;
        } else if (consecutiveTwoHands > -10) {
          consecutiveTwoHands--;
        }
        
        if (consecutiveTwoHands > -10) {
          controlValue = lastValidTwoHandValue;
        } else {
          for (let i = 0; i < handCount; i++) {
            controlValue += calculateHandOpenness(multiHandLandmarks[i]);
          }
          controlValue = controlValue / handCount;
        }
      }

      const adjustedValue = Math.pow(controlValue, 1 / config.sensitivity);
      const smoothingFactor = 1 - config.smoothing * 0.9;
      smoothedControlValue = smoothedControlValue * (1 - smoothingFactor) + adjustedValue * smoothingFactor;

      config.onControlValue?.(smoothedControlValue);
      config.onHandDetected?.(handCount, smoothedControlValue);
      
      if (consecutiveTwoHands > 5) {
        config.onStatus?.(`双手控制中: 张开/合拢手臂控制粒子缩放`, "success");
      } else {
        config.onStatus?.(`手势控制中: 检测到 ${handCount} 只手`, "success");
      }
    } else {
      config.onStatus?.("未检测到手势，请将手置于摄像头前", "warning");
    }
  }

  async function start() {
    if (isRunning) return;

    try {
      config.onStatus?.("正在启动摄像头...", "info");

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          facingMode: "user"
        }
      });

      videoElement = document.createElement("video");
      videoElement.srcObject = stream;
      videoElement.width = 640;
      videoElement.height = 480;
      videoElement.style.display = "none";
      document.body.appendChild(videoElement);

      canvasElement = document.createElement("canvas");
      canvasElement.width = 640;
      canvasElement.height = 480;
      canvasElement.style.display = "none";
      document.body.appendChild(canvasElement);

      await videoElement.play();

      config.onStatus?.("正在加载手势识别模型...", "info");

      hands = new Hands({
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@${VERSION}/${file}`;
        }
      });

      hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      hands.onResults(onResults);

      isRunning = true;

      const processFrame = async () => {
        if (!isRunning) return;
        try {
          await hands.send({ image: videoElement });
        } catch (e) {
        }
        animationFrameId = requestAnimationFrame(processFrame);
      };

      processFrame();

      config.onStatus?.("手势控制已启动，请张开/握拳控制粒子", "success");
      return true;
    } catch (error) {
      console.error("手势检测启动失败:", error);
      config.onStatus?.("摄像头启动失败: " + error.message, "error");
      stop();
      return false;
    }
  }

  function stop() {
    isRunning = false;

    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
    }

    if (videoElement) {
      const stream = videoElement.srcObject;
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      videoElement.remove();
      videoElement = null;
    }

    if (canvasElement) {
      canvasElement.remove();
      canvasElement = null;
    }

    if (hands) {
      hands.close();
      hands = null;
    }

    smoothedControlValue = 0.5;
    consecutiveTwoHands = 0;
    lastValidTwoHandValue = 0.5;
    config.onStatus?.("环境动效模式已启动。");
  }

  return {
    start,
    stop,
    setSensitivity(value) {
      config.sensitivity = value;
    },
    setSmoothing(value) {
      config.smoothing = value;
    },
    getControlValue() {
      return smoothedControlValue;
    },
    isActive() {
      return isRunning;
    }
  };
}
