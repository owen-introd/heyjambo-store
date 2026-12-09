// src/admin/pages/_data.ts
// Static display data used as fallback when API is unavailable (USE_MOCK_DATA=true)
// or during development before backend routes exist.
// Real data always comes from hooks → services → api-client.

import type {
  Order, PlatformPlan, Template, Playbook, ApparelItem,
  Coupon, UserRecord, Subscriber, Affiliate,
  SocialPlatform, NewsletterPlatform, AutomationFlow, EventLog,
  RevenueMixItem, StatCardData,
} from '@/admin/types'

export const DASHBOARD_STATS: StatCardData[] = [
  { label: 'Platform MRR',   value: '$18,317', change: '↑ 22% this month', color: 'pu' },
  { label: 'Template Sales', value: '$2,870',  change: '↑ 18%',            color: 'go' },
  { label: 'Playbook Sales', value: '$1,640',  change: '↑ 31%',            color: 'te' },
  { label: 'Uniform Sales',  value: '$3,210',  change: '↑ 44% — hottest',  color: 'co' },
  { label: 'Total Revenue',  value: '$26,037', change: '↑ 26% this month', color: 'dk' },
]

export const CHANNEL_CARDS = [
  { label: 'Platform',          value: '$18,317', sub: '171 active members',     cls: 'fn',    color: '#6C3FC5' },
  { label: 'Templates',         value: '$2,870',  sub: '287 singles + 47 bundles', cls: 'tm',  color: '#C8A94A' },
  { label: 'Playbooks',         value: '$1,640',  sub: '97 orders total',         cls: 'pb',   color: '#0F7B6C' },
  { label: 'Founders Uniform',  value: '$3,210',  sub: '184 items shipped',       cls: 'ap',   color: '#E67E22' },
  { label: 'Ecosystem pipeline',value: '4 deals', sub: '~$4,200/mo est.',         cls: 'total',color: '#E2C97A' },
]

export const REVENUE_MIX: RevenueMixItem[] = [
  { label: 'Platform MRR',    pct: 70, value: '$18,317', color: '#6C3FC5', cls: ''   },
  { label: 'Founders Uniform',pct: 12, value: '$3,210',  color: '#E67E22', cls: 'co' },
  { label: 'Templates',       pct: 11, value: '$2,870',  color: '#C8A94A', cls: 'go' },
  { label: 'Playbooks',       pct:  6, value: '$1,640',  color: '#0F7B6C', cls: 'te' },
  { label: 'Ecosystem (est.)',pct: 16, value: '$4,200',  color: '#1A1330', cls: 'dk' },
]

export const ACTIVITY_FEED = [
  { text: 'Marcus F. upgraded to Portfolio',        time: '8 min ago',  color: '#DCFCE7' },
  { text: 'New Uniform order — Hoodie XL × 2',     time: '22 min ago', color: '#FEF3EE' },
  { text: 'Template bundle sale — Sofia R.',        time: '41 min ago', color: '#FAF3DC' },
  { text: 'Affiliate REF-SARAH04 — 3 new clicks',  time: '1 hr ago',   color: '#EDE8FA' },
  { text: 'Playbook sale — Fundraising PB',         time: '2 hr ago',   color: '#E0F5F1' },
]

export const RECENT_ORDERS: Order[] = [
  { id: '#2095', date: 'Mar 25', customer: 'Anika P.',  product: 'Portfolio Plan',   channel: 'Platform', amount: '$249.99', status: 'Active'     },
  { id: '#U041', date: 'Mar 25', customer: 'Marcus F.', product: 'Hoodie XL + Tee L',channel: 'Uniform',  amount: '$99.98',  status: 'Shipped'    },
  { id: '#2094', date: 'Mar 25', customer: 'James R.',  product: 'Funded Plan',       channel: 'Platform', amount: '$99.99',  status: 'Active'     },
  { id: '#U040', date: 'Mar 25', customer: 'Sarah K.',  product: 'Uniform Bundle',    channel: 'Uniform',  amount: '$119.99', status: 'Processing' },
  { id: '#2093', date: 'Mar 25', customer: 'Luca T.',   product: 'Fundraising PB',    channel: 'Playbook', amount: '$29.99',  status: 'Complete'   },
  { id: '#2092', date: 'Mar 24', customer: 'Noah K.',   product: 'Pitch Deck Tmpl',   channel: 'Template', amount: '$9.99',   status: 'Complete'   },
  { id: '#U039', date: 'Mar 24', customer: 'Priya S.',  product: 'Cap + Tee Bundle',  channel: 'Uniform',  amount: '$54.99',  status: 'Shipped'    },
]

