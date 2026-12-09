import type { ShareTemplate } from '../types'

export function getShareTemplates(link: string): ShareTemplate[] {
  return [
    {
      id: 'generic-1',
      label: 'Unfair advantage',
      text: `This tool is basically unfair advantage for founders -> ${link}`,
    },
    {
      id: 'generic-2',
      label: 'Worth using',
      text: `If you're building anything, this is worth using -> ${link}`,
    },
    {
      id: 'generic-3',
      label: 'Actually helps',
      text: `Found something that actually helps founders win -> ${link}`,
    },
  ]
}
