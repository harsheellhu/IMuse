import { create } from 'zustand';
import {
  CanonTier,
  CanonEntry,
  CanonEvaluation,
  CanonReflection,
  CanonList,
  CanonHistoryYearGroup,
  CanonTasteStats
} from '../types/canon';
import { canonApi } from '../api/canon';

interface CanonStoreState {
  // Persisted Canon Data
  entries: CanonEntry[];
  tiers: CanonTier[];
  lists: CanonList[];
  history: CanonHistoryYearGroup[];
  stats: CanonTasteStats | null;
  isLoading: boolean;
  isLoaded: boolean;

  // View Filtering & Exploration
  activeTierFilter: string | 'all';
  activeCategoryFilter: string | 'all';
  searchQuery: string;
  sortOption: 'rank' | 'date_added_desc' | 'date_added_asc' | 'title_asc' | 'title_desc';
  activeLayout: 'grid' | 'masonry' | 'editorial' | 'minimal';

  // Transient Modal States
  isCanonModalOpen: boolean;
  editingEntry: CanonEntry | null;
  editingArtifact: any | null; // Content artifact if opening editor before it is in canon
  isTierManagerOpen: boolean;
  isListEditorOpen: boolean;
  editingList: CanonList | null;

  // Actions - Data Loading
  loadCanon: (force?: boolean) => Promise<void>;
  loadStats: () => Promise<void>;
  loadHistory: () => Promise<void>;

  // Actions - Entries
  addEntryToCanon: (
    contentId: string,
    tierId?: string,
    options?: {
      personalRank?: number;
      isFeatured?: boolean;
      evaluations?: Partial<CanonEvaluation>[];
      reflection?: Partial<CanonReflection>;
    }
  ) => Promise<CanonEntry | void>;
  updateEntry: (id: string, updates: { tierId?: string; personalRank?: number; isFeatured?: boolean }) => Promise<void>;
  moveEntryToTier: (entryId: string, targetTierId: string, personalRank?: number) => Promise<void>;
  reorderEntriesWithinTier: (tierId: string, entryIds: string[]) => Promise<void>;
  removeEntryFromCanon: (id: string) => Promise<void>;
  setFeaturedEntry: (id: string) => Promise<void>;
  saveEvaluations: (id: string, evaluations: Partial<CanonEvaluation>[]) => Promise<void>;
  saveReflection: (id: string, reflection: Partial<CanonReflection>) => Promise<void>;

  // Actions - Tiers
  createTier: (data: { name: string; description?: string; color?: string; icon?: string; rankOrder?: number }) => Promise<CanonTier | void>;
  updateTier: (id: string, data: { name?: string; description?: string; color?: string; icon?: string; rankOrder?: number }) => Promise<void>;
  deleteTier: (id: string) => Promise<void>;
  deleteTierWithOptions: (id: string, action: 'move' | 'unassigned' | 'remove', targetTierId?: string) => Promise<void>;
  reorderTiers: (tierOrders: Array<{ id: string; rankOrder: number }>) => Promise<void>;

  // Actions - Top Lists
  createList: (data: { title: string; description?: string; category?: string; sortMode?: 'manual' | 'rating' }) => Promise<CanonList | void>;
  updateList: (id: string, data: { title?: string; description?: string; category?: string; sortMode?: 'manual' | 'rating' }) => Promise<void>;
  deleteList: (id: string) => Promise<void>;
  addItemToList: (listId: string, canonEntryId: string, note?: string) => Promise<void>;
  reorderListItems: (listId: string, itemOrders: Array<{ canonEntryId: string; rankOrder: number }>) => Promise<void>;
  removeItemFromList: (listId: string, canonEntryId: string) => Promise<void>;

  // Filter & Search Controls
  setActiveTierFilter: (tierId: string | 'all') => void;
  setActiveCategoryFilter: (category: string | 'all') => void;
  setSearchQuery: (query: string) => void;
  setSortOption: (sort: 'rank' | 'date_added_desc' | 'date_added_asc' | 'title_asc' | 'title_desc') => void;
  setActiveLayout: (layout: 'grid' | 'masonry' | 'editorial' | 'minimal') => void;

  // Modals & Panels
  openCanonEditor: (entryOrArtifact: CanonEntry | any) => void;
  closeCanonEditor: () => void;
  openTierManager: () => void;
  closeTierManager: () => void;
  openListEditor: (list?: CanonList | null) => void;
  closeListEditor: () => void;

