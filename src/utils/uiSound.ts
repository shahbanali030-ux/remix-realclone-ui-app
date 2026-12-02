/**
 * Web Audio API — UI Feedback Sound Engine
 * Category: UI Feedback (low-volume, crisp, high-fidelity)
 *
 * Synthesizes zero-latency, studio-contoured micro-acoustic button clicks
 * using a dedicated UI Feedback bus (High-Pass 180Hz -> Low-Pass 5.2kHz ->
 * Soft Limiter -> Low-Volume Master Gain).
 */

export type UIFeedbackSoundType =
  | 'tap'
  | 'nav'
  | 'toggle'
  | 'card'
  | 'reward'
  | 'close';

export interface UIFeedbackSoundProfile {
  category: 'ui-feedback';
  subType: UIFeedbackSoundType;
  /** Fundamental start frequency in Hz */
  startFreq: number;
  /** Target pitch-glide frequency in Hz */
  endFreq: number;
  /** Secondary harmonic overtone multiplier */
  harmonicRatio: number;
  /** Envelope peak gain (kept strictly low-volume: 0.032 - 0.055) */
  peakGain: number;
  /** Crisp transient click presence (0.015 - 0.035) */
  transientGain: number;
  /** Total envelope duration in seconds (0.028s - 0.065s) */
  duration: number;
  /** Oscillator waveform */
  waveform: OscillatorType;
}

export const UI_FEEDBACK_PROFILES: Record<UIFeedbackSoundType, UIFeedbackSoundProfile> = {
  tap: {
    category: 'ui-feedback',
    subType: 'tap',
    startFreq: 860,
    endFreq: 1080,
    harmonicRatio: 2.0,
    peakGain: 0.042,
    transientGain: 0.026,
    duration: 0.032,
    waveform: 'sine',
  },
  nav: {
    category: 'ui-feedback',
    subType: 'nav',
    startFreq: 740,
    endFreq: 980,
    harmonicRatio: 1.5,
    peakGain: 0.038,
    transientGain: 0.022,
    duration: 0.036,
    waveform: 'sine',
  },
  toggle: {
    category: 'ui-feedback',
    subType: 'toggle',
    startFreq: 920,
    endFreq: 1240,
    harmonicRatio: 2.0,
    peakGain: 0.045,
    transientGain: 0.028,
    duration: 0.034,
    waveform: 'triangle',
  },
  card: {
    category: 'ui-feedback',
    subType: 'card',
    startFreq: 560,
    endFreq: 820,
    harmonicRatio: 1.5,
    peakGain: 0.044,
    transientGain: 0.024,
    duration: 0.042,
    waveform: 'sine',
  },
  reward: {
    category: 'ui-feedback',
    subType: 'reward',
    startFreq: 1046.5, // C6
    endFreq: 1318.5, // E6
    harmonicRatio: 2.0,
    peakGain: 0.052,
    transientGain: 0.028,
    duration: 0.058,
    waveform: 'sine',
  },
  close: {
    category: 'ui-feedback',
    subType: 'close',
    startFreq: 720,
    endFreq: 510,
    harmonicRatio: 1.5,
    peakGain: 0.035,
    transientGain: 0.02,
    duration: 0.032,
    waveform: 'sine',
  },
};

class UIFeedbackAudioEngine {
  public readonly category = 'ui-feedback' as const;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterInput: BiquadFilterNode | null = null;
  private transientBuffer: AudioBuffer | null = null;
  private lastPlayedAt = 0;
  private enabled = true;

  /**
   * Lazily initializes the Web Audio API context and UI Feedback acoustic bus.
   */
  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      if (!AudioCtx) return null;

