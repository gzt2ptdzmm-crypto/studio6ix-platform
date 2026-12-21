"use client";
import { Optics, Beam } from "./Optics";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, Sparkles, useProgress } from "@react-three/drei";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import * as T from "three";
import {
  useEffect,
  useRef,
  useMemo,
  Suspense,
  Component,
  ReactNode,
} from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
type Props = { tool: number; ready: () => void; paused: boolean };
function studioLight() {
  const w = 512,
    h = 256,
    data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h,
        i = (y * w + x) * 4;
      let a = 0.023,
        b = 0.02,
        c = 0.02;
      for (const [left, right, bottom, top, power, heat] of [
        [0.07, 0.114, 0.4, 0.82, 7, 0.36],
        [0.32, 0.345, 0.43, 0.72, 5, 0.01],
        [0.49, 0.58, 0.62, 0.8, 6, 0.02],
        [0.73, 0.77, 0.26, 0.8, 10, 0.44],
        [0.85, 0.861, 0.35, 0.79, 12, 0.12],
        [0.16, 0.95, 0.84, 0.92, 3, 0.11],
        [0, 1, 0.39, 0.43, 1, 0.4],
      ]) {
        if (u > left && u < right && v > bottom && v < top) {
          a += power;
          b += power * (1 - heat * 0.64);
          c += power * (1 - heat);
        }
      }
      data.set([a, b, c, 1], i);
    }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}
