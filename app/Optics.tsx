import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useEffect, MutableRefObject } from "react";
import * as T from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
// Depth-aware disc blur. Keep the in-focus steel edges sharp against the workstation.
export function Optics({ position }: { position: MutableRefObject<number> }) {
  const { size, gl } = useThree();
  const pass = useMemo(() => {
    const target = new T.WebGLRenderTarget(1, 1, {
      depthTexture: new T.DepthTexture(1, 1),
    });
    const mat = new T.ShaderMaterial({
      uniforms: {
        rgb: { value: target.texture },
        depth: { value: target.depthTexture },
        focus: { value: 2 },
        pixel: { value: new T.Vector2() },
      },
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `
 varying vec2 v;uniform sampler2D rgb,depth;uniform vec2 pixel;uniform float focus;
 void main(){
 float d=texture2D(depth,v).x;
 float z=.72/(24.-d*23.97);
 float r=smoothstep(.07,.66,abs(z-focus))*5.;
 vec4 color=texture2D(rgb,v);
 if(r>.14){
 for(int i=1;i<=12;i++){
 float a=float(i)*2.39996;
 color+=texture2D(rgb,v+pixel*r*sqrt(float(i)/12.)*vec2(cos(a),sin(a)));
 }
 color/=13.;
 }
 gl_FragColor=color;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    });
    return { target, mat, quad: new FullScreenQuad(mat) };
  }, []);
  useEffect(
    () => () => {
      pass.target.dispose();
      pass.quad.dispose();
      pass.mat.dispose();
    },
    [pass],
  );
  useFrame(({ scene, camera }) => {
    if (position.current < 1.6 || position.current > 4.1 || size.width < 760)
      return gl.render(scene, camera);
    const w = Math.round(size.width * gl.getPixelRatio()),
      h = Math.round(size.height * gl.getPixelRatio());
    pass.target.setSize(w, h);
    pass.mat.uniforms.focus.value = camera.position.distanceTo(
      new T.Vector3(0, 1.48, 0.14),
    );
    pass.mat.uniforms.pixel.value.set(1 / w, 1 / h);
    gl.setRenderTarget(pass.target);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    pass.quad.render(gl);
  }, 1);
  return null;
}
export function Beam() {
  return (
    <mesh position={[-0.31, 1.1, -0.65]} rotation-z={-0.22}>
      <coneGeometry args={[0.86, 3.1, 48, 1, true]} />
      <shaderMaterial
        depthWrite={false}
        transparent
        blending={T.AdditiveBlending}
        uniforms={{}}
        vertexShader="varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
        fragmentShader={`varying vec2 v;void main(){
 float edge=pow(max(0.,cos(v.x*6.283185)),1.8);
 float a=edge*smoothstep(.15,.86,v.y)*.11;
 gl_FragColor=vec4(1.,.74,.43,a);}`}
      />
    </mesh>
  );
}
