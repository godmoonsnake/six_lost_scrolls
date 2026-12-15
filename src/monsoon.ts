// A short loop of filtered noise and staggered drops under the existing wind cue.
// No audio files, downloads or microphone access.
export class Monsoon {
  context?: AudioContext;
  source?: AudioBufferSourceNode;
  gain?: GainNode;
  start() {
    if (this.context || !window.AudioContext) return;
    const ac = (this.context = new AudioContext());
    const rate = ac.sampleRate;
    const buffer = ac.createBuffer(2, rate * 3, rate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = buffer.getChannelData(channel);
      let last = 0;
      for (let j = 0; j < samples.length; j++) {
        last = last * 0.74 + (0.5 - Math.random()) * 0.22;
        samples[j] = last;
      }
      for (let j = 0; j < 300; j++) {
        const start = Math.floor(
          Math.random() * (samples.length - rate * 0.04),
        );
        const hz = 650 + Math.random() * 2600;
        for (let k = 0; k < rate * 0.035; k++) {
          const t = k / rate;
          samples[start + k] +=
            0.25 * Math.sin(6.283 * hz * t * (1 + t * 11)) * Math.exp(-t * 150);
        }
      }
    }
    this.gain = ac.createGain();
    this.gain.gain.value = 0.21;
    const s = (this.source = ac.createBufferSource());
    s.buffer = buffer;
    s.loop = true;
    s.connect(this.gain).connect(ac.destination);
    s.start();
  }
  resume() {
    this.context?.resume().catch(() => {});
  }
  stop() {
    this.source?.stop();
    this.context?.close().catch(() => {});
    this.context = undefined;
    this.source = undefined;
  }
}
