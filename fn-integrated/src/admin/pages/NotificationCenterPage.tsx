// src/admin/pages/NotificationCenterPage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, FilterChips, Toast } from '@/pods/ui'
import { useToast } from '@/admin/hooks'

type Channel = 'Platform' | 'Templates' | 'Playbooks' | 'Uniform' | 'Affiliate' | 'System'
type EventType = 'signup' | 'payment' | 'refund' | 'click' | 'ticket' | 'coupon' | 'domain' | 'upgrade' | 'churn'

interface Notification {
  id: number
  channel: Channel
  type: EventType
  title: string
  detail: string
  time: string
  read: boolean
  amount?: string
}

const CHANNEL_COLORS: Record<Channel, string> = {
  Platform: '#6C3FC5', Templates: '#C8A94A', Playbooks: '#0F7B6C',
  Uniform: '#E67E22', Affiliate: '#1E5FAD', System: '#6B7280',
}

const TYPE_ICONS: Record<EventType, string> = {
  signup: '👤', payment: '💰', refund: '↩️', click: '🔗',
  ticket: '🎫', coupon: '🏷️', domain: '🌐', upgrade: '⬆️', churn: '⚠️',
}

const ALL_NOTIFICATIONS: Notification[] = [
  { id:1,  channel:'Platform',  type:'upgrade',  title:'Portfolio upgrade',          detail:'Anika P. upgraded from Funded → Portfolio',             time:'4 min ago',   read:false, amount:'$249.99'  },
  { id:2,  channel:'Uniform',   type:'payment',  title:'Uniform order placed',       detail:'Marcus F. — Hoodie XL + Tee L · Order #U041',           time:'6 min ago',   read:false, amount:'$99.98'   },
  { id:3,  channel:'Platform',  type:'signup',   title:'New Nest signup',            detail:'Demi L. activated The Nest plan',                        time:'31 min ago',  read:false, amount:'$29.99'   },
  { id:4,  channel:'Affiliate', type:'click',    title:'Affiliate click — REF-SARAH04', detail:'Click from Sarah K.\'s link · Product: Funded plan', time:'44 min ago',  read:true  },
  { id:5,  channel:'Playbooks', type:'payment',  title:'Playbook purchase',          detail:'Noah K. — GTM Playbook · Order #PB-092',                time:'52 min ago',  read:false, amount:'$29.99'   },
  { id:6,  channel:'Templates', type:'payment',  title:'Template bundle sold',       detail:'Priya S. — Template Bundle (all 10) · Gumroad',         time:'1 hr ago',    read:true,  amount:'$89.99'   },
  { id:7,  channel:'Platform',  type:'churn',    title:'Churn risk flagged',         detail:'Sofia R. — Funded plan · 14 days no login',             time:'2 hr ago',    read:false  },
  { id:8,  channel:'System',    type:'domain',   title:'SSL cert expiring',          detail:'StartupLaunchpad — launchpad.io cert expires in 22 days','time':'3 hr ago',  read:true   },
  { id:9,  channel:'Platform',  type:'refund',   title:'Refund request',             detail:'Sofia R. — Funded plan · $99.99 · Reason: not using',   time:'3 hr ago',    read:false, amount:'-$99.99'  },
  { id:10, channel:'System',    type:'coupon',   title:'Coupon near cap',            detail:'FUNDED30 — 37/50 uses (74%) · expires May 01',          time:'5 hr ago',    read:true   },
  { id:11, channel:'Affiliate', type:'payment',  title:'Affiliate conversion',       detail:'Lena B. (REF-LENAB) — Portfolio conversion · $412 commission due', 'time':'6 hr ago', read:true, amount:'$249.99' },
  { id:12, channel:'System',    type:'ticket',   title:'Support ticket opened',      detail:'StartupLaunchpad — #T-041 · Urgent · Playbook access bug', time:'Yesterday', read:true   },
  { id:13, channel:'Uniform',   type:'payment',  title:'Uniform order shipped',      detail:'Priya S. — Cap + Tee Bundle · Printful fulfilled',      time:'Yesterday',   read:true,  amount:'$54.99'   },
  { id:14, channel:'Templates', type:'payment',  title:'Template single sold',       detail:'Noah K. — Pitch Deck Kit · TPL-002 · Gumroad',          time:'Yesterday',   read:true,  amount:'$9.99'    },
  { id:15, channel:'Platform',  type:'upgrade',  title:'TechFounders plan upgrade',  detail:'TechFounders partner upgraded Starter → Growth',        time:'2 days ago',  read:true   },
]

const CHANNEL_FILTERS = ['All','Platform','Templates','Playbooks','Uniform','Affiliate','System']
const TYPE_FILTERS     = ['All','payment','signup','refund','upgrade','churn','click','ticket','coupon','domain']

