import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type ModalWrapperProps = HTMLAttributes<HTMLDivElement> & {
  onClose?: () => void
  width?: number
}

export default function ModalWrapper({ className, onClose, width, children, ...props }: ModalWrapperProps) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className={cn(
          'w-full rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-xl',
          className,
        )}
        style={width ? { maxWidth: `${width}px` } : undefined}
        onClick={(event) => event.stopPropagation()}
        {...props}
      >
        {children}
      </div>
    </div>
  )
}