      try {
        const ctx = new AudioCtx({ latencyHint: 'interactive' });
        this.ctx = ctx;

        // 1. High-pass filter at 180Hz to remove low-end mud and DC offset thumps
        const highPass = ctx.createBiquadFilter();
        highPass.type = 'highpass';
        highPass.frequency.setValueAtTime(180, ctx.currentTime);
        highPass.Q.setValueAtTime(0.707, ctx.currentTime);

        // 2. Low-pass filter at 5200Hz for silky, high-fidelity crispness without harshness
        const lowPass = ctx.createBiquadFilter();
        lowPass.type = 'lowpass';
        lowPass.frequency.setValueAtTime(5200, ctx.currentTime);
        lowPass.Q.setValueAtTime(0.85, ctx.currentTime);

        // 3. Transparent micro-limiter so rapid button clicks never stack or clip
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.setValueAtTime(-18, ctx.currentTime);
        limiter.knee.setValueAtTime(6, ctx.currentTime);
        limiter.ratio.setValueAtTime(8, ctx.currentTime);
        limiter.attack.setValueAtTime(0.001, ctx.currentTime);
        limiter.release.setValueAtTime(0.04, ctx.currentTime);

        // 4. Master UI Feedback Gain node (calibrated for subtle, low-volume feedback)
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.75, ctx.currentTime);

        highPass.connect(lowPass);
        lowPass.connect(limiter);
        limiter.connect(master);
        master.connect(ctx.destination);

        this.filterInput = highPass;
        this.masterGain = master;
        this.transientBuffer = this.createCrispTransientBuffer(ctx);
      } catch {
        return null;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay restrictions until user interaction completes
      });
    }

    return this.ctx;
  }

  /**
   * Generates a 4.5ms shaped micro-impulse buffer for crisp tactile button contact.
   */
  private createCrispTransientBuffer(ctx: AudioContext): AudioBuffer {
    const durationSeconds = 0.0045;
    const length = Math.max(16, Math.floor(ctx.sampleRate * durationSeconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const progress = i / length;
      // Exponentially decaying Hann-windowed impulse for a clean, crisp click
      const windowEnv = Math.sin(Math.PI * progress) * Math.exp(-progress * 5.5);
      const subtleTexture = (Math.random() * 2 - 1) * 0.65 + Math.sin(progress * Math.PI * 6) * 0.35;
      data[i] = subtleTexture * windowEnv;
    }

    return buffer;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Non-gift UI feedback click sounds are muted ("Sirf gift ka saund rehne do baki band kro saund").
   */
  public play(_subType: UIFeedbackSoundType = 'tap'): void {
    return;
  }

  /**
   * Plays the authentic livestream SVGA gift audio effect:
   * 1. Crystalline Celesta / Bell Harpsichord Arpeggio (C6, E6, G6, C7) with physical bell overtones
   * 2. Sparkling Gold Coin Shower & Metallic Shimmer
   * 3. Sub-Bass Tactile Impact Boom & Whoosh
   * 4. For 24K Rocket, triggers the roaring rocket thruster sound
   */
  public playComboHit(_comboCount = 1, _giftId?: string): void {
    // Gift & combo sending audio muted per user request
    return;
  }
}

export const uiFeedbackAudio = new UIFeedbackAudioEngine();

/**
 * Plays a subtle, crisp, high-fidelity UI feedback click sound.
 */
export function playUIClick(subType: UIFeedbackSoundType = 'tap'): void {
  uiFeedbackAudio.play(subType);
}

/**
 * Plays the authentic livestream SVGA gift audio effect with crystalline bell chime,
 * coin shower, and optional special gift sound (like 24K Rocket).
 */
export function playComboHitSound(comboCount = 1, giftId?: string): void {
  uiFeedbackAudio.playComboHit(comboCount, giftId);
}

function getFruitPartyAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const sharedWindow = window as unknown as { __fruitPartyAudioCtx?: AudioContext };
    if (!sharedWindow.__fruitPartyAudioCtx || sharedWindow.__fruitPartyAudioCtx.state === 'closed') {
      sharedWindow.__fruitPartyAudioCtx = new AudioCtx({ latencyHint: 'interactive' });
    }
    const ctx = sharedWindow.__fruitPartyAudioCtx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
}

/**
 * Unlocks/resumes the shared Fruit Party AudioContext cleanly on user gesture.
 */
export function unlockFruitPartyAudio(): boolean {
  const ctx = getFruitPartyAudioContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx.state === 'running';
}

