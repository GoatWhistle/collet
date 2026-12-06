import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useMemo, useRef } from "react"
import {
  BoxGeometry,
  type BufferGeometry,
  type Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Euler,
  type Group,
  type InstancedMesh,
  type Mesh,
  MeshBasicMaterial,
  Object3D,
  type PerspectiveCamera,
  Quaternion,
  ShaderMaterial,
  TorusGeometry,
  Vector3,
} from "three"
import type { MaterialKit } from "@/components/three/materials/kit"
import { scenePalette } from "@/components/three/materials/palette"
import { Assembly } from "@/components/three/models/assembly"
import { spindleParts } from "@/components/three/models/mill/spindle"
import { Block, Turned } from "@/components/three/models/primitives"
import { director } from "./director"
import { Rng } from "./rng"
import { glowMaterial } from "./shaders"
import { SHOWCASE_LAYER } from "./showcase"

const W = 1920
const H = 1080
const AT: readonly [number, number] = [470, 720]
const DEPTH = 3.4
const SIZE = 0.45
const R = 0.07
const FLUTE = 0.95
const SHANK = 0.34
const TIP = R / Math.tan((59 * Math.PI) / 180)
const SPINDLE = 2.7
const SPARKS = 48
const CHIPS = 26
const RINGS = 3

const NUT = [
  [0, -0.446],
  [0.04, -0.446],
  [0.042, -0.452],
  [0.042, -0.48],
  [0.032, -0.494],
  [0, -0.494],
] as const

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const ease = (x: number) => 1 - (1 - clamp(x)) ** 3

function flutedBody(): BufferGeometry {
  const geometry = new CylinderGeometry(R, R, FLUTE, 128, 220, true)
  const position = geometry.getAttribute("position")
  const v = new Vector3()
  for (let i = 0; i < position.count; i += 1) {
    v.fromBufferAttribute(position, i)
    const angle = Math.atan2(v.z, v.x)
    const phase = angle - (v.y / FLUTE) * Math.PI * 3.6
    const groove = Math.max(0, Math.cos(2 * phase)) ** 2.2
    const margin = Math.max(0, Math.cos(2 * phase + 1.3)) ** 24 * 0.04
    const r = R * (1 - 0.46 * groove + margin)
    position.setXYZ(i, Math.cos(angle) * r, v.y, Math.sin(angle) * r)
  }
  geometry.computeVertexNormals()
  return geometry
}

function metalHeat(base: Color, warm: Color, hot: Color, top: number, span: number): ShaderMaterial {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      uBase: { value: base },
      uWarm: { value: warm },
      uHot: { value: hot },
      uHeat: { value: 0 },
      uTop: { value: top },
      uSpan: { value: span },
    },
    vertexShader: `
varying vec3 vNormal;
varying vec3 vView;
varying float vY;
void main() {
  vY = position.y;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}`,
    fragmentShader: `
uniform vec3 uBase;
uniform vec3 uWarm;
uniform vec3 uHot;
uniform float uHeat;
uniform float uTop;
uniform float uSpan;
varying vec3 vNormal;
varying vec3 vView;
varying float vY;
void main() {
  vec3 n = normalize(vNormal);
  if (dot(n, vView) < 0.0) n = -n;
  vec3 key = normalize(vec3(0.5, 0.8, 0.6));
  vec3 fill = normalize(vec3(-0.7, 0.2, 0.4));
  float d = max(dot(n, key), 0.0);
  float f = max(dot(n, fill), 0.0) * 0.35;
  vec3 h = normalize(key + vView);
  float spec = pow(max(dot(n, h), 0.0), 80.0) * 1.1 + pow(max(dot(n, h), 0.0), 12.0) * 0.18;
  float rim = pow(1.0 - max(dot(n, vView), 0.0), 2.5) * 0.45;
  float env = mix(0.55, 1.15, n.y * 0.5 + 0.5);
  vec3 color = uBase * (0.18 + 0.62 * d + f) * env + vec3(spec) + vec3(0.75, 0.85, 1.0) * rim * 0.5;
  float along = clamp((uTop - vY) / uSpan, 0.0, 1.0);
  float heat = clamp(uHeat * (along * 1.7 - 0.35), 0.0, 1.0);
  vec3 straw = mix(uBase, uWarm * 1.1, 0.55);
  vec3 tone = mix(straw, uWarm, smoothstep(0.15, 0.55, heat));
  tone = mix(tone, uHot * 1.35, smoothstep(0.55, 0.85, heat));
  tone = mix(tone, vec3(1.0, 0.92, 0.75), smoothstep(0.9, 1.0, heat));
  color = mix(color, tone * (0.85 + 0.6 * heat) + spec * 0.35, smoothstep(0.02, 0.5, heat));
  gl_FragColor = vec4(pow(max(color, vec3(0.0)), vec3(1.0 / 2.2)), 1.0);
}`,
  })
}

