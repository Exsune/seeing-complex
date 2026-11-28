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

const PANEL_PAD = 2.2;

type Panel = { x: number; y: number; w: number; h: number; cx: number; cy: number; scale: number };

function drawAxes(ctx: CanvasRenderingContext2D, panel: Panel, color: string) {
  const { x, y, w, h, cx, cy } = panel;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, cy);
  ctx.lineTo(x + w, cy);
  ctx.moveTo(cx, y);
  ctx.lineTo(cx, y + h);
  ctx.stroke();
  ctx.restore();
}

function drawSquare(
  ctx: CanvasRenderingContext2D,
  panel: Panel,
  center: Complex,
  half: number,
  color: string,
) {
  const { cx, cy, scale } = panel;
  const toPx = (z: Complex) => ({
    x: cx + (z.re - center.re) * scale,
    y: cy - (z.im - center.im) * scale,
  });
  const corners = [
    c(center.re - half, center.im - half),
    c(center.re + half, center.im - half),
    c(center.re + half, center.im + half),
    c(center.re - half, center.im + half),
  ];
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  corners.forEach((corner, index) => {
    const p = toPx(corner);
    if (index === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.stroke();
}

export default function DerivativeMagnifier() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef(false);
  const [fn, setFn] = useState<FunctionKey>("z2");
  const [z0, setZ0] = useState<Complex>(c(0.65, 0.35));
  const [h, setH] = useState(0.25);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const preset = functionPresets[fn];
  const derivative = preset.derivative?.(z0);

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
    const image = preset.map(z0);
    const imageScale = derivative && Number.isFinite(abs(derivative))
      ? Math.max(abs(derivative) * h, h)
      : h;

    const domain: Panel = {
      x: 0,
      y: 0,
      w: panelWidth,
      h: size.h,
      cx: panelWidth / 2,
      cy: size.h / 2,
      scale: Math.min(panelWidth, size.h) / (2 * (PANEL_PAD * h)),
    };
    const codomain: Panel = {
      x: panelWidth + gap,
      y: 0,
      w: panelWidth,
      h: size.h,
      cx: panelWidth + gap + panelWidth / 2,
      cy: size.h / 2,
      scale: Math.min(panelWidth, size.h) / (2 * (PANEL_PAD * imageScale)),
    };

    const faint = "rgba(25,24,22,0.12)";
    const ink = "#191816";
    const accent = "#d3341b";
    const blue = "#1d4fa3";

    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(0, 0, size.w, size.h);

    // local grids around z0 and f(z0)
    for (const panel of [domain, codomain]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(panel.x, panel.y, panel.w, panel.h);
      ctx.clip();
      ctx.strokeStyle = faint;
      ctx.lineWidth = 1;
      const step = Math.max(1, Math.round(panel.scale * h / 4));
      for (let x = panel.x; x <= panel.x + panel.w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, panel.y);
        ctx.lineTo(x, panel.y + panel.h);
        ctx.stroke();
      }
      for (let y = panel.y; y <= panel.y + panel.h; y += step) {
        ctx.beginPath();
        ctx.moveTo(panel.x, y);
        ctx.lineTo(panel.x + panel.w, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawAxes(ctx, domain, ink);
    drawAxes(ctx, codomain, "rgba(25,24,22,0.35)");
    drawSquare(ctx, domain, z0, h, accent);
    drawSquare(ctx, codomain, image, imageScale, blue);

    const zp = { x: domain.cx, y: domain.cy };
    const wp = { x: codomain.cx, y: codomain.cy };

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(zp.x, zp.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.font = '600 12px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("z₀", zp.x + 8, zp.y - 8);

    ctx.fillStyle = blue;
    ctx.beginPath();
    ctx.arc(wp.x, wp.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText("f(z₀)", wp.x + 8, wp.y - 8);

    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("局部 z 平面", 12, 20);
    ctx.fillText("局部 w 平面", panelWidth + gap + 12, 20);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(panelWidth, 0);
    ctx.lineTo(panelWidth, size.h);
    ctx.stroke();

    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(8, size.h - 28, 210, 20);
    ctx.strokeStyle = faint;
    ctx.strokeRect(8, size.h - 28, 210, 20);
    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("拖动 z₀；缩小 h 看局部线性化", 13, size.h - 14);
  }, [size, z0, h, fn, preset, derivative]);

  const toComplex = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const panelWidth = (rect.width - 2) / 2;
    const x = event.clientX - rect.left;
    if (x > panelWidth) return null;
    const scale = Math.min(panelWidth, rect.height) / (2 * (PANEL_PAD * h));
    const cx = panelWidth / 2;
    const cy = rect.height / 2;
    return c((x - cx) / scale + z0.re, (cy - (event.clientY - rect.top)) / scale + z0.im);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const next = toComplex(event);
    if (!next) return;
    dragRef.current = true;
    setZ0(next);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const next = toComplex(event);
    if (next) setZ0(next);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    dragRef.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {}
  };

  const reset = () => {
    setFn("z2");
    setZ0(c(0.65, 0.35));
    setH(0.25);
  };

  return (
    <LabShell
      number="04"
      title="导数放大镜"
      task="缩小 h，观察小方块在 w 平面的像：它是否越来越像一次旋转 + 缩放？"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas
            ref={canvasRef}
            className="lab-canvas"
            role="img"
            aria-label="导数局部线性化交互图：左侧小方块，右侧像"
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
            <label htmlFor="dm-fn">函数</label>
            <select id="dm-fn" value={fn} onChange={(event) => setFn(event.target.value as FunctionKey)}>
              {functionKeys.map((key) => (
                <option key={key} value={key}>
                  {functionPresets[key].label}
                </option>
              ))}
            </select>
          </div>
          <div className="control-group">
            <label htmlFor="dm-h">h = {h.toFixed(2)}</label>
            <input
              id="dm-h"
              type="range"
              min={0.02}
              max={0.5}
              step={0.01}
              value={h}
              onChange={(event) => setH(Number(event.target.value))}
            />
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
              <span>f(z₀)</span>
              <span>{formatComplex(preset.map(z0))}</span>
            </div>
            {derivative && Number.isFinite(derivative.re) ? (
              <>
                <div>
                  <span>f′(z₀)</span>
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
              </>
            ) : (
              <div>
                <span>f′(z₀)</span>
                <span>不存在</span>
              </div>
            )}
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>h 变小时，像的方块是否越来越“正”？</li>
            <li>z̄ 和 |z|² 的像为什么会被压扁或翻转？</li>
            <li>f′(z₀) 的模和辐角分别对应什么？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            若 f 在 z₀ 解析且 f′(z₀)≠0，则 <code>f(z₀+h) ≈ f(z₀)+f′(z₀)h</code>。
            对很小的方块，映射近似为复数乘法：缩放 |f′|，旋转 arg f′。
          </p>
          <p>非解析函数没有这个统一的复数乘子，所以小方块会被剪切、翻转或压扁。</p>
        </>
      }
    />
  );
}
