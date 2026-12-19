import React, { useEffect, useRef, useState } from 'react';

export const LoginHeroScene = () => {
  const videoRef = useRef(null);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;
    try {
      video.currentTime = 0;
    } catch {
      // ignore seek errors before metadata loads
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay may be deferred until first interaction on strict browsers
      });
    }
  }, []);

  return (
    <div className="login-hero-scene-wrap">
      <div className="login-hero-viewport">
        <video
          ref={videoRef}
          className={`login-hero-video ${videoReady ? 'is-ready' : ''}`}
          src="/login-hero.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          controlsList="nodownload noplaybackrate noremoteplayback"
          onLoadedData={() => setVideoReady(true)}
          onCanPlay={() => {
            setVideoReady(true);
            videoRef.current?.play().catch(() => {});
          }}
        />
      </div>
    </div>
  );
};

export default LoginHeroScene;
