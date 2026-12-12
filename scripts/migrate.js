import db from '../server/db.js';

console.log('Running database migrations...');

// 1. Users Table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    avatar_url TEXT,
    bio TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// 1.5. Auth Identities
db.exec(`
  CREATE TABLE IF NOT EXISTS auth_identities (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    provider TEXT NOT NULL,
    provider_user_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(provider, provider_user_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// 2. User Preferences (Settings)
db.exec(`
  CREATE TABLE IF NOT EXISTS preferences (
    user_id TEXT PRIMARY KEY,
    appearance TEXT DEFAULT 'default',
    landing_style TEXT DEFAULT 'minimal',
    tron_intensity TEXT DEFAULT 'balanced',
    motion TEXT DEFAULT 'smooth',
    ambient_mode TEXT DEFAULT 'balanced',
    feed_density TEXT DEFAULT 'balanced',
    image_style TEXT DEFAULT 'original',
    typography TEXT DEFAULT 'neutral',
    shape_language TEXT DEFAULT 'rounded',
    texture TEXT DEFAULT 'none',
    nav_style TEXT DEFAULT 'floating',
    home_layout TEXT DEFAULT 'masonry',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// 3. Discovery Worlds
db.exec(`
  CREATE TABLE IF NOT EXISTS discovery_worlds (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    cover_image TEXT,
    category TEXT
  );
`);

// 4. Content Table (Posts, Books, Films)
db.exec(`
  CREATE TABLE IF NOT EXISTS content (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL, -- 'post', 'book', 'film'
    title TEXT NOT NULL,
    description TEXT,
    creator TEXT,      -- Source author or director
    image_url TEXT,
    source_url TEXT,
    category TEXT,
    metadata JSON,     -- Flexible for runtime, ratings, year, etc.
    world_id TEXT,     -- To link to discovery world
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (world_id) REFERENCES discovery_worlds(id) ON DELETE SET NULL
  );
`);

// 5. Content Tags
db.exec(`
  CREATE TABLE IF NOT EXISTS content_tags (
    content_id TEXT,
    tag TEXT,
    PRIMARY KEY (content_id, tag),
    FOREIGN KEY (content_id) REFERENCES content(id) ON DELETE CASCADE
  );
`);

// 6. Collections
db.exec(`
  CREATE TABLE IF NOT EXISTS collections (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    cover_image TEXT,
    is_private INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// 7. Collection Items
db.exec(`
  CREATE TABLE IF NOT EXISTS collection_items (
    collection_id TEXT,
    content_id TEXT,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (collection_id, content_id),
    FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE,
    FOREIGN KEY (content_id) REFERENCES content(id) ON DELETE CASCADE
  );
`);

// 8. Saved Items
db.exec(`
  CREATE TABLE IF NOT EXISTS saved_items (
    user_id TEXT,
    content_id TEXT,
    saved_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, content_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (content_id) REFERENCES content(id) ON DELETE CASCADE
  );
`);

// 9. Recent Views
db.exec(`
  CREATE TABLE IF NOT EXISTS recent_views (
    user_id TEXT,
    content_id TEXT,
    viewed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, content_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (content_id) REFERENCES content(id) ON DELETE CASCADE
  );
`);

// 10. Background Jobs
db.exec(`
  CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    status TEXT DEFAULT 'pending', -- pending, running, paused, completed, failed
    progress INTEGER DEFAULT 0,
    processed_count INTEGER DEFAULT 0,
    total_count INTEGER DEFAULT 0,
    current_step TEXT,
    error TEXT,
    metadata JSON,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// 11. Experiences
db.exec(`
  CREATE TABLE IF NOT EXISTS experiences (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'active', -- active, suggested, archived
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// 12. Experience Events
db.exec(`
  CREATE TABLE IF NOT EXISTS experience_events (
    id TEXT PRIMARY KEY,
    experience_id TEXT NOT NULL,
    content_id TEXT NOT NULL,
    event_type TEXT NOT NULL, -- read, watched, visited, listened, etc.
    event_at DATETIME,
    date_precision TEXT DEFAULT 'exact', -- year, month, day, exact
    location_name TEXT,
    city TEXT,
    country TEXT,
    latitude REAL,
    longitude REAL,
    note TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (experience_id) REFERENCES experiences(id) ON DELETE CASCADE,
    FOREIGN KEY (content_id) REFERENCES content(id) ON DELETE CASCADE
  );
`);

// 13. Experience Links
db.exec(`
  CREATE TABLE IF NOT EXISTS experience_links (
    id TEXT PRIMARY KEY,
    experience_id TEXT NOT NULL,
    source_content_id TEXT,
    target_content_id TEXT,
    relationship_type TEXT,
    confidence TEXT DEFAULT 'strong', -- exact, strong, possible
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (experience_id) REFERENCES experiences(id) ON DELETE CASCADE
  );
`);

// 14. Cultural Trails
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

// 15. Performance Indices
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_content_type ON content(type);
  CREATE INDEX IF NOT EXISTS idx_content_category ON content(category);
  CREATE INDEX IF NOT EXISTS idx_content_created_at ON content(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_saved_items_user ON saved_items(user_id);
  CREATE INDEX IF NOT EXISTS idx_collections_user ON collections(user_id);
  CREATE INDEX IF NOT EXISTS idx_recent_views_user ON recent_views(user_id);
  CREATE INDEX IF NOT EXISTS idx_trail_steps_trail ON trail_steps(trail_id, step_order);
  CREATE INDEX IF NOT EXISTS idx_trails_user ON trails(user_id);
  CREATE INDEX IF NOT EXISTS idx_collections_type ON collections(type);
`);

// 16. Personal Canon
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

// 17. Archive Intelligence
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

console.log('Database migrations completed successfully.');
