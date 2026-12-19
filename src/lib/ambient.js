import { getAudioContext } from './sound';

let current = null;

function makeNoiseBuffer(ctx, kind) {
  const length = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  if (kind === 'cafe') {
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
  } else {
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  return buffer;
}

export function startAmbient(kind, volume) {
  stopAmbient();
  if (!kind || kind === 'off') return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const source = ctx.createBufferSource();
  source.buffer = makeNoiseBuffer(ctx, kind);
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  if (kind === 'rain') {
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 0.5;
  } else if (kind === 'cafe') {
    filter.type = 'lowpass';
    filter.frequency.value = 900;
  } else {
    filter.type = 'lowpass';
    filter.frequency.value = 8000;
  }

  const gain = ctx.createGain();
  gain.gain.value = volume;

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();

  current = { source, gain, filter };
}

export function setAmbientVolume(volume) {
  if (!current) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  current.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
}

export function stopAmbient() {
  if (!current) return;
  try {
    current.source.stop();
  } catch {
    // Already stopped.
  }
  current.source.disconnect();
  current.filter.disconnect();
  current.gain.disconnect();
  current = null;
}
