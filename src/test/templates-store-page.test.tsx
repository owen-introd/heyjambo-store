import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TEMPLATES } from '@/lib/templateStore'
import TemplatesStorePage from '@/pages/TemplatesStorePage'

vi.mock('@/components/MarketingChrome', () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/SeoHead', () => ({
  default: () => null,
}))

const mockOnGetStarted = vi.fn()
const mockOnNavigate = vi.fn()

function renderPage() {
  return render(<TemplatesStorePage onGetStarted={mockOnGetStarted} onNavigate={mockOnNavigate} />)
}

function getTemplateCard(name: string) {
  const titleButton = screen.getByRole('button', { name })
  const card = titleButton.closest('article')
  expect(card).not.toBeNull()
  return card as HTMLElement
}

describe('TemplatesStorePage', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/playbooks')
    window.localStorage.clear()
    mockOnGetStarted.mockReset()
    mockOnNavigate.mockReset()
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('renders the store hero and all ten template cards', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: /10 Startup Funding Templates/i })).toBeInTheDocument()
    expect(screen.getByText(/Showing 10 of 10 templates/i)).toBeInTheDocument()
    expect(screen.getAllByText(/Single template/i)).toHaveLength(TEMPLATES.length)
  })

  it('filters the grid by section and live search', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /^Compliance$/i }))
    expect(screen.getByText(/Showing 1 of 10 templates/i)).toBeInTheDocument()
    expect(screen.getByText(/Funding Compliance & Financial Reporting Checklist/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^All$/i }))
    fireEvent.change(screen.getByPlaceholderText(/Search templates/i), { target: { value: 'mission' } })
    expect(screen.getByText(/Showing 1 of 10 templates/i)).toBeInTheDocument()
    expect(screen.getByText(/Startup Mission Statement Builder/i)).toBeInTheDocument()
  })

  it('updates the pricing card when a template is added to the cart', () => {
    renderPage()

    fireEvent.click(screen.getAllByRole('button', { name: /Add to Cart/i })[0])

    expect(screen.getAllByText(/Startup Funding KPI Tracker/i).length).toBeGreaterThan(1)
    expect(
      screen.getByText(/Checkout opens the internal FoundersNest purchase flow for Startup Funding KPI Tracker/i),
    ).toBeInTheDocument()
  })

  it('switches to bundle and funded plans from the page CTAs', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /Grab the bundle/i }))
    expect(screen.getByText(/Bundle checkout includes all 10 templates in one Stripe-backed purchase/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Start Funded/i }))
    expect(screen.getByText(/Monthly access to the templates store plus the live funding engine/i)).toBeInTheDocument()
  })

  it('opens the preview modal with the full feature list', () => {
    renderPage()

    const card = getTemplateCard('Startup Funding KPI Tracker')
    fireEvent.click(within(card).getByRole('button', { name: /^Preview$/i }))

    const dialog = screen.getByRole('dialog', { name: /Startup Funding KPI Tracker/i })
    expect(within(dialog).getByText(/8 core business metrics with targets/i)).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: /^Close$/i })).toBeInTheDocument()
  })
})