let fruitPartyOriginalAudio: HTMLAudioElement | null = null;
let fruitPartyOriginalAudioMissing = false;
let fruitPartyAudioDuckTimer: number | null = null;
let fruitPartyLoopTimerId: number | null = null;
let fruitPartyLoopMasterGain: GainNode | null = null;
let fruitPartyLoopRunning = false;
let fruitPartyLoopDuckedUntil = 0;

function stopSynthesizedFruitLoop(): void {
  fruitPartyLoopRunning = false;
  if (fruitPartyLoopTimerId !== null) {
    window.clearInterval(fruitPartyLoopTimerId);
    fruitPartyLoopTimerId = null;
  }
  if (fruitPartyLoopMasterGain) {
    try {
      const ctx = getFruitPartyAudioContext();
      if (ctx) {
        fruitPartyLoopMasterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      }
      fruitPartyLoopMasterGain.disconnect();
    } catch {
      // Ignore
    }
    fruitPartyLoopMasterGain = null;
  }
}

function startSynthesizedFruitLoop(restart = false): void {
  const ctx = getFruitPartyAudioContext();
  if (!ctx) return;

  if (restart && fruitPartyLoopRunning) {
    stopSynthesizedFruitLoop();
  }
  if (fruitPartyLoopRunning) {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return;
  }

  try {
    const now = ctx.currentTime;
    const lowPass = ctx.createBiquadFilter();
    lowPass.type = 'lowpass';
    lowPass.frequency.setValueAtTime(2800, now);
    lowPass.Q.setValueAtTime(0.7, now);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-18, now);
    compressor.knee.setValueAtTime(10, now);
    compressor.ratio.setValueAtTime(4, now);
    compressor.attack.setValueAtTime(0.006, now);
    compressor.release.setValueAtTime(0.1, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.2, now + 0.25);

    lowPass.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    fruitPartyLoopMasterGain = masterGain;
    fruitPartyLoopRunning = true;

    // Warm, bouncy casino-party marimba + bass groove (~120 BPM, 16 steps = 2s cycle)
    const marimbaNotes = [
      523.25, 0, 659.25, 783.99, 0, 659.25, 587.33, 0,
      440.0, 0, 523.25, 659.25, 0, 587.33, 523.25, 0,
    ];
    const warmBass = [
      130.81, 0, 0, 196.0, 130.81, 0, 196.0, 0,
      110.0, 0, 0, 164.81, 146.83, 0, 196.0, 0,
    ];

    let step = 0;
    const stepMs = 125;

    const triggerStep = () => {
      if (!fruitPartyLoopRunning || !fruitPartyLoopMasterGain) return;
      const liveCtx = getFruitPartyAudioContext();
      if (!liveCtx || liveCtx.state !== 'running') return;

      const t = liveCtx.currentTime + 0.012;
      const idx = step % marimbaNotes.length;
      step += 1;

      const targetVol = t < fruitPartyLoopDuckedUntil ? 0.07 : 0.2;
      fruitPartyLoopMasterGain.gain.setTargetAtTime(targetVol, t, 0.05);

      const note = marimbaNotes[idx];
      if (note > 0) {
        const osc = liveCtx.createOscillator();
        const g = liveCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(note, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(g);
        g.connect(lowPass);
        osc.start(t);
        osc.stop(t + 0.21);
      }

      const bass = warmBass[idx];
      if (bass > 0) {
        const bOsc = liveCtx.createOscillator();
        const bGain = liveCtx.createGain();
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(bass, t);
        bGain.gain.setValueAtTime(0.0001, t);
        bGain.gain.linearRampToValueAtTime(0.22, t + 0.012);
        bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        bOsc.connect(bGain);
        bGain.connect(lowPass);
        bOsc.start(t);
        bOsc.stop(t + 0.22);
      }
    };

    triggerStep();
    fruitPartyLoopTimerId = window.setInterval(triggerStep, stepMs);
  } catch {
    fruitPartyLoopRunning = false;
  }
}

/**
 * Starts (or restarts) the Fruit Party audio track once the game board opens
 * and on each new 13-second round. Uses the custom uploaded original audio file if present,
 * otherwise plays the warm casino-party marimba groove.
 */
