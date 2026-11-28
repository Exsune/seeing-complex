import { useEffect, useRef, useState } from "react";
import { c, formatNumber, type Complex } from "../../lib/complex";
import LabShell from "./LabShell";

type RocKey = "first" | "second" | "osc";

type RocPreset = {
  key: RocKey;
  label: string;
  formula: string;
  poles: Complex[];
  zeros: Complex[];
  rocLeft: number;
  rocLabel: string;
};

const presets: Record<RocKey, RocPreset> = {
  first: {
    key: "first",
    label: "1/(s+1)",
    formula: "H(s)=1/(s+1)",
    poles: [c(-1, 0)],
    zeros: [],
    rocLeft: -1,
    rocLabel: "Re s > −1",
  },
  second: {
    key: "second",
    label: "1/((s+1)(s+2))",
    formula: "H(s)=1/((s+1)(s+2))",
    poles: [c(-1, 0), c(-2, 0)],
    zeros: [],
    rocLeft: -1,
    rocLabel: "Re s > −1",
  },
  osc: {
    key: "osc",
    label: "s/(s²+1)",
    formula: "H(s)=s/(s²+1)",
    poles: [c(0, 1), c(0, -1)],
    zeros: [c(0, 0)],
    rocLeft: 0,
    rocLabel: "Re s > 0",
  },
};

const SIGMA_MIN = -4;
const SIGMA_MAX = 2;
const OMEGA_MAX = 3;

export default function LaplaceROC() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [key, setKey] = useState<RocKey>("second");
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

    const ink = "#191816";
    const faint = "rgba(25,24,22,0.12)";
    const accent = "#d3341b";
    const blue = "#1d4fa3";

    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(0, 0, size.w, size.h);

    const pad = 28;
    const plotW = size.w - pad * 2;
    const plotH = size.h - pad * 2;
    const sx = (sigma: number) => pad + ((sigma - SIGMA_MIN) / (SIGMA_MAX - SIGMA_MIN)) * plotW;
    const sy = (omega: number) => pad + ((OMEGA_MAX - omega) / (2 * OMEGA_MAX)) * plotH;

    // ROC shading
    const rocX = sx(preset.rocLeft);
    ctx.fillStyle = "rgba(211,52,27,0.1)";
    ctx.fillRect(rocX, pad, pad + plotW - rocX, plotH);
    ctx.strokeStyle = "rgba(211,52,27,0.7)";
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rocX, pad);
    ctx.lineTo(rocX, pad + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    // grid
    ctx.strokeStyle = faint;
    ctx.lineWidth = 1;
    for (let sigma = SIGMA_MIN; sigma <= SIGMA_MAX; sigma += 1) {
      ctx.beginPath();
      ctx.moveTo(sx(sigma), pad);
      ctx.lineTo(sx(sigma), pad + plotH);
      ctx.stroke();
    }
    for (let omega = -OMEGA_MAX; omega <= OMEGA_MAX; omega += 1) {
      ctx.beginPath();
      ctx.moveTo(pad, sy(omega));
      ctx.lineTo(pad + plotW, sy(omega));
      ctx.stroke();
    }

    // axes
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, sy(0));
    ctx.lineTo(pad + plotW, sy(0));
    ctx.moveTo(sx(0), pad);
    ctx.lineTo(sx(0), pad + plotH);
    ctx.stroke();

    // poles and zeros
    preset.poles.forEach((pole) => {
      const x = sx(pole.re);
      const y = sy(pole.im);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 7);
      ctx.lineTo(x + 7, y + 7);
      ctx.moveTo(x + 7, y - 7);
      ctx.lineTo(x - 7, y + 7);
      ctx.stroke();
    });
    preset.zeros.forEach((zero) => {
      const x = sx(zero.re);
      const y = sy(zero.im);
      ctx.strokeStyle = blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("σ", pad + plotW - 2, sy(0) - 8);
    ctx.fillText("jω", sx(0) + 8, pad + 4);
    ctx.fillText(`ROC: ${preset.rocLabel}`, pad + 8, pad + 16);
  }, [size, key, preset]);

  const rightmost = Math.max(...preset.poles.map((pole) => pole.re));
  const stable = rightmost < 0;

  return (
    <LabShell
      number="16"
      title="Laplace 变换与收敛域"
      task="看极点位置和 ROC 的关系；极点跑到右半平面，系统就不稳定了。"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas ref={canvasRef} className="lab-canvas" role="img" aria-label="Laplace 变换的 s 平面极点与收敛域" />
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <label htmlFor="lr-fn">传递函数</label>
            <select id="lr-fn" value={key} onChange={(event) => setKey(event.target.value as RocKey)}>
              {Object.values(presets).map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="readout" aria-live="polite">
            <div>
              <span>极点</span>
              <span>{preset.poles.map((p) => `${formatNumber(p.re, 1)}${p.im ? `+${formatNumber(p.im, 1)}j` : ""}`).join(", ")}</span>
            </div>
            <div>
              <span>零点</span>
              <span>{preset.zeros.length ? preset.zeros.map((p) => formatNumber(p.re, 1)).join(", ") : "无"}</span>
            </div>
            <div>
              <span>ROC</span>
              <span>{preset.rocLabel}</span>
            </div>
            <div>
              <span>稳定</span>
              <span>{stable ? "是" : "否"}</span>
            </div>
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>ROC 为什么总在极点右侧？</li>
            <li>极点都在左半平面时，系统稳定吗？</li>
            <li>虚轴上的极点对应什么频率响应？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            Laplace 变换的收敛域由极点位置决定：ROC 是最右极点右侧的竖直半平面。
            Fourier 变换相当于在虚轴 σ=0 上取值；若 ROC 不含虚轴，就不能直接取傅里叶变换。
          </p>
          <p>极点实部决定衰减/增长；虚部决定振荡频率。</p>
        </>
      }
    />
  );
}
