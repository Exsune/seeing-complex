export type Reference = {
  id: string;
  title: string;
  authors: string;
  version?: string;
  license: string;
  url: string;
  use: string;
  kind: "textbook" | "course" | "design" | "reference";
};

export const references: Reference[] = [
  {
    id: "beck-2025",
    title: "A First Course in Complex Analysis",
    authors: "Matthias Beck, Gerald Marchesi, Dennis Pixton, Lucas Sabalka",
    version: "v1.6, 2025",
    license: "CC BY 4.0",
    url: "https://matthbeck.github.io/complex.html",
    use: "课程结构、定义与定理顺序、习题风格参照；可改编，需署名并标注修改。",
    kind: "textbook",
  },
  {
    id: "howell-2024",
    title: "Complex Analysis",
    authors: "Russell W. Howell, John Mathews",
    version: "2024 updated edition",
    license: "CC BY 4.0",
    url: "https://complexanalysis.org/",
    use: "工程应用、共形映射、调和函数、积分变换章节参照。",
    kind: "textbook",
  },
  {
    id: "lebl-2026",
    title: "Guide to Cultivating Complex Analysis",
    authors: "Jiří Lebl",
    version: "v1.10, 2026",
    license: "CC BY-SA 4.0 / CC BY-NC-SA 4.0",
    url: "https://www.jirka.org/ca/",
    use: "严谨性校对、进阶内容；如改编，本站保持 CC BY-SA 4.0。",
    kind: "textbook",
  },
  {
    id: "mit-1804",
    title: "18.04 Complex Variables with Applications",
    authors: "MIT OpenCourseWare",
    version: "Spring 2018",
    license: "CC BY-NC-SA 4.0",
    url: "https://ocw.mit.edu/courses/18-04-complex-variables-with-applications-spring-2018/",
    use: "课程主题顺序、讲义结构、考试题型参照；不直接复制讲义文字或图。",
    kind: "course",
  },
  {
    id: "ponce-2019",
    title: "Complex Analysis: A Visual and Interactive Introduction",
    authors: "Juan Carlos Ponce Campuzano",
    version: "2019–",
    license: "CC BY-NC-SA 4.0",
    url: "https://complex-analysis.com/",
    use: "视觉教学与交互设计参考；不复制 applet 代码、截图或大段文字。",
    kind: "course",
  },
  {
    id: "nthu-ocw",
    title: "複變數函數論",
    authors: "程守慶 · 國立清華大學 OCW",
    license: "公开观看；逐项授权需确认",
    url: "https://ocw.nthu.edu.tw/courses/289",
    use: "中文术语、课程顺序、较深定理讲解参照；只链接。",
    kind: "course",
  },
  {
    id: "dlmf",
    title: "NIST Digital Library of Mathematical Functions",
    authors: "NIST",
    version: "Release 1.2.8, 2026",
    license: "NIST 保留版权；有限教学/研究复制",
    url: "https://dlmf.nist.gov/",
    use: "特殊函数、公式核对；只引用具体条目并链接，不批量复制。",
    kind: "reference",
  },
  {
    id: "bauhaus-geometry",
    title: "Bauhaus Geometry",
    authors: "salveignis / bauhaus-geometry contributors",
    version: "v1.2.0",
    license: "MIT",
    url: "https://github.com/salveignis/bauhaus-geometry",
    use: "Bauhaus 设计 token、网格、形状、深度分级、对比度检查。",
    kind: "design",
  },
];