export const PLATFORM_PLANS: PlatformPlan[] = [
  { name: 'The Nest',   price: '$29.99/mo',  users: 84, mrr: '$2,519',  color: '#6C3FC5', cls: 'nest',      growth: '↑ 12' },
  { name: 'Funded',     price: '$99.99/mo',  users: 63, mrr: '$6,299',  color: '#C8A94A', cls: 'funded',    growth: '↑ 8'  },
  { name: 'Portfolio',  price: '$249.99/mo', users: 24, mrr: '$5,999',  color: '#0F7B6C', cls: 'portfolio', growth: '↑ 3'  },
  { name: 'Ecosystem',  price: 'Custom',     users:  4, mrr: '$3,500',  color: '#1A1330', cls: 'ecosystem', growth: '↑ 1'  },
]

export const TEMPLATES: Template[] = [
  { name: 'Pitch Deck Kit',           sku: 'TPL-001', price: '$9.99',  sales: 84, revenue: '$839',   status: 'Active'   },
  { name: 'Pitch Deck Template Kit',  sku: 'TPL-002', price: '$9.99',  sales: 39, revenue: '$389',   status: 'Active'   },
  { name: 'Investor Outreach Kit',    sku: 'TPL-003', price: '$9.99',  sales: 31, revenue: '$309',   status: 'Active'   },
  { name: 'Revenue Projections Model',sku: 'TPL-004', price: '$9.99',  sales: 28, revenue: '$279',   status: 'Active'   },
  { name: 'Cap Table Template',       sku: 'TPL-005', price: '$9.99',  sales: 24, revenue: '$239',   status: 'Active'   },
  { name: "Founder's SAFE Agreement", sku: 'TPL-006', price: '$9.99',  sales: 19, revenue: '$189',   status: 'Active'   },
  { name: 'Cold Email Sequences',     sku: 'TPL-007', price: '$9.99',  sales: 21, revenue: '$209',   status: 'Active'   },
  { name: 'Product-Market Fit Tracker',sku:'TPL-008', price: '$9.99',  sales: 18, revenue: '$179',   status: 'Draft'    },
  { name: 'Hiring Plan Builder',      sku: 'TPL-009', price: '$9.99',  sales: 14, revenue: '$139',   status: 'Draft'    },
  { name: 'Go-To-Market Planner',     sku: 'TPL-010', price: '$9.99',  sales: 11, revenue: '$109',   status: 'Draft'    },
  { name: 'Template Bundle — All 10', sku: 'BDL-001', price: '$89.99', sales: 47, revenue: '$4,229', status: 'Featured' },
]

export const PLAYBOOKS: Playbook[] = [
  { name: 'Fundraising Playbook',         sub: 'Pre-seed to Series A',        category: 'Funding', sales: 27, revenue: '$809', rating: '4.9', status: 'Live' },
  { name: 'GTM Playbook',                 sub: 'Launch strategy & growth loops',category: 'Growth', sales: 21, revenue: '$629', rating: '4.7', status: 'Live' },
  { name: 'Hiring Playbook',              sub: 'First 10 hires framework',     category: 'Team',    sales: 16, revenue: '$479', rating: '4.8', status: 'Live' },
  { name: 'Non-Dilutive Funding Playbook',sub: '',                             category: 'Funding', sales: 14, revenue: '$419', rating: '4.6', status: 'Live' },
]

export const PLAYBOOK_BUNDLES = [
  { name: 'Starter Bundle', includes: 'Fundraising + GTM',  price: '$49.99',  sales: 22, revenue: '$1,099', status: 'Live' },
  { name: 'Growth Bundle',  includes: 'All 4 playbooks',    price: '$99.99',  sales: 11, revenue: '$1,099', status: 'Live' },
]