export function Drill({ kit }: { readonly kit: MaterialKit }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const root = useRef<Group>(null)
  const rig = useRef<Group>(null)
  const plunge = useRef<Group>(null)
  const shake = useRef<Group>(null)
  const spin = useRef<Group>(null)
  const ghost = useRef<Group>(null)
  const glow = useRef<Mesh>(null)
  const sparks = useRef<InstancedMesh>(null)
  const chips = useRef<InstancedMesh>(null)
  const rings = useRef<(Mesh | null)[]>([])
  const temp = useMemo(() => ({ e: new Euler(), o: new Object3D(), q: new Quaternion() }), [])
  const looks = useMemo(() => {
    const palette = scenePalette()
    const base = palette.steel.clone().lerp(palette.aluminum, 0.4)
    const rng = new Rng(23)
    const ringColor = palette.warning.clone().convertLinearToSRGB()
    return {
      body: flutedBody(),
      tip: new ConeGeometry(R * 0.995, TIP, 128, 1, true),
      shank: new CylinderGeometry(R * 0.98, R * 0.98, SHANK, 64),
      heat: metalHeat(base, palette.warning.clone(), palette.danger.clone(), FLUTE / 2, FLUTE + TIP),
      heatTip: metalHeat(base, palette.warning.clone(), palette.danger.clone(), 10, 1),
      cold: metalHeat(base, palette.warning.clone(), palette.danger.clone(), -10, 1),
      ghost: new MeshBasicMaterial({ color: base.clone().convertLinearToSRGB(), transparent: true, opacity: 0.18, depthWrite: false }),
      glow: glowMaterial(palette.spark.clone(), true),
      spark: new MeshBasicMaterial({ color: palette.spark.clone().convertLinearToSRGB() }),
      sparkShape: new BoxGeometry(0.006, 0.006, 0.05),
      chipShape: new TorusGeometry(0.022, 0.0045, 5, 14, Math.PI * 1.5),
      chip: new MeshBasicMaterial({ color: palette.warning.clone().lerp(palette.steel, 0.45).convertLinearToSRGB() }),
      ring: Array.from({ length: RINGS }, () => new MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0, depthWrite: false })),
      ringShape: new TorusGeometry(0.2, 0.0035, 6, 96),
      hole: new MeshBasicMaterial({ color: palette.graphite.clone().convertLinearToSRGB() }),
      sparkSeeds: Array.from({ length: SPARKS }, () => ({ angle: rng.next() * Math.PI * 2, speed: 0.7 + rng.next(), lift: 0.4 + rng.next() * 0.8, phase: rng.next() })),
      chipSeeds: Array.from({ length: CHIPS }, () => ({ angle: rng.next() * Math.PI * 2, speed: 0.35 + rng.next() * 0.4, phase: rng.next(), spin: 2 + rng.next() * 4 })),
    }
  }, [])

  useLayoutEffect(() => {
    root.current?.traverse((child) => child.layers.set(SHOWCASE_LAYER))
  })

  useFrame((state) => {
    const group = root.current
    if (!group || !rig.current) return
    const v = 1 - (1 - clamp(director.now.values.drill)) ** 0.25
    group.visible = v > 0.001
    if (!group.visible) return
    group.position.copy(camera.position)
    group.quaternion.copy(camera.quaternion)
    const half = DEPTH * Math.tan((camera.fov * Math.PI) / 360)
    rig.current.position.set(((AT[0] / W) * 2 - 1) * half * (W / H), (1 - (AT[1] / H) * 2) * half, -DEPTH)
    const appear = ease(v / 0.12)
    temp.e.set(0.32, -0.62, 0.04)
    rig.current.quaternion.setFromEuler(temp.e)
    rig.current.scale.setScalar(Math.max(SIZE * appear, 1e-4))
    const t = state.clock.elapsedTime
    const drop = ease((v - 0.04) / 0.26)
    if (plunge.current) plunge.current.position.y = (1 - drop) * 0.75 - drop * 0.08
    const grow = clamp((v - 0.28) / 0.6)
    const amp = 0.0015 + 0.011 * grow * (0.75 + 0.25 * Math.sin(t * 1.7))
    const sx = amp * (Math.sin(t * 91) + 0.6 * Math.sin(t * 157 + 1))
    const sz = amp * (Math.sin(t * 79 + 3) + 0.5 * Math.sin(t * 143))
    if (shake.current) shake.current.position.set(sx, amp * 0.3 * Math.sin(t * 113), sz)
    if (spin.current) spin.current.rotation.y = -t * (8 + 22 * drop)
    if (ghost.current) {
      ghost.current.position.set(-sx * 2.2, 0, -sz * 2.2)
      ghost.current.visible = grow > 0.2
      ghost.current.rotation.y = spin.current?.rotation.y ?? 0
    }
    const heat = grow * (0.92 + 0.08 * Math.sin(t * 2.3))
    looks.heat.uniforms.uHeat!.value = heat
    looks.heatTip.uniforms.uHeat!.value = heat
    const contact = drop > 0.97 ? 1 : 0
    looks.glow.uniforms.uStrength!.value = contact * (0.35 + 0.65 * grow) * (0.75 + 0.25 * Math.sin(t * 19) * Math.sin(t * 6))
    if (glow.current?.parent) {
      glow.current.parent.getWorldQuaternion(temp.q).invert()
      glow.current.quaternion.copy(temp.q).multiply(camera.quaternion)
    }
    const flying = contact * (0.25 + 0.75 * grow)
    const sparkMesh = sparks.current
    if (sparkMesh) {
      looks.sparkSeeds.forEach((s, i) => {
        const life = (t * s.speed * 1.1 + s.phase) % 1
        const on = flying > 0.05 && life < 0.6 && s.phase < flying + 0.2
        const dist = life * 0.5 * s.speed
        temp.o.position.set(Math.cos(s.angle) * dist, life * s.lift * 0.5 - life * life * 0.7, Math.sin(s.angle) * dist)
        temp.o.lookAt(Math.cos(s.angle) * 2, s.lift - life * 2, Math.sin(s.angle) * 2)
        temp.o.scale.setScalar(on ? 1 - life * 1.4 : 0.0001)
        temp.o.updateMatrix()
        sparkMesh.setMatrixAt(i, temp.o.matrix)
      })
      sparkMesh.instanceMatrix.needsUpdate = true
    }
    const chipMesh = chips.current
    if (chipMesh) {
      looks.chipSeeds.forEach((s, i) => {
        const life = (t * s.speed + s.phase) % 1
        const on = contact > 0 && s.phase < 0.4 + 0.6 * grow
        const dist = 0.08 + life * 0.42
        temp.o.position.set(Math.cos(s.angle + life) * dist, 0.02 + life * 0.18 - life * life * 0.32, Math.sin(s.angle + life) * dist)
        temp.o.rotation.set(t * s.spin, s.angle, life * 5)
        temp.o.scale.setScalar(on ? 1 - life * 0.5 : 0.0001)
        temp.o.updateMatrix()
        chipMesh.setMatrixAt(i, temp.o.matrix)
      })
      chipMesh.instanceMatrix.needsUpdate = true
    }
    rings.current.forEach((ring, i) => {
      if (!ring) return
      const life = (t * 0.9 + i / RINGS) % 1
      ring.scale.setScalar(0.35 + life * 1.5)
      looks.ring[i]!.opacity = contact * grow * (1 - life) * 0.75
    })
  })

  const surface = -0.02
  const lift = SHANK / 2 + FLUTE + TIP + surface
  return (
    <group ref={root} visible={false}>
      <group ref={rig}>
        <group position={[0, surface, 0]}>
          <Block size={[1.2, 0.34, 0.9]} at={[0, -0.17, 0]} material={kit.ground} radius={0.025} />
          <Block size={[1.26, 0.06, 0.96]} at={[0, -0.37, 0]} material={kit.graphite} radius={0.01} />
          <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={looks.hole}>
            <circleGeometry args={[R * 1.08, 48]} />
          </mesh>
          {looks.ring.map((material, i) => (
            <mesh key={i} ref={(node) => { rings.current[i] = node }} position={[0, 0.004, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={looks.ringShape} material={material} />
          ))}
          <mesh ref={glow} position={[0, 0.03, 0]} material={looks.glow} renderOrder={8}>
            <planeGeometry args={[0.8, 0.8]} />
          </mesh>
          <instancedMesh ref={sparks} args={[looks.sparkShape, looks.spark, SPARKS]} frustumCulled={false} />
          <instancedMesh ref={chips} args={[looks.chipShape, looks.chip, CHIPS]} frustumCulled={false} />
        </group>
        <group ref={plunge}>
          <group ref={shake}>
            <group position={[0, lift, 0]}>
              <group position={[0, SHANK / 2 + 0.494 * SPINDLE - 0.02, 0]} scale={SPINDLE}>
                <Assembly id="deck-drill-spindle" kit={kit} build={spindleParts} />
                <Turned profile={NUT} material={kit.knurl} segments={48} round={0.004} />
              </group>
              <group ref={spin}>
                <mesh geometry={looks.shank} material={looks.cold} />
                <mesh geometry={looks.body} material={looks.heat} position={[0, -SHANK / 2 - FLUTE / 2, 0]} />
                <mesh geometry={looks.tip} material={looks.heatTip} position={[0, -SHANK / 2 - FLUTE - TIP / 2, 0]} rotation={[Math.PI, 0, 0]} />
              </group>
              <group ref={ghost}>
                <mesh geometry={looks.body} material={looks.ghost} position={[0, -SHANK / 2 - FLUTE / 2, 0]} />
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}
