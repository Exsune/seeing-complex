export type UnitStatus = "published" | "writing" | "planned";

export type RoadmapUnit = {
  order: string;
  slug?: string;
  title: string;
  subtitle: string;
  blurb: string;
  status: UnitStatus;
};

export const roadmap: RoadmapUnit[] = [
  {
    order: "00",
    slug: "guide",
    title: "导览",
    subtitle: "Why complex?",
    blurb: "从“为什么需要复数”开始，建立整本书的阅读方式与视觉语言。",
    status: "published",
  },
  {
    order: "01",
    slug: "complex-plane",
    title: "复数与复平面",
    subtitle: "Numbers as geometry",
    blurb: "把复数看成点、向量和旋转缩放；认识极坐标、单位根与 Riemann 球。",
    status: "published",
  },
  {
    order: "02",
    slug: "functions-mappings",
    title: "复变函数与映射",
    subtitle: "Functions as maps",
    blurb: "从平面到平面的映射；网格如何弯折，解析地形如何暴露零极点。",
    status: "published",
  },
  {
    order: "03",
    slug: "analytic-functions",
    title: "解析函数",
    subtitle: "Derivative as rotation",
    blurb: "复导数为什么是“旋转 + 缩放”；Cauchy–Riemann 方程与调和函数。",
    status: "published",
  },
  {
    order: "04",
    slug: "elementary-functions",
    title: "初等函数与多值性",
    subtitle: "Many values, one surface",
    blurb: "指数、对数、幂与分支切割；用 Riemann 面把多值性变成几何。",
    status: "published",
  },
  {
    order: "05",
    slug: "complex-integration",
    title: "复积分",
    subtitle: "Integration along paths",
    blurb: "沿路径累加复数；Cauchy 定理、积分公式与围道形变。",
    status: "published",
  },
  {
    order: "06",
    slug: "series-singularities",
    title: "级数与奇点",
    subtitle: "Local Portraits",
    blurb: "Taylor 与 Laurent 级数；可去奇点、极点、本性奇点的“表情”。",
    status: "published",
  },
  {
    order: "07",
    slug: "residue-theorem",
    title: "留数",
    subtitle: "The Residue Theorem",
    blurb: "围道收缩成一点；留数定理、实积分、辐角原理与 Rouché 定理。",
    status: "published",
  },
  {
    order: "08",
    slug: "conformal-mapping",
    title: "共形映射",
    subtitle: "Geometry Preserved",
    blurb: "Möbius 变换、圆到圆、Joukowski 翼型与 Riemann 映射。",
    status: "published",
  },
  {
    order: "09",
    slug: "harmonic-functions",
    title: "调和函数与应用",
    subtitle: "Fields and Flows",
    blurb: "平均值性质、最大值原理、Dirichlet 问题与流体/静电场。",
    status: "published",
  },
  {
    order: "10",
    slug: "integral-transforms",
    title: "积分变换",
    subtitle: "Fourier and Laplace",
    blurb: "Fourier 与 Laplace 变换，以及它们与复平面的联系。",
    status: "published",
  },
];

export const publishedRoadmap = roadmap.filter(
  (unit): unit is RoadmapUnit & { slug: string } => unit.status === "published" && Boolean(unit.slug),
);
