// src/whitelabel/pages/_data.ts
// Static seed/fallback data for the whitelabel partner admin module.
// All live data comes from hooks → services → api-client.

import type {
  WLPartner, WLBillingRecord, WLOnboardingProgress, WLTheme,
  WLDomain, WLMemberStat, WLFeatureFlag, WLApiKey, WLTicket,
  WLActivityItem, WLOverviewStats,
} from '@/whitelabel/types'

export const WL_OVERVIEW_STATS: WLOverviewStats = {
  totalPartners: 14,
  partnerMrr: 24180,
  activeMembers: 3841,
  avgRevenuePerPartner: 1727,
  openTickets: 5,
  urgentTickets: 2,
}

export const WL_ACTIVITY: WLActivityItem[] = [
  { text: 'VentureLeague — custom domain verified: ventures.app', time: '12 min ago',  color: '#E0F5F1', icon: '🌐' },
  { text: 'FounderHub — theme update pushed to production',        time: '1 hr ago',   color: '#EDE8FA', icon: '🎨' },
  { text: 'TechFounders — upgraded Starter → Growth',             time: '3 hr ago',   color: '#DCFCE7', icon: '⬆️' },
  { text: 'ClimateLaunch — onboarding completed',                  time: 'Yesterday',  color: '#FAF3DC', icon: '🤝' },
  { text: 'StartupLaunchpad — support ticket #T-041 opened',       time: 'Yesterday',  color: '#FEE2E2', icon: '🎫' },
]

export const WL_PARTNERS: WLPartner[] = [
  { id: 'vl',  initials:'VL', name:'VentureLeague',     description:'VC accelerator network',    color:'#0F7B6C', plan:'enterprise', domain:'ventures.app',              members:847, mrr:2800, since:'Jun 24', status:'Active',     seatLimit:null  },
  { id: 'fh',  initials:'FH', name:'FounderHub',        description:'Community platform',         color:'#1E5FAD', plan:'enterprise', domain:'app.founderhub.io',         members:612, mrr:2400, since:'Aug 24', status:'Active',     seatLimit:null  },
  { id: 'sl',  initials:'SL', name:'StartupLaunchpad',  description:'Incubator program',          color:'#7C3AED', plan:'growth',     domain:'launchpad.io',              members:489, mrr:1499, since:'Sep 24', status:'Active',     seatLimit:500   },
  { id: 'gf',  initials:'GF', name:'GrantFinders Pro',  description:'Grant discovery SaaS',       color:'#B45309', plan:'growth',     domain:'pro.grantfinders.co',       members:334, mrr:1499, since:'Oct 24', status:'Active',     seatLimit:500   },
  { id: 'fw',  initials:'FW', name:'FounderWomen',      description:'DEI founder community',      color:'#BE185D', plan:'growth',     domain:'hub.founderwomen.co',       members:291, mrr:1499, since:'Oct 24', status:'Active',     seatLimit:500   },
  { id: 'tf',  initials:'TF', name:'TechFounders',      description:'Tech startup network',       color:'#0369A1', plan:'growth',     domain:'members.techfounders.dev',  members:274, mrr:1499, since:'Nov 24', status:'Active',     seatLimit:500   },
  { id: 'bf',  initials:'BF', name:'BlackFounders',     description:'DEI accelerator',            color:'#6D28D9', plan:'growth',     domain:'portal.blackfounders.org',  members:218, mrr:1499, since:'Dec 24', status:'Active',     seatLimit:500   },
  { id: 'af',  initials:'AF', name:'AgriFounders',      description:'AgriTech startup network',   color:'#4D7C0F', plan:'growth',     domain:'hub.agrifounders.com',      members:12,  mrr:1499, since:'Mar 26', status:'Onboarding', seatLimit:500,  onboardingStep:2 },
  { id: 'cl',  initials:'CL', name:'ClimateLaunch',     description:'Climate tech founders',      color:'#059669', plan:'starter',    domain:'app.climatelaunch.io',      members:44,  mrr:199,  since:'Mar 26', status:'Onboarding', seatLimit:100,  onboardingStep:3 },
  { id: 'im',  initials:'IM', name:'ImmigrantMakers',   description:'Immigrant founders',         color:'#6B7280', plan:'starter',    domain:'immigrantmakers.co',        members:31,  mrr:199,  since:'Jan 26', status:'Overdue',    seatLimit:100   },
  { id: 'sf',  initials:'SF', name:'SoloFounders',      description:'Solo founder community',     color:'#9D174D', plan:'starter',    domain:'portal.solofounders.co',    members:0,   mrr:199,  since:'Mar 26', status:'Onboarding', seatLimit:100,  onboardingStep:1 },
]

