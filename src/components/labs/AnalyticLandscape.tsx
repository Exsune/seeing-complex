import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { abs, arg, c, formatComplex, formatNumber, type Complex } from "../../lib/complex";
import { functionPresets, landscapePresets, type FunctionKey } from "../../lib/functions";
import LabShell from "./LabShell";
import { useStageResize } from "./useStageResize";
import { useThemeDark } from "./useThemeDark";

type HeightMode = "log" | "abs";
type ColorMode = "phase" | "gray";

const GRID = 76;
const RANGE = 2.15;

function buildSurfaceGeometry(
  map: (z: Complex) => Complex,
  heightMode: HeightMode,
  heightScale: number,
  colorMode: ColorMode,
) {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const color = new THREE.Color();

  for (let j = 0; j < GRID; j += 1) {
    const y = -RANGE + (2 * RANGE * j) / (GRID - 1);
    for (let i = 0; i < GRID; i += 1) {
      const x = -RANGE + (2 * RANGE * i) / (GRID - 1);
      const value = map(c(x, y));
      const magnitude = abs(value);
      const height =
        heightMode === "log"
          ? Math.log1p(Math.min(magnitude, 80)) * heightScale
          : Math.min(magnitude, 7) * heightScale;

      positions.push(x, Number.isFinite(height) ? height : heightScale * 4, y);

      if (colorMode === "phase") {
        const hue = ((arg(value) / (2 * Math.PI)) % 1 + 1) % 1;
        color.setHSL(hue, 0.68, 0.52);
      } else {
        const t = magnitude / (1 + magnitude);
        color.setHSL(0.09, 0.08, 0.2 + 0.55 * t);
      }
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let j = 0; j < GRID - 1; j += 1) {
    for (let i = 0; i < GRID - 1; i += 1) {
      const a = j * GRID + i;
      const b = a + 1;
      const d = (j + 1) * GRID + i;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function LandscapeScene({
  fn,
  heightMode,
  heightScale,
  colorMode,
  wireframe,
  dark,
}: {
  fn: FunctionKey;
  heightMode: HeightMode;
  heightScale: number;
  colorMode: ColorMode;
  wireframe: boolean;
  dark: boolean;
}) {
  const preset = functionPresets[fn];
  const geometry = useMemo(
    () => buildSurfaceGeometry(preset.map, heightMode, heightScale, colorMode),
    [preset, heightMode, heightScale, colorMode],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);

  const colors = {
    background: dark ? "#14130f" : "#f2ede1",
    ink: dark ? "#efe9da" : "#191816",
    gridMinor: dark ? "#3a382f" : "#c9c2ae",
    accent: dark ? "#f0533a" : "#d3341b",
    imaginary: dark ? "#6d97f2" : "#1d4fa3",
    wire: dark ? "#efe9da" : "#191816",
  };

  return (
    <>
      <color attach="background" args={[colors.background]} />
      <ambientLight intensity={1.2} />
      <directionalLight
        position={[4, 7, 3]}
        intensity={2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      <gridHelper args={[4.4, 11, colors.ink, colors.gridMinor]} position={[0, -0.01, 0]} />
      <Line points={[[-2.2, 0.01, 0], [2.2, 0.01, 0]]} color={colors.accent} lineWidth={2} />
      <Line points={[[0, 0.01, -2.2], [0, 0.01, 2.2]]} color={colors.imaginary} lineWidth={2} />

      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={1}
          metalness={0}
          side={THREE.DoubleSide}
          flatShading
        />
      </mesh>

      {wireframe ? (
        <mesh geometry={geometry}>
          <meshBasicMaterial color={colors.wire} wireframe transparent opacity={0.14} />
        </mesh>
      ) : null}

      <Html position={[2.35, 0.12, 0]} center style={{ pointerEvents: "none" }}>
        <span className="sphere-label">Re</span>
      </Html>
      <Html position={[0.1, 0.12, 2.35]} center style={{ pointerEvents: "none" }}>
        <span className="sphere-label">Im</span>
      </Html>
      <Html position={[0.1, heightScale * 1.5, 0]} center style={{ pointerEvents: "none" }}>
        <span className="sphere-label">|f|</span>
      </Html>

      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping={false}
        minZoom={55}
        maxZoom={150}
        target={[0, 0.75, 0]}
      />
    </>
  );
}

export default function AnalyticLandscape() {
  const [fn, setFn] = useState<FunctionKey>("z2");
  const [heightMode, setHeightMode] = useState<HeightMode>("log");
  const [heightScale, setHeightScale] = useState(1);
  const [colorMode, setColorMode] = useState<ColorMode>("phase");
  const [wireframe, setWireframe] = useState(true);
  const dark = useThemeDark();
  const stageRef = useRef<HTMLDivElement>(null);
  useStageResize(stageRef);

  const preset = functionPresets[fn];
  const sample = preset.map(c(0.6, 0.4));
  const height =
    heightMode === "log"
      ? Math.log1p(Math.min(abs(sample), 80)) * heightScale
      : Math.min(abs(sample), 7) * heightScale;

  const reset = () => {
    setFn("z2");
    setHeightMode("log");
    setHeightScale(1);
    setColorMode("phase");
    setWireframe(true);
  };

  return (
    <LabShell
      number="03"
      title="解析地形"
      task="旋转 |f(z)| 曲面，看看零点、极点与相位色如何把函数的“地形”暴露出来。"
      stageClassName="lab-stage lab-stage--3d"
      stage={
        <div
          ref={stageRef}
          className="lab-3d"
          style={{ height: "100%" }}
          role="img"
          aria-label="复变函数模曲面的三维地形图，颜色表示相位"
        >
          <div className="lab-fallback">
            <p>解析地形需要 WebGL。当前函数：{preset.formula}</p>
          </div>
          <Canvas
            shadows
            frameloop="always"
            dpr={[1, 2]}
            orthographic
            camera={{ position: [4.2, 3.6, 4.8], zoom: 78, near: 0.1, far: 100 }}
            gl={{ antialias: true, alpha: false }}
            style={{ width: "100%", height: "100%" }}
          >
            <LandscapeScene
              fn={fn}
              heightMode={heightMode}
              heightScale={heightScale}
              colorMode={colorMode}
              wireframe={wireframe}
              dark={dark}
            />
          </Canvas>
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <label htmlFor="al-fn">函数</label>
            <select id="al-fn" value={fn} onChange={(event) => setFn(event.target.value as FunctionKey)}>
              {landscapePresets.map((key) => (
                <option key={key} value={key}>
                  {functionPresets[key].label}
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="al-height">高度模式</label>
            <select
              id="al-height"
              value={heightMode}
              onChange={(event) => setHeightMode(event.target.value as HeightMode)}
            >
              <option value="log">log(1 + |f|)</option>
              <option value="abs">|f|（截断）</option>
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="al-scale">高度缩放 = {heightScale.toFixed(1)}</label>
            <input
              id="al-scale"
              type="range"
              min={0.5}
              max={1.8}
              step={0.1}
              value={heightScale}
              onChange={(event) => setHeightScale(Number(event.target.value))}
            />
          </div>

          <div className="control-group">
            <span className="control-label">颜色</span>
            <div className="segmented">
              <button type="button" aria-pressed={colorMode === "phase"} onClick={() => setColorMode("phase")}>
                相位
              </button>
              <button type="button" aria-pressed={colorMode === "gray"} onClick={() => setColorMode("gray")}>
                明度
              </button>
            </div>
          </div>

          <div className="control-group">
            <label>
              <input
                type="checkbox"
                checked={wireframe}
                onChange={(event) => setWireframe(event.target.checked)}
              />{" "}
              显示线框
            </label>
          </div>

          <button type="button" className="btn btn--ghost" onClick={reset}>
            重置
          </button>

          <div className="readout" aria-live="polite">
            <div>
              <span>f(z)</span>
              <span>{preset.formula}</span>
            </div>
            <div>
              <span>采样 z=0.6+0.4i</span>
              <span>{formatComplex(sample)}</span>
            </div>
            <div>
              <span>高度 h</span>
              <span>{formatNumber(height, 2)}</span>
            </div>
            <div>
              <span>相位 arg f</span>
              <span>{formatNumber(arg(sample), 2)} rad</span>
            </div>
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>零点附近曲面是什么形状？颜色转几圈？</li>
            <li>极点附近为什么“冲向无穷”？截断后丢失了什么？</li>
            <li>相位色和高度分别丢掉了哪些信息？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            对解析函数 $f=u+iv$，模 $|f|$ 与相位 $arg f$ 是两张不同的“地图”。
            高度图只保留模，相位图只保留角；两者叠加，才接近函数的完整指纹。
          </p>
          <p>
            零点处 $|f|=0$，相位绕零点转 $n$ 圈表示 $n$ 阶零点；极点处 $|f|$ 冲向无穷，
            相位绕极点反向转。这里的曲面在极点附近做了截断，避免数值溢出。
          </p>
        </>
      }
    />
  );
}
