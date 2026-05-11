import { useCardTilt } from '../../hooks/useCardTilt';
import { useState, useEffect } from 'react';
import { type Rank, RANK_CONFIGS, RANK_ORDER } from './rankConfig';
import type { PartyMember } from '../../types/Party';
import type { SharedStats } from '../../types/SharedStats';
import { getImageBlobUrl } from '../../services/driveService';
import GemIcon from './GemIcon';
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
  learnedSkills?: string[];
  portraitFileId?: string;
}

/** Map stone color → CSS color value */
const STONE_COLORS: Record<string, string> = {
  None: '#888888',
  White: '#e8e8e8',
  Pink: '#f48fb1',
  Red: '#ef5350',
  Orange: '#ff9800',
  Yellow: '#ffeb3b',
  Green: '#66bb6a',
  Blue: '#42a5f5',
  Violet: '#ab47bc',
  Black: '#1a1a1a',
};

/** Stones whose label text needs a dark outline for contrast */
const LIGHT_STONES = new Set(['White', 'Yellow', 'Pink']);
function stoneLabelStyle(stone: string, color: string): React.CSSProperties {
  const dark = LIGHT_STONES.has(stone);
  const outline = dark ? '#000' : '#fff';
  return {
    color,
    textShadow: `0 0 1px ${outline}, 0 0 1px ${outline}, 0 0 2px ${outline}, 0 1px 1px ${outline}, 0 -1px 1px ${outline}, 1px 0 1px ${outline}, -1px 0 1px ${outline}, 1px 1px 1px ${outline}, -1px -1px 1px ${outline}, 1px -1px 1px ${outline}, -1px 1px 1px ${outline}`,
    paintOrder: 'stroke fill',
  };
}

/** Stone tier: 1 = low (None–Red), 2 = mid (Orange–Green), 3 = high (Blue–Black) */
function getGemTier(stone: string): 1 | 2 | 3 {
  if (['Blue', 'Violet', 'Black'].includes(stone)) return 3;
  if (['Orange', 'Yellow', 'Green'].includes(stone)) return 2;
  return 1;
}

/** Pad/truncate using Array.from to safely handle multi-byte Unicode like 𖼈𖼽 */
function mrpPad(str: string, len: number, fill: string): string {
  const chars = Array.from(str);
  if (chars.length >= len) return chars.slice(0, len).join('');
  const fillChars = Array.from(fill);
  while (chars.length < len) {
    for (const fc of fillChars) {
      if (chars.length >= len) break;
      chars.push(fc);
    }
  }
  return chars.join('');
}

export interface PartyCardProps {
  name: string;
  rank: Rank;
  credits: number;
  members: PartyCardMember[];
  questsCompleted: number;
  createdAt: string;
  description?: string;
  createdBy?: string;
  rankProgress?: number;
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
  description,
  createdBy,
  rankProgress = 0,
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

  const [portraitUrl, setPortraitUrl] = useState<string | null>(null);
  useEffect(() => {
    const fileId = personalCard?.portraitFileId;
    if (!fileId) {
      setPortraitUrl(null);
      return;
    }
    let cancelled = false;
    getImageBlobUrl(fileId).then((url) => {
      if (!cancelled) setPortraitUrl(url);
    }).catch(() => {
      if (!cancelled) setPortraitUrl(null);
    });
    return () => {
      cancelled = true;
    };
  }, [personalCard?.portraitFileId]);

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

