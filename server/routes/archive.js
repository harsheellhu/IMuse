import express from 'express';
import db from '../db.js';
import { optionalAuth } from '../middleware/auth.js';
import { runArchiveScan } from '../services/archiveScanner.js';

const router = express.Router();

const generateId = (prefix = 'arc') => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

function getUserId(req) {
  return req.user ? req.user.id : 'u-demo';
}

// -------------------------------------------------------------
// 1. SCAN EXECUTION & HISTORY
// -------------------------------------------------------------

// POST /scan - Run archive diagnostics scan
router.post('/scan', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { categories } = req.body || {};

    const scanResult = runArchiveScan(userId, categories);
    res.json({ success: true, scan: scanResult });
  } catch (err) {
    console.error('Error running archive scan:', err);
    res.status(500).json({ error: { code: 'SCAN_FAILED', message: err.message } });
  }
});

// GET /scans - Get past scans
router.get('/scans', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const scans = db.prepare(`
      SELECT * FROM archive_scans
      WHERE user_id = ?
      ORDER BY started_at DESC
      LIMIT 20
    `).all(userId);

    const parsedScans = scans.map(s => ({
      ...s,
      categories: typeof s.categories === 'string' ? JSON.parse(s.categories) : s.categories
    }));

    res.json(parsedScans);
  } catch (err) {
    console.error('Error fetching scan history:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// -------------------------------------------------------------
// 2. ARCHIVE DIAGNOSTICS OVERVIEW
// -------------------------------------------------------------

// GET /overview - Get comprehensive health and diagnostics overview
router.get('/overview', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);

    // Total content count
    const totalCountRow = db.prepare('SELECT COUNT(*) as count FROM content').get();
    const totalArtifacts = totalCountRow ? totalCountRow.count : 0;

    // Latest scan
    const latestScan = db.prepare(`
      SELECT * FROM archive_scans
      WHERE user_id = ?
      ORDER BY started_at DESC
      LIMIT 1
    `).get(userId);

    // Open findings counts by severity
    const severityCounts = db.prepare(`
      SELECT severity, COUNT(*) as count
      FROM archive_findings
      WHERE user_id = ? AND status = 'open'
      GROUP BY severity
    `).all(userId);

    const countsBySeverity = {
      critical: 0,
      warning: 0,
      info: 0
    };
    for (const row of severityCounts) {
      if (countsBySeverity[row.severity] !== undefined) {
        countsBySeverity[row.severity] = row.count;
      }
    }

    // Open findings counts by category
    const categoryCounts = db.prepare(`
      SELECT category, COUNT(*) as count
      FROM archive_findings
      WHERE user_id = ? AND status = 'open'
      GROUP BY category
    `).all(userId);

    const countsByCategory = {
      duplicates: 0,
      metadata: 0,
      media: 0,
      relationships: 0,
      unlinked: 0,
      palettes: 0
    };
    for (const row of categoryCounts) {
      if (countsByCategory[row.category] !== undefined) {
        countsByCategory[row.category] = row.count;
      }
    }

    // Total open findings
    const totalOpenFindings = countsBySeverity.critical + countsBySeverity.warning + countsBySeverity.info;

    // Explainable health score formula:
    // Base: 100
    // Deductions: -5 per critical, -2 per warning, -0.5 per info
    const criticalPenalty = countsBySeverity.critical * 5;
    const warningPenalty = countsBySeverity.warning * 2;
    const infoPenalty = countsBySeverity.info * 0.5;
    const totalDeductions = criticalPenalty + warningPenalty + infoPenalty;
    const calculatedHealthScore = Math.max(0, Math.min(100, Math.round(100 - totalDeductions)));

    const scoreFactors = {
      baseScore: 100,
      formula: '100 - (critical * 5 + warning * 2 + info * 0.5)',
      criticalCount: countsBySeverity.critical,
      criticalPenalty,
      warningCount: countsBySeverity.warning,
      warningPenalty,
      infoCount: countsBySeverity.info,
      infoPenalty,
      totalDeductions
    };

    // Accessible records count (artifacts with no critical corruption)
    const accessibleRecords = Math.max(0, totalArtifacts - countsBySeverity.critical);

    res.json({
      totalArtifacts,
      accessibleRecords,
      healthScore: latestScan?.health_score !== undefined ? latestScan.health_score : calculatedHealthScore,
      scoreFactors,
      countsBySeverity,
      countsByCategory,
      totalOpenFindings,
      lastScan: latestScan ? {
        ...latestScan,
        categories: typeof latestScan.categories === 'string' ? JSON.parse(latestScan.categories) : latestScan.categories
      } : null
    });
  } catch (err) {
    console.error('Error fetching archive overview:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// -------------------------------------------------------------
// 3. ARCHIVE FINDINGS
// -------------------------------------------------------------

// GET /findings - Paginated query for diagnostic findings
router.get('/findings', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { category, severity, status = 'open', search, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT * FROM archive_findings
      WHERE user_id = ?
    `;
    const params = [userId];

    if (status && status !== 'all') {
      query += ` AND status = ?`;
      params.push(status);
    }

    if (category && category !== 'all') {
      query += ` AND category = ?`;
      params.push(category);
    }

    if (severity && severity !== 'all') {
      query += ` AND severity = ?`;
      params.push(severity);
    }

    if (search && typeof search === 'string' && search.trim()) {
      query += ` AND (title LIKE ? OR explanation LIKE ?)`;
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    query += ` ORDER BY 
      CASE severity 
        WHEN 'critical' THEN 1 
        WHEN 'warning' THEN 2 
        WHEN 'info' THEN 3 
        ELSE 4 
      END ASC, 
      latest_scan_at DESC 
      LIMIT ? OFFSET ?`;
    params.push(Number(limit), Number(offset));

    const findings = db.prepare(query).all(...params);

    // Fetch related content details for rich workspace display
    const contentIds = new Set();
    const parsedFindings = findings.map(f => {
      let parsedEvidence = null;
      try {
        parsedEvidence = f.evidence ? JSON.parse(f.evidence) : null;
      } catch (_) {}

      if (f.content_id) contentIds.add(f.content_id);
      if (parsedEvidence?.candidateId) contentIds.add(parsedEvidence.candidateId);
      if (parsedEvidence?.primaryId) contentIds.add(parsedEvidence.primaryId);

      return {
        ...f,
        evidence: parsedEvidence
      };
    });

    // Populate content map if IDs exist
    let contentMap = {};
    if (contentIds.size > 0) {
      const idsArray = Array.from(contentIds);
      const placeholders = idsArray.map(() => '?').join(',');
      const rows = db.prepare(`SELECT * FROM content WHERE id IN (${placeholders})`).all(...idsArray);
      for (const row of rows) {
        let meta = {};
        try { meta = row.metadata ? JSON.parse(row.metadata) : {}; } catch (_) {}
        let tags = [];
        try { tags = row.tags ? JSON.parse(row.tags) : []; } catch (_) {}
        contentMap[row.id] = {
          ...row,
          metadata: meta,
          tags
        };
      }
    }

    // Attach content objects directly
    const enrichedFindings = parsedFindings.map(f => {
      const primaryContent = f.content_id ? contentMap[f.content_id] || null : null;
      let candidateContent = null;
      if (f.evidence?.candidateId) {
        candidateContent = contentMap[f.evidence.candidateId] || null;
      }
      return {
        ...f,
        content: primaryContent,
        candidateContent
      };
    });

    // Total count for pagination
    let countQuery = `SELECT COUNT(*) as total FROM archive_findings WHERE user_id = ?`;
    const countParams = [userId];
    if (status && status !== 'all') {
      countQuery += ` AND status = ?`;
      countParams.push(status);
    }
    if (category && category !== 'all') {
      countQuery += ` AND category = ?`;
      countParams.push(category);
    }
    if (severity && severity !== 'all') {
      countQuery += ` AND severity = ?`;
      countParams.push(severity);
    }
    if (search && typeof search === 'string' && search.trim()) {
      countQuery += ` AND (title LIKE ? OR explanation LIKE ?)`;
      countParams.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    const totalRow = db.prepare(countQuery).get(...countParams);
    const total = totalRow ? totalRow.total : 0;

    res.json({
      findings: enrichedFindings,
      total,
      limit: Number(limit),
      offset: Number(offset)
    });
  } catch (err) {
    console.error('Error querying archive findings:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// GET /findings/:id - Get single finding details
router.get('/findings/:id', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    const finding = db.prepare('SELECT * FROM archive_findings WHERE id = ? AND user_id = ?').get(id, userId);
    if (!finding) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Finding not found' } });
    }

    let evidence = null;
    try { evidence = finding.evidence ? JSON.parse(finding.evidence) : null; } catch (_) {}

    let content = null;
    if (finding.content_id) {
      const raw = db.prepare('SELECT * FROM content WHERE id = ?').get(finding.content_id);
      if (raw) {
        let meta = {};
        try { meta = raw.metadata ? JSON.parse(raw.metadata) : {}; } catch (_) {}
        let tags = [];
        try { tags = raw.tags ? JSON.parse(raw.tags) : []; } catch (_) {}
        content = { ...raw, metadata: meta, tags };
      }
    }

    let candidateContent = null;
    if (evidence?.candidateId) {
      const rawCandidate = db.prepare('SELECT * FROM content WHERE id = ?').get(evidence.candidateId);
      if (rawCandidate) {
        let meta = {};
        try { meta = rawCandidate.metadata ? JSON.parse(rawCandidate.metadata) : {}; } catch (_) {}
        let tags = [];
        try { tags = rawCandidate.tags ? JSON.parse(rawCandidate.tags) : []; } catch (_) {}
        candidateContent = { ...rawCandidate, metadata: meta, tags };
      }
    }

    res.json({
      ...finding,
      evidence,
      content,
      candidateContent
    });
  } catch (err) {
    console.error('Error fetching finding detail:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// PATCH /findings/:id - Update finding status (dismiss, snooze, resolve)
router.patch('/findings/:id', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const { status, resolutionNote } = req.body;

    const validStatuses = ['open', 'dismissed', 'snoozed', 'resolved'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: { code: 'INVALID_STATUS', message: 'Invalid status' } });
    }

    const finding = db.prepare('SELECT * FROM archive_findings WHERE id = ? AND user_id = ?').get(id, userId);
    if (!finding) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Finding not found' } });
    }

    const resolvedAt = status === 'resolved' ? new Date().toISOString() : null;

    db.prepare(`
      UPDATE archive_findings
      SET status = ?,
          resolved_at = ?,
          resolution_note = COALESCE(?, resolution_note)
      WHERE id = ? AND user_id = ?
    `).run(status, resolvedAt, resolutionNote || null, id, userId);

    const updated = db.prepare('SELECT * FROM archive_findings WHERE id = ?').get(id);
    res.json(updated);
  } catch (err) {
    console.error('Error updating finding status:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// POST /findings/batch-status - Batch update findings (e.g. dismiss all selected)
router.post('/findings/batch-status', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { ids, status } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'ids array required' } });
    }

    const validStatuses = ['open', 'dismissed', 'snoozed', 'resolved'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: { code: 'INVALID_STATUS', message: 'Invalid status' } });
    }

    const resolvedAt = status === 'resolved' ? new Date().toISOString() : null;
    const placeholders = ids.map(() => '?').join(',');

    db.prepare(`
      UPDATE archive_findings
      SET status = ?, resolved_at = ?
      WHERE user_id = ? AND id IN (${placeholders})
    `).run(status, resolvedAt, userId, ...ids);

    res.json({ success: true, count: ids.length, status });
  } catch (err) {
    console.error('Error in batch finding update:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// -------------------------------------------------------------
// 4. SAFE TRANSACTIONAL MERGE & REVERSIBLE HISTORY
// -------------------------------------------------------------

// POST /merge - Execute a safe, transparent merge of two artifacts
router.post('/merge', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const {
      survivingId,
      mergedId,
      findingId,
      fieldResolutions = {},
      combineTags = true,
      preserveNotes = true
    } = req.body;

    if (!survivingId || !mergedId) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'survivingId and mergedId are required' } });
    }

    if (survivingId === mergedId) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Cannot merge an artifact into itself' } });
    }

    // Begin database transaction
    const tx = db.transaction(() => {
      // 1. Verify existence of both records
      const surviving = db.prepare('SELECT * FROM content WHERE id = ?').get(survivingId);
      const merged = db.prepare('SELECT * FROM content WHERE id = ?').get(mergedId);

      if (!surviving) throw new Error(`Surviving artifact ${survivingId} not found`);
      if (!merged) throw new Error(`Merged artifact ${mergedId} not found`);

      // 2. Fetch existing relations for snapshotting
      const collectionItems = db.prepare('SELECT * FROM collection_items WHERE content_id IN (?, ?)').all(survivingId, mergedId);
      const trailSteps = db.prepare('SELECT * FROM trail_steps WHERE content_id IN (?, ?)').all(survivingId, mergedId);
      const canonEntries = db.prepare('SELECT * FROM canon_entries WHERE content_id IN (?, ?)').all(survivingId, mergedId);
      const canonListItems = db.prepare('SELECT * FROM canon_list_items WHERE content_id IN (?, ?)').all(survivingId, mergedId);
      const savedItems = db.prepare('SELECT * FROM saved_items WHERE content_id IN (?, ?)').all(survivingId, mergedId);

      // Snapshot payload for undo
      const snapshot = {
        surviving,
        merged,
        collectionItems,
        trailSteps,
        canonEntries,
        canonListItems,
        savedItems
      };

      // 3. Resolve metadata and tags
      let survivingTags = [];
      try { survivingTags = surviving.tags ? JSON.parse(surviving.tags) : []; } catch (_) {}
      let mergedTags = [];
      try { mergedTags = merged.tags ? JSON.parse(merged.tags) : []; } catch (_) {}

      let finalTags = fieldResolutions.tags;
      if (!finalTags) {
        if (combineTags) {
          finalTags = Array.from(new Set([...survivingTags, ...mergedTags]));
        } else {
          finalTags = survivingTags;
        }
      }

      let survivingMeta = {};
      try { survivingMeta = surviving.metadata ? JSON.parse(surviving.metadata) : {}; } catch (_) {}
      let mergedMeta = {};
      try { mergedMeta = merged.metadata ? JSON.parse(merged.metadata) : {}; } catch (_) {}

      const finalMeta = {
        ...mergedMeta,
        ...survivingMeta,
        ...(fieldResolutions.metadata || {})
      };

      // Resolve notes if preserveNotes is active and descriptions differ
      let finalDescription = fieldResolutions.description !== undefined ? fieldResolutions.description : surviving.description;
      if (preserveNotes && merged.description && merged.description.trim() && merged.description !== surviving.description) {
        if (!finalDescription || !finalDescription.trim()) {
          finalDescription = merged.description;
        } else if (!finalDescription.includes(merged.description.trim())) {
          finalDescription = `${finalDescription}\n\n[Merged Note]: ${merged.description}`;
        }
      }

      const finalTitle = fieldResolutions.title || surviving.title;
      const finalCreator = fieldResolutions.creator || surviving.creator;
      const finalImageUrl = fieldResolutions.image_url || surviving.image_url;
      const finalCategory = fieldResolutions.category || surviving.category;
      const finalType = fieldResolutions.type || surviving.type;

      // 4. Update surviving content record
      db.prepare(`
        UPDATE content
        SET title = ?,
            creator = ?,
            description = ?,
            image_url = ?,
            category = ?,
            type = ?,
            tags = ?,
            metadata = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(
        finalTitle,
        finalCreator,
        finalDescription,
        finalImageUrl,
        finalCategory,
        finalType,
        JSON.stringify(finalTags),
        JSON.stringify(finalMeta),
        survivingId
      );

      // 5. Re-point Collection Items
      // For each collection containing mergedId: if survivingId is already in collection, delete mergedId item; else update content_id
      const mergedCollections = collectionItems.filter(ci => ci.content_id === mergedId);
      const survivingCollectionIds = new Set(collectionItems.filter(ci => ci.content_id === survivingId).map(ci => ci.collection_id));

      for (const item of mergedCollections) {
        if (survivingCollectionIds.has(item.collection_id)) {
          // Already in collection, delete redundant item
          db.prepare('DELETE FROM collection_items WHERE id = ?').run(item.id);
        } else {
          // Re-point item to surviving artifact
          db.prepare('UPDATE collection_items SET content_id = ? WHERE id = ?').run(survivingId, item.id);
          survivingCollectionIds.add(item.collection_id);
        }
      }

      // 6. Re-point Trail Steps
      db.prepare('UPDATE trail_steps SET content_id = ? WHERE content_id = ?').run(survivingId, mergedId);

      // 7. Re-point Personal Canon
      const survivingCanon = canonEntries.find(ce => ce.content_id === survivingId);
      const mergedCanon = canonEntries.find(ce => ce.content_id === mergedId);

      if (mergedCanon && !survivingCanon) {
        // Re-point canon entry to surviving artifact
        db.prepare('UPDATE canon_entries SET content_id = ? WHERE id = ?').run(survivingId, mergedCanon.id);
      } else if (mergedCanon && survivingCanon) {
        // Both are in canon: preserve surviving entry, merge notes if helpful, remove merged canon entry
        let combinedNotes = survivingCanon.reflection_notes || '';
        if (mergedCanon.reflection_notes && !combinedNotes.includes(mergedCanon.reflection_notes)) {
          combinedNotes = combinedNotes ? `${combinedNotes}\n\n[From Merged Artifact]: ${mergedCanon.reflection_notes}` : mergedCanon.reflection_notes;
          db.prepare('UPDATE canon_entries SET reflection_notes = ? WHERE id = ?').run(combinedNotes, survivingCanon.id);
        }
        db.prepare('DELETE FROM canon_entries WHERE id = ?').run(mergedCanon.id);
      }

      // 8. Re-point Canon List Items
      const survivingListItems = canonListItems.filter(li => li.content_id === survivingId);
      const survivingListIds = new Set(survivingListItems.map(li => li.list_id));
      const mergedListItems = canonListItems.filter(li => li.content_id === mergedId);

      for (const item of mergedListItems) {
        if (survivingListIds.has(item.list_id)) {
          db.prepare('DELETE FROM canon_list_items WHERE id = ?').run(item.id);
        } else {
          db.prepare('UPDATE canon_list_items SET content_id = ? WHERE id = ?').run(survivingId, item.id);
          survivingListIds.add(item.list_id);
        }
      }

      // 9. Re-point Saved Items
      const survivingSavedUsers = new Set(savedItems.filter(s => s.content_id === survivingId).map(s => s.user_id));
      const mergedSaved = savedItems.filter(s => s.content_id === mergedId);

      for (const item of mergedSaved) {
        if (survivingSavedUsers.has(item.user_id)) {
          db.prepare('DELETE FROM saved_items WHERE id = ?').run(item.id);
        } else {
          db.prepare('UPDATE saved_items SET content_id = ? WHERE id = ?').run(survivingId, item.id);
        }
      }

      // 10. Re-point Recent Views and Experience Events
      db.prepare('UPDATE recent_views SET content_id = ? WHERE content_id = ?').run(survivingId, mergedId);
      db.prepare('UPDATE experience_events SET content_id = ? WHERE content_id = ?').run(survivingId, mergedId);

      // 11. Delete merged content record
      db.prepare('DELETE FROM content WHERE id = ?').run(mergedId);

      // 12. Record merge history for reversible rollback
      const mergeId = generateId('mrg');
      db.prepare(`
        INSERT INTO archive_merge_history (
          id, user_id, surviving_content_id, merged_content_id, previous_data, resolved_fields, status
        ) VALUES (?, ?, ?, ?, ?, ?, 'active')
      `).run(
        mergeId,
        userId,
        survivingId,
        mergedId,
        JSON.stringify(snapshot),
        JSON.stringify(fieldResolutions)
      );

      // 13. Mark finding as resolved
      if (findingId) {
        db.prepare(`
          UPDATE archive_findings
          SET status = 'resolved',
              resolved_at = CURRENT_TIMESTAMP,
              resolution_note = ?
          WHERE id = ? AND user_id = ?
        `).run(`Merged into ${survivingId}`, findingId, userId);
      }

      // Also resolve any other open duplicate findings referencing mergedId
      db.prepare(`
        UPDATE archive_findings
        SET status = 'resolved',
            resolved_at = CURRENT_TIMESTAMP,
            resolution_note = ?
        WHERE user_id = ? AND status = 'open' AND category = 'duplicates' AND content_id = ?
      `).run(`Merged into ${survivingId}`, userId, mergedId);

      return {
        mergeId,
        survivingId,
        mergedId,
        survivingTitle: finalTitle
      };
    });

    const result = tx();
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Error executing archive merge:', err);
    res.status(500).json({ error: { code: 'MERGE_FAILED', message: err.message } });
  }
});

