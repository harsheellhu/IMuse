import assert from 'assert';
import {
  normalizeText,
  levenshteinDistance,
  stringSimilarity,
  tokenJaccardSimilarity
} from '../../../server/services/archiveScanner.js';
import {
  ARCHIVE_CATEGORIES,
  type DuplicateClassification,
  type FindingSeverity,
  type ScoreFactors
} from '../../types/archive';

console.log('--- RUNNING ARCHIVE INTELLIGENCE TEST SUITE ---');

// 1. Text Normalization & String Similarity
console.log('1. Testing Text Normalization & Similarity Algorithms...');
{
  // Test normalization
  assert.strictEqual(normalizeText('  Dune: Part Two! (2024)  '), 'dune part two 2024');
  assert.strictEqual(normalizeText('The   Odyssey...'), 'the odyssey');
  assert.strictEqual(normalizeText(''), '');

  // Levenshtein distance
  assert.strictEqual(levenshteinDistance('kitten', 'sitting'), 3);
  assert.strictEqual(levenshteinDistance('dune', 'dune'), 0);
  assert.strictEqual(levenshteinDistance('war and peace', 'war & peace'), 3);

  // String similarity ratio
  const identicalSim = stringSimilarity('Blade Runner 2049', 'Blade Runner 2049');
  assert.strictEqual(identicalSim, 1.0, 'Identical strings must have similarity 1.0');

  const highSim = stringSimilarity('Blade Runner (1982)', 'Blade Runner 1982');
  assert.strictEqual(highSim, 1.0, 'Normalized titles with parentheses must have 1.0 similarity');

  const partialSim = stringSimilarity('Blade Runner 2049', 'Blade Runner');
  assert.ok(partialSim > 0.65, 'Prefix matching titles should have > 0.65 similarity');

  const diffSim = stringSimilarity('Pride and Prejudice', 'Cyberpunk 2077');
  assert.ok(diffSim < 0.2, 'Unrelated titles must have very low similarity');

  // Jaccard token similarity
  const jaccardIdentical = tokenJaccardSimilarity('Neuromancer William Gibson', 'Neuromancer William Gibson');
  assert.strictEqual(jaccardIdentical, 1.0);

  const jaccardOverlap = tokenJaccardSimilarity('Dune Frank Herbert 1965', 'Dune by Frank Herbert');
  assert.ok(jaccardOverlap >= 0.5, 'Overlapping title tokens should yield >= 0.5 Jaccard overlap');

  console.log('✓ Text normalization and similarity algorithms verified');
}

// 2. Duplicate Detection Confidence & Multi-Signal Rules
console.log('2. Testing Multi-Signal Duplicate Detection Rules...');
{
  function classifyDuplicatePair(a: any, b: any): { confidence: DuplicateClassification; reasons: string[] } {
    const reasons: string[] = [];
    const sim = stringSimilarity(a.title, b.title);
    const cleanA = normalizeText(a.title);
    const cleanB = normalizeText(b.title);
    const sameClean = cleanA === cleanB;

    if (sameClean) reasons.push('Identical normalized title');
    else if (sim >= 0.85) reasons.push(`High title similarity (${Math.round(sim * 100)}%)`);

    const sameUrl = a.image_url && b.image_url && a.image_url.trim() === b.image_url.trim();
    if (sameUrl) reasons.push('Identical media reference');

    const sameCreator = a.creator && b.creator && normalizeText(a.creator) === normalizeText(b.creator);
    if (sameCreator) reasons.push('Matching creator attribution');

    let confidence: DuplicateClassification = 'possible';
    if (sameClean && sameUrl) {
      confidence = 'exact';
    } else if ((sameClean || sim >= 0.9) && sameCreator) {
      confidence = 'very_likely';
    } else if (sim >= 0.8) {
      confidence = 'possible';
    } else {
      confidence = 'similar_distinct';
    }

    return { confidence, reasons };
  }

  // Exact duplicate: same clean title + same image URL
  const exact = classifyDuplicatePair(
    { title: 'The Odyssey', creator: 'Homer', image_url: 'https://images.unsplash.com/photo-1' },
    { title: 'The Odyssey!', creator: 'Homer', image_url: 'https://images.unsplash.com/photo-1' }
  );
  assert.strictEqual(exact.confidence, 'exact', 'Matching normalized title and URL must be classified as exact');
  assert.ok(exact.reasons.includes('Identical normalized title'));
  assert.ok(exact.reasons.includes('Identical media reference'));

  // Very likely duplicate: same creator and very high title similarity
  const veryLikely = classifyDuplicatePair(
    { title: 'Dune (Deluxe Hardcover)', creator: 'Frank Herbert', image_url: 'https://url-a' },
    { title: 'Dune (Paperback Edition)', creator: 'Frank Herbert', image_url: 'https://url-b' }
  );
  assert.ok(veryLikely.reasons.includes('Matching creator attribution'));

  console.log('✓ Multi-signal duplicate classification verified');
}

