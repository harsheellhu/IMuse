import express from 'express';
import db, { ensureDefaultCanonTiers } from '../db.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

const generateId = (prefix = 'canon') => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

// Helper to resolve current user (fallback to u-demo for local-first single user)
function getUserId(req) {
  return req.user ? req.user.id : 'u-demo';
}

// -------------------------------------------------------------
// 1. TIERS MANAGEMENT
// -------------------------------------------------------------

// GET /tiers - Get all tiers for the current user
router.get('/tiers', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    ensureDefaultCanonTiers(userId);

    const tiers = db.prepare(`
      SELECT * FROM canon_tiers 
      WHERE user_id = ? 
      ORDER BY rank_order ASC, created_at ASC
    `).all(userId);

    res.json(tiers);
  } catch (err) {
    console.error('Error fetching canon tiers:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// POST /tiers - Create a new tier
router.post('/tiers', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { name, description = '', color = '#8B5CF6', icon = 'Sparkles', rankOrder } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Tier name is required' } });
    }

    const tierId = generateId('tier');
    const maxOrderRow = db.prepare('SELECT MAX(rank_order) as maxOrder FROM canon_tiers WHERE user_id = ?').get(userId);
    const order = typeof rankOrder === 'number' ? rankOrder : ((maxOrderRow?.maxOrder || 0) + 1);

    db.prepare(`
      INSERT INTO canon_tiers (id, user_id, name, description, color, icon, rank_order, is_system)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0)
    `).run(tierId, userId, name.trim(), description.trim(), color, icon, order);

    const created = db.prepare('SELECT * FROM canon_tiers WHERE id = ?').get(tierId);
    res.status(201).json(created);
  } catch (err) {
    console.error('Error creating canon tier:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// PATCH /tiers/:id - Update an existing tier
router.patch('/tiers/:id', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const { name, description, color, icon, rankOrder } = req.body;

    const existing = db.prepare('SELECT * FROM canon_tiers WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Tier not found' } });
    }

    const updatedName = name !== undefined ? name.trim() : existing.name;
    const updatedDesc = description !== undefined ? description : existing.description;
    const updatedColor = color !== undefined ? color : existing.color;
    const updatedIcon = icon !== undefined ? icon : existing.icon;
    const updatedOrder = typeof rankOrder === 'number' ? rankOrder : existing.rank_order;

    db.prepare(`
      UPDATE canon_tiers
      SET name = ?, description = ?, color = ?, icon = ?, rank_order = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(updatedName, updatedDesc, updatedColor, updatedIcon, updatedOrder, id, userId);

    const updated = db.prepare('SELECT * FROM canon_tiers WHERE id = ?').get(id);
    res.json(updated);
  } catch (err) {
    console.error('Error updating canon tier:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// POST /tiers/reorder - Reorder multiple tiers
router.post('/tiers/reorder', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { tierOrders } = req.body;

    if (!Array.isArray(tierOrders) || tierOrders.length === 0) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'tierOrders array required' } });
    }

    const tx = db.transaction(() => {
      const updateStmt = db.prepare('UPDATE canon_tiers SET rank_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?');
      for (const item of tierOrders) {
        if (item.id && typeof item.rankOrder === 'number') {
          updateStmt.run(item.rankOrder, item.id, userId);
        }
      }
    });
    tx();

    const updatedTiers = db.prepare('SELECT * FROM canon_tiers WHERE user_id = ? ORDER BY rank_order ASC').all(userId);
    res.json(updatedTiers);
  } catch (err) {
    console.error('Error reordering canon tiers:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// DELETE /tiers/:id - Delete a tier with user-selected entry strategy
router.delete('/tiers/:id', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const { action = 'move', targetTierId } = { ...req.query, ...req.body };

    const existing = db.prepare('SELECT * FROM canon_tiers WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Tier not found' } });
    }

    const tx = db.transaction(() => {
      if (action === 'remove') {
        // Remove canon membership for entries in this tier (preserves original content)
        db.prepare('DELETE FROM canon_evaluations WHERE canon_entry_id IN (SELECT id FROM canon_entries WHERE tier_id = ? AND user_id = ?)').run(id, userId);
        db.prepare('DELETE FROM canon_reflections WHERE canon_entry_id IN (SELECT id FROM canon_entries WHERE tier_id = ? AND user_id = ?)').run(id, userId);
        db.prepare('DELETE FROM canon_list_items WHERE canon_entry_id IN (SELECT id FROM canon_entries WHERE tier_id = ? AND user_id = ?)').run(id, userId);
        db.prepare('DELETE FROM canon_entries WHERE tier_id = ? AND user_id = ?').run(id, userId);
      } else if (action === 'unassigned') {
        // Move to unassigned state
        db.prepare('UPDATE canon_entries SET tier_id = NULL WHERE tier_id = ? AND user_id = ?').run(id, userId);
      } else {
        // Move to target tier or first available tier
        let destinationTierId = targetTierId;
        if (!destinationTierId) {
          const fallback = db.prepare('SELECT id FROM canon_tiers WHERE user_id = ? AND id != ? ORDER BY rank_order ASC LIMIT 1').get(userId, id);
          destinationTierId = fallback?.id || null;
        }
        db.prepare('UPDATE canon_entries SET tier_id = ? WHERE tier_id = ? AND user_id = ?').run(destinationTierId, id, userId);
      }

      db.prepare('DELETE FROM canon_tiers WHERE id = ? AND user_id = ?').run(id, userId);
    });

    tx();
    res.json({ success: true, tierId: id, action, targetTierId });
  } catch (err) {
    console.error('Error deleting canon tier:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// -------------------------------------------------------------
// 2. CANON ENTRIES CRUD & QUERYING
// -------------------------------------------------------------

// Helper to hydrate entry with joined evaluations, reflection, tags, and content
function hydrateEntry(raw) {
  let meta = null;
  if (raw.metadata) {
    try { meta = typeof raw.metadata === 'string' ? JSON.parse(raw.metadata) : raw.metadata; } catch (e) {}
  }
  const tags = raw.tags_concat ? raw.tags_concat.split('|||').filter(Boolean) : [];

  // Parse evaluations
  let evaluations = [];
  if (raw.evaluations_json) {
    try {
      evaluations = JSON.parse(raw.evaluations_json);
    } catch (e) {}
  }

  // Parse reflection
  let quotes = [];
  if (raw.reflection_quotes) {
    try {
      quotes = typeof raw.reflection_quotes === 'string' ? JSON.parse(raw.reflection_quotes) : raw.reflection_quotes;
    } catch (e) {}
  }

  const reflection = raw.reflection_id ? {
    id: raw.reflection_id,
    whyItMatters: raw.reflection_why_it_matters || '',
    favoriteMoment: raw.reflection_favorite_moment || '',
    personalAssociation: raw.reflection_personal_association || '',
    creativeInfluence: raw.reflection_creative_influence || '',
    revisitNotes: raw.reflection_revisit_notes || '',
    privateQuotes: Array.isArray(quotes) ? quotes : []
  } : null;

  const img = raw.image_url || '';
  const isAvailable = Boolean(raw.type || raw.title);

  return {
    id: raw.id,
    userId: raw.user_id,
    contentId: raw.content_id,
    tierId: raw.tier_id,
    personalRank: raw.personal_rank || 0,
    isFeatured: Boolean(raw.is_featured),
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    tier: raw.tier_name ? {
      id: raw.tier_id,
      name: raw.tier_name,
      description: raw.tier_description,
      color: raw.tier_color,
      icon: raw.tier_icon,
      rankOrder: raw.tier_rank_order
    } : null,
    artifact: isAvailable ? {
      id: raw.content_id,
      type: raw.type,
      title: raw.title,
      description: raw.description,
      creator: raw.creator,
      imageUrl: img,
      coverImage: img,
      posterImage: img,
      category: raw.category,
      metadata: meta,
      tags,
      isUnavailable: false
    } : {
      id: raw.content_id,
      type: 'unknown',
      title: 'Unavailable Artifact',
      description: 'The source artifact was removed or is inaccessible.',
      creator: 'Unknown',
      imageUrl: '',
      coverImage: '',
      posterImage: '',
      category: 'Unknown',
      metadata: {},
      tags: [],
      isUnavailable: true
    },
    evaluations,
    reflection
  };
}

// GET / - Get all canon entries for current user
router.get('/', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    ensureDefaultCanonTiers(userId);

    const rows = db.prepare(`
      SELECT 
        e.*,
        t.name as tier_name,
        t.description as tier_description,
        t.color as tier_color,
        t.icon as tier_icon,
        t.rank_order as tier_rank_order,
        c.type,
        c.title,
        c.description,
        c.creator,
        c.image_url,
        c.category,
        c.metadata,
        (SELECT GROUP_CONCAT(tag, '|||') FROM content_tags WHERE content_id = c.id) as tags_concat,
        (
          SELECT json_group_array(
            json_object(
              'id', ev.id,
              'dimension', ev.dimension,
              'score', ev.score,
              'notes', ev.notes,
              'updatedAt', ev.updated_at
            )
          )
          FROM canon_evaluations ev
          WHERE ev.canon_entry_id = e.id
        ) as evaluations_json,
        r.id as reflection_id,
        r.why_it_matters as reflection_why_it_matters,
        r.favorite_moment as reflection_favorite_moment,
        r.personal_association as reflection_personal_association,
        r.creative_influence as reflection_creative_influence,
        r.revisit_notes as reflection_revisit_notes,
        r.private_quotes as reflection_quotes
      FROM canon_entries e
      LEFT JOIN content c ON e.content_id = c.id
      LEFT JOIN canon_tiers t ON e.tier_id = t.id
      LEFT JOIN canon_reflections r ON e.id = r.canon_entry_id
      WHERE e.user_id = ?
      ORDER BY 
        e.is_featured DESC,
        COALESCE(t.rank_order, 999) ASC,
        e.personal_rank ASC,
        e.created_at DESC
    `).all(userId);

    const entries = rows.map(hydrateEntry);
    res.json(entries);
  } catch (err) {
    console.error('Error fetching canon entries:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// POST /entries - Add artifact to Personal Canon
router.post('/entries', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { contentId, tierId, personalRank = 0, isFeatured = false, evaluations = [], reflection = null } = req.body;

    if (!contentId) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'contentId is required' } });
    }

    // Verify artifact exists
    const artifact = db.prepare('SELECT id, title, type, category FROM content WHERE id = ?').get(contentId);
    if (!artifact) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Artifact does not exist' } });
    }

    ensureDefaultCanonTiers(userId);

    // Resolve tier: if tierId not provided or doesn't exist, use default tier (The Essential)
    let resolvedTierId = tierId;
    if (!resolvedTierId) {
      const firstTier = db.prepare('SELECT id FROM canon_tiers WHERE user_id = ? ORDER BY rank_order ASC LIMIT 1').get(userId);
      resolvedTierId = firstTier?.id || null;
    }

    const currentYear = new Date().getFullYear();
    let entryId = generateId('entry');

    // Check if entry already exists
    const existing = db.prepare('SELECT id, tier_id FROM canon_entries WHERE user_id = ? AND content_id = ?').get(userId, contentId);

    const tx = db.transaction(() => {
      if (existing) {
        entryId = existing.id;
        db.prepare(`
          UPDATE canon_entries 
          SET tier_id = ?, personal_rank = ?, is_featured = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(resolvedTierId, personalRank, isFeatured ? 1 : 0, entryId);

        if (existing.tier_id !== resolvedTierId) {
          db.prepare(`
            INSERT INTO canon_history (id, user_id, canon_entry_id, content_id, action, snapshot_year, previous_tier_id, new_tier_id)
            VALUES (?, ?, ?, ?, 'tier_changed', ?, ?, ?)
          `).run(generateId('hist'), userId, entryId, contentId, currentYear, existing.tier_id, resolvedTierId);
        }
      } else {
        db.prepare(`
          INSERT INTO canon_entries (id, user_id, content_id, tier_id, personal_rank, is_featured)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(entryId, userId, contentId, resolvedTierId, personalRank, isFeatured ? 1 : 0);

        // Record history event for induction
        db.prepare(`
          INSERT INTO canon_history (id, user_id, canon_entry_id, content_id, action, snapshot_year, new_tier_id, metadata)
          VALUES (?, ?, ?, ?, 'inducted', ?, ?, ?)
        `).run(generateId('hist'), userId, entryId, contentId, currentYear, resolvedTierId, JSON.stringify({ title: artifact.title, category: artifact.category }));
      }

      // Save evaluations if provided
      if (Array.isArray(evaluations) && evaluations.length > 0) {
        const insertEval = db.prepare(`
          INSERT OR REPLACE INTO canon_evaluations (id, canon_entry_id, dimension, score, notes, updated_at)
          VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `);
        for (const ev of evaluations) {
          if (ev.dimension) {
            insertEval.run(generateId('eval'), entryId, ev.dimension, ev.score ?? null, ev.notes || null);
          }
        }
      }

      // Save reflection if provided
      if (reflection) {
        const quotesJson = Array.isArray(reflection.privateQuotes) ? JSON.stringify(reflection.privateQuotes) : '[]';
        db.prepare(`
          INSERT OR REPLACE INTO canon_reflections 
            (id, canon_entry_id, why_it_matters, favorite_moment, personal_association, creative_influence, revisit_notes, private_quotes, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `).run(
          generateId('refl'),
          entryId,
          reflection.whyItMatters || null,
          reflection.favoriteMoment || null,
          reflection.personalAssociation || null,
          reflection.creativeInfluence || null,
          reflection.revisitNotes || null,
          quotesJson
        );
      }
    });

    tx();

    // Fetch and return the newly saved entry
    const savedRow = db.prepare(`
      SELECT 
        e.*,
        t.name as tier_name,
        t.description as tier_description,
        t.color as tier_color,
        t.icon as tier_icon,
        t.rank_order as tier_rank_order,
        c.type,
        c.title,
        c.description,
        c.creator,
        c.image_url,
        c.category,
        c.metadata,
        (SELECT GROUP_CONCAT(tag, '|||') FROM content_tags WHERE content_id = c.id) as tags_concat,
        (
          SELECT json_group_array(
            json_object(
              'id', ev.id,
              'dimension', ev.dimension,
              'score', ev.score,
              'notes', ev.notes,
              'updatedAt', ev.updated_at
            )
          )
          FROM canon_evaluations ev
          WHERE ev.canon_entry_id = e.id
        ) as evaluations_json,
        r.id as reflection_id,
        r.why_it_matters as reflection_why_it_matters,
        r.favorite_moment as reflection_favorite_moment,
        r.personal_association as reflection_personal_association,
        r.creative_influence as reflection_creative_influence,
        r.revisit_notes as reflection_revisit_notes,
        r.private_quotes as reflection_quotes
      FROM canon_entries e
      JOIN content c ON e.content_id = c.id
      LEFT JOIN canon_tiers t ON e.tier_id = t.id
      LEFT JOIN canon_reflections r ON e.id = r.canon_entry_id
      WHERE e.id = ?
    `).get(entryId);

    res.status(201).json(hydrateEntry(savedRow));
  } catch (err) {
    console.error('Error adding canon entry:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// PATCH /entries/:id - Update tier, rank, or featured flag
router.patch('/entries/:id', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const { tierId, personalRank, isFeatured } = req.body;

    const existing = db.prepare('SELECT * FROM canon_entries WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Canon entry not found' } });
    }

    const currentYear = new Date().getFullYear();
    const newTierId = tierId !== undefined ? tierId : existing.tier_id;
    const newRank = typeof personalRank === 'number' ? personalRank : existing.personal_rank;
    const newFeatured = isFeatured !== undefined ? (isFeatured ? 1 : 0) : existing.is_featured;

    const tx = db.transaction(() => {
      // If setting as featured, un-feature other items
      if (newFeatured === 1 && existing.is_featured !== 1) {
        db.prepare('UPDATE canon_entries SET is_featured = 0 WHERE user_id = ?').run(userId);
      }

      db.prepare(`
        UPDATE canon_entries
        SET tier_id = ?, personal_rank = ?, is_featured = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
      `).run(newTierId, newRank, newFeatured, id, userId);

      if (tierId !== undefined && existing.tier_id !== newTierId) {
        db.prepare(`
          INSERT INTO canon_history (id, user_id, canon_entry_id, content_id, action, snapshot_year, previous_tier_id, new_tier_id)
          VALUES (?, ?, ?, ?, 'tier_changed', ?, ?, ?)
        `).run(generateId('hist'), userId, id, existing.content_id, currentYear, existing.tier_id, newTierId);
      }
    });

    tx();

    const updatedRow = db.prepare(`
      SELECT 
        e.*,
        t.name as tier_name,
        t.description as tier_description,
        t.color as tier_color,
        t.icon as tier_icon,
        t.rank_order as tier_rank_order,
        c.type,
        c.title,
        c.description,
        c.creator,
        c.image_url,
        c.category,
        c.metadata,
        (SELECT GROUP_CONCAT(tag, '|||') FROM content_tags WHERE content_id = c.id) as tags_concat,
        (
          SELECT json_group_array(
            json_object(
              'id', ev.id,
              'dimension', ev.dimension,
              'score', ev.score,
              'notes', ev.notes,
              'updatedAt', ev.updated_at
            )
          )
          FROM canon_evaluations ev
          WHERE ev.canon_entry_id = e.id
        ) as evaluations_json,
        r.id as reflection_id,
        r.why_it_matters as reflection_why_it_matters,
        r.favorite_moment as reflection_favorite_moment,
        r.personal_association as reflection_personal_association,
        r.creative_influence as reflection_creative_influence,
        r.revisit_notes as reflection_revisit_notes,
        r.private_quotes as reflection_quotes
      FROM canon_entries e
      JOIN content c ON e.content_id = c.id
      LEFT JOIN canon_tiers t ON e.tier_id = t.id
      LEFT JOIN canon_reflections r ON e.id = r.canon_entry_id
      WHERE e.id = ?
    `).get(id);

    res.json(hydrateEntry(updatedRow));
  } catch (err) {
    console.error('Error updating canon entry:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// POST /entries/reorder - Reorder multiple canon entries within a tier
router.post('/entries/reorder', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { entryOrders, tierId } = req.body;

    if (!Array.isArray(entryOrders) || entryOrders.length === 0) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'entryOrders array required' } });
    }

    const tx = db.transaction(() => {
      const updateStmt = db.prepare(`
        UPDATE canon_entries 
        SET personal_rank = ?, tier_id = COALESCE(?, tier_id), updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
      `);
      for (const item of entryOrders) {
        if (item.id && typeof item.rank === 'number') {
          updateStmt.run(item.rank, tierId || null, item.id, userId);
        }
      }
    });
    tx();

    res.json({ success: true, count: entryOrders.length });
  } catch (err) {
    console.error('Error reordering canon entries:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// POST /entries/:id/move - Move an entry to another tier with rank
router.post('/entries/:id/move', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const { targetTierId, personalRank } = req.body;

    const existing = db.prepare('SELECT * FROM canon_entries WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Canon entry not found' } });
    }

    const currentYear = new Date().getFullYear();
    const newRank = typeof personalRank === 'number' ? personalRank : existing.personal_rank;

    const tx = db.transaction(() => {
      db.prepare(`
        UPDATE canon_entries
        SET tier_id = ?, personal_rank = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
      `).run(targetTierId, newRank, id, userId);

      if (existing.tier_id !== targetTierId) {
        db.prepare(`
          INSERT INTO canon_history (id, user_id, canon_entry_id, content_id, action, snapshot_year, previous_tier_id, new_tier_id)
          VALUES (?, ?, ?, ?, 'tier_changed', ?, ?, ?)
        `).run(generateId('hist'), userId, id, existing.content_id, currentYear, existing.tier_id, targetTierId);
      }
    });
    tx();

    const updatedRow = db.prepare(`
      SELECT 
        e.*,
        t.name as tier_name,
        t.description as tier_description,
        t.color as tier_color,
        t.icon as tier_icon,
        t.rank_order as tier_rank_order,
        c.type,
        c.title,
        c.description,
        c.creator,
        c.image_url,
        c.category,
        c.metadata,
        (SELECT GROUP_CONCAT(tag, '|||') FROM content_tags WHERE content_id = c.id) as tags_concat
      FROM canon_entries e
      LEFT JOIN content c ON e.content_id = c.id
      LEFT JOIN canon_tiers t ON e.tier_id = t.id
      WHERE e.id = ?
    `).get(id);

    res.json(hydrateEntry(updatedRow));
  } catch (err) {
    console.error('Error moving canon entry:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// DELETE /entries/:id - Remove artifact from Canon (preserves original content)
router.delete('/entries/:id', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    const existing = db.prepare('SELECT * FROM canon_entries WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Canon entry not found' } });
    }

    const currentYear = new Date().getFullYear();

    const tx = db.transaction(() => {
      // Record history
      db.prepare(`
        INSERT INTO canon_history (id, user_id, canon_entry_id, content_id, action, snapshot_year, previous_tier_id)
        VALUES (?, ?, ?, ?, 'removed', ?, ?)
      `).run(generateId('hist'), userId, id, existing.content_id, currentYear, existing.tier_id);

      db.prepare('DELETE FROM canon_evaluations WHERE canon_entry_id = ?').run(id);
      db.prepare('DELETE FROM canon_reflections WHERE canon_entry_id = ?').run(id);
      db.prepare('DELETE FROM canon_list_items WHERE canon_entry_id = ?').run(id);
      db.prepare('DELETE FROM canon_entries WHERE id = ? AND user_id = ?').run(id, userId);
    });

    tx();

    res.json({ success: true, removedEntryId: id, contentId: existing.content_id });
  } catch (err) {
    console.error('Error removing canon entry:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// -------------------------------------------------------------
// 3. EVALUATIONS & REFLECTIONS
// -------------------------------------------------------------

// PUT /entries/:id/evaluations - Save multidimensional evaluations
router.put('/entries/:id/evaluations', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const { evaluations = [] } = req.body;

    const entry = db.prepare('SELECT id, content_id FROM canon_entries WHERE id = ? AND user_id = ?').get(id, userId);
    if (!entry) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Canon entry not found' } });
    }

    const tx = db.transaction(() => {
      const upsert = db.prepare(`
        INSERT INTO canon_evaluations (id, canon_entry_id, dimension, score, notes, updated_at)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(canon_entry_id, dimension) DO UPDATE SET
          score = excluded.score,
          notes = excluded.notes,
          updated_at = CURRENT_TIMESTAMP
      `);

      for (const ev of evaluations) {
        if (ev.dimension) {
          upsert.run(
            ev.id || generateId('eval'),
            id,
            ev.dimension,
            typeof ev.score === 'number' ? ev.score : null,
            ev.notes || null
          );
        }
      }
    });

    tx();

    const saved = db.prepare('SELECT * FROM canon_evaluations WHERE canon_entry_id = ?').all(id);
    res.json(saved);
  } catch (err) {
    console.error('Error saving evaluations:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// PUT /entries/:id/reflection - Save personal reflection
router.put('/entries/:id/reflection', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const { whyItMatters, favoriteMoment, personalAssociation, creativeInfluence, revisitNotes, privateQuotes = [] } = req.body;

    const entry = db.prepare('SELECT id FROM canon_entries WHERE id = ? AND user_id = ?').get(id, userId);
    if (!entry) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Canon entry not found' } });
    }

    const quotesJson = Array.isArray(privateQuotes) ? JSON.stringify(privateQuotes) : '[]';

    db.prepare(`
      INSERT INTO canon_reflections 
        (id, canon_entry_id, why_it_matters, favorite_moment, personal_association, creative_influence, revisit_notes, private_quotes, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(canon_entry_id) DO UPDATE SET
        why_it_matters = excluded.why_it_matters,
        favorite_moment = excluded.favorite_moment,
        personal_association = excluded.personal_association,
        creative_influence = excluded.creative_influence,
        revisit_notes = excluded.revisit_notes,
        private_quotes = excluded.private_quotes,
        updated_at = CURRENT_TIMESTAMP
    `).run(
      generateId('refl'),
      id,
      whyItMatters || null,
      favoriteMoment || null,
      personalAssociation || null,
      creativeInfluence || null,
      revisitNotes || null,
      quotesJson
    );

    const saved = db.prepare('SELECT * FROM canon_reflections WHERE canon_entry_id = ?').get(id);
    let parsedQuotes = [];
    try { parsedQuotes = JSON.parse(saved.private_quotes); } catch (e) {}

    res.json({
      id: saved.id,
      whyItMatters: saved.why_it_matters || '',
      favoriteMoment: saved.favorite_moment || '',
      personalAssociation: saved.personal_association || '',
      creativeInfluence: saved.creative_influence || '',
      revisitNotes: saved.revisit_notes || '',
      privateQuotes: parsedQuotes
    });
  } catch (err) {
    console.error('Error saving reflection:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// -------------------------------------------------------------
// 4. TOP LISTS & RANKINGS
// -------------------------------------------------------------

// GET /lists - Get all custom top lists
router.get('/lists', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);

    const lists = db.prepare(`
      SELECT * FROM canon_lists WHERE user_id = ? ORDER BY created_at ASC
    `).all(userId);

    const result = lists.map(list => {
      const items = db.prepare(`
        SELECT 
          li.id as list_item_id,
          li.rank_order,
          li.note,
          e.*,
          t.name as tier_name,
          t.color as tier_color,
          c.title,
          c.type,
          c.category,
          c.creator,
          c.image_url
        FROM canon_list_items li
        JOIN canon_entries e ON li.canon_entry_id = e.id
        JOIN content c ON e.content_id = c.id
        LEFT JOIN canon_tiers t ON e.tier_id = t.id
        WHERE li.list_id = ?
        ORDER BY li.rank_order ASC
      `).all(list.id);

      return {
        ...list,
        itemCount: items.length,
        items: items.map(it => ({
          id: it.list_item_id,
          canonEntryId: it.id,
          rankOrder: it.rank_order,
          note: it.note,
          title: it.title,
          type: it.type,
          category: it.category,
          creator: it.creator,
          imageUrl: it.image_url,
          tierName: it.tier_name,
          tierColor: it.tier_color
        }))
      };
    });

    res.json(result);
  } catch (err) {
    console.error('Error fetching canon lists:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// POST /lists - Create top list
router.post('/lists', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { title, description = '', category = 'All', sortMode = 'manual' } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'List title is required' } });
    }

    const listId = generateId('list');
    db.prepare(`
      INSERT INTO canon_lists (id, user_id, title, description, category, sort_mode)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(listId, userId, title.trim(), description.trim(), category, sortMode);

    const created = db.prepare('SELECT * FROM canon_lists WHERE id = ?').get(listId);
    res.status(201).json({ ...created, itemCount: 0, items: [] });
  } catch (err) {
    console.error('Error creating canon list:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// PATCH /lists/:id - Update top list metadata
router.patch('/lists/:id', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const { title, description, category, sortMode } = req.body;

    const existing = db.prepare('SELECT * FROM canon_lists WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'List not found' } });
    }

    db.prepare(`
      UPDATE canon_lists
      SET title = COALESCE(?, title),
          description = COALESCE(?, description),
          category = COALESCE(?, category),
          sort_mode = COALESCE(?, sort_mode),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(title?.trim(), description, category, sortMode, id, userId);

    const updated = db.prepare('SELECT * FROM canon_lists WHERE id = ?').get(id);
    res.json(updated);
  } catch (err) {
    console.error('Error updating canon list:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// DELETE /lists/:id - Delete top list
router.delete('/lists/:id', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    const existing = db.prepare('SELECT * FROM canon_lists WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'List not found' } });
    }

    db.prepare('DELETE FROM canon_lists WHERE id = ? AND user_id = ?').run(id, userId);
    res.json({ success: true, deletedListId: id });
  } catch (err) {
    console.error('Error deleting canon list:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// POST /lists/:id/items - Add item to list
router.post('/lists/:id/items', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id: listId } = req.params;
    const { canonEntryId, note = '' } = req.body;

    const list = db.prepare('SELECT id FROM canon_lists WHERE id = ? AND user_id = ?').get(listId, userId);
    if (!list) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'List not found' } });
    }

    const entry = db.prepare('SELECT id FROM canon_entries WHERE id = ? AND user_id = ?').get(canonEntryId, userId);
    if (!entry) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Canon entry not found' } });
    }

    const maxRankRow = db.prepare('SELECT MAX(rank_order) as maxRank FROM canon_list_items WHERE list_id = ?').get(listId);
    const nextRank = (maxRankRow?.maxRank || 0) + 1;

    const itemId = generateId('litem');
    db.prepare(`
      INSERT OR REPLACE INTO canon_list_items (id, list_id, canon_entry_id, rank_order, note)
      VALUES (?, ?, ?, ?, ?)
    `).run(itemId, listId, canonEntryId, nextRank, note);

    res.status(201).json({ id: itemId, listId, canonEntryId, rankOrder: nextRank, note });
  } catch (err) {
    console.error('Error adding item to canon list:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// PUT /lists/:id/reorder - Reorder items in list
router.put('/lists/:id/reorder', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id: listId } = req.params;
    const { itemOrders = [] } = req.body; // Array of { canonEntryId: string, rankOrder: number }

    const list = db.prepare('SELECT id FROM canon_lists WHERE id = ? AND user_id = ?').get(listId, userId);
    if (!list) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'List not found' } });
    }

    const updateRank = db.prepare(`
      UPDATE canon_list_items SET rank_order = ? WHERE list_id = ? AND canon_entry_id = ?
    `);

    const tx = db.transaction(() => {
      for (const item of itemOrders) {
        if (item.canonEntryId && typeof item.rankOrder === 'number') {
          updateRank.run(item.rankOrder, listId, item.canonEntryId);
        }
      }
    });

    tx();

    res.json({ success: true });
  } catch (err) {
    console.error('Error reordering list items:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// DELETE /lists/:id/items/:canonEntryId - Remove item from list
router.delete('/lists/:id/items/:canonEntryId', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id: listId, canonEntryId } = req.params;

    const list = db.prepare('SELECT id FROM canon_lists WHERE id = ? AND user_id = ?').get(listId, userId);
    if (!list) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'List not found' } });
    }

    db.prepare('DELETE FROM canon_list_items WHERE list_id = ? AND canon_entry_id = ?')
      .run(listId, canonEntryId);

    res.json({ success: true });
  } catch (err) {
    console.error('Error removing item from canon list:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// -------------------------------------------------------------
// 5. TASTE BREAKDOWN & ANALYTICS
// -------------------------------------------------------------

// GET /stats - Visual analytics derived from genuine user canon data
router.get('/stats', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);

    // 1. Category distribution
    const categoryRows = db.prepare(`
      SELECT c.category, COUNT(e.id) as count
      FROM canon_entries e
      JOIN content c ON e.content_id = c.id
      WHERE e.user_id = ?
      GROUP BY c.category
      ORDER BY count DESC
    `).all(userId);

    // 2. Tier distribution
    const tierRows = db.prepare(`
      SELECT t.id, t.name, t.color, COUNT(e.id) as count
      FROM canon_entries e
      JOIN canon_tiers t ON e.tier_id = t.id
      WHERE e.user_id = ?
      GROUP BY t.id, t.name, t.color
      ORDER BY t.rank_order ASC
    `).all(userId);

    // 3. Evaluation dimension averages (only for dimensions with scores)
    const dimensionRows = db.prepare(`
      SELECT ev.dimension, ROUND(AVG(ev.score), 2) as average_score, COUNT(ev.id) as rated_count
      FROM canon_evaluations ev
      JOIN canon_entries e ON ev.canon_entry_id = e.id
      WHERE e.user_id = ? AND ev.score IS NOT NULL
      GROUP BY ev.dimension
      HAVING rated_count >= 1
      ORDER BY average_score DESC
    `).all(userId);

    // 4. Frequently appearing creators
    const creatorRows = db.prepare(`
      SELECT c.creator, COUNT(e.id) as count
      FROM canon_entries e
      JOIN content c ON e.content_id = c.id
      WHERE e.user_id = ? AND c.creator IS NOT NULL AND c.creator != 'discovery-bot'
      GROUP BY c.creator
      ORDER BY count DESC
      LIMIT 10
    `).all(userId);

    // 5. Decade representation (from metadata publicationYear, releaseYear, or year)
    const canonContentRows = db.prepare(`
      SELECT c.metadata FROM canon_entries e
      JOIN content c ON e.content_id = c.id
      WHERE e.user_id = ?
    `).all(userId);

    const decadeCounts = {};
    for (const r of canonContentRows) {
      if (!r.metadata) continue;
      let meta = {};
      try { meta = typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata; } catch (e) {}
      const year = meta.publicationYear || meta.releaseYear || meta.year;
      if (typeof year === 'number' && year > 1800 && year < 2100) {
        const decade = `${Math.floor(year / 10) * 10}s`;
        decadeCounts[decade] = (decadeCounts[decade] || 0) + 1;
      }
    }

    const decades = Object.entries(decadeCounts)
      .map(([decade, count]) => ({ decade, count }))
      .sort((a, b) => a.decade.localeCompare(b.decade));

    // Total entry count
    const totalCount = db.prepare('SELECT COUNT(*) as total FROM canon_entries WHERE user_id = ?').get(userId)?.total || 0;

    res.json({
      totalEntries: totalCount,
      categories: categoryRows,
      tiers: tierRows,
      dimensions: dimensionRows,
      creators: creatorRows,
      decades
    });
  } catch (err) {
    console.error('Error calculating canon stats:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// -------------------------------------------------------------
// 6. HISTORICAL COMPARISONS (Changing Favorites)
// -------------------------------------------------------------

// GET /history - Get real dated historical changes across recorded years
router.get('/history', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);

    // Fetch all history records for this user
    const historyRows = db.prepare(`
      SELECT 
        h.*,
        c.title,
        c.category,
        c.type,
        c.image_url,
        c.creator,
        prev_t.name as previous_tier_name,
        prev_t.color as previous_tier_color,
        new_t.name as new_tier_name,
        new_t.color as new_tier_color
      FROM canon_history h
      JOIN content c ON h.content_id = c.id
      LEFT JOIN canon_tiers prev_t ON h.previous_tier_id = prev_t.id
      LEFT JOIN canon_tiers new_t ON h.new_tier_id = new_t.id
      WHERE h.user_id = ?
      ORDER BY h.snapshot_year DESC, h.recorded_at DESC
    `).all(userId);

    // Group by snapshot_year
    const byYear = {};
    for (const h of historyRows) {
      const year = h.snapshot_year;
      if (!byYear[year]) {
        byYear[year] = {
          year,
          events: [],
          inductionsCount: 0,
          tierChangesCount: 0
        };
      }
      byYear[year].events.push(h);
      if (h.action === 'inducted') byYear[year].inductionsCount++;
      if (h.action === 'tier_changed') byYear[year].tierChangesCount++;
    }

    const result = Object.values(byYear).sort((a, b) => b.year - a.year);
    res.json(result);
  } catch (err) {
    console.error('Error fetching canon history:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

export default router;
