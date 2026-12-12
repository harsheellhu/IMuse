import type { Post } from './index';

export type ArchiveCategory =
  | 'duplicates'
  | 'metadata'
  | 'media'
  | 'relationships'
  | 'unlinked'
  | 'palettes';

export type FindingSeverity = 'critical' | 'warning' | 'info';

export type FindingStatus = 'open' | 'resolved' | 'dismissed' | 'snoozed';

export type DuplicateClassification =
  | 'exact'
  | 'very_likely'
  | 'possible'
  | 'similar_distinct';

export interface DuplicateEvidence {
  candidateId: string;
  primaryId: string;
  confidence: DuplicateClassification;
  reasons: string[];
  differingFields: string[];
  similarityScores?: {
    title?: number;
    cleanTitle?: number;
    urlMatch?: boolean;
    creatorMatch?: boolean;
    yearDiff?: number | null;
  };
}

export interface MetadataEvidence {
  missingFields?: string[];
  issues?: string[];
  category?: string;
  type?: string;
  suggestedAction?: string;
}

export interface MediaEvidence {
  issue?: 'missing_image' | 'unsupported_scheme' | 'whitespace_uri' | 'missing_audio_blob' | 'broken_reference';
  imageUrl?: string;
  localPath?: string;
  audioBlobId?: string;
}

export interface RelationshipEvidence {
  type: 'collection_item' | 'trail_step' | 'canon_entry';
  referenceId: string;
  orphanedContentId: string;
  containerId?: string;
  containerName?: string;
}

export interface UnlinkedEvidence {
  hasZeroCollections: boolean;
  hasZeroTrails: boolean;
  hasZeroCanon: boolean;
  tagsCount: number;
}

export interface PaletteEvidence {
  imageUrl?: string;
  suggestedAction?: string;
}

export interface ArchiveArtifact {
  id: string;
  type: string;
  title: string;
  creator?: string;
  creatorId?: string;
  description?: string;
  image_url?: string;
  imageUrl?: string;
  category: string;
  tags?: string[];
  metadata?: Record<string, any>;
  created_at?: string;
  updated_at?: string;
  likes?: number;
  saves?: number;
  comments?: number;
}

export interface ArchiveFinding {
  id: string;
  scan_id: string;
  user_id: string;
  category: ArchiveCategory;
  severity: FindingSeverity;
  content_id?: string | null;
  title: string;
  explanation: string;
  detection_method: string;
  evidence?: DuplicateEvidence | MetadataEvidence | MediaEvidence | RelationshipEvidence | UnlinkedEvidence | PaletteEvidence | any;
  status: FindingStatus;
  resolution_note?: string | null;
  first_detected_at: string;
  latest_scan_at: string;
  resolved_at?: string | null;
  content?: ArchiveArtifact | null;
  candidateContent?: ArchiveArtifact | null;
}

export interface ArchiveScan {
  id: string;
  user_id: string;
  status: string;
  categories: ArchiveCategory[];
  records_inspected: number;
  findings_count: number;
  critical_count: number;
  warning_count: number;
  info_count: number;
  health_score: number;
  duration_ms: number;
  error_message?: string | null;
  started_at: string;
  completed_at?: string | null;
}

export interface ScoreFactors {
  baseScore: number;
  formula: string;
  criticalCount: number;
  criticalPenalty: number;
  warningCount: number;
  warningPenalty: number;
  infoCount: number;
  infoPenalty: number;
  totalDeductions: number;
}

export interface ArchiveOverview {
  totalArtifacts: number;
  accessibleRecords: number;
  healthScore: number;
  scoreFactors: ScoreFactors;
  countsBySeverity: Record<FindingSeverity, number>;
  countsByCategory: Record<ArchiveCategory, number>;
  totalOpenFindings: number;
  lastScan: ArchiveScan | null;
}

export interface MergeHistoryRecord {
  id: string;
  survivingId: string;
  mergedId: string;
  survivingTitle: string;
  mergedTitle: string;
  status: 'active' | 'undone';
  undoneAt?: string | null;
  createdAt: string;
  resolvedFields: Record<string, any>;
}

export interface MergePayload {
  survivingId: string;
  mergedId: string;
  findingId?: string;
  fieldResolutions?: Record<string, any>;
  combineTags?: boolean;
  preserveNotes?: boolean;
}

export interface MetadataRepairPayload {
  contentId: string;
  fields: {
    title?: string;
    creator?: string;
    description?: string;
    category?: string;
    year?: number | string;
    author?: string;
    director?: string;
    artist?: string;
    architect?: string;
    city?: string;
    tags?: string[] | string;
    image_url?: string;
    metadata?: Record<string, any>;
  };
  findingId?: string;
}

export interface RelationshipRepairPayload {
  type: 'collection_item' | 'trail_step' | 'canon_entry';
  id: string;
  findingId?: string;
}

export interface UnlinkedRepairPayload {
  contentId: string;
  collectionId: string;
  findingId?: string;
}

export interface ArchiveCategoryMeta {
  key: ArchiveCategory;
  label: string;
  shortDescription: string;
  fullExplanation: string;
  iconName: string;
}

export const ARCHIVE_CATEGORIES: ArchiveCategoryMeta[] = [
  {
    key: 'duplicates',
    label: 'Duplicate Detection',
    shortDescription: 'Multi-signal detection of matching titles, media, and records',
    fullExplanation: 'Compares text similarity (Levenshtein and Jaccard tokens), canonical media identifiers, creators, and release years to group identical or near-duplicate artifacts for side-by-side review.',
    iconName: 'Copy'
  },
  {
    key: 'metadata',
    label: 'Metadata Completeness',
    shortDescription: 'Domain-specific missing fields and promotional title cleanup',
    fullExplanation: 'Evaluates required fields based on category (authors for literature, directors for films, artists for visual art, coordinates for places) and detects placeholder text or promotional junk.',
    iconName: 'FileText'
  },
  {
    key: 'media',
    label: 'Media & Artwork Integrity',
    shortDescription: 'Missing artwork, broken local paths, and audio storage blobs',
    fullExplanation: 'Audits artwork references, invalid protocols, whitespace errors, and cross-references IndexedDB audio blob identifiers to ensure offline playback reliability.',
    iconName: 'Image'
  },
  {
    key: 'relationships',
    label: 'Relationship Integrity',
    shortDescription: 'Broken collection references and dangling trail links',
    fullExplanation: 'Scans foreign key relationships across collections, cultural trails, and personal canon to flag and safely clean orphaned references.',
    iconName: 'GitBranch'
  },
  {
    key: 'unlinked',
    label: 'Unlinked Artifacts',
    shortDescription: 'Items existing in isolation without collections, trails, or canon',
    fullExplanation: 'Identifies cultural items that are not part of any curation or narrative trail, offering quick one-click assignment to thematic collections.',
    iconName: 'FolderMinus'
  },
  {
    key: 'palettes',
    label: 'Color Palette Audit',
    shortDescription: 'Artifacts with unextracted chromatic swatches',
    fullExplanation: 'Finds visual artifacts lacking cached dominant color palettes, allowing progressive background extraction for rich museum ambient styling.',
    iconName: 'Palette'
  }
];
