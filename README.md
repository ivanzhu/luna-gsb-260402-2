# 3D 粒子交互场

## 项目介绍
本项目是一个基于 `Three.js` 的实时 3D 粒子系统。
页面使用环境动效驱动粒子群的收缩与扩散，并支持通过控制面板切换形态、调整颜色和粒子参数。
项目使用 `Vite + HTML + JavaScript` 开发，包管理器为 `pnpm`。

## 项目功能
- 环境动效驱动粒子群的收缩与扩散
- 粒子形态切换：球体 / 圣诞树
- 颜色选择器实时调整粒子颜色
- 粒子数量、粒子大小可调
- 全屏按钮控制页面全屏/退出全屏

## 技术栈
- 前端框架：`Vite`
- 渲染引擎：`Three.js`
- 参数面板：`lil-gui`
- 包管理：`pnpm`

## 项目目录结构
```text
project
├── index.html
├── style.css
├── package.json
├── pnpm-lock.yaml
├── .npmrc
└── src
    ├── main.js
    ├── scene.js
    ├── particles.js
    ├── shapes.js
    └── ui.js
```

## 本地运行
1. 安装依赖
```bash
pnpm install
```

2. 启动开发服务
```bash
pnpm dev
```

3. 浏览器访问
```text
http://localhost:3000
```

## 生产构建
```bash
pnpm build
```

## 使用说明
- 建议使用最新版 Chrome / Edge。
- 页面加载后会自动进入环境动效模式。
