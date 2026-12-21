import * as THREE from 'three';
export function createWater(scene) {
  const uniforms = { time: { value: 0 }, waterColor: { value: new THREE.Color('#39cbd6') } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `varying vec3 vWorld; varying vec3 vNormal; uniform float time; void main(){vec3 p=position; p.z+=sin(p.x*.22+time)*.07+cos(p.y*.27+time*.8)*.06;vec4 world=modelMatrix*vec4(p,1.);vWorld=world.xyz;vNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*world;}`,
    fragmentShader: `varying vec3 vWorld;varying vec3 vNormal;uniform float time;uniform vec3 waterColor;void main(){vec2 p=vWorld.xz;float wave=sin(p.x*1.3+time*1.2+sin(p.y*.8))*sin(p.y*1.7-time*.7);float shine=pow(max(0.,wave),14.);float fres=pow(1.-abs(dot(normalize(cameraPosition-vWorld),vec3(0,1,0))),3.);vec3 c=mix(waterColor,vec3(.77,.96,.95),fres*.55);c+=shine*.34;float ribbon=smoothstep(.975,1.,sin(p.x*.6+p.y*.7+sin(p.y*.6-time)));c+=ribbon*.15;gl_FragColor=vec4(c,.89);}`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 70, 70), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.65;
  scene.add(mesh);
  return {
    update(t) {
      uniforms.time.value = t;
    },
    mesh,
  };
}
