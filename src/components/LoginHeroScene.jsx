import React, { useEffect, useRef } from 'react';

const CYCLE_SEC = 9.6;
const CYCLE_MS = CYCLE_SEC * 1000;
const SHOULDER_R = { x: 158, y: 218 };
const UPPER_LEN_R = 46;
const LOWER_LEN_R = 48;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const degToRad = (d) => (d * Math.PI) / 180;
const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function sampleTrack(t, stops) {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, v0] = stops[i];
    const [t1, v1] = stops[i + 1];
    if (t <= t1) {
      const u = (t - t0) / Math.max(0.0001, t1 - t0);
      return lerp(v0, v1, easeInOutCubic(u));
    }
  }
  return stops[stops.length - 1][1];
}

function getBlinkAmount(t) {
  const blinkCenters = [1.15, 2.86, 4.35, 6.25, 8.22];
  let amount = 0;
  for (let i = 0; i < blinkCenters.length; i++) {
    const dt = t - blinkCenters[i];
    if (dt >= -0.075 && dt <= 0.115) {
      const normalized = dt < 0 ? (dt + 0.075) / 0.075 : 1 - dt / 0.115;
      const pulse = Math.sin(clamp(normalized, 0, 1) * (Math.PI / 2));
      amount = Math.max(amount, pulse * pulse);
    }
  }
  return amount;
}