export default function NotificationCenterPage() {
  const [notifications, setNotifications] = useState(ALL_NOTIFICATIONS)
  const [channelF, setChannelF] = useState('All')
  const [typeF, setTypeF]       = useState('All')
  const [showUnread, setShowUnread] = useState(false)
  const { toast, msg, visible }  = useToast()

  const unreadCount = notifications.filter(n => !n.read).length

  const filtered = notifications.filter(n => {
    if (channelF !== 'All' && n.channel !== channelF) return false
    if (typeF !== 'All' && n.type !== typeF) return false
    if (showUnread && n.read) return false
    return true
  })

  const markRead = (id: number) =>
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    toast('All notifications marked as read')
  }

  return (
    <>
      <AdminTopbar title="Notification Center" />
      <div className="fn-page">
        <div className="ph">
          <div>
            <div className="pt">Notification Center</div>
            <div className="ps">Full audit log · all 5 revenue channels · real-time events</div>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="bot" onClick={() => setShowUnread(!showUnread)}>
              {showUnread ? 'Show all' : `Unread only (${unreadCount})`}
            </button>
            <button className="bot" onClick={markAllRead}>Mark all read</button>
          </div>
        </div>

        <StatGrid cols={5}>
          <StatCard label="Total Events (24h)"  value="47"   change="across all channels"  color="pu" />
          <StatCard label="Unread"              value={String(unreadCount)} change="need attention"    color="re" changeCls="neg" />
          <StatCard label="Payments"            value="12"   change="$1,840 today"          color="gr" />
          <StatCard label="Churn signals"       value="1"    change="Sofia R. flagged"      color="go" changeCls="neg" />
          <StatCard label="System alerts"       value="3"    change="SSL + coupon + ticket" color="bl" />
        </StatGrid>

        {/* Channel filter */}
        <div style={{ marginBottom:10 }}>
          <div style={{ fontSize:11, fontWeight:600, color:'var(--mu)', marginBottom:6, textTransform:'uppercase', letterSpacing:'.06em' }}>Channel</div>
          <FilterChips options={CHANNEL_FILTERS} active={channelF} onChange={setChannelF} />
        </div>
        {/* Type filter */}
        <div style={{ marginBottom:14 }}>
          <div style={{ fontSize:11, fontWeight:600, color:'var(--mu)', marginBottom:6, textTransform:'uppercase', letterSpacing:'.06em' }}>Event type</div>
          <FilterChips options={TYPE_FILTERS} active={typeF} onChange={setTypeF} />
        </div>

        <div className="ss" style={{ overflow:'hidden' }}>
          <div className="ssh" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <div><h3>Event feed</h3><p>{filtered.length} events shown</p></div>
          </div>
          <div>
            {filtered.length === 0 && (
              <div style={{ padding:40, textAlign:'center', color:'var(--mu)', fontSize:13 }}>No notifications match your filters</div>
            )}
            {filtered.map((n, i) => (
              <div
                key={n.id}
                onClick={() => markRead(n.id)}
                style={{
                  display:'flex', alignItems:'flex-start', gap:12, padding:'13px 18px',
                  borderBottom: i < filtered.length-1 ? '1px solid rgba(108,63,197,.06)' : 'none',
                  background: n.read ? 'transparent' : 'rgba(108,63,197,.03)',
                  cursor: n.read ? 'default' : 'pointer',
                  transition:'background .15s',
                }}
              >
                {/* Unread dot */}
                <div style={{ width:7, height:7, borderRadius:'50%', background: n.read ? 'transparent' : 'var(--pu)', marginTop:6, flexShrink:0 }} />

                {/* Channel colour + type icon */}
                <div style={{ width:30, height:30, borderRadius:8, background: CHANNEL_COLORS[n.channel] + '18', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, flexShrink:0 }}>
                  {TYPE_ICONS[n.type]}
                </div>

                {/* Content */}
                <div style={{ flex:1 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:2 }}>
                    <span style={{ fontSize:13, fontWeight: n.read ? 400 : 600, color:'var(--tx)' }}>{n.title}</span>
                    <span style={{ display:'inline-flex', padding:'1px 7px', borderRadius:10, fontSize:9, fontWeight:700, background: CHANNEL_COLORS[n.channel] + '18', color: CHANNEL_COLORS[n.channel] }}>
                      {n.channel}
                    </span>
                    {n.amount && (
                      <span style={{ fontSize:12, fontWeight:700, color: n.amount.startsWith('-') ? '#DC2626' : '#16A34A', marginLeft:'auto' }}>
                        {n.amount}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize:12, color:'var(--mu)' }}>{n.detail}</div>
                </div>

                {/* Time */}
                <div style={{ fontSize:10, color:'var(--mu)', flexShrink:0, marginTop:3 }}>{n.time}</div>
              </div>
            ))}
          </div>
        </div>

        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