// GET /merges - Get merge history
router.get('/merges', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const merges = db.prepare(`
      SELECT * FROM archive_merge_history
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 50
    `).all(userId);

    const parsed = merges.map(m => {
      let snap = null;
      try { snap = JSON.parse(m.previous_data); } catch (_) {}
      let resolved = {};
      try { resolved = m.resolved_fields ? JSON.parse(m.resolved_fields) : {}; } catch (_) {}

      return {
        id: m.id,
        survivingId: m.surviving_content_id,
        mergedId: m.merged_content_id,
        survivingTitle: snap?.surviving?.title || m.surviving_content_id,
        mergedTitle: snap?.merged?.title || m.merged_content_id,
        status: m.status || 'active',
        undoneAt: m.undone_at,
        createdAt: m.created_at,
        resolvedFields: resolved
      };
    });

    res.json(parsed);
  } catch (err) {
    console.error('Error fetching merge history:', err);
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
  }
});

// POST /merges/:id/undo - Safely undo a previous merge
router.post('/merges/:id/undo', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    const record = db.prepare('SELECT * FROM archive_merge_history WHERE id = ? AND user_id = ?').get(id, userId);
    if (!record) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Merge record not found' } });
    }

    if (record.status === 'undone') {
      return res.status(400).json({ error: { code: 'ALREADY_UNDONE', message: 'Merge has already been undone' } });
    }

    let snapshot;
    try {
      snapshot = JSON.parse(record.previous_data);
    } catch (e) {
      return res.status(500).json({ error: { code: 'CORRUPT_SNAPSHOT', message: 'Cannot parse snapshot data' } });
    }

    const tx = db.transaction(() => {
      const { surviving, merged, collectionItems, trailSteps, canonEntries, canonListItems, savedItems } = snapshot;

      // 1. Re-insert merged record into content
      db.prepare(`
        INSERT INTO content (
          id, type, title, creator, description, image_url, category, tags, metadata, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        merged.id,
        merged.type,
        merged.title,
        merged.creator,
        merged.description,
        merged.image_url,
        merged.category,
        merged.tags,
        merged.metadata,
        merged.created_at,
        merged.updated_at
      );

      // 2. Restore surviving record to original state
      db.prepare(`
        UPDATE content
        SET type = ?,
            title = ?,
            creator = ?,
            description = ?,
            image_url = ?,
            category = ?,
            tags = ?,
            metadata = ?,
            updated_at = ?
        WHERE id = ?
      `).run(
        surviving.type,
        surviving.title,
        surviving.creator,
        surviving.description,
        surviving.image_url,
        surviving.category,
        surviving.tags,
        surviving.metadata,
        surviving.updated_at,
        surviving.id
      );

      // 3. Restore collection items
      if (Array.isArray(collectionItems)) {
        for (const item of collectionItems) {
          const exists = db.prepare('SELECT id FROM collection_items WHERE id = ?').get(item.id);
          if (exists) {
            db.prepare('UPDATE collection_items SET content_id = ? WHERE id = ?').run(item.content_id, item.id);
          } else {
            db.prepare(`
              INSERT INTO collection_items (id, collection_id, content_id, notes, added_at)
              VALUES (?, ?, ?, ?, ?)
            `).run(item.id, item.collection_id, item.content_id, item.notes || null, item.added_at);
          }
        }
      }

      // 4. Restore trail steps
      if (Array.isArray(trailSteps)) {
        for (const step of trailSteps) {
          db.prepare('UPDATE trail_steps SET content_id = ? WHERE id = ?').run(step.content_id, step.id);
        }
      }

      // 5. Restore canon entries
      if (Array.isArray(canonEntries)) {
        for (const ce of canonEntries) {
          const exists = db.prepare('SELECT id FROM canon_entries WHERE id = ?').get(ce.id);
          if (exists) {
            db.prepare('UPDATE canon_entries SET content_id = ?, reflection_notes = ? WHERE id = ?').run(ce.content_id, ce.reflection_notes, ce.id);
          } else {
            db.prepare(`
              INSERT INTO canon_entries (
                id, user_id, content_id, tier_id, rank_order,
                dimension_ratings, why_it_matters, favorite_moment, personal_association,
                creative_influence, revisit_notes, reflection_notes, added_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
              ce.id, ce.user_id, ce.content_id, ce.tier_id, ce.rank_order,
              ce.dimension_ratings, ce.why_it_matters, ce.favorite_moment, ce.personal_association,
              ce.creative_influence, ce.revisit_notes, ce.reflection_notes, ce.added_at, ce.updated_at
            );
          }
        }
      }

      // 6. Mark merge history row as undone
      db.prepare(`
        UPDATE archive_merge_history
        SET status = 'undone', undone_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(id);
    });

    tx();
    res.json({ success: true, message: 'Merge undone successfully' });
  } catch (err) {
    console.error('Error undoing merge:', err);
    res.status(500).json({ error: { code: 'UNDO_FAILED', message: err.message } });
  }
});

// -------------------------------------------------------------
// 5. REPAIR WORKSPACE ENDPOINTS
// -------------------------------------------------------------

// POST /repair/metadata - Update metadata fields and resolve finding
router.post('/repair/metadata', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { contentId, fields = {}, findingId } = req.body;

    if (!contentId) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'contentId is required' } });
    }

    const current = db.prepare('SELECT * FROM content WHERE id = ?').get(contentId);
    if (!current) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Artifact not found' } });
    }

    let meta = {};
    try { meta = current.metadata ? JSON.parse(current.metadata) : {}; } catch (_) {}
    if (fields.year) meta.year = Number(fields.year);
    if (fields.author) meta.author = fields.author;
    if (fields.director) meta.director = fields.director;
    if (fields.artist) meta.artist = fields.artist;
    if (fields.architect) meta.architect = fields.architect;
    if (fields.city) meta.city = fields.city;
    if (fields.metadata) Object.assign(meta, fields.metadata);

    let tags = current.tags ? JSON.parse(current.tags) : [];
    if (fields.tags) {
      tags = Array.isArray(fields.tags) ? fields.tags : fields.tags.split(',').map(t => t.trim()).filter(Boolean);
    }

    const title = fields.title !== undefined ? fields.title : current.title;
    const creator = fields.creator !== undefined ? fields.creator : current.creator;
    const description = fields.description !== undefined ? fields.description : current.description;
    const category = fields.category !== undefined ? fields.category : current.category;
    const imageUrl = fields.image_url !== undefined ? fields.image_url : current.image_url;

    db.prepare(`
      UPDATE content
      SET title = ?,
          creator = ?,
          description = ?,
          category = ?,
          image_url = ?,
          tags = ?,
          metadata = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      title,
      creator,
      description,
      category,
      imageUrl,
      JSON.stringify(tags),
      JSON.stringify(meta),
      contentId
    );

    if (findingId) {
      db.prepare(`
        UPDATE archive_findings
        SET status = 'resolved',
            resolved_at = CURRENT_TIMESTAMP,
            resolution_note = 'Metadata repaired'
        WHERE id = ? AND user_id = ?
      `).run(findingId, userId);
    }

    const updated = db.prepare('SELECT * FROM content WHERE id = ?').get(contentId);
    res.json({ success: true, artifact: updated });
  } catch (err) {
    console.error('Error repairing metadata:', err);
    res.status(500).json({ error: { code: 'REPAIR_FAILED', message: err.message } });
  }
});

