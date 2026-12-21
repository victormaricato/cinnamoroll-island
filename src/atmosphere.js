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

export function createLightShafts(scene) {
  const group = new THREE.Group();
  group.name = 'grotto-light-shafts';
  const time = { value: 0 };
  const geometry = new THREE.ConeGeometry(1.4, 8, 12, 1, true);
  for (let i = 0; i < 3; i++) {
    const shaft = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: { time, tint: { value: new THREE.Color(i ? '#a3eee5' : '#cee7ff') } },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        forceSinglePass: true,
        blending: THREE.AdditiveBlending,
        vertexShader: `varying vec2 vUv;varying vec3 local;void main(){vUv=uv;local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `
          uniform float time;uniform vec3 tint;varying vec2 vUv;varying vec3 local;
          void main(){
            float feather=pow(max(0.,sin(vUv.x*3.141593)),2.);
            float endFade=smoothstep(0.,.24,vUv.y)*(1.-smoothstep(.68,1.,vUv.y));
            float drift=sin(local.x*3.1+local.y*1.7-time*.24)*sin(local.z*4.3-local.y*.8+time*.19);
            float dust=.65+.35*drift;
            gl_FragColor=vec4(tint,feather*endFade*dust*.055);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    shaft.position.set(24 + i * 3, 5, -56 - i);
    shaft.rotation.z = -0.24;
    group.add(shaft);
  }
  scene.add(group);
  return {
    group,
    update(value) {
      time.value = value;
    },
    setQuality(quality) {
      group.visible = quality !== 'low';
    },
  };
}

export function createPetals(scene) {
  const positions = new Float32Array(42 * 3);
  for (let i = 0; i < 42; i++) {
    positions.set([12 + ((i * 7.3) % 22), 1.8 + ((i * 0.83) % 5), -8 + ((i * 5.1) % 27)], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const time = { value: 0 };
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time;varying float phase;void main(){phase=position.x+position.z;vec3 p=position;p.x+=sin(time*.24+phase)*2.;p.z+=cos(time*.19+phase)*1.4;p.y=1.5+mod(position.y-time*.18+100.,5.);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(90./-v.z,1.,9.);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float time;varying float phase;void main(){vec2 p=gl_PointCoord-.5;float a=time*.4+phase;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;float d=length(q*vec2(2.1,3.4));float alpha=(1.-smoothstep(.65,1.,d))*.7;gl_FragColor=vec4(1.,.79,.83,alpha);}`,
    }),
  );
  points.name = 'drifting-pond-petals';
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += 4;
  scene.add(points);
  return {
    points,
    update(value) {
      time.value = value;
    },
    setQuality(quality) {
      points.visible = quality !== 'low';
    },
  };
}
