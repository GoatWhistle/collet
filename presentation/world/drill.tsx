import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useMemo, useRef } from "react"
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  type Group,
  InstancedMesh,
  type Mesh,
  MeshBasicMaterial,
  Object3D,
  type PerspectiveCamera,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three"
import type { MaterialKit } from "@/components/three/materials/kit"
import { scenePalette } from "@/components/three/materials/palette"
import { Block, Rod } from "@/components/three/models/primitives"
import { director } from "./director"
import { Rng } from "./rng"
import { glowMaterial } from "./shaders"
import { SHOWCASE_LAYER } from "./showcase"

const W = 1920
const H = 1080
const AT: readonly [number, number] = [460, 640]
const DEPTH = 3.4
const SIZE = 0.56
const FLUTE = 1.05
const R = 0.075
const SPARKS = 56

const clamp = (value: number) => Math.min(1, Math.max(0, value))

function flutedBody(): BufferGeometry {
  const geometry = new CylinderGeometry(R, R, FLUTE, 96, 160, true)
  const position = geometry.getAttribute("position")
  const v = new Vector3()
  for (let i = 0; i < position.count; i += 1) {
    v.fromBufferAttribute(position, i)
    const angle = Math.atan2(v.z, v.x)
    const phase = angle - (v.y / FLUTE) * Math.PI * 3.2
    const groove = Math.max(0, Math.cos(2 * phase)) ** 3
    const r = R * (1 - 0.42 * groove)
    position.setXYZ(i, Math.cos(angle) * r, v.y, Math.sin(angle) * r)
  }
  geometry.computeVertexNormals()
  return geometry
}

