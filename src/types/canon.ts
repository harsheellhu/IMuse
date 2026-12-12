export type CanonDimensionKey =
  | 'emotional_impact'
  | 'visual_beauty'
  | 'cultural_significance'
  | 'personal_attachment'
  | 'revisit_value'
  | 'creative_inspiration'
  | string;

export interface CanonDimensionMeta {
  key: CanonDimensionKey;
  label: string;
  description: string;
  relevantCategories?: string[];
  icon: string;
}

export const CANON_DIMENSIONS: CanonDimensionMeta[] = [
  {
    key: 'emotional_impact',
    label: 'Emotional Impact',
    description: 'Resonance, depth of feeling, and enduring visceral reaction.',
    relevantCategories: ['Literature', 'Film', 'Music', 'TV', 'Cinema'],
    icon: 'Heart'
  },
  {
    key: 'visual_beauty',
    label: 'Visual Beauty',
    description: 'Aesthetic composition, light, geometry, texture, and form.',
    relevantCategories: ['Visual', 'Architecture', 'Travel', 'Place', 'Film', 'Design', 'Art'],
    icon: 'Eye'
  },
  {
    key: 'cultural_significance',
    label: 'Cultural Significance',
    description: 'Historical turning point, societal resonance, or paradigm shift.',
    relevantCategories: ['Literature', 'Film', 'Architecture', 'Music', 'Visual'],
    icon: 'Landmark'
  },
  {
    key: 'personal_attachment',
    label: 'Personal Attachment',
    description: 'Intimate memories, private meaning, or personal life chapter.',
    relevantCategories: ['All'],
    icon: 'Bookmark'
  },
  {
    key: 'revisit_value',
    label: 'Revisit Value',
    description: 'How richly the work rewards repeat viewings, readings, or listening.',
    relevantCategories: ['Film', 'Music', 'Literature', 'Visual', 'Place'],
    icon: 'RotateCcw'
  },
  {
    key: 'creative_inspiration',
    label: 'Creative Inspiration',
    description: 'Catalyst for creative ideas, taste evolution, and artistic reference.',
    relevantCategories: ['Visual', 'Architecture', 'Music', 'Design', 'Literature', 'Film'],
    icon: 'Sparkles'
  }
];

export interface CanonTier {
  id: string;
  userId?: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  rankOrder: number;
  isSystem: boolean | number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CanonEvaluation {
  id?: string;
  canonEntryId?: string;
  dimension: CanonDimensionKey;
  score: number | null;
  notes?: string | null;
  updatedAt?: string;
}

export interface CanonQuote {
  quote: string;
  source?: string;
  pageOrTime?: string;
}

export interface CanonReflection {
  id?: string;
  canonEntryId?: string;
  whyItMatters?: string;
  favoriteMoment?: string;
  personalAssociation?: string;
  creativeInfluence?: string;
  revisitNotes?: string;
  privateQuotes: CanonQuote[];
  updatedAt?: string;
}

export interface CanonArtifact {
  id: string;
  type: string;
  title: string;
  description?: string;
  creator?: string;
  imageUrl?: string;
  coverImage?: string;
  posterImage?: string;
  category?: string;
  metadata?: any;
  tags?: string[];
  isUnavailable?: boolean;
}

export interface CanonEntry {
  id: string;
  userId: string;
  contentId: string;
  tierId: string;
  personalRank: number;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
  tier?: CanonTier | null;
  artifact: CanonArtifact;
  evaluations: CanonEvaluation[];
  reflection?: CanonReflection | null;
}

export interface CanonListItem {
  id: string;
  canonEntryId: string;
  rankOrder: number;
  note?: string;
  title: string;
  type: string;
  category: string;
  creator?: string;
  imageUrl?: string;
  tierName?: string;
  tierColor?: string;
}

export interface CanonList {
  id: string;
  userId: string;
  title: string;
  description?: string;
  category: string;
  sortMode: 'manual' | 'rating';
  itemCount: number;
  items: CanonListItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CanonHistoryEvent {
  id: string;
  user_id: string;
  canon_entry_id?: string;
  content_id: string;
  action: 'inducted' | 'tier_changed' | 'evaluated' | 'removed';
  snapshot_year: number;
  previous_tier_id?: string;
  previous_tier_name?: string;
  previous_tier_color?: string;
  new_tier_id?: string;
  new_tier_name?: string;
  new_tier_color?: string;
  title: string;
  category: string;
  type: string;
  image_url?: string;
  creator?: string;
  metadata?: string;
  recorded_at: string;
}

export interface CanonHistoryYearGroup {
  year: number;
  inductionsCount: number;
  tierChangesCount: number;
  events: CanonHistoryEvent[];
}

export interface CanonTasteStats {
  totalEntries: number;
  categories: Array<{ category: string; count: number }>;
  tiers: Array<{ id: string; name: string; color: string; count: number }>;
  dimensions: Array<{ dimension: string; average_score: number; rated_count: number }>;
  creators: Array<{ creator: string; count: number }>;
  decades: Array<{ decade: string; count: number }>;
}
