import db from '../db.js';

const generateId = (prefix = 'fnd') => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

/**
 * Text normalization for similarity comparison
 */
export function normalizeText(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Levenshtein distance between two strings
 */
export function levenshteinDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,       // deletion
        matrix[i][j - 1] + 1,       // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );
    }
  }
  return matrix[a.length][b.length];
}

/**
 * String similarity ratio (0.0 to 1.0)
 */
export function stringSimilarity(a, b) {
  const normA = normalizeText(a);
  const normB = normalizeText(b);
  if (!normA && !normB) return 1;
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const maxLen = Math.max(normA.length, normB.length);
  const dist = levenshteinDistance(normA, normB);
  return Math.max(0, 1 - dist / maxLen);
}

/**
 * Token Jaccard similarity (0.0 to 1.0)
 */
export function tokenJaccardSimilarity(a, b) {
  const tokensA = new Set(normalizeText(a).split(' ').filter(Boolean));
  const tokensB = new Set(normalizeText(b).split(' ').filter(Boolean));
  if (tokensA.size === 0 && tokensB.size === 0) return 1;
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  const intersection = new Set([...tokensA].filter(t => tokensB.has(t)));
  const union = new Set([...tokensA, ...tokensB]);
  return intersection.size / union.size;
}

/**
 * Extract clean media URL without query parameters
 */
function cleanMediaUrl(url) {
  if (!url || typeof url !== 'string') return '';
  return url.split('?')[0].trim().toLowerCase();
}

/**
 * Safe JSON parser
 */
function parseJsonSafe(val, fallback = {}) {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try { return JSON.parse(val); } catch (e) { return fallback; }
}

