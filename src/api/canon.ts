import { apiClient } from './client';
import {
  CanonTier,
  CanonEntry,
  CanonEvaluation,
  CanonReflection,
  CanonList,
  CanonHistoryYearGroup,
  CanonTasteStats
} from '../types/canon';

export const canonApi = {
  // Entries
  getEntries: () => apiClient<CanonEntry[]>('/api/me/canon'),

  addEntry: (data: {
    contentId: string;
    tierId?: string;
    personalRank?: number;
    isFeatured?: boolean;
    evaluations?: Partial<CanonEvaluation>[];
    reflection?: Partial<CanonReflection>;
  }) =>
    apiClient<CanonEntry>('/api/me/canon/entries', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  updateEntry: (
    id: string,
    data: {
      tierId?: string;
      personalRank?: number;
      isFeatured?: boolean;
    }
  ) =>
    apiClient<CanonEntry>(`/api/me/canon/entries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),

  removeEntry: (id: string) =>
    apiClient<{ success: boolean; removedEntryId: string; contentId: string }>(
      `/api/me/canon/entries/${id}`,
      {
        method: 'DELETE'
      }
    ),

  saveEvaluations: (id: string, evaluations: Partial<CanonEvaluation>[]) =>
    apiClient<CanonEvaluation[]>(`/api/me/canon/entries/${id}/evaluations`, {
      method: 'PUT',
      body: JSON.stringify({ evaluations })
    }),

  saveReflection: (id: string, reflection: Partial<CanonReflection>) =>
    apiClient<CanonReflection>(`/api/me/canon/entries/${id}/reflection`, {
      method: 'PUT',
      body: JSON.stringify(reflection)
    }),

  // Tiers
  getTiers: () => apiClient<CanonTier[]>('/api/me/canon/tiers'),

  createTier: (data: {
    name: string;
    description?: string;
    color?: string;
    icon?: string;
    rankOrder?: number;
  }) =>
    apiClient<CanonTier>('/api/me/canon/tiers', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  updateTier: (
    id: string,
    data: {
      name?: string;
      description?: string;
      color?: string;
      icon?: string;
      rankOrder?: number;
    }
  ) =>
    apiClient<CanonTier>(`/api/me/canon/tiers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),

  deleteTier: (id: string) =>
    apiClient<{ success: boolean; reassignedTo: string | null }>(`/api/me/canon/tiers/${id}`, {
      method: 'DELETE'
    }),

  deleteTierWithOptions: (id: string, action: 'move' | 'unassigned' | 'remove', targetTierId?: string) =>
    apiClient<{ success: boolean; tierId: string; action: string }>(`/api/me/canon/tiers/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ action, targetTierId })
    }),

  reorderTiers: (tierOrders: Array<{ id: string; rankOrder: number }>) =>
    apiClient<CanonTier[]>('/api/me/canon/tiers/reorder', {
      method: 'POST',
      body: JSON.stringify({ tierOrders })
    }),

  reorderEntries: (entryOrders: Array<{ id: string; rank: number }>, tierId?: string) =>
    apiClient<{ success: boolean; count: number }>('/api/me/canon/entries/reorder', {
      method: 'POST',
      body: JSON.stringify({ entryOrders, tierId })
    }),

  moveEntry: (id: string, targetTierId: string, personalRank?: number) =>
    apiClient<CanonEntry>(`/api/me/canon/entries/${id}/move`, {
      method: 'POST',
      body: JSON.stringify({ targetTierId, personalRank })
    }),

  // Lists
  getLists: () => apiClient<CanonList[]>('/api/me/canon/lists'),

  createList: (data: {
    title: string;
    description?: string;
    category?: string;
    sortMode?: 'manual' | 'rating';
  }) =>
    apiClient<CanonList>('/api/me/canon/lists', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  updateList: (
    id: string,
    data: {
      title?: string;
      description?: string;
      category?: string;
      sortMode?: 'manual' | 'rating';
    }
  ) =>
    apiClient<CanonList>(`/api/me/canon/lists/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),

  deleteList: (id: string) =>
    apiClient<{ success: boolean; deletedListId: string }>(`/api/me/canon/lists/${id}`, {
      method: 'DELETE'
    }),

  addListItem: (
    listId: string,
    data: { canonEntryId: string; note?: string }
  ) =>
    apiClient<{ id: string; listId: string; canonEntryId: string; rankOrder: number; note: string }>(
      `/api/me/canon/lists/${listId}/items`,
      {
        method: 'POST',
        body: JSON.stringify(data)
      }
    ),

  reorderListItems: (
    listId: string,
    itemOrders: Array<{ canonEntryId: string; rankOrder: number }>
  ) =>
    apiClient<{ success: boolean }>(`/api/me/canon/lists/${listId}/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ itemOrders })
    }),

  removeListItem: (listId: string, canonEntryId: string) =>
    apiClient<{ success: boolean }>(`/api/me/canon/lists/${listId}/items/${canonEntryId}`, {
      method: 'DELETE'
    }),

  // Analytics & History
  getStats: () => apiClient<CanonTasteStats>('/api/me/canon/stats'),

  getHistory: () => apiClient<CanonHistoryYearGroup[]>('/api/me/canon/history')
};
