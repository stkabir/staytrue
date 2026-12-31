// El estudio: reflejos, sol, cielo y las luces fuera de foco del fondo.
import * as THREE from 'three';
import type { Escena } from './escena';
import { pick, rand } from './taller';

export const SUN = 3;

export function crearEstudio({ scene, renderer, LEFT, RIGHT }: Escena) {
  // Reflejos: un estudio con pantallas de luz en vez de un HDR descargado.
  {
    const studio = new THREE.Scene();
    studio.background = new THREE.Color('#0b0a10');
    const softbox = (w: number, h: number, x: number, y: number, z: number, color: string, k: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      studio.add(m);
    };
    softbox(7, 3, -4, 6, 4, '#fff4e0', 8);
    softbox(1.4, 8, 7, 1, 3, '#d9c6ff', 5);
    softbox(1.4, 8, -7, -1, 0, '#8ff0cd', 3);
    softbox(9, 1, 0, -6, 4, '#f4f1de', 1.5);
    // Dos franjas detrás de la cámara: su reflejo recorre la laca al inclinar la caja.
    softbox(0.2, 9, 1.3, 1, 6.5, '#fff6e6', 5);
    softbox(0.1, 9, 1.75, 1, 6.4, '#fff6e6', 4);
    const pmrem = new THREE.PMREMGenerator(renderer), baked = pmrem.fromScene(studio, 0.03);
    scene.environment = mirror(renderer, baked.texture);
    scene.environmentIntensity = 0.62;
    pmrem.dispose();
  }

  const sun = new THREE.DirectionalLight('#fff6e8', SUN);
  sun.position.set(-2.6, 3.6, 5.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.9, right: 1.9, top: 1.9, bottom: -1.9, near: 1, far: 12 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.015;
  const rim = new THREE.DirectionalLight('#b794f4', 0.7);
  rim.position.set(5, -1.5, 2.5);
  scene.add(sun, rim);

  // Cielo a pantalla completa, con grano para que el degradado no haga bandas.
  const air = (hex: string, k: number) => {
    const v = new THREE.Vector3(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
    return v.multiplyScalar(k / Math.max(v.x, v.y, v.z));
  };
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthWrite: false, toneMapped: false,
      uniforms: { uAspect: { value: 1 }, uWarm: { value: 0 }, uL: { value: air(LEFT.base, 0.37) }, uR: { value: air(RIGHT.base, 0.28) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: `
        varying vec2 vUv; uniform float uAspect, uWarm; uniform vec3 uL, uR;
        float glow(vec2 c, float r){ vec2 d = (vUv - c) * vec2(uAspect, 1.); return exp(-dot(d, d) / (r * r)); }
        void main(){
          vec3 c = vec3(.039, .035, .051);
          c += uL * glow(vec2(.92, 1.04), .66) * .66;
          c += uR * glow(vec2(.06, -.06), .62) * .55;
          c += vec3(.25, .09, .27) * glow(vec2(.5, .58), .50) * uWarm;
          float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          gl_FragColor = vec4(c + (n - .5) / 170., 1.);
        }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 10; // al último: solo pinta lo que la caja no tapa
  scene.add(sky);

  // Al fondo, dos series de luces fuera de foco, como las ve un lente abierto
  const bokeh = (() => {
    const pos: number[] = [], col: number[] = [], par: number[] = [], c = new THREE.Color();
    for (const [y0, z, sag, size, phase] of [[3.5, -5, 1.2, 0.17, 1.6], [3.1, -9, 1.5, 0.27, 4.1], [-2.6, -8, 1.3, 0.24, 0.4]]) {
      for (let x = -11; x < 11; x += rand(0.36, 0.44)) {
        const u = ((((x + phase) % 5.4) + 5.4) % 5.4) / 2.7 - 1;
        pos.push(x, y0 - sag * (1 - u * u) + rand(-0.04, 0.04), z);
        c.set(pick(['#ffbe4a', '#ffbe4a', '#ffbe4a', RIGHT.bulb, LEFT.bulb]));
        col.push(c.r, c.g, c.b);
        par.push(size * rand(0.8, 1.15), rand(0, 6.28));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aPar', new THREE.Float32BufferAttribute(par, 2));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
      uniforms: { uH: { value: 1 }, uT: { value: 0 }, uOn: { value: 0.4 }, uMask: { value: 0 }, uText: { value: new THREE.Vector4() } },
      vertexShader: `
        attribute vec3 aColor; attribute vec2 aPar; uniform float uH, uT, uOn, uMask; uniform vec4 uText; varying vec4 vC;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aPar.x * uH * .5 * projectionMatrix[1][1] / -mv.z;
          // Se apagan alrededor del mensaje para no quedar detrás del texto
          vec2 d = abs(gl_Position.xy / gl_Position.w - uText.xy) - uText.zw;
          float clear = mix(1., smoothstep(-.02, .24, max(d.x, d.y)), uMask);
          vC = vec4(aColor, clear * uOn * (.62 + .38 * sin(uT * .8 + aPar.y * 3.)));
        }`,
      fragmentShader: `
        varying vec4 vC;
        void main(){
          float r = length(gl_PointCoord - .5) * 2.;
          float a = (1. - smoothstep(.8, 1., r)) * (.72 + .28 * smoothstep(.4, .85, r));
          if (a < .01) discard;
          gl_FragColor = vec4(vC.rgb, a * vC.a * .6);
          #include <colorspace_fragment>
        }`,
    });
    const o = new THREE.Points(g, m);
    o.frustumCulled = false;
    o.renderOrder = -5;
    scene.add(o);
    return m.uniforms;
  })();

  return { sun, rim, sky: sky.material.uniforms, bokeh };
}

// Three lee los reflejos con una fórmula larga, tres veces por pixel: era casi la
// mitad de cada cuadro. Aquí se pasan una sola vez a un cubo con sus niveles
// borrosos, que la tarjeta lee directo, y se ve igual.
function mirror(renderer: THREE.WebGLRenderer, from: THREE.Texture) {
  const SIZE = 256, LAST = 5, tall = (from.image as { height: number }).height; // el nivel 5 es lo más áspero
  const cube = new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: false, depthBuffer: false });
  const levels = Math.log2(SIZE) + 1, eye = new THREE.Camera(), set = new THREE.Scene();
  cube.texture.mipmaps = Array.from({ length: levels }, () => ({})) as never;
  const paint = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    defines: { ENVMAP_TYPE_CUBE_UV: 1, CUBEUV_TEXEL_WIDTH: (1 / (3 * Math.max(tall / 4, 112))).toString(), CUBEUV_TEXEL_HEIGHT: (1 / tall).toString(), CUBEUV_MAX_MIP: (Math.log2(tall) - 2).toFixed(1) },
    uniforms: { uEnv: { value: from }, uFace: { value: 0 }, uRough: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      varying vec2 vP; uniform sampler2D uEnv; uniform int uFace; uniform float uRough;
      #include <cube_uv_reflection_fragment>
      void main(){
        vec3 d = uFace == 0 ? vec3(1., -vP.y, -vP.x) : uFace == 1 ? vec3(-1., -vP.y, vP.x) : uFace == 2 ? vec3(vP.x, 1., vP.y)
               : uFace == 3 ? vec3(vP.x, -1., -vP.y) : uFace == 4 ? vec3(vP.x, -vP.y, 1.) : vec3(-vP.x, -vP.y, -1.);
        gl_FragColor = vec4(textureCubeUV(uEnv, normalize(d), uRough).rgb, 1.);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint);
  quad.frustumCulled = false;
  set.add(quad);
  for (let level = 0; level < levels; level++) {
    paint.uniforms.uRough.value = Math.min(1, (level / LAST) ** 2);
    const side = SIZE >> level;
    cube.viewport.set(0, 0, side, side);
    cube.scissor.set(0, 0, side, side);
    for (let face = 0; face < 6; face++) {
      paint.uniforms.uFace.value = face;
      renderer.setRenderTarget(cube, face, level);
      renderer.render(set, eye);
    }
  }
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  paint.dispose();
  const chunk = THREE.ShaderChunk as Record<string, string>;
  chunk.envmap_common_pars_fragment = chunk.envmap_common_pars_fragment.replace('uniform sampler2D envMap', 'uniform samplerCube envMap');
  chunk.cube_uv_reflection_fragment = `
    #ifdef ENVMAP_TYPE_CUBE_UV
      vec4 textureCubeUV(samplerCube envMap, vec3 dir, float roughness) { return vec4(textureLod(envMap, dir, sqrt(roughness) * ${LAST}.).rgb, 1.); }
    #endif`;
  cube.texture.mapping = THREE.CubeUVReflectionMapping;
  Object.assign(cube.texture.image, { height: SIZE * 8 }); // three pide la altura para nombrar el programa
  return cube.texture;
}
