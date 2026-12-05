export const PATTERNS = `
struct Finish {
  vec3 base;
  vec3 n;
  float rough;
  float metal;
  float ao;
};

vec3 tilt(vec3 n, vec3 gradient, float strength) {
  return normalize(n - strength * (gradient - dot(gradient, n) * n));
}

vec3 noiseSlope(vec3 q, float h) {
  vec3 e = vec3(0.35, 0.0, 0.0);
  return vec3(valueNoise(q + e.xyy) - h, valueNoise(q + e.yxy) - h, valueNoise(q + e.yyx) - h) / e.x;
}

void faceBasis(out vec3 ux, out vec3 uy) {
  vec3 a = abs(vFacing);
  if (a.y >= a.x && a.y >= a.z) {
    ux = vec3(1.0, 0.0, 0.0);
    uy = vec3(0.0, 0.0, 1.0);
  } else if (a.x >= a.z) {
    ux = vec3(0.0, 0.0, 1.0);
    uy = vec3(0.0, 1.0, 0.0);
  } else {
    ux = vec3(1.0, 0.0, 0.0);
    uy = vec3(0.0, 1.0, 0.0);
  }
}

void paintFinish(inout Finish look, float edge) {
  vec3 q = vLocal * 110.0;
  float peel = valueNoise(q);
  float fade = detailFade(vLocal, 110.0);
  look.n = tilt(look.n, noiseSlope(q, peel), 0.045 * fade);
  float cloud = fbm(vLocal * 2.6 + 4.0);
  look.base *= 0.94 + 0.09 * cloud;
  float wear = edge * smoothstep(0.35, 0.8, valueNoise(vLocal * 26.0) + edge * 0.35);
  look.base = mix(look.base, vec3(0.62, 0.63, 0.66), wear * 0.5);
  look.metal = mix(look.metal, 0.9, wear * 0.6);
  look.rough = mix(look.rough + (cloud - 0.5) * 0.08, 0.34, wear);
}

void castFinish(inout Finish look) {
  vec3 q = vLocal * 150.0;
  float grain = valueNoise(q) * 0.6 + valueNoise(q * 0.37 + 5.0) * 0.4;
  float fade = detailFade(vLocal, 150.0);
  look.n = tilt(look.n, noiseSlope(q, valueNoise(q)), 0.16 * fade);
  float cloud = fbm(vLocal * 3.2 + 9.0);
  look.base *= 0.82 + 0.2 * grain * fade + 0.1 * cloud;
  look.rough = clamp(look.rough + (grain - 0.5) * 0.2, 0.3, 0.95);
}

void brushedFinish(inout Finish look, float edge) {
  float frequency = 420.0 * uScale;
  float along = dot(vLocal, uAxis);
  vec3 q = vLocal * 2.5 + uAxis * along * frequency;
  float fine = valueNoise(q) * 0.65 + valueNoise(q * 2.7 + 3.1) * 0.35;
  float fade = detailFade(vLocal, frequency);
  float coarse = valueNoise(vLocal * 2.5 + uAxis * along * frequency * 0.09);
  float wide = detailFade(vLocal, frequency * 0.09);
  float slope = (valueNoise(q + uAxis * 0.35) - valueNoise(q)) / 0.35;
  look.n = tilt(look.n, uAxis * slope, 0.07 * fade);
  look.base *= 1.0 + (fine - 0.5) * 0.22 * fade + (coarse - 0.5) * 0.12 * wide;
  look.rough = clamp(look.rough + (fine - 0.5) * 0.14 * fade + (coarse - 0.5) * 0.08 * wide - edge * 0.08, 0.08, 1.0);
  look.base += edge * 0.08;
}

void milledFinish(inout Finish look, float edge) {
  vec3 ux;
  vec3 uy;
  faceBasis(ux, uy);
  vec2 q = vec2(dot(vLocal, ux), dot(vLocal, uy)) * uScale;
  float radius = 0.11;
  float lane = radius * 1.35;
  float dy = mod(q.y, lane) - lane * 0.5;
  float feed = 0.0042;
  float chord = sqrt(max(radius * radius - dy * dy, 0.0001));
  float sweep = (q.x - chord) / feed;
  float phase = fract(sweep);
  float mark = abs(phase - 0.5) * 2.0;
  float fade = detailFade(vLocal, uScale / feed);
  float slope = sign(phase - 0.5);
  look.n = tilt(look.n, (ux + uy * dy / chord) * slope, 0.085 * fade);
  float seam = smoothstep(0.012, 0.0, abs(abs(dy) - lane * 0.5));
  float tone = valueNoise(vec3(floor(sweep * 0.08), floor(q.y / lane), 3.0));
  look.base *= mix(1.0, 0.93 + 0.1 * mark, fade) * (0.95 + 0.07 * tone) * (1.0 - seam * 0.1);
  look.rough = clamp(look.rough + (mark - 0.5) * 0.1 * fade - edge * 0.06, 0.06, 1.0);
  look.base += edge * 0.1;
}

void ribFinish(inout Finish look) {
  float s = dot(vLocal, uAxis) * uScale;
  float phase = fract(s);
  float fold = abs(phase - 0.5) * 2.0;
  float soft = fold * fold * (3.0 - 2.0 * fold);
  float slope = 6.0 * fold * (1.0 - fold) * sign(phase - 0.5);
  float fade = detailFade(vLocal, uScale);
  look.n = tilt(look.n, uAxis * slope, 0.55 * fade);
  look.ao = mix(1.0, mix(0.4, 1.0, soft), fade);
  look.base *= mix(0.85, mix(0.6, 1.08, soft), fade);
  look.rough = mix(0.9, look.rough, soft);
}

void slotFinish(inout Finish look) {
  float top = step(0.7, vFacing.y);
  float s = abs(fract(vLocal.z * uScale + 0.5) - 0.5);
  float width = 0.11;
  float aa = fwidth(vLocal.z * uScale) * 1.2;
  float slot = (1.0 - smoothstep(width - aa, width + aa, s)) * top;
  float lip = smoothstep(width + 0.07, width, s) * (1.0 - slot) * top;
  float streak = valueNoise(vec3(vLocal.x * 260.0, vLocal.y * 4.0, vLocal.z * 4.0));
  look.base *= 0.88 + 0.2 * streak * detailFade(vLocal, 260.0);
  look.base = mix(look.base, vec3(0.012), slot);
  look.base += lip * 0.07;
  look.rough = mix(look.rough + (streak - 0.5) * 0.12, 0.95, slot);
  look.metal = mix(look.metal, 0.0, slot);
  look.ao = mix(1.0, 0.25, slot);
}

void coatFinish(inout Finish look, float edge) {
  float along = dot(vLocal, uAxis) * uScale;
  float film = valueNoise(vLocal * 9.0) * 0.3 + along;
  vec3 coat = mix(uAccent, uAccent * vec3(1.12, 0.78, 0.62), smoothstep(0.45, 1.2, film) * 0.55);
  look.base = mix(coat, vec3(0.74, 0.75, 0.78), edge * 0.75);
  float grind = valueNoise(vec3(vLocal.x * 5.0, vLocal.y * 600.0, vLocal.z * 5.0));
  look.rough = clamp(look.rough + (grind - 0.5) * 0.1 * detailFade(vLocal, 600.0), 0.08, 1.0);
}

float knurlHeight(float turn, float rise) {
  float a = abs(fract(turn + rise) - 0.5);
  float b = abs(fract(turn - rise) - 0.5);
  return smoothstep(0.0, 0.32, min(a, b));
}

void knurlFinish(inout Finish look) {
  vec3 radial = vLocal - uAxis * dot(vLocal, uAxis);
  float reach = max(length(radial), 0.0001);
  vec3 around = cross(uAxis, radial / reach);
  float turn = atan(dot(radial, vec3(0.0, 0.0, 1.0)), dot(radial, vec3(1.0, 0.0, 0.0))) / 6.28318 * uScale;
  float climb = uScale * 0.16 / reach;
  float rise = dot(vLocal, uAxis) * climb;
  float diamond = knurlHeight(turn, rise);
  float e = 0.06;
  float dTurn = (knurlHeight(turn + e, rise) - diamond) / e;
  float dRise = (knurlHeight(turn, rise + e) - diamond) / e;
  float fade = detailFade(vLocal, climb);
  look.n = tilt(look.n, around * dTurn + uAxis * dRise, 0.3 * fade);
  look.base *= mix(0.8, mix(0.45, 1.05, diamond), fade);
  look.ao = mix(1.0, mix(0.5, 1.0, diamond), fade);
}

void rubberFinish(inout Finish look) {
  vec3 q = vLocal * 190.0;
  float grain = valueNoise(q);
  look.n = tilt(look.n, noiseSlope(q, grain), 0.07 * detailFade(vLocal, 190.0));
  look.base *= 0.86 + 0.24 * fbm(vLocal * 5.0);
  look.rough = clamp(look.rough + (grain - 0.5) * 0.1, 0.5, 1.0);
}

void scaleFinish(inout Finish look, float edge) {
  brushedFinish(look, edge);
  float s = dot(vLocal, uAxis) * uScale;
  float index = floor(s + 0.5);
  float line = abs(s - index);
  float aa = fwidth(s);
  float tick = 1.0 - smoothstep(0.07, 0.07 + aa * 1.5, line);
  float tall = mod(index, 10.0) < 0.5 ? 0.0 : mod(index, 5.0) < 0.5 ? 0.02 : 0.04;
  float across = step(tall, vLocal.y) * step(0.7, abs(vFacing.z));
  float mark = tick * across * (1.0 - smoothstep(0.35, 0.7, aa));
  look.base = mix(look.base, vec3(0.02), mark * 0.9);
  look.rough = mix(look.rough, 0.8, mark);
  look.metal = mix(look.metal, 0.0, mark);
}
`
