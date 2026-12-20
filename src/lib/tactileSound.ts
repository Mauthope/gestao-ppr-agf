const SOUND_STORAGE_KEY = "gestao_ppr_agf_sound_v1";

let audioCtx: AudioContext | null = null;
let noiseCache: Map<number, AudioBuffer> | null = null;

export function isTactileSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== "0";
  } catch {
    return true;
  }
}

export function setTactileSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // Ignora falhas de armazenamento (ex.: navegação privada restrita)
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const w = window as typeof window & {
      webkitAudioContext?: typeof AudioContext;
    };
    const AC = window.AudioContext || w.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  if (!noiseCache) noiseCache = new Map();
  const key = Math.round(durationSec * 1000);
  const existing = noiseCache.get(key);
  if (existing && existing.sampleRate === ctx.sampleRate) {
    return existing;
  }
  const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.3));
  }
  noiseCache.set(key, buf);
  return buf;
}

/**
 * Síntese Web Audio API — perfil "Tátil Executivo" aprovado:
 * batida grave suave no fundo da cavidade + transiente limpo filtrado.
 */
export function playExecutiveClick(phase: "down" | "up"): void {
  if (!isTactileSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const down = phase === "down";

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(down ? 160 : 245, now);
  osc.frequency.exponentialRampToValueAtTime(
    down ? 52 : 112,
    now + (down ? 0.04 : 0.022)
  );
  gain.gain.setValueAtTime(down ? 0.28 : 0.11, now);
  gain.gain.exponentialRampToValueAtTime(
    0.0008,
    now + (down ? 0.045 : 0.025)
  );
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.05);

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx, 0.015);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(down ? 2200 : 3400, now);
  filter.Q.setValueAtTime(2.1, now);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(down ? 0.18 : 0.09, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.014);
  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
}