export function startFruitPartyBgm(restart = false): void {
  if (typeof window === 'undefined') return;
  if (fruitPartyOriginalAudioMissing) {
    startSynthesizedFruitLoop(restart);
    return;
  }

  try {
    if (!fruitPartyOriginalAudio) {
      fruitPartyOriginalAudio = new Audio('/assets/fruit_party/fruit_party_bgm.mp3');
      fruitPartyOriginalAudio.preload = 'auto';
      fruitPartyOriginalAudio.loop = false;
      fruitPartyOriginalAudio.volume = 0.85;
      fruitPartyOriginalAudio.addEventListener('error', () => {
        fruitPartyOriginalAudioMissing = true;
        fruitPartyOriginalAudio = null;
        startSynthesizedFruitLoop(false);
      });
    }
    if (restart) {
      fruitPartyOriginalAudio.currentTime = 0;
    }
    if (fruitPartyOriginalAudio.paused || restart) {
      const p = fruitPartyOriginalAudio.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err: unknown) => {
          const errName = (err as { name?: string } | null)?.name;
          if (errName === 'NotSupportedError' || fruitPartyOriginalAudio?.error) {
            fruitPartyOriginalAudioMissing = true;
            fruitPartyOriginalAudio = null;
            startSynthesizedFruitLoop(restart);
          }
        });
      }
    }
  } catch {
    startSynthesizedFruitLoop(restart);
  }
}

/**
 * Gently ducks Fruit Party track volume briefly during wheel settle.
 */
export function duckFruitPartyBgm(durationSec = 1.6): void {
  if (typeof window === 'undefined') return;
  const ctx = getFruitPartyAudioContext();
  if (ctx) {
    fruitPartyLoopDuckedUntil = Math.max(fruitPartyLoopDuckedUntil, ctx.currentTime + durationSec);
  }
  if (!fruitPartyOriginalAudio) return;
  try {
    fruitPartyOriginalAudio.volume = 0.45;
    if (fruitPartyAudioDuckTimer !== null) {
      window.clearTimeout(fruitPartyAudioDuckTimer);
    }
    fruitPartyAudioDuckTimer = window.setTimeout(() => {
      if (fruitPartyOriginalAudio) {
        fruitPartyOriginalAudio.volume = 0.85;
      }
      fruitPartyAudioDuckTimer = null;
    }, Math.round(durationSec * 1000));
  } catch {
    // Ignore
  }
}

/**
 * Stops and resets the Fruit Party audio track cleanly on mute or modal close.
 */
export function stopFruitPartyBgm(): void {
  stopSynthesizedFruitLoop();
  if (fruitPartyAudioDuckTimer !== null) {
    window.clearTimeout(fruitPartyAudioDuckTimer);
    fruitPartyAudioDuckTimer = null;
  }
  if (fruitPartyOriginalAudio) {
    try {
      fruitPartyOriginalAudio.pause();
      fruitPartyOriginalAudio.currentTime = 0;
    } catch {
      // Ignore
    }
  }
}


/**
 * Plays a realistic multi-layered metallic gold coin & casino chip clink sound when placing a bet in Fruit Party.
 */
export function playCoinBetSound(): void {
  const ctx = getFruitPartyAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // 1. Crisp physical chip impact transient (short high-passed noise burst)
    const bufferSize = Math.floor(ctx.sampleRate * 0.018);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(3600, now);
    bandpass.Q.setValueAtTime(2.5, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.36, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // Helper to trigger a realistic metallic gold coin ring with inharmonic bell partials
    const triggerMetallicCoinRing = (
      startTime: number,
      baseFreq: number,
      peakGain: number,
      duration: number
    ) => {
      const ratios = [1, 1.48, 2.11, 2.76];
      const partialWeights = [1.0, 0.65, 0.45, 0.3];

      ratios.forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        const f = baseFreq * ratio;
        osc.frequency.setValueAtTime(f * 0.96, startTime);
        osc.frequency.exponentialRampToValueAtTime(f, startTime + 0.008);

        const g = peakGain * partialWeights[idx];
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(g, startTime + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration * (1 - idx * 0.14));

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.01);
        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // Ignore
          }
        };
      });
    };

    // Primary coin strike + secondary coin stack clink + tertiary shimmer
    triggerMetallicCoinRing(now, 2320, 0.34, 0.16);
    triggerMetallicCoinRing(now + 0.042, 2880, 0.38, 0.22);
    triggerMetallicCoinRing(now + 0.085, 3420, 0.22, 0.18);
  } catch {
    // Ignore audio errors
  }
}

