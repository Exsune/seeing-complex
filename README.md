# 看见复变 / Seeing Complex

一本分单元、可独立阅读、Bauhaus + 3D 的复变函数可视化教材。

![首页](./docs/screenshots/home.png)

![第 2 单元 · 映射机器](./docs/screenshots/unit2-mapping.png)

![第 2 单元 · 解析地形](./docs/screenshots/unit2-landscape.png)

![第 1 单元 · Riemann 球](./docs/screenshots/unit-3d.png)

![第 3 单元 · CR 方程](./docs/screenshots/unit3-cr.png)

![第 4 单元 · 多值性电梯](./docs/screenshots/unit4-elevator.png)

![第 5 单元 · 围道积分](./docs/screenshots/unit5-contour.png)

![第 6 单元 · 奇点动物园](./docs/screenshots/unit6-zoo.png)

- 中文正文 + 英文术语
- 10 个单元，16 个交互实验
- 手机 / 平板 / 桌面
- GitHub Pages 静态部署
- 不做练习题，只有例题、证明和观察任务

## 当前状态

- M0 基础工程：完成（Astro + React + MDX + KaTeX + Three.js）
- M1 设计系统与站点骨架：完成
- Unit 00 导览：可读
- Unit 01 复数与复平面：可读
- Unit 02 复变函数与映射：可读
- Unit 03 解析函数：可读
- Unit 04 初等函数与多值性：可读
- Unit 05 复积分：可读
- Unit 06 级数与奇点：可读
- Unit 07 留数：可读
- Unit 08 共形映射：可读
- Unit 09 调和函数与应用：可读
- Unit 10 积分变换：可读
- 16 个交互实验：全部可用
- 10 单元 + 导览：完成

`npm run check`、`npm run test`、`npm run build` 均通过。

## 开发

```bash
npm install
npm run dev
```

本地预览：

```bash
npm run build
npm run preview
```

## 构建与检查

```bash
npm run check
npm run test
npm run build
```

## 技术栈

Astro + React islands + TypeScript + MDX + KaTeX + Three.js/R3F + Canvas 2D。

## 部署

推送到 `main` 后由 GitHub Actions 自动构建并部署到 GitHub Pages。

首次部署前需要在 GitHub 仓库里启用 Pages：

1. 打开 `https://github.com/Exsune/seeing-complex/settings/pages`
2. Build and deployment → Source 选择 **GitHub Actions**
3. 回到 Actions，重新运行 `Deploy to GitHub Pages`

仓库：`Exsune/seeing-complex`  
地址：`https://exsune.github.io/seeing-complex/`

## 许可

- 代码：MIT，见 [LICENSE](./LICENSE)
- 站内正文、原创插图、原创交互：CC BY-SA 4.0
- 参考教材与素材：见 [CREDITS.md](./CREDITS.md)
