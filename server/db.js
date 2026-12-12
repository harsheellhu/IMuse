import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize database
const dbPath = path.resolve(__dirname, '../imuse.db');
const db = new Database(dbPath, { 
  // verbose: console.log // uncomment to debug SQL queries
});

// Enable WAL mode for better concurrent performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Safe theme & custom palette migrations
try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS custom_palettes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      base_theme_id TEXT,
      is_dark INTEGER DEFAULT 1,
      colors TEXT NOT NULL,
      created_at INTEGER,
      updated_at INTEGER,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
} catch (e) {}

try {
  db.exec(`ALTER TABLE preferences ADD COLUMN custom_palettes TEXT DEFAULT '[]'`);
} catch (e) {}
try {
  db.exec(`ALTER TABLE preferences ADD COLUMN favorite_palettes TEXT DEFAULT '[]'`);
} catch (e) {}
try {
  db.exec(`ALTER TABLE preferences ADD COLUMN recent_palettes TEXT DEFAULT '[]'`);
} catch (e) {}

// Smart Collections schema additions
try { db.exec(`ALTER TABLE collections ADD COLUMN type TEXT DEFAULT 'manual'`); } catch (e) {}
try { db.exec(`ALTER TABLE collections ADD COLUMN match_operator TEXT DEFAULT 'all'`); } catch (e) {}
try { db.exec(`ALTER TABLE collections ADD COLUMN rules TEXT DEFAULT '[]'`); } catch (e) {}
try { db.exec(`ALTER TABLE collections ADD COLUMN pinned_ids TEXT DEFAULT '[]'`); } catch (e) {}
try { db.exec(`ALTER TABLE collections ADD COLUMN excluded_ids TEXT DEFAULT '[]'`); } catch (e) {}
try { db.exec(`ALTER TABLE collections ADD COLUMN manual_order TEXT DEFAULT '[]'`); } catch (e) {}
try { db.exec(`ALTER TABLE collections ADD COLUMN layout TEXT DEFAULT 'grid'`); } catch (e) {}

// Cultural Trails tables
try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS trails (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      cover_image TEXT,
      theme TEXT,
      status TEXT DEFAULT 'draft',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
} catch (e) {}

try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS trail_steps (
      id TEXT PRIMARY KEY,
      trail_id TEXT NOT NULL,
      content_id TEXT NOT NULL,
      step_order INTEGER NOT NULL,
      annotation TEXT,
      connection_type TEXT DEFAULT 'leads_to',
      connection_text TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (trail_id) REFERENCES trails(id) ON DELETE CASCADE,
      FOREIGN KEY (content_id) REFERENCES content(id) ON DELETE CASCADE
    );
  `);
} catch (e) {}

try {
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_trail_steps_trail ON trail_steps(trail_id, step_order);
    CREATE INDEX IF NOT EXISTS idx_trails_user ON trails(user_id);
    CREATE INDEX IF NOT EXISTS idx_collections_type ON collections(type);
  `);
} catch (e) {}

