'use client'

import { ShieldCheck } from 'lucide-react'

export default function TechwareLoader({ title = 'Verifying secure access', message = 'Preparing your Techware workspace…' }: { title?: string; message?: string }) {
  return <div role="status" aria-live="polite" className="fixed inset-0 z-[120] grid place-items-center overflow-hidden bg-[#081735] px-5 text-white">
    <div className="absolute -left-24 -top-28 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl"/><div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl"/>
    <div className="relative flex w-full max-w-sm flex-col items-center text-center">
      <div className="relative grid h-28 w-28 place-items-center">
        <span className="absolute inset-0 rounded-[30px] border border-blue-300/25 animate-ping [animation-duration:2.4s]"/>
        <span className="absolute inset-2 rounded-[26px] border border-cyan-300/40 animate-[spin_5s_linear_infinite]"/>
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[#1d4ed8] shadow-[0_0_50px_rgba(29,78,216,.55)]"><ShieldCheck size={34} strokeWidth={1.8}/></span>
        <span className="absolute -right-1 top-4 h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_14px_rgba(52,211,153,.9)] animate-pulse"/>
      </div>
      <p className="mt-5 text-sm font-black tracking-[.28em]">TECHWARE<span className="text-cyan-300">.</span></p>
      <h2 className="mt-8 text-xl font-extrabold">{title}</h2><p className="mt-2 text-sm text-blue-100/65">{message}</p>
      <div className="mt-7 h-1 w-48 overflow-hidden rounded-full bg-white/10"><span className="block h-full w-1/3 rounded-full bg-gradient-to-r from-blue-500 via-cyan-300 to-emerald-300 animate-[loader-sweep_1.2s_ease-in-out_infinite]"/></div>
      <style jsx>{`@keyframes loader-sweep { 0% { transform: translateX(-120%); } 100% { transform: translateX(420%); } }`}</style>
    </div>
  </div>
}
