import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  abs,
  add,
  arg,
  c,
  conj,
  div,
  formatComplex,
  formatNumber,
  mul,
  nthRoots,
  sub,
  type Complex,
} from "../../lib/complex";
import LabShell from "./LabShell";

type Operation = "add" | "sub" | "mul" | "div" | "conj" | "abs" | "arg";
type Mode = "ops" | "roots";

const VIEW_RADIUS = 2.2;

const operationLabels: Record<Operation, string> = {
  add: "z + w",
  sub: "z − w",
  mul: "z · w",
  div: "z / w",
  conj: "z̄",
  abs: "|z|",
  arg: "arg z",
};

function resultOf(z: Complex, w: Complex, op: Operation): Complex {
  switch (op) {
    case "add":
      return add(z, w);
    case "sub":
      return sub(z, w);
    case "mul":
      return mul(z, w);
    case "div":
      return div(z, w);
    case "conj":
      return conj(z);
    case "abs":
      return c(abs(z), 0);
    case "arg":
      return c(arg(z), 0);
  }
}

function drawPoint(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  color: string,
  label: string,
  labelDx = 9,
  labelDy = -9,
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#191816";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#191816";
  ctx.font = '600 12px "Space Grotesk Variable", ui-monospace, monospace';
  ctx.fillText(label, px + labelDx, py + labelDy);
  ctx.restore();
}

