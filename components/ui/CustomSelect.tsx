'use client'

import * as SelectPrimitive from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'

export type CustomSelectOption = { value: string; label: string; disabled?: boolean }

type CustomSelectProps = {
  value: string
  options: CustomSelectOption[]
  onValueChange: (value: string) => void
  placeholder?: string
  ariaLabel: string
  name?: string
  required?: boolean
  disabled?: boolean
  triggerClassName?: string
}

export default function CustomSelect({
  value,
  options,
  onValueChange,
  placeholder = 'Choose an option',
  ariaLabel,
  name,
  required,
  disabled,
  triggerClassName = '',
}: CustomSelectProps) {
  return (
    <SelectPrimitive.Root value={value || undefined} onValueChange={onValueChange} name={name} required={required} disabled={disabled}>
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={`group flex min-h-10 w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm text-slate-700 shadow-sm outline-none transition hover:border-blue-300 hover:bg-blue-50/40 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 data-[placeholder]:text-slate-400 disabled:cursor-not-allowed disabled:opacity-50 ${triggerClassName}`}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon asChild><ChevronDown size={16} className="shrink-0 text-slate-400 transition group-data-[state=open]:rotate-180 group-data-[state=open]:text-blue-600" /></SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content position="popper" sideOffset={6} align="start" className="z-[150] max-h-[var(--radix-select-content-available-height)] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-slate-100 bg-white p-1.5 shadow-[0_16px_50px_rgba(15,35,75,.16)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <SelectPrimitive.Viewport className="max-h-[var(--radix-select-content-available-height)] overflow-y-auto">
            {options.filter((option) => option.value !== '').map((option) => (
              <SelectPrimitive.Item key={option.value} value={option.value} disabled={option.disabled} className="relative flex cursor-pointer select-none items-center rounded-lg py-2.5 pl-3 pr-9 text-sm text-slate-700 outline-none transition data-[highlighted]:bg-blue-50 data-[highlighted]:text-blue-800 data-[disabled]:pointer-events-none data-[disabled]:opacity-40">
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-3 inline-flex items-center text-blue-600"><Check size={15} strokeWidth={2.5} /></SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}
