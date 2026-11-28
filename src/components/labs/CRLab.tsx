import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { c, formatComplex, formatNumber, type Complex } from "../../lib/complex";
import { functionPresets, type FunctionKey } from "../../lib/functions";
import LabShell from "./LabShell";

const VIEW = 2.4;
const CR_KEYS: FunctionKey[] = ["z2", "exp", "conj", "mod2", "x2iy2"];

type Panel = { x: number; y: number; w: number; h: number; cx: number; cy: number; scale: number };

function uOf(fn: FunctionKey, z: Complex) {
  return functionPresets[fn].map(z).re;
}
function vOf(fn: FunctionKey, z: Complex) {
  return functionPresets[fn].map(z).im;
}

function partials(fn: FunctionKey, z: Complex) {
  const eps = 1e-4;
  const ux = (uOf(fn, c(z.re + eps, z.im)) - uOf(fn, c(z.re - eps, z.im))) / (2 * eps);
  const uy = (uOf(fn, c(z.re, z.im + eps)) - uOf(fn, c(z.re, z.im - eps))) / (2 * eps);
  const vx = (vOf(fn, c(z.re + eps, z.im)) - vOf(fn, c(z.re - eps, z.im))) / (2 * eps);
  const vy = (vOf(fn, c(z.re, z.im + eps)) - vOf(fn, c(z.re, z.im - eps))) / (2 * eps);
  return { ux, uy, vx, vy, r1: ux - vy, r2: uy + vx };
}

function toPanel(panel: Panel, z: Complex) {
  return { x: panel.cx + z.re * panel.scale, y: panel.cy - z.im * panel.scale };
}

function drawCRField(ctx: CanvasRenderingContext2D, panel: Panel, fn: FunctionKey) {
  const cells = 26;
  const cellW = panel.w / cells;
  const cellH = panel.h / cells;
  for (let j = 0; j < cells; j += 1) {
    for (let i = 0; i < cells; i += 1) {
      const x = -VIEW + (2 * VIEW * (i + 0.5)) / cells;
      const y = VIEW - (2 * VIEW * (j + 0.5)) / cells;
      const { r1, r2 } = partials(fn, c(x, y));
      const residual = Math.hypot(r1, r2);
      if (!Number.isFinite(residual)) continue;
      const alpha = Math.min(0.55, residual * 0.22);
      if (alpha < 0.008) continue;
      ctx.fillStyle = `rgba(211,52,27,${alpha.toFixed(3)})`;
      ctx.fillRect(panel.x + i * cellW, panel.y + j * cellH, cellW + 1, cellH + 1);
    }
  }
}