/**
 * Plays a crisp arcade light-chase tick when the Fruit Party wheel steps across slots.
 */
export function playFruitWheelTickSound(stepIndex = 0): void {
  const ctx = getFruitPartyAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscSub = ctx.createOscillator();
    const gain = ctx.createGain();

    const pitch = 780 + (stepIndex % 8) * 72;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.34, now + 0.038);

    oscSub.type = 'sine';
    oscSub.frequency.setValueAtTime(pitch * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    oscSub.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    oscSub.start(now);
    osc.stop(now + 0.055);
    oscSub.stop(now + 0.055);
    osc.onended = () => {
      try {
        osc.disconnect();
        oscSub.disconnect();
        gain.disconnect();
      } catch {
        // Ignore
      }
    };
  } catch {
    // Ignore
  }
}

/**
 * Plays a celebratory coin shower fanfare when a Fruit Party round finishes.
 */
export function playFruitWinSound(didWin: boolean): void {
  const ctx = getFruitPartyAudioContext();
  if (!ctx) return;

  try {
    duckFruitPartyBgm(didWin ? 2.1 : 1.0);
    const now = ctx.currentTime;
    const notes = didWin
      ? [783.99, 1046.5, 1318.51, 1567.98, 2093.0, 2637.02]
      : [659.25, 587.33, 523.25];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * (didWin ? 0.062 : 0.09);

      osc.type = didWin ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 1.5, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(didWin ? 0.22 : 0.1, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + (didWin ? 0.28 : 0.18));

      osc.connect(gain);
      if (didWin) harmonic.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      harmonic.start(t);
      osc.stop(t + (didWin ? 0.3 : 0.2));
      harmonic.stop(t + (didWin ? 0.3 : 0.2));
      osc.onended = () => {
        try {
          osc.disconnect();
          harmonic.disconnect();
          gain.disconnect();
        } catch {
          // Ignore
        }
      };
    });
  } catch {
    // Ignore
  }
}


/**
 * Classifies a button element into the most fitting UI feedback sound sub-type.
 */
export function classifyButtonSound(buttonEl: HTMLElement): UIFeedbackSoundType {
  const explicitAttr = buttonEl.getAttribute('data-ui-sound') as UIFeedbackSoundType | null;
  if (explicitAttr && explicitAttr in UI_FEEDBACK_PROFILES) {
    return explicitAttr;
  }

  const ariaLabel = (buttonEl.getAttribute('aria-label') || '').toLowerCase();
  const text = (buttonEl.textContent || '').toLowerCase();
  const className = typeof buttonEl.className === 'string' ? buttonEl.className : '';

  if (
    ariaLabel.includes('check-in') ||
    text.includes('+5000') ||
    text.includes('claim') ||
    text.includes('send gift') ||
    text.includes('spin') ||
    className.includes('mission-item-card')
  ) {
    return 'reward';
  }

  if (
    ariaLabel.includes('close') ||
    ariaLabel.includes('minimize') ||
    text === '✕' ||
    text.includes('leave') ||
    text.includes('back')
  ) {
    return 'close';
  }

  if (
    className.includes('room-card-zoom') ||
    ariaLabel.includes('in the room') ||
    text.includes('enter voice room')
  ) {
    return 'card';
  }

  if (
    buttonEl.closest('nav') ||
    ariaLabel.includes('party home') ||
    ariaLabel.includes('moments') ||
    ariaLabel.includes('coin store') ||
    ariaLabel.includes('messages') ||
    ariaLabel.includes('profile')
  ) {
    return 'nav';
  }

  if (
    buttonEl.hasAttribute('aria-pressed') ||
    text === 'popular' ||
    text === 'new'
  ) {
    return 'toggle';
  }

  return 'tap';
}

