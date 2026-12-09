'use client'

export default function MiniSpinner({ size = 16, className = '' }: { size?: number; className?: string }) {
  return <span role="status" aria-label="Loading" className={`relative inline-block shrink-0 text-current ${className}`} style={{ width: size, height: size }}>
    <span className="absolute inset-0 rounded-full border-2 border-current/20" />
    <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-r-current border-t-current" style={{ animationDuration: '700ms' }} />
    <span className="absolute inset-[38%] animate-pulse rounded-full bg-current" />
  </span>
}
