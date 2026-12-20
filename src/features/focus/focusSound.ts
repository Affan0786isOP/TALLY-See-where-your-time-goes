export interface FocusSound {
  unlock(): Promise<boolean>;
  play(): Promise<boolean>;
  dispose(): void;
}

type AudioContextConstructor = typeof AudioContext;

function resolveAudioContextConstructor(): AudioContextConstructor | null {
  const scope = globalThis as typeof globalThis & {
    webkitAudioContext?: AudioContextConstructor;
  };
  if (typeof scope.AudioContext === 'function') {
    return scope.AudioContext;
  }
  if (typeof scope.webkitAudioContext === 'function') {
    return scope.webkitAudioContext;
  }
  return null;
}

/**
 * Creates a local-only Web Audio completion chime helper with no remote assets.
 * Safe to call when Web Audio is unsupported, blocked by autoplay policy, or disposed.
 */
export function createFocusSound(): FocusSound {
  let context: AudioContext | null = null;
  let disposed = false;
  let unsupported = false;

  const ensureContext = (): AudioContext | null => {
    if (disposed || unsupported) {
      return null;
    }
    if (context) {
      return context;
    }
    const Ctor = resolveAudioContextConstructor();
    if (!Ctor) {
      unsupported = true;
      return null;
    }
    try {
      context = new Ctor();
      return context;
    } catch {
      unsupported = true;
      return null;
    }
  };

  const ensureRunning = async (ctx: AudioContext): Promise<boolean> => {
    if (disposed || ctx.state === 'closed') {
      return false;
    }
    if (ctx.state === 'running') {
      return true;
    }
    if (typeof ctx.resume !== 'function') {
      return false;
    }
    try {
      await ctx.resume();
    } catch {
      return false;
    }
    return !disposed && (ctx.state as AudioContextState) === 'running';
  };

  const scheduleTone = (
    ctx: AudioContext,
    frequency: number,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.onended = () => {
      try {
        oscillator.disconnect();
        gain.disconnect();
      } catch {
        // Ignore cleanup errors on already-disconnected or closed contexts.
      }
    };

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  };

  return {
    async unlock(): Promise<boolean> {
      const ctx = ensureContext();
      if (!ctx) {
        return false;
      }
      return ensureRunning(ctx);
    },

    async play(): Promise<boolean> {
      const ctx = ensureContext();
      if (!ctx) {
        return false;
      }
      const ready = await ensureRunning(ctx);
      if (!ready || disposed) {
        return false;
      }
      try {
        const now = ctx.currentTime;
        scheduleTone(ctx, 523.25, now, 0.22, 0.14);
        scheduleTone(ctx, 659.25, now + 0.14, 0.34, 0.16);
        return true;
      } catch {
        return false;
      }
    },

    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      const active = context;
      context = null;
      if (active && active.state !== 'closed' && typeof active.close === 'function') {
        try {
          void Promise.resolve(active.close()).catch(() => {});
        } catch {
          // Ignore synchronous close failures.
        }
      }
    },
  };
}
