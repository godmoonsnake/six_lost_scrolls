import tracks from "../assets/music/tracks.json";
import cues from "../assets/hampi/audio/cues.json";

const extras = [
  "kerala/swish.wav",
  "kerala/impact.wav",
  "kerala/parry.wav",
  ...[0, 1, 2, 3].map((i) => "kerala/pulse" + i + ".wav"),
];
const paths = [
  ...Object.values(cues).filter(c => !c.loop || c.file === "wind.ogg").map((c) => "hampi/audio/" + c.file),
  ...extras,
];
type FileWindow = Window & { scrollsAudio?: Record<string, string> };
export type Voice = Pick<
  HTMLAudioElement,
  "src" | "pause" | "play" | "onended"
>;
function embedded() {
  const w = window as FileWindow;
  if (location.protocol !== "file:") return Promise.resolve(undefined);
  // Local file URLs cannot use fetch. The standalone build provides exactly
  // the same audio bytes in a classic script, outside the renderer bundle.
  return new Promise<FileWindow["scrollsAudio"]>((resolve) => {
    const s = document.createElement("script");
    s.src = "./assets/audio-bank.js";
    s.onload = s.onerror = () => {
      const data = w.scrollsAudio;
      delete w.scrollsAudio;
      s.remove();
      resolve(data);
    };
    document.head.appendChild(s);
  });
}
export class GameAudio {
  private context?: AudioContext;
  private songs = new Map<string,string>();
  private clockOffset = 0;
  private lastAudio = 0;
  private running = false;
  now() {
    const running = this.context?.state === "running";
    const t = running ? this.context!.currentTime : performance.now()/1000;
    if (running !== this.running) this.clockOffset = this.lastAudio - t;
    this.running = running;
    return this.lastAudio = t + this.clockOffset;
  }
  music(name:string,volume:number):HTMLAudioElement {
    const media=new Audio(this.songs.get(name) ?? "./assets/music/"+name+".mp3");
    media.loop=true;
    media.volume=volume;
    return media;
  }
  async prepareMusic(){
    // Keep the long tracks compressed. Preload desktop bytes before play
    // without retaining hundreds of megabytes of decoded PCM.
    if(location.protocol!=="scrolls:")return;
    const queue=Object.keys(tracks);
    const load = async () => {
      while(queue.length){
        const name=queue.pop()!;
        try{
          const response=await fetch("./assets/music/"+name+".mp3");
          if(response.ok)this.songs.set(name,URL.createObjectURL(await response.blob()));
        }catch{ /* use the original media URL */ }
      }
    };
    await Promise.all([load(),load()]);
  }
  calibrate() {
    const ctx=this.context;
    const tone=this.buffers.get(new URL("./assets/hampi/audio/elephant.wav",location.href).href);
    if(!ctx || !tone || ctx.state!=="running")return;
    const start=ctx.currentTime+0.75;
    const at=this.now()+0.75;
    const nodes=Array.from({length:6},(_,i)=>{
      const v=ctx.createBufferSource();
      v.buffer=tone;
      const gain=ctx.createGain();
      gain.gain.value=0.5;
      v.connect(gain).connect(ctx.destination);
      v.start(start+i*0.65,0,0.45);
      return v;
    });
    return {at,stop:()=>nodes.forEach(n=>n.stop())};
  }
  private buffers = new Map<string, AudioBuffer>();
  private resume = () => {
    if (this.context?.state === "suspended")
      void this.context.resume().catch(() => {});
  };
  async prepare() {
    try {
      const context = (this.context = new AudioContext());
      window.addEventListener("pointerdown", this.resume, true);
      window.addEventListener("keydown", this.resume, true);
      const data = await embedded();
      const queue = paths.slice();
      const worker = async () => {
        while (queue.length) {
          const path = queue.pop()!;
          const url = new URL("./assets/" + path, location.href).href;
          try {
            const bytes = data?.[path]
              ? Uint8Array.from(atob(data[path]), (v) => v.charCodeAt(0)).buffer
              : await fetch(url).then((r) => {
                  if (!r.ok) throw Error(path);
                  return r.arrayBuffer();
                });
            this.buffers.set(url, await context.decodeAudioData(bytes));
          } catch {
            console.warn("Using media fallback for", path);
          }
        }
      };
      await Promise.all(Array.from({ length: 4 }, worker));
    } catch {
      /* The original HTML audio path remains available. */
    }
  }
  voice(src: string, loop: boolean, volume: number): Voice {
    const url = new URL(src, location.href).href;
    const ctx = this.context,
      buffer = this.buffers.get(url);
    if (!ctx || !buffer) {
      const media = new Audio(src);
      media.loop = loop;
      media.volume = volume;
      return media;
    }
    const gain = ctx.createGain();
    gain.gain.value = volume;
    let node: AudioBufferSourceNode | undefined,
      offset = 0,
      started = 0;
    const voice: Voice = {
      src: url,
      onended: null,
      pause() {
        if (!node) return;
        offset = (offset + ctx.currentTime - started) % buffer.duration;
        node.onended = null;
        node.stop();
        node.disconnect();
        node = undefined;
        gain.disconnect();
      },
      async play() {
        if (node) return;
        const source = (node = ctx.createBufferSource());
        source.buffer = buffer;
        source.loop = loop;
        source.connect(gain);
        gain.connect(ctx.destination);
        source.onended = () => {
          if (node !== source) return;
          source.disconnect();
          gain.disconnect();
          node = undefined;
          offset = 0;
          voice.onended?.call(window, new Event("ended"));
        };
        started = ctx.currentTime;
        source.start(0, offset);
      },
    };
    return voice;
  }
}