  // Selectors
  isArtifactInCanon: (contentId: string) => boolean;
  getCanonEntryByContentId: (contentId: string) => CanonEntry | undefined;
}

export const useCanonStore = create<CanonStoreState>((set, get) => ({
  // Initial state
  entries: [],
  tiers: [],
  lists: [],
  history: [],
  stats: null,
  isLoading: false,
  isLoaded: false,

  activeTierFilter: 'all',
  activeCategoryFilter: 'all',
  searchQuery: '',
  sortOption: 'rank',
  activeLayout: 'grid',

  isCanonModalOpen: false,
  editingEntry: null,
  editingArtifact: null,
  isTierManagerOpen: false,
  isListEditorOpen: false,
  editingList: null,

  // Load all Canon data
  loadCanon: async (force = false) => {
    if (get().isLoaded && !force) return;

    set({ isLoading: true });
    try {
      const [entries, tiers, lists] = await Promise.all([
        canonApi.getEntries(),
        canonApi.getTiers(),
        canonApi.getLists()
      ]);

      set({
        entries: Array.isArray(entries) ? entries : [],
        tiers: Array.isArray(tiers) ? tiers : [],
        lists: Array.isArray(lists) ? lists : [],
        isLoaded: true,
        isLoading: false
      });

      // Lazy load analytics in parallel
      get().loadStats().catch(console.error);
      get().loadHistory().catch(console.error);
    } catch (err) {
      console.error('Failed to load Personal Canon data:', err);
      set({ isLoading: false });
    }
  },

  loadStats: async () => {
    try {
      const stats = await canonApi.getStats();
      set({ stats });
    } catch (err) {
      console.error('Failed to load canon stats:', err);
    }
  },

  loadHistory: async () => {
    try {
      const history = await canonApi.getHistory();
      set({ history: Array.isArray(history) ? history : [] });
    } catch (err) {
      console.error('Failed to load canon history:', err);
    }
  },

  // Add entry
  addEntryToCanon: async (contentId, tierId, options = {}) => {
    try {
      const savedEntry = await canonApi.addEntry({
        contentId,
        tierId,
        personalRank: options.personalRank,
        isFeatured: options.isFeatured,
        evaluations: options.evaluations,
        reflection: options.reflection
      });

      set((state) => {
        const filtered = state.entries.filter((e) => e.contentId !== contentId);
        return {
          entries: [savedEntry, ...filtered]
        };
      });

      // Refresh stats & history in background
      get().loadStats().catch(console.error);
      get().loadHistory().catch(console.error);

      return savedEntry;
    } catch (err) {
      console.error('Failed to add entry to canon:', err);
    }
  },

  // Update entry
  updateEntry: async (id, updates) => {
    // Optimistic update
    set((state) => ({
      entries: state.entries.map((e) => {
        if (e.id !== id) return e;
        const newTier = updates.tierId
          ? state.tiers.find((t) => t.id === updates.tierId) || e.tier
          : e.tier;
        return {
          ...e,
          ...updates,
          tierId: updates.tierId || e.tierId,
          tier: newTier,
          isFeatured: updates.isFeatured !== undefined ? updates.isFeatured : e.isFeatured
        };
      })
    }));

    try {
      const updated = await canonApi.updateEntry(id, updates);
      set((state) => ({
        entries: state.entries.map((e) => (e.id === id ? { ...e, ...updated } : e))
      }));
      get().loadStats().catch(console.error);
      get().loadHistory().catch(console.error);
    } catch (err) {
      console.error('Failed to update canon entry:', err);
      // Revert if error
      get().loadCanon(true);
    }
  },

  // Move entry to tier
  moveEntryToTier: async (entryId, targetTierId, personalRank) => {
    const targetTier = get().tiers.find(t => t.id === targetTierId);
    set((state) => ({
      entries: state.entries.map((e) => {
        if (e.id !== entryId) return e;
        return {
          ...e,
          tierId: targetTierId,
          personalRank: personalRank !== undefined ? personalRank : e.personalRank,
          tier: targetTier || e.tier
        };
      })
    }));

    try {
      const updated = await canonApi.moveEntry(entryId, targetTierId, personalRank);
      set((state) => ({
        entries: state.entries.map((e) => (e.id === entryId ? { ...e, ...updated } : e))
      }));
    } catch (err) {
      console.error('Failed to move canon entry:', err);
      get().loadCanon(true);
    }
  },

  // Reorder entries within tier
  reorderEntriesWithinTier: async (tierId, entryIds) => {
    const entryOrders = entryIds.map((id, index) => ({ id, rank: index + 1 }));

    // Optimistic update
    set((state) => ({
      entries: state.entries.map((e) => {
        const found = entryOrders.find(o => o.id === e.id);
        if (found) {
          return { ...e, personalRank: found.rank };
        }
        return e;
      })
    }));

    try {
      await canonApi.reorderEntries(entryOrders, tierId);
    } catch (err) {
      console.error('Failed to reorder canon entries:', err);
      get().loadCanon(true);
    }
  },

  // Remove entry
  removeEntryFromCanon: async (id) => {
    // Optimistic removal
    const previousEntries = get().entries;
    set((state) => ({
      entries: state.entries.filter((e) => e.id !== id)
    }));

    try {
      await canonApi.removeEntry(id);
      get().loadStats().catch(console.error);
      get().loadHistory().catch(console.error);
    } catch (err) {
      console.error('Failed to remove entry from canon:', err);
      set({ entries: previousEntries });
    }
  },

  // Set featured entry
  setFeaturedEntry: async (id) => {
    set((state) => ({
      entries: state.entries.map((e) => ({
        ...e,
        isFeatured: e.id === id
      }))
    }));

    try {
      await canonApi.updateEntry(id, { isFeatured: true });
    } catch (err) {
      console.error('Failed to set featured canon entry:', err);
    }
  },

  // Save evaluations
  saveEvaluations: async (id, evaluations) => {
    try {
      const saved = await canonApi.saveEvaluations(id, evaluations);
      set((state) => ({
        entries: state.entries.map((e) =>
          e.id === id ? { ...e, evaluations: saved } : e
        ),
        editingEntry:
          state.editingEntry?.id === id
            ? { ...state.editingEntry, evaluations: saved }
            : state.editingEntry
      }));
      get().loadStats().catch(console.error);
    } catch (err) {
      console.error('Failed to save evaluations:', err);
    }
  },

  // Save reflection
  saveReflection: async (id, reflection) => {
    try {
      const saved = await canonApi.saveReflection(id, reflection);
      set((state) => ({
        entries: state.entries.map((e) =>
          e.id === id ? { ...e, reflection: saved } : e
        ),
        editingEntry:
          state.editingEntry?.id === id
            ? { ...state.editingEntry, reflection: saved }
            : state.editingEntry
      }));
    } catch (err) {
      console.error('Failed to save reflection:', err);
    }
  },

  // Tiers
  createTier: async (data) => {
    try {
      const created = await canonApi.createTier(data);
      set((state) => ({
        tiers: [...state.tiers, created]
      }));
      return created;
    } catch (err) {
      console.error('Failed to create tier:', err);
    }
  },

  updateTier: async (id, data) => {
    set((state) => ({
      tiers: state.tiers.map((t) => (t.id === id ? { ...t, ...data } : t))
    }));

    try {
      const updated = await canonApi.updateTier(id, data);
      set((state) => ({
        tiers: state.tiers.map((t) => (t.id === id ? { ...t, ...updated } : t))
      }));
    } catch (err) {
      console.error('Failed to update tier:', err);
    }
  },

  deleteTier: async (id) => {
    const prevTiers = get().tiers;
    set((state) => ({
      tiers: state.tiers.filter((t) => t.id !== id)
    }));

    try {
      await canonApi.deleteTier(id);
      get().loadCanon(true);
    } catch (err) {
      console.error('Failed to delete tier:', err);
      set({ tiers: prevTiers });
    }
  },

  deleteTierWithOptions: async (id, action, targetTierId) => {
    const prevTiers = get().tiers;
    set((state) => ({
      tiers: state.tiers.filter((t) => t.id !== id)
    }));

    try {
      await canonApi.deleteTierWithOptions(id, action, targetTierId);
      get().loadCanon(true);
    } catch (err) {
      console.error('Failed to delete tier with options:', err);
      set({ tiers: prevTiers });
    }
  },

  reorderTiers: async (tierOrders) => {
    // Optimistic update
    set((state) => ({
      tiers: state.tiers
        .map((t) => {
          const found = tierOrders.find((o) => o.id === t.id);
          return found ? { ...t, rankOrder: found.rankOrder } : t;
        })
        .sort((a, b) => a.rankOrder - b.rankOrder)
    }));

    try {
      const updated = await canonApi.reorderTiers(tierOrders);
      set({ tiers: updated });
    } catch (err) {
      console.error('Failed to reorder tiers:', err);
      get().loadCanon(true);
    }
  },

  // Lists
  createList: async (data) => {
    try {
      const created = await canonApi.createList(data);
      set((state) => ({
        lists: [...state.lists, created]
      }));
      return created;
    } catch (err) {
      console.error('Failed to create top list:', err);
    }
  },

  updateList: async (id, data) => {
    set((state) => ({
      lists: state.lists.map((l) => (l.id === id ? { ...l, ...data } : l))
    }));

    try {
      const updated = await canonApi.updateList(id, data);
      set((state) => ({
        lists: state.lists.map((l) => (l.id === id ? { ...l, ...updated } : l))
      }));
    } catch (err) {
      console.error('Failed to update top list:', err);
    }
  },

  deleteList: async (id) => {
    set((state) => ({
      lists: state.lists.filter((l) => l.id !== id)
    }));

    try {
      await canonApi.deleteList(id);
    } catch (err) {
      console.error('Failed to delete top list:', err);
    }
  },

  addItemToList: async (listId, canonEntryId, note) => {
    try {
      await canonApi.addListItem(listId, { canonEntryId, note });
      const lists = await canonApi.getLists();
      set({ lists: Array.isArray(lists) ? lists : [] });
    } catch (err) {
      console.error('Failed to add item to list:', err);
    }
  },

  reorderListItems: async (listId, itemOrders) => {
    // Optimistic reorder
    set((state) => ({
      lists: state.lists.map((l) => {
        if (l.id !== listId) return l;
        const rankMap = new Map(itemOrders.map((o) => [o.canonEntryId, o.rankOrder]));
        const sorted = [...l.items].sort((a, b) => {
          const rankA = rankMap.get(a.canonEntryId) ?? a.rankOrder;
          const rankB = rankMap.get(b.canonEntryId) ?? b.rankOrder;
          return rankA - rankB;
        });
        return { ...l, items: sorted };
      })
    }));

    try {
      await canonApi.reorderListItems(listId, itemOrders);
    } catch (err) {
      console.error('Failed to reorder list items:', err);
    }
  },

  removeItemFromList: async (listId, canonEntryId) => {
    set((state) => ({
      lists: state.lists.map((l) => {
        if (l.id !== listId) return l;
        return {
          ...l,
          itemCount: Math.max(0, l.itemCount - 1),
          items: l.items.filter((it) => it.canonEntryId !== canonEntryId)
        };
      })
    }));

    try {
      await canonApi.removeListItem(listId, canonEntryId);
    } catch (err) {
      console.error('Failed to remove item from list:', err);
    }
  },

  // Filter setters
  setActiveTierFilter: (activeTierFilter) => set({ activeTierFilter }),
  setActiveCategoryFilter: (activeCategoryFilter) => set({ activeCategoryFilter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSortOption: (sortOption) => set({ sortOption }),
  setActiveLayout: (activeLayout) => set({ activeLayout }),

  // Modal open/close
  openCanonEditor: (entryOrArtifact) => {
    if (!entryOrArtifact) return;

    // Check if it's already an existing CanonEntry
    if (entryOrArtifact.contentId && entryOrArtifact.tierId) {
      set({
        isCanonModalOpen: true,
        editingEntry: entryOrArtifact,
        editingArtifact: entryOrArtifact.artifact || null
      });
    } else {
      // It's a raw content artifact from a card or viewer
      const existing = get().getCanonEntryByContentId(entryOrArtifact.id);
      if (existing) {
        set({
          isCanonModalOpen: true,
          editingEntry: existing,
          editingArtifact: existing.artifact || entryOrArtifact
        });
      } else {
        set({
          isCanonModalOpen: true,
          editingEntry: null,
          editingArtifact: entryOrArtifact
        });
      }
    }
  },

  closeCanonEditor: () => set({ isCanonModalOpen: false, editingEntry: null, editingArtifact: null }),

  openTierManager: () => set({ isTierManagerOpen: true }),
  closeTierManager: () => set({ isTierManagerOpen: false }),

  openListEditor: (list = null) => set({ isListEditorOpen: true, editingList: list }),
  closeListEditor: () => set({ isListEditorOpen: false, editingList: null }),

  // Selectors
  isArtifactInCanon: (contentId) => {
    return get().entries.some((e) => e.contentId === contentId);
  },

  getCanonEntryByContentId: (contentId) => {
    return get().entries.find((e) => e.contentId === contentId);
  }
}));