/**
 * Plays a full-screen VIP Entry Effect sound fanfare & engine/shimmer sweep
 * when an Entry Effect (SVGA / MP4 / 3D Mount) is triggered.
 */
export function playEntryEffectSound(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    // 1. Deep Supercar / Dragon Whoosh & Rev Sweep
    const revOsc = ctx.createOscillator();
    const revFilter = ctx.createBiquadFilter();
    const revGain = ctx.createGain();
    revOsc.type = 'sawtooth';
    revOsc.frequency.setValueAtTime(110, now);
    revOsc.frequency.exponentialRampToValueAtTime(280, now + 0.55);
    revOsc.frequency.exponentialRampToValueAtTime(165, now + 1.45);
    revFilter.type = 'lowpass';
    revFilter.frequency.setValueAtTime(900, now);
    revFilter.frequency.exponentialRampToValueAtTime(2200, now + 0.65);
    revGain.gain.setValueAtTime(0.001, now);
    revGain.gain.linearRampToValueAtTime(0.085, now + 0.12);
    revGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);
    revOsc.connect(revFilter);
    revFilter.connect(revGain);
    revGain.connect(ctx.destination);
    revOsc.start(now);
    revOsc.stop(now + 1.7);

    // 2. Royal Golden Fanfare Arpeggio (C5 - E5 - G5 - C6 - E6)
    const fanfareNotes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    fanfareNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + idx * 0.11;
      const dur = idx === fanfareNotes.length - 1 ? 0.85 : 0.32;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.09, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);

      if (idx === fanfareNotes.length - 1) {
        osc.onended = () => {
          ctx.close().catch(() => {});
        };
      }
    });
  } catch {
    // Ignore audio context restrictions
  }
}

/**
 * Plays a full-screen 3.8s 3D Rocket Ignition, Booster Roar & Supersonic Liftoff Sound Effect
 * synchronized with the Golden Rocket Fleet launch sequence ("roket awaj me").
 */
