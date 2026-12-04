'use client'
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, ImagePlus, LoaderCircle, Palette, ShieldCheck, Store, UserRound, X } from 'lucide-react'
import CustomSelect from '@/components/ui/CustomSelect'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'
import TechwareLoader from '@/components/admin/TechwareLoader'
import { getLiveCategories, submitVendorApplication } from '@/lib/supabase-service'
import { createClient } from '@/lib/supabase/client'

const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required.').max(60),
  lastName: z.string().trim().min(1, 'Last name is required.').max(60),
  phone: z.string().trim().min(7, 'Enter a valid phone number.').max(24),
  gender: z.enum(['', 'female', 'male', 'non_binary', 'prefer_not_to_say']),
  businessType: z.enum(['business_name', 'limited_company', 'partnership']),
  companyName: z.string().trim().min(2, 'Business name is required.').max(100),
  cacNumber: z.string().trim().min(2, 'CAC registration number is required.').max(40),
  businessEmail: z.string().trim().email('Enter a valid business email.'),
  businessPhone: z.string().trim().min(7, 'Enter a valid business telephone number.').max(24),
  businessAddress: z.string().trim().min(5, 'Business address is required.').max(240),
  city: z.string().trim().min(2, 'City is required.').max(80),
  state: z.string().min(1, 'Select a state.'),
  categories: z.array(z.string()).min(1, 'Choose at least one product category.'),
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Choose a valid brand color.'),
  tagline: z.string().trim().max(100, 'Keep the tagline under 100 characters.'),
  agreedToTerms: z.boolean().refine(Boolean, 'Please accept the vendor terms to submit.'),
  agreedToQuality: z.boolean().refine(Boolean, 'Please confirm your products will be genuine and accurately described.'),
})

type FormValues = z.infer<typeof profileSchema>
const initialValues: FormValues = {
  firstName: '', lastName: '', phone: '', gender: '', businessType: 'business_name',
  companyName: '', cacNumber: '', businessEmail: '', businessPhone: '', businessAddress: '',
  city: '', state: '', categories: [], brandColor: '#1d4ed8', tagline: '',
  agreedToTerms: false, agreedToQuality: false,
}

const STATES = ['Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT - Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara']
const BUSINESS_TYPES = [
  { value: 'business_name', label: 'Registered business name (BN)' },
  { value: 'limited_company', label: 'Limited company (RC)' },
  { value: 'partnership', label: 'Partnership' },
]
const GENDERS = [
  { value: '', label: 'Prefer not to say' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
]
const STEP_FIELDS: Array<Array<keyof FormValues>> = [
  ['firstName', 'lastName', 'phone', 'gender'],
  ['businessType', 'companyName', 'cacNumber', 'businessEmail', 'businessPhone', 'businessAddress', 'city', 'state', 'categories'],
  ['brandColor', 'tagline', 'agreedToTerms', 'agreedToQuality'],
]

function GoogleIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 rounded-full bg-white p-0.5"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A11.93 11.93 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
}

