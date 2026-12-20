import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFocusSound } from './focusSound';

interface MockAudioContextOptions {
  initialState?: AudioContextState;
  resumeResult?: 'resolve-running' | 'stay-suspended' | 'reject';
  throwOnPlay?: boolean;
  closeRejects?: boolean;
}

function installMockAudioContext(options: MockAudioContextOptions = {}) {
  const {
    initialState = 'suspended',
    resumeResult = 'resolve-running',
    throwOnPlay = false,
    closeRejects = false,
  } = options;

  const created: Array<{
    state: AudioContextState;
    currentTime: number;
    oscillators: Array<{
      type: OscillatorType;
      frequencyValues: Array<{ value: number; time: number }>;
      startedAt: number[];
      stoppedAt: number[];
      disconnect: ReturnType<typeof vi.fn>;
      onended: (() => void) | null;
    }>;
    gains: Array<{
      disconnect: ReturnType<typeof vi.fn>;
    }>;
    resume: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
  }> = [];

  class MockAudioContext {
    state: AudioContextState = initialState;
    currentTime = 1.5;
    destination = {} as AudioDestinationNode;
    oscillators: (typeof created)[number]['oscillators'] = [];
    gains: (typeof created)[number]['gains'] = [];

    constructor() {
      created.push(this);
    }

    resume = vi.fn(async () => {
      if (resumeResult === 'reject') {
        throw new DOMException('Blocked by autoplay policy', 'NotAllowedError');
      }
      if (resumeResult === 'resolve-running') {
        this.state = 'running';
      }
    });

    close = vi.fn(async () => {
      this.state = 'closed';
      if (closeRejects) {
        throw new Error('Close failed');
      }
    });

    createOscillator = vi.fn(() => {
      if (throwOnPlay) {
        throw new Error('Audio graph failure');
      }
      const osc = {
        type: 'sine' as OscillatorType,
        frequencyValues: [] as Array<{ value: number; time: number }>,
        startedAt: [] as number[],
        stoppedAt: [] as number[],
        onended: null as (() => void) | null,
        frequency: {
          setValueAtTime: vi.fn((value: number, time: number) => {
            osc.frequencyValues.push({ value, time });
          }),
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn((when = 0) => {
          osc.startedAt.push(when);
        }),
        stop: vi.fn((when = 0) => {
          osc.stoppedAt.push(when);
        }),
      };
      this.oscillators.push(osc);
      return osc as unknown as OscillatorNode;
    });

    createGain = vi.fn(() => {
      const gain = {
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
      this.gains.push(gain);
      return gain as unknown as GainNode;
    });
  }

  vi.stubGlobal('AudioContext', MockAudioContext);
  return { created, MockAudioContext };
}

describe('createFocusSound', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns false safely when Web Audio is unsupported', async () => {
    vi.stubGlobal('AudioContext', undefined);
    vi.stubGlobal('webkitAudioContext', undefined);

    const sound = createFocusSound();
    await expect(sound.unlock()).resolves.toBe(false);
    await expect(sound.play()).resolves.toBe(false);
    expect(() => sound.dispose()).not.toThrow();
  });

  it('returns false safely when AudioContext construction throws', async () => {
    vi.stubGlobal(
      'AudioContext',
      class ThrowingAudioContext {
        constructor() {
          throw new Error('NotSupportedError');
        }
      },
    );

    const sound = createFocusSound();
    await expect(sound.unlock()).resolves.toBe(false);
    await expect(sound.play()).resolves.toBe(false);
    expect(() => sound.dispose()).not.toThrow();
  });

  it('supports webkitAudioContext fallback when AudioContext is absent', async () => {
    const { created, MockAudioContext } = installMockAudioContext({ initialState: 'suspended' });
    vi.stubGlobal('AudioContext', undefined);
    vi.stubGlobal('webkitAudioContext', MockAudioContext);

    const sound = createFocusSound();
    await expect(sound.unlock()).resolves.toBe(true);
    await expect(sound.play()).resolves.toBe(true);
    expect(created).toHaveLength(1);
    expect(created[0]?.oscillators).toHaveLength(2);
  });

  it('unlocks a suspended AudioContext and reuses the single instance across play calls', async () => {
    const { created } = installMockAudioContext({ initialState: 'suspended' });

    const sound = createFocusSound();
    await expect(sound.unlock()).resolves.toBe(true);
    expect(created).toHaveLength(1);
    expect(created[0]?.resume).toHaveBeenCalledTimes(1);

    await expect(sound.play()).resolves.toBe(true);
    expect(created).toHaveLength(1);
    expect(created[0]?.resume).toHaveBeenCalledTimes(1);
    expect(created[0]?.oscillators).toHaveLength(2);
    expect(created[0]?.oscillators[0]?.startedAt[0]).toBe(1.5);
    expect(created[0]?.oscillators[1]?.startedAt[0]).toBeCloseTo(1.64, 5);

    created[0]?.oscillators[0]?.onended?.();
    expect(created[0]?.oscillators[0]?.disconnect).toHaveBeenCalledTimes(1);
    expect(created[0]?.gains[0]?.disconnect).toHaveBeenCalledTimes(1);
  });

  it('returns false without throwing when playback is blocked by autoplay policy', async () => {
    const { created } = installMockAudioContext({
      initialState: 'suspended',
      resumeResult: 'reject',
    });

    const sound = createFocusSound();
    await expect(sound.unlock()).resolves.toBe(false);
    await expect(sound.play()).resolves.toBe(false);
    expect(created[0]?.oscillators).toHaveLength(0);
  });

  it('returns false when resume resolves but context remains suspended', async () => {
    const { created } = installMockAudioContext({
      initialState: 'suspended',
      resumeResult: 'stay-suspended',
    });

    const sound = createFocusSound();
    await expect(sound.unlock()).resolves.toBe(false);
    await expect(sound.play()).resolves.toBe(false);
    expect(created[0]?.oscillators).toHaveLength(0);
  });

  it('returns false safely when scheduling audio nodes throws', async () => {
    installMockAudioContext({
      initialState: 'running',
      throwOnPlay: true,
    });

    const sound = createFocusSound();
    await expect(sound.play()).resolves.toBe(false);
  });

  it('closes the AudioContext on dispose and refuses subsequent unlock or play calls', async () => {
    const { created } = installMockAudioContext({
      initialState: 'running',
      closeRejects: true,
    });

    const sound = createFocusSound();
    await expect(sound.unlock()).resolves.toBe(true);

    expect(() => sound.dispose()).not.toThrow();
    expect(created[0]?.close).toHaveBeenCalledTimes(1);

    sound.dispose();
    expect(created[0]?.close).toHaveBeenCalledTimes(1);

    await expect(sound.unlock()).resolves.toBe(false);
    await expect(sound.play()).resolves.toBe(false);
    expect(created).toHaveLength(1);
  });

  it('does not schedule audio if disposed while unlock or resume is pending', async () => {
    let resolveResume!: () => void;
    const pendingResume = new Promise<void>((resolve) => {
      resolveResume = resolve;
    });

    const { created, MockAudioContext } = installMockAudioContext({ initialState: 'suspended' });
    class DelayedAudioContext extends MockAudioContext {
      override resume = vi.fn(() => pendingResume.then(() => {
        this.state = 'running';
      }));
    }
    vi.stubGlobal('AudioContext', DelayedAudioContext);

    const sound = createFocusSound();
    const playPromise = sound.play();
    sound.dispose();
    resolveResume();

    await expect(playPromise).resolves.toBe(false);
    expect(created[0]?.oscillators).toHaveLength(0);
  });
});
