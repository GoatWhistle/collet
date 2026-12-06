import {
  BufferGeometry,
  Color,
  DepthTexture,
  type PerspectiveCamera,
  type Camera,
  Float32BufferAttribute,
  Mesh,
  NoBlending,
  OrthographicCamera,
  type Scene,
  ShaderMaterial,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three"

const VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

const BLUR = `
uniform sampler2D uMap;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec4 sum = texture2D(uMap, vUv) * 0.2270270270;
  sum += texture2D(uMap, vUv + uStep * 1.3846153846) * 0.3162162162;
  sum += texture2D(uMap, vUv - uStep * 1.3846153846) * 0.3162162162;
  sum += texture2D(uMap, vUv + uStep * 3.2307692308) * 0.0702702703;
  sum += texture2D(uMap, vUv - uStep * 3.2307692308) * 0.0702702703;
  gl_FragColor = sum;
}`

const MIX = `
uniform sampler2D uSharp;
uniform sampler2D uSoft;
uniform sampler2D uDepth;
uniform float uAmount;
uniform float uFocusAmount;
uniform float uFocus;
uniform float uRange;
uniform float uNear;
uniform float uFar;
uniform vec3 uVeil;
uniform float uVeilAmount;
varying vec2 vUv;
void main() {
  vec4 sharp = texture2D(uSharp, vUv);
  vec4 soft = texture2D(uSoft, vUv);
  float depth = texture2D(uDepth, vUv).x;
  float viewZ = (uNear * uFar) / ((uFar - uNear) * depth - uFar);
  float coc = smoothstep(0.0, uRange, abs(-viewZ - uFocus) - uRange * 0.18);
  float amount = max(uAmount, uFocusAmount * coc);
  vec4 color = mix(sharp, soft, amount);
  color.rgb = mix(color.rgb, uVeil, uVeilAmount * amount);
  gl_FragColor = color;
}`

function triangle(): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  geometry.setAttribute("uv", new Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
  return geometry
}

const pass = (fragmentShader: string, uniforms: ShaderMaterial["uniforms"]) =>
  new ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending })

export class BlurPipeline {
  private readonly ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly quad = new Mesh(triangle())
  private readonly sharp = new WebGLRenderTarget(2, 2, { samples: 4, depthTexture: new DepthTexture(2, 2) })
  private readonly chain = Array.from({ length: 4 }, () => new WebGLRenderTarget(2, 2))
  private readonly blur = pass(BLUR, { uMap: { value: null }, uStep: { value: new Vector2() } })
  private readonly mix = pass(MIX, {
    uSharp: { value: null },
    uSoft: { value: null },
    uAmount: { value: 0 },
    uDepth: { value: null },
    uFocusAmount: { value: 0 },
    uFocus: { value: 2 },
    uRange: { value: 0.6 },
    uNear: { value: 0.05 },
    uFar: { value: 120 },
    uVeil: { value: new Color() },
    uVeilAmount: { value: 0.32 },
  })
  private width = 2
  private height = 2

  constructor() {
    this.quad.frustumCulled = false
  }

  veil(color: Color): void {
    ;(this.mix.uniforms.uVeil!.value as Color).copy(color)
  }

  resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return
    this.width = width
    this.height = height
    this.sharp.setSize(width, height)
    this.chain[0]!.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1))
    this.chain[1]!.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1))
    this.chain[2]!.setSize(Math.max(1, width >> 2), Math.max(1, height >> 2))
    this.chain[3]!.setSize(Math.max(1, width >> 2), Math.max(1, height >> 2))
  }

  private draw(gl: WebGLRenderer, material: ShaderMaterial, target: WebGLRenderTarget | null): void {
    this.quad.material = material
    gl.setRenderTarget(target)
    gl.render(this.quad, this.ortho)
  }

  private run(gl: WebGLRenderer, from: WebGLRenderTarget, to: WebGLRenderTarget, x: number, y: number): void {
    this.blur.uniforms.uMap!.value = from.texture
    ;(this.blur.uniforms.uStep!.value as Vector2).set(x / from.width, y / from.height)
    this.draw(gl, this.blur, to)
  }

  render(gl: WebGLRenderer, scene: Scene, camera: Camera, amount: number, spread: number, focus = 0, distance = 2, range = 0.6, veil = 0.32): void {
    const u = this.mix.uniforms
    u.uVeilAmount!.value = veil
    const lens = camera as PerspectiveCamera
    u.uDepth!.value = this.sharp.depthTexture
    u.uFocusAmount!.value = focus
    u.uFocus!.value = distance
    u.uRange!.value = range
    u.uNear!.value = lens.near
    u.uFar!.value = lens.far
    gl.setRenderTarget(this.sharp)
    gl.clear()
    gl.render(scene, camera)
    const [a, b, c, d] = this.chain as [WebGLRenderTarget, WebGLRenderTarget, WebGLRenderTarget, WebGLRenderTarget]
    this.run(gl, this.sharp, a, spread, 0)
    this.run(gl, a, b, 0, spread)
    this.run(gl, b, c, spread * 1.6, 0)
    this.run(gl, c, d, 0, spread * 1.6)
    this.run(gl, d, c, spread * 2.4, 0)
    this.run(gl, c, d, 0, spread * 2.4)
    this.mix.uniforms.uSharp!.value = this.sharp.texture
    this.mix.uniforms.uSoft!.value = d.texture
    this.mix.uniforms.uAmount!.value = Math.min(1, amount * 1.15)
    this.draw(gl, this.mix, null)
  }

  dispose(): void {
    this.sharp.dispose()
    for (const target of this.chain) target.dispose()
    this.blur.dispose()
    this.mix.dispose()
    this.quad.geometry.dispose()
  }
}
