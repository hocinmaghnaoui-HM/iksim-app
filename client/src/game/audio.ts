export type GameSfx = "select" | "locked" | "discovery";

let audioContext: AudioContext | null = null;

export function readGameAudioMuted() {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem("iksim-game-muted") === "true";
  } catch {
    return false;
  }
}

export function saveGameAudioMuted(muted: boolean) {
  try {
    window.localStorage.setItem("iksim-game-muted", String(muted));
  } catch {
    // Sound still works for this session if browser storage is unavailable.
  }
}

export function playGameSfx(effect: GameSfx, muted: boolean) {
  if (muted || typeof window === "undefined" || !window.AudioContext) return;

  try {
    if (!audioContext || audioContext.state === "closed") audioContext = new window.AudioContext();
    if (audioContext.state === "suspended") void audioContext.resume();

    const patterns: Record<GameSfx, { frequencies: number[]; duration: number; type: OscillatorType }> = {
      select: { frequencies: [420, 640], duration: 0.11, type: "sine" },
      locked: { frequencies: [210, 155], duration: 0.16, type: "triangle" },
      discovery: { frequencies: [523, 659, 784], duration: 0.14, type: "sine" },
    };
    const { frequencies, duration, type } = patterns[effect];
    const now = audioContext.currentTime;

    frequencies.forEach((frequency, index) => {
      const start = now + index * duration * 0.78;
      const oscillator = audioContext!.createOscillator();
      const gain = audioContext!.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.08, start + duration * 0.65);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(effect === "locked" ? 0.025 : 0.035, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(audioContext!.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    });
  } catch {
    // Audio is an enhancement; unsupported or blocked devices remain fully playable.
  }
}
