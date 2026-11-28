import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  abs,
  arg,
  c,
  formatComplex,
  formatNumber,
  type Complex,
} from "../../lib/complex";
import { functionKeys, functionPresets, type FunctionKey } from "../../lib/functions";
import LabShell from "./LabShell";

const DOMAIN_RADIUS = 2.2;
const CODOMAIN_RADIUS = 3.2;

type Panel = {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  scale: number;
};

function drawGrid(
  ctx: CanvasRenderingContext2D,
  panel: Panel,
  color: string,
  axesColor: string,
) {
  const { x, y, w, h, cx, cy, scale } = panel;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.lineWidth = 1;
  ctx.strokeStyle = color;
  for (let i = -4; i <= 4; i += 1) {
    const px = cx + i * scale;
    const py = cy + i * scale;
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + w, py);
    ctx.stroke();
  }

  ctx.strokeStyle = axesColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, cy);
  ctx.lineTo(x + w, cy);
  ctx.moveTo(cx, y);
  ctx.lineTo(cx, y + h);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, scale, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawMappedGrid(
  ctx: CanvasRenderingContext2D,
  panel: Panel,
  map: (z: Complex) => Complex,
) {
  const { x, y, w, h, cx, cy, scale } = panel;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.strokeStyle = "rgba(29,79,163,0.55)";
  ctx.lineWidth = 1;

  const samples = 90;
  for (let line = -4; line <= 4; line += 1) {
    // vertical domain line x = line/2
    ctx.beginPath();
    let started = false;
    for (let k = 0; k <= samples; k += 1) {
      const t = -2.2 + (4.4 * k) / samples;
      const value = map(c(line / 2, t));
      if (!Number.isFinite(value.re) || !Number.isFinite(value.im)) {
        started = false;
        continue;
      }
      const px = cx + value.re * scale;
      const py = cy - value.im * scale;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    // horizontal domain line y = line/2
    ctx.beginPath();
    started = false;
    for (let k = 0; k <= samples; k += 1) {
      const t = -2.2 + (4.4 * k) / samples;
      const value = map(c(t, line / 2));
      if (!Number.isFinite(value.re) || !Number.isFinite(value.im)) {
        started = false;
        continue;
      }
      const px = cx + value.re * scale;
      const py = cy - value.im * scale;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  }

  ctx.restore();
}

export default function MappingMachine() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef(false);

  const [fn, setFn] = useState<FunctionKey>("z2");
  const [z, setZ] = useState<Complex>(c(0.75, 0.55));
  const [showGrid, setShowGrid] = useState(true);
  const [showCircle, setShowCircle] = useState(true);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const preset = functionPresets[fn];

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
    const domain: Panel = {
      x: 0,
      y: 0,
      w: panelWidth,
      h: panelHeight,
      cx: panelWidth / 2,
      cy: panelHeight / 2,
      scale: Math.min(panelWidth, panelHeight) / (2 * DOMAIN_RADIUS),
    };
    const codomain: Panel = {
      x: panelWidth + gap,
      y: 0,
      w: panelWidth,
      h: panelHeight,
      cx: panelWidth + gap + panelWidth / 2,
      cy: panelHeight / 2,
      scale: Math.min(panelWidth, panelHeight) / (2 * CODOMAIN_RADIUS),
    };

    const faint = "rgba(25,24,22,0.12)";
    const ink = "#191816";
    const accent = "#d3341b";
    const blue = "#1d4fa3";

    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(0, 0, size.w, size.h);

    if (showGrid) {
      drawGrid(ctx, domain, faint, ink);
      drawGrid(ctx, codomain, "rgba(25,24,22,0.08)", "rgba(25,24,22,0.35)");
    }

    if (showCircle) {
      ctx.strokeStyle = "rgba(211,52,27,0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(domain.cx, domain.cy, domain.scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawMappedGrid(ctx, codomain, preset.map);

    if (showCircle) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(codomain.x, codomain.y, codomain.w, codomain.h);
      ctx.clip();
      ctx.strokeStyle = "rgba(211,52,27,0.72)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      let started = false;
      for (let k = 0; k <= 140; k += 1) {
        const theta = (2 * Math.PI * k) / 140;
        const value = preset.map(c(Math.cos(theta), Math.sin(theta)));
        if (!Number.isFinite(value.re) || !Number.isFinite(value.im)) {
          started = false;
          continue;
        }
        const px = codomain.cx + value.re * codomain.scale;
        const py = codomain.cy - value.im * codomain.scale;
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const image = preset.map(z);
    const zp = {
      x: domain.cx + z.re * domain.scale,
      y: domain.cy - z.im * domain.scale,
    };
    const wp = {
      x: codomain.cx + image.re * codomain.scale,
      y: codomain.cy - image.im * codomain.scale,
    };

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
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.fillText("f(z)", wp.x + 9, wp.y - 9);
    }

    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("z 平面", 12, 20);
    ctx.fillText("w = f(z) 平面", panelWidth + gap + 12, 20);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(panelWidth, 0);
    ctx.lineTo(panelWidth, size.h);
    ctx.stroke();

    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(8, size.h - 28, 170, 20);
    ctx.strokeStyle = faint;
    ctx.strokeRect(8, size.h - 28, 170, 20);
    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("拖动 z，观察网格如何弯折", 13, size.h - 14);
  }, [size, z, fn, showGrid, showCircle, preset]);

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const panelWidth = rect.width / 2;
    const scale = Math.min(panelWidth, rect.height) / (2 * DOMAIN_RADIUS);
    const cx = panelWidth / 2;
    const cy = rect.height / 2;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x > panelWidth) return;
    const dx = x - cx;
    const dy = cy - y;
    if (Math.hypot(dx - z.re * scale, dy - z.im * scale) > 40) return;
    dragRef.current = true;
    canvas.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const panelWidth = rect.width / 2;
    const scale = Math.min(panelWidth, rect.height) / (2 * DOMAIN_RADIUS);
    const cx = panelWidth / 2;
    const cy = rect.height / 2;
    const x = Math.max(0, Math.min(panelWidth, event.clientX - rect.left));
    const y = event.clientY - rect.top;
    setZ(
      c(
        Math.max(-DOMAIN_RADIUS, Math.min(DOMAIN_RADIUS, (x - cx) / scale)),
        Math.max(-DOMAIN_RADIUS, Math.min(DOMAIN_RADIUS, (cy - y) / scale)),
      ),
    );
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    dragRef.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {}
  };

  const image = preset.map(z);
  const derivative = preset.derivative?.(z);
  const reset = () => {
    setFn("z2");
    setZ(c(0.75, 0.55));
    setShowGrid(true);
    setShowCircle(true);
  };

  return (
    <LabShell
      number="02"
      title="映射机器"
      task="拖动 z，比较左右两个平面：网格如何弯折，单位圆变成什么，局部是旋转还是拉伸？"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas
            ref={canvasRef}
            className="lab-canvas"
            role="img"
            aria-label="复变函数映射交互图：左侧 z 平面，右侧 f(z) 平面"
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
            <label htmlFor="mm-fn">函数</label>
            <select id="mm-fn" value={fn} onChange={(event) => setFn(event.target.value as FunctionKey)}>
              {functionKeys.map((key) => (
                <option key={key} value={key}>
                  {functionPresets[key].label}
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
              显示网格与坐标轴
            </label>
            <label>
              <input
                type="checkbox"
                checked={showCircle}
                onChange={(event) => setShowCircle(event.target.checked)}
              />{" "}
              显示单位圆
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
              <span>{formatComplex(image)}</span>
            </div>
            <div>
              <span>解析</span>
              <span>{preset.analytic ? "是" : "否"}</span>
            </div>
            {derivative && Number.isFinite(derivative.re) && Number.isFinite(derivative.im) ? (
              <>
                <div>
                  <span>f′(z)</span>
                  <span>{formatComplex(derivative)}</span>
                </div>
                <div>
                  <span>局部缩放</span>
                  <span>{formatNumber(abs(derivative), 2)}</span>
                </div>
                <div>
                  <span>局部旋转</span>
                  <span>{formatNumber(arg(derivative), 2)} rad</span>
                </div>
              </>
            ) : (
              <div>
                <span>局部</span>
                <span>不可导 / 非共形</span>
              </div>
            )}
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>哪些函数把正交网格仍然映成“正交网格”？</li>
            <li>1/z 把单位圆变成什么？</li>
            <li>z̄ 与 |z|² 为什么不是解析的？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            复变函数 $f=u+iv$ 把 z 平面上的点映到 w 平面。若 f 在 z₀ 解析且 f′(z₀)≠0，
            则在 z₀ 附近，f 近似为复数乘法 <code>w ≈ f(z₀) + f′(z₀)(z−z₀)</code>。
          </p>
          <p>
            |f′(z₀)| 是局部缩放因子，arg f′(z₀) 是局部旋转角。解析函数的这个性质，正是下一单元“共形性”的来源。
          </p>
        </>
      }
    />
  );
}
