'use client'

import { useState } from 'react'
import CustomSelect from '@/components/ui/CustomSelect'
import { useSiteSettings } from '@/components/layout/SiteSettingsContext'

export default function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'opened'>('idle')
  const [subject, setSubject] = useState('')
  const { support_email: supportEmail } = useSiteSettings()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const values = new FormData(e.currentTarget)
    const fullName = [values.get('firstName'), values.get('lastName')].filter(Boolean).join(' ')
    const email = String(values.get('email') || '')
    const message = String(values.get('message') || '')
    const body = `Name: ${fullName}\nEmail: ${email}\nSubject: ${subject}\n\n${message}`
    window.location.href = `mailto:${supportEmail}?subject=${encodeURIComponent(`Techware contact: ${subject || 'General inquiry'}`)}&body=${encodeURIComponent(body)}`
    setStatus('opened')
  }

  if (status === 'opened') {
    return (
      <div className="bg-tw-grey rounded-2xl p-8 text-center space-y-3">
        <div className="w-14 h-14 rounded-full bg-tw-green/20 flex items-center justify-center mx-auto">
          <svg className="w-7 h-7 text-tw-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="font-bold text-tw-navy text-lg">Email draft opened</h3>
        <p className="text-sm text-gray-500">Send the message from your email app to reach {supportEmail}.</p>
        <button
          type="button"
          onClick={() => setStatus('idle')}
          className="text-sm text-tw-blue hover:underline"
        >
          Send another message
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="bg-tw-grey rounded-2xl p-6 space-y-4">
      <h3 className="font-bold text-tw-navy">Send us a message</h3>
      <div className="grid grid-cols-2 gap-3">
        <input
          required
          name="firstName"
          placeholder="First Name"
          className="col-span-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-tw-blue transition-all bg-white"
        />
        <input
          placeholder="Last Name"
          name="lastName"
          className="col-span-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-tw-blue transition-all bg-white"
        />
      </div>
      <input
        type="email"
        name="email"
        required
        placeholder="Email address"
        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-tw-blue transition-all bg-white"
      />
      <CustomSelect ariaLabel="Message subject" required value={subject} onValueChange={setSubject} placeholder="Select a subject" triggerClassName="border-gray-200 px-4 py-2.5" options={['Order issue', 'Product inquiry', 'Vendor application', 'Partnership', 'Other'].map((value) => ({ value, label: value }))} />
      <textarea
        name="message"
        rows={4}
        required
        placeholder="Your message..."
        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-tw-blue transition-all bg-white resize-none"
      />
      <button
        type="submit"
        className="btn-primary w-full justify-center py-3 disabled:opacity-70 disabled:cursor-not-allowed"
      >
        Send Message
      </button>
    </form>
  )
}
