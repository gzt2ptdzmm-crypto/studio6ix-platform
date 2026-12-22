"use client";

import { Canvas } from "@react-three/fiber";
import { Component, type ReactNode, useEffect, useState } from "react";

export type DayCount = { label: string; date: string; count: number };

class ChartBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function FlatChart({ days }: { days: DayCount[] }) {
  const max = Math.max(1, ...days.map((day) => day.count));
  return (
    <div className="desk-flat-chart" aria-hidden="true">
      {days.map((day) => (
        <div key={day.date} className="desk-flat-column">
          <div style={{ height: `${Math.max(3, (day.count / max) * 100)}%` }} />
        </div>
      ))}
    </div>
  );
}

export default function OverviewChart({ days }: { days: DayCount[] }) {
  const [webgl, enableWebgl] = useState(false);
  useEffect(() => {
    try {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const probe = document.createElement("canvas").getContext("webgl2");
      if (probe) {
        probe.getExtension("WEBGL_lose_context")?.loseContext();
        enableWebgl(true);
      }
    } catch {
      // The accessible chart and day controls remain available with no GPU.
    }
  }, []);
  const fallback = <FlatChart days={days} />;
  if (!webgl) return fallback;
  const max = Math.max(1, ...days.map((day) => day.count));
  return (
    <div className="desk-chart-canvas" aria-hidden="true">
      <ChartBoundary fallback={fallback}>
        <Canvas
          orthographic
          frameloop="demand"
          dpr={[1, 1.5]}
          camera={{ position: [4.4, 4.2, 7.8], zoom: 53 }}
          fallback={fallback}
          gl={{ alpha: true, antialias: true }}
        >
          <ambientLight intensity={1.7} />
          <directionalLight position={[2, 5, 4]} intensity={2.3} />
          <group position={[0, -0.8, 0]}>
            <mesh position={[0, -0.08, 0]}>
              <boxGeometry args={[6.5, 0.16, 1.7]} />
              <meshStandardMaterial color="#d9cec0" roughness={0.8} />
            </mesh>
            {days.map((day, index) => {
              const height = day.count ? 0.15 + (1.6 * day.count) / max : 0.045;
              return (
                <mesh
                  position={[(index - 3) * 0.9, height / 2, 0]}
                  key={day.date}
                >
                  <boxGeometry args={[0.58, height, 0.75]} />
                  <meshStandardMaterial
                    color={day.count ? "#9b7650" : "#b4a99a"}
                    roughness={0.38}
                    metalness={0.25}
                  />
                </mesh>
              );
            })}
          </group>
        </Canvas>
      </ChartBoundary>
    </div>
  );
}
