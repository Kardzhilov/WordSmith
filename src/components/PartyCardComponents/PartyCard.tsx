import { useCardTilt } from '../../hooks/useCardTilt';
import { type Rank, RANK_CONFIGS } from './rankConfig';
import type { PartyMember } from '../../types/Party';
import type { SharedStats } from '../../types/SharedStats';
import styles from './PartyCard.module.css';

/** Extended member with optional linked stats for display */
export interface PartyCardMember extends PartyMember {
  linkedStats?: SharedStats | null;
}

export type CardOrientation = 'portrait' | 'landscape';

/** Data for the personal character card shown on the back face */
export interface PersonalCardData {
  name: string;
  species: string;
  level: number;
  health: { current: number; max: number };
  stamina: { current: number; max: number };
  defence: number;
  regen: number;
  speed: number;
  wordsKnown: string[];
  credits: number;
  channelingStone: string;
}

export interface PartyCardProps {
  name: string;
  rank: Rank;
  credits: number;
  members: PartyCardMember[];
  questsCompleted: number;
  createdAt: string;
  orientation?: CardOrientation;
  isFlipped?: boolean;
  onFlip?: () => void;
  flipSpeed?: number;
  gyroScale?: number;
  personalCard?: PersonalCardData;
}

const PartyCard = ({
  name,
  rank,
  credits,
  members,
  questsCompleted,
  createdAt,
  orientation = 'portrait',
  isFlipped = false,
  onFlip,
  flipSpeed,
  gyroScale,
  personalCard,
}: PartyCardProps) => {
  const config = RANK_CONFIGS[rank];

  const { ref, handlers } = useCardTilt({
    maxTilt: config.maxTilt,
    glare: config.hasGlare,
    intensity: config.intensity,
    ...(gyroScale != null ? { gyroScale } : {}),
  });

  const totalLevel = members.reduce((sum, m) => {
    const level = m.linkedStats?.level ?? 1;
    return sum + level;
  }, 0);

  const rankClass = styles[`rank${rank}` as keyof typeof styles] ?? '';
  const showRainbow = config.hasRainbow;
  const isLandscape = orientation === 'landscape';
  const orientClass = isLandscape ? styles.landscape : '';
  const flipClass = isFlipped ? styles.flipped : '';

  const createdDate = new Date(createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
  });

  const handleClick = () => {
    if (onFlip) onFlip();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && onFlip) {
      e.preventDefault();
      onFlip();
    }
  };

  return (
    <div
      className={`${styles.cardWrapper} ${orientClass}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role={onFlip ? 'button' : undefined}
      tabIndex={onFlip ? 0 : undefined}
      aria-label={onFlip ? `${name} party card, ${config.label}. Click to flip.` : undefined}
      {...handlers}
    >
      <div
        className={`${styles.cardFlipper} ${flipClass}`}
        style={flipSpeed != null ? { '--flip-duration': `${flipSpeed}s` } as React.CSSProperties : undefined}
      >
        <div
          ref={ref}
          className={`${styles.card} ${rankClass} ${orientClass}`}
          style={{
            color: config.badgeText,
          }}
        >
        {/* Rainbow border (S rank only) */}
        <div className={showRainbow ? styles.rainbowBorder : styles.rainbowBorderHidden} />

        {/* ═══ FRONT FACE ═══ */}
        <div
          className={`${styles.cardFace} ${styles.cardFront} ${orientClass}`}
          style={{ '--card-bg': config.bgGradient } as React.CSSProperties}
        >
          {/* Header */}
          <div className={styles.cardHeader}>
            <span className={styles.partyName} style={{ color: config.badgeText }}>
              {name}
            </span>
            <div
              className={styles.rankBadge}
              style={{ background: config.badgeBg, color: config.badgeText }}
              aria-label={config.label}
            >
              {rank}
            </div>
          </div>

          {/* Flavor text */}
          <div className={styles.rankFlavor} style={{ color: config.textAccent }}>
            {config.flavor}
          </div>

          <hr className={styles.divider} style={{ backgroundColor: config.accent }} />

          {/* Stats grid */}
          <div className={styles.statsGrid}>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Members</span>
              <span className={styles.statValue} style={{ color: config.textAccent }}>
                {members.length}
              </span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Total Level</span>
              <span className={styles.statValue} style={{ color: config.textAccent }}>
                {totalLevel}
              </span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Credits</span>
              <span className={styles.statValue} style={{ color: config.textAccent }}>
                {credits.toLocaleString()}
              </span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Quests Done</span>
              <span className={styles.statValue} style={{ color: config.textAccent }}>
                {questsCompleted}
              </span>
            </div>
          </div>

          <hr className={styles.divider} style={{ backgroundColor: config.accent }} />

          {/* Members */}
          <div className={styles.membersSection}>
            <div className={styles.membersTitle} style={{ color: config.textAccent }}>
              Party Members
            </div>
            <div className={styles.membersList}>
              {members.map((member) => {
                const stats = member.linkedStats;
                const healthPct = stats
                  ? (stats.stats.health.current / stats.stats.health.max) * 100
                  : 100;
                const staminaPct = stats
                  ? (stats.stats.stamina.current / stats.stats.stamina.max) * 100
                  : 100;
                const initial = member.name.charAt(0).toUpperCase();
                const species = stats?.species ?? '???';
                const level = stats?.level ?? '?';

                return (
                  <div key={member.id} className={styles.memberRow}>
                    <div
                      className={styles.memberAvatar}
                      style={{ borderColor: config.accent }}
                    >
                      {initial}
                    </div>
                    <div className={styles.memberInfo}>
                      <div className={styles.memberName}>{member.name}</div>
                      <div className={styles.memberMeta}>
                        {species} · Lv {level}
                      </div>
                    </div>
                    <div className={styles.memberBars}>
                      <div className={styles.barTrack}>
                        <div
                          className={styles.barFillHealth}
                          style={{ width: `${healthPct}%` }}
                        />
                      </div>
                      <div className={styles.barTrack}>
                        <div
                          className={styles.barFillStamina}
                          style={{ width: `${staminaPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer */}
          <div className={styles.cardFooter}>
            <span>{createdDate}</span>
            <span className={styles.guildInsignia}>Adventurers Guild</span>
          </div>
        </div>

        {/* ═══ BACK FACE — Personal Character Card ═══ */}
        <div
          className={`${styles.cardFace} ${styles.cardBack} ${orientClass}`}
          style={{ '--card-bg': config.bgGradient } as React.CSSProperties}
        >
          {personalCard ? (
            <>
              {/* Header */}
              <div className={styles.backHeader}>
                <div
                  className={styles.memberAvatar}
                  style={{ borderColor: config.accent }}
                >
                  {personalCard.name.charAt(0).toUpperCase()}
                </div>
                <div className={styles.memberInfo}>
                  <div className={styles.backTitle} style={{ color: config.badgeText }}>
                    {personalCard.name}
                  </div>
                  <div className={styles.memberMeta}>
                    {personalCard.species} · Lv {personalCard.level}
                  </div>
                </div>
                <div
                  className={styles.rankBadge}
                  style={{ background: config.badgeBg, color: config.badgeText }}
                >
                  {rank}
                </div>
              </div>

              <hr className={styles.divider} style={{ backgroundColor: config.accent }} />

              {/* Stats */}
              <div className={styles.backStatsGrid}>
                <div className={styles.backStatItem}>
                  <span className={styles.backStatLabel}>Health</span>
                  <span className={styles.backStatValue} style={{ color: '#4caf50' }}>
                    {personalCard.health.current}/{personalCard.health.max}
                  </span>
                </div>
                <div className={styles.backStatItem}>
                  <span className={styles.backStatLabel}>Stamina</span>
                  <span className={styles.backStatValue} style={{ color: '#2196f3' }}>
                    {personalCard.stamina.current}/{personalCard.stamina.max}
                  </span>
                </div>
                <div className={styles.backStatItem}>
                  <span className={styles.backStatLabel}>Defence</span>
                  <span className={styles.backStatValue} style={{ color: config.textAccent }}>
                    {personalCard.defence}
                  </span>
                </div>
                <div className={styles.backStatItem}>
                  <span className={styles.backStatLabel}>Regen</span>
                  <span className={styles.backStatValue} style={{ color: config.textAccent }}>
                    {personalCard.regen}
                  </span>
                </div>
                <div className={styles.backStatItem}>
                  <span className={styles.backStatLabel}>Speed</span>
                  <span className={styles.backStatValue} style={{ color: config.textAccent }}>
                    {personalCard.speed}
                  </span>
                </div>
                <div className={styles.backStatItem}>
                  <span className={styles.backStatLabel}>Credits</span>
                  <span className={styles.backStatValue} style={{ color: config.textAccent }}>
                    {personalCard.credits.toLocaleString()}
                  </span>
                </div>
              </div>

              <hr className={styles.divider} style={{ backgroundColor: config.accent }} />

              {/* Words Known */}
              <div className={styles.backWordsSection}>
                <span className={styles.backSectionLabel} style={{ color: config.textAccent }}>
                  Words Known
                </span>
                <div className={styles.backWords}>
                  {personalCard.wordsKnown.map((word) => (
                    <span
                      key={word}
                      className={styles.wordChip}
                      style={{ borderColor: config.accent, color: config.textAccent }}
                    >
                      {word}
                    </span>
                  ))}
                </div>
              </div>

              {/* Channeling Stone */}
              <div className={styles.backStoneRow}>
                <span className={styles.backSectionLabel} style={{ color: config.textAccent }}>
                  Channeling Stone
                </span>
                <span className={styles.backStoneValue} style={{ color: config.textAccent }}>
                  {personalCard.channelingStone}
                </span>
              </div>

              {/* Spacer */}
              <div className={styles.backSpacer} />

              {/* MRP Zone */}
              <div className={styles.mrpZone}>
                <div className={styles.mrpLine}>
                  P𖼈𖼽{personalCard.name.toUpperCase().replace(/\s/g, '𖼈𖼽').padEnd(30, '𖼈𖼽').slice(0, 30)}
                </div>
                <div className={styles.mrpLine}>
                  {personalCard.species.toUpperCase().slice(0, 3)}𖼈𖼽LV{String(personalCard.level).padStart(3, '0')}𖼈𖼽HP{String(personalCard.health.max).padStart(4, '0')}𖼈𖼽DEF{String(personalCard.defence).padStart(3, '0')}𖼈𖼽SPD{String(personalCard.speed).padStart(3, '0')}𖼈𖼽
                </div>
              </div>
            </>
          ) : (
            <>
              <div className={styles.backHeader}>
                <div
                  className={styles.rankBadge}
                  style={{ background: config.badgeBg, color: config.badgeText }}
                >
                  {rank}
                </div>
                <span className={styles.backTitle} style={{ color: config.badgeText }}>
                  No Character Data
                </span>
              </div>
              <div className={styles.cardFooter}>
                <span className={styles.guildInsignia}>Adventurers Guild</span>
              </div>
            </>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};

export default PartyCard;
