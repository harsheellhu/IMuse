import db, { ensureDefaultCanonTiers } from '../server/db.js';

console.log('Seeding Personal Canon data...');

const userId = 'u-demo';
ensureDefaultCanonTiers(userId);

// Tiers:
const TIER_ESSENTIAL = `${userId}-tier-essential`;
const TIER_BELOVED = `${userId}-tier-beloved`;
const TIER_INFLUENTIAL = `${userId}-tier-influential`;
const TIER_ADMIRABLE = `${userId}-tier-admirable`;
const TIER_REFERENCE = `${userId}-tier-reference`;

const entries = [
  {
    id: 'canon-entry-1',
    contentId: 'films-0', // Blade Runner 2049
    tierId: TIER_ESSENTIAL,
    personalRank: 1,
    isFeatured: 1,
    evaluations: [
      { dimension: 'visual_beauty', score: 10, notes: 'Deakins color timing in the Las Vegas dust storm is peerless.' },
      { dimension: 'emotional_impact', score: 9.5, notes: 'The existential melancholy of memory and fabricated identity.' },
      { dimension: 'creative_inspiration', score: 10, notes: 'Directly defined my aesthetic preference for fog and brutalist geometries.' },
      { dimension: 'cultural_significance', score: 9.0, notes: 'A modern high-water mark for contemplative science fiction.' },
      { dimension: 'revisit_value', score: 9.8, notes: 'Each viewing reveals subtle audio design layers.' }
    ],
    reflection: {
      whyItMatters: 'Blade Runner 2049 represents the exact intersection of philosophical science fiction, brutalist architecture, and atmospheric cinematography that forms my aesthetic center.',
      favoriteMoment: 'The silent walk through the irradiated orange ruins of Las Vegas, surrounded by colossal decayed statues.',
      personalAssociation: 'Watched for the first time during a solitary late autumn weekend in 2024; it permanently altered how I see light and rain.',
      creativeInfluence: 'Instilled an obsession with monochromatic atmospheric color washes and ambient analog synthesizer textures.',
      revisitNotes: 'The pacing in the middle act feels even more measured and intentional on repeat viewings.',
      privateQuotes: [
        { quote: 'All the best memories are hers.', source: 'Ana Stelline', pageOrTime: '01:42:15' },
        { quote: 'Dying for the right cause. It is the most human thing we can do.', source: 'Freysa', pageOrTime: '02:08:40' }
      ]
    },
    history: [
      { year: 2024, action: 'inducted', tierId: TIER_ESSENTIAL, metadata: 'Inducted into canon during autumn curation.' }
    ]
  },
  {
    id: 'canon-entry-2',
    contentId: 'books-0', // Dune
    tierId: TIER_ESSENTIAL,
    personalRank: 2,
    isFeatured: 0,
    evaluations: [
      { dimension: 'cultural_significance', score: 10, notes: 'Foundational ecological worldbuilding that reshaped modern speculative fiction.' },
      { dimension: 'creative_inspiration', score: 9.5, notes: 'The interplay between religious mythology, scarcity, and feudal politics.' },
      { dimension: 'revisit_value', score: 9.0, notes: 'Rewardingly layered upon every rereading.' },
      { dimension: 'personal_attachment', score: 9.2, notes: 'The book that made me fall in love with long-form prose worldbuilding.' }
    ],
    reflection: {
      whyItMatters: 'Herbert did not merely write a novel; he created a complete ecological and theological civilization.',
      favoriteMoment: 'Paul Atreides taking his first steps into the deep desert dunes of Arrakis at night.',
      personalAssociation: 'Carried a worn paperback edition through multiple travels across dry country.',
      creativeInfluence: 'Taught me that worldbuilding is most potent when grounded in ecology and linguistic texture.',
      revisitNotes: 'The appendixes on ecology and religion are as compelling as the narrative proper.',
      privateQuotes: [
        { quote: 'I must not fear. Fear is the mind-killer. Fear is the little-death that brings total obliteration.', source: 'Bene Gesserit Litany', pageOrTime: 'Chapter 1' }
      ]
    },
    history: [
      { year: 2024, action: 'inducted', tierId: TIER_BELOVED, metadata: 'First added to Beloved' },
      { year: 2025, action: 'tier_changed', prevTierId: TIER_BELOVED, tierId: TIER_ESSENTIAL, metadata: 'Elevated to Essential after comprehensive reread' }
    ]
  },
  {
    id: 'canon-entry-3',
    contentId: 'music-0', // Dark Side Of The Moon
    tierId: TIER_ESSENTIAL,
    personalRank: 3,
    isFeatured: 0,
    evaluations: [
      { dimension: 'emotional_impact', score: 9.8, notes: 'The transition from Us and Them into Any Colour You Like is transcendent.' },
      { dimension: 'cultural_significance', score: 10, notes: 'The definitive conceptual audio recording of the twentieth century.' },
      { dimension: 'revisit_value', score: 10, notes: 'A ritual listen that never diminishes with familiarity.' }
    ],
    reflection: {
      whyItMatters: 'A seamless philosophical journey through time, mortality, money, and madness, recorded with unmatched sonic precision.',
      favoriteMoment: 'Clare Torry vocal crescendo on The Great Gig in the Sky.',
      personalAssociation: 'First heard on vinyl in a darkened room with analog headphones in late evening.',
      creativeInfluence: 'The concept album structure as an unbroken cinematic tapestry.',
      revisitNotes: 'Listening through open-back headphones reveals subtle heartbeat rhythms across every track transition.',
      privateQuotes: [
        { quote: 'And you run, and you run to catch up with the sun, but it is sinking...', source: 'Roger Waters / Time', pageOrTime: 'Track 4' }
      ]
    },
    history: [
      { year: 2024, action: 'inducted', tierId: TIER_ESSENTIAL, metadata: 'Core musical anchor' }
    ]
  },
  {
    id: 'canon-entry-4',
    contentId: 'places-1', // Kyoto, Japan
    tierId: TIER_BELOVED,
    personalRank: 1,
    isFeatured: 0,
    evaluations: [
      { dimension: 'visual_beauty', score: 10, notes: 'Moss gardens, wooden lattice machiya, and bamboo groves in morning fog.' },
      { dimension: 'emotional_impact', score: 9.0, notes: 'Deep architectural serenity and reverence for transience (mono no aware).' },
      { dimension: 'creative_inspiration', score: 9.7, notes: 'Redefined how I conceive spatial balance, negative space, and natural materials.' }
    ],
    reflection: {
      whyItMatters: 'A living embodiment of architectural patience, where spatial boundaries between interior and landscape dissolve.',
      favoriteMoment: 'Early dawn rain falling on the cedar shingles of a temple garden in Higashiyama.',
      personalAssociation: 'Walking through Gion alleys before sunrise with no map or schedule.',
      creativeInfluence: 'Japanese spatial philosophy (ma) continues to guide my design layouts and interface pacing.',
      revisitNotes: 'The balance between stone paths and gravel raking remains the gold standard of environmental composition.',
      privateQuotes: [
        { quote: 'In praise of shadows; discovering beauty not in the thing itself, but in the patterns of shadows, the light and the darkness.', source: 'Junichiro Tanizaki', pageOrTime: 'p. 46' }
      ]
    },
    history: [
      { year: 2025, action: 'inducted', tierId: TIER_BELOVED, metadata: 'Added following travel memory consolidation.' }
    ]
  },
  {
    id: 'canon-entry-5',
    contentId: 'books-22', // Neuromancer
    tierId: TIER_INFLUENTIAL,
    personalRank: 1,
    isFeatured: 0,
    evaluations: [
      { dimension: 'cultural_significance', score: 10, notes: 'Coined cyberspace and established the poetic visual vernacular of cyberpunk.' },
      { dimension: 'creative_inspiration', score: 10, notes: 'Gibson street-level neon prose is modern poetry.' },
      { dimension: 'visual_beauty', score: 8.8, notes: 'Every sentence evokes vivid techno-noir imagery.' }
    ],
    reflection: {
      whyItMatters: 'Single-handedly invented modern digital aesthetic vocabulary. Gibson prose operates like cut-up cinema.',
      favoriteMoment: 'The opening paragraph: The sky above the port was the color of television, tuned to a dead channel.',
      personalAssociation: 'Read over a week of overnight coding sessions in college.',
      creativeInfluence: 'The collision of high technology and low life inspired my obsession with cybernetic typography.',
      revisitNotes: 'The dial-up analog artifacts age into an even more romantic retro-futurism.',
      privateQuotes: [
        { quote: 'The sky above the port was the color of television, tuned to a dead channel.', source: 'William Gibson', pageOrTime: 'Opening line' }
      ]
    },
    history: [
      { year: 2024, action: 'inducted', tierId: TIER_INFLUENTIAL, metadata: 'Foundational cyberpunk influence' }
    ]
  },
  {
    id: 'canon-entry-6',
    contentId: 'architecture-1', // National Brutalism
    tierId: TIER_REFERENCE,
    personalRank: 1,
    isFeatured: 0,
    evaluations: [
      { dimension: 'visual_beauty', score: 9.3, notes: 'Raw board-marked concrete and dramatic cantilevered masses.' },
      { dimension: 'creative_inspiration', score: 9.6, notes: 'Uncompromising honesty of materials and structural clarity.' },
      { dimension: 'revisit_value', score: 8.7, notes: 'Always returns me to fundamentals of proportion and weight.' }
    ],
    reflection: {
      whyItMatters: 'Brutalist architecture reminds me that true form does not conceal its skeleton or its weight.',
      favoriteMoment: 'The harsh diagonal shadows cast across the concrete waffle slabs at midday.',
      personalAssociation: 'Visiting the Barbican Estate on an overcast morning.',
      creativeInfluence: 'Taught me to respect bold geometry, high contrast, and structural authenticity over decorative flourishes.',
      revisitNotes: 'Board markings in the concrete capture the grain of wood that no longer exists.',
      privateQuotes: [
        { quote: 'Architecture is the learned game, correct and magnificent, of forms assembled in the light.', source: 'Le Corbusier', pageOrTime: 'Vers une architecture' }
      ]
    },
    history: [
      { year: 2025, action: 'inducted', tierId: TIER_REFERENCE, metadata: 'Architectural inspiration cornerstone' }
    ]
  },
  {
    id: 'canon-entry-7',
    contentId: 'films-4', // 2001: A Space Odyssey
    tierId: TIER_ADMIRABLE,
    personalRank: 1,
    isFeatured: 0,
    evaluations: [
      { dimension: 'visual_beauty', score: 10, notes: 'The highest standard of analogue visual effects in cinematic history.' },
      { dimension: 'cultural_significance', score: 10, notes: 'Changed the scope of what cinema could contemplate.' },
      { dimension: 'creative_inspiration', score: 9.2, notes: 'Classical waltz paired with cosmic docking maneuvers.' }
    ],
    reflection: {
      whyItMatters: 'Kubrick total control of pacing, silence, and cosmic scale. Cinema as pure visual meditation.',
      favoriteMoment: 'The silent exterior shot of the Discovery One drifting past Jupiter.',
      personalAssociation: 'First experienced on a 70mm screening print; jaw dropped at the Stargate sequence.',
      creativeInfluence: 'The power of silence and non-expositional visual storytelling.',
      revisitNotes: 'The Hal 9000 shutdown sequence remains heartbreaking in its calm detachment.',
      privateQuotes: [
        { quote: 'Look, Dave, I can see you are really upset about this. I honestly think you ought to sit down calmly, take a stress pill, and think things over.', source: 'HAL 9000', pageOrTime: '01:54:20' }
      ]
    },
    history: [
      { year: 2026, action: 'inducted', tierId: TIER_ADMIRABLE, metadata: 'Inducted in 2026 after 70mm restoration screening.' }
    ]
  }
];