function Scene({ tool, ready }: Props) {
  const { scene: rig, nodes, materials } = useGLTF("/studio.glb", false, true);
  const { scene, gl, camera, size, setDpr } = useThree();
  const stage = useRef(0),
    pointer = useRef({ x: 0, y: 0 }),
    start = useRef(-1),
    low = useRef(0),
    position = useRef(0);
  const lamps = useRef<T.Group>(null!);
  const shadow = useRef<T.Group>(null!);
  const spot = useRef<T.SpotLight>(null!);
  const env = useMemo(studioLight, []);
  const shade = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!,
      r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "#000");
    r.addColorStop(0.4, "#000f");
    r.addColorStop(0.58, "#0008");
    r.addColorStop(1, "#0000");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }, []);
  useEffect(() => {
    scene.environment = env;
    scene.environmentIntensity = 0.52;
    const leather = materials.Leather as T.MeshStandardMaterial;
    nodes.Station.traverse((o) => {
      if (o instanceof T.Mesh && o.material.name === "Steel") {
        const mirror = o.material.clone();
        mirror.color.set("#262021");
        mirror.roughness = 0.32;
        mirror.name = "Mirror";
        mirror.envMapIntensity = 0.16;
        o.material = mirror;
      }
    });
    const loader = new KTX2Loader()
      .setTranscoderPath("/basis/")
      .detectSupport(gl);
    loader.load(
      "/grain.ktx2",
      (tex) => {
        tex.wrapS = tex.wrapT = T.RepeatWrapping;
        leather.onBeforeCompile = (shader) => {
          shader.uniforms.grain = { value: tex };
          shader.vertexShader =
            "varying vec3 vSurface;\n" +
            shader.vertexShader.replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\nvSurface=(modelMatrix*vec4(position,1.)).xyz;",
            );
          shader.fragmentShader =
            "uniform sampler2D grain; varying vec3 vSurface;\n" +
            shader.fragmentShader.replace(
              "#include <roughnessmap_fragment>",
              `#include <roughnessmap_fragment>
 float grainValue=texture2D(grain,(vSurface.xy+vec2(vSurface.z*.52,vSurface.z))*2.5).r;
 roughnessFactor+=.24*(grainValue-.6);
 diffuseColor.rgb*=.54+grainValue*.65;`,
            );
        };
        leather.needsUpdate = true;
      },
      undefined,
      () => {},
    );
    rig.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({
      start: 0,
      end: () => document.getElementById("book")!.offsetTop,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        stage.current = self.progress * 5;
      },
    });
    stage.current = trigger.progress * 5;
    let down = 0,
      offset = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        pointer.current = {
          x: e.clientX / innerWidth - 0.5,
          y: e.clientY / innerHeight - 0.5,
        };
      } else if (e.buttons) {
        pointer.current.x = T.MathUtils.clamp(
          offset + (down - e.clientX) / 130,
          -2.6,
          2.6,
        );
      }
    };
    const press = (e: PointerEvent) => {
      down = e.clientX;
      offset = pointer.current.x;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", press);
    const id = requestAnimationFrame(() => requestAnimationFrame(ready));
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      trigger.kill();
      loader.dispose();
      scene.environment = null;
    };
  }, [rig, gl, env, scene, ready]);
  const mobile = size.width < 760;
  useFrame(({ clock }, dt) => {
    if (start.current < 0) start.current = clock.elapsedTime;
    const t = clock.elapsedTime - start.current;
    if (t > 2 && dt > 0.041 && ++low.current === 25) setDpr(mobile ? 0.8 : 1);
    const damp = (a: number, b: number, k = 6) =>
      T.MathUtils.damp(a, b, k, Math.min(dt, 0.12));
    const p = (position.current = damp(position.current, stage.current, 9));
    const smooth = (a: number, b: number) => T.MathUtils.smoothstep(p, a, b);
    const workstation = smooth(1.12, 1.98) - smooth(3.54, 4.7),
      macro = smooth(2.25, 3) - smooth(3.2, 3.95),
      tour = smooth(0, 1) - smooth(1, 2);
    const out = smooth(1.12, 1.84) - smooth(4.05, 4.95);
    const cam = camera as T.PerspectiveCamera;
    const height = 0.66 + 0.21 * tour + 0.78 * workstation;
    const distance =
      (mobile
        ? Math.max(5.65, (2.66 * size.height) / size.width)
        : Math.max(3.55, (4.58 * size.height) / size.width)) +
      0.25 * Math.exp(-t * 1.25) -
      0.5 * tour -
      1.17 * workstation -
      0.72 * macro;
    const angle =
      0.17 + 0.62 * tour - 0.24 * workstation + pointer.current.x * 0.22;
    if (t < 0.02)
      cam.position.set(
        Math.sin(angle) * distance,
        1.44,
        Math.cos(angle) * distance,
      );
    cam.position.x = damp(cam.position.x, Math.sin(angle) * distance);
    cam.position.z = damp(cam.position.z, Math.cos(angle) * distance);
    cam.position.y = damp(
      cam.position.y,
      height + 0.77 + pointer.current.y * 0.25 - 0.39 * workstation,
    );
    cam.lookAt(0, height, 0);
    cam.setViewOffset(
      size.width,
      size.height,
      -size.width * (mobile ? 0.055 : 0.217),
      size.height * (mobile ? 0.176 - 0.012 * workstation : -0.003),
      size.width,
      size.height,
    );
    shadow.current.position.x = nodes.Chair.position.x = -out * 3.6;
    nodes.Swivel.rotation.y = -0.59 + 1.6 * tour + 0.82 * smooth(4.13, 5);
    nodes.Station.position.set(3.8 * (1 - workstation), 0, -0.73);
    lamps.current.position.copy(nodes.Station.position);
    lamps.current.visible = workstation > 0.04;
    nodes.Station.visible = workstation > 0.04;
    spot.current.intensity = 27 - 25 * Math.exp(-t * 2.1);
    const cycle = macro > 0.55 ? Math.floor(t / 4) % 3 : -1;
    const target = cycle >= 0 ? [3, 2, 0][cycle] : tool;
    const razor = target === 2 || (target === 1 && t % 6 > 3),
      scissor = target === 3;
    for (const name of ["Clipper", "Razor", "Scissors", "Comb"]) {
      const o = nodes[name],
        shown =
          name === "Clipper"
            ? !razor && !scissor
            : name === "Razor"
              ? razor
              : scissor;
      const scale = shown && workstation > 0.3 ? (mobile ? 2.05 : 2.13) : 0;
      o.scale.setScalar(damp(o.scale.x, scale, 6));
      o.visible = o.scale.x > 0.01 && workstation > 0.1;
      o.position.set(
        name === "Comb" ? -0.045 : 0,
        1.48 + Math.sin(t * 1.6) * 0.013 + (name === "Comb" ? -0.19 : 0),
        0.068,
      );
      o.rotation.order = "YXZ";
      o.rotation.set(
        Math.PI * 0.5 + Math.cos(t) * 0.14,
        Math.sin(t) * 0.38 + pointer.current.x * 0.27,
        name === "Comb" ? -0.15 : name === "Clipper" ? 0.42 : 0.34,
      );
    }
    nodes.Cutter.position.x = Math.sin(t * 92) * 0.002;
    nodes.Blade.rotation.y = damp(
      nodes.Blade.rotation.y,
      razor ? -0.29 + Math.sin(t) * 0.17 : -3.1,
      2,
    );
    nodes.ShearA.rotation.y = 0.13 + 0.115 * Math.sin(t * 5);
    nodes.ShearB.rotation.y = -nodes.ShearA.rotation.y;
  });
  return (
    <>
      <group ref={lamps}>
        {[-1.18, 0, 1.18].map((x) => (
          <group key={x} position={[x, 2.1, 0]}>
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * 0.468, 0, -0.187]}>
                <boxGeometry args={[0.009, 1.48, 0.009]} />
                <meshBasicMaterial color="#ffdca0" toneMapped={false} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <Beam />
      <Optics position={position} />
      <primitive object={rig} dispose={null} />
      <hemisphereLight intensity={0.37} color="#fff8ed" groundColor="#bbaa9f" />
      <spotLight
        position={[-1, 3.24, -0.86]}
        ref={spot}
        angle={0.75}
        penumbra={0.74}
        color="#ffe0b4"
        castShadow={!mobile}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.005}
      />
      <directionalLight position={[3, 4, 2]} color="#fff3e6" intensity={0.88} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0]} receiveShadow>
        <planeGeometry args={[7, 5]} />
        <shadowMaterial opacity={0.58} />
      </mesh>
      <group ref={shadow}>
        <mesh rotation-x={-Math.PI / 2}>
          <planeGeometry args={[1.8, 1.8]} />
          <meshBasicMaterial transparent map={shade} depthWrite={false} />
        </mesh>
      </group>
      <Sparkles
        count={mobile ? 34 : 100}
        scale={[3, 2.4, 2]}
        position={[0, 1, 0]}
        size={1.8}
        speed={0.16}
        opacity={0.46}
        color="#ffd189"
      />
    </>
  );
}
function Progress() {
  const { progress } = useProgress();
  return (
    <div className="loader" role="status">
      3D &nbsp; {Math.round(progress)}%
    </div>
  );
}
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export default function World(props: Props) {
  return (
    <Boundary>
      <Canvas
        frameloop={props.paused ? "never" : "always"}
        dpr={[1, 1.45]}
        camera={{ fov: 31, near: 0.03, far: 24 }}
        shadows="percentage"
        gl={{
          alpha: true,
          antialias: true,
          toneMapping: T.ACESFilmicToneMapping,
          toneMappingExposure: 0.92,
        }}
        fallback={null}
        onCreated={({ gl }) =>
          gl.domElement.addEventListener("webglcontextlost", () =>
            document.body.classList.remove("live"),
          )
        }
      >
        <Suspense fallback={null}>
          <Scene {...props} />
        </Suspense>
      </Canvas>
      <Progress />
    </Boundary>
  );
}
