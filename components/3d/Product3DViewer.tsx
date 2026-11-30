'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  AmbientLight,
  DirectionalLight,
  PlaneGeometry,
  ShadowMaterial,
  Mesh,
  GridHelper,
  BoxGeometry,
  SphereGeometry,
  CylinderGeometry,
  CircleGeometry,
  MeshStandardMaterial,
  Group,
  MathUtils,
  Color,
  PCFSoftShadowMap,
  ACESFilmicToneMapping,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  Layers,
  Sparkles,
} from 'lucide-react'

export type ModelType =
  | 'laptop-generic'
  | 'keyboard-generic'
  | 'mouse-generic'
  | 'charger-generic'
  | 'phone-case-generic'
  | 'earbuds-generic'

interface Props {
  modelType?: ModelType
  modelUrl?: string
  height?: string
  initialColor?: string
  showControls?: boolean
}

const COLOR_PRESETS = [
  { name: 'Space Grey', hex: 0x3d3f44 },
  { name: 'Midnight Black', hex: 0x1a1a1d },
  { name: 'Pure Silver', hex: 0xd4d8dd },
  { name: 'Techware Blue', hex: 0x1d4ed8 },
]

export default function Product3DViewer({
  modelType = 'laptop-generic',
  modelUrl: _modelUrl,
  height = '480px',
  initialColor = 'Space Grey',
  showControls = true,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [autoRotate, setAutoRotate] = useState(true)
  const [wireframe, setWireframe] = useState(false)
  const [selectedColor, setSelectedColor] = useState(initialColor)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [triangleCount, setTriangleCount] = useState(0)

  const sceneRef = useRef<Scene | null>(null)
  const cameraRef = useRef<PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const currentModelGroup = useRef<Group | null>(null)
  const animFrameId = useRef<number | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // 1. Scene
    const scene = new Scene()
    scene.background = new Color(0xf8fafc)
    sceneRef.current = scene

    // 2. Camera
    const camera = new PerspectiveCamera(
      42,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    )
    camera.position.set(0.6, 0.45, 0.75)
    cameraRef.current = camera

    // 3. Renderer
    const renderer = new WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFSoftShadowMap
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    // 4. Controls
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.maxPolarAngle = Math.PI / 2 - 0.02
    controls.minDistance = 0.35
    controls.maxDistance = 2.5
    controls.autoRotate = autoRotate
    controls.autoRotateSpeed = 2.0
    controlsRef.current = controls

    // 5. Studio Lighting
    const ambientLight = new AmbientLight(0xffffff, 1.4)
    scene.add(ambientLight)

    const keyLight = new DirectionalLight(0xffffff, 2.2)
    keyLight.position.set(2, 3, 2.5)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.width = 1024
    keyLight.shadow.mapSize.height = 1024
    keyLight.shadow.bias = -0.0001
    scene.add(keyLight)

    const fillLight = new DirectionalLight(0x93c5fd, 1.0)
    fillLight.position.set(-2, 1.5, -1)
    scene.add(fillLight)

    const rimLight = new DirectionalLight(0x22c55e, 0.35)
    rimLight.position.set(0, -1, -2)
    scene.add(rimLight)

    // Floor shadow catcher
    const floorGeo = new PlaneGeometry(3, 3)
    const floorMat = new ShadowMaterial({ opacity: 0.12 })
    const floor = new Mesh(floorGeo, floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = 0
    floor.receiveShadow = true
    scene.add(floor)

    // Grid helper
    const grid = new GridHelper(1.8, 18, 0xe2e8f0, 0xf1f5f9)
    grid.position.y = 0.001
    scene.add(grid)

    // 6. Build Model
    const modelColorHex =
      COLOR_PRESETS.find((c) => c.name === selectedColor)?.hex || 0x3d3f44

    const modelGroup = createProceduralModel(modelType, modelColorHex, wireframe)
    scene.add(modelGroup)
    currentModelGroup.current = modelGroup

    // Count triangles
    let triangles = 0
    modelGroup.traverse((child: unknown) => {
      const mesh = child as {
        isMesh?: boolean
        geometry?: {
          index?: { count: number }
          attributes?: { position?: { count: number } }
        }
      }
      if (mesh.isMesh && mesh.geometry) {
        if (mesh.geometry.index) {
          triangles += mesh.geometry.index.count / 3
        } else if (mesh.geometry.attributes?.position) {
          triangles += mesh.geometry.attributes.position.count / 3
        }
      }
    })
    setTriangleCount(Math.round(triangles))

    // 7. Render Loop
    const animate = () => {
      animFrameId.current = requestAnimationFrame(animate)
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    // 8. Resize Handler
    const handleResize = () => {
      if (!container) return
      camera.aspect = container.clientWidth / container.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current)
      controls.dispose()
      renderer.dispose()
    }
  }, [modelType, selectedColor, wireframe, autoRotate])

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate
    }
  }, [autoRotate])

  // Camera preset view angles
  const setCameraView = (view: 'front' | 'back' | 'left' | 'right' | 'top' | 'isometric') => {
    if (!cameraRef.current || !controlsRef.current) return
    const camera = cameraRef.current
    const controls = controlsRef.current

    switch (view) {
      case 'front':
        camera.position.set(0, 0.25, 0.85)
        break
      case 'back':
        camera.position.set(0, 0.25, -0.85)
        break
      case 'left':
        camera.position.set(-0.85, 0.25, 0)
        break
      case 'right':
        camera.position.set(0.85, 0.25, 0)
        break
      case 'top':
        camera.position.set(0, 1.1, 0.05)
        break
      case 'isometric':
        camera.position.set(0.6, 0.45, 0.75)
        break
    }
    controls.target.set(0, 0.12, 0)
    controls.update()
  }

  return (
    <div className={`relative bg-slate-50 rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm ${isFullscreen ? 'fixed inset-0 z-50 rounded-none' : ''}`}>
      {/* 3D Canvas */}
      <div
        ref={containerRef}
        style={{ height: isFullscreen ? '100vh' : height }}
        className="w-full cursor-grab active:cursor-grabbing"
      />

      {/* Floating Info Overlay */}
      <div className="absolute top-4 left-4 flex items-center gap-2 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md shadow-sm border border-slate-200/60 text-xs font-bold text-tw-navy">
          <Sparkles size={13} className="text-tw-blue" />
          Interactive 3D View
        </span>
        <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-white/80 backdrop-blur-md border border-slate-200/60 text-[11px] text-slate-500 font-mono">
          {triangleCount.toLocaleString()} Polys · PBR
        </span>
      </div>

      {/* Top Right Actions */}
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <button
          onClick={() => setAutoRotate(!autoRotate)}
          className={`p-2 rounded-xl backdrop-blur-md text-xs font-semibold flex items-center gap-1 transition-all ${
            autoRotate
              ? 'bg-tw-blue text-white shadow-blue'
              : 'bg-white/90 text-slate-700 hover:bg-white border border-slate-200/80 shadow-sm'
          }`}
          title="Toggle Auto Rotation"
        >
          <RotateCcw size={14} className={autoRotate ? 'animate-spin' : ''} style={{ animationDuration: '6s' }} />
          <span className="hidden sm:inline text-xs">Auto Rotate</span>
        </button>

        <button
          onClick={() => setWireframe(!wireframe)}
          className={`p-2 rounded-xl backdrop-blur-md text-xs font-semibold transition-all ${
            wireframe
              ? 'bg-tw-green text-white shadow-green'
              : 'bg-white/90 text-slate-700 hover:bg-white border border-slate-200/80 shadow-sm'
          }`}
          title="Toggle Wireframe Mesh"
        >
          <Layers size={14} />
        </button>

        <button
          onClick={() => setIsFullscreen(!isFullscreen)}
          className="p-2 rounded-xl bg-white/90 backdrop-blur-md text-slate-700 hover:bg-white border border-slate-200/80 shadow-sm transition-all"
          title="Toggle Fullscreen"
        >
          {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>
      </div>

      {/* Bottom Floating Control Bar */}
      {showControls && (
        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/90 backdrop-blur-md shadow-sm border border-slate-200/80 pointer-events-auto">
            {(['isometric', 'front', 'back', 'left', 'right', 'top'] as const).map((angle) => (
              <button
                key={angle}
                onClick={() => setCameraView(angle)}
                className="px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:text-tw-blue hover:bg-blue-50/80 rounded-xl capitalize transition-colors"
              >
                {angle === 'isometric' ? '3D' : angle}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white/90 backdrop-blur-md shadow-sm border border-slate-200/80 pointer-events-auto">
            {COLOR_PRESETS.map((color) => (
              <button
                key={color.name}
                onClick={() => setSelectedColor(color.name)}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${
                  selectedColor === color.name
                    ? 'border-tw-blue scale-110 shadow-sm'
                    : 'border-white hover:scale-105'
                }`}
                style={{ backgroundColor: `#${color.hex.toString(16).padStart(6, '0')}` }}
                title={color.name}
              />
            ))}
          </div>
        </div>
      )}

      {/* Touch Interaction Hint */}
      <div className="absolute bottom-16 sm:bottom-4 left-1/2 -translate-x-1/2 pointer-events-none text-[11px] text-slate-400 font-medium bg-white/70 backdrop-blur-sm px-3 py-1 rounded-full border border-slate-200/50">
        Drag to rotate 360° · Scroll to zoom
      </div>
    </div>
  )
}

function createProceduralModel(
  type: ModelType,
  colorHex: number,
  wireframe: boolean
): Group {
  const group = new Group()

  const aluminumMat = new MeshStandardMaterial({
    color: colorHex,
    metalness: 0.85,
    roughness: 0.25,
    wireframe,
  })

  const plasticMat = new MeshStandardMaterial({
    color: 0x18181b,
    metalness: 0.1,
    roughness: 0.65,
    wireframe,
  })

  const screenMat = new MeshStandardMaterial({
    color: 0x09090b,
    metalness: 0.95,
    roughness: 0.1,
    wireframe,
  })

  const greenMat = new MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 0.35,
    metalness: 0.5,
    roughness: 0.3,
    wireframe,
  })

  if (type === 'laptop-generic') {
    const baseGeo = new BoxGeometry(0.32, 0.012, 0.22)
    const base = new Mesh(baseGeo, aluminumMat)
    base.position.set(0, 0.006, 0)
    base.castShadow = true
    base.receiveShadow = true
    group.add(base)

    const kbGeo = new BoxGeometry(0.26, 0.002, 0.11)
    const kb = new Mesh(kbGeo, plasticMat)
    kb.position.set(0, 0.0121, -0.02)
    kb.receiveShadow = true
    group.add(kb)

    const trackpadGeo = new BoxGeometry(0.1, 0.001, 0.065)
    const trackpadMat = new MeshStandardMaterial({
      color: colorHex,
      metalness: 0.9,
      roughness: 0.35,
      wireframe,
    })
    const trackpad = new Mesh(trackpadGeo, trackpadMat)
    trackpad.position.set(0, 0.0122, 0.065)
    group.add(trackpad)

    const footGeo = new CylinderGeometry(0.006, 0.006, 0.002, 16)
    const footPositions = [
      [-0.13, -0.08],
      [0.13, -0.08],
      [-0.13, 0.08],
      [0.13, 0.08],
    ]
    footPositions.forEach(([x, z]) => {
      const foot = new Mesh(footGeo, plasticMat)
      foot.position.set(x, 0.001, z)
      group.add(foot)
    })

    const lidGroup = new Group()
    lidGroup.position.set(0, 0.012, -0.11)

    const lidAngle = MathUtils.degToRad(-65)
    lidGroup.rotation.x = lidAngle

    const lidGeo = new BoxGeometry(0.32, 0.22, 0.006)
    const lid = new Mesh(lidGeo, aluminumMat)
    lid.position.set(0, 0.11, -0.003)
    lid.castShadow = true
    lidGroup.add(lid)

    const screenGeo = new PlaneGeometry(0.29, 0.185)
    const screen = new Mesh(screenGeo, screenMat)
    screen.position.set(0, 0.11, 0.0002)
    lidGroup.add(screen)

    const camGeo = new CircleGeometry(0.0025, 12)
    const cam = new Mesh(camGeo, plasticMat)
    cam.position.set(0, 0.21, 0.0003)
    lidGroup.add(cam)

    const badgeGeo = new CircleGeometry(0.006, 16)
    const badge = new Mesh(badgeGeo, greenMat)
    badge.position.set(0, 0.11, -0.0062)
    badge.rotation.y = Math.PI
    lidGroup.add(badge)

    group.add(lidGroup)
  } else if (type === 'mouse-generic') {
    const bodyGeo = new SphereGeometry(0.065, 32, 24)
    bodyGeo.scale(1, 0.55, 1.6)
    const body = new Mesh(bodyGeo, aluminumMat)
    body.position.set(0, 0.035, 0)
    body.castShadow = true
    group.add(body)

    const wheelGeo = new CylinderGeometry(0.012, 0.012, 0.008, 20)
    const wheel = new Mesh(wheelGeo, plasticMat)
    wheel.rotation.z = Math.PI / 2
    wheel.position.set(0, 0.045, -0.04)
    group.add(wheel)

    const ledGeo = new SphereGeometry(0.003, 12, 12)
    const led = new Mesh(ledGeo, greenMat)
    led.position.set(0, 0.04, 0.02)
    group.add(led)
  } else if (type === 'keyboard-generic') {
    const kbBodyGeo = new BoxGeometry(0.36, 0.016, 0.14)
    const kbBody = new Mesh(kbBodyGeo, aluminumMat)
    kbBody.position.set(0, 0.008, 0)
    kbBody.castShadow = true
    group.add(kbBody)

    const keyRows = 5
    const keyCols = 14
    const keyGeo = new BoxGeometry(0.018, 0.006, 0.018)
    for (let r = 0; r < keyRows; r++) {
      for (let c = 0; c < keyCols; c++) {
        const key = new Mesh(keyGeo, plasticMat)
        key.position.set(
          -0.15 + c * 0.023,
          0.018,
          -0.05 + r * 0.024
        )
        group.add(key)
      }
    }
  } else if (type === 'charger-generic') {
    const blockGeo = new BoxGeometry(0.055, 0.055, 0.07)
    const block = new Mesh(blockGeo, aluminumMat)
    block.position.set(0, 0.028, 0)
    block.castShadow = true
    group.add(block)

    const pinGeo = new BoxGeometry(0.007, 0.022, 0.005)
    const pin1 = new Mesh(pinGeo, plasticMat)
    pin1.position.set(-0.015, 0.02, 0.042)
    const pin2 = new Mesh(pinGeo, plasticMat)
    pin2.position.set(0.015, 0.02, 0.042)
    const pin3 = new Mesh(new BoxGeometry(0.007, 0.026, 0.007), plasticMat)
    pin3.position.set(0, 0.038, 0.042)
    group.add(pin1, pin2, pin3)

    const portGeo = new BoxGeometry(0.012, 0.004, 0.002)
    const port1 = new Mesh(portGeo, plasticMat)
    port1.position.set(0, 0.032, -0.036)
    const port2 = new Mesh(portGeo, plasticMat)
    port2.position.set(0, 0.02, -0.036)
    group.add(port1, port2)
  } else if (type === 'earbuds-generic') {
    const caseGeo = new SphereGeometry(0.045, 32, 24)
    caseGeo.scale(1.2, 0.7, 1)
    const caseMesh = new Mesh(caseGeo, aluminumMat)
    caseMesh.position.set(0, 0.03, 0)
    caseMesh.castShadow = true
    group.add(caseMesh)

    const led = new Mesh(new CircleGeometry(0.003, 16), greenMat)
    led.position.set(0, 0.025, 0.046)
    group.add(led)
  } else {
    const caseGeo = new BoxGeometry(0.08, 0.012, 0.16)
    const caseMesh = new Mesh(caseGeo, aluminumMat)
    caseMesh.position.set(0, 0.006, 0)
    caseMesh.castShadow = true
    group.add(caseMesh)
  }

  return group
}