function drawMappedSquare(
  ctx: CanvasRenderingContext2D,
  fn: FunctionKey,
  z0: Complex,
  panel: Panel,
  half: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(panel.x, panel.y, panel.w, panel.h);
  ctx.clip();
  ctx.strokeStyle = "rgba(29,79,163,0.75)";
  ctx.lineWidth = 1.5;

  const steps = 10;
  for (let k = 0; k <= steps; k += 1) {
    const t = -half + (2 * half * k) / steps;
    for (const vertical of [true, false]) {
      ctx.beginPath();
      let started = false;
      for (let s = 0; s <= 40; s += 1) {
        const q = -half + (2 * half * s) / 40;
        const input = vertical ? c(z0.re + t, z0.im + q) : c(z0.re + q, z0.im + t);
        const value = functionPresets[fn].map(input);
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

export default function CRLab() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef(false);
  const [fn, setFn] = useState<FunctionKey>("conj");
  const [z0, setZ0] = useState<Complex>(c(0.75, 0.55));
  const [showField, setShowField] = useState(true);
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
    const domain: Panel = {
      x: 0,
      y: 0,
      w: panelWidth,
      h: size.h,
      cx: panelWidth / 2,
      cy: size.h / 2,
      scale: Math.min(panelWidth, size.h) / (2 * VIEW),
    };
    const codomain: Panel = {
      x: panelWidth + gap,
      y: 0,
      w: panelWidth,
      h: size.h,
      cx: panelWidth + gap + panelWidth / 2,
      cy: size.h / 2,
      scale: Math.min(panelWidth, size.h) / (2 * VIEW),
    };

    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(0, 0, size.w, size.h);

    if (showField) drawCRField(ctx, domain, fn);

    const faint = "rgba(25,24,22,0.12)";
    const ink = "#191816";
    const accent = "#d3341b";
    const blue = "#1d4fa3";

    for (const panel of [domain, codomain]) {
      ctx.strokeStyle = faint;
      ctx.lineWidth = 1;
      for (let i = -4; i <= 4; i += 1) {
        const p = toPanel(panel, c(i, 0));
        ctx.beginPath();
        ctx.moveTo(p.x, panel.y);
        ctx.lineTo(p.x, panel.y + panel.h);
        ctx.stroke();
        const q = toPanel(panel, c(0, i));
        ctx.beginPath();
        ctx.moveTo(panel.x, q.y);
        ctx.lineTo(panel.x + panel.w, q.y);
        ctx.stroke();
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

    // local square in the domain
    const half = 0.55;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(
      domain.cx + (z0.re - half) * domain.scale,
      domain.cy - (z0.im + half) * domain.scale,
      2 * half * domain.scale,
      2 * half * domain.scale,
    );

    drawMappedSquare(ctx, fn, z0, codomain, half);

    const zp = toPanel(domain, z0);
    const wp = toPanel(codomain, functionPresets[fn].map(z0));
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(zp.x, zp.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = blue;
    ctx.beginPath();
    ctx.arc(wp.x, wp.y, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("CR 残差热力图 + 小方块", 12, 20);
    ctx.fillText("像平面：小方块的像", panelWidth + gap + 12, 20);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(panelWidth, 0);
    ctx.lineTo(panelWidth, size.h);
    ctx.stroke();

    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(8, size.h - 28, 220, 20);
    ctx.strokeStyle = faint;
    ctx.strokeRect(8, size.h - 28, 220, 20);
    ctx.fillStyle = ink;
    ctx.fillText("拖动 z₀；红色越深，CR 残差越大", 13, size.h - 14);
  }, [size, z0, fn, showField]);

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const panelWidth = (rect.width - 2) / 2;
    const x = event.clientX - rect.left;
    if (x > panelWidth) return;
    const scale = Math.min(panelWidth, rect.height) / (2 * VIEW);
    const cx = panelWidth / 2;
    const cy = rect.height / 2;
    setZ0(
      c(
        Math.max(-VIEW, Math.min(VIEW, (x - cx) / scale)),
        Math.max(-VIEW, Math.min(VIEW, (cy - (event.clientY - rect.top)) / scale)),
      ),
    );
    dragRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const panelWidth = (rect.width - 2) / 2;
    const scale = Math.min(panelWidth, rect.height) / (2 * VIEW);
    const cx = panelWidth / 2;
    const cy = rect.height / 2;
    setZ0(
      c(
        Math.max(-VIEW, Math.min(VIEW, (Math.max(0, Math.min(panelWidth, event.clientX - rect.left)) - cx) / scale)),
        Math.max(-VIEW, Math.min(VIEW, (cy - (event.clientY - rect.top)) / scale)),
      ),
    );
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    dragRef.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {}
  };

  const p = partials(fn, z0);
  const residual = Math.hypot(p.r1, p.r2);
  const reset = () => {
    setFn("conj");
    setZ0(c(0.75, 0.55));
    setShowField(true);
  };

  return (
    <LabShell
      number="05"
      title="Cauchy–Riemann 方程实验"
      task="切换函数，观察红色残差场与小方块的像：CR 成立时，小方块为什么保持形状？"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas
            ref={canvasRef}
            className="lab-canvas"
            role="img"
            aria-label="Cauchy-Riemann 方程残差热力图与局部映射"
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
            <label htmlFor="cr-fn">函数</label>
            <select id="cr-fn" value={fn} onChange={(event) => setFn(event.target.value as FunctionKey)}>
              {CR_KEYS.map((key) => (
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
                checked={showField}
                onChange={(event) => setShowField(event.target.checked)}
              />{" "}
              显示 CR 残差热力图
            </label>
          </div>
          <button type="button" className="btn btn--ghost" onClick={reset}>
            重置
          </button>
          <div className="readout" aria-live="polite">
            <div>
              <span>z₀</span>
              <span>{formatComplex(z0)}</span>
            </div>
            <div>
              <span>u_x</span>
              <span>{formatNumber(p.ux, 2)}</span>
            </div>
            <div>
              <span>u_y</span>
              <span>{formatNumber(p.uy, 2)}</span>
            </div>
            <div>
              <span>v_x</span>
              <span>{formatNumber(p.vx, 2)}</span>
            </div>
            <div>
              <span>v_y</span>
              <span>{formatNumber(p.vy, 2)}</span>
            </div>
            <div>
              <span>CR 残差</span>
              <span>{formatNumber(residual, 3)}</span>
            </div>
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>残差为 0 的区域，小方块的像是否保持直角？</li>
            <li>u_x−v_y 与 u_y+v_x 分别控制什么？</li>
            <li>为什么 |z|² 只在原点附近“看起来接近”解析？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            Cauchy–Riemann 方程是 <code>u_x = v_y</code>，<code>u_y = −v_x</code>。
            两个残差 <code>u_x−v_y</code> 与 <code>u_y+v_x</code> 同时为 0，才说明 f 在该点复可导。
          </p>
          <p>热力图的颜色是残差大小；拖动 z₀，可以比较不同位置的局部行为。</p>
        </>
      }
    />
  );
}