// -------------------------------------------------------------
// 1. DUPLICATE SCANNER
// -------------------------------------------------------------
export function scanDuplicates(userId = 'u-demo') {
  const findings = [];
  const rows = db.prepare(`
    SELECT c.*, 
      (SELECT COUNT(*) FROM collection_items WHERE content_id = c.id) as collection_count,
      (SELECT COUNT(*) FROM trail_steps WHERE content_id = c.id) as trail_count,
      (SELECT tier_id FROM canon_entries WHERE content_id = c.id) as canon_tier,
      (SELECT GROUP_CONCAT(tag, '|||') FROM content_tags WHERE content_id = c.id) as tags_concat
    FROM content c
    ORDER BY c.type, c.category, c.created_at ASC
  `).all();

  // Compare pairs of the same or compatible media type
  for (let i = 0; i < rows.length; i++) {
    const itemA = rows[i];
    const normTitleA = normalizeText(itemA.title);
    const cleanImgA = cleanMediaUrl(itemA.image_url);
    const metaA = parseJsonSafe(itemA.metadata);
    const yearA = metaA.releaseYear || metaA.publicationYear || metaA.year;

    for (let j = i + 1; j < rows.length; j++) {
      const itemB = rows[j];

      // Don't compare completely incompatible types (e.g., book vs place)
      if (itemA.type !== itemB.type) {
        // Only allow post vs visual comparison
        const isVisualA = ['post', 'place'].includes(itemA.type);
        const isVisualB = ['post', 'place'].includes(itemB.type);
        if (!isVisualA || !isVisualB) continue;
      }

      const normTitleB = normalizeText(itemB.title);
      const cleanImgB = cleanMediaUrl(itemB.image_url);
      const metaB = parseJsonSafe(itemB.metadata);
      const yearB = metaB.releaseYear || metaB.publicationYear || metaB.year;

      const titleSim = stringSimilarity(itemA.title, itemB.title);
      const jaccardSim = tokenJaccardSimilarity(itemA.title, itemB.title);
      const combinedTitleSim = Math.max(titleSim, jaccardSim);

      const isExactImage = Boolean(cleanImgA && cleanImgB && cleanImgA === cleanImgB);
      const isExactTitle = Boolean(normTitleA && normTitleB && normTitleA === normTitleB);

      const creatorA = normalizeText(itemA.creator);
      const creatorB = normalizeText(itemB.creator);
      const isCreatorMatch = Boolean(
        creatorA && creatorB &&
        creatorA !== 'discovery bot' && creatorB !== 'discovery bot' &&
        stringSimilarity(creatorA, creatorB) > 0.8
      );

      const isYearMatch = Boolean(yearA && yearB && yearA === yearB);

      let confidence = null;
      const matchedSignals = [];

      if (isExactImage && isExactTitle) {
        confidence = 'exact';
        matchedSignals.push('Identical image reference and normalized title');
      } else if (isExactImage && combinedTitleSim > 0.6) {
        confidence = 'very_likely';
        matchedSignals.push('Identical image reference with similar title');
      } else if (isExactTitle && (isCreatorMatch || isYearMatch)) {
        confidence = 'exact';
        matchedSignals.push('Identical title with matching creator or year');
      } else if (isExactTitle) {
        confidence = 'very_likely';
        matchedSignals.push('Identical title in same category');
      } else if (combinedTitleSim >= 0.88 && (isCreatorMatch || isYearMatch)) {
        confidence = 'very_likely';
        matchedSignals.push(`High title similarity (${Math.round(combinedTitleSim * 100)}%) and matching metadata`);
      } else if (combinedTitleSim >= 0.82) {
        confidence = 'possible';
        matchedSignals.push(`Strong title similarity (${Math.round(combinedTitleSim * 100)}%)`);
      } else if (isCreatorMatch && combinedTitleSim >= 0.70) {
        confidence = 'possible';
        matchedSignals.push(`Same creator with overlapping title keywords (${Math.round(combinedTitleSim * 100)}%)`);
      }

      if (confidence) {
        // Find differing fields
        const differingFields = [];
        if (itemA.title !== itemB.title) differingFields.push('title');
        if (itemA.creator !== itemB.creator) differingFields.push('creator');
        if (itemA.description !== itemB.description) differingFields.push('description');
        if (itemA.image_url !== itemB.image_url) differingFields.push('image_url');
        if (itemA.tags_concat !== itemB.tags_concat) differingFields.push('tags');

        const severity = confidence === 'exact' ? 'critical' : confidence === 'very_likely' ? 'warning' : 'info';

        findings.push({
          id: `dup-${itemA.id}-${itemB.id}`,
          category: 'duplicates',
          severity,
          content_id: itemA.id,
          title: `Potential Duplicate: "${itemA.title}" & "${itemB.title}"`,
          explanation: `Classified as ${confidence.replace('_', ' ')} duplicate due to: ${matchedSignals.join(', ')}.`,
          detection_method: 'Multi-signal heuristic comparison (Title, Image Hash, Creator, Year)',
          evidence: JSON.stringify({
            confidence,
            similarityScore: Math.round(combinedTitleSim * 100),
            matchedSignals,
            differingFields,
            candidateA: {
              id: itemA.id,
              title: itemA.title,
              type: itemA.type,
              category: itemA.category,
              creator: itemA.creator,
              imageUrl: itemA.image_url,
              year: yearA || null,
              collectionCount: itemA.collection_count,
              trailCount: itemA.trail_count,
              canonTier: itemA.canon_tier,
              tags: itemA.tags_concat ? itemA.tags_concat.split('|||').filter(Boolean) : []
            },
            candidateB: {
              id: itemB.id,
              title: itemB.title,
              type: itemB.type,
              category: itemB.category,
              creator: itemB.creator,
              imageUrl: itemB.image_url,
              year: yearB || null,
              collectionCount: itemB.collection_count,
              trailCount: itemB.trail_count,
              canonTier: itemB.canon_tier,
              tags: itemB.tags_concat ? itemB.tags_concat.split('|||').filter(Boolean) : []
            }
          })
        });
      }
    }
  }

  return findings;
}

