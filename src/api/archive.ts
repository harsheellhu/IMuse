import { apiClient } from './client';
import type {
  ArchiveOverview,
  ArchiveScan,
  ArchiveFinding,
  MergeHistoryRecord,
  MergePayload,
  MetadataRepairPayload,
  RelationshipRepairPayload,
  UnlinkedRepairPayload,
  FindingStatus,
  ArchiveCategory
} from '../types/archive';

export const archiveApi = {
  // Overview and Health Diagnostics
  getOverview: () => apiClient<ArchiveOverview>('/api/me/archive/overview'),

  // Past Scans
  getScans: () => apiClient<ArchiveScan[]>('/api/me/archive/scans'),

  // Trigger New Scan
  triggerScan: (categories?: ArchiveCategory[]) =>
    apiClient<{ success: boolean; scan: ArchiveScan }>('/api/me/archive/scan', {
      method: 'POST',
      body: JSON.stringify({ categories })
    }),

  // Findings list with filtering and search
  getFindings: (params?: {
    category?: string;
    severity?: string;
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.category && params.category !== 'all') query.set('category', params.category);
    if (params?.severity && params.severity !== 'all') query.set('severity', params.severity);
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));

    const qs = query.toString();
    return apiClient<{
      findings: ArchiveFinding[];
      total: number;
      limit: number;
      offset: number;
    }>(`/api/me/archive/findings${qs ? `?${qs}` : ''}`);
  },

  // Single Finding Detail
  getFinding: (id: string) => apiClient<ArchiveFinding>(`/api/me/archive/findings/${id}`),

  // Update Status (dismiss, snooze, resolve)
  updateFindingStatus: (id: string, status: FindingStatus, resolutionNote?: string) =>
    apiClient<ArchiveFinding>(`/api/me/archive/findings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, resolutionNote })
    }),

  // Batch Status Update
  batchUpdateStatus: (ids: string[], status: FindingStatus) =>
    apiClient<{ success: boolean; count: number; status: FindingStatus }>(
      '/api/me/archive/findings/batch-status',
      {
        method: 'POST',
        body: JSON.stringify({ ids, status })
      }
    ),

  // Safe Transactional Merge
  mergeArtifacts: (payload: MergePayload) =>
    apiClient<{
      success: boolean;
      mergeId: string;
      survivingId: string;
      mergedId: string;
      survivingTitle: string;
    }>('/api/me/archive/merge', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Merge History
  getMerges: () => apiClient<MergeHistoryRecord[]>('/api/me/archive/merges'),

  // Undo Merge
  undoMerge: (id: string) =>
    apiClient<{ success: boolean; message: string }>(`/api/me/archive/merges/${id}/undo`, {
      method: 'POST'
    }),

  // Repairs
  repairMetadata: (payload: MetadataRepairPayload) =>
    apiClient<{ success: boolean; artifact: any }>('/api/me/archive/repair/metadata', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  repairRelationship: (payload: RelationshipRepairPayload) =>
    apiClient<{ success: boolean; removedId: string; type: string }>('/api/me/archive/repair/relationship', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  repairUnlinked: (payload: UnlinkedRepairPayload) =>
    apiClient<{ success: boolean; collectionItemId: string }>('/api/me/archive/repair/unlinked', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
};
