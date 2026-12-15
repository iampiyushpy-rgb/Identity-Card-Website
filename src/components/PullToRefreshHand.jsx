import React, { useState, useEffect, useRef, useCallback } from 'react';
import handGrabImg from '../assets/refresh-hand-grab.png';
import handReleaseImg from '../assets/refresh-hand-release.png';

const PULL_THRESHOLD = 64;
const MAX_PULL_PX = 96;

export const PullToRefreshHand = ({ children }) => {
  // 'idle' | 'dragging' | 'pulling' | 'releasing'
  const [phase, setPhase] = useState('idle');
  const [pullOffset, setPullOffset] = useState(0);
  const timersRef = useRef([]);
  const dragStateRef = useRef({ active: false, startY: 0, currentPull: 0 });

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  const playAutoRefreshSequence = useCallback(
    (skipPullPhase = false) => {
      clearTimers();

      if (skipPullPhase) {
        setPullOffset(52);
        setPhase('releasing');
        const t1 = setTimeout(() => {
          setPullOffset(0);
        }, 40);
        const t2 = setTimeout(() => {
          setPhase('idle');
        }, 720);
        timersRef.current.push(t1, t2);
        return;
      }

      // Start at top, pull down with grabbing hand, then release & bounce back
      setPullOffset(0);
      setPhase('pulling');

      const tPull = setTimeout(() => {
        setPullOffset(54);
      }, 30);

      const tRelease = setTimeout(() => {
        setPhase('releasing');
        setPullOffset(0);
      }, 620);

      const tDone = setTimeout(() => {
        setPhase('idle');
      }, 1350);

      timersRef.current.push(tPull, tRelease, tDone);
    },
    [clearTimers]
  );

  // Run automatically on every page load / browser refresh
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    let justPulled = false;
    try {
      justPulled = sessionStorage.getItem('ptr_just_pulled') === '1';
      if (justPulled) sessionStorage.removeItem('ptr_just_pulled');
    } catch {
      justPulled = false;
    }

    playAutoRefreshSequence(justPulled);
    return () => clearTimers();
  }, [playAutoRefreshSequence, clearTimers]);

  // Real touch pull-to-refresh gesture when at top of page
  useEffect(() => {
    const canStartPull = (target) => {
      if (window.scrollY > 2) return false;
      if (!target || !(target instanceof Element)) return true;
      if (target.closest('.modal-overlay, input, textarea, select, [contenteditable="true"]')) {
        return false;
      }
      return true;
    };

    const onTouchStart = (e) => {
      if (e.touches.length !== 1 || !canStartPull(e.target)) return;
      dragStateRef.current = {
        active: true,
        startY: e.touches[0].clientY,
        currentPull: 0,
      };
    };

    const onTouchMove = (e) => {
      if (!dragStateRef.current.active || e.touches.length !== 1) return;
      const deltaY = e.touches[0].clientY - dragStateRef.current.startY;
      if (deltaY <= 0 || window.scrollY > 2) {
        if (dragStateRef.current.currentPull > 0) {
          dragStateRef.current.currentPull = 0;
          setPullOffset(0);
          setPhase('idle');
        }
        return;
      }
      // Damped rubber-band pull
      const damped = Math.min(MAX_PULL_PX, Math.round(deltaY * 0.48));
      if (damped > 6) {
        dragStateRef.current.currentPull = damped;
        clearTimers();
        setPhase('dragging');
        setPullOffset(damped);
      }
    };

    const onTouchEnd = () => {
      if (!dragStateRef.current.active) return;
      const pulled = dragStateRef.current.currentPull;
      dragStateRef.current.active = false;
      dragStateRef.current.currentPull = 0;

      if (pulled >= PULL_THRESHOLD) {
        setPhase('releasing');
        try {
          sessionStorage.setItem('ptr_just_pulled', '1');
        } catch {
          // ignore storage restrictions
        }
        const tReload = setTimeout(() => {
          window.location.reload();
        }, 260);
        timersRef.current.push(tReload);
      } else if (pulled > 0) {
        setPhase('releasing');
        setPullOffset(0);
        const tIdle = setTimeout(() => setPhase('idle'), 480);
        timersRef.current.push(tIdle);
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [clearTimers]);

  const isAnimating = phase !== 'idle';
  const showReleasePose = phase === 'releasing';
  const handTranslateY =
    phase === 'idle'
      ? -105
      : phase === 'releasing'
      ? -105
      : Math.min(-6, -64 + pullOffset * 0.85);

  const contentStyle = isAnimating
    ? {
        transform: `translateY(${pullOffset}px)`,
        transition:
          phase === 'dragging'
            ? 'none'
            : phase === 'releasing'
            ? 'transform 0.55s cubic-bezier(0.34, 1.45, 0.64, 1)'
            : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
      }
    : undefined;

  return (
    <div className="ptr-root">
      {/* 3D Hand Pull-to-Refresh Overlay */}
      <div
        className={`ptr-hand-overlay ptr-phase-${phase}`}
        aria-hidden="true"
      >
        {/* Soft radial indentation / shadow on top edge while pulling */}
        <div
          className="ptr-pull-dent"
          style={{
            opacity: phase === 'pulling' || phase === 'dragging' ? Math.min(1, pullOffset / 45) : 0,
            transform: `translateX(-50%) scale(${0.75 + Math.min(0.4, pullOffset / 160)})`,
          }}
        />

        {/* Chubby 3D Pixar-style Arm & Hand */}
        <div
          className="ptr-hand-arm"
          style={{
            transform: `translate3d(-50%, ${handTranslateY}%, 0)`,
          }}
        >
          <img
            src={handGrabImg}
            alt=""
            className={`ptr-hand-img ${!showReleasePose ? 'visible' : ''}`}
            draggable={false}
          />
          <img
            src={handReleaseImg}
            alt=""
            className={`ptr-hand-img ptr-hand-img-release ${showReleasePose ? 'visible' : ''}`}
            draggable={false}
          />
        </div>

        {/* Circular refresh spinner indicator just below the pull point */}
        <div
          className={`ptr-spinner-wrap ${
            phase === 'pulling' || phase === 'releasing' || pullOffset >= 24 ? 'active' : ''
          }`}
          style={{
            transform: `translate(-50%, ${Math.max(12, pullOffset * 0.72)}px)`,
          }}
        >
          <div className="ptr-spinner-ring" />
        </div>
      </div>

      {/* App Content */}
      <div className="ptr-content" style={contentStyle}>
        {children}
      </div>
    </div>
  );
};

export default PullToRefreshHand;
