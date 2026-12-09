function envOrDefault(value: string | undefined, fallback: string): string {
  const normalized = value?.trim()
  return normalized && normalized.length > 0 ? normalized : fallback
}

const appUrl = envOrDefault(import.meta.env.VITE_APP_URL, 'https://app.foundersnest.io')
const logoVersion = '20260416a'
const compactLogoPath = `/logo_transparent.png?v=${logoVersion}`
const mainLogoPath = `/main_logo.png?v=${logoVersion}`
const appLogoPath = compactLogoPath
const inverseLogoPath = compactLogoPath
const marketingLogoPath = mainLogoPath
const socialImagePath = '/OG/foundersnest_og_image.jpeg'
const socialImageWidth = 1736
const socialImageHeight = 906
const socialImageAlt = 'FoundersNest — AI-powered startup funding discovery'

export const brand = {
  name: 'FoundersNest',
  shortName: 'Nest',
  workspaceName: 'FoundersNest Workspace',
  platformName: 'FoundersNest Platform',
  domain: 'foundersnest.io',
  altDomain: 'app.foundersnest.io',
  appUrl,
  referUrl: envOrDefault(import.meta.env.VITE_REFER_URL, 'https://partner.foundersnest.io'),
  playbookUrl: envOrDefault(import.meta.env.VITE_PLAYBOOK_URL, 'https://foundersnest.io/playbooks'),
  marketingUrl: envOrDefault(import.meta.env.VITE_MARKETING_URL, 'https://foundersnest.io'),
  tagline: 'The intelligence platform for founders',
  subtitle: 'The opportunity engine for founders.',
  positioning: 'FoundersNest - the intelligence platform for founders.',
  discoveryTagline: 'Discover opportunities, funding, and network paths.',
  supportEmail: 'jessica@foundersnest.io',
  helloEmail: 'jessica@foundersnest.io',
  website: 'https://foundersnest.io',
  docsUrl: 'https://docs.foundersnest.io',
  appLogoPath,
  inverseLogoPath,
  marketingLogoPath,
  logoPath: mainLogoPath,
  iconPath: compactLogoPath,
  socialImagePath,
  socialImageWidth,
  socialImageHeight,
  socialImageAlt,
  social: {
    handle: '@joinnest',
    twitter: 'https://twitter.com/joinnest',
    linkedin: 'https://linkedin.com/company/joinnest',
  },
} as const

export type BrandConfig = typeof brand

