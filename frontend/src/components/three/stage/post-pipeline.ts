import {
  AdditiveBlending,
  BufferGeometry,
  type Camera,
  Float32BufferAttribute,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NoBlending,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three"
import { sceneTime } from "../materials/time"
import { BLUR_FRAGMENT, BRIGHT_FRAGMENT, COMPOSITE_FRAGMENT, POST_VERTEX } from "../shaders/post"

const LEVELS = 5

function pass(fragmentShader: string, uniforms: ShaderMaterial["uniforms"]): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: POST_VERTEX,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
  })
}

function triangle(): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  geometry.setAttribute("uv", new Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
  return geometry
}

export class PostPipeline {
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly quad = new Mesh(triangle())
  private readonly stage = new Scene().add(this.quad)
  private readonly target: WebGLRenderTarget
  private readonly mips: WebGLRenderTarget[]
  private readonly bright = pass(BRIGHT_FRAGMENT, {
    uMap: { value: null },
    uThreshold: { value: 0.86 },
  })
  private readonly blur = pass(BLUR_FRAGMENT, {
    uMap: { value: null },
    uTexel: { value: new Vector2() },
    uSpread: { value: 1 },
    uGain: { value: 1 },
  })
  private readonly composite = pass(COMPOSITE_FRAGMENT, {
    uScene: { value: null },
    uBloom: { value: null },
    uResolution: { value: new Vector2(1, 1) },
    uTime: sceneTime,
    uBloomStrength: { value: 0.8 },
    uVignette: { value: 0.34 },
    uGrain: { value: 0.03 },
    uFringe: { value: 0 },
  })

  constructor(float: boolean, light: boolean) {
    const look = this.composite.uniforms
    if (look.uBloomStrength) look.uBloomStrength.value = light ? 0 : 0.5
    if (look.uVignette) look.uVignette.value = light ? 0 : 0.28
    if (look.uGrain) look.uGrain.value = light ? 0.01 : 0.02
    if (this.bright.uniforms.uThreshold) this.bright.uniforms.uThreshold.value = 0.9
    const type = float ? HalfFloatType : UnsignedByteType
    this.target = new WebGLRenderTarget(2, 2, { samples: 4, type })
    this.mips = Array.from(
      { length: LEVELS },
      () =>
        new WebGLRenderTarget(2, 2, {
          type,
          depthBuffer: false,
          minFilter: LinearFilter,
          magFilter: LinearFilter,
        }),
    )
    this.quad.frustumCulled = false
  }

  resize(width: number, height: number): void {
    const w = Math.max(2, Math.round(width))
    const h = Math.max(2, Math.round(height))
    this.target.setSize(w, h)
    this.composite.uniforms.uResolution?.value.set(w, h)
    this.mips.forEach((mip, level) => {
      const scale = 2 ** (level + 1)
      mip.setSize(Math.max(2, Math.round(w / scale)), Math.max(2, Math.round(h / scale)))
    })
  }

  private draw(gl: WebGLRenderer, material: ShaderMaterial, to: WebGLRenderTarget | null): void {
    this.quad.material = material
    gl.setRenderTarget(to)
    gl.render(this.stage, this.camera)
  }

  private blurInto(
    gl: WebGLRenderer,
    from: WebGLRenderTarget,
    to: WebGLRenderTarget,
    spread: number,
    add: boolean,
  ): void {
    const uniforms = this.blur.uniforms
    if (uniforms.uMap !== undefined) uniforms.uMap.value = from.texture
    uniforms.uTexel?.value.set(1 / from.width, 1 / from.height)
    if (uniforms.uSpread !== undefined) uniforms.uSpread.value = spread
    if (uniforms.uGain !== undefined) uniforms.uGain.value = add ? 0.75 : 1
    this.blur.blending = add ? AdditiveBlending : NoBlending
    this.draw(gl, this.blur, to)
  }

  render(gl: WebGLRenderer, scene: Scene, camera: Camera): void {
    const first = this.mips[0]
    if (first === undefined) return
    const clear = gl.autoClear
    gl.autoClear = true
    gl.setRenderTarget(this.target)
    gl.render(scene, camera)
    if (this.bright.uniforms.uMap !== undefined)
      this.bright.uniforms.uMap.value = this.target.texture
    this.draw(gl, this.bright, first)
    for (let level = 1; level < LEVELS; level += 1) {
      const from = this.mips[level - 1]
      const to = this.mips[level]
      if (from !== undefined && to !== undefined) this.blurInto(gl, from, to, 1, false)
    }
    gl.autoClear = false
    for (let level = LEVELS - 1; level > 0; level -= 1) {
      const from = this.mips[level]
      const to = this.mips[level - 1]
      if (from !== undefined && to !== undefined) this.blurInto(gl, from, to, 0.75, true)
    }
    gl.autoClear = true
    const uniforms = this.composite.uniforms
    if (uniforms.uScene !== undefined) uniforms.uScene.value = this.target.texture
    if (uniforms.uBloom !== undefined) uniforms.uBloom.value = first.texture
    this.draw(gl, this.composite, null)
    gl.autoClear = clear
  }

  dispose(): void {
    this.target.dispose()
    for (const mip of this.mips) mip.dispose()
    this.bright.dispose()
    this.blur.dispose()
    this.composite.dispose()
    this.quad.geometry.dispose()
  }
}
