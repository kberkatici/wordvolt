let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    if (!window.AudioContext) return null;
    ctx = new window.AudioContext();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

type Note = { freq: number; start: number; duration: number };

function playNotes(
  notes: Note[],
  type: OscillatorType = "sine",
  volume = 0.15
) {
  const audio = getContext();
  if (!audio) return;
  const now = audio.currentTime;
  for (const n of notes) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = n.freq;
    gain.gain.setValueAtTime(0.0001, now + n.start);
    gain.gain.exponentialRampToValueAtTime(volume, now + n.start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now + n.start);
    osc.stop(now + n.start + n.duration + 0.05);
  }
}

export const sounds = {
  // Kombo arttıkça ses perdesi yükselir (en fazla 5. seviyeye kadar)
  correct: (streak = 1) => {
    const shift = Math.pow(1.12, Math.min(Math.max(streak, 1), 5) - 1);
    playNotes([
      { freq: 660 * shift, start: 0, duration: 0.12 },
      { freq: 880 * shift, start: 0.1, duration: 0.18 },
    ]);
  },
  wrong: () =>
    playNotes(
      [
        { freq: 220, start: 0, duration: 0.22 },
        { freq: 165, start: 0.15, duration: 0.3 },
      ],
      "triangle"
    ),
  end: () =>
    playNotes([
      { freq: 523, start: 0, duration: 0.14 },
      { freq: 392, start: 0.14, duration: 0.24 },
    ]),
      levelUp: () =>
    playNotes([
      { freq: 523, start: 0, duration: 0.1 },
      { freq: 659, start: 0.1, duration: 0.1 },
      { freq: 784, start: 0.2, duration: 0.22 },
    ]),
  on: () => playNotes([{ freq: 880, start: 0, duration: 0.1 }]),
};