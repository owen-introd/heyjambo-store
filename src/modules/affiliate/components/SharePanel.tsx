import { useState } from 'react'
import { Copy, Link2, Linkedin, Mail, Share2, Twitter } from 'lucide-react'
import type { ShareTemplate } from '../types'

type SharePanelProps = {
  link: string
  templates: ShareTemplate[]
  onCopyLink?: () => Promise<void> | void
  onCopyTemplate?: (template: ShareTemplate) => Promise<void> | void
  onShareTemplate?: (template: ShareTemplate, platform: 'linkedin' | 'x' | 'email') => Promise<void> | void
}

function shareUrl(platform: 'linkedin' | 'x' | 'email', text: string, link: string): string {
  const encodedText = encodeURIComponent(text)
  const encodedLink = encodeURIComponent(link)
  if (platform === 'linkedin') {
    return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedLink}`
  }
  if (platform === 'email') {
    return `mailto:?subject=${encodeURIComponent('FoundersNest for founders')}&body=${encodedText}`
  }
  return `https://twitter.com/intent/tweet?text=${encodedText}`
}

export function SharePanel({
  link,
  templates,
  onCopyLink,
  onCopyTemplate,
  onShareTemplate,
}: SharePanelProps) {
  const [copied, setCopied] = useState<string | null>(null)

  const copyText = async (key: string, text: string, callback?: () => Promise<void> | void) => {
    await navigator.clipboard.writeText(text)
    setCopied(key)
    window.setTimeout(() => setCopied(null), 1500)
    if (callback) await callback()
  }

  return (
    <section className="rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Share panel</p>
          <h3 className="mt-1 text-[1.25rem] font-black tracking-[-0.04em] text-[color:var(--text-dark)]">Share once, compound conversions</h3>
        </div>
        <button
          type="button"
          onClick={() => void copyText('link', link, onCopyLink)}
          className="inline-flex items-center gap-2 rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface-2)] px-3 py-2 text-sm font-semibold text-[color:var(--primary-dark)]"
        >
          <Link2 size={16} />
          {copied === 'link' ? 'Copied link' : 'Copy link'}
        </button>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {templates.map((template) => (
          <article key={template.id} className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface-2)] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{template.label}</p>
            <p className="mt-3 text-sm leading-6 text-[color:var(--text-mid)]">{template.text}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copyText(`copy-${template.id}`, template.text, () => onCopyTemplate?.(template))}
                className="inline-flex items-center gap-2 rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-2 text-xs font-semibold text-[color:var(--primary-dark)]"
              >
                <Copy size={13} />
                {copied === `copy-${template.id}` ? 'Copied' : 'Copy'}
              </button>
              <a
                href={shareUrl('linkedin', template.text, link)}
                target="_blank"
                rel="noreferrer"
                onClick={() => void onShareTemplate?.(template, 'linkedin')}
                className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-2 text-xs font-semibold text-[#2f6eb6]"
              >
                <Linkedin size={13} />
                LinkedIn
              </a>
              <a
                href={shareUrl('x', template.text, link)}
                target="_blank"
                rel="noreferrer"
                onClick={() => void onShareTemplate?.(template, 'x')}
                className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-2 text-xs font-semibold text-[#111827]"
              >
                <Twitter size={13} />
                X
              </a>
              <a
                href={shareUrl('email', template.text, link)}
                onClick={() => void onShareTemplate?.(template, 'email')}
                className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-2 text-xs font-semibold text-[color:var(--primary-dark)]"
              >
                <Mail size={13} />
                Email
              </a>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs text-[color:var(--text-mid)]">
        <Share2 size={14} />
        Use multiple messages, not one generic referral blast. Different audiences convert on different framing.
      </div>
    </section>
  )
}
