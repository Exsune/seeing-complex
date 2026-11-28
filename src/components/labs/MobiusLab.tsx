import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  abs,
  add,
  arg,
  c,
  div,
  formatComplex,
  formatNumber,
  mul,
  sub,
  type Complex,
} from "../../lib/complex";
import LabShell from "./LabShell";

type MobiusKey = "shift" | "rotate" | "inverse" | "cross" | "real";

type MobiusPreset = {
  key: MobiusKey;
  label: string;
  formula: string;
  map: (z: Complex) => Complex;
  derivative: (z: Complex) => Complex;
};

const presets: Record<MobiusKey, MobiusPreset> = {
  shift: {
    key: "shift",
    label: "z + 1",
    formula: "f(z)=z+1",
    map: (z) => add(z, c(1, 0)),
    derivative: () => c(1, 0),
  },
  rotate: {
    key: "rotate",
    label: "i·z",
    formula: "f(z)=iz",
    map: (z) => mul(c(0, 1), z),
    derivative: () => c(0, 1),
  },
  inverse: {
    key: "inverse",
    label: "1/z",
    formula: "f(z)=1/z",
    map: (z) => div(c(1, 0), z),
    derivative: (z) => div(c(-1, 0), mul(z, z)),
  },
  cross: {
    key: "cross",
    label: "(z−1)/(z+1)",
    formula: "f(z)=(z−1)/(z+1)",
    map: (z) => div(sub(z, c(1, 0)), add(z, c(1, 0))),
    derivative: (z) => div(c(2, 0), mul(add(z, c(1, 0)), add(z, c(1, 0)))),
  },
  real: {
    key: "real",
    label: "(2z+1)/(z+2)",
    formula: "f(z)=(2z+1)/(z+2)",
    map: (z) => div(add(mul(c(2, 0), z), c(1, 0)), add(z, c(2, 0))),
    derivative: (z) => div(c(3, 0), mul(add(z, c(2, 0)), add(z, c(2, 0)))),
  },
};

const VIEW = 3.0;

type Panel = { x: number; y: number; w: number; h: number; cx: number; cy: number; scale: number };

function toPanel(panel: Panel, z: Complex) {
  return { x: panel.cx + z.re * panel.scale, y: panel.cy - z.im * panel.scale };
}

