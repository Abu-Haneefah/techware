'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Box,
  ChevronRight,
  CheckCircle2,
  Info,
  Laptop,
  Keyboard,
  Mouse,
  Plug,
  Smartphone,
  Headphones,
  ExternalLink,
  type LucideIcon,
} from 'lucide-react'
import Product3DViewer, { type ModelType } from '@/components/3d/Product3DViewer'

const MODELS_MANIFEST: Array<{
  id: ModelType
  name: string
  category: string
  icon: LucideIcon
  trianglesBudget: number
  fileBudgetKB: number
  description: string
  variants: string[]
  dimensions: string
}> = [
  {
    id: 'laptop-generic',
    name: 'Generic Laptop 15.6"',
    category: 'Laptops',
    icon: Laptop,
    trianglesBudget: 80000,
    fileBudgetKB: 3000,
    description: '115° open display, keyboard deck with trackpad, vents, webcam, and ports.',
    variants: ['Space Grey', 'Midnight Black', 'Pure Silver'],
    dimensions: '0.32m × 0.22m × 0.012m',
  },
  {
    id: 'keyboard-generic',
    name: 'Mechanical Keyboard',
    category: 'Keyboards',
    icon: Keyboard,
    trianglesBudget: 40000,
    fileBudgetKB: 2500,
    description: 'Full layout with individual keycaps, slight tilt chassis, and USB cable socket.',
    variants: ['Midnight Black', 'Pure Silver', 'Techware Blue'],
    dimensions: '0.36m × 0.14m × 0.016m',
  },
  {
    id: 'mouse-generic',
    name: 'Ergonomic Wireless Mouse',
    category: 'Mice',
    icon: Mouse,
    trianglesBudget: 40000,
    fileBudgetKB: 1800,
    description: 'Sculpted palm rest, scroll wheel, sensor cavity on underside, and LED indicator.',
    variants: ['Space Grey', 'Midnight Black', 'Pure Silver'],
    dimensions: '0.12m × 0.065m × 0.04m',
  },
  {
    id: 'charger-generic',
    name: '65W GaN Fast Charger',
    category: 'Chargers',
    icon: Plug,
    trianglesBudget: 25000,
    fileBudgetKB: 1200,
    description: 'Compact power block, UK/Nigerian standard 3-pin prongs, dual Type-C ports.',
    variants: ['Midnight Black', 'Pure Silver'],
    dimensions: '0.055m × 0.055m × 0.07m',
  },
  {
    id: 'phone-case-generic',
    name: 'Shockproof Case',
    category: 'Phone Cases',
    icon: Smartphone,
    trianglesBudget: 30000,
    fileBudgetKB: 1500,
    description: 'Camera lens protective bevel, speaker cutouts, tactile button covers.',
    variants: ['Midnight Black', 'Techware Blue'],
    dimensions: '0.08m × 0.16m × 0.012m',
  },
  {
    id: 'earbuds-generic',
    name: 'TWS Earbuds & Charging Case',
    category: 'Earbuds',
    icon: Headphones,
    trianglesBudget: 35000,
    fileBudgetKB: 2000,
    description: 'Contoured ear tips with acoustic stems, pebble charging capsule with status LED.',
    variants: ['Pure Silver', 'Midnight Black'],
    dimensions: '0.06m × 0.05m × 0.03m',
  },
]

