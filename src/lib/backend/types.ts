import type { ID, Insert, Member, Patch, Profile, Role, SessionUser, TableMap, TableName, Workspace } from '../types'

/**
 * The single data contract the UI talks to. `supabase` is the production
 * implementation (Postgres + Auth + Storage with RLS). `memory` exists only for
 * the clearly-labelled preview mode before Supabase credentials are configured;
 * it never persists anything.
 */
export interface Backend {
  kind: 'supabase' | 'memory'

  auth: {
    getUser(): Promise<SessionUser | null>
    onChange(cb: (user: SessionUser | null, event: string) => void): () => void
    signIn(email: string, password: string): Promise<void>
    signUp(email: string, password: string, fullName: string): Promise<{ needsConfirmation: boolean }>
    signOut(): Promise<void>
    requestPasswordReset(email: string): Promise<void>
    updatePassword(password: string): Promise<void>
  }

  getProfile(): Promise<Profile | null>
  updateProfile(patch: Partial<Pick<Profile, 'full_name' | 'job_title'>>): Promise<Profile>

  listWorkspaces(): Promise<Workspace[]>
  createWorkspace(name: string): Promise<ID>
  renameWorkspace(id: ID, name: string): Promise<void>
  listMembers(workspaceId: ID): Promise<Member[]>
  addMember(workspaceId: ID, email: string, role: Role): Promise<void>
  updateMemberRole(workspaceId: ID, userId: ID, role: Role): Promise<void>
  removeMember(workspaceId: ID, userId: ID): Promise<void>

  list<K extends TableName>(table: K, workspaceId: ID): Promise<TableMap[K][]>
  insert<K extends TableName>(table: K, row: Insert<K>): Promise<TableMap[K]>
  insertMany<K extends TableName>(table: K, rows: Insert<K>[]): Promise<TableMap[K][]>
  update<K extends TableName>(table: K, id: ID, patch: Patch<K>): Promise<TableMap[K]>
  remove(table: TableName, id: ID): Promise<void>

  storage: {
    upload(path: string, file: File): Promise<string>
    url(path: string): Promise<string>
    remove(path: string): Promise<void>
  }
}
