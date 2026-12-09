// src/whitelabel/pages/CommsHubPage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, Tabs, FilterChips, StatusBadge, Toast } from '@/pods/ui'
import { useToast } from '@/admin/hooks'

const TABS = [
  { id: 'sent',    label: 'Sent'     },
  { id: 'drafts',  label: 'Drafts'   },
  { id: 'compose', label: '+ Compose' },
]

const SENT = [
  { subject:'Welcome to your new platform!',        segment:'All',         recipients:3841, opens:2121, openRate:'55.2%', sent:'Mar 20', status:'Sent'      },
  { subject:'New playbooks available for your members', segment:'Growth+', recipients:2100, opens:987,  openRate:'47.0%', sent:'Mar 18', status:'Sent'      },
  { subject:'Product update: AI grant assistant',    segment:'Enterprise',  recipients:1459, opens:1024, openRate:'70.2%', sent:'Mar 15', status:'Sent'      },
  { subject:'March platform performance digest',     segment:'All',         recipients:3841, opens:1618, openRate:'42.1%', sent:'Mar 01', status:'Sent'      },
  { subject:'Seat limit warning — action needed',    segment:'StartupLaunchpad', recipients:489, opens:441, openRate:'90.2%', sent:'Mar 25', status:'Sent' },
]

const DRAFTS = [
  { subject:'April product roadmap preview',         segment:'All',         savedAt:'Mar 26', scheduledFor:null           },
  { subject:'FoundersNest template bundle offer',    segment:'Starter',     savedAt:'Mar 24', scheduledFor:'Apr 01 9am'   },
]

const SEGMENTS = [
  { id:'all',            label:'All partners',              count:14  },
  { id:'enterprise',     label:'Enterprise partners',       count:2   },
  { id:'growth',         label:'Growth partners',           count:6   },
  { id:'starter',        label:'Starter partners',          count:3   },
  { id:'at-risk',        label:'At-risk partners',          count:3   },
  { id:'onboarding',     label:'In onboarding',             count:3   },
  { id:'custom',         label:'Custom selection',          count:null },
]

