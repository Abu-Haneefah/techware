'use client'

import { useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Camera, Save } from 'lucide-react'
import MiniSpinner from '@/components/admin/MiniSpinner'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import CustomSelect from '@/components/ui/CustomSelect'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'

const schema = z.object({
  fullName: z.string().trim().min(2, 'Enter at least 2 characters').max(80, 'Name must be 80 characters or less'),
  gender: z.enum(['', 'female', 'male', 'non_binary', 'prefer_not_to_say']),
})

type Values = z.infer<typeof schema>

export default function SuperAdminProfileForm({
  userId,
  initialName,
  email,
  initialGender,
  initialAvatarUrl,
}: {
  userId: string
  initialName: string
  email: string
  initialGender: string | null
  initialAvatarUrl: string | null
}) {
  const router = useRouter()
  const fileInput = useRef<HTMLInputElement>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(initialAvatarUrl)
  const [photoError, setPhotoError] = useState('')
  const { toast, showToast, dismissToast } = useAdminToast()
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: initialName, gender: (initialGender || '') as Values['gender'] },
  })

  useEffect(() => {
    if (!photo) {
      setPreview(initialAvatarUrl)
      return
    }
    const objectUrl = URL.createObjectURL(photo)
    setPreview(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [photo, initialAvatarUrl])

  function choosePhoto(file?: File) {
    setPhotoError('')
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhoto(null)
      setPhotoError('Choose a JPG, PNG, or WebP image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhoto(null)
      setPhotoError('The image must be 5 MB or smaller.')
      return
    }
    setPhoto(file)
  }

  async function save(values: Values) {
    if (photoError) return
    let avatarUrl = initialAvatarUrl
    try {
      if (photo) {
        const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
        const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
        if (!cloudName || !uploadPreset) {
          setPhotoError('Profile photo uploads are not configured. Add the Cloudinary cloud name and unsigned preset.')
          return
        }
        const body = new FormData()
        body.append('file', photo)
        body.append('upload_preset', uploadPreset)
        body.append('folder', 'techware/profiles')
        const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, { method: 'POST', body })
        const result = await response.json() as { secure_url?: string; error?: { message?: string } }
        if (!response.ok || !result.secure_url) throw new Error(result.error?.message || 'Photo upload failed. Try again.')
        avatarUrl = result.secure_url
      }

      const supabase = createClient()
      const { error } = await supabase.from('profiles').update({
        full_name: values.fullName,
        gender: values.gender || null,
        avatar_url: avatarUrl,
      }).eq('id', userId)
      if (error) throw error

      await supabase.auth.updateUser({ data: { full_name: values.fullName, avatar_url: avatarUrl } })
      window.dispatchEvent(new CustomEvent('techware:profile-updated', { detail: { full_name: values.fullName, avatar_url: avatarUrl } }))
      window.dispatchEvent(new CustomEvent('techware:admin-profile-updated', { detail: { full_name: values.fullName, avatar_url: avatarUrl } }))
      showToast('success', 'Super admin profile updated.')
      router.refresh()
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Could not update your profile.')
    }
  }

  const displayName = initialName || 'Super Admin'

  return <>
    <form onSubmit={handleSubmit(save)} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-r from-[#0b1b3f] to-[#17376f] px-6 py-5 text-white">
        <p className="text-[10px] font-bold uppercase tracking-[.2em] text-blue-200">Techware · First vendor account</p>
        <h3 className="mt-1 text-lg font-extrabold">Admin profile</h3>
        <p className="mt-1 text-xs text-blue-100/70">Manage your personal details and profile photo.</p>
      </div>
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-2xl bg-blue-50 text-2xl font-black text-blue-700 ring-4 ring-blue-50">
            {preview ? <img src={preview} alt="Profile preview" className="h-full w-full object-cover" /> : displayName.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"><Camera size={15} /> Change profile photo</button>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => choosePhoto(event.target.files?.[0])} />
            <p className="mt-1.5 text-[11px] text-slate-400">JPG, PNG, or WebP · up to 5 MB</p>
          </div>
        </div>
        {photoError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{photoError}</p>}
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-xs font-bold text-slate-600">Full name
            <input {...register('fullName')} maxLength={80} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
            {errors.fullName && <span role="alert" className="mt-1 block text-xs font-medium text-rose-600">{errors.fullName.message}</span>}
          </label>
          <label className="block text-xs font-bold text-slate-600">Gender <span className="font-normal text-slate-400">(optional)</span>
            <Controller control={control} name="gender" render={({ field }) => <div className="mt-2"><CustomSelect
              value={field.value}
              onValueChange={field.onChange}
              ariaLabel="Super admin gender"
              placeholder="Prefer not to say"
              options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }, { value: 'non_binary', label: 'Non-binary' }, { value: 'prefer_not_to_say', label: 'Prefer not to say' }]}
            /></div>} />
          </label>
          <label className="block text-xs font-bold text-slate-600 sm:col-span-2">Google account email
            <input value={email} readOnly className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-500" />
            <span className="mt-1 block text-[11px] font-normal text-slate-400">Your sign-in email is managed by Google.</span>
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Super Admin · Techware</span>
          <button type="submit" disabled={isSubmitting} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1d4ed8] px-5 text-sm font-bold text-white shadow-lg shadow-blue-900/10 transition hover:bg-blue-800 disabled:opacity-60">
            {isSubmitting ? <MiniSpinner size={16} /> : <Save size={16} />}
            {isSubmitting ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </form>
    <AdminToast toast={toast} onDismiss={dismissToast} />
  </>
}