export const APPAREL: ApparelItem[] = [
  { name: 'Founder Hoodie',       icon: '👕', sub: 'S/M/L/XL/XXL',              sku:'APP-001',    price:'$64.99',  sold:62,   revenue:'$4,029', stock:'In stock',  status:'Active'       },
  { name: 'Founder Tee',          icon: '👚', sub: 'S/M/L/XL',                  sku:'APP-002',    price:'$34.99',  sold:48,   revenue:'$1,679', stock:'In stock',  status:'Active'       },
  { name: 'Founder Cap',          icon: '🧢', sub: 'One size · Snapback',        sku:'APP-003',    price:'$29.99',  sold:34,   revenue:'$1,019', stock:'Low stock', status:'Active'       },
  { name: 'Founder Backpack',     icon: '🎒', sub: 'Premium canvas · logo emb.', sku:'APP-004',    price:'$79.99',  sold:18,   revenue:'$1,439', stock:'In stock',  status:'Active'       },
  { name: 'Founder Notebook',     icon: '📓', sub: 'A5 · hardcover · lined',     sku:'APP-005',    price:'$19.99',  sold:22,   revenue:'$439',   stock:'In stock',  status:'Active'       },
  { name: 'Uniform Starter Bundle',icon:'🎁', sub: 'Hoodie + Tee + Cap',         sku:'BDL-APP-01', price:'$119.99', sold:null, revenue:null,     stock:null,        status:'Coming soon'  },
]

export const ALL_ORDERS: Order[] = [
  ...RECENT_ORDERS,
  { id: '#2091', date: 'Mar 23', customer: 'Demi L.',    product: 'The Nest Plan',   channel: 'Platform', amount: '$29.99',  status: 'Active'     },
  { id: '#2090', date: 'Mar 22', customer: 'Chloe M.',   product: 'GTM Playbook',    channel: 'Playbook', amount: '$29.99',  status: 'Complete'   },
  { id: '#U038', date: 'Mar 22', customer: 'Tom R.',     product: 'Founder Cap',     channel: 'Uniform',  amount: '$29.99',  status: 'Shipped'    },
  { id: '#2089', date: 'Mar 21', customer: 'Kenji T.',   product: 'Template Bundle', channel: 'Template', amount: '$89.99',  status: 'Complete'   },
]

export const COUPONS: Coupon[] = [
  { code: 'LAUNCH50',   type: '% off',  value: '50%', applies: 'All channels',  uses: 84, limit: 100,  status: 'Active'  },
  { code: 'NEST20',     type: '% off',  value: '20%', applies: 'Platform only', uses: 42, limit: 200,  status: 'Active'  },
  { code: 'UNIFORM15',  type: '% off',  value: '15%', applies: 'Uniform only',  uses: 29, limit: 50,   status: 'Active'  },
  { code: 'PLAYBOOK10', type: 'Fixed',  value: '$10', applies: 'Playbooks',     uses: 18, limit: null, status: 'Active'  },
  { code: 'BUNDLE30',   type: '% off',  value: '30%', applies: 'All bundles',   uses: 11, limit: 25,   status: 'Expired' },
]

export const USERS: UserRecord[] = [
  { initials:'AF', name:'Anika P.',  email:'anika@co.uk',         plan:'Portfolio', joined:'Mar 25', status:'Active',  color:'#6C3FC5' },
  { initials:'MF', name:'Marcus F.', email:'marcus@startup.io',   plan:'Funded',    joined:'Mar 20', status:'Active',  color:'#0F7B6C' },
  { initials:'JR', name:'James R.',  email:'james@outlook.com',   plan:'Funded',    joined:'Mar 18', status:'Active',  color:'#1877F2' },
  { initials:'SK', name:'Sarah K.',  email:'sarah@creator.io',    plan:'The Nest',  joined:'Mar 14', status:'Active',  color:'#C8A94A' },
  { initials:'LT', name:'Luca T.',   email:'luca@fund.vc',        plan:'The Nest',  joined:'Mar 10', status:'Active',  color:'#E67E22' },
  { initials:'NK', name:'Noah K.',   email:'noah@techco.dev',     plan:'Portfolio', joined:'Mar 8',  status:'Churned', color:'#DC2626' },
]

export const SUBSCRIBERS: Subscriber[] = [
  { name: 'Portfolio onboarding — Day 1',   plan: 'Portfolio', count: 24,  openRate: '48%', status: 'Live'   },
  { name: 'Funded welcome sequence',         plan: 'Funded',    count: 312, openRate: '41%', status: 'Live'   },
  { name: 'The Nest drip (5-email)',          plan: 'The Nest',  count: 580, openRate: '36%', status: 'Live'   },
  { name: 'Uniform post-purchase',           plan: 'Uniform',   count: 91,  openRate: '38%', status: 'Live'   },
  { name: 'Uniform abandoned cart',          plan: 'Uniform',   count: 28,  openRate: '31%', status: 'Live'   },
  { name: 'Playbook Launch Drip',            plan: 'Playbook',  count: 201, openRate: '29%', status: 'Live'   },
  { name: 'Nest → Funded Upgrade Nudge',    plan: 'The Nest',  count: 84,  openRate: '26%', status: 'Paused' },
]