// -------------------------------------------------------------
// 2. METADATA COMPLETENESS SCANNER
// -------------------------------------------------------------
export function scanMetadata(userId = 'u-demo') {
  const findings = [];
  const rows = db.prepare('SELECT * FROM content').all();

  for (const item of rows) {
    const meta = parseJsonSafe(item.metadata);
    const missingFields = [];
    const suspiciousFields = [];

    // Title checks
    if (!item.title || !item.title.trim()) {
      missingFields.push('title');
    } else if (
      item.title.toLowerCase().startsWith('more: http') ||
      item.title.toLowerCase().startsWith('my art: http') ||
      item.title.toLowerCase().startsWith('connect with me') ||
      item.title.toLowerCase().startsWith('follow my instagram')
    ) {
      suspiciousFields.push('Social media promotional spam in title');
    }

    // Category-specific checks
    if (item.type === 'film') {
      if (!item.creator || item.creator === 'discovery-bot' || !item.creator.trim()) {
        missingFields.push('director');
      }
      if (!meta.releaseYear && !meta.year) {
        missingFields.push('releaseYear');
      }
      if (!item.description || !item.description.trim()) {
        missingFields.push('synopsis');
      }
    } else if (item.type === 'book') {
      if (!item.creator || item.creator === 'discovery-bot' || !item.creator.trim()) {
        missingFields.push('author');
      }
      if (!meta.publicationYear && !meta.year) {
        missingFields.push('publicationYear');
      }
      if (!item.description || !item.description.trim()) {
        missingFields.push('description');
      }
    } else if (item.type === 'place') {
      if (!meta.location && !meta.country && !meta.city) {
        missingFields.push('locationDetails');
      }
      if (!item.description || !item.description.trim()) {
        missingFields.push('description');
      }
    } else if (item.type === 'music') {
      if (!item.creator || item.creator === 'discovery-bot' || !item.creator.trim()) {
        missingFields.push('artist');
      }
      if (!meta.duration && !meta.album) {
        missingFields.push('durationOrAlbum');
      }
    } else {
      // General posts / visual arts
      if (!item.description || !item.description.trim()) {
        missingFields.push('description');
      }
    }

    // Missing tags
    const tagCount = db.prepare('SELECT COUNT(*) as count FROM content_tags WHERE content_id = ?').get(item.id)?.count || 0;
    if (tagCount === 0) {
      missingFields.push('tags');
    }

    if (missingFields.length > 0 || suspiciousFields.length > 0) {
      const hasCoreMissing = missingFields.includes('title') || missingFields.includes('director') || missingFields.includes('author');
      const severity = hasCoreMissing ? 'warning' : suspiciousFields.length > 0 ? 'warning' : 'info';

      const reasons = [];
      if (missingFields.length > 0) reasons.push(`Missing fields: ${missingFields.join(', ')}`);
      if (suspiciousFields.length > 0) reasons.push(suspiciousFields.join(', '));

      findings.push({
        id: `meta-${item.id}`,
        category: 'metadata',
        severity,
        content_id: item.id,
        title: `Incomplete Metadata for "${item.title || 'Untitled'}"`,
        explanation: reasons.join('; '),
        detection_method: 'Schema and Category-Specific Completeness Rules',
        evidence: JSON.stringify({
          type: item.type,
          category: item.category,
          missingFields,
          suspiciousFields,
          tagCount,
          currentFields: {
            title: item.title,
            creator: item.creator,
            description: item.description,
            metadata: meta
          }
        })
      });
    }
  }

  return findings;
}

// -------------------------------------------------------------
// 3. MEDIA INTEGRITY SCANNER
// -------------------------------------------------------------
export function scanMedia(userId = 'u-demo') {
  const findings = [];
  const rows = db.prepare('SELECT id, title, type, image_url, source_url FROM content').all();

  for (const item of rows) {
    // Missing or invalid image URL
    if (!item.image_url || !item.image_url.trim()) {
      findings.push({
        id: `media-missing-img-${item.id}`,
        category: 'media',
        severity: 'critical',
        content_id: item.id,
        title: `Missing Artwork for "${item.title}"`,
        explanation: 'Artifact has no image URL reference. Detail viewers and cards will render empty fallbacks.',
        detection_method: 'Media URL Existence Check',
        evidence: JSON.stringify({ type: item.type, image_url: item.image_url })
      });
    } else {
      const url = item.image_url.trim();
      const isValidFormat = url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('/');
      if (!isValidFormat) {
        findings.push({
          id: `media-invalid-img-${item.id}`,
          category: 'media',
          severity: 'warning',
          content_id: item.id,
          title: `Malformed Artwork URL for "${item.title}"`,
          explanation: `Image reference "${url}" does not follow a valid URI scheme (http, https, data, or local path).`,
          detection_method: 'URI Syntax Validation',
          evidence: JSON.stringify({ type: item.type, rawUrl: url })
        });
      }
    }
  }

  return findings;
}

