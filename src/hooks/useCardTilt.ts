import { useRef, useCallback, useEffect, useState } from 'react';

interface CardTiltOptions {
  /** Maximum tilt angle in degrees. 0 disables tilt. */
  maxTilt: number;
  /** Whether to enable the glare / light-spot effect */
  glare: boolean;
  /** Overall effect intensity multiplier 0–1 */
  intensity: number;
  /** Multiplier for gyroscope-driven tilt (0–1, default 0.35). */
  gyroScale?: number;
}

interface CardTiltResult {
  /** Attach to the card element */
  ref: React.RefObject<HTMLDivElement | null>;
  /** Spread onto the card element: onMouseMove, onMouseEnter, onMouseLeave, onTouchMove, onTouchStart, onTouchEnd */
  handlers: {
    onMouseMove: (e: React.MouseEvent<HTMLDivElement>) => void;
    onMouseEnter: () => void;
    onMouseLeave: () => void;
    onTouchStart: () => void;
    onTouchMove: (e: React.TouchEvent<HTMLDivElement>) => void;
    onTouchEnd: () => void;
  };
  /** Whether the card is currently being interacted with */
  isActive: boolean;
}

/**
 * Hook that tracks mouse/touch position relative to a card element and
 * sets CSS custom properties for tilt and glare effects.
 *
 * Sets the following CSS custom properties on the element:
 * - `--mx`: mouse X position 0–1 (left to right)
 * - `--my`: mouse Y position 0–1 (top to bottom)
 * - `--rx`: rotateX value in degrees
 * - `--ry`: rotateY value in degrees
 * - `--hyp`: distance from center 0–1 (for glare intensity)
 * - `--pos`: background-position percentage for gradient effects
 * - `--posx`: background-position X percentage
 * - `--posy`: background-position Y percentage
 *
 * Respects `prefers-reduced-motion`.
 */
