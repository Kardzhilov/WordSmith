import { useState, useEffect, useCallback } from 'react';
import PartyCard from './PartyCardComponents/PartyCard';
import type { PartyCardMember, PersonalCardData } from './PartyCardComponents/PartyCard';
import type { CardOrientation } from './PartyCardComponents/PartyCard';
import { RANK_ORDER, RANK_CONFIGS, type Rank } from './PartyCardComponents/rankConfig';
import styles from './TestPage.module.css';

/** Mock members with SharedStats for card testing. */
const MOCK_MEMBERS: PartyCardMember[] = [
  {
    id: 'chr-001',
    name: 'Aldric Stormweaver',
    joinedAt: '2025-06-10T00:00:00Z',
    linkedStats: {
      version: '1.0',
      lastUpdated: '2026-03-12T10:00:00Z',
      characterId: 'chr-001',
      characterName: 'Aldric Stormweaver',
      species: 'Human',
      level: 8,
      xp: 3200,
      stats: {
        health: { current: 42, max: 55 },
        stamina: { current: 18, max: 30 },
        defence: 12,
        regen: 3,
        speed: 6,
      },
      words: ['Ignite', 'Shield', 'Surge'],
    },
  },
  {
    id: 'chr-002',
    name: 'Kira Duskfang',
    joinedAt: '2025-06-10T00:00:00Z',
    linkedStats: {
      version: '1.0',
      lastUpdated: '2026-03-12T10:00:00Z',
      characterId: 'chr-002',
      characterName: 'Kira Duskfang',
      species: 'Foxkin',
      level: 7,
      xp: 2800,
      stats: {
        health: { current: 35, max: 35 },
        stamina: { current: 25, max: 28 },
        defence: 8,
        regen: 4,
        speed: 9,
      },
      words: ['Shadow', 'Dart', 'Veil'],
    },
  },
  {
    id: 'chr-003',
    name: 'Thorul Ironbark',
    joinedAt: '2025-07-22T00:00:00Z',
    linkedStats: {
      version: '1.0',
      lastUpdated: '2026-03-12T10:00:00Z',
      characterId: 'chr-003',
      characterName: 'Thorul Ironbark',
      species: 'Treant',
      level: 9,
      xp: 4100,
      stats: {
        health: { current: 70, max: 80 },
        stamina: { current: 12, max: 20 },
        defence: 18,
        regen: 6,
        speed: 3,
      },
      words: ['Root', 'Mend', 'Fortify'],
    },
  },
  {
    id: 'chr-004',
    name: 'Seraphina Lumis',
    joinedAt: '2025-09-05T00:00:00Z',
    linkedStats: {
      version: '1.0',
      lastUpdated: '2026-03-12T10:00:00Z',
      characterId: 'chr-004',
      characterName: 'Seraphina Lumis',
      species: 'Elfkin',
      level: 6,
      xp: 2100,
      stats: {
        health: { current: 28, max: 30 },
        stamina: { current: 20, max: 22 },
        defence: 7,
        regen: 5,
        speed: 7,
      },
      words: ['Radiance', 'Whisper', 'Bind'],
    },
  },
];

/** Mock personal character card for the back face */
const MOCK_PERSONAL: PersonalCardData = {
  name: 'Aldric Stormweaver',
  species: 'Human',
  level: 8,
  health: { current: 42, max: 55 },
  stamina: { current: 18, max: 30 },
  defence: 12,
  regen: 3,
  speed: 6,
  wordsKnown: ['Ignite', 'Shield', 'Surge', 'Mend'],
  credits: 2450,
  channelingStone: 'Red',
  learnedSkills: ['Second Wind', 'Arcane Focus'],
};

const STONE_OPTIONS = ['None', 'White', 'Pink', 'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Violet', 'Black'] as const;

/**
 * Dev-only test page for the holographic PartyCard component.
 *
 * Renders a rank selector bar (F–S) and displays the PartyCard
 * with the selected rank tier applied. Uses mock data so there is
 * no dependency on authentication or character state.
 *
 * Only accessible when running on localhost.
 */
