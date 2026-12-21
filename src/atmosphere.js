import * as THREE from 'three';
export function createAtmosphere(scene) {
  const uniforms = { time: { value: 0 } };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(420, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader:
        'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float time;varying vec3 p;
      float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
      void main(){vec3 d=normalize(p);float horizon=smoothstep(.04,.18,d.y)*(1.-smoothstep(.55,.95,d.y));vec2 uv=d.xz/(max(.12,d.y))*.9+vec2(time*.006,0.);float n=noise(uv)*.6+noise(uv*2.3)*.28+noise(uv*5.1)*.12;float c=smoothstep(.49,.73,n)*horizon;gl_FragColor=vec4(mix(vec3(.63,.58,.56),vec3(.95,.82,.65),n),c*.62);}`,
    }),
  );
  sky.renderOrder = 1;
  scene.add(sky);
  return {
    update(time) {
      uniforms.time.value = time;
    },
  };
}