// Personal Canon schema additions
try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS canon_tiers (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      color TEXT DEFAULT '#F59E0B',
      icon TEXT DEFAULT 'Sparkles',
      rank_order INTEGER DEFAULT 0,
      is_system INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS canon_entries (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      content_id TEXT NOT NULL,
      tier_id TEXT,
      personal_rank INTEGER DEFAULT 0,
      is_featured INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, content_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (content_id) REFERENCES content(id) ON DELETE CASCADE,
      FOREIGN KEY (tier_id) REFERENCES canon_tiers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS canon_evaluations (
      id TEXT PRIMARY KEY,
      canon_entry_id TEXT NOT NULL,
      dimension TEXT NOT NULL,
      score REAL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(canon_entry_id, dimension),
      FOREIGN KEY (canon_entry_id) REFERENCES canon_entries(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS canon_reflections (
      id TEXT PRIMARY KEY,
      canon_entry_id TEXT UNIQUE NOT NULL,
      why_it_matters TEXT,
      favorite_moment TEXT,
      personal_association TEXT,
      creative_influence TEXT,
      revisit_notes TEXT,
      private_quotes TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (canon_entry_id) REFERENCES canon_entries(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS canon_lists (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT DEFAULT 'All',
      sort_mode TEXT DEFAULT 'manual',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS canon_list_items (
      id TEXT PRIMARY KEY,
      list_id TEXT NOT NULL,
      canon_entry_id TEXT NOT NULL,
      rank_order INTEGER DEFAULT 0,
      note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(list_id, canon_entry_id),
      FOREIGN KEY (list_id) REFERENCES canon_lists(id) ON DELETE CASCADE,
      FOREIGN KEY (canon_entry_id) REFERENCES canon_entries(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS canon_history (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      canon_entry_id TEXT,
      content_id TEXT NOT NULL,
      action TEXT NOT NULL,
      snapshot_year INTEGER NOT NULL,
      previous_tier_id TEXT,
      new_tier_id TEXT,
      metadata TEXT,
      recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_canon_tiers_user ON canon_tiers(user_id, rank_order);
    CREATE INDEX IF NOT EXISTS idx_canon_entries_user ON canon_entries(user_id, personal_rank);
    CREATE INDEX IF NOT EXISTS idx_canon_entries_tier ON canon_entries(tier_id);
    CREATE INDEX IF NOT EXISTS idx_canon_entries_content ON canon_entries(content_id);
    CREATE INDEX IF NOT EXISTS idx_canon_eval_entry ON canon_evaluations(canon_entry_id);
    CREATE INDEX IF NOT EXISTS idx_canon_history_user_year ON canon_history(user_id, snapshot_year);
    CREATE INDEX IF NOT EXISTS idx_canon_lists_user ON canon_lists(user_id);
    CREATE INDEX IF NOT EXISTS idx_canon_list_items_list ON canon_list_items(list_id, rank_order);
  `);
} catch (e) {
  console.error('Failed to create canon tables:', e);
}

// Function to ensure default tiers exist for a user
export function ensureDefaultCanonTiers(userId) {
  const existingCount = db.prepare('SELECT COUNT(*) as count FROM canon_tiers WHERE user_id = ?').get(userId);
  if (existingCount && existingCount.count > 0) return;

  const defaultTiers = [
    {
      id: `${userId}-tier-essential`,
      name: 'The Essential',
      description: "Works that define the user's personal taste.",
      color: '#F59E0B',
      icon: 'Sparkles',
      rank_order: 1,
      is_system: 1
    },
    {
      id: `${userId}-tier-beloved`,
      name: 'The Beloved',
      description: 'Works with particularly strong emotional or personal significance.',
      color: '#EC4899',
      icon: 'Heart',
      rank_order: 2,
      is_system: 1
    },
    {
      id: `${userId}-tier-influential`,
      name: 'The Influential',
      description: "Works that changed the user's perspective, creativity, or interests.",
      color: '#8B5CF6',
      icon: 'Zap',
      rank_order: 3,
      is_system: 1
    },
    {
      id: `${userId}-tier-admirable`,
      name: 'The Admirable',
      description: 'Works appreciated for their craft, execution, or cultural value.',
      color: '#3B82F6',
      icon: 'Star',
      rank_order: 4,
      is_system: 1
    },
    {
      id: `${userId}-tier-reference`,
      name: 'The Reference',
      description: 'Works that users regularly revisit for research, inspiration, or creative reference.',
      color: '#10B981',
      icon: 'Compass',
      rank_order: 5,
      is_system: 1
    }
  ];

  const insertTier = db.prepare(`
    INSERT OR IGNORE INTO canon_tiers (id, user_id, name, description, color, icon, rank_order, is_system)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    for (const t of defaultTiers) {
      insertTier.run(t.id, userId, t.name, t.description, t.color, t.icon, t.rank_order, t.is_system);
    }
  });
  tx();
}

// Ensure default tiers for demo user on boot
ensureDefaultCanonTiers('u-demo');

// Archive Intelligence tables
try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS archive_scans (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      status TEXT DEFAULT 'completed',
      categories TEXT NOT NULL,
      records_inspected INTEGER DEFAULT 0,
      findings_count INTEGER DEFAULT 0,
      critical_count INTEGER DEFAULT 0,
      warning_count INTEGER DEFAULT 0,
      info_count INTEGER DEFAULT 0,
      health_score INTEGER DEFAULT 100,
      duration_ms INTEGER DEFAULT 0,
      error_message TEXT,
      started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS archive_findings (
      id TEXT PRIMARY KEY,
      scan_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      category TEXT NOT NULL,
      severity TEXT NOT NULL,
      content_id TEXT,
      title TEXT NOT NULL,
      explanation TEXT NOT NULL,
      detection_method TEXT NOT NULL,
      evidence TEXT,
      status TEXT DEFAULT 'open',
      first_detected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      latest_scan_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS archive_merge_history (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      surviving_content_id TEXT NOT NULL,
      merged_content_id TEXT NOT NULL,
      previous_data TEXT NOT NULL,
      resolved_fields TEXT,
      status TEXT DEFAULT 'active',
      undone_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_archive_findings_user_status ON archive_findings(user_id, status);
    CREATE INDEX IF NOT EXISTS idx_archive_findings_category ON archive_findings(category);
    CREATE INDEX IF NOT EXISTS idx_archive_findings_content ON archive_findings(content_id);
    CREATE INDEX IF NOT EXISTS idx_archive_scans_user ON archive_scans(user_id, started_at DESC);
    CREATE INDEX IF NOT EXISTS idx_archive_merge_user ON archive_merge_history(user_id, created_at DESC);
  `);

  try { db.exec("ALTER TABLE archive_merge_history ADD COLUMN status TEXT DEFAULT 'active'"); } catch (_) {}
  try { db.exec("ALTER TABLE archive_merge_history ADD COLUMN undone_at DATETIME"); } catch (_) {}
  try { db.exec("ALTER TABLE archive_findings ADD COLUMN resolution_note TEXT"); } catch (_) {}
} catch (e) {
  console.error('Failed to create archive intelligence tables:', e);
}

export default db;