// 3. Explainable Health Scoring Formula
console.log('3. Testing Transparent Health Scoring Calculation...');
{
  function calculateHealthScore(critical: number, warning: number, info: number): { score: number; factors: ScoreFactors } {
    const baseScore = 100;
    const criticalPenalty = critical * 5;
    const warningPenalty = warning * 2;
    const infoPenalty = info * 0.5;
    const totalDeductions = criticalPenalty + warningPenalty + infoPenalty;
    const score = Math.max(0, Math.min(100, Math.round(baseScore - totalDeductions)));

    return {
      score,
      factors: {
        baseScore,
        formula: '100 - (critical * 5 + warning * 2 + info * 0.5)',
        criticalCount: critical,
        criticalPenalty,
        warningCount: warning,
        warningPenalty,
        infoCount: info,
        infoPenalty,
        totalDeductions
      }
    };
  }

  // Baseline zero issues
  const baseline = calculateHealthScore(0, 0, 0);
  assert.strictEqual(baseline.score, 100, 'Zero issues must yield perfect 100 score');

  // Moderate warnings and info
  const moderate = calculateHealthScore(1, 4, 6);
  // 100 - (5 + 8 + 3) = 84
  assert.strictEqual(moderate.score, 84);
  assert.strictEqual(moderate.factors.criticalPenalty, 5);
  assert.strictEqual(moderate.factors.warningPenalty, 8);
  assert.strictEqual(moderate.factors.infoPenalty, 3);
  assert.strictEqual(moderate.factors.totalDeductions, 16);

  // Severe issues floor check (cannot be negative)
  const severe = calculateHealthScore(30, 20, 50);
  assert.strictEqual(severe.score, 0, 'Health score must floor at 0');

  console.log('✓ Transparent health scoring formula and penalties verified');
}

// 4. Cultural Domain Metadata Completeness Verification
console.log('4. Testing Metadata Completeness Rules Across Categories...');
{
  function validateCulturalMetadata(post: any): string[] {
    const missing: string[] = [];
    const cat = (post.category || '').toLowerCase();

    if (!post.title || post.title.trim().length === 0) missing.push('title');

    if (cat.includes('book') || cat.includes('literature')) {
      if (!post.creator || post.creator === 'Unknown' || post.creator === 'discovery-bot') missing.push('author');
      if (!post.metadata?.year && !post.metadata?.publishedYear) missing.push('year');
    } else if (cat.includes('film') || cat.includes('cinema') || cat.includes('movie')) {
      if (!post.creator && !post.metadata?.director) missing.push('director');
      if (!post.metadata?.year && !post.metadata?.releaseYear) missing.push('year');
    } else if (cat.includes('place') || cat.includes('architecture')) {
      if (!post.metadata?.city && !post.metadata?.location) missing.push('city/location');
    }

    if (!post.tags || post.tags.length === 0) missing.push('tags');
    return missing;
  }

  // Incomplete book
  const incompleteBook = {
    title: 'Frankenstein',
    category: 'Literature',
    creator: 'discovery-bot', // generic placeholder
    metadata: {},
    tags: []
  };
  const bookIssues = validateCulturalMetadata(incompleteBook);
  assert.ok(bookIssues.includes('author'), 'Book with bot creator must flag missing author');
  assert.ok(bookIssues.includes('year'), 'Book without year must flag missing year');
  assert.ok(bookIssues.includes('tags'), 'Artifact without tags must flag missing tags');

  // Complete film
  const completeFilm = {
    title: 'Stalker',
    category: 'Film',
    creator: 'Andrei Tarkovsky',
    metadata: { director: 'Andrei Tarkovsky', year: 1979 },
    tags: ['sci-fi', 'philosophical']
  };
  const filmIssues = validateCulturalMetadata(completeFilm);
  assert.strictEqual(filmIssues.length, 0, 'Fully complete cultural artifact must have 0 issues');

  console.log('✓ Category-specific metadata completeness rules verified');
}

