import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import styles from './ScrollNav.module.css';

/** Describes a single navigation entry displayed inside the component. */
interface ScrollNavItem {
  key: string;
  Icon: React.ComponentType;
  label: string;
}

interface ScrollNavProps {
  /** Navigation items rendered as a table of contents. */
  items: ScrollNavItem[];
  /** Key of the currently active item — shown highlighted. */
  activeItem: string;
  /** Fires when a user selects a navigation item. */
  onItemSelect: (key: string) => void;
  /**
   * Visual variant (1-9). Each variant has a completely different
   * trigger shape and panel aesthetic.
   * @default 1
   */
  variant?: number;
}

/** Variant metadata used to compute overlay/panel alignment and animation. */
interface VariantConfig {
  /** Label shown on the test page selector. */
  name: string;
  /** Where the overlay aligns the panel: bottom (default), top, or center. */
  align: 'bottom' | 'top' | 'center';
}

const VARIANT_CONFIG: Record<number, VariantConfig> = {
  1: { name: 'Rolled Scroll', align: 'center' },
  2: { name: 'Wax Envelope', align: 'center' },
  3: { name: 'Treasure Map', align: 'center' },
  4: { name: 'Notice Board', align: 'center' },
  5: { name: 'Arcane Tome', align: 'center' },
  6: { name: 'Tied Scroll', align: 'center' },
  7: { name: 'Potion Bottle', align: 'center' },
  8: { name: 'Dragon Tablet', align: 'center' },
  9: { name: 'Beer Mug', align: 'center' },
};

/**
 * A themed navigation component with 9 visually distinct variants.
 * Each variant provides a unique trigger button (fixed at the screen edge)
 * and an animated panel containing the navigation links.
 *
 * Keyboard accessible — Escape closes, Tab cycles items, Enter/Space selects.
 */
