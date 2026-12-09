import { commitInternalNavigation, hardNavigate } from '@/lib/navigationGuard'

export function navigateWithinApp(
  target: string,
  options?: {
    replace?: boolean
    scroll?: ScrollBehavior | false
  },
): void {
  if (typeof window === 'undefined') return

  const nextTarget = String(target || '').trim()
  if (!nextTarget) return

  const committed = commitInternalNavigation(nextTarget, {
    replace: options?.replace,
    scroll: options?.scroll,
    emitPopState: true,
  })
  if (committed) {
    return
  }

  hardNavigate(nextTarget)
}
