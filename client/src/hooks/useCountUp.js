import { useState, useEffect, useRef } from 'react';

/**
 * Animate numbers with easeOut transition, respecting prefers-reduced-motion.
 */
export function useCountUp(endValue, duration = 500) {
  const [displayValue, setDisplayValue] = useState(Number(endValue) || 0);
  const startValRef = useRef(Number(endValue) || 0);
  const frameRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const target = Number(endValue) || 0;
    const start = startValRef.current;

    if (prefersReducedMotion || duration <= 0 || start === target) {
      setDisplayValue(target);
      startValRef.current = target;
      return;
    }

    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutExpo/cubic formula
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (target - start) * easeOut);

      setDisplayValue(current);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
      } else {
        setDisplayValue(target);
        startValRef.current = target;
      }
    };

    frameRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [endValue, duration]);

  return displayValue;
}
