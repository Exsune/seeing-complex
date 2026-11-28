import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import { formatComplex, c } from "../../lib/complex";
import LabShell from "./LabShell";

type PlanePoint = { x: number; z: number };

const NORTH: [number, number, number] = [0, 2, 0];

function project(point: PlanePoint): [number, number, number] {
  const r2 = point.x * point.x + point.z * point.z;
  const t = 4 / (r2 + 4);
  return [t * point.x, 2 * (1 - t), t * point.z];
}

function SphereScene({
  point,
  onPointChange,
  dark,
}: {
  point: PlanePoint;
  onPointChange: (next: PlanePoint) => void;
  dark: boolean;
}) {
  const dragging = useRef(false);
  const spherePoint = useMemo(() => project(point), [point]);
  const planePoint: [number, number, number] = [point.x, 0.02, point.z];

  const colors = {
    background: dark ? "#14130f" : "#f2ede1",
    plane: dark ? "#1c1a15" : "#f7f3ea",
    ink: dark ? "#efe9da" : "#191816",
    gridMinor: dark ? "#3a382f" : "#c9c2ae",
    sphere: dark ? "#6d97f2" : "#1d4fa3",
    accent: dark ? "#f0533a" : "#d3341b",
    imaginary: dark ? "#6d97f2" : "#1d4fa3",
    yellow: dark ? "#f7c52e" : "#f4b700",
  };

  const handleMove = (event: { point: { x: number; z: number } }) => {
    if (!dragging.current) return;
    const next = {
      x: Math.max(-2.6, Math.min(2.6, event.point.x)),
      z: Math.max(-2.6, Math.min(2.6, event.point.z)),
    };
    onPointChange(next);
  };

  return (
    <>
      <color attach="background" args={[colors.background]} />
      <ambientLight intensity={1.4} />
      <directionalLight
        position={[4, 7, 3]}
        intensity={2.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.015, 0]}
        receiveShadow
        onPointerDown={(event) => {
          event.stopPropagation();
          dragging.current = true;
        }}
        onPointerMove={handleMove}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerLeave={() => {
          dragging.current = false;
        }}
      >
        <planeGeometry args={[5.4, 5.4]} />
        <meshStandardMaterial color={colors.plane} roughness={1} metalness={0} />
      </mesh>

      <gridHelper args={[5.2, 13, colors.ink, colors.gridMinor]} position={[0, 0, 0]} />

      <Line points={[[-2.6, 0.01, 0], [2.6, 0.01, 0]]} color={colors.accent} lineWidth={2} />
      <Line points={[[0, 0.01, -2.6], [0, 0.01, 2.6]]} color={colors.imaginary} lineWidth={2} />

      <mesh position={[0, 1, 0]} castShadow receiveShadow>
        <sphereGeometry args={[1, 64, 40]} />
        <meshStandardMaterial color={colors.sphere} roughness={1} metalness={0} flatShading />
      </mesh>

      <Line
        points={[
          [1, 1, 0],
          [0, 1, 1],
          [-1, 1, 0],
          [0, 1, -1],
          [1, 1, 0],
        ]}
        color={colors.ink}
        lineWidth={1.2}
      />
      <Line
        points={[
          [0, 2, 0],
          [1, 1, 0],
          [0, 0, 0],
          [-1, 1, 0],
          [0, 2, 0],
        ]}
        color={colors.ink}
        lineWidth={1.2}
      />

      <Line
        points={[NORTH, spherePoint]}
        color={colors.accent}
        lineWidth={2}
        dashed
        dashSize={0.08}
        gapSize={0.06}
      />
      <Line
        points={[[0, 0, 0], planePoint]}
        color={colors.yellow}
        lineWidth={2}
      />

      <mesh position={planePoint} castShadow>
        <sphereGeometry args={[0.045, 16, 12]} />
        <meshStandardMaterial color={colors.ink} roughness={1} />
      </mesh>

      <mesh position={spherePoint} castShadow>
        <sphereGeometry args={[0.055, 18, 14]} />
        <meshStandardMaterial color={colors.accent} roughness={1} />
      </mesh>

      <mesh position={NORTH}>
        <sphereGeometry args={[0.04, 16, 12]} />
        <meshStandardMaterial color={colors.ink} roughness={1} />
      </mesh>

      <Html position={[0, 2.1, 0]} center style={{ pointerEvents: "none" }}>
        <span className="sphere-label">∞</span>
      </Html>
      <Html position={[0.08, 0.12, 0]} center style={{ pointerEvents: "none" }}>
        <span className="sphere-label">0</span>
      </Html>
      <Html position={[point.x + 0.14, 0.16, point.z]} center style={{ pointerEvents: "none" }}>
        <span className="sphere-label">z</span>
      </Html>
      <Html position={[2.35, 0.12, 0]} center style={{ pointerEvents: "none" }}>
        <span className="sphere-label">Re</span>
      </Html>
      <Html position={[0.1, 0.12, 2.35]} center style={{ pointerEvents: "none" }}>
        <span className="sphere-label">Im</span>
      </Html>

      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping={false}
        minZoom={70}
        maxZoom={190}
        target={[0, 0.9, 0]}
      />
    </>
  );
}

