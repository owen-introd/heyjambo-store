// src/admin/pages/AiInsightsPage.tsx
'use client'
import { useState, useRef, useEffect } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, TwoCol, ProgBar, Skeleton, Toast } from '@/pods/ui'
import { useToast } from '@/admin/hooks'

interface Message { role: 'user' | 'assistant'; content: string }

const QUICK_PROMPTS = [
  'Why did March revenue drop?',
  'Who are my top churn risks right now?',
  'Which affiliate is underperforming?',
  'What should I focus on this week?',
  'Compare Uniform vs Platform growth',
]

const WEEKLY_INSIGHTS = [
  { label: 'MRR trajectory',         value: '$18,317 → est. $22,400',    trend: 'up',   detail: '↑ 22% — Portfolio upgrades driving' },
  { label: 'Churn risks',            value: '3 members flagged',          trend: 'warn', detail: 'Noah K., Sofia R., Demi L. — low login' },
  { label: 'Best performer',         value: 'Founders Uniform',           trend: 'up',   detail: '↑ 44% — fastest growing channel' },
  { label: 'Underperformer',         value: 'Template singles',           trend: 'down', detail: '↓ 8% vs last month — bundle cannibalising' },
  { label: 'Best affiliate',         value: 'Sarah K. (REF-SARAH04)',     trend: 'up',   detail: '32 conversions · $432 commission due' },
  { label: 'Channel mix shift',      value: 'Uniform now 12% of total',   trend: 'up',   detail: 'Was 6% in Jan — apparel accelerating' },
]

export default function AiInsightsPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hi Owento 👋 I've analysed your FoundersNest data across all 5 channels. Ask me anything — revenue trends, churn risks, affiliate performance, or what to prioritise this week.",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const { toast, msg, visible } = useToast()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (text: string) => {
    if (!text.trim() || loading) return
    const userMsg: Message = { role: 'user', content: text }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const history = [...messages, userMsg].map(m => ({
        role: m.role,
        content: m.content,
      }))

      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          system: `You are an AI business analyst for FoundersNest, a SaaS platform run by Owento. 
You have access to the following live metrics for March 2026:
- Platform MRR: $18,317 (↑ 22%) · 171 members across 4 tiers (Nest $29.99, Funded $99.99, Portfolio $249.99, Ecosystem custom)
- Template sales: $2,870 (↑ 18%) · 287 singles + 47 bundles
- Playbook sales: $1,640 (↑ 31%) · 64 individual + 33 bundles
- Founders Uniform: $3,210 (↑ 44%) · 91 orders · 184 items shipped
- Ecosystem pipeline: 4 deals · ~$4,200/mo est.
- Total revenue: $26,037 (↑ 26%)
- Active affiliates: Sarah K. (32 conv), Tyler K. (29 conv), Marcus J. (18 conv), Lena B. (11 conv — payout due)
- Churn risk signals: Noah K. (Portfolio, last login 9 days ago), Sofia R. (refunded Funded), Demi L. (Nest, no templates opened)
- Integrations: Stripe, Printful, Gumroad, AppSumo, Shopify, Make.com (7 scenarios), n8n (5 workflows), Customer.io (2,841 subs, 34.2% open rate)
Answer concisely and directly. Use specific numbers from the data. If asked about something not in the data, say so. Keep responses under 200 words. Format with bullet points when listing multiple items.`,
          messages: history,
        }),
      })

      const data = await res.json()
      const reply = data.content?.[0]?.text ?? 'Sorry, I could not generate a response.'
      setMessages(prev => [...prev, { role: 'assistant', content: reply }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'API error — check your connection and try again.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <AdminTopbar title="AI Insights" />
      <div className="fn-page">
        <div className="ph">
          <div>
            <div className="pt">AI Insights</div>
            <div className="ps">Claude-powered analysis · powered by Anthropic API · March 2026</div>
          </div>
          <button className="bot" onClick={() => toast('Generating weekly report...')}>Export report</button>
        </div>

        {/* Weekly digest */}
        <div className="cc" style={{ marginBottom: 20 }}>
          <div className="stl" style={{ marginBottom: 14 }}>Weekly digest — auto-generated</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {WEEKLY_INSIGHTS.map(i => (
              <div key={i.label} style={{ padding: '12px 14px', border: '1px solid var(--bd)', borderRadius: 10, borderLeft: `3px solid ${i.trend === 'up' ? '#22C55E' : i.trend === 'down' ? '#EF4444' : '#F59E0B'}` }}>
                <div style={{ fontSize: 10, color: 'var(--mu)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4 }}>{i.label}</div>
                <div style={{ fontFamily: 'var(--pp)', fontSize: 13, fontWeight: 700, marginBottom: 3 }}>{i.value}</div>
                <div style={{ fontSize: 11, color: 'var(--mu)' }}>{i.detail}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Conversational AI */}
        <div className="ss">
          <div className="ssh">
            <h3>Ask the AI analyst</h3>
            <p>Grounded in your live platform data — not hallucinated</p>
          </div>

          {/* Chat history */}
          <div style={{ padding: '14px 18px', maxHeight: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '78%',
                  padding: '10px 14px',
                  borderRadius: m.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                  background: m.role === 'user' ? 'var(--pu)' : '#F8F7FC',
                  color: m.role === 'user' ? '#fff' : 'var(--tx)',
                  fontSize: 13,
                  lineHeight: 1.55,
                  border: m.role === 'assistant' ? '1px solid var(--bd)' : 'none',
                  whiteSpace: 'pre-wrap',
                }}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div style={{ padding: '10px 14px', borderRadius: '12px 12px 12px 2px', background: '#F8F7FC', border: '1px solid var(--bd)' }}>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                    {[0, 1, 2].map(j => (
                      <div key={j} style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--pu)', opacity: 0.4, animation: `fnpulse 1.2s ${j * 0.2}s infinite` }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick prompts */}
          <div style={{ padding: '0 18px 12px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {QUICK_PROMPTS.map(p => (
              <button key={p} className="bot" style={{ height: 28, fontSize: 11 }} onClick={() => send(p)} disabled={loading}>
                {p}
              </button>
            ))}
          </div>

          {/* Input */}
          <div style={{ padding: '0 18px 18px', display: 'flex', gap: 10 }}>
            <div className="compose-area" style={{ flex: 1, marginBottom: 0 }}>
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
                placeholder="Ask anything about your revenue, members, or growth..."
                style={{ minHeight: 44, maxHeight: 100 }}
              />
            </div>
            <button className="bpr" onClick={() => send(input)} disabled={loading || !input.trim()} style={{ height: 44, alignSelf: 'flex-end' }}>
              {loading ? '...' : 'Ask'}
            </button>
          </div>
        </div>

        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