function drawMappedGrid(ctx: CanvasRenderingContext2D, panel: Panel, map: (z: Complex) => Complex) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(panel.x, panel.y, panel.w, panel.h);
  ctx.clip();
  ctx.strokeStyle = "rgba(29,79,163,0.55)";
  ctx.lineWidth = 1;

  for (let line = -5; line <= 5; line += 1) {
    const base = line / 2;
    for (const vertical of [true, false]) {
      ctx.beginPath();
      let started = false;
      for (let k = 0; k <= 100; k += 1) {
        const t = -VIEW + (2 * VIEW * k) / 100;
        const input = vertical ? c(base, t) : c(t, base);
        const value = map(input);
        if (!Number.isFinite(value.re) || !Number.isFinite(value.im)) {
          started = false;
          continue;
        }
        const p = toPanel(panel, value);
        if (!started) {
          ctx.moveTo(p.x, p.y);
          started = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

export default function MobiusLab() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef(false);
  const [key, setKey] = useState<MobiusKey>("cross");
  const [z, setZ] = useState<Complex>(c(0.8, 0.7));
  const [showGrid, setShowGrid] = useState(true);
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

    const gap = 2;
    const panelW = (size.w - gap) / 2;
    const panelH = size.h;
    const domain: Panel = { x: 0, y: 0, w: panelW, h: panelH, cx: panelW / 2, cy: panelH / 2, scale: Math.min(panelW, panelH) / (2 * VIEW) };
    const codomain: Panel = { x: panelW + gap, y: 0, w: panelW, h: panelH, cx: panelW + gap + panelW / 2, cy: panelH / 2, scale: Math.min(panelW, panelH) / (2 * VIEW) };

    const ink = "#191816";
    const faint = "rgba(25,24,22,0.12)";
    const accent = "#d3341b";
    const blue = "#1d4fa3";

    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(0, 0, size.w, size.h);

    for (const panel of [domain, codomain]) {
      if (showGrid) {
        ctx.strokeStyle = faint;
        ctx.lineWidth = 1;
        for (let i = -5; i <= 5; i += 1) {
          const p = toPanel(panel, c(i / 2, 0));
          const q = toPanel(panel, c(0, i / 2));
          ctx.beginPath();
          ctx.moveTo(p.x, panel.y);
          ctx.lineTo(p.x, panel.y + panel.h);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(panel.x, q.y);
          ctx.lineTo(panel.x + panel.w, q.y);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(panel.x, panel.cy);
      ctx.lineTo(panel.x + panel.w, panel.cy);
      ctx.moveTo(panel.cx, panel.y);
      ctx.lineTo(panel.cx, panel.y + panel.h);
      ctx.stroke();
    }

    // unit circle and image
    ctx.strokeStyle = "rgba(211,52,27,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(domain.cx, domain.cy, domain.scale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.rect(codomain.x, codomain.y, codomain.w, codomain.h);
    ctx.clip();
    ctx.strokeStyle = "rgba(211,52,27,0.75)";
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    let started = false;
    for (let k = 0; k <= 180; k += 1) {
      const theta = (2 * Math.PI * k) / 180;
      const value = preset.map(c(Math.cos(theta), Math.sin(theta)));
      if (!Number.isFinite(value.re) || !Number.isFinite(value.im)) {
        started = false;
        continue;
      }
      const p = toPanel(codomain, value);
      if (!started) {
        ctx.moveTo(p.x, p.y);
        started = true;
      } else {
        ctx.lineTo(p.x, p.y);
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    if (showGrid) drawMappedGrid(ctx, codomain, preset.map);

    const image = preset.map(z);
    const zp = toPanel(domain, z);
    const wp = toPanel(codomain, image);

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(zp.x, zp.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = '600 12px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("z", zp.x + 9, zp.y - 9);

    if (Number.isFinite(image.re) && Number.isFinite(image.im)) {
      ctx.fillStyle = blue;
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.fillText("f(z)", wp.x + 9, wp.y - 9);
    }

    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("z 平面", 12, 20);
    ctx.fillText("w 平面", panelW + gap + 12, 20);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(panelW, 0);
    ctx.lineTo(panelW, size.h);
    ctx.stroke();
  }, [size, key, z, showGrid, preset]);

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const panelW = (rect.width - 2) / 2;
    const x = event.clientX - rect.left;
    if (x > panelW) return;
    const scale = Math.min(panelW, rect.height) / (2 * VIEW);
    const cx = panelW / 2;
    const cy = rect.height / 2;
    setZ(c((x - cx) / scale, (cy - (event.clientY - rect.top)) / scale));
    dragRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const panelW = (rect.width - 2) / 2;
    const scale = Math.min(panelW, rect.height) / (2 * VIEW);
    const cx = panelW / 2;
    const cy = rect.height / 2;
    setZ(c((Math.max(0, Math.min(panelW, event.clientX - rect.left)) - cx) / scale, (cy - (event.clientY - rect.top)) / scale));
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    dragRef.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {}
  };

  const derivative = preset.derivative(z);
  const reset = () => {
    setKey("cross");
    setZ(c(0.8, 0.7));
    setShowGrid(true);
  };

  return (
    <LabShell
      number="14"
      title="Möbius 变换"
      task="拖动 z，观察网格、单位圆和圆如何被搬动；Möbius 变换为什么把圆映成圆？"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas
            ref={canvasRef}
            className="lab-canvas"
            role="img"
            aria-label="Möbius 变换交互图：z 平面与 w 平面"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <label htmlFor="mb-fn">变换</label>
            <select id="mb-fn" value={key} onChange={(event) => setKey(event.target.value as MobiusKey)}>
              {Object.values(presets).map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="control-group">
            <label>
              <input
                type="checkbox"
                checked={showGrid}
                onChange={(event) => setShowGrid(event.target.checked)}
              />{" "}
              显示网格
            </label>
          </div>
          <button type="button" className="btn btn--ghost" onClick={reset}>
            重置
          </button>
          <div className="readout" aria-live="polite">
            <div>
              <span>z</span>
              <span>{formatComplex(z)}</span>
            </div>
            <div>
              <span>f(z)</span>
              <span>{formatComplex(preset.map(z))}</span>
            </div>
            <div>
              <span>f′(z)</span>
              <span>{formatComplex(derivative)}</span>
            </div>
            <div>
              <span>缩放</span>
              <span>{formatNumber(abs(derivative), 2)}</span>
            </div>
            <div>
              <span>旋转</span>
              <span>{formatNumber(arg(derivative), 2)} rad</span>
            </div>
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>单位圆的像还是圆吗？有没有变成直线？</li>
            <li>网格线为什么仍然相交成直角？</li>
            <li>哪个点被送到无穷远？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            Möbius 变换 <code>f(z)=(az+b)/(cz+d)</code>（ad−bc≠0）把广义圆映成广义圆：
            圆可以映成圆，也可以映成直线（过无穷远的圆）。它在大范围上保角。
          </p>
          <p>当 cz+d=0 时，f 把该点送到无穷远；这正是单位圆可能变成直线的几何原因。</p>
        </>
      }
    />
  );
}
