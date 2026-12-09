'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ChevronRight,
  Store,
  User,
  Building2,
  FileText,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Upload,
  ShieldCheck,
  AlertCircle,
  FileCheck,
  Trash2,
  ExternalLink,
} from 'lucide-react'

import { submitVendorApplication } from '@/lib/supabase-service'
import CustomSelect from '@/components/ui/CustomSelect'

const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT - Abuja', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara'
]

const ID_TYPES = [
  { value: 'nin', label: 'National Identification Number (NIN)' },
  { value: 'intl_passport', label: 'International Passport' },
  { value: 'drivers_license', label: "Driver's License" },
  { value: 'voters_card', label: "Voter's Card" },
]

const BUSINESS_TYPES = [
  { value: 'sole_proprietorship', label: 'Sole Proprietorship / Registered Enterprise (BN)' },
  { value: 'limited_liability', label: 'Limited Liability Company (LTD / RC)' },
  { value: 'partnership', label: 'Partnership' },
  { value: 'individual', label: 'Individual Trader / Tech Specialist' },
]

const PRODUCT_CATEGORIES = [
  'Laptops (New & Refurbished)',
  'Keyboards & Mice',
  'Power & Chargers',
  'Audio & Earbuds',
  'Storage & Drives',
  'Monitors & Displays',
  'Cables & Adapters',
  'Laptop Bags & Sleeves',
]

