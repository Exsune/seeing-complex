import { useEffect, useRef, useState } from "react";
import {
  add,
  c,
  conj,
  div,
  formatComplex,
  log,
  mul,
  type Complex,
} from "../../lib/complex";
import LabShell from "./LabShell";

type FieldKey = "uniform" | "source" | "vortex" | "doublet";

type FieldPreset = {
  key: FieldKey;
  label: string;
  description: string;
  potential: (z: Complex) => Complex;
  derivative: (z: Complex) => Complex;
};

const presets: Record<FieldKey, FieldPreset> = {
  uniform: {
    key: "uniform",
    label: "均匀流",
    description: "F(z)=z",
    potential: (z) => z,
    derivative: () => c(1, 0),
  },
  source: {
    key: "source",
    label: "源",
    description: "F(z)=log z",
    potential: (z) => log(z),
    derivative: (z) => div(c(1, 0), z),
  },
  vortex: {
    key: "vortex",
    label: "涡",
    description: "F(z)=i log z",
    potential: (z) => mul(c(0, 1), log(z)),
    derivative: (z) => div(c(0, 1), z),
  },
  doublet: {
    key: "doublet",
    label: "偶极子",
    description: "F(z)=1/z",
    potential: (z) => div(c(1, 0), z),
    derivative: (z) => div(c(-1, 0), mul(z, z)),
  },
};

const VIEW = 2.4;

function hslToRgb(h: number, s: number, l: number) {
  const hue = ((h % 1) + 1) % 1;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + hue * 12) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}

export default function HarmonicField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [key, setKey] = useState<FieldKey>("source");
  const [density, setDensity] = useState(7);
  const [showPotential, setShowPotential] = useState(true);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const preset = presets[key];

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
    const toZ = (px: number, py: number) => c((px - cx) / scale, (cy - py) / scale);

    // potential heatmap
    const image = ctx.createImageData(canvas.width, canvas.height);
    const data = image.data;
    for (let py = 0; py < canvas.height; py += 2) {
      for (let px = 0; px < canvas.width; px += 2) {
        const z = toZ(px / dpr, py / dpr);
        let rgb: number[];
        if (Math.hypot(z.re, z.im) > VIEW * 1.08) {
          rgb = [247, 243, 234];
        } else {
          const phi = preset.potential(z).re;
          if (!Number.isFinite(phi)) {
            rgb = [247, 243, 234];
          } else {
            const t = 0.5 + 0.5 * Math.tanh(phi * 0.7);
            rgb = hslToRgb(0.58 - 0.18 * t, 0.35, 0.34 + 0.22 * t);
          }
        }
        for (let yy = 0; yy < 2; yy += 1) {
          for (let xx = 0; xx < 2; xx += 1) {
            const idx = ((py + yy) * canvas.width + (px + xx)) * 4;
            data[idx] = rgb[0];
            data[idx + 1] = rgb[1];
            data[idx + 2] = rgb[2];
            data[idx + 3] = 255;
          }
        }
      }
    }
    if (showPotential) ctx.putImageData(image, 0, 0);
    else {
      ctx.fillStyle = "#f7f3ea";
      ctx.fillRect(0, 0, size.w, size.h);
    }

    // streamlines by integrating conj(F'(z))
    ctx.strokeStyle = showPotential ? "rgba(242,237,225,0.62)" : "#191816";
    ctx.lineWidth = 1.1;
    const seeds: Complex[] = [];
    for (let i = 0; i < density; i += 1) {
      for (let j = 0; j < density; j += 1) {
        seeds.push(c(-VIEW + (2 * VIEW * i) / (density - 1), -VIEW + (2 * VIEW * j) / (density - 1)));
      }
    }

    const trace = (seed: Complex, direction: 1 | -1) => {
      let z = seed;
      ctx.beginPath();
      const start = toPx(z);
      ctx.moveTo(start.x, start.y);
      let drawn = false;
      for (let step = 0; step < 260; step += 1) {
        const d = preset.derivative(z);
        const v = conj(d);
        const speed = Math.hypot(v.re, v.im);
        if (!Number.isFinite(v.re) || !Number.isFinite(v.im) || speed > 20) break;
        z = add(z, mul(v, c(direction * 0.025, 0)));
        if (Math.hypot(z.re, z.im) > VIEW * 1.3 || Math.hypot(z.re, z.im) < 0.03) break;
        const p = toPx(z);
        ctx.lineTo(p.x, p.y);
        drawn = true;
      }
      if (drawn) ctx.stroke();
    };

    for (const seed of seeds) {
      trace(seed, 1);
      trace(seed, -1);
    }

    // axes
    ctx.strokeStyle = showPotential ? "rgba(242,237,225,0.45)" : "rgba(25,24,22,0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(size.w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, size.h);
    ctx.stroke();

    // source/singularity
    if (key !== "uniform") {
      ctx.fillStyle = "#d3341b";
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = showPotential ? "#f2ede1" : "#191816";
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText(`${preset.description} · 等势色 + 流线`, 12, 20);
  }, [size, key, density, showPotential, preset]);

  const sample = c(0.8, 0.6);
  const potential = preset.potential(sample);
  const velocity = conj(preset.derivative(sample));

  return (
    <LabShell
      number="15"
      title="调和函数与流场"
      task="切换流场，观察等势线与流线为什么正交；源、涡、偶极子的几何有什么不同？"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas ref={canvasRef} className="lab-canvas" role="img" aria-label="复势的等势线与流线" />
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <label htmlFor="hf-fn">复势</label>
            <select id="hf-fn" value={key} onChange={(event) => setKey(event.target.value as FieldKey)}>
              {Object.values(presets).map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label} · {item.description}
                </option>
              ))}
            </select>
          </div>
          <div className="control-group">
            <label htmlFor="hf-density">流线密度 = {density}</label>
            <input
              id="hf-density"
              type="range"
              min={5}
              max={16}
              step={1}
              value={density}
              onChange={(event) => setDensity(Number(event.target.value))}
            />
          </div>
          <div className="control-group">
            <label>
              <input
                type="checkbox"
                checked={showPotential}
                onChange={(event) => setShowPotential(event.target.checked)}
              />{" "}
              显示等势色
            </label>
          </div>
          <div className="readout" aria-live="polite">
            <div>
              <span>采样 z</span>
              <span>{formatComplex(sample)}</span>
            </div>
            <div>
              <span>F(z)</span>
              <span>{formatComplex(potential)}</span>
            </div>
            <div>
              <span>速度 conj F′</span>
              <span>{formatComplex(velocity)}</span>
            </div>
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>流线与等势线为什么处处正交？</li>
            <li>源和涡的流线分别是什么形状？</li>
            <li>偶极子在原点附近发生了什么？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            若 F=φ+iψ 解析，则 φ 与 ψ 都是调和函数，且等势线 φ=const 与流线 ψ=const 正交。
            速度场为 <code>v=conj(F′(z))</code>。
          </p>
          <p>均匀流、源、涡、偶极子是流体与静电场里最基本的四种复势。</p>
        </>
      }
    />
  );
}
