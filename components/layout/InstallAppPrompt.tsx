'use client'

import { useEffect, useState } from 'react'
import { Download, Share, X } from 'lucide-react'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const DISMISS_KEY = 'techware-install-prompt-dismissed-until'

export default function InstallAppPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null)
  const [isIos, setIsIos] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [visible, setVisible] = useState(false)
  const [showIosSteps, setShowIosSteps] = useState(false)

  useEffect(() => {
    const wasDismissed = () => {
      try { return Number(localStorage.getItem(DISMISS_KEY) || 0) > Date.now() } catch { return false }
    }
    const standalone = window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    setIsInstalled(standalone)

    const userAgent = window.navigator.userAgent
    const iosDevice = /iPad|iPhone|iPod/.test(userAgent) || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
    setIsIos(iosDevice)
    if (iosDevice && !standalone && !wasDismissed()) setVisible(true)

    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    }

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      if (wasDismissed()) return
      setInstallEvent(event as InstallPromptEvent)
      setVisible(true)
    }
    const onInstalled = () => {
      setIsInstalled(true)
      setVisible(false)
      setInstallEvent(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  function dismiss() {
    setVisible(false)
    setShowIosSteps(false)
    try { localStorage.setItem(DISMISS_KEY, String(Date.now() + 7 * 24 * 60 * 60 * 1000)) } catch { /* storage may be unavailable */ }
  }

  async function install() {
    if (isIos) { setShowIosSteps(true); return }
    if (!installEvent) return
    const event = installEvent
    setInstallEvent(null)
    await event.prompt()
    const choice = await event.userChoice
    setVisible(false)
    if (choice.outcome === 'accepted') setIsInstalled(true)
  }

  if (isInstalled || !visible || (!installEvent && !isIos)) return null

  return <aside role="region" aria-label="Install Techware" className="fixed bottom-4 right-4 z-[110] w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
    <div className="flex items-start gap-3 p-4">
      <img src="/icons/techware-192.png" alt="" className="h-11 w-11 rounded-xl"/>
      <div className="min-w-0 flex-1"><h2 className="text-sm font-extrabold text-[#0b1b3f]">Install Techware</h2><p className="mt-1 text-xs leading-5 text-slate-500">Add Techware to your home screen for quick access to the marketplace.</p></div>
      <button type="button" onClick={dismiss} aria-label="Dismiss install prompt" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-50"><X size={16}/></button>
    </div>
    {showIosSteps ? <div className="border-t border-slate-100 bg-slate-50 px-4 py-3"><p className="text-xs leading-5 text-slate-600">In Safari, tap <Share size={13} className="mx-0.5 inline align-text-bottom"/> <b>Share</b>, then choose <b>Add to Home Screen</b>.</p><button type="button" onClick={dismiss} className="mt-2 text-xs font-bold text-blue-700">Got it</button></div> : <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-4 py-3"><button type="button" onClick={() => void install()} className="inline-flex h-9 items-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white hover:bg-blue-800"><Download size={14}/>{isIos ? 'How to install' : 'Install app'}</button></div>}
  </aside>
}
