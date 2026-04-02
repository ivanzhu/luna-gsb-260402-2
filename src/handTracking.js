const FINGER_TIPS = [4, 8, 12, 16, 20];
const FINGER_PIP = [3, 6, 10, 14, 18];
const WRIST = 0;

export function createHandTracking() {
  let lastControlValue = 0.5;
  let state = {
    sensitivity: 1.0,
    smoothness: 0.5,
    isActive: false
  };

  function calculateHandOpenness(landmarks) {
    const wrist = landmarks[WRIST];
    let totalOpenness = 0;
    let count = 0;

    for (let i = 1; i < 5; i++) {
      const tip = landmarks[FINGER_TIPS[i]];
      const pip = landmarks[FINGER_PIP[i]];

      const tipToWristDist = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
      const pipToWristDist = Math.hypot(pip.x - wrist.x, pip.y - wrist.y);

      if (pipToWristDist > 0) {
        totalOpenness += tipToWristDist / pipToWristDist;
        count++;
      }
    }

    return count > 0 ? totalOpenness / count : 0;
  }

  function normalizeControl(openness) {
    const minOpen = 1.1;
    const maxOpen = 2.0 * state.sensitivity;
    const normalized = Math.max(0, Math.min(1, (openness - minOpen) / (maxOpen - minOpen)));
    return 1 - normalized;
  }

  function smoothValue(current, target, smoothness) {
    const lerp = 1 - smoothness;
    return current * lerp + target * smoothness;
  }

  function onResults(results) {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      return;
    }

    const hand = results.multiHandLandmarks[0];
    const openness = calculateHandOpenness(hand);
    const rawControl = normalizeControl(openness);

    lastControlValue = smoothValue(lastControlValue, rawControl, 1 - state.smoothness);
    state.isActive = true;
  }

  async function initialize() {
    if (typeof window === "undefined" || !window.Hands) {
      console.error("MediaPipe Hands not loaded");
      return null;
    }

    const hands = new window.Hands({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      }
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.5
    });

    hands.onResults(onResults);

    return hands;
  }

  return {
    initialize,
    getControlValue() {
      return lastControlValue;
    },
    setSensitivity(value) {
      state.sensitivity = value;
    },
    setSmoothness(value) {
      state.smoothness = value;
    },
    isActive() {
      return state.isActive;
    },
    resetActive() {
      state.isActive = false;
    },
    dispose() {
    }
  };
}
