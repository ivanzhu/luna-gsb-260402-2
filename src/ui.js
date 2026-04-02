import GUI from "lil-gui";

export function initUI(state, handlers) {
  const gui = new GUI({
    title: "粒子控制"
  });
  gui.domElement.classList.add("gui-bottom-right");

  const generalFolder = gui.addFolder("基本设置");
  generalFolder.open();

  generalFolder
    .add(state, "shape", {
      球体: "sphere",
      圣诞树: "christmasTree"
    })
    .name("形状")
    .onChange(handlers.onShapeChange);

  generalFolder.addColor(state, "color").name("颜色").onChange(handlers.onColorChange);

  generalFolder
    .add(state, "particleCount", 2000, 20000, 500)
    .name("粒子数")
    .onFinishChange((value) => handlers.onParticleCountChange(Math.round(value)));

  generalFolder
    .add(state, "particleSize", 0.008, 0.09, 0.002)
    .name("粒子大小")
    .onChange(handlers.onParticleSizeChange);

  const controlFolder = gui.addFolder("控制模式");
  controlFolder.open();

  controlFolder
    .add(state, "controlMode", {
      环境动效: "ambient",
      手势控制: "gesture"
    })
    .name("控制模式")
    .onChange(handlers.onControlModeChange);

  const gestureFolder = controlFolder.addFolder("手势参数");
  gestureFolder.open();

  gestureFolder
    .add(state, "gestureSensitivity", 0.5, 2.0, 0.1)
    .name("手势敏感度")
    .onChange(handlers.onSensitivityChange);

  gestureFolder
    .add(state, "gestureSmoothness", 0.1, 0.9, 0.05)
    .name("平滑度")
    .onChange(handlers.onSmoothnessChange);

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
    destroy() {
      gui.destroy();
      fullscreenButton?.removeEventListener("click", onFullscreenClick);
      document.removeEventListener("fullscreenchange", onFullScreenChange);
    }
  };
}
