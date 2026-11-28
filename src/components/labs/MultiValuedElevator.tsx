import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { c, formatComplex, formatNumber, fromPolar } from "../../lib/complex";
import LabShell from "./LabShell";
import { useStageResize } from "./useStageResize";
import { useThemeDark } from "./useThemeDark";

type BranchFn = "log" | "sqrt";

const R_MIN = 0.22;
const R_MAX = 1.7;
const TURNS = 2;

function heightFor(fn: BranchFn, theta: number) {
  return theta * (fn === "log" ? 0.3 : 0.16);
}

function buildHelicoid(fn: BranchFn, dark: boolean) {
  const rSteps = 28;
  const tSteps = 112;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const color = new THREE.Color();
  const thetaMax = TURNS * 2 * Math.PI;
  const thetaMin = -TURNS * 2 * Math.PI;

  for (let j = 0; j < tSteps; j += 1) {
    const theta = thetaMin + ((thetaMax - thetaMin) * j) / (tSteps - 1);
    for (let i = 0; i < rSteps; i += 1) {
      const r = R_MIN + ((R_MAX - R_MIN) * i) / (rSteps - 1);
      positions.push(r * Math.cos(theta), heightFor(fn, theta), r * Math.sin(theta));
      const hue = ((theta / (2 * Math.PI)) % 1 + 1) % 1;
      color.setHSL(hue * 0.72, 0.62, dark ? 0.55 : 0.58);
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let j = 0; j < tSteps - 1; j += 1) {
    for (let i = 0; i < rSteps - 1; i += 1) {
      const a = j * rSteps + i;
      const b = a + 1;
      const d = (j + 1) * rSteps + i;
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

function ElevatorScene({
  fn,
  angle,
  turns,
  dark,
}: {
  fn: BranchFn;
  angle: number;
  turns: number;
  dark: boolean;
}) {
  const geometry = useMemo(() => buildHelicoid(fn, dark), [fn, dark]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const maxAngle = turns * 2 * Math.PI;
  const pathPoints = useMemo(() => {
    const points: [number, number, number][] = [];
    const r = 1.25;
    for (let k = 0; k <= 120; k += 1) {
      const theta = (maxAngle * k) / 120;
      points.push([r * Math.cos(theta), heightFor(fn, theta) + 0.012, r * Math.sin(theta)]);
    }
    return points;
  }, [fn, maxAngle]);

  const current: [number, number, number] = [
    1.25 * Math.cos(angle),
    heightFor(fn, angle) + 0.02,
    1.25 * Math.sin(angle),
  ];

  const colors = {
    background: dark ? "#14130f" : "#f2ede1",
    ink: dark ? "#efe9da" : "#191816",
    accent: dark ? "#f0533a" : "#d3341b",
    gridMinor: dark ? "#3a382f" : "#c9c2ae",
    point: dark ? "#f7c52e" : "#f4b700",
  };

  return (
    <>
      <color attach="background" args={[colors.background]} />
      <ambientLight intensity={1.2} />
      <directionalLight position={[4, 6, 4]} intensity={1.8} castShadow />

      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} metalness={0} side={THREE.DoubleSide} flatShading />
      </mesh>

      <gridHelper args={[4.4, 11, colors.ink, colors.gridMinor]} position={[0, -2.1, 0]} />
      <Line points={pathPoints} color={colors.accent} lineWidth={2.5} />

      <mesh position={current} castShadow>
        <sphereGeometry args={[0.07, 18, 12]} />
        <meshStandardMaterial color={colors.point} roughness={1} />
      </mesh>
      <mesh position={[0, heightFor(fn, 0), 0]}>
        <sphereGeometry args={[0.06, 16, 12]} />
        <meshStandardMaterial color={colors.ink} roughness={1} />
      </mesh>

      <Html position={[0, -2.2, 0]} center style={{ pointerEvents: "none" }}>
        <span className="sphere-label">分支点 0</span>
      </Html>
      <Html position={[1.45, heightFor(fn, 0) + 0.05, 0]} center style={{ pointerEvents: "none" }}>
        <span className="sphere-label">r = 1.25</span>
      </Html>

      <OrbitControls makeDefault enablePan={false} enableDamping={false} minZoom={55} maxZoom={160} target={[0, 0, 0]} />
    </>
  );
}

export default function MultiValuedElevator() {
  const [fn, setFn] = useState<BranchFn>("log");
  const [turns, setTurns] = useState(1);
  const [angle, setAngle] = useState(0);
  const [playing, setPlaying] = useState(false);
  const dark = useThemeDark();
  const stageRef = useRef<HTMLDivElement>(null);
  useStageResize(stageRef);

  const maxAngle = turns * 2 * Math.PI;
  const z = fromPolar(1.25, angle);
  const rawSheet = Math.floor(angle / (2 * Math.PI));
  const sheet = fn === "sqrt" ? ((rawSheet % 2) + 2) % 2 : rawSheet;
  const w = fn === "log" ? c(Math.log(1.25), angle) : fromPolar(Math.sqrt(1.25), angle / 2);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setAngle((current) => Math.min(maxAngle, current + 0.045));
    }, 40);
    return () => window.clearInterval(id);
  }, [playing, maxAngle]);

  useEffect(() => {
    if (playing && angle >= maxAngle) setPlaying(false);
  }, [playing, angle, maxAngle]);

  useEffect(() => {
    if (angle > maxAngle) setAngle(maxAngle);
  }, [angle, maxAngle]);

  const reset = () => {
    setFn("log");
    setTurns(1);
    setAngle(0);
    setPlaying(false);
  };

  return (
    <LabShell
      number="06"
      title="多值性电梯"
      task="沿路径绕分支点走一圈，观察 log 或 sqrt 的取值如何换到另一张叶子。"
      stageClassName="lab-stage lab-stage--3d"
      stage={
        <div
          ref={stageRef}
          className="lab-3d"
          style={{ height: "100%" }}
          role="img"
          aria-label="多值函数 Riemann 面的三维示意图，路径绕分支点"
        >
          <div className="lab-fallback">
            <p>多值性电梯需要 WebGL。当前函数：{fn === "log" ? "log z" : "√z"}</p>
          </div>
          <Canvas
            shadows
            frameloop="always"
            dpr={[1, 2]}
            orthographic
            camera={{ position: [3.8, 3.4, 4.2], zoom: 78, near: 0.1, far: 100 }}
            gl={{ antialias: true, alpha: false }}
            style={{ width: "100%", height: "100%" }}
          >
            <ElevatorScene fn={fn} angle={angle} turns={turns} dark={dark} />
          </Canvas>
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <span className="control-label">函数</span>
            <div className="segmented">
              <button type="button" aria-pressed={fn === "log"} onClick={() => setFn("log")}>
                log z
              </button>
              <button type="button" aria-pressed={fn === "sqrt"} onClick={() => setFn("sqrt")}>
                √z
              </button>
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">圈数</span>
            <div className="segmented">
              <button type="button" aria-pressed={turns === 1} onClick={() => setTurns(1)}>
                1 圈
              </button>
              <button type="button" aria-pressed={turns === 2} onClick={() => setTurns(2)}>
                2 圈
              </button>
            </div>
          </div>

          <div className="control-group">
            <label htmlFor="mv-angle">角度 = {formatNumber(angle, 2)} rad</label>
            <input
              id="mv-angle"
              type="range"
              min={0}
              max={maxAngle}
              step={0.02}
              value={angle}
              onChange={(event) => setAngle(Number(event.target.value))}
            />
          </div>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn--ghost" onClick={() => setPlaying((value) => !value)}>
              {playing ? "暂停" : "沿路径走"}
            </button>
            <button type="button" className="btn btn--ghost" onClick={reset}>
              重置
            </button>
          </div>

          <div className="readout" aria-live="polite">
            <div>
              <span>z</span>
              <span>{formatComplex(z)}</span>
            </div>
            <div>
              <span>当前叶子</span>
              <span>{sheet}</span>
            </div>
            <div>
              <span>{fn === "log" ? "log z" : "√z"}</span>
              <span>{formatComplex(w)}</span>
            </div>
          </div>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>绕一圈回到同一个 z 时，w 是否回到原值？</li>
            <li>log 需要几圈才回到原值？√z 呢？</li>
            <li>分支点为什么是“电梯井”？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            log z = ln|z| + i(arg z + 2πk) 有无限多个值；√z 有两个值。把每个值铺成一张叶子，就得到 Riemann 面。
            绕分支点一圈，路径在曲面上被抬到另一张叶子。
          </p>
          <p>这里的曲面是有限段模型，不是完整的无限 Riemann 面；它只用来展示“换层”的几何。</p>
        </>
      }
    />
  );
}
