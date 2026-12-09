import type { MouseEventHandler } from 'react'

type PurchaseButtonProps = {
  label: string
  onClick: MouseEventHandler<HTMLButtonElement>
  disabled?: boolean
}

export default function PurchaseButton({ label, onClick, disabled }: PurchaseButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center rounded-full px-5 py-3 text-sm font-semibold transition-colors ${
        disabled
          ? 'cursor-not-allowed bg-[#e9dfff] text-[#8a7fb1]'
          : 'bg-[#6d28d9] text-white hover:bg-[#5b21b6]'
      }`}
    >
      {label}
    </button>
  )
}
