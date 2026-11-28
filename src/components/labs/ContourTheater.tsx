import { useEffect, useRef, useState } from "react";
import {
  add,
  c,
  div,
  exp,
  formatComplex,
  fromPolar,
  mul,
  type Complex,
} from "../../lib/complex";
import LabShell from "./LabShell";

type ContourKey = "circle" | "big-circle" | "segment";
type IntegrandKey = "id" | "square" | "inv" | "exp";

const paths: Record<ContourKey, { label: string; point: (t: number) => Complex; closed: boolean }> = {
  circle: { label: "单位圆", point: (t) => fromPolar(1, 2 * Math.PI * t), closed: true },
  "big-circle": { label: "半径 1.6 圆", point: (t) => fromPolar(1.6, 2 * Math.PI * t), closed: true },
  segment: { label: "线段 0→1+i", point: (t) => c(t, t), closed: false },
};

const integrands: Record<IntegrandKey, { label: string; map: (z: Complex) => Complex }> = {
  id: { label: "z", map: (z) => z },
  square: { label: "z²", map: (z) => mul(z, z) },
  inv: { label: "1/z", map: (z) => div(c(1, 0), z) },
  exp: { label: "eᶻ", map: (z) => exp(z) },
};

const VIEW = 2.5;

export default function ContourTheater() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [pathKey, setPathKey] = useState<ContourKey>("circle");
  const [fnKey, setFnKey] = useState<IntegrandKey>("inv");
  const [samples, setSamples] = useState(36);
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      setSize({ w: Math.max(1, entry.contentRect.width), h: Math.max(1, entry.contentRect.height) });
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setProgress((value) => Math.min(1, value + 0.02));
    }, 40);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (playing && progress >= 1) setPlaying(false);
  }, [playing, progress]);

  const path = paths[pathKey];
  const integrand = integrands[fnKey];
  const points: Complex[] = [];
  const vectors: Complex[] = [];
  let cumulative = c(0, 0);
  for (let k = 0; k < samples; k += 1) {
    const z = path.point(k / samples);
    const next = path.point((k + 1) / samples);
    const dz = { re: next.re - z.re, im: next.im - z.im };
    const vector = mul(integrand.map(z), dz);
    points.push(z);
    vectors.push(vector);
    cumulative = add(cumulative, vector);
  }
  const visible = Math.max(1, Math.floor(samples * progress));
  const partial = vectors.slice(0, visible).reduce((sum, v) => add(sum, v), c(0, 0));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.w === 0 || size.h === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);

    const gap = 2;
    const panelWidth = (size.w - gap) / 2;
    const panelHeight = size.h;
    const domainScale = Math.min(panelWidth, panelHeight) / (2 * VIEW);
    const dcx = panelWidth / 2;
    const dcy = panelHeight / 2;

    let maxVector = 1;
    for (let k = 0; k < visible; k += 1) {
      maxVector = Math.max(maxVector, Math.hypot(vectors[k].re, vectors[k].im));
    }
    const maxSum = Math.max(1, Math.hypot(partial.re, partial.im));
    const codomainScale = Math.min(panelWidth, panelHeight) / (2 * Math.max(1.6, maxVector * 1.4, maxSum * 0.8));
    const wcx = panelWidth + gap + panelWidth / 2;
    const wcy = panelHeight / 2;

    const ink = "#191816";
    const faint = "rgba(25,24,22,0.12)";
    const accent = "#d3341b";

    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(0, 0, size.w, size.h);

    ctx.strokeStyle = faint;
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i += 1) {
      const x = dcx + i * domainScale;
      const y = dcy + i * domainScale;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, panelHeight);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(panelWidth, y);
      ctx.stroke();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, dcy);
    ctx.lineTo(panelWidth, dcy);
    ctx.moveTo(dcx, 0);
    ctx.lineTo(dcx, panelHeight);
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k <= 160; k += 1) {
      const z = path.point(k / 160);
      const x = dcx + z.re * domainScale;
      const y = dcy - z.im * domainScale;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    if (path.closed) ctx.closePath();
    ctx.stroke();

    for (let k = 0; k < visible; k += 1) {
      const z = points[k];
      const x = dcx + z.re * domainScale;
      const y = dcy - z.im * domainScale;
      ctx.fillStyle = k % 4 === 0 ? ink : "rgba(25,24,22,0.35)";
      ctx.beginPath();
      ctx.arc(x, y, k % 4 === 0 ? 2.5 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(29,79,163,0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(wcx, wcy);
    let running = c(0, 0);
    for (let k = 0; k < visible; k += 1) {
      running = add(running, vectors[k]);
      ctx.lineTo(wcx + running.re * codomainScale, wcy - running.im * codomainScale);
    }
    ctx.stroke();

    for (let k = 0; k < visible; k += 1) {
      const v = vectors[k];
      ctx.strokeStyle = "rgba(29,79,163,0.28)";
      ctx.beginPath();
      ctx.moveTo(wcx, wcy);
      ctx.lineTo(wcx + v.re * codomainScale, wcy - v.im * codomainScale);
      ctx.stroke();
    }

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(wcx + partial.re * codomainScale, wcy - partial.im * codomainScale, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("z 平面：路径与采样", 12, 20);
    ctx.fillText("w 平面：f(z)Δz 与累加和", panelWidth + gap + 12, 20);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(panelWidth, 0);
    ctx.lineTo(panelWidth, size.h);
    ctx.stroke();
  }, [size, path, fnKey, visible, points, vectors, partial]);

  const reset = () => {
    setPathKey("circle");
    setFnKey("inv");
    setSamples(36);
    setProgress(1);
    setPlaying(false);
  };

  return (
    <LabShell
      number="08"
      title="围道积分剧场"
      task="切换函数与路径，调节采样数，观察 f(z)Δz 如何累加成积分；1/z 绕原点一圈为什么不是 0？"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas ref={canvasRef} className="lab-canvas" role="img" aria-label="围道积分交互图" />
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <label htmlFor="ct-fn">被积函数</label>
            <select id="ct-fn" value={fnKey} onChange={(event) => setFnKey(event.target.value as IntegrandKey)}>
              {Object.entries(integrands).map(([key, item]) => (
                <option key={key} value={key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="control-group">
            <label htmlFor="ct-path">路径</label>
            <select id="ct-path" value={pathKey} onChange={(event) => setPathKey(event.target.value as ContourKey)}>
              {Object.entries(paths).map(([key, item]) => (
                <option key={key} value={key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="control-group">
            <label htmlFor="ct-n">采样数 N = {samples}</label>
            <input
              id="ct-n"
              type="range"
              min={4}
              max={120}
              step={1}
              value={samples}
              onChange={(event) => setSamples(Number(event.target.value))}
            />
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn--ghost" onClick={() => setPlaying((value) => !value)}>
              {playing ? "暂停" : "累加"}
            </button>
            <button type="button" className="btn btn--ghost" onClick={reset}>
              重置
            </button>
          </div>
          <div className="readout" aria-live="polite">
            <div>
              <span>已累加</span>
              <span>{visible} / {samples}</span>
            </div>
            <div>
              <span>部分和</span>
              <span>{formatComplex(partial)}</span>
            </div>
            <div>
              <span>路径闭合</span>
              <span>{path.closed ? "是" : "否"}</span>
            </div>
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>1/z 绕原点一圈，为什么积分不是 0？</li>
            <li>路径反向，积分如何变？</li>
            <li>采样数增加，累加和如何收敛？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            复积分是沿路径累加复数：<code>∫γ f dz = lim Σ f(z_k) Δz_k</code>。
            当 f 在围道内解析时，Cauchy 定理给出 0；若有奇点，积分由留数决定。
          </p>
          <p>1/z 在单位圆上积分为 2πi；这是 Cauchy 积分公式和留数定理的源头。</p>
        </>
      }
    />
  );
}
