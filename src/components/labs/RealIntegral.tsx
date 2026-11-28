import { useEffect, useRef, useState } from "react";
import {
  add,
  c,
  div,
  formatComplex,
  formatNumber,
  mul,
  type Complex,
} from "../../lib/complex";
import LabShell from "./LabShell";

type PresetKey = "one" | "four";

type Preset = {
  key: PresetKey;
  label: string;
  f: (z: Complex) => Complex;
  pole: Complex;
  residue: Complex;
  expected: number;
};

const presets: Record<PresetKey, Preset> = {
  one: {
    key: "one",
    label: "1/(1+z²)",
    f: (z) => div(c(1, 0), add(c(1, 0), mul(z, z))),
    pole: c(0, 1),
    residue: c(0, -0.5),
    expected: Math.PI,
  },
  four: {
    key: "four",
    label: "1/(4+z²)",
    f: (z) => div(c(1, 0), add(c(4, 0), mul(z, z))),
    pole: c(0, 2),
    residue: c(0, -0.25),
    expected: Math.PI / 2,
  },
};

function integrateReal(f: (z: Complex) => Complex, R: number, n = 600) {
  const h = (2 * R) / n;
  let sum = c(0, 0);
  for (let k = 0; k < n; k += 1) {
    const x0 = -R + k * h;
    const x1 = x0 + h / 2;
    const x2 = x0 + h;
    const w1 = 4;
    sum = add(sum, add(add(f(c(x0, 0)), mul(f(c(x1, 0)), c(w1, 0))), f(c(x2, 0))));
  }
  return mul(sum, c(h / 6, 0));
}

function integrateArc(f: (z: Complex) => Complex, R: number, n = 400) {
  let sum = c(0, 0);
  for (let k = 0; k < n; k += 1) {
    const t0 = (Math.PI * k) / n;
    const z = c(R * Math.cos(t0), R * Math.sin(t0));
    const dz = c(-R * Math.sin(t0), R * Math.cos(t0));
    sum = add(sum, mul(f(z), mul(dz, c(Math.PI / n, 0))));
  }
  return sum;
}

export default function RealIntegral() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [key, setKey] = useState<PresetKey>("one");
  const [R, setR] = useState(3);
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

  const preset = presets[key];
  const real = integrateReal(preset.f, R);
  const arc = integrateArc(preset.f, R);
  const total = add(real, arc);
  const expected = c(preset.expected, 0);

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

    const ink = "#191816";
    const faint = "rgba(25,24,22,0.12)";
    const accent = "#d3341b";
    const blue = "#1d4fa3";

    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(0, 0, size.w, size.h);

    const scale = Math.min(size.w / (2 * (R + 1)), size.h / (R + 1.8));
    const cx = size.w / 2;
    const cy = size.h * 0.78;
    const toPx = (z: Complex) => ({ x: cx + z.re * scale, y: cy - z.im * scale });

    // grid
    ctx.strokeStyle = faint;
    ctx.lineWidth = 1;
    for (let i = -Math.ceil(R + 1); i <= Math.ceil(R + 1); i += 1) {
      const p = toPx(c(i, 0));
      ctx.beginPath();
      ctx.moveTo(p.x, 0);
      ctx.lineTo(p.x, size.h);
      ctx.stroke();
      const q = toPx(c(0, i));
      ctx.beginPath();
      ctx.moveTo(0, q.y);
      ctx.lineTo(size.w, q.y);
      ctx.stroke();
    }

    // real axis
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(size.w, cy);
    ctx.stroke();

    // contour: real segment + semicircle
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const left = toPx(c(-R, 0));
    const right = toPx(c(R, 0));
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(right.x, right.y);
    ctx.arc(cx, cy, R * scale, 0, Math.PI, true);
    ctx.stroke();

    // pole
    const pole = toPx(preset.pole);
    ctx.fillStyle = blue;
    ctx.beginPath();
    ctx.arc(pole.x, pole.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = '600 12px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("i", pole.x + 10, pole.y - 10);

    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("实积分 + 上半圆弧", 12, 20);
    ctx.fillText(`R = ${R.toFixed(1)}`, 12, size.h - 14);
  }, [size, key, R, preset]);

  return (
    <LabShell
      number="13"
      title="实积分与留数"
      task="增大 R，观察实轴积分如何逼近 π；上半圆弧的贡献为什么趋近 0？"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas ref={canvasRef} className="lab-canvas" role="img" aria-label="半圆围道与实积分近似" />
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <label htmlFor="ri-fn">被积函数</label>
            <select id="ri-fn" value={key} onChange={(event) => setKey(event.target.value as PresetKey)}>
              {Object.values(presets).map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="control-group">
            <label htmlFor="ri-r">半径 R = {R.toFixed(1)}</label>
            <input
              id="ri-r"
              type="range"
              min={1.4}
              max={7}
              step={0.1}
              value={R}
              onChange={(event) => setR(Number(event.target.value))}
            />
          </div>
          <div className="readout" aria-live="polite">
            <div>
              <span>实轴积分</span>
              <span>{formatComplex(real)}</span>
            </div>
            <div>
              <span>圆弧积分</span>
              <span>{formatComplex(arc)}</span>
            </div>
            <div>
              <span>闭合围道</span>
              <span>{formatComplex(total)}</span>
            </div>
            <div>
              <span>2πi·Res</span>
              <span>{formatComplex(expected)}</span>
            </div>
            <div>
              <span>误差</span>
              <span>{formatNumber(Math.hypot(total.re - expected.re, total.im - expected.im), 3)}</span>
            </div>
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>R 增大时，实轴积分是否趋近 π？</li>
            <li>上半圆弧的贡献为什么越来越小？</li>
            <li>换一个极点位置，留数如何改变结果？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            对 <code>1/(1+z²)</code>，上半平面的极点是 i，留数为 1/(2i)。闭合围道积分等于 2πi·(1/(2i)) = π。
            当 R→∞，上半圆弧的贡献趋近 0，所以实轴积分趋近 π。
          </p>
          <p>这就是用留数计算实积分的标准套路：选围道、找极点、估计弧段、取极限。</p>
        </>
      }
    />
  );
}
