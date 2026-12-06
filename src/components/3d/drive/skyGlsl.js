// GLSL shared by the sky dome and the ocean so the sea reflects exactly the sky you see.
export const SKY_UNIFORMS_GLSL = /* glsl */ `
  uniform vec3 uTop, uMid, uHorizon, uFog, uSunColor, uCloudLit, uCloudShade, uSunDir, uMoonDir;
  uniform float uSunGlow, uNight, uMix, uDim, uTime, uCloud;
`;

export const SKY_FN_GLSL = /* glsl */ `
  vec3 skyBase(vec3 d) {
    float h = d.y;
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.2, h));
    col = mix(col, uTop, smoothstep(0.16, 0.8, h));
    col = mix(col, uHorizon * 0.8, smoothstep(0.0, -0.25, h));
    float s = max(dot(d, normalize(uSunDir)), 0.0);
    float sm = 1.0 - uMix * 0.95;
    col += uSunColor * sm * sm * (pow(s, 3.0) * 0.1 + pow(s, 22.0) * 0.24 + pow(s, 120.0) * 0.5 + pow(s, 900.0) * 1.6 + pow(s, 6000.0) * 40.0) * uSunGlow;
    float m = max(dot(d, normalize(uMoonDir)), 0.0);
    col += vec3(0.62, 0.74, 1.0) * (pow(m, 30.0) * 0.05 + pow(m, 260.0) * 0.22 + pow(m, 3000.0) * 9.0) * uNight;
    col *= uDim;
    return mix(col, uFog, uMix);
  }
`;