          {/* Description + Creator */}
          {description ? (
            <div className={styles.partyDescription}>{description}</div>
          ) : (
            <div className={styles.rankFlavor} style={{ color: config.textAccent }}>
              {config.flavor}
            </div>
          )}
          {/* Rank Progress */}
          {rank !== 'S' && (
            <div className={styles.progressSection}>
              <div className={styles.progressHeader}>
                <span className={styles.progressLabel}>Progression Points</span>
                <span className={styles.progressValue} style={{ color: config.textAccent }}>
                  {Math.min(rankProgress, 10)}/10
                </span>
              </div>
              <div className={styles.progressTrack}>
                <div
                  className={styles.progressFill}
                  style={{
                    width: `${Math.min(rankProgress / 10, 1) * 100}%`,
                    backgroundColor: config.accent,
                  }}
                />
              </div>
              <div className={styles.progressHint}>
                {rankProgress >= 10
                  ? `Ready for ${RANK_ORDER[RANK_ORDER.indexOf(rank) + 1]} rank trial`
                  : `${10 - rankProgress} more ${10 - rankProgress === 1 ? 'point' : 'points'} until rank-up trial`}
              </div>
            </div>
          )}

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
          <div
            className={styles.membersSection}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
          >
            <div className={styles.membersTitle} style={{ color: config.textAccent }}>
              Party Members
            </div>
            <div className={styles.membersList}>
              {members.map((member) => {
                const stats = member.linkedStats;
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
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer */}
          <div className={styles.cardFooter}>
            <span>{createdBy ? `Founded by ${createdBy}` : createdDate}</span>
            <span className={styles.guildInsignia}>Adventurers Guild</span>
          </div>
        </div>

        {/* ═══ BACK FACE — Personal Character Card ═══ */}
        <div
          className={`${styles.cardFace} ${styles.cardBack} ${orientClass}`}
          style={{ '--card-bg': config.bgGradient } as React.CSSProperties}
        >
          {personalCard ? (() => {
              const gemTier = getGemTier(personalCard.channelingStone);
              const gemColor = STONE_COLORS[personalCard.channelingStone] ?? '#888';
              const nameMrp = personalCard.name.toUpperCase().replace(/\s/g, '𖼈𖼽');
              const mrpLine1 = mrpPad(`P𖼈𖼽${nameMrp}`, 34, '𖼈𖼽');
              const mrpLine2 = `${personalCard.species.toUpperCase().slice(0, 3)}𖼈𖼽LV${String(personalCard.level).padStart(3, '0')}𖼈𖼽HP${String(personalCard.health.max).padStart(4, '0')}𖼈𖼽DEF${String(personalCard.defence).padStart(3, '0')}𖼈𖼽SPD${String(personalCard.speed).padStart(3, '0')}𖼈𖼽`;

              return (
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
                    <div className={styles.backStoneGroup}>
                      <GemIcon
                        tier={gemTier}
                        color={gemColor}
                        size={32}
                      />
                      <span className={styles.backStoneLabel} style={stoneLabelStyle(personalCard.channelingStone, gemColor)}>
                        {personalCard.channelingStone}
                      </span>
                    </div>
                    <div
                      className={styles.rankBadge}
                      style={{ background: config.badgeBg, color: config.badgeText }}
                    >
                      {rank}
                    </div>
                  </div>

                  {/* Portrait + Stats row */}
                  <div className={portraitUrl ? styles.statsRow : undefined}>
                    {portraitUrl && (
                      <div className={styles.portraitFrame}>
                        <div
                          className={styles.portraitImage}
                          style={{ backgroundImage: `url(${portraitUrl})` }}
                        />
                      </div>
                    )}

                    {/* Stats */}
                    <div className={`${styles.backStatsGrid} ${portraitUrl ? styles.backStatsGridCompact : ''}`}>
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
                  </div>

                  <hr className={styles.divider} style={{ backgroundColor: config.accent }} />

                  {/* Learned Skills */}
                  {personalCard.learnedSkills && personalCard.learnedSkills.length > 0 && (
                    <div className={styles.backSkillsSection}>
                      <span className={styles.backSectionLabel} style={{ color: config.textAccent }}>
                        Skills
                      </span>
                      <div className={styles.backSkills}>
                        {personalCard.learnedSkills.map((skill) => (
                          <span
                            key={skill}
                            className={styles.skillChip}
                            style={{ borderColor: config.accent, color: config.textAccent }}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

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

                  {/* MRP Zone */}
                  <div className={styles.mrpZone}>
                    <div className={styles.mrpLine}>{mrpLine1}</div>
                    <div className={styles.mrpLine}>{mrpLine2}</div>
                  </div>
                </>
              );
            })() : (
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
                <span className={styles.guildInsignia}>Adventurers Guildꖒ</span>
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