export default function RiemannSphere() {
  const [point, setPoint] = useState<PlanePoint>({ x: 1.55, z: 1.15 });
  const [dark, setDark] = useState(false);
  const complex = c(point.x, point.z);
  const projected = project(point);

  useEffect(() => {
    const sync = () => setDark(document.documentElement.dataset.theme === "dark");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  // Astro islands can mount after the initial layout pass. A single resize
  // tick makes R3F recompute the orthographic frustum instead of staying at
  // the zero-size camera it may have seen on first mount.
  useEffect(() => {
    const id = window.setTimeout(() => {
      window.dispatchEvent(new Event("resize"));
    }, 300);
    return () => window.clearTimeout(id);
  }, []);

  const reset = () => setPoint({ x: 1.55, z: 1.15 });

  return (
    <LabShell
      number="12"
      title="Riemann 球与无穷远点"
      task="拖动平面上的点或球面，观察球极投影如何把复平面加上一个无穷远点。"
      stageClassName="lab-stage lab-stage--3d"
      stage={
        <div
          className="lab-3d"
          style={{ height: "100%" }}
          role="img"
          aria-label="Riemann 球与复平面的球极投影三维图"
        >
          <div className="lab-fallback">
            <p>
              Riemann 球需要 WebGL。
              <br />
              球面点：({formatComplex(complex)})
            </p>
          </div>
          <Canvas
            shadows
            frameloop="always"
            dpr={[1, 2]}
            orthographic
            camera={{ position: [3.6, 3.4, 3.6], zoom: 94, near: 0.1, far: 100 }}
            gl={{ antialias: true, alpha: false }}
            style={{ width: "100%", height: "100%" }}
          >
            <SphereScene point={point} onPointChange={setPoint} dark={dark} />
          </Canvas>
        </div>
      }
      controls={
        <>
          <div className="control-group">
            <label htmlFor="rs-re">Re z = {point.x.toFixed(2)}</label>
            <input
              id="rs-re"
              type="range"
              min={-2.6}
              max={2.6}
              step={0.01}
              value={point.x}
              onChange={(event) => setPoint((current) => ({ ...current, x: Number(event.target.value) }))}
            />
          </div>
          <div className="control-group">
            <label htmlFor="rs-im">Im z = {point.z.toFixed(2)}</label>
            <input
              id="rs-im"
              type="range"
              min={-2.6}
              max={2.6}
              step={0.01}
              value={point.z}
              onChange={(event) => setPoint((current) => ({ ...current, z: Number(event.target.value) }))}
            />
          </div>

          <div className="readout" aria-live="polite">
            <div>
              <span>z</span>
              <span>{formatComplex(complex)}</span>
            </div>
            <div>
              <span>球面 (x,y,z)</span>
              <span>
                {projected[0].toFixed(2)}, {projected[1].toFixed(2)}, {projected[2].toFixed(2)}
              </span>
            </div>
            <div>
              <span>到北极距离</span>
              <span>{Math.hypot(projected[0], 2 - projected[1], projected[2]).toFixed(2)}</span>
            </div>
          </div>

          <button type="button" className="btn btn--ghost" onClick={reset}>
            重置
          </button>
        </>
      }
      observations={
        <>
          <p>观察：</p>
          <ul>
            <li>当 |z| 越来越大，球面上的点靠近哪里？</li>
            <li>为什么平面上的直线可以看成“过无穷远点的圆”？</li>
            <li>拖动球面与拖动平面，投影关系是否一致？</li>
          </ul>
        </>
      }
      math={
        <>
          <p>
            球极投影把平面上的点 \(z=x+iy\) 投到单位球面上：
            <code>(X,Y,Z) = (4x/(r²+4), 2r²/(r²+4), 4y/(r²+4))</code>，
            其中 \(r²=x²+y²\)。当 \(r\to\infty\)，点趋向北极，北极就是 \(\infty\)。
          </p>
          <p>球极投影是保角的：球面上的角与平面上的角相等。这也是 Riemann 球成为复分析自然舞台的原因之一。</p>
        </>
      }
    />
  );
}
