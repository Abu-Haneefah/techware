'use client'

import { useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Controller } from 'react-hook-form'
import { Camera, Save } from 'lucide-react'
import MiniSpinner from '@/components/admin/MiniSpinner'
import { createClient } from '@/lib/supabase/client'
import { normalizeNigerianPhone } from '@/lib/phone'
import CustomSelect from '@/components/ui/CustomSelect'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter at least 2 characters').max(80, 'Name must be 80 characters or less'),
  phone: z.string().trim().max(24, 'Phone number must be 24 characters or less'),
  gender: z.enum(['', 'female', 'male', 'non_binary', 'prefer_not_to_say']),
  street: z.string().trim().max(160, 'Address must be 160 characters or less'),
  city: z.string().trim().max(80, 'City must be 80 characters or less'),
  state: z.string().trim().max(80, 'State must be 80 characters or less'),
}).superRefine((value, context) => {
  const addressStarted = Boolean(value.street || value.city || value.state)
  if (addressStarted && !value.street) context.addIssue({ code: 'custom', path: ['street'], message: 'Enter your street address' })
  if (addressStarted && !value.city) context.addIssue({ code: 'custom', path: ['city'], message: 'Enter your city' })
  if (addressStarted && !value.state) context.addIssue({ code: 'custom', path: ['state'], message: 'Enter your state' })
})

type ProfileFormValues = z.infer<typeof profileSchema>

