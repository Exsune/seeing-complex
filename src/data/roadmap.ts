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
    blurb: "先聊聊复数为什么值得画在平面上，以及这本书怎么读。",
    status: "published",
  },
  {
    order: "01",
    slug: "complex-plane",
    title: "复数与复平面",
    subtitle: "Numbers as geometry",
    blurb: "把复数放回平面：点、向量、旋转、单位根，还有无穷远点。",
    status: "published",
  },
  {
    order: "02",
    slug: "functions-mappings",
    title: "复变函数与映射",
    subtitle: "Functions as maps",
    blurb: "看一个函数怎样搬动整片平面：网格弯折、曲线变形、零极点露出来。",
    status: "published",
  },
  {
    order: "03",
    slug: "analytic-functions",
    title: "解析函数",
    subtitle: "Derivative as rotation",
    blurb: "复导数到底在做什么？从差商到 Cauchy–Riemann，再到调和函数。",
    status: "published",
  },
  {
    order: "04",
    slug: "elementary-functions",
    title: "初等函数与多值性",
    subtitle: "Many values, one surface",
    blurb: "指数、对数、幂都会变得多值；分支切割和 Riemann 面帮你把它们铺平。",
    status: "published",
  },
  {
    order: "05",
    slug: "complex-integration",
    title: "复积分",
    subtitle: "Integration along paths",
    blurb: "沿着路径把 f(z)dz 加起来；Cauchy 定理让很多积分只跟端点和奇点有关。",
    status: "published",
  },
  {
    order: "06",
    slug: "series-singularities",
    title: "级数与奇点",
    subtitle: "Local Portraits",
    blurb: "把函数在奇点附近拆成级数；可去、极点、本性，各有各的长相。",
    status: "published",
  },
  {
    order: "07",
    slug: "residue-theorem",
    title: "留数",
    subtitle: "The Residue Theorem",
    blurb: "围道缩到奇点旁边，积分只剩留数。实积分也能这样算。",
    status: "published",
  },
  {
    order: "08",
    slug: "conformal-mapping",
    title: "共形映射",
    subtitle: "Geometry Preserved",
    blurb: "保角的映射长什么样？从 Möbius 到 Joukowski，把区域揉成好算的形状。",
    status: "published",
  },
  {
    order: "09",
    slug: "harmonic-functions",
    title: "调和函数与应用",
    subtitle: "Fields and Flows",
    blurb: "解析函数的实部和虚部都是调和函数；它们能描述热、流体和电场。",
    status: "published",
  },
  {
    order: "10",
    slug: "integral-transforms",
    title: "积分变换",
    subtitle: "Fourier and Laplace",
    blurb: "Fourier 和 Laplace 把函数搬到频率空间；收敛域和极点决定一切。",
    status: "published",
  },
];

export const publishedRoadmap = roadmap.filter(
  (unit): unit is RoadmapUnit & { slug: string } => unit.status === "published" && Boolean(unit.slug),
);
