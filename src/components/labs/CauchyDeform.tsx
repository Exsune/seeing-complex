import { useEffect, useRef, useState } from "react";
import {
  add,
  c,
  formatComplex,
  formatNumber,
  mul,
  type Complex,
} from "../../lib/complex";
import LabShell from "./LabShell";

type CauchyKey = "inv" | "shift" | "quad" | "expz";

type CauchyPreset = {
  key: CauchyKey;
  label: string;
  formula: string;
  residues: Array<{ point: Complex; value: Complex; label: string }>;
};

const presets: Record<CauchyKey, CauchyPreset> = {
  inv: {
    key: "inv",
    label: "1/z",
    formula: "∮ 1/z dz",
    residues: [{ point: c(0, 0), value: c(1, 0), label: "0" }],
  },
  shift: {
    key: "shift",
    label: "1/(z−1)",
    formula: "∮ 1/(z−1) dz",
    residues: [{ point: c(1, 0), value: c(1, 0), label: "1" }],
  },
  quad: {
    key: "quad",
    label: "1/(z²+1)",
    formula: "∮ 1/(z²+1) dz",
    residues: [
      { point: c(0, 1), value: c(0, -0.5), label: "i" },
      { point: c(0, -1), value: c(0, 0.5), label: "−i" },
    ],
  },
  expz: {
    key: "expz",
    label: "eᶻ/z",
    formula: "∮ eᶻ/z dz",
    residues: [{ point: c(0, 0), value: c(1, 0), label: "0" }],
  },
};

const VIEW = 2.5;

export default function CauchyDeform() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [fn, setFn] = useState<CauchyKey>("inv");
  const [radius, setRadius] = useState(2);
  const [playing, setPlaying] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      setSize({
        w: Math.max(1, entry.contentRect.width),
        h: Math.max(1, entry.contentRect.height),
      });
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setRadius((current) => Math.max(0.05, current - 0.015));
    }, 40);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (playing && radius <= 0.06) setPlaying(false);
  }, [playing, radius]);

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

    const cx = size.w / 2;
    const cy = size.h / 2;
    const scale = Math.min(size.w, size.h) / (2 * VIEW);
    const toPx = (z: Complex) => ({ x: cx + z.re * scale, y: cy - z.im * scale });

    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(0, 0, size.w, size.h);

    const faint = "rgba(25,24,22,0.12)";
    const ink = "#191816";
    const accent = "#d3341b";
    const blue = "#1d4fa3";

    ctx.strokeStyle = faint;
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i += 1) {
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
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(size.w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, size.h);
    ctx.stroke();

    const preset = presets[fn];
    const enclosed = preset.residues.filter((residue) => {
      const distance = Math.hypot(residue.point.re, residue.point.im);
      return distance < radius;
    });

    // inside shading
    ctx.fillStyle = "rgba(211,52,27,0.06)";
    ctx.beginPath();
    ctx.arc(cx, cy, radius * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * scale, 0, Math.PI * 2);
    ctx.stroke();

    // arrow on the contour
    const arrowAngle = -Math.PI / 3;
    const ax = cx + Math.cos(arrowAngle) * radius * scale;
    const ay = cy + Math.sin(arrowAngle) * radius * scale;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(ax, ay, 6, 0, Math.PI * 2);
    ctx.fill();

    preset.residues.forEach((residue) => {
      const p = toPx(residue.point);
      ctx.fillStyle = enclosed.includes(residue) ? blue : "rgba(29,79,163,0.28)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.font = '600 12px "Space Grotesk Variable", ui-monospace, monospace';
      ctx.fillText(residue.label, p.x + 10, p.y - 10);
    });

    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("闭合围道 γ", 12, 20);
    ctx.fillText("蓝色点：围道内的奇点", 12, size.h - 14);
  }, [size, fn, radius]);

  const preset = presets[fn];
  const enclosed = preset.residues.filter((residue) => Math.hypot(residue.point.re, residue.point.im) < radius);
  const integral = enclosed.reduce((sum, residue) => add(sum, residue.value), c(0, 0));
  const result = mul(c(0, 2 * Math.PI), integral);

  const reset = () => {
    setFn("inv");
    setRadius(2);
    setPlaying(false);
  };

  return (
    <LabShell
      number="09"
      title="Cauchy 形变环"
      task="收缩围道，观察积分值何时不变、何时跳变；跨过奇点时发生了什么？"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas ref={canvasRef} className="lab-canvas" role="img" aria-label="Cauchy 围道形变交互图" />
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <label htmlFor="cd-fn">被积函数</label>
            <select id="cd-fn" value={fn} onChange={(event) => setFn(event.target.value as CauchyKey)}>
              {Object.values(presets).map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="control-group">
            <label htmlFor="cd-r">围道半径 R = {formatNumber(radius, 2)}</label>
            <input
              id="cd-r"
              type="range"
              min={0.05}
              max={2.2}
              step={0.01}
              value={radius}
              onChange={(event) => {
                setRadius(Number(event.target.value));
                setPlaying(false);
              }}
            />
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn--ghost" onClick={() => setPlaying((value) => !value)}>
              {playing ? "暂停" : "收缩"}
            </button>
            <button type="button" className="btn btn--ghost" onClick={reset}>
              重置
            </button>
          </div>
          <div className="readout" aria-live="polite">
            <div>
              <span>围道内奇点</span>
              <span>{enclosed.length}</span>
            </div>
            <div>
              <span>留数和</span>
              <span>{formatComplex(integral)}</span>
            </div>
            <div>
              <span>积分值</span>
              <span>{formatComplex(result)}</span>
            </div>
            <div>
              <span>公式</span>
              <span>{preset.formula}</span>
            </div>
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>围道不跨过奇点时，积分为什么不变？</li>
            <li>跨过奇点时，积分值为什么跳？</li>
            <li>收缩到最后，积分由什么决定？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            Cauchy 定理：若 f 在围道内部及边界上解析，则 ∮γ f dz = 0。
            若有孤立奇点，围道可以缩成围绕奇点的小圆，积分只留下留数：<code>∮γ f dz = 2πi Σ Res(f,a)</code>。
          </p>
          <p>这里用圆半径 R 控制围道。R 跨过奇点时，围道内留数和改变，积分值随之跳变。</p>
        </>
      }
    />
  );
}
