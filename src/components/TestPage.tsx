import { useState } from 'react';
import { FaCog, FaUsers } from 'react-icons/fa';
import {
  GiKnapsack,
  GiScrollQuill,
  GiBarbute,
  GiCrossedSwords,
  GiInspiration,
} from 'react-icons/gi';
import ScrollNav, { VARIANT_CONFIG } from './CharacterComponents/ScrollNav';
import styles from './TestPage.module.css';

/** Navigation items — mirrors the real character sidebar. */
const NAV_ITEMS = [
  { key: 'character', Icon: GiBarbute, label: 'Character' },
  { key: 'inventory', Icon: GiKnapsack, label: 'Inventory' },
  { key: 'notes', Icon: GiScrollQuill, label: 'Notes' },
  { key: 'combat', Icon: GiCrossedSwords, label: 'Combat' },
  { key: 'skills', Icon: GiInspiration, label: 'Skills' },
  { key: 'party', Icon: FaUsers, label: 'Party' },
  { key: 'settings', Icon: FaCog, label: 'Settings' },
] as const;

type PageKey = (typeof NAV_ITEMS)[number]['key'];

/** Dummy descriptions for each section. */
const PAGE_DESCRIPTIONS: Record<PageKey, string> = {
  character:
    "View and manage your character's core attributes, species traits, and level progression.",
  inventory:
    'Browse your items, equipment, and currency. Equip gear and manage encumbrance.',
  notes:
    'A personal journal for session notes, quest logs, and anything you want to remember.',
  combat:
    'Track initiative, actions, and conditions during encounters. Roll attacks and damage.',
  skills:
    'Review your skill proficiencies, bonuses, and available skill-based actions.',
  party:
    'See your party members, shared resources, and coordinate strategy.',
  settings:
    'Save your character, modify base values, share stats with the GM, or delete this character.',
};

const VARIANT_IDS = Object.keys(VARIANT_CONFIG).map(Number);

/**
 * Dev-only test page for prototyping the ScrollNav component.
 *
 * Renders a variant selector bar at the top so each of the 10 distinct
 * visual styles can be compared quickly. Uses dummy data so there is no
 * dependency on authentication or character state.
 *
 * Only accessible when running on localhost.
 */
const TestPage = () => {
  const [activePage, setActivePage] = useState<PageKey>('character');
  const [variant, setVariant] = useState(1);

  const activeNav = NAV_ITEMS.find((item) => item.key === activePage);

  return (
    <div className={styles.testPageWrapper}>
      <div className={styles.content}>
        {/* Variant selector bar */}
        <div className={styles.variantBar}>
          {VARIANT_IDS.map((id) => (
            <button
              key={id}
              className={`${styles.variantBtn}${id === variant ? ` ${styles.variantBtnActive}` : ''}`}
              onClick={() => setVariant(id)}
              title={VARIANT_CONFIG[id].name}
              aria-label={`Variant ${id}: ${VARIANT_CONFIG[id].name}`}
              aria-pressed={id === variant}
            >
              {id}
            </button>
          ))}
          <span className={styles.variantName}>{VARIANT_CONFIG[variant].name}</span>
        </div>

        {/* ScrollNav with selected variant */}
        <ScrollNav
          items={[...NAV_ITEMS]}
          activeItem={activePage}
          onItemSelect={(key) => setActivePage(key as PageKey)}
          variant={variant}
        />

        {/* Main content area */}
        <div className={styles.mainContentArea}>
          <div className={styles.header}>
            <h1>
              ScrollNav Prototype
              <span className={styles.badge}>Dev Only</span>
            </h1>
            <p>
              Use the numbered buttons above to switch between 10 visual
              variants, then click the trigger at the edge of the screen to
              open the navigation panel.
            </p>
          </div>

          <div className={styles.activeSection}>
            <h2>
              {activeNav && <activeNav.Icon />}{' '}
              {activeNav?.label ?? 'Unknown'}
            </h2>
            <p>{PAGE_DESCRIPTIONS[activePage]}</p>
            <p style={{ marginTop: 16, fontSize: '0.85rem', opacity: 0.6 }}>
              (This is placeholder content — the real sub-page component would
              render here.)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestPage;