export default function CommsHubPage() {
  const [tab, setTab]             = useState('sent')
  const [segment, setSegment]     = useState('all')
  const [subject, setSubject]     = useState('')
  const [body, setBody]           = useState('')
  const [schedule, setSchedule]   = useState(false)
  const [scheduleDate, setSchedDate] = useState('')
  const [sending, setSending]     = useState(false)
  const { toast, msg, visible }   = useToast()

  const sendMsg = async () => {
    if (!subject.trim() || !body.trim()) { toast('Subject and body required'); return }
    setSending(true)
    await new Promise(r => setTimeout(r, 800))
    setSending(false)
    toast(schedule ? `Message scheduled for ${scheduleDate}` : 'Message sent to all partners')
    setSubject(''); setBody('')
  }

  const selectedSeg = SEGMENTS.find(s => s.id === segment)

  return (
    <>
      <AdminTopbar title="Client Comms Hub" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Client Communication Hub</div><div className="ps">Message your partner clients in-platform · segmented sends · open rate tracking</div></div>
          <button className="bpr" onClick={() => setTab('compose')}>+ New message</button>
        </div>

        <StatGrid cols={4}>
          <StatCard label="Messages sent (30d)" value="4"      change="To 3,841 total recipients"   color="pu" />
          <StatCard label="Avg open rate"        value="51.1%"  change="↑ 12% above industry avg"   color="gr" />
          <StatCard label="Drafts"               value="2"      change="1 scheduled for Apr 01"      color="go" />
          <StatCard label="Best open rate"       value="90.2%"  change="Seat limit warning"          color="bl" />
        </StatGrid>

        <Tabs tabs={TABS} active={tab} onChange={setTab} />

        {/* ── Sent ── */}
        {tab === 'sent' && (
          <div className="tc">
            <table>
              <thead>
                <tr>
                  <th style={{width:'35%'}}>Subject</th><th style={{width:'18%'}}>Segment</th>
                  <th style={{width:'10%'}}>Recipients</th><th style={{width:'8%'}}>Opens</th>
                  <th style={{width:'10%'}}>Open rate</th><th style={{width:'10%'}}>Sent</th>
                  <th style={{width:'9%'}}>Status</th>
                </tr>
              </thead>
              <tbody>
                {SENT.map((s,i) => (
                  <tr key={i}>
                    <td style={{ fontWeight:500, fontSize:12 }}>{s.subject}</td>
                    <td><span className="bdg pu" style={{ fontSize:9 }}>{s.segment}</span></td>
                    <td style={{ fontWeight:600 }}>{s.recipients.toLocaleString()}</td>
                    <td style={{ color:'var(--mu)' }}>{s.opens.toLocaleString()}</td>
                    <td style={{ fontWeight:700, color: parseFloat(s.openRate) > 60 ? '#16A34A' : parseFloat(s.openRate) > 40 ? 'var(--tx)' : '#F59E0B' }}>{s.openRate}</td>
                    <td style={{ color:'var(--mu)', fontSize:11 }}>{s.sent}</td>
                    <td><span className="bdg green">{s.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Drafts ── */}
        {tab === 'drafts' && (
          <div className="tc">
            <table>
              <thead>
                <tr><th style={{width:'38%'}}>Subject</th><th>Segment</th><th>Saved</th><th>Scheduled for</th><th></th></tr>
              </thead>
              <tbody>
                {DRAFTS.map((d,i) => (
                  <tr key={i}>
                    <td style={{ fontWeight:500 }}>{d.subject}</td>
                    <td><span className="bdg pu" style={{ fontSize:9 }}>{d.segment}</span></td>
                    <td style={{ color:'var(--mu)', fontSize:11 }}>{d.savedAt}</td>
                    <td>{d.scheduledFor ? <span className="bdg go">{d.scheduledFor}</span> : <span style={{color:'var(--mu)',fontSize:11}}>—</span>}</td>
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="bot" style={{height:26,fontSize:11}} onClick={() => { setTab('compose'); setSubject(d.subject); }}>Edit</button>
                        <button className="bot" style={{height:26,fontSize:11}} onClick={() => toast('Draft deleted')}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Compose ── */}
        {tab === 'compose' && (
          <div className="ss">
            <div className="ssh"><h3>Compose message</h3><p>Send to all partners or a specific segment</p></div>
            <div className="ssb">
              {/* Segment picker */}
              <div className="fg" style={{ marginBottom:16 }}>
                <label>Send to</label>
                <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginTop:6 }}>
                  {SEGMENTS.map(s => (
                    <button
                      key={s.id}
                      onClick={() => setSegment(s.id)}
                      style={{
                        padding:'5px 12px', borderRadius:20, fontSize:11, fontWeight:500, cursor:'pointer',
                        border:`1px solid ${segment === s.id ? 'var(--pu)' : 'var(--bd)'}`,
                        background: segment === s.id ? 'var(--pu)' : '#fff',
                        color: segment === s.id ? '#fff' : 'var(--mu)',
                        transition:'all .15s',
                      }}
                    >
                      {s.label}{s.count !== null ? ` (${s.count})` : ''}
                    </button>
                  ))}
                </div>
                {selectedSeg?.count !== null && (
                  <div style={{ marginTop:8, fontSize:12, color:'var(--mu)' }}>
                    📬 This will reach <strong>{selectedSeg.count} partner{(selectedSeg.count ?? 0) > 1 ? 's' : ''}</strong>
                  </div>
                )}
              </div>

              <div className="fg" style={{ marginBottom:14 }}>
                <label>Subject line</label>
                <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. New features available for your members" />
              </div>

              <div className="fg" style={{ marginBottom:14 }}>
                <label>Message body</label>
                <textarea
                  value={body}
                  onChange={e => setBody(e.target.value)}
                  placeholder="Write your message to partners here..."
                  style={{ height:140, resize:'vertical' }}
                />
              </div>

              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
                <div className={`tog${schedule ? ' on' : ''}`} style={{ cursor:'pointer' }} onClick={() => setSchedule(!schedule)} />
                <span style={{ fontSize:12 }}>Schedule send</span>
                {schedule && (
                  <input type="datetime-local" value={scheduleDate} onChange={e => setSchedDate(e.target.value)} style={{ height:32, border:'1px solid var(--bd)', borderRadius:8, padding:'0 10px', fontSize:12, fontFamily:'var(--pp)' }} />
                )}
              </div>

              <div style={{ display:'flex', gap:8 }}>
                <button className="bpr" onClick={sendMsg} disabled={sending || !subject.trim() || !body.trim()}>
                  {sending ? 'Sending...' : schedule ? 'Schedule message' : 'Send now'}
                </button>
                <button className="bot" onClick={() => toast('Draft saved')}>Save draft</button>
              </div>
            </div>
          </div>
        )}

        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
