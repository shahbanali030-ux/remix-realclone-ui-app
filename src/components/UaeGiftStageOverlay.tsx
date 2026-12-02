import React, { useEffect, useRef } from 'react';
import { resolveAssetUrl } from '../utils/assetRegistry';

export type UaeGiftId =
  | 'uae-royal-yacht'
  | 'uae-burj-al-arab'
  | 'uae-desert-6x6'
  | 'uae-royal-chopper'
  | 'uae-burj-khalifa'
  | 'uae-royal-jet';

export interface UaeGiftMediaSpec {
  id: UaeGiftId;
  name: string;
  videoUrl: string;
  audioUrl: string;
  posterUrl: string;
  durationMs: number;
}

export const UAE_GIFT_MEDIA_SPECS: Record<UaeGiftId, UaeGiftMediaSpec> = {
  'uae-royal-yacht': {
    id: 'uae-royal-yacht',
    name: 'UAE Yacht',
    videoUrl: '/assets/uae_gifts/uae_gift_1.mp4',
    audioUrl: '/assets/uae_gifts/uae_gift_1.mp3',
    posterUrl: '/assets/uae_gifts/uae_gift_1_poster.jpg',
    durationMs: 12200,
  },
  'uae-burj-al-arab': {
    id: 'uae-burj-al-arab',
    name: 'Burj Al Arab',
    videoUrl: '/assets/uae_gifts/uae_gift_2.mp4',
    audioUrl: '/assets/uae_gifts/uae_gift_2.mp3',
    posterUrl: '/assets/uae_gifts/uae_gift_2_poster.jpg',
    durationMs: 12200,
  },
  'uae-desert-6x6': {
    id: 'uae-desert-6x6',
    name: 'Desert 6x6',
    videoUrl: '/assets/uae_gifts/uae_gift_3.mp4',
    audioUrl: '/assets/uae_gifts/uae_gift_3.mp3',
    posterUrl: '/assets/uae_gifts/uae_gift_3_poster.jpg',
    durationMs: 12200,
  },
  'uae-royal-chopper': {
    id: 'uae-royal-chopper',
    name: 'UAE Chopper',
    videoUrl: '/assets/uae_gifts/uae_gift_4.mp4',
    audioUrl: '/assets/uae_gifts/uae_gift_4.mp3',
    posterUrl: '/assets/uae_gifts/uae_gift_4_poster.jpg',
    durationMs: 12200,
  },
  'uae-burj-khalifa': {
    id: 'uae-burj-khalifa',
    name: 'Burj Khalifa',
    videoUrl: '/assets/uae_gifts/uae_gift_5.mp4',
    audioUrl: '/assets/uae_gifts/uae_gift_5.mp3',
    posterUrl: '/assets/uae_gifts/uae_gift_5_poster.jpg',
    durationMs: 12200,
  },
  'uae-royal-jet': {
    id: 'uae-royal-jet',
    name: 'UAE Royal Jet',
    videoUrl: '/assets/uae_gifts/uae_gift_6.mp4',
    audioUrl: '/assets/uae_gifts/uae_gift_6.mp3',
    posterUrl: '/assets/uae_gifts/uae_gift_6_poster.jpg',
    durationMs: 12200,
  },
};

export function isUaeGiftId(giftId: string): giftId is UaeGiftId {
  return giftId in UAE_GIFT_MEDIA_SPECS;
}

export interface UaeGiftStageEvent {
  eventId: string;
  giftId: UaeGiftId;
  giftName: string;
  senderName: string;
  senderAvatar: string;
  recipientLabel: string;
  startedAtMs: number;
}

interface UaeGiftStageOverlayProps {
  event: UaeGiftStageEvent;
  isSoundEnabled: boolean;
  onComplete: (eventId: string) => void;
}

/**
 * Full-Screen Behance UAE National Day SVGA/Video Display + Authentic Sound
 * Feathered cleanly at top and bottom so the real room header, live room set,
 * combo banner, and bottom controls remain visible while playing.
 */
export const UaeGiftStageOverlay: React.FC<UaeGiftStageOverlayProps> = ({
  event,
  isSoundEnabled,
  onComplete,
}) => {
  const spec = UAE_GIFT_MEDIA_SPECS[event.giftId];
  const resolvedPoster = resolveAssetUrl(spec.posterUrl) || spec.posterUrl;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const completedRef = useRef(false);

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (fallbackAudioRef.current) {
      try {
        fallbackAudioRef.current.pause();
        fallbackAudioRef.current.currentTime = 0;
      } catch {
        // Ignore cleanup errors
      }
      fallbackAudioRef.current = null;
    }
    onComplete(event.eventId);
  };

  useEffect(() => {
    completedRef.current = false;
    const videoEl = videoRef.current;

    const startFallbackAudio = () => {
      if (!isSoundEnabled || typeof Audio === 'undefined') return;
      try {
        const audio = new Audio(spec.audioUrl);
        audio.volume = 0.92;
        fallbackAudioRef.current = audio;
        audio.play().catch(() => {});
      } catch {
        // Ignore browser autoplay constraints
      }
    };

    if (videoEl) {
      try {
        videoEl.currentTime = 0;
      } catch {
        // Ignore seek before metadata loaded
      }
      videoEl.volume = 0.95;
      videoEl.muted = !isSoundEnabled;
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          videoEl.muted = true;
          videoEl.play().catch(() => {});
          startFallbackAudio();
        });
      }
    } else {
      startFallbackAudio();
    }

    const safetyTimer = window.setTimeout(() => {
      finishOnce();
    }, spec.durationMs + 400);

    return () => {
      window.clearTimeout(safetyTimer);
      if (fallbackAudioRef.current) {
        try {
          fallbackAudioRef.current.pause();
          fallbackAudioRef.current.currentTime = 0;
        } catch {
          // Ignore
        }
        fallbackAudioRef.current = null;
      }
    };
  }, [event.eventId]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = !isSoundEnabled;
    }
    if (fallbackAudioRef.current) {
      fallbackAudioRef.current.muted = !isSoundEnabled;
    }
  }, [isSoundEnabled]);

  return (
    <div className="absolute inset-0 z-[36] pointer-events-none overflow-hidden flex items-center justify-center select-none">
      {/* Subtle dark stage scrim so the real room seats subtly glow behind the SVGA showcase */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(4, 12, 16, 0.45) 0%, rgba(3, 8, 18, 0.72) 65%, rgba(2, 6, 16, 0.35) 100%)',
        }}
      />

      {/* Exact 592:1280 SVGA Gift Playback Container with feathered top/bottom real-room blend */}
      <div
        className="relative h-full aspect-[592/1280] min-w-full flex items-center justify-center overflow-hidden"
        style={{
          WebkitMaskImage:
            'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.65) 7%, rgba(0,0,0,1) 13%, rgba(0,0,0,1) 83%, rgba(0,0,0,0.6) 91%, rgba(0,0,0,0) 100%)',
          maskImage:
            'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.65) 7%, rgba(0,0,0,1) 13%, rgba(0,0,0,1) 83%, rgba(0,0,0,0.6) 91%, rgba(0,0,0,0) 100%)',
        }}
      >
        <video
          ref={videoRef}
          src={spec.videoUrl}
          poster={resolvedPoster}
          autoPlay
          playsInline
          preload="auto"
          muted={!isSoundEnabled}
          onEnded={finishOnce}
          className="w-full h-full object-cover select-none pointer-events-none"
        />
      </div>
    </div>
  );
};

export default UaeGiftStageOverlay;
