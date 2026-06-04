import { useRef, useCallback, useEffect, useState } from 'react';

interface CardTiltOptions {

  maxTilt: number;

  glare: boolean;

  intensity: number;

  gyroScale?: number;
}

interface CardTiltResult {

  ref: React.RefObject<HTMLDivElement | null>;

  handlers: {
    onMouseMove: (e: React.MouseEvent<HTMLDivElement>) => void;
    onMouseEnter: () => void;
    onMouseLeave: () => void;
    onTouchStart: () => void;
    onTouchMove: (e: React.TouchEvent<HTMLDivElement>) => void;
    onTouchEnd: () => void;
  };

  isActive: boolean;
}


export function useCardTilt(options: CardTiltOptions): CardTiltResult {
  const { maxTilt, glare, intensity, gyroScale = 1.0 } = options;
  const ref = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const gyroRafRef = useRef<number>(0);
  const [isActive, setIsActive] = useState(false);
  const isTouchingRef = useRef(false);
  const [gyroPermission, setGyroPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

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

        const mx = Math.max(0, Math.min(1, x));
        const my = Math.max(0, Math.min(1, y));

        const rx = -(my - 0.5) * maxTilt * 2 * intensity;
        const ry = (mx - 0.5) * maxTilt * 2 * intensity;

        const dx = mx - 0.5;
        const dy = my - 0.5;
        const hyp = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 2);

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
      setGyroPermission('granted');
    }
  }, []);

  const onTouchStart = useCallback(() => {
    isTouchingRef.current = true;
    setIsActive(true);
    const el = ref.current;
    if (el) el.style.setProperty('--card-transition', '0.1s');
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

  useEffect(() => {
    if (prefersReducedMotion || maxTilt === 0 || gyroScale <= 0) return;
    if (gyroPermission === 'denied') return;

    if (gyroPermission === 'unknown') {
      const DOE = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DOE.requestPermission !== 'function') {
        setGyroPermission('granted');
      }
      return;
    }

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (isTouchingRef.current) return;

      const el = ref.current;
      if (!el) return;

      if (gyroRafRef.current) cancelAnimationFrame(gyroRafRef.current);

      gyroRafRef.current = requestAnimationFrame(() => {
        const beta = e.beta ?? 0;
        const gamma = e.gamma ?? 0;

        const betaOffset = Math.max(-30, Math.min(30, beta - 60));
        const gammaOffset = Math.max(-30, Math.min(30, gamma));

        const scale = gyroScale * intensity;
        const rx = -(betaOffset / 30) * maxTilt * scale;
        const ry = (gammaOffset / 30) * maxTilt * scale;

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
