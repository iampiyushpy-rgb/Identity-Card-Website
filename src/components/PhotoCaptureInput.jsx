import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Upload,
  RefreshCw,
  Trash2,
  AlertCircle,
  SwitchCamera,
  Image as ImageIcon,
  VideoOff,
  CheckCircle,
} from 'lucide-react';

export const PhotoCaptureInput = ({
  photoPreview,
  onPhotoSelected,
  onPhotoRemoved,
  photoNumber,
  onPhotoNumberChange,
  error = '',
}) => {
  const [activeTab, setActiveTab] = useState('choose'); // 'choose' or 'click'
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [fileError, setFileError] = useState('');

  // Multi-camera states
  const [availableCameras, setAvailableCameras] = useState([]);
  const [selectedCameraIndex, setSelectedCameraIndex] = useState(0);
  const [facingMode, setFacingMode] = useState('user'); // 'user' or 'environment'
  const [activeStream, setActiveStream] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const nativeCameraInputRef = useRef(null);

  // Helper to safely stop all media tracks
  const stopCameraStream = (skipState = false) => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (!skipState) {
      setActiveStream(null);
      setIsCameraActive(false);
      setCameraLoading(false);
    }
  };

  // Helper to enumerate video input devices
  const getVideoDevices = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return [];
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter((d) => d.kind === 'videoinput');
    } catch (e) {
      return [];
    }
  };

  // Dedicated single useEffect to bind stream to video element
  // Prevents "AbortError: The play() request was interrupted by a new load request"
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!activeStream) {
      if (video.srcObject) {
        video.srcObject = null;
      }
      return;
    }

    // Only assign srcObject if it has genuinely changed
    if (video.srcObject !== activeStream) {
      video.srcObject = activeStream;
      video.setAttribute('playsinline', 'true');
      video.muted = true;

      // Play video with safe catch for transient aborts
      video.play().catch((err) => {
        if (err.name !== 'AbortError') {
          console.warn('Video playback warning:', err);
        }
      });
    }
  }, [activeStream]);

  // Cleanup camera stream when component unmounts
  useEffect(() => {
    return () => {
      stopCameraStream(true);
    };
  }, []);

  // Start camera stream
  const startCamera = async (targetDeviceId = null, targetFacingMode = null) => {
    setCameraError('');
    setCameraLoading(true);

    // Stop existing stream tracks before requesting a new camera
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported by your browser. Please use "Choose Photo".');
      setCameraLoading(false);
      return;
    }

    const mode = targetFacingMode || facingMode;

    try {
      let constraints = { audio: false };

      if (targetDeviceId) {
        constraints.video = {
          deviceId: { exact: targetDeviceId },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        };
      } else {
        constraints.video = {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        };
      }

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (e1) {
        // Fallback with looser constraints in case ideal failed
        try {
          if (targetDeviceId) {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { deviceId: targetDeviceId },
              audio: false,
            });
          } else {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: mode },
              audio: false,
            });
          }
        } catch (e2) {
          // Final fallback: any video
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }
      }

      streamRef.current = stream;
      setActiveStream(stream);
      setIsCameraActive(true);
      setCameraLoading(false);

      if (targetFacingMode) {
        setFacingMode(targetFacingMode);
      }

      // Enumerate devices now that permission is active
      const devList = await getVideoDevices();
      setAvailableCameras(devList);

      const track = stream.getVideoTracks()[0];
      if (track && track.getSettings) {
        const settings = track.getSettings();
        if (settings.deviceId && devList.length > 0) {
          const idx = devList.findIndex((d) => d.deviceId === settings.deviceId);
          if (idx !== -1) {
            setSelectedCameraIndex(idx);
          }
        }
        if (settings.facingMode) {
          setFacingMode(settings.facingMode);
        }
      }
    } catch (err) {
      console.warn('Camera start error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError('Camera access was blocked. Please tap the lock/camera icon in your browser URL bar and allow Camera.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('No camera detected on this device.');
      } else {
        setCameraError('Could not start camera: ' + (err.message || 'Please check permissions'));
      }
      setActiveStream(null);
      setIsCameraActive(false);
      setCameraLoading(false);
    }
  };

  // Switch camera between multiple devices or front/back
  const handleSwitchCamera = async () => {
    if (cameraLoading) return;

    let devList = availableCameras;
    if (devList.length === 0) {
      devList = await getVideoDevices();
      setAvailableCameras(devList);
    }

    if (devList.length > 1) {
      // Cycle to next physical camera on device
      const nextIndex = (selectedCameraIndex + 1) % devList.length;
      setSelectedCameraIndex(nextIndex);
      const nextDev = devList[nextIndex];
      const isBack =
        nextDev.label?.toLowerCase().includes('back') ||
        nextDev.label?.toLowerCase().includes('rear') ||
        nextDev.label?.toLowerCase().includes('environment');
      const newMode = isBack ? 'environment' : 'user';
      setFacingMode(newMode);
      await startCamera(nextDev.deviceId, newMode);
    } else {
      // Toggle front <-> back facing mode
      const nextMode = facingMode === 'user' ? 'environment' : 'user';
      setFacingMode(nextMode);
      await startCamera(null, nextMode);
    }
  };

  const handleSwitchTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'click') {
      startCamera(null, facingMode);
    } else {
      stopCameraStream();
    }
  };

  // Capture current frame from video onto canvas
  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // If using front camera, mirror horizontally for natural portrait
    if (facingMode === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `student_photo_${Date.now()}.jpg`, {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        stopCameraStream();
        onPhotoSelected(file, dataUrl, 'camera');
      },
      'image/jpeg',
      0.92
    );
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFileError('');

    if (!/\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name)) {
      setFileError('Unsupported image format. Please choose a JPG, PNG, WEBP, GIF, or BMP file.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFileError('Photo size exceeds 5MB. Please choose a smaller image.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      onPhotoSelected(file, reader.result, 'upload');
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = () => {
    stopCameraStream();
    setFileError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (nativeCameraInputRef.current) nativeCameraInputRef.current.value = '';
    onPhotoRemoved();
  };

  const isFrontFacing = facingMode === 'user';
  const currentCameraLabel =
    availableCameras[selectedCameraIndex]?.label ||
    (isFrontFacing ? 'Front Camera' : 'Back Camera');

  return (
    <div className="photo-capture-wrapper">
      {typeof onPhotoNumberChange === 'function' && (
        <div className="form-group" style={{ marginBottom: '0.9rem' }}>
          <label className="form-label">Photo No.</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. PH-101"
            value={photoNumber || ''}
            onChange={(e) => onPhotoNumberChange(e.target.value)}
          />
        </div>
      )}

      {/* Photo Tabs: Choose Photo vs Click Photo */}
      <div className="photo-tabs-bar">
        <button
          type="button"
          className={`photo-tab-btn ${activeTab === 'choose' ? 'active' : ''}`}
          onClick={() => handleSwitchTab('choose')}
        >
          <Upload size={16} />
          <span>Choose Photo</span>
        </button>

        <button
          type="button"
          className={`photo-tab-btn ${activeTab === 'click' ? 'active' : ''}`}
          onClick={() => handleSwitchTab('click')}
        >
          <Camera size={16} />
          <span>Click Photo</span>
        </button>
      </div>

      {/* Main Grid: Left Preview Card & Right Input Section */}
      <div className="photo-body-grid">
        {/* Left: Photo Portrait Preview Box */}
        <div className="photo-preview-box-container">
          <div className="photo-preview-box">
            {photoPreview ? (
              <img
                src={photoPreview}
                alt="Student preview"
                className="photo-preview-img"
              />
            ) : (
              <div className="photo-preview-placeholder">
                <ImageIcon size={26} />
                <span>No Photo</span>
              </div>
            )}
          </div>

          {photoPreview && (
            <button
              type="button"
              className="btn btn-secondary btn-sm photo-remove-btn"
              onClick={handleRemove}
              title="Remove selected photo"
            >
              <Trash2 size={13} /> Remove
            </button>
          )}
        </div>

        {/* Right: Tab 1 (Choose Photo) OR Tab 2 (Click Photo) */}
        <div className="photo-controls-container">
          {activeTab === 'choose' && (
            <div className="photo-choose-panel">
              <div
                className="photo-drop-zone"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={26} style={{ color: '#4f46e5', marginBottom: '0.4rem' }} />
                <div style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                  Click to browse from your device
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                  Choose from computer folders or phone gallery
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                  Supported formats: JPG, PNG, WEBP (Max 5MB)
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.gif,.bmp,image/jpeg,image/png,image/webp,image/gif,image/bmp"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </div>
          )}

          {activeTab === 'click' && (
            <div className="photo-click-panel">
              <div className="camera-viewfinder-wrapper">
                {/* Video element is permanently mounted while tab is 'click' */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="camera-video-feed"
                  style={{
                    transform: isFrontFacing ? 'scaleX(-1)' : 'none',
                    display: isCameraActive ? 'block' : 'none',
                  }}
                />

                {/* Live Overlays when Camera is Active */}
                {isCameraActive && (
                  <>
                    <div className="camera-face-guide">
                      <div className="camera-guide-badge">
                        Align student face in oval
                      </div>
                      <div className="camera-guide-oval" />
                    </div>

                    <div className="camera-action-bar">
                      {/* Switch Camera Button */}
                      <button
                        type="button"
                        className="camera-control-pill-btn"
                        onClick={handleSwitchCamera}
                        title={`Switch camera (Active: ${currentCameraLabel})`}
                      >
                        <SwitchCamera size={15} />
                        <span className="camera-btn-text">
                          {availableCameras.length > 1
                            ? `Cam ${selectedCameraIndex + 1}/${availableCameras.length}`
                            : isFrontFacing
                            ? 'Back Cam'
                            : 'Front Cam'}
                        </span>
                      </button>

                      {/* Snap Shutter Button */}
                      <button
                        type="button"
                        className="camera-shutter-btn"
                        onClick={handleCapturePhoto}
                        title="Capture Photo"
                      >
                        <Camera size={18} />
                        <span>Snap Photo</span>
                      </button>

                      {/* Stop Camera Button */}
                      <button
                        type="button"
                        className="camera-control-pill-btn camera-stop-btn"
                        onClick={stopCameraStream}
                        title="Turn off camera"
                      >
                        <VideoOff size={15} />
                      </button>
                    </div>
                  </>
                )}

                {/* Camera Inactive / Loading / Error Overlay */}
                {!isCameraActive && (
                  <div className="camera-viewfinder-placeholder">
                    {cameraLoading ? (
                      <div className="camera-loading-box">
                        <RefreshCw size={26} className="spin-icon" color="#818cf8" />
                        <span style={{ fontSize: '0.85rem', color: '#c7d2fe', marginTop: '0.5rem' }}>
                          Starting camera feed...
                        </span>
                      </div>
                    ) : cameraError ? (
                      <div className="camera-error-box">
                        <AlertCircle size={22} color="#f87171" />
                        <div style={{ fontSize: '0.82rem', color: '#fca5a5', textAlign: 'center', marginTop: '0.35rem' }}>
                          {cameraError}
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => startCamera(null, facingMode)}
                          >
                            <RefreshCw size={13} /> Try Again
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => nativeCameraInputRef.current?.click()}
                          >
                            Launch Phone Camera
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="camera-prompt-box">
                        <Camera size={36} color="#818cf8" style={{ marginBottom: '0.5rem' }} />
                        <div style={{ fontSize: '0.88rem', fontWeight: '600', color: '#ffffff' }}>
                          Camera is currently off
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.7)', marginTop: '0.2rem', marginBottom: '0.85rem' }}>
                          Click below to start live preview
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => startCamera(null, facingMode)}
                          >
                            <Camera size={14} /> Start Camera
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => nativeCameraInputRef.current?.click()}
                          >
                            Phone Camera App
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Native mobile camera fallback input */}
              <input
                ref={nativeCameraInputRef}
                type="file"
                accept="image/*"
                capture="user"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </div>
          )}
        </div>
      </div>

      {(fileError || error) && (
        <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.5rem' }}>
          {fileError || error}
        </div>
      )}
    </div>
  );
};

export default PhotoCaptureInput;
