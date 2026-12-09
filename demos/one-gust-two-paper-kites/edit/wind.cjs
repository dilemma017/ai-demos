// Shared breeze used as input to the comparison edit.
const sampleRate = 48_000;
const pcm = Buffer.alloc(20 * sampleRate * 4);
let randomState = 42892;
let smoothedNoise = 0;
let lowNoise = 0;

for (let frame = 0; frame < 20 * sampleRate; frame += 1) {
  randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
  smoothedNoise = 0.965 * smoothedNoise + 0.035 * (randomState / 2147483648 - 1);
  lowNoise += 0.007 * (smoothedNoise - lowNoise);

  const seconds = frame / sampleRate;
  const gust = Math.exp(-Math.pow((seconds - 10.9) / 1.45, 2));
  const amplitude = 0.12 + 0.27 * gust + 0.035 * Math.sin(seconds * 1.3);
  const value = Math.max(-32767, Math.min(32767, Math.round((smoothedNoise - lowNoise) * amplitude * 80000)));
  pcm.writeInt16LE(value, frame * 4);
  pcm.writeInt16LE(value, frame * 4 + 2);
}

process.stdout.write(pcm);
