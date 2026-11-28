import { useEffect, useRef, useState } from "react";
import {
  abs,
  add,
  arg,
  c,
  div,
  exp,
  formatComplex,
  formatNumber,
  mul,
  sub,
  type Complex,
} from "../../lib/complex";
import LabShell from "./LabShell";

type SeriesKey = "geom" | "exp" | "laurent";

type SeriesPreset = {
  key: SeriesKey;
  label: string;
  formula: string;
  f: (z: Complex) => Complex;
  partial: (n: number, z: Complex) => Complex;
  domain: (z: Complex) => boolean;
  domainLabel: string;
};

const presets: Record<SeriesKey, SeriesPreset> = {
  geom: {
    key: "geom",
    label: "1/(1−z)",
    formula: "1 + z + z² + …",
    f: (z) => div(c(1, 0), sub(c(1, 0), z)),
    partial: (n, z) => {
      let sum = c(0, 0);
      let power = c(1, 0);
      for (let k = 0; k <= n; k += 1) {
        sum = add(sum, power);
        power = mul(power, z);
      }
      return sum;
    },
    domain: (z) => Math.hypot(z.re, z.im) < 1,
    domainLabel: "|z| < 1",
  },
  exp: {
    key: "exp",
    label: "eᶻ",
    formula: "1 + z + z²/2! + …",
    f: (z) => exp(z),
    partial: (n, z) => {
      let sum = c(0, 0);
      let term = c(1, 0);
      for (let k = 0; k <= n; k += 1) {
        sum = add(sum, term);
        term = div(mul(term, z), c(k + 1, 0));
      }
      return sum;
    },
    domain: () => true,
    domainLabel: "全平面",
  },
  laurent: {
    key: "laurent",
    label: "1/(z(z−1))",
    formula: "−1/z − 1 − z − z² − …",
    f: (z) => div(c(1, 0), mul(z, sub(z, c(1, 0)))),
    partial: (n, z) => {
      let sum = div(c(-1, 0), z);
      let power = c(1, 0);
      for (let k = 0; k <= n; k += 1) {
        sum = sub(sum, power);
        power = mul(power, z);
      }
      return sum;
    },
    domain: (z) => {
      const r = Math.hypot(z.re, z.im);
      return r > 0 && r < 1;
    },
    domainLabel: "0 < |z| < 1",
  },
};

const VIEW = 2.0;

function hslToRgb(h: number, s: number, l: number) {
  const hue = ((h % 1) + 1) % 1;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + hue * 12) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}

export default function SeriesTelescope() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [key, setKey] = useState<SeriesKey>("geom");
  const [n, setN] = useState(6);
  const [showDomain, setShowDomain] = useState(true);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const sample = c(0.55, 0.45);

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

    const preset = presets[key];
    const gap = 2;
    const panelWidth = (size.w - gap) / 2;
    const scale = Math.min(panelWidth, size.h) / (2 * VIEW);
    const image = ctx.createImageData(canvas.width, canvas.height);
    const data = image.data;

    for (let py = 0; py < canvas.height; py += 2) {
      for (let px = 0; px < canvas.width; px += 2) {
        const left = px / dpr < panelWidth;
        const cx = left ? panelWidth / 2 : panelWidth + gap + panelWidth / 2;
        const x = (px / dpr - cx) / scale;
        const y = (size.h / 2 - py / dpr) / scale;
        const z = c(x, y);
        const value = left ? preset.f(z) : preset.partial(n, z);
        let rgb: number[];
        if (Math.hypot(x, y) > VIEW || !Number.isFinite(value.re) || !Number.isFinite(value.im)) {
          rgb = [25, 24, 22];
        } else {
          const hue = ((arg(value) / (2 * Math.PI)) % 1 + 1) % 1;
          const light = 0.36 + Math.min(0.28, Math.log1p(abs(value)) * 0.09);
          rgb = hslToRgb(hue, 0.62, light);
        }
        for (let oy = 0; oy < 2; oy += 1) {
          for (let ox = 0; ox < 2; ox += 1) {
            const idx = ((py + oy) * canvas.width + (px + ox)) * 4;
            data[idx] = rgb[0];
            data[idx + 1] = rgb[1];
            data[idx + 2] = rgb[2];
            data[idx + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(image, 0, 0);

    // panel rules and labels
    ctx.strokeStyle = "#191816";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(panelWidth, 0);
    ctx.lineTo(panelWidth, size.h);
    ctx.stroke();

    const ink = "#f2ede1";
    ctx.fillStyle = ink;
    ctx.font = '11px "Space Grotesk Variable", ui-monospace, monospace';
    ctx.fillText("f(z)", 12, 20);
    ctx.fillText(`S_${n}(z)`, panelWidth + gap + 12, 20);

    if (showDomain) {
      ctx.strokeStyle = "#f4b700";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      const centerX = panelWidth / 2;
      const centerY = size.h / 2;
      ctx.beginPath();
      ctx.arc(centerX, centerY, scale, 0, Math.PI * 2);
      ctx.stroke();
      if (preset.key === "laurent") {
        ctx.beginPath();
        ctx.arc(centerX, centerY, 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
  }, [size, key, n, showDomain]);

  const preset = presets[key];
  const f = preset.f(sample);
  const partial = preset.partial(n, sample);
  const error = abs(sub(partial, f));

  return (
    <LabShell
      number="10"
      title="级数望远镜"
      task="增加部分和阶数 N，比较 f(z) 与 S_N(z) 的相位图；在收敛域外，部分和为什么发散？"
      stage={
        <div ref={stageRef} style={{ width: "100%", height: "100%" }}>
          <canvas ref={canvasRef} className="lab-canvas" role="img" aria-label="Taylor 与 Laurent 部分和相位图" />
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <label htmlFor="st-fn">级数</label>
            <select id="st-fn" value={key} onChange={(event) => setKey(event.target.value as SeriesKey)}>
              {Object.values(presets).map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="control-group">
            <label htmlFor="st-n">阶数 N = {n}</label>
            <input
              id="st-n"
              type="range"
              min={0}
              max={24}
              step={1}
              value={n}
              onChange={(event) => setN(Number(event.target.value))}
            />
          </div>
          <div className="control-group">
            <label>
              <input
                type="checkbox"
                checked={showDomain}
                onChange={(event) => setShowDomain(event.target.checked)}
              />{" "}
              显示收敛域（{preset.domainLabel}）
            </label>
          </div>
          <div className="readout" aria-live="polite">
            <div>
              <span>采样 z</span>
              <span>{formatComplex(sample)}</span>
            </div>
            <div>
              <span>f(z)</span>
              <span>{formatComplex(f)}</span>
            </div>
            <div>
              <span>S_N(z)</span>
              <span>{formatComplex(partial)}</span>
            </div>
            <div>
              <span>误差</span>
              <span>{formatNumber(error, 4)}</span>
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
            <li>收敛域内，N 增大时误差如何变？</li>
            <li>收敛域外，部分和为什么越来越大？</li>
            <li>Laurent 主部在奇点附近起什么作用？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            Taylor 级数在圆盘内收敛；Laurent 级数在圆环内收敛。部分和 S_N 在收敛域内逼近 f，
            在收敛域外通常发散。
          </p>
          <p>相位图把“值”变成“颜色”，误差则用数值读数看；两者结合，比只看公式更容易判断收敛域。</p>
        </>
      }
    />
  );
}
