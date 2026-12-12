import { create } from 'zustand';
import {
  ArchiveOverview,
  ArchiveScan,
  ArchiveFinding,
  MergeHistoryRecord,
  MergePayload,
  MetadataRepairPayload,
  RelationshipRepairPayload,
  UnlinkedRepairPayload,
  ArchiveCategory,
  FindingSeverity,
  FindingStatus
} from '../types/archive';
import { archiveApi } from '../api/archive';

interface ArchiveStoreState {
  // Diagnostic Overview & Scans
  overview: ArchiveOverview | null;
  scans: ArchiveScan[];
  findings: ArchiveFinding[];
  totalFindings: number;
  merges: MergeHistoryRecord[];

  // Loading & Progress States
  isLoadingOverview: boolean;
  isLoadingFindings: boolean;
  isLoadingMerges: boolean;
  isScanning: boolean;
  scanProgressText: string;
  lastError: string | null;

  // Filter & Pagination States
  activeCategory: ArchiveCategory | 'all';
  activeSeverity: FindingSeverity | 'all';
  activeStatus: FindingStatus | 'all';
  searchQuery: string;
  currentPage: number;
  pageSize: number;

  // Selection & Modal States
  selectedFindingIds: string[];
  activeFinding: ArchiveFinding | null;
  isMergeModalOpen: boolean;
  mergeTargetFinding: ArchiveFinding | null;
  isScanCategoryModalOpen: boolean;

  // Actions
  fetchOverview: () => Promise<void>;
  fetchFindings: (page?: number) => Promise<void>;
  fetchMerges: () => Promise<void>;
  triggerScan: (categories?: ArchiveCategory[]) => Promise<ArchiveScan | null>;
  setCategoryFilter: (category: ArchiveCategory | 'all') => void;
  setSeverityFilter: (severity: FindingSeverity | 'all') => void;
  setStatusFilter: (status: FindingStatus | 'all') => void;
  setSearchQuery: (query: string) => void;
  setPage: (page: number) => void;

  // Selection
  toggleSelectFinding: (id: string) => void;
  selectAllFindings: () => void;
  clearSelectedFindings: () => void;

  // Finding Operations
  updateFindingStatus: (id: string, status: FindingStatus, note?: string) => Promise<void>;
  batchUpdateStatus: (status: FindingStatus) => Promise<void>;

  // Merge Operations
  openMergeModal: (finding: ArchiveFinding) => void;
  closeMergeModal: () => void;
  executeMerge: (payload: MergePayload) => Promise<boolean>;
  undoMerge: (mergeId: string) => Promise<boolean>;

  // Repair Operations
  repairMetadata: (payload: MetadataRepairPayload) => Promise<boolean>;
  repairRelationship: (payload: RelationshipRepairPayload) => Promise<boolean>;
  repairUnlinked: (payload: UnlinkedRepairPayload) => Promise<boolean>;

  // Dialog Controls
  setIsScanCategoryModalOpen: (open: boolean) => void;
  setActiveFinding: (finding: ArchiveFinding | null) => void;
  clearError: () => void;
}

