import GUI from "lil-gui";

export function initUI(state, handlers) {
  const gui = new GUI({
    title: "粒子控制"
  });
  gui.domElement.classList.add("gui-bottom-right");

  gui
    .add(state, "shape", {
      球体: "sphere",
      圣诞树: "christmasTree"
    })
    .name("形状")
    .onChange(handlers.onShapeChange);

  gui.addColor(state, "color").name("颜色").onChange(handlers.onColorChange);

  gui
    .add(state, "particleCount", 2000, 20000, 500)
    .name("粒子数")
    .onFinishChange((value) => handlers.onParticleCountChange(Math.round(value)));

  gui
    .add(state, "particleSize", 0.008, 0.09, 0.002)
    .name("粒子大小")
    .onChange(handlers.onParticleSizeChange);

  const gestureFolder = gui.addFolder("手势控制");

  gestureFolder
    .add(state, "gestureControl")
    .name("启用手势控制")
    .onChange(handlers.onGestureControlChange);

  gestureFolder
    .add(state, "gestureSensitivity", 0.3, 2.0, 0.1)
    .name("手势敏感度")
    .onChange(handlers.onGestureSensitivityChange);

  gestureFolder
    .add(state, "gestureSmoothing", 0.0, 1.0, 0.05)
    .name("平滑度")
    .onChange(handlers.onGestureSmoothingChange);

  gestureFolder.open();

  const fullscreenButton = document.getElementById("fullscreen-btn");
  const onFullScreenChange = () => {
    if (!fullscreenButton) {
      return;
    }
    fullscreenButton.textContent = document.fullscreenElement ? "退出全屏" : "全屏";
  };

  const onFullscreenClick = () => {
    handlers.onToggleFullscreen();
  };

  fullscreenButton?.addEventListener("click", onFullscreenClick);
  document.addEventListener("fullscreenchange", onFullScreenChange);
  onFullScreenChange();

  return {
    gui,
    updateDisplay() {
      gui.controllers.forEach((controller) => controller.updateDisplay());
      gestureFolder.controllers.forEach((controller) => controller.updateDisplay());
    },
    destroy() {
      gui.destroy();
      fullscreenButton?.removeEventListener("click", onFullscreenClick);
      document.removeEventListener("fullscreenchange", onFullScreenChange);
    }
  };
}
