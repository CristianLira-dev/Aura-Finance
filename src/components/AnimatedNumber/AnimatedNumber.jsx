import { useEffect, useMemo, useRef, useState } from "react";

export const DEFAULT_NUMBER_ANIMATION_DURATION = 2000;

export function clampProgress(value) {
  return Math.min(1, Math.max(0, Number(value) || 0));
}

export function easeOutCubic(progress) {
  const normalized = clampProgress(progress);
  return 1 - ((1 - normalized) ** 3);
}

export function interpolateFromZero(target, progress) {
  const numericTarget = Number(target);
  if (!Number.isFinite(numericTarget)) return 0;
  return numericTarget * easeOutCubic(progress);
}

function AnimatedNumber({
  value = 0,
  duration = DEFAULT_NUMBER_ANIMATION_DURATION,
  formatter,
  round = false,
  prefix = "",
  suffix = "",
  className,
}) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [displayValue, setDisplayValue] = useState(0);
  const frameRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") {
      setDisplayValue(target);
      return undefined;
    }

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduceMotion || duration <= 0) {
      setDisplayValue(target);
      return undefined;
    }

    setDisplayValue(0);
    let startedAt = null;

    const animate = (timestamp) => {
      if (startedAt === null) startedAt = timestamp;
      const progress = clampProgress((timestamp - startedAt) / duration);
      setDisplayValue(interpolateFromZero(target, progress));

      if (progress < 1) {
        frameRef.current = window.requestAnimationFrame(animate);
      } else {
        setDisplayValue(target);
      }
    };

    frameRef.current = window.requestAnimationFrame(animate);
    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, [duration, target]);

  const finalLabel = useMemo(() => {
    const formatted = formatter
      ? formatter(target)
      : (round ? Math.round(target) : target).toLocaleString("pt-BR");
    return `${prefix}${formatted}${suffix}`;
  }, [formatter, prefix, round, suffix, target]);

  const renderedValue = formatter
    ? formatter(displayValue)
    : (round ? Math.round(displayValue) : displayValue).toLocaleString("pt-BR");

  return (
    <span
      className={className}
      aria-label={finalLabel}
      style={{
        color: "inherit",
        fontFamily: "inherit",
        fontSize: "inherit",
        fontWeight: "inherit",
        letterSpacing: "inherit",
        lineHeight: "inherit",
      }}
    >
      {prefix}{renderedValue}{suffix}
    </span>
  );
}

export default AnimatedNumber;
