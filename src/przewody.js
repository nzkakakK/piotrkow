import { T, U } from './core.js';

// WebGL rysuje linię o szerokości co najmniej jednego piksela. Przy większej
// odległości odtwarzamy pokrycie piksela przez przewód za pomocą przezroczystości.
export function przewody(kolor) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { barwa: { value: new T.Color(kolor) }, mgla: U.uFog },
    vertexShader: `
      varying vec3 widok;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        widok = p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 widok;
      uniform vec3 barwa;
      uniform vec2 mgla;
      void main() {
        float d = length(widok);
        float krycie = 18. / max(18., d);
        krycie *= 1. - smoothstep(170., 320., d);
        krycie *= mix(1., exp(-max(0., d-25.) * mgla.x), mgla.y);
        gl_FragColor = vec4(barwa, krycie);
        #include <colorspace_fragment>
      }`
  });
}