export default function ModelsDevPage() {
  const [selectedModel, setSelectedModel] = useState<ModelType>('laptop-generic')
  const currentModel = MODELS_MANIFEST.find((m) => m.id === selectedModel)!

  return (
    <div className="min-h-screen bg-tw-grey pb-20">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-100">
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-tw-blue transition-colors">Home</Link>
            <ChevronRight size={14} />
            <span className="text-tw-navy font-medium">3D Model Inspector & Pipeline</span>
          </nav>
        </div>
      </div>

      <div className="container-max mx-auto px-4 md:px-6 lg:px-8 pt-8">
        {/* Header */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-tw-blue/10 text-tw-blue text-xs font-bold mb-3">
            <Box size={14} /> Techware 3D WebGL Pipeline (Three.js PBR)
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-tw-navy mb-2">
            3D Product Models Preview & Inspection
          </h1>
          <p className="text-gray-500 text-sm max-w-2xl leading-relaxed">
            Every product on Techware is viewable in 360° 3D (&quot;See it from every side&quot;). Review model geometry, camera presets, material variants, and validation budgets.
          </p>
        </div>

        {/* Model Tabs Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
          {MODELS_MANIFEST.map((model) => {
            const Icon = model.icon
            const isSelected = selectedModel === model.id
            return (
              <button
                key={model.id}
                onClick={() => setSelectedModel(model.id)}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  isSelected
                    ? 'bg-tw-navy text-white border-tw-navy shadow-md'
                    : 'bg-white text-gray-700 hover:border-tw-blue border-gray-200'
                }`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-blue-50 text-tw-blue'
                }`}>
                  <Icon size={18} />
                </div>
                <div className="text-xs font-bold truncate">{model.name}</div>
                <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-white/70' : 'text-gray-400'}`}>
                  {model.category}
                </div>
              </button>
            )
          })}
        </div>

        {/* Main 3D Stage & Inspector */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: 3D Canvas */}
          <div className="lg:col-span-2">
            <Product3DViewer
              key={selectedModel}
              modelType={selectedModel}
              height="540px"
              showControls={true}
            />
          </div>

          {/* Right: Technical Inspector Panel */}
          <div className="space-y-6">
            {/* Model Spec Card */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-gray-100 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div>
                  <h3 className="font-bold text-tw-navy text-base">{currentModel.name}</h3>
                  <span className="text-xs text-gray-400 font-mono">ID: {currentModel.id}</span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-tw-green/10 text-tw-green text-xs font-bold flex items-center gap-1">
                  <CheckCircle2 size={13} /> Validated
                </span>
              </div>

              <p className="text-xs text-gray-600 leading-relaxed">
                {currentModel.description}
              </p>

              {/* Validation Checklist */}
              <div className="space-y-2.5 pt-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-500">Polygon Budget:</span>
                  <span className="font-mono font-bold text-tw-navy">Max {currentModel.trianglesBudget.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-500">Target File Size:</span>
                  <span className="font-mono font-bold text-tw-navy">&lt; {(currentModel.fileBudgetKB / 1024).toFixed(1)} MB</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-500">Real-World Scale:</span>
                  <span className="font-mono text-tw-navy">{currentModel.dimensions}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-500">Material Standard:</span>
                  <span className="font-semibold text-tw-navy">glTF 2.0 PBR Metallic</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-500">Origin / Orientation:</span>
                  <span className="font-semibold text-tw-navy">Y-Up (Floor centered)</span>
                </div>
              </div>

              {/* Color Variants Supported */}
              <div className="pt-3 border-t border-gray-100">
                <span className="text-xs font-bold text-tw-navy uppercase tracking-wider block mb-2">
                  Configured Material Presets:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {currentModel.variants.map((v) => (
                    <span key={v} className="text-[11px] px-2.5 py-1 rounded-lg bg-tw-grey border border-gray-200 text-gray-700 font-medium">
                      {v}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Vendor 3D Upload Guidelines Card */}
            <div className="bg-blue-50/70 border border-blue-100 rounded-3xl p-6 text-xs text-blue-900 leading-relaxed space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm text-tw-blue">
                <Info size={16} /> Vendor 3D Upload Specification
              </div>
              <p>
                Approved vendors can upload custom 3D models for their product listings. Models must be supplied in <strong>.GLB</strong> format (max 10MB) with embedded PBR textures.
              </p>
              <div className="pt-2">
                <Link
                  href="/product/dell-inspiron-15-core-i7"
                  className="btn-primary py-2 px-4 text-xs inline-flex items-center gap-1.5"
                >
                  See 3D on Product Page <ExternalLink size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