// POST /repair/relationship - Fix broken relational reference
router.post('/repair/relationship', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { type, id, findingId } = req.body;

    if (!type || !id) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'type and id are required' } });
    }

    if (type === 'collection_item') {
      db.prepare('DELETE FROM collection_items WHERE id = ?').run(id);
    } else if (type === 'trail_step') {
      db.prepare('DELETE FROM trail_steps WHERE id = ?').run(id);
    } else if (type === 'canon_entry') {
      db.prepare('DELETE FROM canon_entries WHERE id = ?').run(id);
    } else {
      return res.status(400).json({ error: { code: 'INVALID_TYPE', message: `Unknown relationship type: ${type}` } });
    }

    if (findingId) {
      db.prepare(`
        UPDATE archive_findings
        SET status = 'resolved',
            resolved_at = CURRENT_TIMESTAMP,
            resolution_note = 'Broken reference removed'
        WHERE id = ? AND user_id = ?
      `).run(findingId, userId);
    }

    res.json({ success: true, removedId: id, type });
  } catch (err) {
    console.error('Error repairing relationship:', err);
    res.status(500).json({ error: { code: 'REPAIR_FAILED', message: err.message } });
  }
});

// POST /repair/unlinked - Link unlinked artifact to a collection
router.post('/repair/unlinked', optionalAuth, (req, res) => {
  try {
    const userId = getUserId(req);
    const { contentId, collectionId, findingId } = req.body;

    if (!contentId || !collectionId) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'contentId and collectionId are required' } });
    }

    const collection = db.prepare('SELECT id FROM collections WHERE id = ?').get(collectionId);
    if (!collection) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Collection not found' } });
    }

    const itemId = generateId('ci');
    db.prepare(`
      INSERT INTO collection_items (id, collection_id, content_id, notes, added_at)
      VALUES (?, ?, ?, null, CURRENT_TIMESTAMP)
    `).run(itemId, collectionId, contentId);

    if (findingId) {
      db.prepare(`
        UPDATE archive_findings
        SET status = 'resolved',
            resolved_at = CURRENT_TIMESTAMP,
            resolution_note = 'Added to collection ' || ?
        WHERE id = ? AND user_id = ?
      `).run(collectionId, findingId, userId);
    }

    res.json({ success: true, collectionItemId: itemId });
  } catch (err) {
    console.error('Error linking unlinked artifact:', err);
    res.status(500).json({ error: { code: 'LINK_FAILED', message: err.message } });
  }
});

export default router;