export const WL_BILLING: WLBillingRecord[] = [
  { partnerId:'vl', partnerName:'VentureLeague',    partnerColor:'#0F7B6C', partnerInitials:'VL', plan:'enterprise', amount:2800, billingDate:'Mar 01', members:847, status:'Paid'    },
  { partnerId:'fh', partnerName:'FounderHub',        partnerColor:'#1E5FAD', partnerInitials:'FH', plan:'enterprise', amount:2400, billingDate:'Mar 01', members:612, status:'Paid'    },
  { partnerId:'sl', partnerName:'StartupLaunchpad',  partnerColor:'#7C3AED', partnerInitials:'SL', plan:'growth',     amount:1499, billingDate:'Mar 05', members:489, status:'Paid'    },
  { partnerId:'gf', partnerName:'GrantFinders Pro',  partnerColor:'#B45309', partnerInitials:'GF', plan:'growth',     amount:1499, billingDate:'Mar 08', members:334, status:'Paid'    },
  { partnerId:'fw', partnerName:'FounderWomen',      partnerColor:'#BE185D', partnerInitials:'FW', plan:'growth',     amount:1499, billingDate:'Mar 10', members:291, status:'Paid'    },
  { partnerId:'cl', partnerName:'ClimateLaunch',     partnerColor:'#059669', partnerInitials:'CL', plan:'starter',    amount:199,  billingDate:'Mar 22', members:44,  status:'New'     },
  { partnerId:'im', partnerName:'ImmigrantMakers',   partnerColor:'#6B7280', partnerInitials:'IM', plan:'starter',    amount:199,  billingDate:'Mar 14', members:31,  status:'Overdue' },
]

export const WL_ONBOARDING: WLOnboardingProgress[] = [
  {
    partnerId:'cl', partnerName:'ClimateLaunch', plan:'starter',
    startDate:'Mar 22, 2026', currentStep:3, blockedStep:3,
    blockReason:'DNS CNAME record not propagated for app.climatelaunch.io. Expected TTL: 24–48h. Last checked 2h ago.',
    status:'Blocked',
  },
  {
    partnerId:'af', partnerName:'AgriFounders', plan:'growth',
    startDate:'Mar 24, 2026', currentStep:2, status:'Active',
  },
  {
    partnerId:'sf', partnerName:'SoloFounders', plan:'starter',
    startDate:'Mar 26, 2026', currentStep:1, status:'Active',
  },
]

export const WL_THEMES: WLTheme[] = [
  {
    partnerId:'vl', partnerName:'VentureLeague', plan:'enterprise',
    domain:'ventures.app',
    primaryColor:'#003366', accentColor:'#C9A84C', bgColor:'#F5F6FA',
    headingFont:'Playfair Display', bodyFont:'Inter',
    displayName:'VentureLeague', supportEmail:'help@ventures.app',
    logoUploaded:true, faviconStatus:'Uploaded', liveStatus:'Live',
  },
  {
    partnerId:'fh', partnerName:'FounderHub', plan:'enterprise',
    domain:'app.founderhub.io',
    primaryColor:'#1A1A2E', accentColor:'#E94560', bgColor:'#F4F6F9',
    headingFont:'Space Grotesk', bodyFont:'DM Sans',
    displayName:'FounderHub', supportEmail:'support@founderhub.io',
    logoUploaded:true, faviconStatus:'Pending', liveStatus:'Draft pending',
  },
]