// Insert entries, evaluations, reflections, history
const insertEntry = db.prepare(`
  INSERT OR REPLACE INTO canon_entries (id, user_id, content_id, tier_id, personal_rank, is_featured, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
`);

const insertEval = db.prepare(`
  INSERT OR REPLACE INTO canon_evaluations (id, canon_entry_id, dimension, score, notes, updated_at)
  VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
`);

const insertRefl = db.prepare(`
  INSERT OR REPLACE INTO canon_reflections 
    (id, canon_entry_id, why_it_matters, favorite_moment, personal_association, creative_influence, revisit_notes, private_quotes, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
`);

const insertHistory = db.prepare(`
  INSERT INTO canon_history (id, user_id, canon_entry_id, content_id, action, snapshot_year, previous_tier_id, new_tier_id, metadata, recorded_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const tx = db.transaction(() => {
  for (const item of entries) {
    insertEntry.run(item.id, userId, item.contentId, item.tierId, item.personalRank, item.isFeatured);

    if (item.evaluations) {
      for (let i = 0; i < item.evaluations.length; i++) {
        const ev = item.evaluations[i];
        insertEval.run(`${item.id}-eval-${i}`, item.id, ev.dimension, ev.score, ev.notes);
      }
    }

    if (item.reflection) {
      const r = item.reflection;
      insertRefl.run(
        `${item.id}-refl`,
        item.id,
        r.whyItMatters,
        r.favoriteMoment,
        r.personalAssociation,
        r.creativeInfluence,
        r.revisitNotes,
        JSON.stringify(r.privateQuotes)
      );
    }

    if (item.history) {
      for (let h = 0; h < item.history.length; h++) {
        const hist = item.history[h];
        const dateStr = `${hist.year}-06-15 12:00:00`;
        insertHistory.run(
          `${item.id}-hist-${hist.year}-${h}`,
          userId,
          item.id,
          item.contentId,
          hist.action,
          hist.year,
          hist.prevTierId || null,
          hist.tierId,
          hist.metadata,
          dateStr
        );
      }
    }
  }

  // Pre-seed 2 Top Lists
  const list1Id = `${userId}-list-1`;
  db.prepare(`
    INSERT OR REPLACE INTO canon_lists (id, user_id, title, description, category, sort_mode, created_at)
    VALUES (?, ?, ?, ?, ?, ?, '2025-01-10 10:00:00')
  `).run(list1Id, userId, 'Top Formative Cinema', 'Cinematic works that permanently defined my perspective on art and visual atmosphere.', 'Film', 'manual');

  db.prepare(`
    INSERT OR REPLACE INTO canon_list_items (id, list_id, canon_entry_id, rank_order, note)
    VALUES (?, ?, ?, ?, ?)
  `).run(`${list1Id}-item-1`, list1Id, 'canon-entry-1', 1, 'My absolute visual and thematic beacon.');

  db.prepare(`
    INSERT OR REPLACE INTO canon_list_items (id, list_id, canon_entry_id, rank_order, note)
    VALUES (?, ?, ?, ?, ?)
  `).run(`${list1Id}-item-2`, list1Id, 'canon-entry-7', 2, 'The pinnacle of cosmic spectacle and non-verbal cinema.');

  const list2Id = `${userId}-list-2`;
  db.prepare(`
    INSERT OR REPLACE INTO canon_lists (id, user_id, title, description, category, sort_mode, created_at)
    VALUES (?, ?, ?, ?, ?, ?, '2025-03-20 14:00:00')
  `).run(list2Id, userId, 'Speculative Literature & Worlds', 'The literary universes that established the boundaries of my imagination.', 'Literature', 'manual');

  db.prepare(`
    INSERT OR REPLACE INTO canon_list_items (id, list_id, canon_entry_id, rank_order, note)
    VALUES (?, ?, ?, ?, ?)
  `).run(`${list2Id}-item-1`, list2Id, 'canon-entry-2', 1, 'Ecology and destiny intertwined.');

  db.prepare(`
    INSERT OR REPLACE INTO canon_list_items (id, list_id, canon_entry_id, rank_order, note)
    VALUES (?, ?, ?, ?, ?)
  `).run(`${list2Id}-item-2`, list2Id, 'canon-entry-5', 2, 'The prose that invented cyberspace.');
});

tx();

console.log('Personal Canon seeded successfully with authentic multi-year data!');