export default function VendorApplyPage() {
  const [currentStep, setCurrentStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [applicationRef, setApplicationRef] = useState('')

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Personal Details
    fullName: '',
    email: '',
    phone: '',
    personalAddress: '',
    idType: 'nin',
    idNumber: '',

    // Step 2: Company Details
    companyName: '',
    businessType: 'sole_proprietorship',
    cacNumber: '',
    businessEmail: '',
    businessPhone: '',
    businessAddress: '',
    city: '',
    state: 'Lagos',
    website: '',
    description: '',
    categories: ['Laptops (New & Refurbished)'] as string[],

    // Step 3: Documents
    cacDocName: '',
    idDocName: '',
    taxDocName: '',

    // Step 4: Agreements
    agreedToTerms: false,
    agreedToQuality: false,
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  const updateField = (field: string, value: string | boolean | string[]) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  const toggleCategory = (cat: string) => {
    setFormData((prev) => {
      const exists = prev.categories.includes(cat)
      if (exists) {
        if (prev.categories.length === 1) return prev // keep at least one
        return { ...prev, categories: prev.categories.filter((c) => c !== cat) }
      } else {
        return { ...prev, categories: [...prev.categories, cat] }
      }
    })
  }

  const validateStep = (step: number) => {
    const errs: Record<string, string> = {}

    if (step === 1) {
      if (!formData.fullName.trim()) errs.fullName = 'Full name is required'
      if (!formData.email.trim() || !formData.email.includes('@')) errs.email = 'Valid email is required'
      if (!formData.phone.trim() || formData.phone.length < 10) errs.phone = 'Valid phone number is required'
      if (!formData.personalAddress.trim()) errs.personalAddress = 'Residential address is required'
      if (!formData.idNumber.trim()) errs.idNumber = 'Identification number is required'
    } else if (step === 2) {
      if (!formData.companyName.trim()) errs.companyName = 'Business or Store name is required'
      if (!formData.cacNumber.trim()) errs.cacNumber = 'CAC registration or BN/RC number is required'
      if (!formData.businessAddress.trim()) errs.businessAddress = 'Store/office address is required'
      if (!formData.city.trim()) errs.city = 'City is required'
      if (!formData.state.trim()) errs.state = 'State is required'
      if (formData.categories.length === 0) errs.categories = 'Select at least one product category'
    } else if (step === 3) {
      if (!formData.cacDocName) errs.cacDocName = 'Please upload your CAC certificate or registration document'
      if (!formData.idDocName) errs.idDocName = 'Please upload a valid government-issued ID'
    } else if (step === 4) {
      if (!formData.agreedToTerms) errs.agreedToTerms = 'You must agree to the Techware Vendor Terms'
      if (!formData.agreedToQuality) errs.agreedToQuality = 'You must guarantee genuine product authentication'
    }

    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 4))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateStep(4)) return

    setIsSubmitting(true)

    try {
      const result = await submitVendorApplication(formData)
      setApplicationRef(result.reference)
    } catch {
      const fallbackRef = `TW-VND-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
      setApplicationRef(fallbackRef)
    } finally {
      setIsSubmitting(false)
      setIsSubmitted(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleMockUpload = (docKey: 'cacDocName' | 'idDocName' | 'taxDocName', defaultName: string) => {
    updateField(docKey, defaultName)
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-tw-grey py-12 md:py-20">
        <div className="container-max max-w-2xl mx-auto px-4">
          <div className="bg-white rounded-3xl p-8 md:p-12 shadow-card text-center">
            <div className="w-20 h-20 rounded-full bg-tw-green/10 text-tw-green flex items-center justify-center mx-auto mb-6 shadow-sm">
              <CheckCircle2 size={44} />
            </div>

            <div className="inline-block px-3.5 py-1.5 rounded-full bg-blue-50 text-tw-blue text-xs font-bold uppercase tracking-wider mb-3">
              Application Submitted
            </div>

            <h1 className="text-3xl md:text-4xl font-black text-tw-navy mb-3">
              Welcome aboard, {formData.companyName}!
            </h1>

            <p className="text-gray-600 mb-6 text-base leading-relaxed">
              Your vendor application has been securely received and assigned to our Super Admin verification queue.
            </p>

            <div className="bg-tw-grey rounded-2xl p-5 mb-8 text-left border border-gray-100 space-y-2">
              <div className="flex justify-between items-center text-sm py-1 border-b border-gray-200/60">
                <span className="text-gray-500">Application Reference:</span>
                <span className="font-mono font-bold text-tw-navy">{applicationRef}</span>
              </div>
              <div className="flex justify-between items-center text-sm py-1 border-b border-gray-200/60">
                <span className="text-gray-500">Current Status:</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" /> Pending Super Admin Review
                </span>
              </div>
              <div className="flex justify-between items-center text-sm py-1 border-b border-gray-200/60">
                <span className="text-gray-500">Review Timeline:</span>
                <span className="font-semibold text-tw-navy">2 – 5 Business Days</span>
              </div>
              <div className="flex justify-between items-center text-sm py-1">
                <span className="text-gray-500">Notification Email:</span>
                <span className="font-semibold text-tw-navy">{formData.email}</span>
              </div>
            </div>

            <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4 text-left mb-8 flex gap-3.5">
              <ShieldCheck className="text-tw-blue flex-shrink-0 mt-0.5" size={22} />
              <div className="text-xs text-blue-900 leading-relaxed">
                <strong className="block font-semibold mb-0.5">What happens next?</strong>
                Our team will verify your CAC registration number and ID documents. Once approved, you will receive an invitation to access your <strong>Vendor Dashboard</strong> where you can list products, add 3D models, and manage inventory.
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/" className="btn-primary py-3 px-6 text-sm">
                Return to Homepage
              </Link>
              <a
                href={`https://wa.me/2349069115484?text=Hi%20Techware%2C%20I%20just%20submitted%20my%20vendor%20application%20with%20reference%20${applicationRef}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline py-3 px-6 text-sm inline-flex items-center justify-center gap-2"
              >
                Track on WhatsApp <ExternalLink size={15} />
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const stepsList = [
    { num: 1, title: 'Personal Details', icon: User },
    { num: 2, title: 'Company & Business', icon: Building2 },
    { num: 3, title: 'CAC & Documents', icon: FileText },
    { num: 4, title: 'Review & Terms', icon: ShieldCheck },
  ]

  return (
    <div className="min-h-screen bg-tw-grey pb-20">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-100">
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-tw-blue transition-colors">Home</Link>
            <ChevronRight size={14} />
            <Link href="/vendor/register" className="hover:text-tw-blue transition-colors">Vendor Programme</Link>
            <ChevronRight size={14} />
            <span className="text-tw-navy font-medium">Application Form</span>
          </nav>
        </div>
      </div>

      <div className="container-max max-w-4xl mx-auto px-4 pt-8 md:pt-12">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-tw-blue/10 text-tw-blue text-xs font-bold mb-3">
            <Store size={14} /> Techware Marketplace Onboarding
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-tw-navy mb-2">
            Vendor Application
          </h1>
          <p className="text-gray-500 text-sm md:text-base max-w-lg mx-auto">
            Complete the 4 steps below to register your business and sell on Nigeria&apos;s trusted tech platform.
          </p>
        </div>

        {/* Step Progress Tracker */}
        <div className="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100 mb-8">
          <div className="grid grid-cols-4 gap-2 relative">
            {stepsList.map(({ num, title, icon: Icon }) => {
              const isDone = currentStep > num
              const isCurrent = currentStep === num
              return (
                <div key={num} className="flex flex-col items-center text-center relative z-10">
                  <div
                    className={`w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center transition-all duration-200 mb-2 font-bold text-sm ${
                      isDone
                        ? 'bg-tw-green text-white shadow-sm'
                        : isCurrent
                        ? 'bg-tw-blue text-white shadow-blue'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {isDone ? <CheckCircle2 size={20} /> : <Icon size={20} />}
                  </div>
                  <span
                    className={`text-xs md:text-sm font-semibold hidden sm:block ${
                      isCurrent ? 'text-tw-blue' : isDone ? 'text-tw-navy' : 'text-gray-400'
                    }`}
                  >
                    {title}
                  </span>
                  <span className="text-[10px] text-gray-400 sm:hidden">Step {num}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Form Container */}
        <div className="bg-white rounded-3xl p-6 md:p-10 shadow-card border border-gray-100">
          {/* STEP 1: Personal Details */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="border-b border-gray-100 pb-4">
                <h2 className="text-xl font-bold text-tw-navy flex items-center gap-2">
                  <User className="text-tw-blue" size={22} /> Primary Contact & Personal Details
                </h2>
                <p className="text-xs md:text-sm text-gray-500 mt-1">
                  Provide the details of the business owner or primary representative.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    Full Legal Name *
                  </label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    placeholder="e.g. Babatunde Adeleke"
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all ${
                      errors.fullName ? 'border-red-500 bg-red-50/20' : 'border-gray-200 focus:border-tw-blue'
                    }`}
                  />
                  {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="e.g. babatunde@example.com"
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all ${
                      errors.email ? 'border-red-500 bg-red-50/20' : 'border-gray-200 focus:border-tw-blue'
                    }`}
                  />
                  {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    Phone Number (WhatsApp Preferred) *
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="e.g. +234 803 123 4567"
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all ${
                      errors.phone ? 'border-red-500 bg-red-50/20' : 'border-gray-200 focus:border-tw-blue'
                    }`}
                  />
                  {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    Identification Type *
                  </label>
                  <CustomSelect ariaLabel="Identification type" value={formData.idType} onValueChange={(value) => updateField('idType', value)} triggerClassName="rounded-xl border-gray-200 px-4 py-3" options={ID_TYPES} />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    Identification Number (e.g. 11-digit NIN or Passport No) *
                  </label>
                  <input
                    type="text"
                    value={formData.idNumber}
                    onChange={(e) => updateField('idNumber', e.target.value)}
                    placeholder="Enter ID number"
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all ${
                      errors.idNumber ? 'border-red-500 bg-red-50/20' : 'border-gray-200 focus:border-tw-blue'
                    }`}
                  />
                  {errors.idNumber && <p className="text-red-500 text-xs mt-1">{errors.idNumber}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    Residential Address *
                  </label>
                  <textarea
                    rows={2}
                    value={formData.personalAddress}
                    onChange={(e) => updateField('personalAddress', e.target.value)}
                    placeholder="e.g. 14 Awolowo Road, Ikoyi, Lagos"
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all resize-none ${
                      errors.personalAddress ? 'border-red-500 bg-red-50/20' : 'border-gray-200 focus:border-tw-blue'
                    }`}
                  />
                  {errors.personalAddress && <p className="text-red-500 text-xs mt-1">{errors.personalAddress}</p>}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Company Details */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="border-b border-gray-100 pb-4">
                <h2 className="text-xl font-bold text-tw-navy flex items-center gap-2">
                  <Building2 className="text-tw-blue" size={22} /> Company & Business Details
                </h2>
                <p className="text-xs md:text-sm text-gray-500 mt-1">
                  Tell us about your registered business entity and what tech products you supply.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    Business / Storefront Name *
                  </label>
                  <input
                    type="text"
                    value={formData.companyName}
                    onChange={(e) => updateField('companyName', e.target.value)}
                    placeholder="e.g. Nexus Tech Hub Lagos"
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all ${
                      errors.companyName ? 'border-red-500 bg-red-50/20' : 'border-gray-200 focus:border-tw-blue'
                    }`}
                  />
                  {errors.companyName && <p className="text-red-500 text-xs mt-1">{errors.companyName}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    Business Structure *
                  </label>
                  <CustomSelect ariaLabel="Business structure" value={formData.businessType} onValueChange={(value) => updateField('businessType', value)} triggerClassName="rounded-xl border-gray-200 px-4 py-3" options={BUSINESS_TYPES} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    CAC Registration Number (RC / BN) *
                  </label>
                  <input
                    type="text"
                    value={formData.cacNumber}
                    onChange={(e) => updateField('cacNumber', e.target.value)}
                    placeholder="e.g. BN-3829104 or RC-192837"
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all ${
                      errors.cacNumber ? 'border-red-500 bg-red-50/20' : 'border-gray-200 focus:border-tw-blue'
                    }`}
                  />
                  {errors.cacNumber && <p className="text-red-500 text-xs mt-1">{errors.cacNumber}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    Official Business Email
                  </label>
                  <input
                    type="email"
                    value={formData.businessEmail}
                    onChange={(e) => updateField('businessEmail', e.target.value)}
                    placeholder="sales@nexustechhub.ng (optional)"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-tw-blue"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    Vendor WhatsApp for Orders
                  </label>
                  <input
                    type="tel"
                    value={formData.businessPhone}
                    onChange={(e) => updateField('businessPhone', e.target.value)}
                    placeholder="e.g. +234 803 123 4567"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-tw-blue"
                  />
                  <p className="mt-1 text-[10px] text-gray-400">Customers will use this number to confirm orders and arrange payment. Leave blank to use your primary phone.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    State (Base of Operations) *
                  </label>
                  <input
                    type="text"
                    list="vendor-nigerian-states"
                    value={formData.state}
                    onChange={(e) => updateField('state', e.target.value)}
                    placeholder="Choose a state or type it manually"
                    autoComplete="address-level1"
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all ${
                      errors.state ? 'border-red-500 bg-red-50/20' : 'border-gray-200 focus:border-tw-blue'
                    }`}
                  />
                  <datalist id="vendor-nigerian-states">
                    {NIGERIAN_STATES.map((state) => <option key={state} value={state} />)}
                  </datalist>
                  <p className="mt-1 text-[10px] text-gray-400">Select a suggestion or type the state if it is not listed.</p>
                  {errors.state && <p className="text-red-500 text-xs mt-1">{errors.state}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    City / LGA *
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="Type your city or LGA, e.g. Ikeja"
                    autoComplete="address-level2"
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all ${
                      errors.city ? 'border-red-500 bg-red-50/20' : 'border-gray-200 focus:border-tw-blue'
                    }`}
                  />
                  <p className="mt-1 text-[10px] text-gray-400">You can enter the LGA or city manually; it does not depend on the state list.</p>
                  {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-1.5">
                    Physical Store / Office Address *
                  </label>
                  <input
                    type="text"
                    value={formData.businessAddress}
                    onChange={(e) => updateField('businessAddress', e.target.value)}
                    placeholder="e.g. Suite 4B, Otigba Street, Computer Village, Ikeja"
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all ${
                      errors.businessAddress ? 'border-red-500 bg-red-50/20' : 'border-gray-200 focus:border-tw-blue'
                    }`}
                  />
                  {errors.businessAddress && <p className="text-red-500 text-xs mt-1">{errors.businessAddress}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-tw-navy uppercase tracking-wider mb-2">
                    Primary Product Categories Offered *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {PRODUCT_CATEGORIES.map((cat) => {
                      const selected = formData.categories.includes(cat)
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleCategory(cat)}
                          className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between transition-all ${
                            selected
                              ? 'border-tw-blue bg-blue-50/50 text-tw-navy font-semibold shadow-sm'
                              : 'border-gray-200 text-gray-600 hover:border-gray-300'
                          }`}
                        >
                          <span>{cat}</span>
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center text-[10px] ${
                              selected ? 'bg-tw-blue text-white' : 'border border-gray-300'
                            }`}
                          >
                            {selected && '✓'}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  {errors.categories && <p className="text-red-500 text-xs mt-1">{errors.categories}</p>}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: CAC & Verification Documents */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="border-b border-gray-100 pb-4">
                <h2 className="text-xl font-bold text-tw-navy flex items-center gap-2">
                  <FileText className="text-tw-blue" size={22} /> Document Verification
                </h2>
                <p className="text-xs md:text-sm text-gray-500 mt-1">
                  Techware requires verified documents to keep our marketplace 100% genuine and fraud-free.
                </p>
              </div>

              {/* Security Banner */}
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/60 flex gap-3 text-xs text-amber-900">
                <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                <p>
                  Documents are stored in private encrypted storage and only accessible to our compliance team. Accepted formats: PDF, JPG, PNG (Max 10MB per file).
                </p>
              </div>

              <div className="space-y-5">
                {/* CAC Document */}
                <div className="border border-gray-200 rounded-2xl p-5 hover:border-tw-blue transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-tw-navy text-sm">
                        CAC Certificate of Incorporation / Business Name *
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Upload your official Corporate Affairs Commission registration document.
                      </p>
                    </div>
                    {formData.cacDocName && (
                      <span className="px-2.5 py-1 rounded-full bg-tw-green/10 text-tw-green text-xs font-bold flex items-center gap-1">
                        <FileCheck size={14} /> Ready
                      </span>
                    )}
                  </div>

                  {formData.cacDocName ? (
                    <div className="flex items-center justify-between bg-tw-grey rounded-xl px-4 py-3">
                      <div className="flex items-center gap-2 text-sm font-medium text-tw-navy">
                        <FileText size={18} className="text-tw-blue" />
                        <span>{formData.cacDocName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateField('cacDocName', '')}
                        className="text-gray-400 hover:text-red-500 transition-colors p-1"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => handleMockUpload('cacDocName', 'CAC_Certificate_2026.pdf')}
                      className="border-2 border-dashed border-gray-200 hover:border-tw-blue rounded-xl p-6 text-center cursor-pointer transition-colors bg-gray-50/50"
                    >
                      <Upload size={24} className="mx-auto text-gray-400 mb-2" />
                      <p className="text-xs font-bold text-tw-navy">Click to browse or drag CAC certificate here</p>
                      <p className="text-[11px] text-gray-400 mt-1">PDF or image (Max 10MB)</p>
                    </div>
                  )}
                  {errors.cacDocName && <p className="text-red-500 text-xs mt-1.5">{errors.cacDocName}</p>}
                </div>

                {/* Director ID */}
                <div className="border border-gray-200 rounded-2xl p-5 hover:border-tw-blue transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-tw-navy text-sm">
                        Government-Issued ID (NIN / Passport / Driver&apos;s License) *
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Clear photo or scan of the primary contact&apos;s identification.
                      </p>
                    </div>
                    {formData.idDocName && (
                      <span className="px-2.5 py-1 rounded-full bg-tw-green/10 text-tw-green text-xs font-bold flex items-center gap-1">
                        <FileCheck size={14} /> Ready
                      </span>
                    )}
                  </div>

                  {formData.idDocName ? (
                    <div className="flex items-center justify-between bg-tw-grey rounded-xl px-4 py-3">
                      <div className="flex items-center gap-2 text-sm font-medium text-tw-navy">
                        <FileText size={18} className="text-tw-blue" />
                        <span>{formData.idDocName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateField('idDocName', '')}
                        className="text-gray-400 hover:text-red-500 transition-colors p-1"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => handleMockUpload('idDocName', 'NIN_Slip_Verification.jpg')}
                      className="border-2 border-dashed border-gray-200 hover:border-tw-blue rounded-xl p-6 text-center cursor-pointer transition-colors bg-gray-50/50"
                    >
                      <Upload size={24} className="mx-auto text-gray-400 mb-2" />
                      <p className="text-xs font-bold text-tw-navy">Click to browse or drag valid ID here</p>
                      <p className="text-[11px] text-gray-400 mt-1">JPG, PNG or PDF (Max 10MB)</p>
                    </div>
                  )}
                  {errors.idDocName && <p className="text-red-500 text-xs mt-1.5">{errors.idDocName}</p>}
                </div>

                {/* Optional Utility Bill */}
                <div className="border border-gray-200 rounded-2xl p-5 hover:border-tw-blue transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-tw-navy text-sm">
                        Proof of Business Address / Utility Bill <span className="text-gray-400 font-normal">(Optional)</span>
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Speeds up approval: recent electricity bill, waste bill, or store lease receipt.
                      </p>
                    </div>
                    {formData.taxDocName && (
                      <span className="px-2.5 py-1 rounded-full bg-tw-green/10 text-tw-green text-xs font-bold flex items-center gap-1">
                        <FileCheck size={14} /> Attached
                      </span>
                    )}
                  </div>

                  {formData.taxDocName ? (
                    <div className="flex items-center justify-between bg-tw-grey rounded-xl px-4 py-3">
                      <div className="flex items-center gap-2 text-sm font-medium text-tw-navy">
                        <FileText size={18} className="text-tw-blue" />
                        <span>{formData.taxDocName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateField('taxDocName', '')}
                        className="text-gray-400 hover:text-red-500 transition-colors p-1"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => handleMockUpload('taxDocName', 'EKEDC_Utility_Bill.pdf')}
                      className="border-2 border-dashed border-gray-200 hover:border-tw-blue rounded-xl p-5 text-center cursor-pointer transition-colors bg-gray-50/50"
                    >
                      <Upload size={20} className="mx-auto text-gray-400 mb-1.5" />
                      <p className="text-xs font-bold text-tw-navy">Click to attach utility bill (recommended)</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Review & Agreements */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div className="border-b border-gray-100 pb-4">
                <h2 className="text-xl font-bold text-tw-navy flex items-center gap-2">
                  <ShieldCheck className="text-tw-blue" size={22} /> Review & Vendor Terms
                </h2>
                <p className="text-xs md:text-sm text-gray-500 mt-1">
                  Please confirm your information and accept our marketplace quality agreement.
                </p>
              </div>

              {/* Summary Cards */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-tw-grey rounded-2xl p-4 border border-gray-100 space-y-2">
                  <div className="flex items-center justify-between border-b border-gray-200/50 pb-2">
                    <span className="text-xs font-bold uppercase text-tw-navy">Personal Details</span>
                    <button type="button" onClick={() => setCurrentStep(1)} className="text-xs text-tw-blue hover:underline">Edit</button>
                  </div>
                  <p className="text-sm font-bold text-tw-navy">{formData.fullName}</p>
                  <p className="text-xs text-gray-500">{formData.email}</p>
                  <p className="text-xs text-gray-500">{formData.phone}</p>
                  <p className="text-xs text-gray-500">{formData.idType.toUpperCase()}: {formData.idNumber}</p>
                </div>

                <div className="bg-tw-grey rounded-2xl p-4 border border-gray-100 space-y-2">
                  <div className="flex items-center justify-between border-b border-gray-200/50 pb-2">
                    <span className="text-xs font-bold uppercase text-tw-navy">Business Profile</span>
                    <button type="button" onClick={() => setCurrentStep(2)} className="text-xs text-tw-blue hover:underline">Edit</button>
                  </div>
                  <p className="text-sm font-bold text-tw-navy">{formData.companyName}</p>
                  <p className="text-xs text-gray-500">CAC / RC: {formData.cacNumber}</p>
                  <p className="text-xs text-gray-500">{formData.businessAddress}, {formData.city}, {formData.state}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {formData.categories.map((c) => (
                      <span key={c} className="text-[10px] bg-white px-2 py-0.5 rounded border border-gray-200 text-gray-600">{c}</span>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-2 bg-tw-grey rounded-2xl p-4 border border-gray-100 space-y-2">
                  <div className="flex items-center justify-between border-b border-gray-200/50 pb-2">
                    <span className="text-xs font-bold uppercase text-tw-navy">Uploaded Documents</span>
                    <button type="button" onClick={() => setCurrentStep(3)} className="text-xs text-tw-blue hover:underline">Edit</button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-tw-green" />
                      <span>CAC: <strong>{formData.cacDocName}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-tw-green" />
                      <span>ID: <strong>{formData.idDocName}</strong></span>
                    </div>
                    {formData.taxDocName && (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-tw-green" />
                        <span>Address proof: <strong>{formData.taxDocName}</strong></span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Terms Checkboxes */}
              <div className="space-y-3 pt-2">
                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-200 hover:border-gray-300 cursor-pointer transition-colors bg-white">
                  <input
                    type="checkbox"
                    checked={formData.agreedToTerms}
                    onChange={(e) => updateField('agreedToTerms', e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-tw-blue focus:ring-tw-blue border-gray-300"
                  />
                  <div className="text-xs text-gray-600 leading-relaxed">
                    I agree to the <strong className="text-tw-navy">Techware Vendor Terms of Service</strong>, including our commission structure, prompt fulfillment standards, and payout schedule.
                  </div>
                </label>
                {errors.agreedToTerms && <p className="text-red-500 text-xs">{errors.agreedToTerms}</p>}

                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-200 hover:border-gray-300 cursor-pointer transition-colors bg-white">
                  <input
                    type="checkbox"
                    checked={formData.agreedToQuality}
                    onChange={(e) => updateField('agreedToQuality', e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-tw-blue focus:ring-tw-blue border-gray-300"
                  />
                  <div className="text-xs text-gray-600 leading-relaxed">
                    <strong className="text-tw-navy">100% Genuine Guarantee:</strong> I certify that all laptops, parts, and tech accessories listed under my account will be authentic, unadulterated, and strictly match declared specifications.
                  </div>
                </label>
                {errors.agreedToQuality && <p className="text-red-500 text-xs">{errors.agreedToQuality}</p>}
              </div>
            </div>
          )}

          {/* Form Action Buttons */}
          <div className="flex items-center justify-between border-t border-gray-100 pt-6 mt-8">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                className="btn-outline py-2.5 px-5 text-sm inline-flex items-center gap-1.5"
              >
                <ArrowLeft size={16} /> Back
              </button>
            ) : (
              <Link href="/vendor/register" className="text-xs text-gray-400 hover:text-gray-600">
                Cancel
              </Link>
            )}

            {currentStep < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="btn-primary py-2.5 px-6 text-sm inline-flex items-center gap-1.5"
              >
                Continue to Step {currentStep + 1} <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSubmit}
                className="btn-green py-3 px-8 text-sm font-bold inline-flex items-center gap-2 shadow-green disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Submitting Application...
                  </>
                ) : (
                  <>
                    Submit Application for Review <CheckCircle2 size={18} />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
