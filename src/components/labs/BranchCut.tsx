import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  c,
  formatComplex,
  formatNumber,
  fromPolar,
  type Complex,
} from "../../lib/complex";
import LabShell from "./LabShell";

type BranchFn = "log" | "sqrt" | "cbrt";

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

function branchValue(fn: BranchFn, z: Complex, cut: number) {
  const r = Math.hypot(z.re, z.im);
  if (r < 1e-9) return null;
  const thetaRaw = Math.atan2(z.im, z.re) - cut;
  const theta = ((thetaRaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  const n = fn === "log" ? 1 : fn === "sqrt" ? 2 : 3;
  const angle = fn === "log" ? theta + cut : (theta + cut) / n;
  return {
    r,
    theta,
    angle,
    value: fn === "log" ? c(Math.log(r), angle) : fromPolar(Math.pow(r, 1 / n), angle),
  };
}

export default function BranchCut() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fn, setFn] = useState<BranchFn>("log");
  const [cutDeg, setCutDeg] = useState(0);
  const [inspect, setInspect] = useState<Complex>(c(1.1, 0.8));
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

    const cx = size.w / 2;
    const cy = size.h / 2;
    const scale = Math.min(size.w, size.h) / (2 * VIEW);
    const cut = (cutDeg * Math.PI) / 180;

    const image = ctx.createImageData(canvas.width, canvas.height);
    const data = image.data;
    const step = 2;
    for (let py = 0; py < canvas.height; py += step) {
      const y = (cy - py / dpr) / scale;
      for (let px = 0; px < canvas.width; px += step) {
        const x = (px / dpr - cx) / scale;
        const z = c(x, y);
        const r = Math.hypot(x, y);
        let rgb: number[];
        if (r < 0.035 || r > VIEW * 1.45) {
          rgb = [25, 24, 22];
        } else {
          const b = branchValue(fn, z, cut);
          if (!b) {
            rgb = [25, 24, 22];
          } else {
            const hue = ((b.angle / (2 * Math.PI)) % 1 + 1) % 1;
            const light = 0.38 + Math.min(0.22, Math.log1p(b.r) * 0.09);
            rgb = hslToRgb(hue, 0.62, light);
          }
        }
        for (let oy = 0; oy < step; oy += 1) {
          for (let ox = 0; ox < step; ox += 1) {
            const index = ((py + oy) * canvas.width + (px + ox)) * 4;
            data[index] = rgb[0];
            data[index + 1] = rgb[1];
            data[index + 2] = rgb[2];
            data[index + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(image, 0, 0);

    // grid and axes
    ctx.strokeStyle = "rgba(242,237,225,0.3)";
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i += 1) {
      const p = cx + i * scale;
      const q = cy - i * scale;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size.h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, q);
      ctx.lineTo(size.w, q);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(242,237,225,0.9)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(size.w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, size.h);
    ctx.stroke();

    // branch cut
    const cutAngle = cut + Math.PI;
    ctx.strokeStyle = "#f4b700";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(cutAngle) * size.w, cy - Math.sin(cutAngle) * size.w);
    ctx.stroke();
    ctx.setLineDash([]);

    // inspected point
    const ip = { x: cx + inspect.re * scale, y: cy - inspect.im * scale };
    ctx.fillStyle = "#d3341b";
    ctx.beginPath();
    ctx.arc(ip.x, ip.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f2ede1";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#f2ede1";
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("分支切割", 12, 20);
    ctx.fillText("点击查看该点分支值", 12, size.h - 14);
  }, [size, fn, cutDeg, inspect]);

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width, rect.height) / (2 * VIEW);
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const x = (event.clientX - rect.left - cx) / scale;
    const y = (cy - (event.clientY - rect.top)) / scale;
    if (Math.hypot(x, y) < VIEW) setInspect(c(x, y));
  };

  const info = branchValue(fn, inspect, (cutDeg * Math.PI) / 180);
  const reset = () => {
    setFn("log");
    setCutDeg(0);
    setInspect(c(1.1, 0.8));
  };

  return (
    <LabShell
      number="07"
      title="分支切割切换器"
      task="拖动切割角度，观察相位图在哪里断开；再点击平面上的点，比较主值与其他分支。"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas
            ref={canvasRef}
            className="lab-canvas"
            role="img"
            aria-label="分支切割相位图：颜色表示辐角，黄色虚线表示切割"
            onPointerDown={onPointerDown}
          />
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <label htmlFor="bc-fn">函数</label>
            <select id="bc-fn" value={fn} onChange={(event) => setFn(event.target.value as BranchFn)}>
              <option value="log">log z</option>
              <option value="sqrt">√z</option>
              <option value="cbrt">∛z</option>
            </select>
          </div>
          <div className="control-group">
            <label htmlFor="bc-cut">切割角度 = {cutDeg}°</label>
            <input
              id="bc-cut"
              type="range"
              min={0}
              max={359}
              step={1}
              value={cutDeg}
              onChange={(event) => setCutDeg(Number(event.target.value))}
            />
          </div>
          <button type="button" className="btn btn--ghost" onClick={reset}>
            重置
          </button>
          <div className="readout" aria-live="polite">
            <div>
              <span>检查点</span>
              <span>{formatComplex(inspect)}</span>
            </div>
            <div>
              <span>r</span>
              <span>{info ? formatNumber(info.r, 2) : "0"}</span>
            </div>
            <div>
              <span>分支辐角</span>
              <span>{info ? `${formatNumber(info.theta, 2)} rad` : "—"}</span>
            </div>
            <div>
              <span>{fn === "log" ? "Log z" : fn === "sqrt" ? "√z" : "∛z"}</span>
              <span>{info ? formatComplex(info.value) : "未定义"}</span>
            </div>
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>切割线两侧的颜色为什么突然跳变？</li>
            <li>改变切割角度，函数值本身变了吗？</li>
            <li>绕分支点一圈，主值分支如何换到另一支？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            以切割角 α 为例，把辐角限制在 α−π 到 α+π 之间，就得到一个单值分支。
            切割线的位置是约定，不是函数本身的性质。
          </p>
          <p>log z 有无限多个分支；√z 有两个；∛z 有三个。切换切割角度只是换了一套“读数规则”。</p>
        </>
      }
    />
  );
}