type ProfileQuickEditProps = {
  userId: string
  initialName: string
  initialEmail: string
  initialPhone: string | null
  initialGender: string | null
  initialAvatarUrl: string | null
  onSaved: (profile: { full_name: string; avatar_url: string | null; phone: string | null; gender: 'female' | 'male' | 'non_binary' | 'prefer_not_to_say' | null }) => void
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default function ProfileQuickEdit({ userId, initialName, initialEmail, initialPhone, initialGender, initialAvatarUrl, onSaved }: ProfileQuickEditProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imageError, setImageError] = useState('')
  const [saveError, setSaveError] = useState('')
  const { toast, showToast, dismissToast } = useAdminToast()
  const [addressLoading, setAddressLoading] = useState(true)
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialAvatarUrl)
  const { register, handleSubmit, setValue, control, formState: { errors, isSubmitting } } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: initialName, phone: initialPhone || '', gender: (initialGender || '') as ProfileFormValues['gender'], street: '', city: '', state: '' },
  })

  useEffect(() => {
    const supabase = createClient()
    void supabase.from('addresses').select('street, city, state').eq('user_id', userId).eq('is_default', true).maybeSingle()
      .then(({ data }) => {
        if (data) {
          setValue('street', data.street || '')
          setValue('city', data.city || '')
          setValue('state', data.state || '')
        }
        setAddressLoading(false)
      }, () => setAddressLoading(false))
  }, [setValue, userId])

  useEffect(() => {
    if (!selectedImage) {
      setPreviewUrl(initialAvatarUrl)
      return
    }
    const objectUrl = URL.createObjectURL(selectedImage)
    setPreviewUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [selectedImage, initialAvatarUrl])

  function chooseImage(file?: File) {
    setImageError('')
    if (!file) return
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setSelectedImage(null)
      setImageError('Choose a JPG, PNG, or WebP image.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setSelectedImage(null)
      setImageError('The image must be 5 MB or smaller.')
      return
    }
    setSelectedImage(file)
  }

  async function saveProfile(values: ProfileFormValues) {
    if (imageError) return
    setSaveError('')

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
    let avatarUrl = initialAvatarUrl

    try {
    if (selectedImage) {
      if (!cloudName || !uploadPreset) {
        setSaveError('Profile photo uploads are not configured yet. Add the Cloudinary cloud name and unsigned upload preset.')
        return
      }
      const body = new FormData()
      body.append('file', selectedImage)
      body.append('upload_preset', uploadPreset)
      body.append('folder', 'techware/profiles')
      const upload = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
        method: 'POST',
        body,
      })
      const result = await upload.json() as { secure_url?: string; error?: { message?: string } }
      if (!upload.ok || !result.secure_url) {
        setSaveError(result.error?.message || 'Could not upload your profile photo. Please try again.')
        return
      }
      avatarUrl = result.secure_url
    }

    const supabase = createClient()
    const addressStarted = Boolean(values.street || values.city || values.state)
    if (addressStarted) {
      const { data: existingAddress, error: findAddressError } = await supabase.from('addresses').select('id').eq('user_id', userId).eq('is_default', true).maybeSingle()
      if (findAddressError) {
        setSaveError(findAddressError.message)
        return
      }
      const phone = normalizeNigerianPhone(values.phone)
      const address = { recipient: values.fullName, phone, street: values.street, city: values.city, state: values.state, country: 'Nigeria', is_default: true }
      const addressResult = existingAddress
        ? await supabase.from('addresses').update(address).eq('id', existingAddress.id)
        : await supabase.from('addresses').insert({ ...address, user_id: userId, label: 'Home' })
      if (addressResult.error) {
        setSaveError(addressResult.error.message)
        return
      }
    }

    const { error } = await supabase.from('profiles').update({
      full_name: values.fullName,
      phone: phone || null,
      gender: values.gender || null,
      avatar_url: avatarUrl,
    }).eq('id', userId)
    if (error) {
      setSaveError(error.message)
      return
    }

    onSaved({ full_name: values.fullName, avatar_url: avatarUrl, phone: phone || null, gender: values.gender || null })
    setSelectedImage(null)
    showToast('success', 'Your profile was updated successfully.')
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save your profile. Please try again.')
    }
  }

  return (
    <form data-profile-quick-edit onSubmit={handleSubmit(saveProfile)} className="mt-5 space-y-4 rounded-2xl border border-gray-100 bg-gray-50 p-4">
      <div className="flex items-center gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-blue-100 text-xl font-bold text-tw-blue">
          {previewUrl ? <img src={previewUrl} alt="Profile preview" className="h-full w-full object-cover" /> : initialName.slice(0, 1).toUpperCase() || 'U'}
        </div>
        <div>
          <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 hover:border-blue-200 hover:text-tw-blue">
            <Camera size={15} /> Change photo
          </button>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => chooseImage(event.target.files?.[0])} />
          <p className="mt-1.5 text-[11px] text-gray-400">JPG, PNG, or WebP · up to 5 MB</p>
        </div>
      </div>

      <div>
        <label htmlFor="profile-email" className="mb-1.5 block text-xs font-semibold text-gray-700">Email</label>
        <input id="profile-email" value={initialEmail} readOnly className="h-10 w-full rounded-lg border border-gray-200 bg-gray-100 px-3 text-sm text-gray-500" />
        <p className="mt-1 text-[11px] text-gray-400">Managed by your Google account.</p>
      </div>

      <div>
        <label htmlFor="profile-full-name" className="mb-1.5 block text-xs font-semibold text-gray-700">Full name</label>
        <input id="profile-full-name" {...register('fullName')} maxLength={80} className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-tw-blue focus:ring-2 focus:ring-tw-blue/10" />
        {errors.fullName && <p role="alert" className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-phone" className="mb-1.5 block text-xs font-semibold text-gray-700">Phone number</label>
          <input id="profile-phone" {...register('phone')} type="tel" autoComplete="tel" className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-tw-blue focus:ring-2 focus:ring-tw-blue/10" />
          {errors.phone && <p role="alert" className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
        </div>
        <div>
          <label htmlFor="profile-gender" className="mb-1.5 block text-xs font-semibold text-gray-700">Gender <span className="font-normal text-gray-400">(optional)</span></label>
          <Controller control={control} name="gender" render={({ field }) => <CustomSelect
            value={field.value}
            onValueChange={field.onChange}
            ariaLabel="Gender"
            placeholder="Prefer not to say"
            triggerClassName="h-10 rounded-lg border-gray-200 focus:ring-blue-100"
            options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }, { value: 'non_binary', label: 'Non-binary' }, { value: 'prefer_not_to_say', label: 'Prefer not to say' }]}
          />} />
        </div>
      </div>

      <div className="border-t border-gray-200 pt-4">
        <h3 className="text-xs font-bold text-gray-800">Default delivery address <span className="font-normal text-gray-400">(optional)</span></h3>
        <p className="mt-1 text-[11px] text-gray-400">Leave blank to keep your address unchanged. Country is set to Nigeria.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label htmlFor="profile-street" className="mb-1 block text-[11px] font-semibold text-gray-600">Street address</label><input id="profile-street" {...register('street')} autoComplete="street-address" className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-tw-blue" />{errors.street && <p role="alert" className="mt-1 text-xs text-red-600">{errors.street.message}</p>}</div>
          <div><label htmlFor="profile-city" className="mb-1 block text-[11px] font-semibold text-gray-600">City</label><input id="profile-city" {...register('city')} autoComplete="address-level2" className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-tw-blue" />{errors.city && <p role="alert" className="mt-1 text-xs text-red-600">{errors.city.message}</p>}</div>
          <div><label htmlFor="profile-state" className="mb-1 block text-[11px] font-semibold text-gray-600">State</label><input id="profile-state" {...register('state')} autoComplete="address-level1" className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-tw-blue" />{errors.state && <p role="alert" className="mt-1 text-xs text-red-600">{errors.state.message}</p>}</div>
        </div>
        {addressLoading && <p className="mt-2 text-[11px] text-gray-400">Loading saved address…</p>}
      </div>

      {(imageError || saveError) && <p role="alert" className="text-xs text-red-600">{imageError || saveError}</p>}

      <div className="flex justify-end">
        <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-lg bg-tw-blue px-4 text-xs font-bold text-white hover:bg-tw-blue-dark disabled:opacity-60">
          {isSubmitting ? <MiniSpinner size={15} /> : <Save size={15} />}
          {isSubmitting ? 'Saving…' : 'Save profile'}
        </button>
      </div>
      <AdminToast toast={toast} onDismiss={dismissToast} />
    </form>
  )
}