// -------------------------------------------------------------
// 4. RELATIONSHIP INTEGRITY SCANNER
// -------------------------------------------------------------
export function scanRelationships(userId = 'u-demo') {
  const findings = [];

  // 1. Broken collection items (pointing to non-existent content)
  const brokenCollectionItems = db.prepare(`
    SELECT ci.collection_id, ci.content_id, c.title as collection_title
    FROM collection_items ci
    LEFT JOIN content cont ON ci.content_id = cont.id
    LEFT JOIN collections c ON ci.collection_id = c.id
    WHERE cont.id IS NULL
  `).all();

  for (const b of brokenCollectionItems) {
    findings.push({
      id: `rel-col-item-${b.collection_id}-${b.content_id}`,
      category: 'relationships',
      severity: 'critical',
      content_id: b.content_id,
      title: `Broken Collection Reference in "${b.collection_title || b.collection_id}"`,
      explanation: `Collection references content ID "${b.content_id}", which does not exist in the database.`,
      detection_method: 'Relational Foreign Key Verification',
      evidence: JSON.stringify({ collectionId: b.collection_id, missingContentId: b.content_id })
    });
  }

  // 2. Broken cultural trail steps
  const brokenTrailSteps = db.prepare(`
    SELECT ts.id as step_id, ts.trail_id, ts.content_id, t.title as trail_title
    FROM trail_steps ts
    LEFT JOIN content cont ON ts.content_id = cont.id
    LEFT JOIN trails t ON ts.trail_id = t.id
    WHERE cont.id IS NULL
  `).all();

  for (const ts of brokenTrailSteps) {
    findings.push({
      id: `rel-trail-step-${ts.step_id}`,
      category: 'relationships',
      severity: 'critical',
      content_id: ts.content_id,
      title: `Broken Cultural Trail Step in "${ts.trail_title || ts.trail_id}"`,
      explanation: `Trail step references missing content ID "${ts.content_id}". Step cannot be visualized.`,
      detection_method: 'Cultural Trail Reference Integrity',
      evidence: JSON.stringify({ trailId: ts.trail_id, stepId: ts.step_id, missingContentId: ts.content_id })
    });
  }

  // 3. Broken canon entries (pointing to non-existent content or missing tier)
  const brokenCanonEntries = db.prepare(`
    SELECT ce.id, ce.content_id, ce.tier_id
    FROM canon_entries ce
    LEFT JOIN content cont ON ce.content_id = cont.id
    WHERE cont.id IS NULL
  `).all();

  for (const ce of brokenCanonEntries) {
    findings.push({
      id: `rel-canon-${ce.id}`,
      category: 'relationships',
      severity: 'critical',
      content_id: ce.content_id,
      title: `Orphaned Canon Entry (ID: ${ce.id})`,
      explanation: `Canon entry points to non-existent artifact "${ce.content_id}".`,
      detection_method: 'Personal Canon Integrity Verification',
      evidence: JSON.stringify({ canonEntryId: ce.id, missingContentId: ce.content_id })
    });
  }

  return findings;
}

// -------------------------------------------------------------
// 5. UNLINKED ARTIFACT SCANNER
// -------------------------------------------------------------
export function scanUnlinked(userId = 'u-demo') {
  const findings = [];
  const rows = db.prepare(`
    SELECT c.id, c.title, c.type, c.category, c.creator, c.image_url, c.created_at
    FROM content c
    WHERE c.id NOT IN (SELECT content_id FROM collection_items)
      AND c.id NOT IN (SELECT content_id FROM trail_steps)
      AND c.id NOT IN (SELECT content_id FROM canon_entries)
    ORDER BY c.created_at DESC
  `).all();

  // Aggregate unlinked count and report individual notable items
  for (const item of rows.slice(0, 50)) { // Top 50 unlinked items
    findings.push({
      id: `unlink-${item.id}`,
      category: 'unlinked',
      severity: 'info',
      content_id: item.id,
      title: `Unlinked Artifact: "${item.title}"`,
      explanation: 'This artifact does not belong to any curated collection, cultural trail, or your personal canon.',
      detection_method: 'Organizational Connectivity Scan',
      evidence: JSON.stringify({
        type: item.type,
        category: item.category,
        creator: item.creator,
        imageUrl: item.image_url,
        addedAt: item.created_at
      })
    });
  }

  return findings;
}

// -------------------------------------------------------------
// 6. PALETTE AUDIT SCANNER
// -------------------------------------------------------------
export function scanPalettes(userId = 'u-demo') {
  const findings = [];
  const rows = db.prepare(`
    SELECT id, title, type, category, image_url, metadata
    FROM content
    WHERE image_url IS NOT NULL AND trim(image_url) != ''
  `).all();

  for (const item of rows) {
    const meta = parseJsonSafe(item.metadata);
    // Check if palette is recorded in metadata
    if (!meta.palette && !meta.colors) {
      findings.push({
        id: `pal-missing-${item.id}`,
        category: 'palette',
        severity: 'info',
        content_id: item.id,
        title: `Unextracted Color Palette for "${item.title}"`,
        explanation: 'Artwork does not have pre-extracted perceptual palette colors, which slows discovery and atmosphere search.',
        detection_method: 'Chromatic Metadata Audit',
        evidence: JSON.stringify({
          imageUrl: item.image_url,
          category: item.category
        })
      });
    }
  }

  return findings;
}