export const LoginHeroScene = () => {
  const cameraRef = useRef(null);
  const shineRef = useRef(null);

  const bodyRef = useRef(null);
  const backpackRef = useRef(null);
  const shadowRef = useRef(null);
  const laptopGlowRef = useRef(null);

  const headRef = useRef(null);
  const faceParallaxRef = useRef(null);
  const glassesParallaxRef = useRef(null);
  const earLRef = useRef(null);
  const earRRef = useRef(null);
  const hairBounceRef = useRef(null);

  const pupilLRef = useRef(null);
  const pupilRRef = useRef(null);
  const eyeScaleLRef = useRef(null);
  const eyeScaleRRef = useRef(null);
  const lidTopLRef = useRef(null);
  const lidTopRRef = useRef(null);
  const lidBotLRef = useRef(null);
  const lidBotRRef = useRef(null);
  const browLRef = useRef(null);
  const browRRef = useRef(null);
  const mouthPathRef = useRef(null);
  const mouthTeethRef = useRef(null);
  const mouthTongueRef = useRef(null);
  const cheekLRef = useRef(null);
  const cheekRRef = useRef(null);

  const armLRef = useRef(null);
  const forearmLRef = useRef(null);
  const handLRef = useRef(null);

  const upperArmRRef = useRef(null);
  const forearmRRef = useRef(null);
  const cuffRRef = useRef(null);
  const backFingersRRef = useRef(null);
  const palmThumbRRef = useRef(null);
  const idCardRef = useRef(null);
  const cardTableShadowRef = useRef(null);
  const keySparkLRef = useRef(null);
  const keySparkRRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = null;
    const startTime = performance.now();

    const applyPose = (t) => {
      const twoPi = Math.PI * 2;
      const phase = t / CYCLE_SEC;
      const breath = Math.sin(twoPi * 3 * phase);

      const typingFadeOut = 1 - smoothstep(2.65, 3.0, t);
      const typingFadeIn = smoothstep(8.45, 8.85, t);
      const typingActive = clamp(typingFadeOut + typingFadeIn, 0, 1);

      // 1. Head orientation & expression tracks
      const headTurn = sampleTrack(t, [
        [0.0, 0.56],
        [2.7, 0.56],
        [3.15, -0.32],
        [3.7, -0.38],
        [4.55, -0.04],
        [7.2, -0.04],
        [7.75, -0.34],
        [8.65, 0.56],
        [9.6, 0.56],
      ]);

      const headTiltBase = sampleTrack(t, [
        [0.0, 5.0],
        [2.7, 5.0],
        [3.2, -7.0],
        [3.75, -8.5],
        [4.6, 2.0],
        [7.2, 2.0],
        [7.8, -6.0],
        [8.65, 5.0],
        [9.6, 5.0],
      ]);
      const typingHeadBob = typingActive * Math.sin(twoPi * 11 * phase) * 1.8;
      const headTilt = headTiltBase + typingHeadBob;
      const headY =
        typingActive * Math.abs(Math.sin(twoPi * 11 * phase)) * 1.6 + breath * 1.3;

      // 2. Eye gaze (anticipatory look BEFORE arm moves!)
      const baseLookX = sampleTrack(t, [
        [0.0, 0.7],
        [2.65, 0.7],
        [2.98, -0.82],
        [3.65, -0.86],
        [4.08, -0.66],
        [4.55, -0.04],
        [5.55, -0.04],
        [5.88, -0.52],
        [6.35, -0.52],
        [6.68, -0.04],
        [7.35, -0.04],
        [7.75, -0.78],
        [8.2, -0.62],
        [8.65, 0.7],
        [9.6, 0.7],
      ]);
      const baseLookY = sampleTrack(t, [
        [0.0, 0.48],
        [2.65, 0.48],
        [2.98, 0.72],
        [3.65, 0.74],
        [4.12, 0.12],
        [4.55, -0.06],
        [5.55, -0.06],
        [5.88, 0.05],
        [6.35, 0.05],
        [6.68, -0.06],
        [7.35, -0.06],
        [7.75, 0.68],
        [8.2, 0.52],
        [8.65, 0.48],
        [9.6, 0.48],
      ]);

      const readingSaccadeX = typingActive * 0.16 * Math.sin(twoPi * 7 * phase);
      const readingSaccadeY = typingActive * 0.07 * Math.cos(twoPi * 9 * phase);
      const lookX = clamp(baseLookX + readingSaccadeX, -1, 1);
      const lookY = clamp(baseLookY + readingSaccadeY, -1, 1);

      const blink = getBlinkAmount(t);
      const smileOpen = sampleTrack(t, [
        [0.0, 0.2],
        [2.85, 0.2],
        [3.4, 0.45],
        [4.3, 1.0],
        [7.2, 1.0],
        [8.0, 0.45],
        [8.65, 0.2],
        [9.6, 0.2],
      ]);
      const browLift = sampleTrack(t, [
        [0.0, 0.0],
        [2.75, 0.0],
        [3.15, 0.55],
        [4.4, 0.9],
        [7.15, 0.9],
        [8.25, 0.15],
        [8.65, 0.0],
        [9.6, 0.0],
      ]);

      // 3. Forward Kinematics Right Arm (zero elbow flip across body!)
      const tapR = typingActive * Math.sin(twoPi * 32 * phase + 1.9) * 4.0;
      const tapL = typingActive * Math.sin(twoPi * 32 * phase - 0.9) * 3.4;

      const cardPresentFloat =
        smoothstep(4.5, 4.9, t) * (1 - smoothstep(7.0, 7.5, t));

      const shoulderDegR =
        sampleTrack(t, [
          [0.0, 96],
          [2.9, 96],
          [3.28, 128],
          [3.66, 144],
          [4.15, 140],
          [4.65, 136],
          [7.25, 136],
          [7.75, 140],
          [8.12, 144],
          [8.48, 124],
          [8.78, 96],
          [9.6, 96],
        ]) +
        typingActive * Math.sin(twoPi * 16 * phase) * 2.5 +
        cardPresentFloat * Math.sin(twoPi * 4 * phase) * 2.2;

      const forearmDegR =
        sampleTrack(t, [
          [0.0, 8],
          [2.9, 8],
          [3.28, 52],
          [3.66, 112],
          [4.15, 188],
          [4.65, 258],
          [7.25, 258],
          [7.75, 185],
          [8.12, 112],
          [8.48, 46],
          [8.78, 8],
          [9.6, 8],
        ]) +
        tapR +
        cardPresentFloat * Math.cos(twoPi * 4 * phase) * 2.8;

      const ex = SHOULDER_R.x + Math.cos(degToRad(shoulderDegR)) * UPPER_LEN_R;
      const ey = SHOULDER_R.y + Math.sin(degToRad(shoulderDegR)) * UPPER_LEN_R;
      const wx = ex + Math.cos(degToRad(forearmDegR)) * LOWER_LEN_R;
      const wy = ey + Math.sin(degToRad(forearmDegR)) * LOWER_LEN_R;

      // 4. ID Card state: resting neatly by knee (wx~103, wy~290 at t=3.66) vs held up (~115, 203)
      const holdingCard =
        smoothstep(3.62, 3.74, t) * (1 - smoothstep(8.05, 8.18, t));
      const cardX = lerp(69, wx - 34, holdingCard);
      const cardY = lerp(282, wy - 8, holdingCard);
      const cardRot = lerp(
        -10,
        -4 + cardPresentFloat * Math.sin(twoPi * 4 * phase) * 2.0,
        holdingCard
      );
      const cardScale = lerp(0.84, 1.0, holdingCard);

      // 5. Camera Zoom smoothly onto TechRavisha ID Card
      const zoomAmt =
        smoothstep(4.75, 5.55, t) * (1 - smoothstep(6.55, 7.35, t));
      const zoomEased = easeInOutCubic(zoomAmt);
      const Z = 1 + zoomEased * 1.48;
      const focusX = 82;
      const focusY = 194;
      const camTx = lerp(focusX, 200, zoomEased) - focusX * Z;
      const camTy = lerp(focusY, 198, zoomEased) - focusY * Z;

      if (cameraRef.current) {
        cameraRef.current.setAttribute(
          'transform',
          `translate(${camTx.toFixed(2)} ${camTy.toFixed(2)}) scale(${Z.toFixed(4)})`
        );
      }

      if (shineRef.current) {
        const shineProgress = clamp((t - 5.25) / 1.15, 0, 1);
        const shineVisible = t >= 5.25 && t <= 6.45 ? 1 : 0;
        const shineX = lerp(-60, 130, easeInOutCubic(shineProgress));
        shineRef.current.setAttribute('opacity', String(shineVisible * 0.72));
        shineRef.current.setAttribute(
          'transform',
          `translate(${shineX.toFixed(1)} 0)`
        );
      }

      // 6. Body & Backpack breathing
      const bodyBob = breath * 1.2;
      if (bodyRef.current) {
        bodyRef.current.setAttribute(
          'transform',
          `translate(0 ${bodyBob.toFixed(2)})`
        );
      }
      if (backpackRef.current) {
        backpackRef.current.setAttribute(
          'transform',
          `translate(0 ${(bodyBob * 1.15).toFixed(2)}) rotate(${(-headTurn * 1.5).toFixed(2)} 145 240)`
        );
      }
      if (shadowRef.current) {
        const sScale = 1 - breath * 0.02;
        shadowRef.current.setAttribute(
          'transform',
          `translate(204 352) scale(${sScale.toFixed(3)} 1) translate(-204 -352)`
        );
      }

      if (laptopGlowRef.current) {
        const glowPulse =
          typingActive * (0.45 + 0.15 * Math.sin(twoPi * 20 * phase)) + 0.12;
        laptopGlowRef.current.setAttribute('opacity', glowPulse.toFixed(2));
      }

      // 7. Head & 3D Facial Parallax (+ Glasses parallax depth!)
      if (headRef.current) {
        headRef.current.setAttribute(
          'transform',
          `translate(0 ${headY.toFixed(2)}) rotate(${headTilt.toFixed(2)} 196 196)`
        );
      }
      const parallaxX = headTurn * 8.2;
      if (faceParallaxRef.current) {
        faceParallaxRef.current.setAttribute(
          'transform',
          `translate(${parallaxX.toFixed(2)} 0)`
        );
      }
      if (glassesParallaxRef.current) {
        // Glasses sit slightly forward of eyes -> extra subtle 3D parallax!
        glassesParallaxRef.current.setAttribute(
          'transform',
          `translate(${(parallaxX * 1.14).toFixed(2)} 0)`
        );
      }
      if (earLRef.current) {
        const earLScale = 1 - Math.max(0, headTurn) * 0.18;
        earLRef.current.setAttribute(
          'transform',
          `translate(${(parallaxX * 0.25).toFixed(2)} 0) translate(129 144) scale(${earLScale.toFixed(3)} 1) translate(-129 -144)`
        );
      }
      if (earRRef.current) {
        const earRScale = 1 - Math.max(0, -headTurn) * 0.18;
        earRRef.current.setAttribute(
          'transform',
          `translate(${(parallaxX * 0.25).toFixed(2)} 0) translate(263 144) scale(${earRScale.toFixed(3)} 1) translate(-263 -144)`
        );
      }
      if (hairBounceRef.current) {
        const hairShiftX = headTurn * 3.4;
        const hairShiftY = -typingHeadBob * 0.35;
        hairBounceRef.current.setAttribute(
          'transform',
          `translate(${hairShiftX.toFixed(2)} ${hairShiftY.toFixed(2)})`
        );
      }

      // 8. Realistic Eyes: Irises, Blinks, Duchenne Cheek-Squish, Brows & Smile
      const pupilDx = lookX * 5.6;
      const pupilDy = lookY * 5.0;
      if (pupilLRef.current) {
        pupilLRef.current.setAttribute(
          'transform',
          `translate(${pupilDx.toFixed(2)} ${pupilDy.toFixed(2)})`
        );
      }
      if (pupilRRef.current) {
        pupilRRef.current.setAttribute(
          'transform',
          `translate(${pupilDx.toFixed(2)} ${pupilDy.toFixed(2)})`
        );
      }

      const eyeSquishY = 1 - smileOpen * 0.04;
      if (eyeScaleLRef.current) {
        eyeScaleLRef.current.setAttribute(
          'transform',
          `translate(170 136) scale(1 ${eyeSquishY.toFixed(3)}) translate(-170 -136)`
        );
      }
      if (eyeScaleRRef.current) {
        eyeScaleRRef.current.setAttribute(
          'transform',
          `translate(222 136) scale(1 ${eyeSquishY.toFixed(3)}) translate(-222 -136)`
        );
      }

      const topLidDrop = blink * 28;
      const botLidLift = blink * 11 + smileOpen * 2.3;
      if (lidTopLRef.current) {
        lidTopLRef.current.setAttribute('transform', `translate(0 ${topLidDrop.toFixed(2)})`);
      }
      if (lidTopRRef.current) {
        lidTopRRef.current.setAttribute('transform', `translate(0 ${topLidDrop.toFixed(2)})`);
      }
      if (lidBotLRef.current) {
        lidBotLRef.current.setAttribute('transform', `translate(0 ${(-botLidLift).toFixed(2)})`);
      }
      if (lidBotRRef.current) {
        lidBotRRef.current.setAttribute('transform', `translate(0 ${(-botLidLift).toFixed(2)})`);
      }

      const browY = -browLift * 4.0 + typingActive * 0.9 + blink * 1.4;
      const browTilt = browLift * 4;
      if (browLRef.current) {
        browLRef.current.setAttribute(
          'transform',
          `translate(0 ${browY.toFixed(2)}) rotate(${(-browTilt).toFixed(2)} 170 107)`
        );
      }
      if (browRRef.current) {
        browRRef.current.setAttribute(
          'transform',
          `translate(0 ${browY.toFixed(2)}) rotate(${browTilt.toFixed(2)} 222 107)`
        );
      }

      const mW = lerp(11.5, 18, smileOpen);
      const mDrop = lerp(4.8, 14, smileOpen);
      const mCy = 166;
      const mCx = 196;
      if (mouthPathRef.current) {
        mouthPathRef.current.setAttribute(
          'd',
          `M ${(mCx - mW).toFixed(1)} ${mCy} Q ${mCx} ${(mCy + 2).toFixed(1)} ${(mCx + mW).toFixed(1)} ${mCy} Q ${mCx} ${(mCy + mDrop * 1.42).toFixed(1)} ${(mCx - mW).toFixed(1)} ${mCy} Z`
        );
      }
      if (mouthTeethRef.current) {
        mouthTeethRef.current.setAttribute(
          'opacity',
          clamp((smileOpen - 0.15) * 1.25, 0, 1).toFixed(2)
        );
      }
      if (mouthTongueRef.current) {
        mouthTongueRef.current.setAttribute(
          'opacity',
          clamp((smileOpen - 0.25) * 1.35, 0, 1).toFixed(2)
        );
      }

      const blushOp = lerp(0.4, 0.7, smileOpen);
      if (cheekLRef.current) cheekLRef.current.setAttribute('opacity', blushOp.toFixed(2));
      if (cheekRRef.current) cheekRRef.current.setAttribute('opacity', blushOp.toFixed(2));

      // 9. Left Typing Arm (Yellow hoodie sleeve)
      const armLBob = tapL * 0.65;
      if (armLRef.current) {
        armLRef.current.setAttribute(
          'transform',
          `rotate(${(tapL * 0.8).toFixed(2)} 232 218)`
        );
      }
      if (forearmLRef.current) {
        forearmLRef.current.setAttribute(
          'transform',
          `translate(0 ${(armLBob * 0.5).toFixed(2)})`
        );
      }
      if (handLRef.current) {
        handLRef.current.setAttribute(
          'transform',
          `translate(0 ${tapL.toFixed(2)})`
        );
      }

      if (keySparkLRef.current) {
        const sL = typingActive * Math.max(0, -Math.sin(twoPi * 32 * phase - 0.9));
        keySparkLRef.current.setAttribute('opacity', (sL * 0.85).toFixed(2));
      }
      if (keySparkRRef.current) {
        const sR = typingActive * Math.max(0, -Math.sin(twoPi * 32 * phase + 1.9));
        keySparkRRef.current.setAttribute('opacity', (sR * 0.85).toFixed(2));
      }

      // 10. Right Arm Bones & Card Grip
      if (upperArmRRef.current) {
        upperArmRRef.current.setAttribute(
          'd',
          `M ${SHOULDER_R.x} ${SHOULDER_R.y} L ${ex.toFixed(1)} ${ey.toFixed(1)}`
        );
      }
      if (forearmRRef.current) {
        forearmRRef.current.setAttribute(
          'd',
          `M ${ex.toFixed(1)} ${ey.toFixed(1)} L ${wx.toFixed(1)} ${wy.toFixed(1)}`
        );
      }
      if (cuffRRef.current) {
        cuffRRef.current.setAttribute(
          'transform',
          `translate(${wx.toFixed(1)} ${wy.toFixed(1)}) rotate(${forearmDegR.toFixed(1)})`
        );
      }

      const handAngle = lerp(forearmDegR * 0.15, cardRot + 6, holdingCard);
      if (backFingersRRef.current) {
        backFingersRRef.current.setAttribute(
          'transform',
          `translate(${wx.toFixed(1)} ${wy.toFixed(1)}) rotate(${handAngle.toFixed(1)})`
        );
        backFingersRRef.current.setAttribute('opacity', holdingCard > 0.2 ? '1' : '0');
      }
      if (palmThumbRRef.current) {
        palmThumbRRef.current.setAttribute(
          'transform',
          `translate(${wx.toFixed(1)} ${wy.toFixed(1)}) rotate(${handAngle.toFixed(1)})`
        );
      }

      if (idCardRef.current) {
        idCardRef.current.setAttribute(
          'transform',
          `translate(${cardX.toFixed(2)} ${cardY.toFixed(2)}) rotate(${cardRot.toFixed(2)}) scale(${cardScale.toFixed(3)})`
        );
      }
      if (cardTableShadowRef.current) {
        cardTableShadowRef.current.setAttribute(
          'opacity',
          ((1 - holdingCard) * 0.35).toFixed(2)
        );
      }
    };

    if (prefersReduced) {
      applyPose(5.9);
      return undefined;
    }

    const tick = (now) => {
      const elapsedSec = ((now - startTime) % CYCLE_MS) / 1000;
      applyPose(elapsedSec);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="login-hero-scene-wrap">
      <div
        className="login-hero-viewport"
        aria-label="Animated character typing on laptop and showing TechRavisha ID card"
      >
        <svg
          viewBox="0 0 400 400"
          className="login-hero-svg"
          role="img"
          aria-label="TechRavisha animated 3D hero character with glasses and yellow hoodie"
        >
          <defs>
            {/* Soft Studio Indigo Backdrop matching uploaded video tone */}
            <radialGradient id="heroStudioBg" cx="50%" cy="42%" r="68%">
              <stop offset="0%" stopColor="#656AC7" />
              <stop offset="55%" stopColor="#5257B3" />
              <stop offset="100%" stopColor="#3B4096" />
            </radialGradient>

            <radialGradient id="heroHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#9DA2FF" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#5257B3" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="heroFloorShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#121647" stopOpacity="0.58" />
              <stop offset="70%" stopColor="#1E2468" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#1E2468" stopOpacity="0" />
            </radialGradient>

            {/* Pixar Warm 3D Skin */}
            <radialGradient id="heroSkinGrad" cx="44%" cy="38%" r="62%">
              <stop offset="0%" stopColor="#FFE6D4" />
              <stop offset="58%" stopColor="#FFC9AA" />
              <stop offset="100%" stopColor="#EC9D7C" />
            </radialGradient>

            <linearGradient id="heroNeckGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D68767" />
              <stop offset="100%" stopColor="#F5B293" />
            </linearGradient>

            <radialGradient id="heroCheekBlush" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FF716C" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#FF716C" stopOpacity="0" />
            </radialGradient>

            {/* Layered Chocolate Brown 3D Hair */}
            <linearGradient id="heroBrownHair" x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#634A42" />
              <stop offset="48%" stopColor="#3F2D27" />
              <stop offset="100%" stopColor="#261A16" />
            </linearGradient>

            <linearGradient id="heroBrownHairDark" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#362621" />
              <stop offset="100%" stopColor="#1C120F" />
            </linearGradient>

            <radialGradient id="heroIrisGrad" cx="45%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#8C532B" />
              <stop offset="65%" stopColor="#522B14" />
              <stop offset="100%" stopColor="#2E1608" />
            </radialGradient>

            {/* Sunny Yellow Zip Hoodie */}
            <linearGradient id="heroYellowHoodie" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#FFD55E" />
              <stop offset="52%" stopColor="#FFB030" />
              <stop offset="100%" stopColor="#EA831A" />
            </linearGradient>

            <linearGradient id="heroYellowHoodDark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59B23" />
              <stop offset="100%" stopColor="#CC6D14" />
            </linearGradient>

            {/* Red-Orange 3D Backpack */}
            <linearGradient id="heroBagRed" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#F26744" />
              <stop offset="58%" stopColor="#D64428" />
              <stop offset="100%" stopColor="#A62D18" />
            </linearGradient>

            <linearGradient id="heroBagStrap" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E65236" />
              <stop offset="100%" stopColor="#AD311C" />
            </linearGradient>

            {/* Navy Jeans */}
            <linearGradient id="heroNavyJeans" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#434F73" />
              <stop offset="58%" stopColor="#2E3754" />
              <stop offset="100%" stopColor="#1E243B" />
            </linearGradient>

            {/* Orange Sneakers */}
            <linearGradient id="heroSneakerOrange" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFBC58" />
              <stop offset="65%" stopColor="#F2912B" />
              <stop offset="100%" stopColor="#CF6F17" />
            </linearGradient>

            {/* Purple 3D Laptop */}
            <linearGradient id="heroLaptopLid" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A396FF" />
              <stop offset="55%" stopColor="#6D5BE8" />
              <stop offset="100%" stopColor="#4E3CC7" />
            </linearGradient>

            <radialGradient id="heroLaptopScreenGlow" cx="50%" cy="60%" r="55%">
              <stop offset="0%" stopColor="#C4E0FF" stopOpacity="0.82" />
              <stop offset="60%" stopColor="#91A7FF" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#6D5BE8" stopOpacity="0" />
            </radialGradient>

            {/* ID Card Gradients & Clips */}
            <linearGradient id="heroCardHeader" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6C5CE7" />
              <stop offset="100%" stopColor="#4B5CF2" />
            </linearGradient>

            <linearGradient id="heroCardShineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <filter id="cardDropShadow" x="-25%" y="-25%" width="150%" height="160%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#151D66" floodOpacity="0.38" />
            </filter>

            <filter id="softClayShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="#161947" floodOpacity="0.28" />
            </filter>

            <clipPath id="clipEyeL">
              <ellipse cx="170" cy="136" rx="17" ry="18.5" />
            </clipPath>
            <clipPath id="clipEyeR">
              <ellipse cx="222" cy="136" rx="17" ry="18.5" />
            </clipPath>
            <clipPath id="clipIdCard">
              <rect x="-44" y="-28" width="88" height="56" rx="6.5" />
            </clipPath>
          </defs>

          {/* Seamless Studio Backdrop */}
          <rect x="-40" y="-40" width="480" height="480" fill="url(#heroStudioBg)" />

          {/* Animated Camera Container */}
          <g ref={cameraRef}>
            <circle cx="202" cy="208" r="160" fill="url(#heroHalo)" />

            {/* Floor Contact Shadow */}
            <ellipse
              ref={shadowRef}
              cx="204"
              cy="352"
              rx="116"
              ry="17"
              fill="url(#heroFloorShadow)"
            />

            {/* Resting ID Card Floor Shadow */}
            <ellipse
              ref={cardTableShadowRef}
              cx="70"
              cy="312"
              rx="32"
              ry="6"
              fill="#121647"
              opacity="0.35"
            />

            {/* RED-ORANGE 3D BACKPACK (visibly peeking behind his left/back shoulder!) */}
            <g ref={backpackRef} filter="url(#softClayShadow)">
              {/* Yellow top cinch knot/loop */}
              <ellipse cx="134" cy="177" rx="8.5" ry="9.5" fill="#FFCA4D" />
              <rect x="129" y="183" width="10" height="6" rx="3" fill="#EA8E22" />

              {/* Main Red-Orange Backpack Body */}
              <path
                d="M 118 205 C 109 224 108 260 124 274 C 138 286 159 282 164 265 L 161 196 C 148 186 127 190 118 205 Z"
                fill="url(#heroBagRed)"
              />
              {/* Yellow Zipper Trim Stripe */}
              <path
                d="M 114 226 Q 134 222 152 225"
                fill="none"
                stroke="#FFD157"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              {/* Side Pocket with Yellow Flap Trim */}
              <path
                d="M 118 238 C 114 250 118 266 130 268 C 138 270 144 264 143 248 C 142 238 124 234 118 238 Z"
                fill="#C43820"
              />
              <path
                d="M 116 244 L 138 242 M 117 255 L 136 254"
                fill="none"
                stroke="#FFD157"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              {/* Loose Strap Tail */}
              <rect x="148" y="274" width="7" height="16" rx="2.5" fill="#D14328" />
            </g>

            {/* CHARACTER TORSO & LEGS GROUP */}
            <g ref={bodyRef}>
              {/* Back Navy Jeans Leg */}
              <path
                d="M 166 286 C 122 288 106 314 134 334 C 156 348 192 343 206 326 L 195 294 Z"
                fill="url(#heroNavyJeans)"
              />
              {/* Back Orange Sneaker with White Sole */}
              <g transform="translate(220 326) rotate(-8)">
                <rect x="-21" y="-12" width="43" height="23" rx="11" fill="url(#heroSneakerOrange)" />
                <path d="M -21 4 Q 1 13 22 4 L 21 10 Q 1 17 -20 10 Z" fill="#FFFDF7" />
                <path d="M -6 -10 L 6 -10 M -5 -6 L 7 -6" stroke="#FCE3BA" strokeWidth="2.3" strokeLinecap="round" />
              </g>

              {/* Front Navy Jeans Leg */}
              <path
                d="M 186 288 C 234 282 272 302 256 328 C 242 348 192 346 158 331 C 148 326 154 298 186 288 Z"
                fill="url(#heroNavyJeans)"
              />
              <path
                d="M 164 328 C 194 336 228 332 246 318"
                fill="none"
                stroke="#4D5B85"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.55"
              />
              {/* Front Orange Sneaker with Crisp White Sole */}
              <g transform="translate(154 327) rotate(6)">
                <rect x="-22" y="-12" width="45" height="24" rx="12" fill="url(#heroSneakerOrange)" />
                <path d="M -22 5 Q 1 14 23 5 L 22 11 Q 1 18 -21 11 Z" fill="#FFFDF7" />
                <path d="M -8 -10 L 4 -10 M -7 -6 L 5 -6" stroke="#FCE3BA" strokeWidth="2.3" strokeLinecap="round" />
              </g>

              {/* Left Arm (Yellow hoodie sleeve on laptop) */}
              <g ref={armLRef}>
                <path
                  d="M 228 218 C 246 230 250 248 242 263"
                  fill="none"
                  stroke="#EB891F"
                  strokeWidth="22"
                  strokeLinecap="round"
                />
                <g ref={forearmLRef}>
                  <path
                    d="M 242 251 L 238 267"
                    fill="none"
                    stroke="#FFB538"
                    strokeWidth="20"
                    strokeLinecap="round"
                  />
                  <g ref={handLRef}>
                    <ellipse cx="238" cy="268" rx="9.5" ry="7.5" fill="url(#heroSkinGrad)" />
                    <path
                      d="M 231 271 Q 238 274 245 270"
                      fill="none"
                      stroke="#DE8F6F"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </g>
                </g>
              </g>

              {/* Sunny-Yellow Zip Hoodie Body */}
              <path
                d="M 155 212 C 153 201 174 196 198 196 C 222 196 243 201 241 212 L 246 282 C 246 293 224 299 198 299 C 172 299 150 293 150 282 Z"
                fill="url(#heroYellowHoodie)"
              />
              {/* Soft Front Zipper Line + Pull Tab */}
              <line
                x1="198"
                y1="218"
                x2="198"
                y2="297"
                stroke="#FFF7DE"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.88"
              />
              <rect x="195.5" y="220" width="5" height="7" rx="1.8" fill="#E2E8F0" />

              {/* Backpack Shoulder Straps over Yellow Hoodie */}
              <path
                d="M 164 199 C 154 222 152 256 160 284"
                fill="none"
                stroke="url(#heroBagStrap)"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <path
                d="M 230 200 C 236 222 238 248 232 272"
                fill="none"
                stroke="url(#heroBagStrap)"
                strokeWidth="8.5"
                strokeLinecap="round"
              />

              {/* Cozy Draped Yellow Hood Behind Neck */}
              <path
                d="M 152 204 Q 198 232 240 204 C 244 190 222 184 198 184 C 174 184 148 190 152 204 Z"
                fill="url(#heroYellowHoodDark)"
              />
              <path
                d="M 158 203 Q 198 225 236 203"
                fill="none"
                stroke="#FFE084"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.65"
              />

              {/* Neck */}
              <rect x="186" y="185" width="24" height="22" rx="10" fill="url(#heroNeckGrad)" />
            </g>

            {/* PURPLE 3D LAPTOP ON LAP */}
            <g>
              <ellipse
                ref={laptopGlowRef}
                cx="226"
                cy="244"
                rx="58"
                ry="44"
                fill="url(#heroLaptopScreenGlow)"
                opacity="0.45"
                style={{ mixBlendMode: 'screen' }}
              />

              <path
                d="M 178 270 L 266 266 L 284 282 L 194 288 Z"
                fill="#5846D4"
                stroke="#7D6DF2"
                strokeWidth="1.5"
              />
              <path d="M 192 272 L 260 269 L 271 278 L 201 282 Z" fill="#272262" />

              <circle ref={keySparkLRef} cx="238" cy="272" r="5" fill="#B8D4FF" opacity="0" />
              <circle ref={keySparkRRef} cx="204" cy="274" r="5" fill="#B8D4FF" opacity="0" />

              <path
                d="M 260 205 Q 262 197 271 198 L 336 206 Q 344 207 341 216 L 323 277 Q 321 283 313 282 L 264 277 Q 257 276 259 268 Z"
                fill="url(#heroLaptopLid)"
              />
              <path
                d="M 261 206 Q 263 198 271 199 L 335 207"
                fill="none"
                stroke="#BEB5FF"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d="M 301 229 Q 302 238 311 239 Q 302 240 301 249 Q 300 240 291 239 Q 300 238 301 229 Z"
                fill="#FFFFFF"
                opacity="0.94"
              />
            </g>

            {/* ARTICULATED HEAD GROUP */}
            <g ref={headRef}>
              {/* Back Chocolate-Brown Hair Volume */}
              <path
                d="M 122 146 C 114 110 128 68 164 52 C 188 42 222 46 244 64 C 268 84 274 118 266 146 Z"
                fill="url(#heroBrownHairDark)"
              />

              {/* Ears */}
              <g ref={earLRef}>
                <ellipse cx="129" cy="144" rx="13.5" ry="17" fill="#F6B493" />
                <path
                  d="M 127 137 Q 123 144 129 151"
                  fill="none"
                  stroke="#D98B6A"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </g>
              <g ref={earRRef}>
                <ellipse cx="263" cy="144" rx="13.5" ry="17" fill="#F6B493" />
                <path
                  d="M 265 137 Q 269 144 263 151"
                  fill="none"
                  stroke="#D98B6A"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </g>

              {/* Main 3D Rounded Pixar Face */}
              <path
                d="M 134 134 C 132 94 156 72 196 72 C 236 72 260 94 258 134 C 256 174 231 196 196 196 C 161 196 136 174 134 134 Z"
                fill="url(#heroSkinGrad)"
              />

              {/* Facial Features Container (with 3D parallax) */}
              <g ref={faceParallaxRef}>
                {/* Rosy Cheeks */}
                <ellipse ref={cheekLRef} cx="155" cy="154" rx="14.5" ry="9" fill="url(#heroCheekBlush)" opacity="0.42" />
                <ellipse ref={cheekRRef} cx="237" cy="154" rx="14.5" ry="9" fill="url(#heroCheekBlush)" opacity="0.42" />

                {/* LEFT EYE */}
                <g ref={eyeScaleLRef}>
                  <g clipPath="url(#clipEyeL)">
                    <ellipse cx="170" cy="136" rx="17" ry="18.5" fill="#FFFFFF" />
                    <ellipse cx="170" cy="118" rx="18" ry="6.5" fill="#DCE2F5" opacity="0.55" />

                    <g ref={pupilLRef}>
                      <circle cx="170" cy="136" r="10.8" fill="url(#heroIrisGrad)" />
                      <circle cx="170" cy="136" r="6" fill="#130D0B" />
                      <circle cx="165.5" cy="130.8" r="3.4" fill="#FFFFFF" />
                      <circle cx="175" cy="140.5" r="1.5" fill="#FFFFFF" opacity="0.9" />
                    </g>

                    <g ref={lidTopLRef}>
                      <rect x="145" y="90" width="50" height="27" fill="#F2AE8F" />
                      <path d="M 149 117 Q 170 121 191 117" fill="none" stroke="#22191C" strokeWidth="2.6" strokeLinecap="round" />
                    </g>
                    <g ref={lidBotLRef}>
                      <rect x="145" y="154" width="50" height="28" fill="#F8BA9D" />
                    </g>
                  </g>
                  <path
                    d="M 154 128 Q 170 115 186 128"
                    fill="none"
                    stroke="#2A1C19"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </g>

                {/* RIGHT EYE */}
                <g ref={eyeScaleRRef}>
                  <g clipPath="url(#clipEyeR)">
                    <ellipse cx="222" cy="136" rx="17" ry="18.5" fill="#FFFFFF" />
                    <ellipse cx="222" cy="118" rx="18" ry="6.5" fill="#DCE2F5" opacity="0.55" />

                    <g ref={pupilRRef}>
                      <circle cx="222" cy="136" r="10.8" fill="url(#heroIrisGrad)" />
                      <circle cx="222" cy="136" r="6" fill="#130D0B" />
                      <circle cx="217.5" cy="130.8" r="3.4" fill="#FFFFFF" />
                      <circle cx="227" cy="140.5" r="1.5" fill="#FFFFFF" opacity="0.9" />
                    </g>

                    <g ref={lidTopRRef}>
                      <rect x="197" y="90" width="50" height="27" fill="#F2AE8F" />
                      <path d="M 201 117 Q 222 121 243 117" fill="none" stroke="#22191C" strokeWidth="2.6" strokeLinecap="round" />
                    </g>
                    <g ref={lidBotRRef}>
                      <rect x="197" y="154" width="50" height="28" fill="#F8BA9D" />
                    </g>
                  </g>
                  <path
                    d="M 206 128 Q 222 115 238 128"
                    fill="none"
                    stroke="#2A1C19"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </g>

                {/* Curved Eyebrows (resting naturally above round glasses) */}
                <path
                  ref={browLRef}
                  d="M 154 109 Q 170 100 185 107"
                  fill="none"
                  stroke="#2B1D19"
                  strokeWidth="4.8"
                  strokeLinecap="round"
                />
                <path
                  ref={browRRef}
                  d="M 207 107 Q 222 100 238 109"
                  fill="none"
                  stroke="#2B1D19"
                  strokeWidth="4.8"
                  strokeLinecap="round"
                />

                {/* Cute Button Nose */}
                <ellipse cx="196" cy="153" rx="6" ry="4.2" fill="#E89B7C" opacity="0.55" />
                <ellipse cx="196" cy="150" rx="5.8" ry="4" fill="#FBB899" />
                <ellipse cx="194.5" cy="148.8" rx="2.2" ry="1.2" fill="#FFF0E6" opacity="0.85" />

                {/* Animated Smile */}
                <g>
                  <path
                    ref={mouthPathRef}
                    d="M 184 166 Q 196 168 208 166 Q 196 178 184 166 Z"
                    fill="#6E1E26"
                  />
                  <path
                    ref={mouthTeethRef}
                    d="M 182 166.5 Q 196 168.5 210 166.5 Q 207 171.5 196 171.5 Q 185 171.5 182 166.5 Z"
                    fill="#FFFFFF"
                    opacity="0.8"
                  />
                  <ellipse
                    ref={mouthTongueRef}
                    cx="196"
                    cy="177"
                    rx="9"
                    ry="4.5"
                    fill="#FF7D85"
                    opacity="0.8"
                  />
                </g>
              </g>

              {/* SIGNATURE ROUND THIN BLACK GLASSES (slight forward parallax!) */}
              <g ref={glassesParallaxRef}>
                {/* Temple arms curving back to ears */}
                <path d="M 131 133 L 148 135" stroke="#161822" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M 244 135 L 261 133" stroke="#161822" strokeWidth="3.2" strokeLinecap="round" />

                {/* Subtle glass lens shine */}
                <circle cx="170" cy="136" r="21" fill="#FFFFFF" opacity="0.07" />
                <circle cx="222" cy="136" r="21" fill="#FFFFFF" opacity="0.07" />
                <path d="M 157 123 Q 163 119 170 120" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.38" />
                <path d="M 209 123 Q 215 119 222 120" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.38" />

                {/* Nose Bridge */}
                <path
                  d="M 191 135 Q 196 131 201 135"
                  fill="none"
                  stroke="#161822"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />

                {/* Left & Right Round Rims */}
                <circle cx="170" cy="136" r="21.5" fill="none" stroke="#161822" strokeWidth="3.3" />
                <circle cx="222" cy="136" r="21.5" fill="none" stroke="#161822" strokeWidth="3.3" />
              </g>

              {/* Sculpted Layered Chocolate-Brown Hair Locks */}
              <g ref={hairBounceRef}>
                {/* Main swept top crown locks */}
                <path
                  d="M 122 135 C 118 102 130 68 158 56 C 170 43 184 37 195 36 C 192 48 198 52 212 41 C 216 52 224 53 236 46 C 242 56 244 63 254 66 C 268 78 272 106 266 134 C 258 108 242 94 222 93 C 212 103 200 105 186 96 C 170 105 152 100 144 93 C 134 106 128 118 122 135 Z"
                  fill="url(#heroBrownHair)"
                />
                {/* Soft Sculpted Swoop Lock Layers */}
                <path
                  d="M 148 76 C 166 56 196 52 220 68"
                  fill="none"
                  stroke="#7D6056"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  opacity="0.55"
                />
                <path
                  d="M 176 52 C 192 44 208 46 222 55"
                  fill="none"
                  stroke="#8B6E63"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.45"
                />
                {/* Sideburns */}
                <path
                  d="M 129 116 C 127 124 128 131 132 135 C 135 128 135 120 133 114 Z"
                  fill="#2C1E1A"
                />
                <path
                  d="M 263 116 C 265 124 264 131 260 135 C 257 128 257 120 259 114 Z"
                  fill="#2C1E1A"
                />
              </g>
            </g>

            {/* RIGHT ARM UPPER + FOREARM (Sunny-Yellow Hoodie Sleeve, FK Articulated!) */}
            <path
              ref={upperArmRRef}
              d="M 158 218 L 147 262"
              fill="none"
              stroke="#F79E25"
              strokeWidth="23"
              strokeLinecap="round"
            />
            <path
              ref={forearmRRef}
              d="M 147 262 L 195 258"
              fill="none"
              stroke="#FFC24B"
              strokeWidth="20"
              strokeLinecap="round"
            />
            <g ref={cuffRRef} transform="translate(195 258)">
              <rect x="-11" y="-11" width="12" height="22" rx="5" fill="#EA851A" />
            </g>

            {/* Back Fingers */}
            <g ref={backFingersRRef} opacity="0">
              <ellipse cx="-14" cy="-9" rx="7" ry="4" fill="#E39576" />
              <ellipse cx="-16" cy="-1" rx="7" ry="4" fill="#E39576" />
              <ellipse cx="-14" cy="7" rx="7" ry="4" fill="#E39576" />
            </g>

            {/* TECHRAVISHA SMART ID CARD */}
            <g ref={idCardRef} transform="translate(69 282) rotate(-10) scale(0.84)">
              <g clipPath="url(#clipIdCard)" filter="url(#cardDropShadow)">
                <rect x="-44" y="-28" width="88" height="56" rx="6.5" fill="#FFFFFF" />
                <rect x="-44" y="-28" width="88" height="16.5" fill="url(#heroCardHeader)" />
                <text
                  x="0"
                  y="-16.5"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="8.8"
                  fontWeight="800"
                  fontFamily="Inter, system-ui, sans-serif"
                  letterSpacing="0.2"
                >
                  TechRavisha
                </text>

                {/* Mini Avatar matching our Glasses & Yellow Hoodie character! */}
                <rect x="-38" y="-7.5" width="22" height="26" rx="3.5" fill="#EEF0FF" stroke="#D5DBFF" strokeWidth="0.9" />
                <circle cx="-27" cy="2.5" r="5" fill="#FFCAAB" />
                <path d="M -32.5 1.5 Q -27 -5 -21.5 1.5 Q -24 -2.5 -27 -2 Q -30 -2.5 -32.5 1.5 Z" fill="#3A2923" />
                <circle cx="-29" cy="2.8" r="1.7" fill="none" stroke="#161822" strokeWidth="0.7" />
                <circle cx="-25" cy="2.8" r="1.7" fill="none" stroke="#161822" strokeWidth="0.7" />
                <path d="M -35 16 C -35 10 -19 10 -19 16 Z" fill="#FFB030" />

                <rect x="-11" y="-5" width="28" height="3.2" rx="1.6" fill="#475569" opacity="0.82" />
                <rect x="-11" y="1" width="21" height="2.6" rx="1.3" fill="#94A3B8" opacity="0.78" />
                <rect x="-11" y="6.5" width="25" height="2.6" rx="1.3" fill="#94A3B8" opacity="0.6" />
                <rect x="-11" y="12.5" width="15" height="3.5" rx="1.75" fill="#00BFA6" />

                <rect x="24" y="2" width="13" height="10" rx="2" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="0.8" />
                <path d="M 24 7 H 37 M 30.5 2 V 12" stroke="#94A3B8" strokeWidth="0.7" />

                <g ref={shineRef} opacity="0">
                  <polygon points="-30,-32 10,-32 -14,34 -54,34" fill="url(#heroCardShineGrad)" />
                </g>
              </g>
              <rect
                x="-44"
                y="-28"
                width="88"
                height="56"
                rx="6.5"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="0.9"
              />
            </g>

            {/* Right Palm & Thumb */}
            <g ref={palmThumbRRef} transform="translate(195 258)">
              <ellipse cx="2" cy="1" rx="9.5" ry="7.8" fill="url(#heroSkinGrad)" />
              <ellipse cx="-2.5" cy="-3.5" rx="5.2" ry="3.2" fill="#FFE0CC" transform="rotate(-18 -2.5 -3.5)" />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
};

export default LoginHeroScene;