const ScrollNav = ({ items, activeItem, onItemSelect, variant = 1 }: ScrollNavProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [overlayVisible, setOverlayVisible] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const firstItemRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const cfg = VARIANT_CONFIG[variant] ?? VARIANT_CONFIG[1];

  const openPanel = useCallback(() => {
    setIsOpen(true);
    setIsClosing(false);
    requestAnimationFrame(() => setOverlayVisible(true));
  }, []);

  const closePanel = useCallback(() => {
    setIsClosing(true);
    setOverlayVisible(false);
    const timeout = setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      requestAnimationFrame(() => triggerRef.current?.focus());
    }, 500);
    return () => clearTimeout(timeout);
  }, []);

  const handleSelect = useCallback(
    (key: string) => {
      // Toggle settings if selected, otherwise navigate and close
      if (key === 'settings') {
        setSettingsOpen((prev) => !prev);
        onItemSelect(key);
        return;
      }
      onItemSelect(key);
      closePanel();
    },
    [onItemSelect, closePanel],
  );

  const [settingsOpen, setSettingsOpen] = useState(false);

  // Focus first item on open
  useEffect(() => {
    if (isOpen && !isClosing) {
      requestAnimationFrame(() => firstItemRef.current?.focus());
    }
  }, [isOpen, isClosing]);

  // Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closePanel();
      }
    };
    document.addEventListener('keydown', handler, true);
    return () => document.removeEventListener('keydown', handler, true);
  }, [isOpen, closePanel]);

  // Focus trap
  useEffect(() => {
    if (!isOpen || !panelRef.current) return;
    const el = panelRef.current;
    const sel = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const focusable = el.querySelectorAll<HTMLElement>(sel);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleTab);
    return () => document.removeEventListener('keydown', handleTab);
  }, [isOpen]);

  /** Roman-numeral page numbers for TOC aesthetic. */
  const pageNum = (i: number) => toRoman(i + 1);

  /* ── Shared nav list (identical across all variants) ── */
  const navList = (
    <ul className={styles.navList} role="menu">
      {items.map((item, idx) => {
        const active = item.key === activeItem;
        const isSettings = item.key === 'settings';
        return (
          <li key={item.key} role="none">
            <button
              ref={idx === 0 ? firstItemRef : undefined}
              role="menuitem"
              className={`${styles.navItem}${active ? ` ${styles.navItemActive}` : ''}`}
              onClick={() => handleSelect(item.key)}
              aria-current={active ? 'page' : undefined}
              aria-expanded={isSettings ? settingsOpen : undefined}
            >
              <span className={styles.navItemIcon}><item.Icon /></span>
              <span className={styles.navItemLabel}>{item.label}</span>
              <span className={styles.navItemDots} aria-hidden="true" />
              <span className={styles.navItemPage} aria-hidden="true">{pageNum(idx)}</span>
            </button>
            {isSettings && settingsOpen && (
              <div className={styles.settingsPanel}>
                <div className={styles.settingRow}>
                  <label htmlFor="setting-theme">Theme</label>
                  <select id="setting-theme">
                    <option>Parchment</option>
                    <option>Dark Mode</option>
                  </select>
                </div>
                <div className={styles.settingRow}>
                  <label htmlFor="setting-sound">Sound Effects</label>
                  <input type="checkbox" id="setting-sound" defaultChecked />
                </div>
                <div className={styles.settingRow}>
                  <label htmlFor="setting-anim">Animations</label>
                  <input type="checkbox" id="setting-anim" defaultChecked />
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  /* ── Helper: standard content block ── */
  const stdContent = (titleCls: string, subCls: string) => (
    <div className={styles.panelContent}>
      <h2 className={`${styles.panelTitle} ${titleCls}`}>Table of Contents</h2>
      <p className={`${styles.panelSubtitle} ${subCls}`}>Select a chapter to continue</p>
      <hr className={styles.panelDivider} />
      {navList}
    </div>
  );

  /* ── Helper: standard close row ── */
  const closeRow = (closeCls: string) => (
    <div className={styles.panelCloseRow}>
      <button
        className={`${styles.closeBtn} ${closeCls}`}
        onClick={closePanel}
        aria-label="Close navigation"
      >
        ✕
      </button>
    </div>
  );

  /* ============================================================
     TRIGGERS — one per variant
     ============================================================ */

  const renderTrigger = (): ReactNode => {
    const baseCls = styles.trigger;

    switch (variant) {
      /* V1 — Rolled Scroll */
      case 1:
        return (
          <button ref={triggerRef} className={`${baseCls} ${styles.v1trigger}`} onClick={openPanel} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={false}>
            <span className={styles.v1tube} aria-hidden="true">
              <span className={styles.v1rope} />
              <span className={styles.v1seal}>W</span>
            </span>
          </button>
        );
      /* V2 — Wax Envelope */
      case 2:
        return (
          <button ref={triggerRef} className={`${baseCls} ${styles.v2trigger}`} onClick={openPanel} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={false}>
            <span className={styles.v2envelope} aria-hidden="true">
              <span className={styles.v2flap} />
              <span className={styles.v2seal}>W</span>
            </span>
          </button>
        );
      /* V3 — Treasure Map */
      case 3:
        return (
          <button ref={triggerRef} className={`${baseCls} ${styles.v3trigger}`} onClick={openPanel} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={false}>
            <span className={styles.v3map} aria-hidden="true">
              <span className={styles.v3x}>✕</span>
            </span>
          </button>
        );
      /* V4 — Notice Board */
      case 4:
        return (
          <button ref={triggerRef} className={`${baseCls} ${styles.v4trigger}`} onClick={openPanel} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={false}>
            <span className={styles.v4note} aria-hidden="true">
              <span className={styles.v4pin} />
              Menu
            </span>
          </button>
        );
      /* V5 — Arcane Tome */
      case 5:
        return (
          <button ref={triggerRef} className={`${baseCls} ${styles.v5trigger}`} onClick={openPanel} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={false}>
            <span className={styles.v5book} aria-hidden="true">
              <span className={styles.v5spine} />
              <span className={styles.v5cover}>
                <span className={styles.v5symbol}>⚝</span>
              </span>
              <span className={styles.v5pages} />
            </span>
          </button>
        );
      /* V6 — Tied Scroll */
      case 6:
        return (
          <button ref={triggerRef} className={`${baseCls} ${styles.v6trigger}`} onClick={openPanel} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={false}>
            <span className={styles.v6roll} aria-hidden="true">
              <span className={styles.v6ribbonLeft} />
              <span className={styles.v6ribbonRight} />
              <span className={styles.v6seal}>W</span>
            </span>
          </button>
        );
      /* V7 — Potion Bottle */
      case 7:
        return (
          <button ref={triggerRef} className={`${baseCls} ${styles.v7trigger}`} onClick={openPanel} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={false}>
            <span className={styles.v7bottle} aria-hidden="true">
              <span className={styles.v7cork} />
              <span className={styles.v7neck} />
              <span className={styles.v7body} />
            </span>
          </button>
        );
      /* V8 — Dragon Tablet */
      case 8:
        return (
          <button ref={triggerRef} className={`${baseCls} ${styles.v8trigger}`} onClick={openPanel} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={false}>
            <span className={styles.v8stone} aria-hidden="true">
              <span className={styles.v8runeRing} />
              <span className={styles.v8dragonRune}>✦</span>
              <span className={styles.v8crack} />
            </span>
          </button>
        );
      /* V9 — Beer Mug */
      case 9:
        return (
          <button ref={triggerRef} className={`${baseCls} ${styles.v9trigger}`} onClick={openPanel} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={false}>
            <span className={styles.v9mug} aria-hidden="true">
              <span className={styles.v9foam} />
              <span className={styles.v9mugBody}>
                <span className={styles.v9handle} />
              </span>
            </span>
          </button>
        );
      default:
        return null;
    }
  };

  /* ============================================================
     PANELS — one per variant
     ============================================================ */

  const overlayAlignCls =
    cfg.align === 'center' ? styles.overlayCenter
      : cfg.align === 'top' ? styles.overlayTop
        : '';

  const panelAnimCls =
    cfg.align === 'center' ? styles.panelFromCenter
      : cfg.align === 'top' ? styles.panelFromTop
        : '';

  const panelStateCls = isOpen && !isClosing ? styles.panelOpen : isClosing ? styles.panelClosing : '';

  const renderPanelInner = (): ReactNode => {
    switch (variant) {
      /* V1 — Rolled Scroll */
      case 1:
        return (
          <>
            <div className={styles.v1rod} aria-hidden="true" />
            {stdContent(styles.v1panelTitle, styles.v1panelSub)}
            {closeRow(styles.v1close)}
            <div className={styles.v1rod} aria-hidden="true" />
          </>
        );
      /* V2 — Wax Envelope */
      case 2:
        return (
          <>
            <div className={styles.v2header} aria-hidden="true" />
            {stdContent(styles.v2panelTitle, styles.v2panelSub)}
            {closeRow(styles.v2close)}
          </>
        );
      /* V3 — Treasure Map */
      case 3:
        return (
          <>
            <div className={styles.v3tornEdge} aria-hidden="true" />
            {stdContent(styles.v3panelTitle, styles.v3panelSub)}
            {closeRow(styles.v3close)}
            <div className={styles.v3tornEdge} aria-hidden="true" />
          </>
        );
      /* V4 — Notice Board */
      case 4:
        return (
          <div className={styles.v4parchment}>
            {stdContent(styles.v4panelTitle, styles.v4panelSub)}
            {closeRow(styles.v4close)}
          </div>
        );
      /* V5 — Arcane Tome */
      case 5:
        return (
          <>
            {stdContent(styles.v5panelTitle, styles.v5panelSub)}
            {closeRow(styles.v5close)}
          </>
        );
      /* V6 — Tied Scroll */
      case 6:
        return (
          <>
            <div className={styles.v6curlTop} aria-hidden="true" />
            {stdContent(styles.v6panelTitle, styles.v6panelSub)}
            {closeRow(styles.v6close)}
            <div className={styles.v6curlBottom} aria-hidden="true" />
          </>
        );
      /* V7 — Potion Bottle */
      case 7:
        return (
          <>
            {stdContent(styles.v7panelTitle, styles.v7panelSub)}
            {closeRow(styles.v7close)}
          </>
        );
      /* V8 — Dragon Tablet */
      case 8:
        return (
          <>
            <div className={styles.v8groove} aria-hidden="true" />
            {stdContent(styles.v8panelTitle, styles.v8panelSub)}
            {closeRow(styles.v8close)}
            <div className={styles.v8groove} aria-hidden="true" />
          </>
        );
      /* V9 — Beer Mug */
      case 9:
        return (
          <>
            <div className={styles.v9woodBar} aria-hidden="true" />
            {stdContent(styles.v9panelTitle, styles.v9panelSub)}
            {closeRow(styles.v9close)}
            <div className={styles.v9woodBar} aria-hidden="true" />
          </>
        );
      default:
        return null;
    }
  };

  const variantPanelCls: Record<number, string> = {
    1: styles.v1panel,
    2: styles.v2panel,
    3: styles.v3panel,
    4: styles.v4panel,
    5: styles.v5panel,
    6: styles.v6panel,
    7: styles.v7panel,
    8: styles.v8panel,
    9: styles.v9panel,
  };

  return (
    <>
      {/* Trigger (hidden when panel is open) */}
      {!isOpen && renderTrigger()}

      {/* Overlay + panel */}
      {isOpen && (
        <div
          className={[styles.overlay, overlayAlignCls, overlayVisible ? styles.overlayVisible : ''].filter(Boolean).join(' ')}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation panel"
          onClick={(e) => { if (e.target === e.currentTarget) closePanel(); }}
        >
          <div
            ref={panelRef}
            className={[styles.panel, panelAnimCls, panelStateCls, variantPanelCls[variant] ?? ''].filter(Boolean).join(' ')}
          >
            {renderPanelInner()}
          </div>
        </div>
      )}
    </>
  );
};

/** Convert an integer (1-20) to a roman numeral string. */
function toRoman(num: number): string {
  const map: [number, string][] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let result = '';
  let remaining = num;
  for (const [value, numeral] of map) {
    while (remaining >= value) {
      result += numeral;
      remaining -= value;
    }
  }
  return result;
}

export { VARIANT_CONFIG };
export default ScrollNav;