export const useArchiveStore = create<ArchiveStoreState>((set, get) => ({
  overview: null,
  scans: [],
  findings: [],
  totalFindings: 0,
  merges: [],

  isLoadingOverview: false,
  isLoadingFindings: false,
  isLoadingMerges: false,
  isScanning: false,
  scanProgressText: '',
  lastError: null,

  activeCategory: 'all',
  activeSeverity: 'all',
  activeStatus: 'open',
  searchQuery: '',
  currentPage: 1,
  pageSize: 25,

  selectedFindingIds: [],
  activeFinding: null,
  isMergeModalOpen: false,
  mergeTargetFinding: null,
  isScanCategoryModalOpen: false,

  fetchOverview: async () => {
    set({ isLoadingOverview: true, lastError: null });
    try {
      const overview = await archiveApi.getOverview();
      set({ overview, isLoadingOverview: false });
    } catch (err: any) {
      console.error('Failed to fetch archive overview:', err);
      set({ isLoadingOverview: false, lastError: err.message || 'Failed to load archive overview' });
    }
  },

  fetchFindings: async (page) => {
    const state = get();
    const targetPage = page !== undefined ? page : state.currentPage;
    const offset = (targetPage - 1) * state.pageSize;

    set({ isLoadingFindings: true, lastError: null, currentPage: targetPage });
    try {
      const res = await archiveApi.getFindings({
        category: state.activeCategory,
        severity: state.activeSeverity,
        status: state.activeStatus,
        search: state.searchQuery,
        limit: state.pageSize,
        offset
      });
      set({
        findings: res.findings,
        totalFindings: res.total,
        isLoadingFindings: false
      });
    } catch (err: any) {
      console.error('Failed to fetch archive findings:', err);
      set({ isLoadingFindings: false, lastError: err.message || 'Failed to fetch findings' });
    }
  },

  fetchMerges: async () => {
    set({ isLoadingMerges: true });
    try {
      const merges = await archiveApi.getMerges();
      set({ merges, isLoadingMerges: false });
    } catch (err: any) {
      console.error('Failed to fetch merge history:', err);
      set({ isLoadingMerges: false });
    }
  },

  triggerScan: async (categories) => {
    set({ isScanning: true, scanProgressText: 'Inspecting cultural archive artifacts...', lastError: null });
    try {
      const res = await archiveApi.triggerScan(categories);
      set({ isScanning: false, scanProgressText: '' });

      // Refresh overview and findings
      await get().fetchOverview();
      await get().fetchFindings(1);
      return res.scan;
    } catch (err: any) {
      console.error('Archive scan failed:', err);
      set({ isScanning: false, scanProgressText: '', lastError: err.message || 'Scan execution failed' });
      return null;
    }
  },

  setCategoryFilter: (category) => {
    set({ activeCategory: category, currentPage: 1, selectedFindingIds: [] });
    get().fetchFindings(1);
  },

  setSeverityFilter: (severity) => {
    set({ activeSeverity: severity, currentPage: 1, selectedFindingIds: [] });
    get().fetchFindings(1);
  },

  setStatusFilter: (status) => {
    set({ activeStatus: status, currentPage: 1, selectedFindingIds: [] });
    get().fetchFindings(1);
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query, currentPage: 1 });
    get().fetchFindings(1);
  },

  setPage: (page) => {
    get().fetchFindings(page);
  },

  toggleSelectFinding: (id) => {
    const current = get().selectedFindingIds;
    if (current.includes(id)) {
      set({ selectedFindingIds: current.filter(item => item !== id) });
    } else {
      set({ selectedFindingIds: [...current, id] });
    }
  },

  selectAllFindings: () => {
    const ids = get().findings.map(f => f.id);
    set({ selectedFindingIds: ids });
  },

  clearSelectedFindings: () => {
    set({ selectedFindingIds: [] });
  },

  updateFindingStatus: async (id, status, note) => {
    try {
      await archiveApi.updateFindingStatus(id, status, note);
      // Optimistic or refresh
      set(state => ({
        findings: state.findings.map(f => (f.id === id ? { ...f, status, resolution_note: note || f.resolution_note } : f)),
        selectedFindingIds: state.selectedFindingIds.filter(selectedId => selectedId !== id)
      }));
      get().fetchOverview();
    } catch (err: any) {
      set({ lastError: err.message || 'Failed to update finding status' });
    }
  },

  batchUpdateStatus: async (status) => {
    const ids = get().selectedFindingIds;
    if (ids.length === 0) return;

    try {
      await archiveApi.batchUpdateStatus(ids, status);
      set(state => ({
        findings: state.findings.map(f => (ids.includes(f.id) ? { ...f, status } : f)),
        selectedFindingIds: []
      }));
      get().fetchOverview();
    } catch (err: any) {
      set({ lastError: err.message || 'Failed to update selected findings' });
    }
  },

  openMergeModal: (finding) => {
    set({ isMergeModalOpen: true, mergeTargetFinding: finding });
  },

  closeMergeModal: () => {
    set({ isMergeModalOpen: false, mergeTargetFinding: null });
  },

  executeMerge: async (payload) => {
    try {
      await archiveApi.mergeArtifacts(payload);
      set({ isMergeModalOpen: false, mergeTargetFinding: null });

      // Refresh overview, findings and merge history
      await get().fetchOverview();
      await get().fetchFindings();
      await get().fetchMerges();
      return true;
    } catch (err: any) {
      set({ lastError: err.message || 'Merge failed' });
      return false;
    }
  },

  undoMerge: async (mergeId) => {
    try {
      await archiveApi.undoMerge(mergeId);
      await get().fetchOverview();
      await get().fetchFindings();
      await get().fetchMerges();
      return true;
    } catch (err: any) {
      set({ lastError: err.message || 'Failed to undo merge' });
      return false;
    }
  },

  repairMetadata: async (payload) => {
    try {
      await archiveApi.repairMetadata(payload);
      if (payload.findingId) {
        set(state => ({
          findings: state.findings.map(f => (f.id === payload.findingId ? { ...f, status: 'resolved' } : f))
        }));
      }
      get().fetchOverview();
      return true;
    } catch (err: any) {
      set({ lastError: err.message || 'Failed to repair metadata' });
      return false;
    }
  },

  repairRelationship: async (payload) => {
    try {
      await archiveApi.repairRelationship(payload);
      if (payload.findingId) {
        set(state => ({
          findings: state.findings.map(f => (f.id === payload.findingId ? { ...f, status: 'resolved' } : f))
        }));
      }
      get().fetchOverview();
      return true;
    } catch (err: any) {
      set({ lastError: err.message || 'Failed to repair relationship' });
      return false;
    }
  },

  repairUnlinked: async (payload) => {
    try {
      await archiveApi.repairUnlinked(payload);
      if (payload.findingId) {
        set(state => ({
          findings: state.findings.map(f => (f.id === payload.findingId ? { ...f, status: 'resolved' } : f))
        }));
      }
      get().fetchOverview();
      return true;
    } catch (err: any) {
      set({ lastError: err.message || 'Failed to link artifact' });
      return false;
    }
  },

  setIsScanCategoryModalOpen: (open) => {
    set({ isScanCategoryModalOpen: open });
  },

  setActiveFinding: (finding) => {
    set({ activeFinding: finding });
  },

  clearError: () => {
    set({ lastError: null });
  }
}));