export default function ComplexArithmetic() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<"z" | "w" | null>(null);

  const [z, setZ] = useState<Complex>(c(1.15, 0.85));
  const [w, setW] = useState<Complex>(c(-0.75, 0.95));
  const [op, setOp] = useState<Operation>("mul");
  const [mode, setMode] = useState<Mode>("ops");
  const [rootN, setRootN] = useState(5);
  const [showGrid, setShowGrid] = useState(true);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const result = useMemo(() => resultOf(z, w, op), [z, w, op]);
  const roots = useMemo(() => nthRoots(z, rootN), [z, rootN]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setSize({ w: Math.max(1, width), h: Math.max(1, height) });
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
    const scale = Math.min(size.w, size.h) / (2 * VIEW_RADIUS);
    const toPx = (point: Complex) => ({ x: cx + point.re * scale, y: cy - point.im * scale });

    const ink = "#191816";
    const paper = "#f2ede1";
    const accent = "#d3341b";
    const blue = "#1d4fa3";
    const yellow = "#f4b700";
    const faint = "rgba(25,24,22,0.12)";

    if (showGrid) {
      const limit = Math.ceil(Math.max(size.w, size.h) / scale) + 2;
      ctx.lineWidth = 1;
      ctx.strokeStyle = faint;
      for (let i = -limit; i <= limit; i += 1) {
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
    }

    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    const origin = toPx(c(0, 0));
    ctx.beginPath();
    ctx.moveTo(0, origin.y);
    ctx.lineTo(size.w, origin.y);
    ctx.moveTo(origin.x, 0);
    ctx.lineTo(origin.x, size.h);
    ctx.stroke();

    ctx.strokeStyle = faint;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, scale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("Re", size.w - 28, origin.y - 8);
    ctx.fillText("Im", origin.x + 8, 16);

    if (mode === "roots") {
      const pts = roots.map(toPx);
      if (pts.length > 2) {
        ctx.strokeStyle = blue;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        pts.forEach((p, index) => (index === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.stroke();
      }
      roots.forEach((root, index) => {
        const p = toPx(root);
        drawPoint(ctx, p.x, p.y, index === 0 ? accent : yellow, `w${index}`, 8, -9);
      });
    } else {
      const zp = toPx(z);
      const wp = toPx(w);
      const rp = toPx(result);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(zp.x, zp.y);
      ctx.stroke();

      ctx.strokeStyle = blue;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(wp.x, wp.y);
      ctx.stroke();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(rp.x, rp.y);
      ctx.stroke();

      if (op === "add" || op === "sub") {
        ctx.strokeStyle = "rgba(211,52,27,0.45)";
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(zp.x, zp.y);
        ctx.lineTo(rp.x, rp.y);
        ctx.moveTo(wp.x, wp.y);
        ctx.lineTo(rp.x, rp.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (op === "mul" || op === "div") {
        const r = Math.min(scale * 0.75, 90);
        const a1 = -arg(z);
        const a2 = -arg(result);
        ctx.strokeStyle = "rgba(244,183,0,0.9)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(origin.x, origin.y, r, a1, a2, a2 < a1);
        ctx.stroke();
      }

      drawPoint(ctx, zp.x, zp.y, accent, "z", 9, -9);
      drawPoint(ctx, wp.x, wp.y, blue, "w", 9, -9);
      drawPoint(ctx, rp.x, rp.y, ink, operationLabels[op].replace("z", "z").replace("w", "w"), 9, 18);

      ctx.fillStyle = paper;
      ctx.fillRect(8, size.h - 28, 132, 20);
      ctx.strokeStyle = faint;
      ctx.strokeRect(8, size.h - 28, 132, 20);
      ctx.fillStyle = ink;
      ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
      ctx.fillText("拖动 z / w 改变数值", 13, size.h - 14);
    }
  }, [size, z, w, op, mode, rootN, showGrid, result, roots]);

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width, rect.height) / (2 * VIEW_RADIUS);
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const toPx = (point: Complex) => ({
      x: cx + point.re * scale,
      y: cy - point.im * scale,
    });
    const dz = Math.hypot(x - toPx(z).x, y - toPx(z).y);
    const dw = Math.hypot(x - toPx(w).x, y - toPx(w).y);
    const target = dz < 28 ? "z" : dw < 28 ? "w" : null;
    if (!target) return;
    dragRef.current = target;
    canvas.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const target = dragRef.current;
    const canvas = canvasRef.current;
    if (!target || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width, rect.height) / (2 * VIEW_RADIUS);
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const next = c(
      Math.max(-VIEW_RADIUS, Math.min(VIEW_RADIUS, (x - cx) / scale)),
      Math.max(-VIEW_RADIUS, Math.min(VIEW_RADIUS, (cy - y) / scale)),
    );
    if (target === "z") setZ(next);
    else setW(next);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {}
  };

  const reset = () => {
    setZ(c(1.15, 0.85));
    setW(c(-0.75, 0.95));
    setOp("mul");
    setMode("ops");
    setRootN(5);
    setShowGrid(true);
  };

  return (
    <LabShell
      number="01"
      title="复数运算台 + 单位根"
      task="拖动 z 和 w，观察复数乘法为什么是“模相乘、角相加”；再切到单位根模式。"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas
            ref={canvasRef}
            className="lab-canvas"
            role="img"
            aria-label="复平面交互图：可拖动 z 和 w，显示复数运算结果"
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
            <span className="control-label">模式</span>
            <div className="segmented">
              <button type="button" aria-pressed={mode === "ops"} onClick={() => setMode("ops")}>
                运算
              </button>
              <button type="button" aria-pressed={mode === "roots"} onClick={() => setMode("roots")}>
                单位根
              </button>
            </div>
          </div>

          {mode === "ops" ? (
            <div className="control-group">
              <label htmlFor="ca-op">运算</label>
              <select id="ca-op" value={op} onChange={(event) => setOp(event.target.value as Operation)}>
                {Object.entries(operationLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="control-group">
              <label htmlFor="ca-n">根数 n = {rootN}</label>
              <input
                id="ca-n"
                type="range"
                min={2}
                max={12}
                step={1}
                value={rootN}
                onChange={(event) => setRootN(Number(event.target.value))}
              />
            </div>
          )}

          <div className="control-group">
            <label>
              <input
                type="checkbox"
                checked={showGrid}
                onChange={(event) => setShowGrid(event.target.checked)}
              />{" "}
              显示网格与单位圆
            </label>
          </div>

          <div className="control-group">
            <button type="button" className="btn btn--ghost" onClick={reset}>
              重置
            </button>
          </div>

          <div className="readout" aria-live="polite">
            {mode === "ops" ? (
              <>
                <div>
                  <span>z</span>
                  <span>{formatComplex(z)}</span>
                </div>
                <div>
                  <span>w</span>
                  <span>{formatComplex(w)}</span>
                </div>
                <div>
                  <span>{operationLabels[op]}</span>
                  <span>{op === "div" && abs(w) === 0 ? "未定义" : formatComplex(result)}</span>
                </div>
                <div>
                  <span>|z|</span>
                  <span>{formatNumber(abs(z), 2)}</span>
                </div>
                <div>
                  <span>arg z</span>
                  <span>{formatNumber(arg(z), 2)} rad</span>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span>z</span>
                  <span>{formatComplex(z)}</span>
                </div>
                <div>
                  <span>根数</span>
                  <span>{rootN}</span>
                </div>
                {roots.slice(0, 4).map((root, index) => (
                  <div key={index}>
                    <span>w{index}</span>
                    <span>{formatComplex(root)}</span>
                  </div>
                ))}
                {roots.length > 4 ? (
                  <div>
                    <span>辐角步长</span>
                    <span>{formatNumber((2 * Math.PI) / rootN, 2)} rad</span>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>乘法时，两个辐角如何相加？模如何相乘？</li>
            <li>单位根为什么落在正 n 边形的顶点上？</li>
            <li>除法为什么要求 w 不为 0？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            若 z = r₁ e^(iθ₁)，w = r₂ e^(iθ₂)，则{" "}
            <code>z·w = r₁r₂ e^(i(θ₁+θ₂))</code>。乘法把“模相乘、角相加”变成一次旋转与缩放。
          </p>
          <p>
            z 的 n 次根为 <code>w_k = r^(1/n) e^(i(θ+2πk)/n)</code>，k = 0, …, n−1，
            它们等角分布在以原点为圆心的圆上。
          </p>
        </>
      }
    />
  );
}