export const AFFILIATES: Affiliate[] = [
  { initials:'SK', name:'Sarah K.',  sub:'12k followers',    code:'REF-SARAH04', clicks:840, conv:32, topChannel:'Funded',    revenue:'$2,880', commission:'$432', status:'Active',     color:'#6C3FC5' },
  { initials:'TK', name:'Tyler K.',  sub:'Fashion/lifestyle', code:'REF-TYLE1',  clicks:612, conv:29, topChannel:'Uniform',   revenue:'$1,480', commission:'$222', status:'Active',     color:'#E67E22' },
  { initials:'MJ', name:'Marcus J.', sub:'Newsletter 5k',    code:'REF-MARCJ',   clicks:420, conv:18, topChannel:'The Nest',  revenue:'$540',   commission:'$81',  status:'Active',     color:'#C8A94A' },
  { initials:'LB', name:'Lena B.',   sub:'Podcast 8k',       code:'REF-LENAB',   clicks:310, conv:11, topChannel:'Portfolio', revenue:'$2,750', commission:'$412', status:'Payout due', color:'#0F7B6C' },
]

export const INT_SOCIAL: Record<string, SocialPlatform> = {
  twitter:  { name:'X (Twitter)', abbr:'𝕏',  bg:'#000000', key:'tw_bearer_••••8f2a', secret:'', status:'connected',    on:true,  posts:34, reach:'18.2k', rateLimit:'450/15min', lastSync:'2 min ago',  scopes:['read','write','dm'] },
  linkedin: { name:'LinkedIn',    abbr:'in', bg:'#0077B5', key:'AQX••••••••3c91',    secret:'', status:'connected',    on:true,  posts:21, reach:'4.1k',  rateLimit:'100/day',   lastSync:'8 min ago',  scopes:['r_liteprofile','w_member_social'] },
  instagram:{ name:'Instagram',   abbr:'IG', bg:'#E1306C', key:'IGQVJ•••••7b44',     secret:'', status:'connected',    on:true,  posts:18, reach:'1.4k',  rateLimit:'200/hr',    lastSync:'15 min ago', scopes:['basic','publish_actions'] },
  facebook: { name:'Facebook',    abbr:'f',  bg:'#1877F2', key:'EAA••••••2d18',      secret:'', status:'connected',    on:true,  posts:11, reach:'0.4k',  rateLimit:'200/hr',    lastSync:'22 min ago', scopes:['pages_manage_posts'] },
  tiktok:   { name:'TikTok',      abbr:'TT', bg:'#010101', key:'',                   secret:'', status:'disconnected', on:false, posts:0,  reach:'—',     rateLimit:'—',         lastSync:'—',          scopes:['video.upload'] },
  youtube:  { name:'YouTube',     abbr:'YT', bg:'#FF0000', key:'',                   secret:'', status:'disconnected', on:false, posts:0,  reach:'—',     rateLimit:'—',         lastSync:'—',          scopes:['youtube.upload'] },
  threads:  { name:'Threads',     abbr:'@',  bg:'#000000', key:'',                   secret:'', status:'disconnected', on:false, posts:0,  reach:'—',     rateLimit:'250/hr',    lastSync:'—',          scopes:['threads_basic','threads_content_publish'] },
}

export const INT_NEWSLETTER: Record<string, NewsletterPlatform> = {
  customerio:{ name:'Customer.io', abbr:'CIO', bg:'#0C64F2',             key:'cio_••••9k2m', siteId:'fn_site_28491', status:'connected',    on:true,  subs:2841, openRate:'34.2%', lastSync:'5 min ago' },
  mailchimp: { name:'Mailchimp',   abbr:'MC',  bg:'#FFE01B', tc:'#241C15',key:'••••us21',                           status:'connected',    on:true,  subs:1240, openRate:'28.4%', lastSync:'1 hr ago'  },
  beehiiv:   { name:'Beehiiv',     abbr:'BH',  bg:'#FF6154',             key:'',                                   status:'disconnected', on:false, subs:0,    openRate:'—',     lastSync:'—'         },
  substack:  { name:'Substack',    abbr:'SS',  bg:'#FF6719',             key:'',                                   status:'disconnected', on:false, subs:0,    openRate:'—',     lastSync:'—'         },
}

