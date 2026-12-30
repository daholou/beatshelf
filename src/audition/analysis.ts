import type { Samples } from '../audio/buffers.ts';

const FFT_SIZE = 4096;

export function rms(samples: Samples): number {
  let sum = 0;
  for (const value of samples) sum += value * value;
  return Math.sqrt(sum / samples.length);
}

export function peak(samples: Samples): number {
  let max = 0;
  for (const value of samples) max = Math.max(max, Math.abs(value));
  return max;
}

export function countInvalid(samples: Samples): number {
  let count = 0;
  for (const value of samples) if (!Number.isFinite(value)) count++;
  return count;
}

/** A loop is seamless when the jump from its end to its start is no larger than those inside it. */
export function loopJoin(samples: Samples): { jump: number; largestInside: number } {
  let largestInside = 0;
  for (let i = 1; i < samples.length; i++) {
    largestInside = Math.max(largestInside, Math.abs(samples[i] - samples[i - 1]));
  }
  return { jump: Math.abs(samples[0] - samples[samples.length - 1]), largestInside };
}

/** In-place radix-2 fast Fourier transform. */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    for (let k = 0; k < half; k++) {
      const angle = (-2 * Math.PI * k) / size;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      for (let a = k; a < n; a += size) {
        const b = a + half;
        const x = re[b] * cos - im[b] * sin;
        const y = re[b] * sin + im[b] * cos;
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
    }
  }
}

/** Share of the sound's energy (0..1) between two frequencies. */
export function energyShare(
  samples: Samples,
  sampleRate: number,
  [low, high]: readonly [number, number],
): number {
  const re = new Float64Array(FFT_SIZE);
  const im = new Float64Array(FFT_SIZE);
  let inside = 0;
  let total = 0;
  for (let start = 0; start + FFT_SIZE <= samples.length; start += FFT_SIZE) {
    for (let i = 0; i < FFT_SIZE; i++) {
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FFT_SIZE);
      re[i] = samples[start + i] * window;
    }
    im.fill(0);
    fft(re, im);
    for (let bin = 1; bin < FFT_SIZE / 2; bin++) {
      const energy = re[bin] ** 2 + im[bin] ** 2;
      const frequency = (bin * sampleRate) / FFT_SIZE;
      total += energy;
      if (frequency >= low && frequency <= high) inside += energy;
    }
  }
  return total === 0 ? 0 : inside / total;
}

/**
 * Average level of the moments that can be heard, in blocks of 0.4 s: the idea behind broadcast loudness.
 * Without it, a sound with long gaps would seem quiet, and be made too loud when matched.
 */
export function loudness(samples: Samples, sampleRate: number): number {
  const size = Math.round(0.4 * sampleRate);
  const powers: number[] = [];
  for (let start = 0; start + size <= samples.length; start += size) {
    powers.push(rms(samples.subarray(start, start + size)) ** 2);
  }
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / (values.length || 1);
  const gate = mean(powers) / 10; // 10 dB below the average
  return Math.sqrt(mean(powers.filter((power) => power >= gate)));
}