function heatMaterial(steel: Color, warm: Color, hot: Color): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uSteel: { value: steel },
      uWarm: { value: warm },
      uHot: { value: hot },
      uHeat: { value: 0 },
      uTop: { value: 0.5 },
      uSpan: { value: 1 },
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
uniform vec3 uSteel;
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
  vec3 l = normalize(vec3(0.4, 0.9, 0.6));
  float diffuse = 0.35 + 0.65 * max(dot(n, l), 0.0);
  vec3 h = normalize(l + vView);
  float spec = pow(max(dot(n, h), 0.0), 48.0) * 0.7;
  float rim = pow(1.0 - max(dot(n, vView), 0.0), 3.0) * 0.25;
  vec3 color = uSteel * diffuse + spec + rim;
  float along = clamp((uTop - vY) / uSpan, 0.0, 1.0);
  float heat = clamp(uHeat * (along * 1.6 - 0.25), 0.0, 1.0);
  vec3 glow = mix(uWarm, uHot, smoothstep(0.45, 1.0, heat));
  color = mix(color, glow * (0.9 + 0.5 * heat) + spec * 0.4, smoothstep(0.0, 0.9, heat));
  gl_FragColor = vec4(pow(max(color, vec3(0.0)), vec3(1.0 / 2.2)), 1.0);
}`,
  })
}

export function Drill({ kit }: { readonly kit: MaterialKit }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const root = useRef<Group>(null)
  const rig = useRef<Group>(null)
  const shake = useRef<Group>(null)
  const spin = useRef<Group>(null)
  const glow = useRef<Mesh>(null)
  const sparks = useRef<InstancedMesh>(null)
  const temp = useMemo(() => ({ e: new Euler(), o: new Object3D(), q: new Quaternion() }), [])
  const looks = useMemo(() => {
    const palette = scenePalette()
    const steel = palette.steel.clone().multiplyScalar(0.85)
    const heat = heatMaterial(steel, palette.warning.clone(), palette.danger.clone())
    const rng = new Rng(17)
    return {
      body: flutedBody(),
      tip: new ConeGeometry(R, R * 1.1, 96, 1, true),
      heat,
      heatTip: heatMaterial(steel, palette.warning.clone(), palette.danger.clone()),
      glow: glowMaterial(palette.spark.clone(), true),
      spark: new MeshBasicMaterial({ color: palette.spark.clone().convertLinearToSRGB() }),
      chip: new BoxGeometry(0.012, 0.012, 0.034),
      seeds: Array.from({ length: SPARKS }, () => ({ angle: rng.next() * Math.PI * 2, speed: 0.7 + rng.next() * 0.9, lift: 0.6 + rng.next() * 0.9, phase: rng.next() })),
    }
  }, [])

  useLayoutEffect(() => {
    root.current?.traverse((child) => child.layers.set(SHOWCASE_LAYER))
  })

  useFrame((state) => {
    const group = root.current
    if (!group || !rig.current) return
    const v = director.now.values.drill
    group.visible = v > 0.001
    if (!group.visible) return
    group.position.copy(camera.position)
    group.quaternion.copy(camera.quaternion)
    const half = DEPTH * Math.tan((camera.fov * Math.PI) / 360)
    rig.current.position.set(((AT[0] / W) * 2 - 1) * half * (W / H), (1 - (AT[1] / H) * 2) * half, -DEPTH)
    const appear = 1 - (1 - clamp(v / 0.35)) ** 3
    temp.e.set(0.28, -0.55, 0.05)
    rig.current.quaternion.setFromEuler(temp.e)
    rig.current.scale.setScalar(Math.max(SIZE * (0.8 + 0.2 * appear) * appear, 1e-4))
    const t = state.clock.elapsedTime
    const grow = clamp((v - 0.2) / 0.8)
    const amp = 0.002 + 0.012 * grow * (0.75 + 0.25 * Math.sin(t * 1.3))
    if (shake.current) {
      shake.current.position.set(
        amp * (Math.sin(t * 91) + 0.6 * Math.sin(t * 157 + 1)),
        amp * 0.35 * Math.sin(t * 113 + 2),
        amp * (Math.sin(t * 79 + 3) + 0.5 * Math.sin(t * 143)),
      )
    }
    if (spin.current) spin.current.rotation.y = -t * 26
    looks.heat.uniforms.uHeat!.value = grow * (0.9 + 0.1 * Math.sin(t * 2.1))
    looks.heatTip.uniforms.uHeat!.value = looks.heat.uniforms.uHeat!.value
    looks.glow.uniforms.uStrength!.value = grow * (0.7 + 0.3 * Math.sin(t * 17) * Math.sin(t * 5))
    if (glow.current?.parent) {
      glow.current.parent.getWorldQuaternion(temp.q).invert()
      glow.current.quaternion.copy(temp.q).multiply(camera.quaternion)
    }
    const mesh = sparks.current
    if (mesh) {
      looks.seeds.forEach((seed, i) => {
        const life = (t * seed.speed * 0.9 + seed.phase) % 1
        const on = grow > 0.15 && life < 0.75
        const d = life * 0.55 * seed.speed
        temp.o.position.set(Math.cos(seed.angle) * d, -0.02 + life * seed.lift * 0.35 - life * life * 0.55, Math.sin(seed.angle) * d)
        temp.o.rotation.set(seed.angle, life * 6, seed.phase * 3)
        temp.o.scale.setScalar(on ? (1 - life) * 1.2 : 0.0001)
        temp.o.updateMatrix()
        mesh.setMatrixAt(i, temp.o.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  })

  const top = FLUTE / 2
  looks.heat.uniforms.uTop!.value = top
  looks.heat.uniforms.uSpan!.value = FLUTE + R * 1.1
  looks.heatTip.uniforms.uTop!.value = 10

  return (
    <group ref={root} visible={false}>
      <group ref={rig}>
        <group position={[0, -0.8, 0]}>
          <Block size={[1.5, 0.42, 1.1]} at={[0, -0.21, 0]} material={kit.aluminum} radius={0.02} />
          <Block size={[1.56, 0.06, 1.16]} at={[0, -0.45, 0]} material={kit.graphite} radius={0.01} />
          <mesh ref={glow} position={[0, 0.02, 0]} material={looks.glow} renderOrder={8}>
            <planeGeometry args={[0.7, 0.7]} />
          </mesh>
          <instancedMesh ref={sparks} args={[looks.chip, looks.spark, SPARKS]} frustumCulled={false} />
        </group>
        <group ref={shake}>
          <group position={[0, 0.95, 0]}>
            <Rod radius={0.34} length={0.7} at={[0, 0.35, 0]} material={kit.paint} segments={64} />
            <Rod radius={0.36} length={0.05} at={[0, 0.02, 0]} material={kit.graphite} segments={64} />
            <Rod radius={0.2} length={0.18} at={[0, -0.09, 0]} material={kit.knurl} segments={48} />
            <Rod radius={0.12} length={0.1} at={[0, -0.22, 0]} top={0.17} material={kit.steel} segments={48} />
          </group>
          <group ref={spin}>
            <Rod radius={R} length={0.45} at={[0, 0.55, 0]} material={kit.tool} segments={32} />
            <mesh geometry={looks.body} material={looks.heat} position={[0, -0.2, 0]} />
            <mesh geometry={looks.tip} material={looks.heatTip} position={[0, -0.2 - FLUTE / 2 - R * 0.55, 0]} rotation={[Math.PI, 0, 0]} />
          </group>
        </group>
      </group>
    </group>
  )
}
