"use client";

import { useCallback, useEffect, useRef } from "react";

export interface BehavioralPayload {
  typingSpeed: number | null;
  dwellTime: number | null;
  flightTime: number | null;
  hesitationTime: number | null;
  backspaceCount: number;
  keypressCount: number;
  pasteEvents: number;
  typingDuration: number;
  correctionRatio: number;
  copyPasteRatio: number;
  typingVariance: number | null;

  mouseMoveCount: number;
  mouseDistance: number;
  clickCount: number;
  doubleClickCount: number;
  abnormalClickRate: number;
  scrollCount: number;
  scrollDistance: number;
  mouseVelocity: number | null;
  mouseAcceleration: number | null;

  formCompletionTime: number;
  idleTime: number;
  tabSwitchCount: number;
  focusChangeCount: number;
}

/**
 * Attaches passive listeners to the document for the lifetime of the
 * registration form and accumulates raw behavioral signal in refs.
 * Call `getSnapshot()` at submit time to compute the aggregated feature set.
 */
export function useBehaviorTracker() {
  const sessionStart = useRef<number>(Date.now());

  // Keyboard
  const keyDownTimestamps = useRef<Map<string, number>>(new Map());
  const dwellTimes = useRef<number[]>([]);
  const lastKeyUpTime = useRef<number | null>(null);
  const flightTimes = useRef<number[]>([]);
  const backspaceCount = useRef(0);
  const keypressCount = useRef(0);
  const pasteEvents = useRef(0);
  const firstKeyTime = useRef<number | null>(null);
  const lastKeyTime = useRef<number | null>(null);

  // Mouse
  const mouseMoveCount = useRef(0);
  const mouseDistance = useRef(0);
  const lastMousePos = useRef<{ x: number; y: number; t: number } | null>(null);
  const velocities = useRef<number[]>([]);
  const accelerations = useRef<number[]>([]);
  const clickCount = useRef(0);
  const doubleClickCount = useRef(0);
  const clickTimestamps = useRef<number[]>([]);
  const scrollCount = useRef(0);
  const scrollDistance = useRef(0);
  const lastScrollY = useRef<number | null>(null);
  const lastScrollCountTime = useRef(0); // debounce: a scroll gesture, not wheel ticks

  // Session
  const idleTime = useRef(0);
  const lastActivityTime = useRef<number>(Date.now());
  const tabSwitchCount = useRef(0);
  const focusChangeCount = useRef(0);
  const idleCheckInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  // Hesitation: time from first form focus to first keystroke
  const formFocusTime = useRef<number | null>(null);
  const firstKeystrokeTime = useRef<number | null>(null);

  const markActivity = useCallback(() => {
    lastActivityTime.current = Date.now();
  }, []);

  useEffect(() => {
    sessionStart.current = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      markActivity();
      const now = performance.now();
      if (firstKeyTime.current === null) firstKeyTime.current = now;
      lastKeyTime.current = now;

      // Track hesitation: time from form focus to first keystroke
      if (firstKeystrokeTime.current === null) {
        firstKeystrokeTime.current = now;
      }

      if (!keyDownTimestamps.current.has(e.key)) {
        keyDownTimestamps.current.set(e.key, now);
      }

      if (lastKeyUpTime.current !== null) {
        const flight = now - lastKeyUpTime.current;
        if (flight >= 0 && flight < 5000) flightTimes.current.push(flight);
      }

      if (e.key === "Backspace") backspaceCount.current += 1;
      keypressCount.current += 1;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const now = performance.now();
      const downAt = keyDownTimestamps.current.get(e.key);
      if (downAt !== undefined) {
        const dwell = now - downAt;
        if (dwell >= 0 && dwell < 5000) dwellTimes.current.push(dwell);
        keyDownTimestamps.current.delete(e.key);
      }
      lastKeyUpTime.current = now;
    };

    const handlePaste = () => {
      pasteEvents.current += 1;
    };

    const handleMouseMove = (e: MouseEvent) => {
      markActivity();
      const now = performance.now();
      if (lastMousePos.current) {
        const dx = e.clientX - lastMousePos.current.x;
        const dy = e.clientY - lastMousePos.current.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        // Calibration: ignore sub-3px jitter (sensor noise / smoothing) so
        // distance reflects real travel, not event rate. Also keeps values
        // comparable to the synthetic training distribution (max ~1400px).
        if (dist < 3) return;
        mouseMoveCount.current += 1;
        const dt = now - lastMousePos.current.t || 1;
        mouseDistance.current += dist;
        const velocity = dist / dt;
        velocities.current.push(velocity);
        if (velocities.current.length > 1) {
          const prevVelocity = velocities.current[velocities.current.length - 2];
          accelerations.current.push((velocity - prevVelocity) / dt);
        }
      }
      lastMousePos.current = { x: e.clientX, y: e.clientY, t: now };
    };

    const handleClick = () => {
      markActivity();
      clickCount.current += 1;
      clickTimestamps.current.push(performance.now());
    };

    const handleDoubleClick = () => {
      doubleClickCount.current += 1;
    };

    const handleScroll = () => {
      markActivity();
      const y = window.scrollY;
      const now = performance.now();
      const delta = lastScrollY.current !== null ? Math.abs(y - lastScrollY.current) : 0;
      scrollDistance.current += delta;
      lastScrollY.current = y;
      // Calibration: count scroll *gestures* (debounced ≥350ms + meaningful
      // travel), not raw wheel/trackpad ticks which fire dozens per second
      // (observed 249 ticks for a 17s form vs model max ~22 scrolls).
      if (now - lastScrollCountTime.current >= 350 && delta >= 20) {
        scrollCount.current += 1;
        lastScrollCountTime.current = now;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) tabSwitchCount.current += 1;
    };

    const handleFocusChange = (e: FocusEvent) => {
      focusChangeCount.current += 1;
      // Track when form area gets focus (for hesitation calculation)
      if (e.type === "focusin" && formFocusTime.current === null) {
        formFocusTime.current = performance.now();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);
    document.addEventListener("paste", handlePaste);
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("click", handleClick);
    document.addEventListener("dblclick", handleDoubleClick);
    document.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focusin", handleFocusChange);
    window.addEventListener("focusout", handleFocusChange);

    // Idle time: accumulate ticks where the user hasn't acted in >2s.
    idleCheckInterval.current = setInterval(() => {
      const since = Date.now() - lastActivityTime.current;
      if (since > 2000) idleTime.current += 500;
    }, 500);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
      document.removeEventListener("paste", handlePaste);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("click", handleClick);
      document.removeEventListener("dblclick", handleDoubleClick);
      document.removeEventListener("scroll", handleScroll);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focusin", handleFocusChange);
      window.removeEventListener("focusout", handleFocusChange);
      if (idleCheckInterval.current) clearInterval(idleCheckInterval.current);
    };
  }, [markActivity]);

  const average = (arr: number[]) =>
    arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;

  const getSnapshot = useCallback((): BehavioralPayload => {
    const typingDurationMs =
      firstKeyTime.current !== null && lastKeyTime.current !== null
        ? lastKeyTime.current - firstKeyTime.current
        : 0;
    const typingDurationMinutes = typingDurationMs / 1000 / 60;
    // Words per minute: ~5 keystrokes = 1 word (standard gross WPM).
    // (Previously this stored characters/min — the 2,684 "WPM" bug.)
    const typingSpeed =
      typingDurationMinutes > 0
        ? keypressCount.current / 5 / typingDurationMinutes
        : null;

    // Hesitation: time from form focus to first keystroke (ms)
    let hesitationTime: number | null = null;
    if (formFocusTime.current !== null && firstKeystrokeTime.current !== null) {
      hesitationTime = firstKeystrokeTime.current - formFocusTime.current;
      if (hesitationTime < 0) hesitationTime = null;
    }

    // Correction ratio: backspace / total keypresses
    const correctionRatio =
      keypressCount.current > 0
        ? backspaceCount.current / keypressCount.current
        : 0;

    // Typing variance: population std-dev of inter-key flight times (ms).
    // Humans type unevenly; bots are metronomic — a key model feature.
    const typingVariance = (() => {
      const arr = flightTimes.current;
      // Calibration: variance from very few flights (e.g. 7) is an outlier
      // (observed 905 vs model max 600) — leave null for training imputation.
      if (arr.length < 8) return null;
      const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
      const variance = arr.reduce((a, b) => a + (b - mean) * (b - mean), 0) / arr.length;
      return Math.sqrt(variance);
    })();

    // Copy/paste ratio: paste events / (backspace + paste + 20 baseline)
    const copyPasteRatio =
      (backspaceCount.current + pasteEvents.current + 20) > 0
        ? pasteEvents.current / (backspaceCount.current + pasteEvents.current + 20)
        : 0;

    // Abnormal click rate: clicks per second of form time
    const formTimeSec = (Date.now() - sessionStart.current) / 1000;
    const abnormalClickRate =
      formTimeSec > 0 ? clickCount.current / formTimeSec : 0;

    return {
      typingSpeed,
      dwellTime: average(dwellTimes.current),
      flightTime: average(flightTimes.current),
      hesitationTime,
      backspaceCount: backspaceCount.current,
      keypressCount: keypressCount.current,
      pasteEvents: pasteEvents.current,
      typingDuration: typingDurationMs,
      correctionRatio,
      copyPasteRatio,
      typingVariance,

      mouseMoveCount: mouseMoveCount.current,
      mouseDistance: mouseDistance.current,
      clickCount: clickCount.current,
      doubleClickCount: doubleClickCount.current,
      abnormalClickRate,
      scrollCount: scrollCount.current,
      scrollDistance: scrollDistance.current,
      mouseVelocity: average(velocities.current),
      mouseAcceleration: average(accelerations.current),

      formCompletionTime: Date.now() - sessionStart.current,
      idleTime: idleTime.current,
      tabSwitchCount: tabSwitchCount.current,
      focusChangeCount: focusChangeCount.current,
    };
  }, []);

  return { getSnapshot };
}
