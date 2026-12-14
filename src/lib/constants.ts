import type {
  AssetCategory, BriefStatus, BriefTemplate, ContentStatus, Evidence, Format, IdeaStatus, Platform, Priority,
  ProjectStatus, ResearchSection, Role,
} from './types'

type Opt<T extends string> = { value: T; label: string }

export const PLATFORMS: Opt<Platform>[] = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'custom', label: 'Custom' },
]

export const FORMATS: Opt<Format>[] = [
  { value: 'reel', label: 'Reel' },
  { value: 'post', label: 'Post' },
  { value: 'carousel', label: 'Carousel' },
  { value: 'story', label: 'Story' },
  { value: 'youtube_video', label: 'YouTube Video' },
  { value: 'youtube_short', label: 'YouTube Short' },
]

export const CONTENT_STATUSES: (Opt<ContentStatus> & { tone: string; dot: string })[] = [
  { value: 'idea', label: 'Idea', tone: 'bg-sand text-subtle', dot: '#A39A90' },
  { value: 'planning', label: 'Planning', tone: 'bg-[#EEF0F7] text-[#3E4A6B]', dot: '#7C88AD' },
  { value: 'in_progress', label: 'In Progress', tone: 'bg-warn-soft text-warn', dot: '#C9971E' },
  { value: 'ready_for_review', label: 'Ready for Review', tone: 'bg-[#F3E8F6] text-[#6E3B80]', dot: '#9B5FB0' },
  { value: 'approved', label: 'Approved', tone: 'bg-navy-soft text-navy', dot: '#183B78' },
  { value: 'scheduled', label: 'Scheduled', tone: 'bg-terracotta-soft text-terracotta-deep', dot: '#C77F72' },
  { value: 'published', label: 'Published', tone: 'bg-ok-soft text-ok', dot: '#2E7D4F' },
]

export const PRIORITIES: (Opt<Priority> & { tone: string })[] = [
  { value: 'low', label: 'Low', tone: 'bg-sand text-subtle' },
  { value: 'medium', label: 'Medium', tone: 'bg-navy-soft text-navy' },
  { value: 'high', label: 'High', tone: 'bg-warn-soft text-warn' },
  { value: 'urgent', label: 'Urgent', tone: 'bg-danger-soft text-danger' },
]

export const PROJECT_STATUSES: (Opt<ProjectStatus> & { tone: string })[] = [
  { value: 'planning', label: 'Planning', tone: 'bg-[#EEF0F7] text-[#3E4A6B]' },
  { value: 'active', label: 'Active', tone: 'bg-ok-soft text-ok' },
  { value: 'on_hold', label: 'On Hold', tone: 'bg-warn-soft text-warn' },
  { value: 'completed', label: 'Completed', tone: 'bg-navy-soft text-navy' },
  { value: 'archived', label: 'Archived', tone: 'bg-sand text-subtle' },
]

export const IDEA_STATUSES: (Opt<IdeaStatus> & { tone: string })[] = [
  { value: 'new', label: 'New', tone: 'bg-sand text-subtle' },
  { value: 'shortlisted', label: 'Shortlisted', tone: 'bg-terracotta-soft text-terracotta-deep' },
  { value: 'converted', label: 'Converted', tone: 'bg-ok-soft text-ok' },
  { value: 'archived', label: 'Archived', tone: 'bg-sand text-muted' },
]

export const BRIEF_STATUSES: (Opt<BriefStatus> & { tone: string })[] = [
  { value: 'draft', label: 'Draft', tone: 'bg-sand text-subtle' },
  { value: 'in_review', label: 'In Review', tone: 'bg-warn-soft text-warn' },
  { value: 'approved', label: 'Approved', tone: 'bg-ok-soft text-ok' },
]