export default function VendorApplyPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [profileLoading, setProfileLoading] = useState(true)
  const [startingOAuth, setStartingOAuth] = useState(false)
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([])
  const [lgaRecords, setLgaRecords] = useState<Array<{ name: string; state: string }>>([])
  const [lgaLoading, setLgaLoading] = useState(false)
  const [lgaError, setLgaError] = useState(false)
  const categoriesRef = useRef<Array<{ id: string; name: string }>>([])
  const savedBusinessCategories = useRef<string[]>([])
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [cacFile, setCacFile] = useState<File | null>(null)
  const [cacUploaded, setCacUploaded] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submittedVendorId, setSubmittedVendorId] = useState('')
  const { toast, showToast, dismissToast } = useAdminToast()
  const { register, control, watch, setValue, trigger, handleSubmit, formState: { errors } } = useForm<FormValues>({ resolver: zodResolver(profileSchema), defaultValues: initialValues, mode: 'onTouched' })
  const brandColor = watch('brandColor')
  const selectedCategories = watch('categories')
  const selectedState = watch('state')

  const lgaOptions = useMemo(() => {
    const normalizedState = selectedState === 'FCT - Abuja' ? 'Federal Capital Territory' : selectedState
    return lgaRecords
      .filter((record) => record.state.toLowerCase() === normalizedState.toLowerCase())
      .map((record) => ({ value: record.name, label: record.name }))
      .sort((left, right) => left.label.localeCompare(right.label))
  }, [lgaRecords, selectedState])

  useEffect(() => {
    let active = true
    void getLiveCategories().then((liveCategories) => {
      if (active) {
        const options = liveCategories.map(({ id, name }) => ({ id, name }))
        categoriesRef.current = options
        setCategories(options)
        const matching = savedBusinessCategories.current.map((saved) => options.find((category) => category.name === saved)?.name).filter((name): name is string => Boolean(name))
        if (matching.length) setValue('categories', matching)
      }
    })
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!active) return
      if (!user) { setProfileLoading(false); return }
      setEmail(user.email || '')

      const { data: profile } = await supabase.from('profiles').select('full_name, phone, gender').eq('id', user.id).maybeSingle()
      if (!active) return
      const profileName = profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || ''
      const profileNames = profileName.trim().split(/\s+/)
      setValue('firstName', profileNames.shift() || '')
      setValue('lastName', profileNames.join(' '))
      setValue('phone', profile?.phone || '')
      setValue('gender', profile?.gender || '')
      setProfileLoading(false)

      const { data: vendor } = await supabase.from('vendors').select('id, status, store_name, tagline, logo_url, brand_color, whatsapp_phone').eq('profile_id', user.id).maybeSingle()
      if (!active || !vendor) return
      if (vendor.status === 'approved' || vendor.status === 'suspended') {
        setSubmittedVendorId(`${vendor.id}|${vendor.status}`)
      }
      setValue('companyName', vendor.store_name || '')
      setValue('tagline', vendor.tagline || '')
      setValue('brandColor', vendor.brand_color || '#1d4ed8')
      setLogoUrl(vendor.logo_url || '')

      const [{ data: personal }, { data: company }, { data: cacDocument }] = await Promise.all([
        supabase.from('vendor_personal_details').select('full_name, phone, email, gender').eq('vendor_id', vendor.id).maybeSingle(),
        supabase.from('vendor_companies').select('company_name, cac_number, business_type, address, city, state, phone, email, categories').eq('vendor_id', vendor.id).maybeSingle(),
        supabase.from('vendor_documents').select('id').eq('vendor_id', vendor.id).eq('doc_type', 'cac_certificate').limit(1).maybeSingle(),
      ])
      if (!active) return
      if (personal?.full_name) {
        const names = personal.full_name.trim().split(/\s+/)
        setValue('firstName', names.shift() || '')
        setValue('lastName', names.join(' '))
      }
      if (personal?.phone) setValue('phone', personal.phone)
      if (personal?.gender) setValue('gender', personal.gender)
      if (company) {
        setValue('companyName', company.company_name || vendor.store_name || '')
        setValue('cacNumber', company.cac_number || '')
        const oldBusinessTypes: Record<string, FormValues['businessType']> = {
          sole_proprietorship: 'business_name', limited_liability: 'limited_company',
          individual: 'business_name', partnership: 'partnership',
        }
        setValue('businessType', oldBusinessTypes[company.business_type] || 'business_name')
        setValue('businessAddress', company.address || '')
        setValue('city', company.city || '')
        if (STATES.includes(company.state)) setValue('state', company.state)
        setValue('businessEmail', company.email || user.email || '')
        setValue('businessPhone', company.phone || vendor.whatsapp_phone || profile?.phone || '')
        const savedCategories = Array.isArray(company.categories) ? company.categories : []
        savedBusinessCategories.current = savedCategories
        const matchingCategories = savedCategories.map((saved) => categoriesRef.current.find((category) => category.name === saved)?.name).filter((name): name is string => Boolean(name))
        if (matchingCategories.length) setValue('categories', matchingCategories)
      } else if (user.email) {
        setValue('businessEmail', user.email)
      }
      if (cacDocument) setCacUploaded(true)
    })().catch(() => { if (active) setProfileLoading(false) })
    return () => { active = false }
  }, [supabase, setValue])

  useEffect(() => {
    let active = true
    setLgaLoading(true)
    // Nigeria administrative divisions dataset, CC BY 4.0: https://github.com/open-admin-data/nigeria-administrative-divisions
    void fetch('https://api.openadmindata.org/api/v1/ng/lga.json')
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load local government areas.')
        return response.json()
      })
      .then((payload: { data?: Array<{ name_en?: string; parent_name_en?: string }> }) => {
        if (!active) return
        setLgaRecords((payload.data || []).flatMap((record) => record.name_en && record.parent_name_en
          ? [{ name: record.name_en, state: record.parent_name_en }]
          : []))
      })
      .catch(() => { if (active) { setLgaRecords([]); setLgaError(true) } })
      .finally(() => { if (active) setLgaLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const currentCity = watch('city')
    if (currentCity && lgaOptions.length && !lgaOptions.some((option) => option.value === currentCity)) {
      setValue('city', '', { shouldValidate: true })
    }
  }, [selectedState, lgaOptions, setValue, watch])

  useEffect(() => {
    if (!logoFile) { setLogoPreview(''); return }
    const preview = URL.createObjectURL(logoFile)
    setLogoPreview(preview)
    return () => URL.revokeObjectURL(preview)
  }, [logoFile])

  const toggleCategory = (name: string) => {
    const current = selectedCategories || []
    setValue('categories', current.includes(name) ? current.filter((item) => item !== name) : [...current, name], { shouldValidate: true, shouldDirty: true })
  }

  const signInWithGoogle = async () => {
    setStartingOAuth(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent('/vendor/register/apply')}` },
    })
    if (error) {
      showToast('error', error.message || 'Could not start Google sign-in.')
      setStartingOAuth(false)
    }
  }

  const uploadLogo = async () => {
    if (!logoFile || logoUrl) return logoUrl
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
    if (!cloudName || !uploadPreset) {
      if (logoFile) throw new Error('Business logo upload is not configured. Remove the selected logo to submit without one, or configure the Cloudinary upload settings.')
      return ''
    }
    setUploadingLogo(true)
    try {
      const body = new FormData()
      body.append('file', logoFile)
      body.append('upload_preset', uploadPreset)
      body.append('folder', 'techware/vendors/logos')
      const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, { method: 'POST', body })
      const result = await response.json()
      if (!response.ok || !result.secure_url) throw new Error(result.error?.message || 'Could not upload the business logo.')
      setLogoUrl(result.secure_url)
      return result.secure_url as string
    } finally {
      setUploadingLogo(false)
    }
  }

  const uploadCACCertificate = async (vendorId: string) => {
    if (!cacFile) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Sign in again before uploading your CAC certificate.')
    const extension = cacFile.name.split('.').pop()?.toLowerCase() || 'pdf'
    const path = `${user.id}/${vendorId}/cac-certificate-${Date.now()}.${extension}`
    const { error: storageError } = await supabase.storage.from('vendor-documents').upload(path, cacFile, { contentType: cacFile.type, upsert: false })
    if (storageError) throw new Error(`Certificate upload failed: ${storageError.message}`)
    const { error: recordError } = await supabase.from('vendor_documents').insert({ vendor_id: vendorId, doc_type: 'cac_certificate', storage_path: path, file_name: cacFile.name })
    if (recordError) throw new Error(`Certificate was uploaded but could not be attached to your application: ${recordError.message}`)
    setCacUploaded(true)
    setCacFile(null)
  }

  const nextStep = async () => {
    const fields = STEP_FIELDS[step - 1]
    if (await trigger(fields)) {
      setStep((current) => Math.min(current + 1, 3))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const submit = handleSubmit(async (values) => {
    setSubmitting(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Sign in to your Techware account before submitting your vendor application.')
      const uploadedLogo = await uploadLogo()
      const result = await submitVendorApplication({
        firstName: values.firstName,
        lastName: values.lastName,
        email: user.email || email,
        phone: values.phone,
        gender: values.gender || null,
        companyName: values.companyName,
        businessType: values.businessType,
        cacNumber: values.cacNumber,
        businessEmail: values.businessEmail,
        businessPhone: values.businessPhone,
        businessAddress: values.businessAddress,
        city: values.city,
        state: values.state,
        categories: values.categories,
        logoUrl: uploadedLogo,
        brandColor: values.brandColor,
        tagline: values.tagline,
      })
      setSubmittedVendorId(`${result.vendorId}|pending`)
      showToast('success', 'Vendor application submitted successfully.')
      if (cacFile) {
        try { await uploadCACCertificate(result.vendorId) }
        catch (uploadError) { showToast('error', uploadError instanceof Error ? uploadError.message : 'Application submitted, but the CAC certificate could not be uploaded.') }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Could not submit your application. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }, () => showToast('error', 'Please complete the required fields before submitting.'))

  if (profileLoading) return <TechwareLoader title="Loading your vendor application" message="Preparing your saved profile and business details…" />

  if (submittedVendorId) {
    const [vendorId, status] = submittedVendorId.split('|')
    return <><main className="min-h-screen bg-tw-grey px-4 py-10 sm:py-16"><section className="mx-auto max-w-xl rounded-2xl bg-white p-5 text-center shadow-card sm:rounded-3xl sm:p-10"><CheckCircle2 size={44} className="mx-auto text-tw-green"/><p className="mt-4 text-xs font-bold uppercase tracking-wider text-tw-blue">Vendor application submitted</p><h1 className="mt-2 text-2xl font-black text-tw-navy sm:text-3xl">Thanks for applying.</h1><p className="mt-3 text-sm leading-6 text-gray-500">Our team will review your business details and CAC registration number. Your vendor dashboard will be available after approval.</p><p className="mt-4 rounded-xl bg-gray-50 p-3 text-xs text-gray-500">Application reference: <span className="font-mono font-bold text-tw-navy">{vendorId.slice(0, 8).toUpperCase()}</span> · Status: <span className="font-semibold capitalize text-amber-700">{status}</span></p><div className="mt-5 rounded-xl border border-gray-100 p-4 text-left"><h2 className="text-sm font-bold text-tw-navy">CAC certificate <span className="font-normal text-gray-400">(optional)</span></h2><p className="mt-1 text-xs leading-5 text-gray-500">Skip this now and upload it later while signed in. Only you and Techware admins can access it.</p>{cacUploaded ? <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700"><CheckCircle2 size={15}/> Certificate received</p> : <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 px-3 text-center text-xs font-semibold text-blue-700">{cacFile?.name || 'Choose CAC certificate (PDF/JPG/PNG, max 10 MB)'}<input type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 10 * 1024 * 1024) { showToast('error', 'CAC certificate must be 10 MB or smaller.'); return; } setCacFile(file); }}/></label>}{!cacUploaded && cacFile && <button type="button" onClick={() => void uploadCACCertificate(vendorId).catch((error) => showToast('error', error instanceof Error ? error.message : 'Could not upload certificate.'))} className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-tw-blue px-4 text-xs font-bold text-white">Upload certificate</button>}</div><Link href="/" className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-tw-blue px-5 text-sm font-bold text-white">Return to marketplace</Link></section></main><AdminToast toast={toast} onDismiss={dismissToast}/></>
  }

  if (!email) return <main className="grid min-h-[75vh] place-items-center bg-tw-grey px-4 py-10"><section className="w-full max-w-md rounded-2xl bg-white p-5 text-center shadow-card sm:rounded-3xl sm:p-8"><Store className="mx-auto text-tw-blue" size={34}/><h1 className="mt-4 text-xl font-black text-tw-navy sm:text-2xl">Sign in to apply</h1><p className="mt-2 text-sm leading-6 text-gray-500">Continue with your Techware Google account. Your profile details will prefill the application.</p><button type="button" onClick={() => void signInWithGoogle()} disabled={startingOAuth} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-tw-blue px-5 text-sm font-bold text-white disabled:opacity-60">{startingOAuth ? <><LoaderCircle size={16} className="animate-spin"/>Connecting…</> : <><GoogleIcon/> Continue with Google</>}</button><p className="mt-3 text-[10px] leading-4 text-gray-400">We use the Google sign-in already available on Techware.</p></section><AdminToast toast={toast} onDismiss={dismissToast}/>{startingOAuth && <TechwareLoader title="Connecting to Google" message="Securely signing in to your vendor application…"/>}</main>

  const steps = [
    { title: 'Your profile', icon: UserRound },
    { title: 'Business details', icon: Building2 },
    { title: 'Store branding', icon: Palette },
  ]
  const fieldClass = 'mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-tw-blue focus:ring-2 focus:ring-blue-50'
  const labelClass = 'block text-xs font-bold text-tw-navy'

  return <main className="min-h-screen bg-tw-grey pb-12 sm:pb-16">
    <div className="border-b border-gray-100 bg-white"><div className="mx-auto max-w-4xl px-4 py-3"><nav className="flex items-center gap-2 text-xs text-gray-500 sm:text-sm"><Link href="/" className="hover:text-tw-blue">Home</Link><span>/</span><Link href="/vendor/register" className="hover:text-tw-blue">Become a vendor</Link><span>/</span><span className="font-medium text-tw-navy">Apply</span></nav></div></div>
    <div className="mx-auto max-w-3xl px-3 pt-6 sm:px-5 sm:pt-10">
      <header className="mb-5 text-center sm:mb-8"><span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-bold text-tw-blue sm:text-xs"><Store size={13}/> Techware vendor onboarding</span><h1 className="mt-3 text-2xl font-black text-tw-navy sm:text-3xl">Set up your vendor account</h1><p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-gray-500 sm:text-sm">Three short steps: your profile, your business, and your store branding.</p></header>
      <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl border border-gray-100 bg-white p-3 shadow-sm sm:mb-6 sm:gap-3 sm:rounded-2xl sm:p-4">{steps.map(({ title, icon: Icon }, index) => <div key={title} className="flex min-w-0 flex-col items-center gap-1.5 text-center sm:flex-row sm:justify-center sm:gap-2"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold sm:h-9 sm:w-9 ${step === index + 1 ? 'bg-tw-blue text-white' : step > index + 1 ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-400'}`}>{step > index + 1 ? <CheckCircle2 size={16}/> : <Icon size={16}/>}</span><span className={`truncate text-[9px] font-semibold sm:text-xs ${step === index + 1 ? 'text-tw-blue' : 'text-gray-500'}`}>{title}</span></div>)}</div>

      <form onSubmit={submit} noValidate className="rounded-2xl border border-gray-100 bg-white p-4 shadow-card sm:rounded-3xl sm:p-7 md:p-9">
        {step === 1 && <section className="space-y-4 sm:space-y-5"><div className="border-b border-gray-100 pb-3"><h2 className="text-lg font-extrabold text-tw-navy sm:text-xl">Your profile</h2><p className="mt-1 text-xs text-gray-500 sm:text-sm">We use your existing Techware account. No identity number is requested.</p></div><div className="grid gap-4 sm:grid-cols-2 sm:gap-5"><label className={labelClass}>First name<input {...register('firstName')} autoComplete="given-name" className={fieldClass}/>{errors.firstName && <span className="mt-1 block text-[11px] text-rose-600">{errors.firstName.message}</span>}</label><label className={labelClass}>Last name<input {...register('lastName')} autoComplete="family-name" className={fieldClass}/>{errors.lastName && <span className="mt-1 block text-[11px] text-rose-600">{errors.lastName.message}</span>}</label><label className={labelClass}>Account email<input value={email} readOnly className={`${fieldClass} bg-gray-50 text-gray-500`}/></label><label className={labelClass}>Phone number<input {...register('phone')} type="tel" autoComplete="tel" placeholder="+234 800 000 0000" className={fieldClass}/>{errors.phone && <span className="mt-1 block text-[11px] text-rose-600">{errors.phone.message}</span>}</label><div><label className={labelClass}>Gender <span className="font-normal text-gray-400">(optional)</span></label><Controller name="gender" control={control} render={({ field }) => <CustomSelect ariaLabel="Gender" value={field.value || ''} onValueChange={field.onChange} options={GENDERS} triggerClassName="mt-1.5 min-h-11 rounded-lg border-gray-200 px-3 text-sm"/>}/></div></div></section>}

        {step === 2 && <section className="space-y-4 sm:space-y-5"><div className="border-b border-gray-100 pb-3"><h2 className="text-lg font-extrabold text-tw-navy sm:text-xl">Business details</h2><p className="mt-1 text-xs text-gray-500 sm:text-sm">Add the public business and contact information customers can use.</p></div><div className="grid gap-4 sm:grid-cols-2 sm:gap-5"><label className={labelClass}>Business name<input {...register('companyName')} autoComplete="organization" className={fieldClass}/>{errors.companyName && <span className="mt-1 block text-[11px] text-rose-600">{errors.companyName.message}</span>}</label><div><label className={labelClass}>CAC registration type</label><Controller name="businessType" control={control} render={({ field }) => <CustomSelect ariaLabel="CAC registration type" value={field.value} onValueChange={field.onChange} options={BUSINESS_TYPES} triggerClassName="mt-1.5 min-h-11 rounded-lg border-gray-200 px-3 text-sm"/>}/></div><label className={labelClass}>CAC registration number<input {...register('cacNumber')} autoComplete="off" placeholder="BN or RC number" className={fieldClass}/>{errors.cacNumber && <span className="mt-1 block text-[11px] text-rose-600">{errors.cacNumber.message}</span>}</label><label className={labelClass}>Business email<input {...register('businessEmail')} type="email" autoComplete="email" className={fieldClass}/>{errors.businessEmail && <span className="mt-1 block text-[11px] text-rose-600">{errors.businessEmail.message}</span>}</label><label className={labelClass}>Business telephone<input {...register('businessPhone')} type="tel" autoComplete="tel" className={fieldClass}/>{errors.businessPhone && <span className="mt-1 block text-[11px] text-rose-600">{errors.businessPhone.message}</span>}</label><label className={`${labelClass} sm:col-span-2`}>Business address<input {...register('businessAddress')} autoComplete="street-address" className={fieldClass}/>{errors.businessAddress && <span className="mt-1 block text-[11px] text-rose-600">{errors.businessAddress.message}</span>}</label><div><label className={labelClass}>City / LGA</label>{lgaError ? <input {...register('city')} autoComplete="address-level2" placeholder="Enter city or LGA" className={fieldClass}/> : <Controller name="city" control={control} render={({ field }) => <CustomSelect ariaLabel="City or local government area" value={field.value} onValueChange={field.onChange} placeholder={!selectedState ? 'Select a state first' : lgaLoading ? 'Loading LGAs…' : lgaOptions.length ? 'Select a city or LGA' : 'LGAs unavailable'} options={lgaOptions} disabled={!selectedState || lgaLoading || !lgaOptions.length} triggerClassName="mt-1.5 min-h-11 rounded-lg border-gray-200 px-3 text-sm"/>}/>}{errors.city && <span className="mt-1 block text-[11px] text-rose-600">{errors.city.message}</span>}{selectedState && !lgaLoading && !lgaOptions.length && <span className="mt-1 block text-[11px] text-amber-700">Could not load LGAs. Check your connection and reload this page.</span>}</div><div><label className={labelClass}>State</label><Controller name="state" control={control} render={({ field }) => <CustomSelect ariaLabel="Business state" value={field.value} onValueChange={(value) => { field.onChange(value); setValue('city', '', { shouldValidate: true }) }} options={STATES.map((state) => ({ value: state, label: state }))} triggerClassName="mt-1.5 min-h-11 rounded-lg border-gray-200 px-3 text-sm"/>}/>{errors.state && <span className="mt-1 block text-[11px] text-rose-600">{errors.state.message}</span>}</div><fieldset className="sm:col-span-2"><legend className={`${labelClass} mb-2`}>What do you sell? Choose all that apply.</legend>{categories.length ? <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{categories.map((category) => <label key={category.id} className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs ${selectedCategories.includes(category.name) ? 'border-tw-blue bg-blue-50 text-tw-navy' : 'border-gray-200 text-gray-600'}`}><input type="checkbox" checked={selectedCategories.includes(category.name)} onChange={() => toggleCategory(category.name)} className="accent-blue-600"/>{category.name}</label>)}</div> : <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Product categories are unavailable. Try again after the catalog loads.</p>}{errors.categories && <span className="mt-1 block text-[11px] text-rose-600">{errors.categories.message}</span>}</fieldset></div></section>}

        {step === 3 && <section className="space-y-4 sm:space-y-5"><div className="border-b border-gray-100 pb-3"><h2 className="text-lg font-extrabold text-tw-navy sm:text-xl">Personalize your storefront</h2><p className="mt-1 text-xs text-gray-500 sm:text-sm">Your logo and color will appear on your vendor profile and dashboard.</p></div><div className="grid gap-5 sm:grid-cols-[1fr_1fr]"><div><label className={labelClass}>Business logo <span className="font-normal text-gray-400">(optional, JPG/PNG/WebP, max 5 MB)</span></label><label className="mt-2 flex min-h-36 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 p-4 text-center hover:border-tw-blue">{logoPreview ? <><img src={logoPreview} alt="Business logo preview" className="h-24 w-24 rounded-xl object-contain"/><span className="mt-2 text-[10px] text-gray-500">Tap to replace logo</span></> : <><ImagePlus className="text-tw-blue" size={26}/><span className="mt-2 text-xs font-semibold text-gray-700">Choose business logo</span><span className="mt-1 text-[10px] text-gray-400">PNG, JPG or WebP</span></>}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) { showToast("error", 'Logo must be 5 MB or smaller.'); return; }  setLogoFile(file); setLogoUrl(''); }}/></label>{logoFile && <button type="button" onClick={() => { setLogoFile(null); setLogoUrl(''); }} className="mt-2 inline-flex items-center gap-1 text-xs text-rose-600"><X size={13}/> Remove logo</button>}</div><div className="space-y-4"><div><label className={labelClass}>Brand color</label><div className="mt-2 flex items-center gap-3 rounded-xl border border-gray-200 p-3"><input type="color" value={brandColor} onChange={(event) => setValue('brandColor', event.target.value, { shouldValidate: true, shouldDirty: true })} aria-label="Choose your brand color" className="h-10 w-12 cursor-pointer rounded border-0 bg-transparent p-0"/><input {...register('brandColor')} aria-label="Brand color hex code" className="h-10 min-w-0 flex-1 rounded-lg border border-gray-200 px-3 font-mono text-sm uppercase"/><span className="h-7 w-7 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: brandColor }}/></div>{errors.brandColor && <span className="mt-1 block text-[11px] text-rose-600">{errors.brandColor.message}</span>}<p className="mt-1 text-[10px] text-gray-400">Preview color for your store identity.</p></div><label className={labelClass}>Short store tagline <span className="font-normal text-gray-400">(optional)</span><input {...register('tagline')} maxLength={100} placeholder="Tech essentials, delivered with care" className={fieldClass}/></label></div></div><div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4"><div><p className="text-xs font-bold text-tw-navy">CAC certificate <span className="font-normal text-gray-400">(optional, can be added after onboarding)</span></p><p className="mt-1 text-[10px] leading-4 text-gray-500">PDF, JPG or PNG up to 10 MB. You can skip this step and upload it later while signed in.</p></div><label className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-blue-200 bg-white px-3 text-center text-xs font-semibold text-blue-700">{cacFile?.name || 'Choose CAC certificate'}<input type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 10 * 1024 * 1024) { showToast("error", 'CAC certificate must be 10 MB or smaller.'); return; }  setCacFile(file); }}/></label>{cacFile && <button type="button" onClick={() => setCacFile(null)} className="inline-flex items-center gap-1 text-xs text-rose-600"><X size={13}/> Remove certificate</button>}</div><div className="space-y-3 rounded-xl bg-gray-50 p-4"><label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-gray-600"><input {...register('agreedToTerms')} type="checkbox" className="mt-1 accent-blue-600"/><span>I agree to the <a href="/terms" target="_blank" rel="noreferrer" className="font-semibold text-blue-700 underline">Terms of Service</a> and acknowledge the <a href="/privacy" target="_blank" rel="noreferrer" className="font-semibold text-blue-700 underline">Privacy Policy</a>.</span></label>{errors.agreedToTerms && <p className="text-[11px] text-rose-600">{errors.agreedToTerms.message}</p>}<label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-gray-600"><input {...register('agreedToQuality')} type="checkbox" className="mt-1 accent-blue-600"/><span>I confirm that product listings will be authentic and accurately described.</span></label>{errors.agreedToQuality && <p className="text-[11px] text-rose-600">{errors.agreedToQuality.message}</p>}</div><div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-900"><ShieldCheck size={15} className="mr-1 inline"/>Your CAC registration details will be reviewed by Techware before your store is approved.</div></section>}


        <footer className="mt-6 flex items-center justify-between gap-3 border-t border-gray-100 pt-4 sm:mt-8 sm:pt-5"><button type="button" onClick={() => { if (step > 1) setStep((current) => current - 1); else router.push('/vendor/register'); }} className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-gray-500 hover:bg-gray-50 sm:px-4"><ArrowLeft size={15}/>{step === 1 ? 'Cancel' : 'Back'}</button>{step < 3 ? <button type="button" onClick={() => void nextStep()} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-tw-blue px-4 text-xs font-bold text-white sm:px-5">Continue <ArrowRight size={15}/></button> : <button type="submit" disabled={submitting || uploadingLogo} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-tw-blue px-4 text-xs font-bold text-white disabled:opacity-60 sm:px-5">{submitting || uploadingLogo ? <><LoaderCircle size={15} className="animate-spin"/>Submitting…</> : <>Submit application <CheckCircle2 size={15}/></>}</button>}</footer>
      </form>
    </div>
    <AdminToast toast={toast} onDismiss={dismissToast}/>
  </main>
}