export const WL_DOMAINS: WLDomain[] = [
  { partnerId:'vl', partnerName:'VentureLeague',   domain:'ventures.app',              sslStatus:'Valid',     sslDaysLeft:284, lastVerified:'Mar 25', status:'Live'      },
  { partnerId:'fh', partnerName:'FounderHub',       domain:'app.founderhub.io',         sslStatus:'Valid',     sslDaysLeft:189, lastVerified:'Mar 24', status:'Live'      },
  { partnerId:'sl', partnerName:'StartupLaunchpad', domain:'launchpad.io',              sslStatus:'Expiring',  sslDaysLeft:22,  lastVerified:'Mar 20', status:'Live'      },
  { partnerId:'gf', partnerName:'GrantFinders Pro', domain:'pro.grantfinders.co',       sslStatus:'Valid',     sslDaysLeft:201, lastVerified:'Mar 22', status:'Live'      },
  { partnerId:'fw', partnerName:'FounderWomen',     domain:'hub.founderwomen.co',       sslStatus:'Expiring',  sslDaysLeft:14,  lastVerified:'Mar 18', status:'Live'      },
  { partnerId:'cl', partnerName:'ClimateLaunch',    domain:'app.climatelaunch.io',      sslStatus:'Not issued',sslDaysLeft:null,lastVerified:null,      status:'DNS error' },
  { partnerId:'af', partnerName:'AgriFounders',     domain:'hub.agrifounders.com',      sslStatus:'Pending',   sslDaysLeft:null,lastVerified:null,      status:'Verifying' },
]

export const WL_MEMBERS: WLMemberStat[] = [
  { partnerId:'vl', partnerName:'VentureLeague',   partnerColor:'#0F7B6C', partnerInitials:'VL', plan:'enterprise', members:847, activeWeekly:523, activeWeeklyPct:62, growthThisMonth:84,  seatLimit:null },
  { partnerId:'fh', partnerName:'FounderHub',       partnerColor:'#1E5FAD', partnerInitials:'FH', plan:'enterprise', members:612, activeWeekly:388, activeWeeklyPct:63, growthThisMonth:61,  seatLimit:null },
  { partnerId:'sl', partnerName:'StartupLaunchpad', partnerColor:'#7C3AED', partnerInitials:'SL', plan:'growth',     members:489, activeWeekly:291, activeWeeklyPct:60, growthThisMonth:42,  seatLimit:500  },
  { partnerId:'gf', partnerName:'GrantFinders Pro', partnerColor:'#B45309', partnerInitials:'GF', plan:'growth',     members:334, activeWeekly:201, activeWeeklyPct:60, growthThisMonth:29,  seatLimit:500  },
  { partnerId:'fw', partnerName:'FounderWomen',     partnerColor:'#BE185D', partnerInitials:'FW', plan:'growth',     members:291, activeWeekly:168, activeWeeklyPct:58, growthThisMonth:22,  seatLimit:500  },
  { partnerId:'cl', partnerName:'ClimateLaunch',    partnerColor:'#059669', partnerInitials:'CL', plan:'starter',    members:44,  activeWeekly:12,  activeWeeklyPct:27, growthThisMonth:0,   seatLimit:100  },
]