// -------------------------------------------------------------
// UNIFIED SCAN ORCHESTRATOR
// -------------------------------------------------------------
export function runArchiveScan({
  userId = 'u-demo',
  categories = ['duplicates', 'metadata', 'media', 'relationships', 'unlinked', 'palette']
} = {}) {
  const startTime = Date.now();
  const scanId = `scan-${startTime}`;

  const allFindings = [];
  const scanCategories = Array.isArray(categories) && categories.length > 0
    ? categories
    : ['duplicates', 'metadata', 'media', 'relationships', 'unlinked', 'palette'];

  try {
    if (scanCategories.includes('duplicates')) {
      allFindings.push(...scanDuplicates(userId));
    }
    if (scanCategories.includes('metadata')) {
      allFindings.push(...scanMetadata(userId));
    }
    if (scanCategories.includes('media')) {
      allFindings.push(...scanMedia(userId));
    }
    if (scanCategories.includes('relationships')) {
      allFindings.push(...scanRelationships(userId));
    }
    if (scanCategories.includes('unlinked')) {
      allFindings.push(...scanUnlinked(userId));
    }
    if (scanCategories.includes('palette')) {
      allFindings.push(...scanPalettes(userId));
    }
  } catch (err) {
    console.error('Scan error during execution:', err);
    return {
      scanId,
      status: 'failed',
      error: err.message
    };
  }

  const durationMs = Date.now() - startTime;
  const recordsInspected = db.prepare('SELECT COUNT(*) as count FROM content').get()?.count || 0;

  // Counts by severity
  let criticalCount = 0;
  let warningCount = 0;
  let infoCount = 0;

  for (const f of allFindings) {
    if (f.severity === 'critical') criticalCount++;
    else if (f.severity === 'warning') warningCount++;
    else infoCount++;
  }

  // Explicit, explainable Health Score formula:
  // Base 100 points
  // - Critical issues: -5 points each (max -50)
  // - Warning issues: -2 points each (max -30)
  // - Info issues: -0.5 points each (max -10)
  const criticalDeduction = Math.min(50, criticalCount * 5);
  const warningDeduction = Math.min(30, warningCount * 2);
  const infoDeduction = Math.min(10, Math.floor(infoCount * 0.5));
  const healthScore = Math.max(10, 100 - criticalDeduction - warningDeduction - infoDeduction);

  // Persist scan and findings in SQLite transaction
  const tx = db.transaction(() => {
    // 1. Insert scan record
    db.prepare(`
      INSERT INTO archive_scans (
        id, user_id, status, categories, records_inspected, findings_count,
        critical_count, warning_count, info_count, health_score, duration_ms,
        started_at, completed_at
      ) VALUES (?, ?, 'completed', ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `).run(
      scanId,
      userId,
      JSON.stringify(scanCategories),
      recordsInspected,
      allFindings.length,
      criticalCount,
      warningCount,
      infoCount,
      healthScore,
      durationMs
    );

    // 2. Upsert findings, preserving user's previously dismissed or snoozed statuses
    const upsertFinding = db.prepare(`
      INSERT INTO archive_findings (
        id, scan_id, user_id, category, severity, content_id,
        title, explanation, detection_method, evidence, status,
        first_detected_at, latest_scan_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT(id) DO UPDATE SET
        scan_id = excluded.scan_id,
        severity = excluded.severity,
        title = excluded.title,
        explanation = excluded.explanation,
        evidence = excluded.evidence,
        latest_scan_at = CURRENT_TIMESTAMP
        -- Notice: status is NOT overwritten if already dismissed or snoozed!
    `);

    for (const f of allFindings) {
      upsertFinding.run(
        f.id,
        scanId,
        userId,
        f.category,
        f.severity,
        f.content_id || null,
        f.title,
        f.explanation,
        f.detection_method,
        f.evidence
      );
    }
  });

  tx();

  return {
    scanId,
    status: 'completed',
    categories: scanCategories,
    recordsInspected,
    findingsCount: allFindings.length,
    criticalCount,
    warningCount,
    infoCount,
    healthScore,
    durationMs,
    findings: allFindings
  };
}
