import React, { useState, useEffect } from 'react';
import heroBoyLaptop from '../assets/hero-boy-laptop.jpg';
import heroBoyIdCard from '../assets/hero-boy-idcard.jpg';

const STAGES = [
  { id: 'working', label: 'Working on Laptop', duration: 2600 },
  { id: 'showing-card', label: 'Showing ID Card', duration: 2200 },
  { id: 'zoom-card', label: 'TechRavisha ID Zoom', duration: 3000 },
  { id: 'pullback', label: 'Returning to Desk', duration: 1350 },
];

export const LoginHeroScene = () => {
  const [stageIndex, setStageIndex] = useState(0);
  const currentStage = STAGES[stageIndex].id;

  useEffect(() => {
    const timer = setTimeout(() => {
      setStageIndex((prev) => (prev + 1) % STAGES.length);
    }, STAGES[stageIndex].duration);
    return () => clearTimeout(timer);
  }, [stageIndex]);

  return (
    <div className="login-hero-scene-wrap">
      <div className={`login-hero-viewport stage-${currentStage}`}>
        {/* Layer 1: Working on Laptop (outer handles transition, inner runs continuous ambient motion) */}
        <div className="hero-frame-layer hero-layer-laptop">
          <img
            src={heroBoyLaptop}
            alt="Character working on purple laptop"
            className="hero-frame hero-ambient-laptop"
            draggable={false}
          />
        </div>

        {/* Layer 2: Holding TechRavisha ID Card & Smooth Camera Zoom / Pullback */}
        <div className="hero-frame-layer hero-layer-idcard">
          <img
            src={heroBoyIdCard}
            alt="Character holding TechRavisha Smart ID Card"
            className="hero-frame hero-ambient-idcard"
            draggable={false}
          />
        </div>

        {/* Subtle Shimmer Sweep on Zoom Stage */}
        <div className="hero-zoom-shine" aria-hidden="true" />
      </div>
    </div>
  );
};

export default LoginHeroScene;
