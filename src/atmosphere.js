import * as THREE from 'three';

export function festivalDusk(player, finale) {
  const distance = Math.hypot(player.x + 38, player.z + 54);
  return (
    (1 - THREE.MathUtils.smoothstep(distance, 9, 30)) *
    THREE.MathUtils.smoothstep(player.y, 9, 18) *
    (finale ? 1 : 0.65)
  );
}

export function createAtmosphere(scene) {
  const uniforms = { time: { value: 0 }, dusk: { value: 0 } };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(420, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader:
        'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float time;uniform float dusk;varying vec3 p;
      float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
      void main(){
        vec3 d=normalize(p);vec3 sun=normalize(vec3(-36.,18.,-64.));
        float h=smoothstep(-.12,.32,d.y);
        vec3 c=mix(mix(vec3(.37,.68,.78),vec3(.065,.43,.74),h),mix(vec3(.68,.25,.34),vec3(.16,.10,.36),h),dusk);
        float facing=max(0.,dot(d,sun));
        float halo=pow(facing,24.);float disc=smoothstep(.9991,.9997,facing);
        c+=mix(vec3(.50,.24,.07),vec3(.55,.16,.11),dusk)*(halo*1.15+disc*1.8);
        vec2 uv=d.xz/max(.16,d.y)*1.3+vec2(time*.004,0.);
        float n=noise(uv)*.65+noise(uv*2.1)*.35;
        float wisps=smoothstep(.6,.85,n)*smoothstep(.1,.25,d.y)*(1.-smoothstep(.55,.85,d.y));
        c=mix(c,mix(vec3(.78,.87,.91),vec3(.57,.35,.54),dusk),wisps*.35);
        float angle=atan(d.y-sun.y,d.x-sun.x);
        float rays=pow(.5+.5*sin(angle*19.+noise(vec2(angle*5.,time*.015))*2.),10.);
        c+=vec3(.25,.16,.08)*rays*pow(facing,9.)*(1.-halo)*.14*(1.-dusk*.7);
        gl_FragColor=vec4(c,1.);
      }`,
    }),
  );
  sky.name = 'pastel-sky';
  sky.renderOrder = -10;
  scene.add(sky);
  return {
    update(time, dusk = 0) {
      uniforms.time.value = time;
      uniforms.dusk.value = THREE.MathUtils.clamp(dusk, 0, 1);
    },
  };
}
