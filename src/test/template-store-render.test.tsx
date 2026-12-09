import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import TemplateStore from '@/components/landing/TemplateStore'

describe('TemplateStore embedded in playbook page', () => {
  it('renders section heading', () => {
    render(<TemplateStore />)
    expect(screen.getByText(/Built for startup grant applications/)).toBeTruthy()
  })
  it('renders all 3 curated template card names', () => {
    render(<TemplateStore />)
    expect(screen.getByText('Startup Funding KPI Tracker')).toBeTruthy()
    expect(screen.getByText('Startup Strategic Roadmap for Funding Applications')).toBeTruthy()
    expect(screen.getByText('Startup Mission Statement Builder')).toBeTruthy()
  })
  it('renders Included badges for included templates', () => {
    render(<TemplateStore />)
    const includedBadges = screen.getAllByText(/Included/)
    expect(includedBadges.length).toBeGreaterThan(0)
  })
})