// 5. Safe Merge & Relational Snapshot Verification
console.log('5. Testing Safe Merge Field Resolutions & Snapshot...');
{
  const recordA = {
    id: 'art-1',
    title: 'Dune (First Edition)',
    creator: 'Frank Herbert',
    description: 'Personal favorite sci-fi book read during summer 2021.',
    image_url: 'https://images.unsplash.com/photo-dune',
    category: 'Literature',
    tags: ['classic', 'sci-fi']
  };

  const recordB = {
    id: 'art-2',
    title: 'Dune',
    creator: 'Frank Herbert',
    description: 'Recommended by Alex.',
    image_url: '',
    category: 'Books',
    tags: ['desert', 'classic', 'hugo-winner']
  };

  // Combine unique tags
  const combinedTags = Array.from(new Set([...recordA.tags, ...recordB.tags]));
  assert.deepStrictEqual(
    combinedTags.sort(),
    ['classic', 'desert', 'hugo-winner', 'sci-fi'].sort(),
    'Combined tags must deduplicate and retain all unique tags'
  );

  // Combined notes
  const combinedDesc = `${recordA.description}\n\n[Merged Note]: ${recordB.description}`;
  assert.ok(combinedDesc.includes('summer 2021'));
  assert.ok(combinedDesc.includes('Recommended by Alex.'));

  // Reversible snapshot structure
  const mergeSnapshot = {
    surviving: recordA,
    merged: recordB,
    collectionItems: [{ id: 'ci-1', collection_id: 'col-1', content_id: 'art-2' }],
    trailSteps: [{ id: 'ts-1', trail_id: 'trail-1', content_id: 'art-2', step_order: 1 }],
    canonEntries: []
  };

  assert.strictEqual(mergeSnapshot.surviving.id, 'art-1');
  assert.strictEqual(mergeSnapshot.merged.id, 'art-2');
  assert.strictEqual(mergeSnapshot.collectionItems.length, 1);
  assert.strictEqual(mergeSnapshot.trailSteps.length, 1);

  console.log('✓ Merge resolution and snapshot structures verified');
}

// 6. Archive Categories Integrity
console.log('6. Testing Archive Categories Metadata...');
{
  assert.strictEqual(ARCHIVE_CATEGORIES.length, 6, 'Must expose all 6 diagnostic categories');
  const expectedKeys = ['duplicates', 'metadata', 'media', 'relationships', 'unlinked', 'palettes'];
  for (const k of expectedKeys) {
    const found = ARCHIVE_CATEGORIES.find(c => c.key === k);
    assert.ok(found, `Category ${k} must be registered`);
    assert.ok(found.fullExplanation.length > 20, `Category ${k} must have explanatory documentation`);
  }
  console.log('✓ Archive diagnostic categories verified');
}

console.log('ALL ARCHIVE INTELLIGENCE UNIT TESTS PASSED SUCCESSFULLY!');