export function useCardTilt(options: CardTiltOptions): CardTiltResult {
  const { maxTilt, glare, intensity, gyroScale = 1.0 } = options;
  const ref = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const gyroRafRef = useRef<number>(0);
  const [isActive, setIsActive] = useState(false);
  const isTouchingRef = useRef(false);
  const [gyroPermission, setGyroPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Check for prefers-reduced-motion
  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mql.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  const updateProperties = useCallback(
    (clientX: number, clientY: number) => {
      const el = ref.current;
      if (!el || prefersReducedMotion || maxTilt === 0) return;

      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      rafRef.current = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const x = (clientX - rect.left) / rect.width;
        const y = (clientY - rect.top) / rect.height;

        // Clamp to 0–1
        const mx = Math.max(0, Math.min(1, x));
        const my = Math.max(0, Math.min(1, y));

        // Tilt: centered at 0.5, so offset ranges from -0.5 to 0.5
        const rx = -(my - 0.5) * maxTilt * 2 * intensity;
        const ry = (mx - 0.5) * maxTilt * 2 * intensity;

        // Distance from center (for glare intensity)
        const dx = mx - 0.5;
        const dy = my - 0.5;
        const hyp = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 2);

        // Background position for gradients
        const posx = mx * 100;
        const posy = my * 100;
        const pos = posx + posy;

        el.style.setProperty('--mx', mx.toFixed(4));
        el.style.setProperty('--my', my.toFixed(4));
        el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
        el.style.setProperty('--hyp', hyp.toFixed(4));
        el.style.setProperty('--pos', `${pos.toFixed(1)}%`);
        el.style.setProperty('--posx', `${posx.toFixed(1)}%`);
        el.style.setProperty('--posy', `${posy.toFixed(1)}%`);

        if (glare) {
          el.style.setProperty('--glare-opacity', (hyp * intensity).toFixed(3));
        }
      });
    },
    [maxTilt, glare, intensity, prefersReducedMotion],
  );

  const resetProperties = useCallback(() => {
    const el = ref.current;
    if (!el) return;

    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--hyp', '0');
    el.style.setProperty('--glare-opacity', '0');
  }, []);

  const onMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      updateProperties(e.clientX, e.clientY);
    },
    [updateProperties],
  );

  const onMouseEnter = useCallback(() => {
    setIsActive(true);
    const el = ref.current;
    if (el) {
      el.style.setProperty('--card-transition', '0.1s');
    }
  }, []);

  const onMouseLeave = useCallback(() => {
    setIsActive(false);
    const el = ref.current;
    if (el) {
      // Slow spring-back transition
      el.style.setProperty('--card-transition', '0.6s');
    }
    resetProperties();
  }, [resetProperties]);

  const onTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        updateProperties(touch.clientX, touch.clientY);
        if (!isTouchingRef.current) {
          isTouchingRef.current = true;
          setIsActive(true);
          const el = ref.current;
          if (el) el.style.setProperty('--card-transition', '0.1s');
        }
      }
    },
    [updateProperties],
  );

  const requestGyroPermission = useCallback(async () => {
    // iOS 13+ requires explicit permission request from a user gesture
    const DOE = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DOE.requestPermission === 'function') {
      try {
        const result = await DOE.requestPermission();
        setGyroPermission(result);
      } catch {
        setGyroPermission('denied');
      }
    } else {
      // Non-iOS browsers don't need permission
      setGyroPermission('granted');
    }
  }, []);

  const onTouchStart = useCallback(() => {
    isTouchingRef.current = true;
    setIsActive(true);
    const el = ref.current;
    if (el) el.style.setProperty('--card-transition', '0.1s');
    // Request gyro permission on first touch (iOS needs user gesture)
    if (gyroPermission === 'unknown') {
      requestGyroPermission();
    }
  }, [gyroPermission, requestGyroPermission]);

  const onTouchEnd = useCallback(() => {
    isTouchingRef.current = false;
    setIsActive(false);
    const el = ref.current;
    if (el) {
      el.style.setProperty('--card-transition', '0.6s');
    }
    resetProperties();
  }, [resetProperties]);

  // ── Gyroscope (DeviceOrientation) ──
  // Applies a subtle ambient tilt when the user isn't actively touching.
  // On iOS, this effect re-runs when gyroPermission changes from 'unknown' to 'granted'.
  useEffect(() => {
    if (prefersReducedMotion || maxTilt === 0 || gyroScale <= 0) return;
    if (gyroPermission === 'denied') return;

    // On non-iOS, mark as granted immediately so events work
    if (gyroPermission === 'unknown') {
      const DOE = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DOE.requestPermission !== 'function') {
        setGyroPermission('granted');
      }
      // On iOS, wait until permission is explicitly granted via touch
      return;
    }

    const handleOrientation = (e: DeviceOrientationEvent) => {
      // Don't override active touch/mouse interaction
      if (isTouchingRef.current) return;

      const el = ref.current;
      if (!el) return;

      if (gyroRafRef.current) cancelAnimationFrame(gyroRafRef.current);

      gyroRafRef.current = requestAnimationFrame(() => {
        // beta: front-back tilt (-180 to 180), gamma: left-right tilt (-90 to 90)
        const beta = e.beta ?? 0;
        const gamma = e.gamma ?? 0;

        // Normalize: assume phone held ~upright (beta ~45-90).
        // Map beta offset from ~60° rest to tilt range, gamma from 0° rest.
        const betaOffset = Math.max(-30, Math.min(30, beta - 60));
        const gammaOffset = Math.max(-30, Math.min(30, gamma));

        // Scale to -0.5..0.5 range then apply maxTilt with reduced gyro scale
        const scale = gyroScale * intensity;
        const rx = -(betaOffset / 30) * maxTilt * scale;
        const ry = (gammaOffset / 30) * maxTilt * scale;

        // Derive a pseudo-position for gradient effects
        const mx = 0.5 + (gammaOffset / 60);
        const my = 0.5 + (betaOffset / 60);
        const dx = mx - 0.5;
        const dy = my - 0.5;
        const hyp = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 2);

        el.style.setProperty('--card-transition', '0.3s');
        el.style.setProperty('--mx', mx.toFixed(4));
        el.style.setProperty('--my', my.toFixed(4));
        el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
        el.style.setProperty('--hyp', hyp.toFixed(4));
        el.style.setProperty('--posx', `${(mx * 100).toFixed(1)}%`);
        el.style.setProperty('--posy', `${(my * 100).toFixed(1)}%`);
        el.style.setProperty('--pos', `${((mx + my) * 50).toFixed(1)}%`);

        if (glare) {
          el.style.setProperty('--glare-opacity', (hyp * intensity * gyroScale).toFixed(3));
        }
      });
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      if (gyroRafRef.current) cancelAnimationFrame(gyroRafRef.current);
    };
  }, [maxTilt, glare, intensity, gyroScale, gyroPermission, prefersReducedMotion]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return {
    ref,
    handlers: {
      onMouseMove,
      onMouseEnter,
      onMouseLeave,
      onTouchStart,
      onTouchMove,
      onTouchEnd,
    },
    isActive,
  };
}
