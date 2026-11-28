import { useEffect, useRef, useState } from "react";
import {
  abs,
  arg,
  c,
  div,
  exp,
  mul,
  sin,
  type Complex,
} from "../../lib/complex";
import LabShell from "./LabShell";

const VIEW = 1.35;

type ZooItem = {
  label: string;
  kind: string;
  f: (z: Complex) => Complex;
};

const items: ZooItem[] = [
  {
    label: "sin z / z",
    kind: "可去奇点",
    f: (z) => (abs(z) < 1e-9 ? c(1, 0) : div(sin(z), z)),
  },
  {
    label: "1 / z",
    kind: "简单极点",
    f: (z) => div(c(1, 0), z),
  },
  {
    label: "1 / z²",
    kind: "二阶极点",
    f: (z) => div(c(1, 0), mul(z, z)),
  },
  {
    label: "e^(1/z)",
    kind: "本性奇点",
    f: (z) => (abs(z) < 1e-9 ? c(Number.NaN, Number.NaN) : exp(div(c(1, 0), z))),
  },
];

function hslToRgb(h: number, s: number, l: number) {
  const hue = ((h % 1) + 1) % 1;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + hue * 12) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}

export default function SingularityZoo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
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
    const panelW = (size.w - gap) / 2;
    const panelH = (size.h - gap) / 2;
    const view = VIEW / zoom;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const data = image.data;

    for (let py = 0; py < canvas.height; py += 2) {
      for (let px = 0; px < canvas.width; px += 2) {
        const col = px / dpr < panelW ? 0 : 1;
        const row = py / dpr < panelH ? 0 : 1;
        const item = items[row * 2 + col];
        const ox = col === 0 ? panelW / 2 : panelW + gap + panelW / 2;
        const oy = row === 0 ? panelH / 2 : panelH + gap + panelH / 2;
        const x = ((px / dpr - ox) / Math.min(panelW, panelH)) * (2 * view);
        const y = ((oy - py / dpr) / Math.min(panelW, panelH)) * (2 * view);
        const z = c(x, y);
        const value = item.f(z);
        let rgb: number[];
        if (!Number.isFinite(value.re) || !Number.isFinite(value.im) || Math.hypot(x, y) > view * 1.05) {
          rgb = [25, 24, 22];
        } else {
          const hue = ((arg(value) / (2 * Math.PI)) % 1 + 1) % 1;
          const light = 0.38 + Math.min(0.22, Math.log1p(abs(value)) * 0.07);
          rgb = hslToRgb(hue, 0.62, light);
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
    ctx.putImageData(image, 0, 0);

    ctx.strokeStyle = "#191816";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(panelW, 0);
    ctx.lineTo(panelW, size.h);
    ctx.moveTo(0, panelH);
    ctx.lineTo(size.w, panelH);
    ctx.stroke();

    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    items.forEach((item, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = col === 0 ? 12 : panelW + gap + 12;
      const y = row === 0 ? 20 : panelH + gap + 20;
      ctx.fillStyle = "#f2ede1";
      ctx.fillText(`${item.label} · ${item.kind}`, x, y);
    });
  }, [size, zoom]);

  return (
    <LabShell
      number="11"
      title="奇点动物园"
      task="对照可去奇点、极点、本性奇点的相位图：绕 z=0 一圈，颜色各转几圈。"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas ref={canvasRef} className="lab-canvas" role="img" aria-label="四类孤立奇点的相位图对比" />
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <label htmlFor="sz-zoom">缩放 = {zoom.toFixed(1)}</label>
            <input
              id="sz-zoom"
              type="range"
              min={0.6}
              max={2}
              step={0.1}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
            />
          </div>
          <div className="readout">
            <div>
              <span>sin z / z</span>
              <span>可去</span>
            </div>
            <div>
              <span>1 / z</span>
              <span>一阶极点</span>
            </div>
            <div>
              <span>1 / z²</span>
              <span>二阶极点</span>
            </div>
            <div>
              <span>e^(1/z)</span>
              <span>本性</span>
            </div>
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>极点附近颜色转几圈？阶数如何体现？</li>
            <li>本性奇点附近为什么“所有颜色都出现”？</li>
            <li>可去奇点为什么看起来“没事”？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            孤立奇点由 Laurent 主部决定：没有负幂项是可去奇点；有限个负幂项是极点；无穷多个负幂项是本性质点。
          </p>
          <p>相位图把绕奇点一圈的辐角变化画成颜色循环，阶数越高，颜色转得越快。</p>
        </>
      }
    />
  );
}
