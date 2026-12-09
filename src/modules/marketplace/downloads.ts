import { getFreshSupabaseAccessToken } from '@/integrations/supabase/client'

async function fetchProtectedAsset(url: string): Promise<Blob> {
  const accessToken = await getFreshSupabaseAccessToken(false)
  const response = await fetch(url, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
  })

  if (!response.ok) {
    const message = await response.text().catch(() => '')
    throw new Error(message || `Download failed (${response.status})`)
  }

  return response.blob()
}

function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const objectUrl = window.URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = fileName
  anchor.click()
  window.URL.revokeObjectURL(objectUrl)
}

export async function downloadTemplatePdf(params: { slug: string; workspaceId?: string | null }): Promise<void> {
  const search = new URLSearchParams({ slug: params.slug })
  if (params.workspaceId) search.set('workspace_id', params.workspaceId)
  const blob = await fetchProtectedAsset(`/api/templates/pdf?${search.toString()}`)
  triggerBrowserDownload(blob, `${params.slug}.pdf`)
}

export async function downloadTemplateHtml(params: { slug: string; workspaceId?: string | null }): Promise<void> {
  const search = new URLSearchParams({ slug: params.slug })
  if (params.workspaceId) search.set('workspace_id', params.workspaceId)
  const blob = await fetchProtectedAsset(`/api/templates/html?${search.toString()}`)
  triggerBrowserDownload(blob, `${params.slug}.html`)
}