export const WL_FEATURES: WLFeatureFlag[] = [
  { id:'grants',        label:'Grant discovery engine',       description:'AI-powered non-dilutive funding search — all plans',              category:'core',       enabled:true  },
  { id:'templates',     label:'Template library access',      description:'Starter: 5 · Growth: 20 · Enterprise: all',                       category:'core',       enabled:true  },
  { id:'playbooks',     label:'Playbook library access',      description:'Growth and Enterprise only',                                       category:'core',       enabled:true,  planRequirement:'growth' },
  { id:'ai_assistant',  label:'AI funding assistant',         description:'Growth and Enterprise only — Claude-powered',                      category:'core',       enabled:true,  planRequirement:'growth' },
  { id:'community',     label:'Community forums',             description:'All plans — moderation tools included',                            category:'core',       enabled:true  },
  { id:'no_branding',   label:'Remove FoundersNest branding', description:'Enterprise only — full white-label mode',                          category:'whitelabel', enabled:true,  planRequirement:'enterprise' },
  { id:'custom_email',  label:'Custom email domain',          description:'Send transactional email from partner domain',                     category:'whitelabel', enabled:true  },
  { id:'sso',           label:'SSO / SAML integration',       description:'Enterprise only — Okta, Auth0, Azure AD',                         category:'whitelabel', enabled:true,  planRequirement:'enterprise' },
  { id:'custom_onboard',label:'Custom onboarding flow',       description:'Growth and Enterprise — partner-branded wizard',                   category:'whitelabel', enabled:true,  planRequirement:'growth' },
  { id:'rev_share',     label:'Revenue sharing dashboard',    description:'Show partner their member revenue metrics',                        category:'whitelabel', enabled:false },
  { id:'custom_content',label:'Custom content sections',      description:'Enterprise — add custom pages/resources to member portal',         category:'whitelabel', enabled:true,  planRequirement:'enterprise' },
]

export const WL_API_KEYS: WLApiKey[] = [
  { partnerId:'vl', partnerName:'VentureLeague',   apiKey:'fn_wl_vl_••••••••••••8f2a', callsThisMonth:84210, lastUsed:'2 min ago',  webhookStatus:'Healthy',  webhookFailures:0 },
  { partnerId:'fh', partnerName:'FounderHub',       apiKey:'fn_wl_fh_••••••••••••3c91', callsThisMonth:61440, lastUsed:'8 min ago',  webhookStatus:'Degraded', webhookFailures:3 },
  { partnerId:'sl', partnerName:'StartupLaunchpad', apiKey:'fn_wl_sl_••••••••••••7b44', callsThisMonth:48920, lastUsed:'41 min ago', webhookStatus:'Healthy',  webhookFailures:0 },
  { partnerId:'gf', partnerName:'GrantFinders Pro', apiKey:'fn_wl_gf_••••••••••••2d18', callsThisMonth:33190, lastUsed:'1 hr ago',   webhookStatus:'Healthy',  webhookFailures:0 },
  { partnerId:'tf', partnerName:'TechFounders',     apiKey:'fn_wl_tf_••••••••••••9e06', callsThisMonth:27480, lastUsed:'3 hr ago',   webhookStatus:'Failing',  webhookFailures:5 },
]

export const WL_TICKETS: WLTicket[] = [
  { id:'#T-041', partnerId:'sl', partnerName:'StartupLaunchpad', issue:"Members can't access playbook library after plan upgrade",      priority:'Urgent', openedDate:'Mar 25', status:'In progress'      },
  { id:'#T-040', partnerId:'fh', partnerName:'FounderHub',        issue:'SSO login loop — Okta integration returning 401',              priority:'Urgent', openedDate:'Mar 24', status:'In progress'      },
  { id:'#T-039', partnerId:'gf', partnerName:'GrantFinders Pro',  issue:'Webhook not firing on member.created event',                   priority:'Medium', openedDate:'Mar 23', status:'Awaiting partner' },
  { id:'#T-038', partnerId:'cl', partnerName:'ClimateLaunch',     issue:'DNS CNAME not propagating — onboarding blocked',              priority:'Medium', openedDate:'Mar 22', status:'In progress'      },
  { id:'#T-037', partnerId:'vl', partnerName:'VentureLeague',     issue:'Custom email domain SPF record verification failed',           priority:'Low',    openedDate:'Mar 21', status:'Resolved'         },
]
