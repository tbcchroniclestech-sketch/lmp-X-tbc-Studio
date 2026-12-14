export type ID = string

export type Platform = 'instagram' | 'youtube' | 'facebook' | 'linkedin' | 'custom'
export type Format = 'reel' | 'post' | 'carousel' | 'story' | 'youtube_video' | 'youtube_short'
export type ContentStatus =
  | 'idea' | 'planning' | 'in_progress' | 'ready_for_review' | 'approved' | 'scheduled' | 'published'
export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'archived'
export type IdeaStatus = 'new' | 'shortlisted' | 'converted' | 'archived'
export type BriefStatus = 'draft' | 'in_review' | 'approved'
export type BriefTemplate =
  | 'blank' | 'reel_script' | 'talking_head' | 'educational' | 'promotional' | 'storytelling' | 'youtube_video'
export type AssetCategory = 'logo' | 'image' | 'video' | 'reference' | 'campaign_file' | 'document' | 'link'
export type Evidence = 'verified' | 'observation' | 'recommendation' | 'unavailable'
export type ResearchSection =
  | 'overview' | 'identity' | 'audience' | 'content' | 'performance' | 'social_strategy'
  | 'opportunity' | 'gap' | 'competitor' | 'recommendation'
export type Role = 'owner' | 'admin' | 'editor' | 'viewer'

interface Row {
  id: ID
  workspace_id: ID
  created_at: string
  updated_at: string
}

export interface PaletteSwatch { name: string; hex: string; role: string; source?: string }

export interface BrandTokens {
  primary: string
  secondary: string
  ink: string
  paper: string
  soft: string
  chart: string
  displayFont: string
  bodyFont: string
  texture?: 'grain' | 'none'
}

export interface Brand extends Row {
  name: string
  short_name: string
  slug: string
  tagline: string | null
  description: string | null
  logo_url: string | null
  tokens: BrandTokens
  instagram_url: string | null
  youtube_url: string | null
  website_url: string | null
  sort_order: number
}

export interface ListItem { title: string; description?: string }

export interface BrandProfile extends Row {
  brand_id: ID
  overview: {
    description?: string
    industry?: string
    services?: string[]
    audience?: string[]
    problems?: string[]
    positioning?: string
    differentiators?: string[]
  }
  identity: {
    logoNotes?: string
    palette?: PaletteSwatch[]
    typography?: { display: string; body: string; notes?: string }
    visualDirection?: string[]
    personality?: string[]
    tone?: string[]
  }
  social_strategy: {
    platforms?: { name: string; handle?: string; url?: string; role: string }[]
    pillars?: ListItem[]
    formats?: string[]
    communication?: string[]
    engagement?: string[]
    objectives?: string[]
  }
  opportunities: {
    reels?: ListItem[]
    educational?: ListItem[]
    promotional?: ListItem[]
    behindTheScenes?: ListItem[]
    storytelling?: ListItem[]
    campaigns?: ListItem[]
  }
  recommendations: { title: string; detail: string; priority: Priority }[]
  researched_on: string | null
}

export interface ResearchEntry extends Row {
  brand_id: ID
  section: ResearchSection
  title: string
  body: string
  evidence: Evidence
  source_label: string | null
  source_url: string | null
  captured_on: string | null
  sort_order: number
  created_by: ID | null
}

export interface Project extends Row {
  brand_id: ID
  name: string
  description: string | null
  objective: string | null
  cover_path: string | null
  start_date: string | null
  end_date: string | null
  priority: Priority
  status: ProjectStatus
  progress_override: number | null
  reference_links: string[]
  created_by: ID | null
}

export interface Asset extends Row {
  brand_id: ID
  project_id: ID | null
  name: string
  category: AssetCategory
  storage_path: string | null
  external_url: string | null
  mime_type: string | null
  size_bytes: number | null
  notes: string | null
  tags: string[]
  created_by: ID | null
}

export interface ContentItem extends Row {
  brand_id: ID
  project_id: ID | null
  asset_id: ID | null
  title: string
  platform: Platform
  custom_platform: string | null
  format: Format
  publish_date: string | null
  publish_time: string | null
  caption: string | null
  hook: string | null
  creative_brief: string | null
  reference_url: string | null
  status: ContentStatus
  published_at: string | null
  created_by: ID | null
}

export interface Task extends Row {
  brand_id: ID
  project_id: ID | null
  content_item_id: ID | null
  title: string
  description: string | null
  due_date: string | null
  priority: Priority
  completed: boolean
  completed_at: string | null
  created_by: ID | null
}

export interface Idea extends Row {
  brand_id: ID
  title: string
  description: string | null
  category: string | null
  platform: Platform | null
  format: Format | null
  hook: string | null
  reference_url: string | null
  notes: string | null
  status: IdeaStatus
  converted_content_id: ID | null
  converted_project_id: ID | null
  created_by: ID | null
}

export interface ContentBrief extends Row {
  brand_id: ID
  project_id: ID | null
  content_item_id: ID | null
  template: BriefTemplate
  topic: string
  objective: string | null
  target_audience: string | null
  format: Format | null
  hook: string | null
  main_message: string | null
  script: string | null
  cta: string | null
  caption: string | null
  hashtags: string | null
  reference_links: string[]
  status: BriefStatus
  created_by: ID | null
}

export interface ActivityLog {
  id: number
  workspace_id: ID
  brand_id: ID | null
  actor_id: ID | null
  entity_type: string
  entity_id: ID | null
  action: 'created' | 'updated' | 'deleted' | 'completed' | 'status_changed'
  summary: string
  created_at: string
}

export interface Workspace { id: ID; name: string; created_at: string; role: Role }

export interface Profile {
  id: ID
  email: string | null
  full_name: string | null
  job_title: string | null
  avatar_url: string | null
}

export interface Member { workspace_id: ID; user_id: ID; role: Role; created_at: string; profile?: Profile }

export interface SessionUser { id: ID; email: string; full_name?: string | null }

export interface TableMap {
  brands: Brand
  brand_profiles: BrandProfile
  brand_research: ResearchEntry
  projects: Project
  assets: Asset
  content_items: ContentItem
  tasks: Task
  ideas: Idea
  content_briefs: ContentBrief
  activity_logs: ActivityLog
}
export type TableName = keyof TableMap
export type Insert<K extends TableName> = Partial<TableMap[K]> & { workspace_id: ID }
export type Patch<K extends TableName> = Partial<TableMap[K]>
