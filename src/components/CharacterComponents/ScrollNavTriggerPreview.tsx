import styles from './ScrollNav.module.css';
import previewStyles from './ScrollNavTriggerPreview.module.css';

interface ScrollNavTriggerPreviewProps {
    /** Variant ID (1–9) to preview. */
    variant: number;
}

/**
 * A non-interactive, scaled-down preview of a ScrollNav trigger shape.
 * Used in UserPreferencesModal to show what each menu style looks like.
 *
 * Reuses the existing ScrollNav CSS module classes for visual fidelity,
 * wrapped in a container that overrides positioning for inline display.
 */
const ScrollNavTriggerPreview = ({ variant }: ScrollNavTriggerPreviewProps) => {
    const renderShape = () => {
        switch (variant) {
            case 1:
                return (
                    <span className={`${styles.trigger} ${styles.v1trigger}`} aria-hidden="true">
                        <span className={styles.v1tube}>
                            <span className={styles.v1rope} />
                            <span className={styles.v1seal}>W</span>
                        </span>
                    </span>
                );
            case 2:
                return (
                    <span className={`${styles.trigger} ${styles.v2trigger}`} aria-hidden="true">
                        <span className={styles.v2envelope}>
                            <span className={styles.v2flap} />
                            <span className={styles.v2seal}>W</span>
                        </span>
                    </span>
                );
            case 3:
                return (
                    <span className={`${styles.trigger} ${styles.v3trigger}`} aria-hidden="true">
                        <span className={styles.v3map}>
                            <span className={styles.v3x}>✕</span>
                        </span>
                    </span>
                );
            case 4:
                return (
                    <span className={`${styles.trigger} ${styles.v4trigger}`} aria-hidden="true">
                        <span className={styles.v4note}>
                            <span className={styles.v4pin} />
                            Menu
                        </span>
                    </span>
                );
            case 5:
                return (
                    <span className={`${styles.trigger} ${styles.v5trigger}`} aria-hidden="true">
                        <span className={styles.v5book}>
                            <span className={styles.v5spine} />
                            <span className={styles.v5cover}>
                                <span className={styles.v5symbol}>⚝</span>
                            </span>
                            <span className={styles.v5pages} />
                        </span>
                    </span>
                );
            case 6:
                return (
                    <span className={`${styles.trigger} ${styles.v6trigger}`} aria-hidden="true">
                        <span className={styles.v6roll}>
                            <span className={styles.v6ribbonLeft} />
                            <span className={styles.v6ribbonRight} />
                            <span className={styles.v6seal}>W</span>
                        </span>
                    </span>
                );
            case 7:
                return (
                    <span className={`${styles.trigger} ${styles.v7trigger}`} aria-hidden="true">
                        <span className={styles.v7bottle}>
                            <span className={styles.v7cork} />
                            <span className={styles.v7neck} />
                            <span className={styles.v7body} />
                        </span>
                    </span>
                );
            case 8:
                return (
                    <span className={`${styles.trigger} ${styles.v8trigger}`} aria-hidden="true">
                        <span className={styles.v8stone}>
                            <span className={styles.v8runeRing} />
                            <span className={styles.v8dragonRune}>✦</span>
                            <span className={styles.v8crack} />
                        </span>
                    </span>
                );
            case 9:
                return (
                    <span className={`${styles.trigger} ${styles.v9trigger}`} aria-hidden="true">
                        <span className={styles.v9mug}>
                            <span className={styles.v9foam} />
                            <span className={styles.v9mugBody}>
                                <span className={styles.v9handle} />
                            </span>
                        </span>
                    </span>
                );
            default:
                return null;
        }
    };

    return (
        <div className={previewStyles.previewContainer} aria-label="Menu style preview">
            {renderShape()}
        </div>
    );
};

export default ScrollNavTriggerPreview;