export function playRocketLaunchSound(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const totalDuration = 3.85;

    // Master soft-limiter compressor so rocket rumble sounds powerful without clipping
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, now);
    compressor.knee.setValueAtTime(8, now);
    compressor.ratio.setValueAtTime(6, now);
    compressor.attack.setValueAtTime(0.003, now);
    compressor.release.setValueAtTime(0.12, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.88, now);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // 1. Synthesize 3.85s contoured brown/pink rocket exhaust noise buffer
    const sampleCount = Math.floor(ctx.sampleRate * totalDuration);
    const noiseBuffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < sampleCount; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.055 * white) / 1.055;
      channel[i] = lastOut * 2.8 + white * 0.24;
    }

    // Deep Thruster Rumble & Liftoff Roar Bus
    const roarSource = ctx.createBufferSource();
    roarSource.buffer = noiseBuffer;
    const roarFilter = ctx.createBiquadFilter();
    roarFilter.type = 'lowpass';
    roarFilter.frequency.setValueAtTime(190, now);
    roarFilter.frequency.exponentialRampToValueAtTime(520, now + 1.0); // Ignition build
    roarFilter.frequency.exponentialRampToValueAtTime(2200, now + 1.55); // Liftoff blast!
    roarFilter.frequency.exponentialRampToValueAtTime(680, now + 3.7); // High-altitude trail
    roarFilter.Q.setValueAtTime(1.15, now);

    const roarGain = ctx.createGain();
    roarGain.gain.setValueAtTime(0.001, now);
    roarGain.gain.linearRampToValueAtTime(0.18, now + 0.25);
    roarGain.gain.linearRampToValueAtTime(0.28, now + 1.05);
    roarGain.gain.linearRampToValueAtTime(0.36, now + 1.45);
    roarGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.78);

    roarSource.connect(roarFilter);
    roarFilter.connect(roarGain);
    roarGain.connect(compressor);
    roarSource.start(now);
    roarSource.stop(now + totalDuration);

    // 2. High-Velocity Rocket Exhaust Crackle & Supersonic Air Whoosh
    const whooshSource = ctx.createBufferSource();
    whooshSource.buffer = noiseBuffer;
    const whooshBand = ctx.createBiquadFilter();
    whooshBand.type = 'bandpass';
    whooshBand.frequency.setValueAtTime(650, now + 0.9);
    whooshBand.frequency.exponentialRampToValueAtTime(2800, now + 1.9);
    whooshBand.frequency.exponentialRampToValueAtTime(950, now + 3.6);
    whooshBand.Q.setValueAtTime(1.6, now);

    const whooshGain = ctx.createGain();
    whooshGain.gain.setValueAtTime(0.0001, now);
    whooshGain.gain.linearRampToValueAtTime(0.04, now + 0.95);
    whooshGain.gain.linearRampToValueAtTime(0.22, now + 1.45);
    whooshGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.65);

    whooshSource.connect(whooshBand);
    whooshBand.connect(whooshGain);
    whooshGain.connect(compressor);
    whooshSource.start(now);
    whooshSource.stop(now + 3.7);

    // 3. Dual Detuned Turbine & Plasma Core Pitch-Ascending Oscillators
    const turbineA = ctx.createOscillator();
    const turbineB = ctx.createOscillator();
    const turbineFilter = ctx.createBiquadFilter();
    const turbineGain = ctx.createGain();

    turbineA.type = 'sawtooth';
    turbineB.type = 'triangle';

    turbineA.frequency.setValueAtTime(64, now);
    turbineA.frequency.exponentialRampToValueAtTime(135, now + 1.02);
    turbineA.frequency.exponentialRampToValueAtTime(590, now + 3.35);

    turbineB.frequency.setValueAtTime(96, now);
    turbineB.frequency.exponentialRampToValueAtTime(204, now + 1.02);
    turbineB.frequency.exponentialRampToValueAtTime(885, now + 3.35);

    turbineFilter.type = 'lowpass';
    turbineFilter.frequency.setValueAtTime(420, now);
    turbineFilter.frequency.exponentialRampToValueAtTime(2400, now + 2.4);

    turbineGain.gain.setValueAtTime(0.0001, now);
    turbineGain.gain.linearRampToValueAtTime(0.085, now + 0.35);
    turbineGain.gain.linearRampToValueAtTime(0.115, now + 1.35);
    turbineGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.45);

    turbineA.connect(turbineFilter);
    turbineB.connect(turbineFilter);
    turbineFilter.connect(turbineGain);
    turbineGain.connect(compressor);

    turbineA.start(now);
    turbineB.start(now);
    turbineA.stop(now + 3.5);
    turbineB.stop(now + 3.5);

    // 4. Orbital Victory Star Shimmer Chord as Rocket Clears Top of Screen (G5 - B5 - D6 - G6)
    const orbitalNotes = [783.99, 987.77, 1174.66, 1567.98];
    orbitalNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + 2.75 + idx * 0.09;
      const dur = idx === orbitalNotes.length - 1 ? 0.72 : 0.36;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.075, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(compressor);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);

      if (idx === orbitalNotes.length - 1) {
        osc.onended = () => {
          ctx.close().catch(() => {});
        };
      }
    });
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

/**
 * Plays the authentic Behance rocket audio track corresponding to Rocket Level 1..5
 * ("5 roket ke jaisa song pure roket me set").
 */
export function playLevelRocketSound(level: number = 1): void {
  if (typeof window === 'undefined') return;
  const validLevel = Math.max(1, Math.min(5, Math.floor(level)));
  const audioSrc = `/assets/room_rocket/rocket_audio_${validLevel}.mp3`;

  try {
    const audio = new Audio(audioSrc);
    audio.volume = 0.85;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Fallback to Web Audio synthesis if HTML5 audio autoplay policy intervenes
        playRocketLaunchSound();
      });
    }
  } catch {
    playRocketLaunchSound();
  }
}