export const MAKE_SCENARIOS: AutomationFlow[] = [
  { id:'mk1', name:'New subscriber → welcome sequence',     trigger:'webhook',  action:'customer.io',    status:'active', runs:1284, errors:3, lastRun:'2 min ago',  src:'make' },
  { id:'mk2', name:'Payment received → Notion CRM update', trigger:'stripe',   action:'notion',         status:'active', runs:892,  errors:1, lastRun:'8 min ago',  src:'make' },
  { id:'mk3', name:'Refund request → admin alert + Slack', trigger:'stripe',   action:'slack',          status:'active', runs:47,   errors:0, lastRun:'1 hr ago',   src:'make' },
  { id:'mk4', name:'New order → fulfillment + email',      trigger:'webhook',  action:'printful+email', status:'active', runs:603,  errors:8, lastRun:'34 min ago', src:'make' },
  { id:'mk5', name:'Weekly KPI digest → Slack',            trigger:'schedule', action:'slack',          status:'active', runs:12,   errors:0, lastRun:'7 days ago', src:'make' },
  { id:'mk6', name:'Affiliate click → revenue attribution',trigger:'webhook',  action:'notion',         status:'active', runs:340,  errors:2, lastRun:'4 hr ago',   src:'make' },
  { id:'mk7', name:'Coupon near-limit → notification',     trigger:'webhook',  action:'email',          status:'paused', runs:8,    errors:0, lastRun:'3 days ago', src:'make' },
]

export const N8N_WORKFLOWS: AutomationFlow[] = [
  { id:'n1', name:'Social post → all platforms',        trigger:'manual/api', action:'twitter+linkedin+ig',   status:'active', runs:84, errors:1, lastRun:'1 hr ago',   src:'n8n' },
  { id:'n2', name:'New grant added → newsletter blast', trigger:'database',   action:'customer.io+mailchimp', status:'active', runs:12, errors:0, lastRun:'2 days ago', src:'n8n' },
  { id:'n3', name:'Churn detected → win-back sequence', trigger:'stripe',     action:'customer.io',           status:'active', runs:29, errors:2, lastRun:'6 hr ago',   src:'n8n' },
  { id:'n4', name:'Partner signup → onboarding kickoff',trigger:'webhook',    action:'email+notion+slack',    status:'active', runs:14, errors:0, lastRun:'1 day ago',  src:'n8n' },
  { id:'n5', name:'Uniform shipped → customer email',   trigger:'printful',   action:'customer.io',           status:'paused', runs:43, errors:0, lastRun:'5 days ago', src:'n8n' },
]

export const SEED_LOGS: EventLog[] = [
  { type:'social', msg:'Twitter: post published — "FoundersNest v2 is here"',          level:'success', time:'2 min ago'  },
  { type:'make',   msg:'Make.com mk1: new subscriber — welcome sequence triggered',     level:'success', time:'3 min ago'  },
  { type:'email',  msg:'Customer.io: welcome email sent to marcus@startup.io',          level:'success', time:'5 min ago'  },
  { type:'n8n',    msg:'n8n n1: post published to Twitter, LinkedIn, Instagram',        level:'success', time:'1 hr ago'   },
  { type:'social', msg:'LinkedIn: post published — reach 4.1k',                         level:'success', time:'1 hr ago'   },
  { type:'make',   msg:'Make.com mk4: Uniform order fulfillment triggered',             level:'success', time:'2 hr ago'   },
  { type:'n8n',    msg:'n8n n3: churn detected for james@outlook.com',                 level:'warning', time:'3 hr ago'   },
  { type:'error',  msg:'Twitter API: rate limit hit — auto-retry in 15 min',            level:'error',   time:'4 hr ago'   },
  { type:'make',   msg:'Make.com mk6: affiliate REF-SARAH04 click tracked',             level:'success', time:'5 hr ago'   },
  { type:'email',  msg:'Mailchimp: broadcast sent — 1,240 recipients',                  level:'success', time:'6 hr ago'   },
  { type:'error',  msg:'Instagram API: access token expiry warning',                    level:'error',   time:'8 hr ago'   },
  { type:'n8n',    msg:'n8n n4: partner ClimateLaunch onboarding kicked off',           level:'success', time:'1 day ago'  },
]
