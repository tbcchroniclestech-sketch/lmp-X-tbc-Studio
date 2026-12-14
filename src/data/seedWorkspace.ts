import type { Backend } from '@/lib/backend'
import type { ID } from '@/lib/types'
import { BRAND_SEEDS, RESEARCH_DATE } from './brandSeed'

/**
 * Creates the two brands and stores the researched brand intelligence in the
 * database. Runs once, right after a workspace is created. Idempotent per slug:
 * a brand that already exists is skipped.
 */
export async function seedWorkspace(b: Backend, workspaceId: ID) {
  const existing = await b.list('brands', workspaceId)
  for (const seed of BRAND_SEEDS) {
    if (existing.some((x) => x.slug === seed.brand.slug)) continue
    const brand = await b.insert('brands', { workspace_id: workspaceId, ...seed.brand })
    await b.insert('brand_profiles', {
      workspace_id: workspaceId,
      brand_id: brand.id,
      researched_on: RESEARCH_DATE,
      ...seed.profile,
    })
    await b.insertMany('brand_research', seed.research.map((r, i) => ({
      workspace_id: workspaceId,
      brand_id: brand.id,
      captured_on: r.evidence === 'recommendation' ? null : RESEARCH_DATE,
      sort_order: i,
      source_label: r.source_label ?? null,
      source_url: r.source_url ?? null,
      section: r.section,
      title: r.title,
      body: r.body,
      evidence: r.evidence,
    })))
  }
}