export const ASSET_CATEGORIES: Opt<AssetCategory>[] = [
  { value: 'logo', label: 'Logos' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Videos' },
  { value: 'reference', label: 'Creative references' },
  { value: 'campaign_file', label: 'Campaign files' },
  { value: 'document', label: 'Documents' },
  { value: 'link', label: 'External links' },
]

export const EVIDENCE: (Opt<Evidence> & { tone: string; hint: string })[] = [
  { value: 'verified', label: 'Verified fact', tone: 'bg-ok-soft text-ok', hint: 'Directly observed on a public source, with date.' },
  { value: 'observation', label: 'Observation', tone: 'bg-navy-soft text-navy', hint: 'A reasonable reading of the public material.' },
  { value: 'recommendation', label: 'Recommendation', tone: 'bg-terracotta-soft text-terracotta-deep', hint: 'Strategic suggestion — not a fact.' },
  { value: 'unavailable', label: 'Unavailable', tone: 'bg-sand text-subtle', hint: 'Could not be verified from public sources.' },
]

export const RESEARCH_SECTIONS: Opt<ResearchSection>[] = [
  { value: 'overview', label: 'Business overview' },
  { value: 'audience', label: 'Audience' },
  { value: 'identity', label: 'Identity' },
  { value: 'content', label: 'Content' },
  { value: 'performance', label: 'Public performance' },
  { value: 'social_strategy', label: 'Social strategy' },
  { value: 'opportunity', label: 'Opportunities' },
  { value: 'gap', label: 'Gaps' },
  { value: 'competitor', label: 'Competitors' },
  { value: 'recommendation', label: 'Recommendations' },
]

export const ROLES: (Opt<Role> & { hint: string })[] = [
  { value: 'owner', label: 'Owner', hint: 'Full control' },
  { value: 'admin', label: 'Admin', hint: 'Manage members and brands' },
  { value: 'editor', label: 'Editor', hint: 'Create and edit everything' },
  { value: 'viewer', label: 'Viewer', hint: 'Read-only' },
]

export const BRIEF_TEMPLATES: {
  value: BriefTemplate
  label: string
  blurb: string
  format: Format | null
  /** Structure only — section markers the writer fills in. Never pre-written copy. */
  scaffold: string
  prompts: Partial<Record<'hook' | 'main_message' | 'cta' | 'objective', string>>
}[] = [
  {
    value: 'reel_script', label: 'Reel script', format: 'reel',
    blurb: '15–60s vertical reel, beat by beat.',
    scaffold: '[0–3s] HOOK (on-screen text + first line):\n\n[3–10s] SETUP:\n\n[10–25s] PAYOFF / TWIST:\n\n[Last 3s] CTA:\n\nON-SCREEN TEXT:\n\nAUDIO / TRACK:\n\nSHOTS NEEDED:\n',
    prompts: { hook: 'What makes someone stop scrolling in the first second?', cta: 'Comment a keyword, DM, follow, link in bio…' },
  },
  {
    value: 'talking_head', label: 'Talking-head video', format: 'reel',
    blurb: 'One person to camera, a clear point of view.',
    scaffold: 'OPENING LINE:\n\nPOINT 1:\n\nPOINT 2:\n\nPOINT 3:\n\nCLOSING LINE:\n\nB-ROLL / CUTAWAYS:\n',
    prompts: { main_message: 'The single opinion or idea the speaker is defending.' },
  },
  {
    value: 'educational', label: 'Educational', format: 'carousel',
    blurb: 'Teach one thing well — carousel or reel.',
    scaffold: 'SLIDE / BEAT 1 — the question:\n\nSLIDE / BEAT 2:\n\nSLIDE / BEAT 3:\n\nSLIDE / BEAT 4:\n\nSUMMARY:\n\nSOURCES TO CHECK:\n',
    prompts: { main_message: 'What should the viewer know or be able to do afterwards?' },
  },
  {
    value: 'promotional', label: 'Promotional', format: 'post',
    blurb: 'Offer, product or service — with one clear action.',
    scaffold: 'OFFER:\n\nWHO IT IS FOR:\n\nPROOF (testimonial, number, visual):\n\nURGENCY / VALIDITY:\n\nCTA + WHERE TO ACT:\n',
    prompts: { cta: 'Book a tour, DM for a free trial, visit the website…', objective: 'Leads, bookings, enquiries…' },
  },
  {
    value: 'storytelling', label: 'Brand storytelling', format: 'reel',
    blurb: 'A person, a place or a moment that shows who the brand is.',
    scaffold: 'CHARACTER / PLACE:\n\nTHE MOMENT (what changes):\n\nTENSION:\n\nRESOLUTION:\n\nWHY IT MATTERS FOR THE BRAND:\n',
    prompts: { main_message: 'What should people feel about the brand after watching?' },
  },
  {
    value: 'youtube_video', label: 'YouTube video', format: 'youtube_video',
    blurb: 'Long-form: title, intro hook, chapters, end screen.',
    scaffold: 'WORKING TITLE:\n\nTHUMBNAIL IDEA:\n\nINTRO (first 30s):\n\nCHAPTER 1:\n\nCHAPTER 2:\n\nCHAPTER 3:\n\nOUTRO + END SCREEN:\n\nSHORTS TO CUT FROM THIS:\n',
    prompts: { hook: 'The promise of the video in one sentence.' },
  },
  {
    value: 'blank', label: 'Blank brief', format: null,
    blurb: 'Start from an empty brief.', scaffold: '', prompts: {},
  },
]

export const label = <T extends string>(opts: Opt<T>[], v: T | null | undefined) =>
  opts.find((o) => o.value === v)?.label ?? (v ? String(v) : '—')