const TestPage = () => {
  const [rank, setRank] = useState<Rank>('F');
  const [orientOverride, setOrientOverride] = useState<CardOrientation | 'auto'>('auto');
  const [isFlipped, setIsFlipped] = useState(false);
  const [flipSpeed, setFlipSpeed] = useState(1.25);
  const [stoneColor, setStoneColor] = useState(MOCK_PERSONAL.channelingStone);

  /** Detect screen orientation for auto mode */
  const getScreenOrientation = useCallback((): CardOrientation => {
    return window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
  }, []);

  const [screenOrient, setScreenOrient] = useState<CardOrientation>(getScreenOrientation);

  useEffect(() => {
    const handleResize = () => setScreenOrient(getScreenOrientation());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [getScreenOrientation]);

  const orientation: CardOrientation = orientOverride === 'auto' ? screenOrient : orientOverride;

  const cycleOrientation = () => {
    const order: Array<CardOrientation | 'auto'> = ['auto', 'portrait', 'landscape'];
    const idx = order.indexOf(orientOverride);
    setOrientOverride(order[(idx + 1) % order.length]);
  };

  const orientLabel = orientOverride === 'auto'
    ? `Auto (${screenOrient})`
    : orientOverride === 'portrait' ? 'Portrait' : 'Landscape';

  return (
    <div className={styles.testPageWrapper}>
      {/* Rank selector bar */}
      <div className={styles.rankBar}>
        {RANK_ORDER.map((r) => (
          <button
            key={r}
            className={`${styles.rankBtn}${r === rank ? ` ${styles.rankBtnActive}` : ''}`}
            onClick={() => setRank(r)}
            title={RANK_CONFIGS[r].label}
            aria-label={RANK_CONFIGS[r].label}
            aria-pressed={r === rank}
          >
            {r}
          </button>
        ))}
        <span className={styles.rankLabel}>{RANK_CONFIGS[rank].label}</span>
        <span className={styles.separator} />
        <button
          className={styles.orientBtn}
          onClick={cycleOrientation}
          aria-label={`Card orientation: ${orientLabel}`}
          title={`Orientation: ${orientLabel}`}
        >
          {orientOverride === 'auto' ? '⟳' : orientation === 'portrait' ? '▯' : '▭'}
          <span className={styles.orientLabel}>{orientLabel}</span>
        </button>
        <button
          className={styles.orientBtn}
          onClick={() => setIsFlipped((f) => !f)}
          aria-label={isFlipped ? 'Show card front' : 'Show card back'}
          title={isFlipped ? 'Show front' : 'Flip card'}
        >
          ↻
          <span className={styles.orientLabel}>{isFlipped ? 'Back' : 'Front'}</span>
        </button>
      </div>

      {/* Card display area */}
      <div className={styles.cardStage}>
        <PartyCard
          name="Storm Wardens"
          rank={rank}
          credits={2450}
          members={MOCK_MEMBERS}
          questsCompleted={14}
          createdAt="2025-06-10T00:00:00Z"
          description="Sworn to protect the frontier from the encroaching storm beasts of the Shattered Peaks."
          createdBy="Aldric Stormweaver"
          rankProgress={7}
          orientation={orientation}
          isFlipped={isFlipped}
          onFlip={() => setIsFlipped((f) => !f)}
          flipSpeed={flipSpeed}
          personalCard={{ ...MOCK_PERSONAL, channelingStone: stoneColor }}
        />
      </div>

      {/* Info */}
      <div className={styles.infoBar}>
        <span className={styles.badge}>Dev Only</span>
        <span className={styles.infoText}>
          Holographic Party Card — mouse over the card to see tilt &amp; glare effects. Higher ranks = more effects.
        </span>
        <label className={styles.sliderGroup}>
          <span className={styles.sliderLabel}>Flip: {flipSpeed.toFixed(2)}s</span>
          <input
            type="range"
            min="0.1"
            max="2"
            step="0.05"
            value={flipSpeed}
            onChange={(e) => setFlipSpeed(parseFloat(e.target.value))}
            className={styles.slider}
            disabled
          />
        </label>
        <label className={styles.sliderGroup}>
          <span className={styles.sliderLabel}>Gem:</span>
          <select
            value={stoneColor}
            onChange={(e) => setStoneColor(e.target.value)}
            className={styles.gemSelect}
          >
            {STONE_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
};

export default TestPage;
