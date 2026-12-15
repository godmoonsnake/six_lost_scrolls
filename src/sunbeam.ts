import {miss, notes} from "./observations";
import {ask} from "./assistance";
import * as T from "three";
import frames from "../assets/hampi/frames.json";
import {
  type Wing,
  stations,
  lit,
  nearWing,
  turnWing,
  targets,
} from "./sunbeamRules";

type Host = {
  state: Wing;
  quiet: boolean;
  low: boolean;
  images: Record<string, HTMLImageElement>;
  sound: (cue: string) => void;
  save: () => void;
  win: () => void;
  exit: (failure: boolean) => void;
  audio: (pause: boolean) => void;
};
const V = T.Vector3;
export function openWing(h: Host) {
  notes.enter("wing");
  const s = h.state,
    im = h.images;
  const root = document.createElement("section");
  root.id = "sky-wing";
  root.style.cssText =
    "position:absolute;inset:0;isolation:isolate;z-index:5;background:#20131b;color:#ffedbe;font:1.5cqw Georgia;pointer-events:auto";
  root.innerHTML = `<div style="position:absolute;left:2%;top:3%;background:#071f26ed;border:1px solid #dda75a;border-radius:.8cqw;padding:.75cqw 1.3cqw"><small style="color:#f5cc77;letter-spacing:.15em">NALANDA　 /　 SKY LIBRARY</small><div style="font-size:2.1cqw;margin-top:.3cqw">The Sunbeam Wing</div></div>
 <div style="position:absolute;right:2%;top:3%"><button data-wing="hint">Chotu · H</button> <button data-wing="pause">Pause</button> <button data-wing="exit">Leave · Esc</button></div>
 <div style="position:absolute;bottom:2%;width:100%;text-align:center"><div role="status" style="display:inline-block;background:#071f26f0;border:1px solid #cca456;border-radius:.7cqw;padding:.7cqw 1.25cqw;margin-bottom:.65cqw"></div>
 <div><button data-wing="back">↶ Q</button> <button data-wing="turn" class="primary">Turn mirror · E</button> <button data-wing="reset">Reset · R</button></div></div>`;
  const cap = root.querySelector<HTMLElement>("[role=status]")!;
  const pause = root.querySelector<HTMLButtonElement>("[data-wing=pause]")!;
  const canvas = document.createElement("canvas");
  root.prepend(canvas);
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 80);
  const abort = new AbortController(),
    opt = { signal: abort.signal, capture: true };
  const resources = new Set<{ dispose: () => void }>();
  function own<A extends { dispose: () => void }>(a: A) {
    resources.add(a);
    return a;
  }
  let renderer: T.WebGLRenderer | undefined,
    raf = 0,
    ended = false,
    paused = false,
    dirty = false;
  const keys = new Set<string>();
  function save() {
    if (dirty) {
      dirty = false;
      h.save();
    }
  }
  function finish(failure = false) {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    abort.abort();
    save();
    // Three shares its sprite quad across renderers. Dispose it while the
    // room's renderer is still listening so its GPU buffers are released.
    scene.traverse((o) => {
      if (o instanceof T.Sprite) resources.add(o.geometry);
    });
    scene.clear();
    for (const x of resources) x.dispose();
    resources.clear();
    renderer?.dispose();
    if (renderer && !renderer.getContext().isContextLost())
      renderer.forceContextLoss();
    root.remove();
    h.exit(failure);
  }
  try {
    if (location.protocol === "file:")
      throw Error("Local textures unavailable");
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      powerPreference: "low-power",
    });
    if (!gl) throw Error("No WebGL2");
    renderer = new T.WebGLRenderer({ canvas, context: gl });
    renderer.setSize(h.low ? 1280 : 1600, h.low ? 720 : 900, false);
    canvas.addEventListener("webglcontextlost", () => finish(true), opt);
    document.getElementById("stage")!.append(root);
    const textures = new Map<string, T.Texture>();
    function tex(id: string) {
      let t = textures.get(id);
      if (t) return t;
      const image = im[id];
      if (!image?.naturalWidth) throw Error("Missing " + id);
      if (id === "glow") {
        const tile = document.createElement("canvas");
        tile.width = tile.height = 128;
        tile.getContext("2d")!.drawImage(image, 0, 0, 128, 128);
        t = own(new T.CanvasTexture(tile));
      } else t = own(new T.Texture(image));
      t.colorSpace = T.SRGBColorSpace;
      t.needsUpdate = true;
      textures.set(id, t);
      return t;
    }
    function mesh(
      geom: T.BufferGeometry,
      color: number,
      x: number,
      y: number,
      z: number,
      map?: T.Texture,
    ) {
      const o = new T.Mesh(
        own(geom),
        own(
          new T.MeshBasicMaterial({
            color,
            map: map ?? null,
            side: T.DoubleSide,
            alphaTest: 0.35,
          }),
        ),
      );
      // Bake warm highlights into the brass facets and the silvered glass once.
      if (
        !map &&
        !(
          geom instanceof T.CylinderGeometry && geom.parameters.radiusTop < 0.12
        )
      ) {
        const a = geom.attributes.normal,
          v = geom.attributes.position,
          tones = [];
        for (let i = 0; i < a.count; i++) {
          const k =
            geom instanceof T.CircleGeometry
              ? 0.69 +
                0.42 * v.getY(i) +
                0.34 * Math.sin(15 * v.getX(i) + 9 * v.getY(i))
              : Math.max(
                  0.12,
                  0.55 + a.getY(i) * 0.36 + a.getZ(i) * 0.26 - a.getX(i) * 0.36,
                );
          tones.push(k * k, k * k * 0.95, k);
        }
        geom.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
        o.material.vertexColors = true;
      }
      o.position.set(x, y, z);
      scene.add(o);
      return o;
    }
    function sheet(
      id: string,
      w: number,
      height: number,
      x: number,
      y: number,
      z: number,
    ) {
      return mesh(new T.PlaneGeometry(w, height), 0xffffff, x, y, z, tex(id));
    }
    // The painted ceiling and shelves supply the light and shadow. Reuse the
    // foreground stone from that same painting for the projecting floor.
    scene.background = new T.Color(0x28151b);
    sheet("vault", 19, 8.6, 0, 1.34, -4.4);
    const floor = own(tex("vault").clone());
    floor.repeat.set(1, 0.26);
    floor.needsUpdate = true;
    mesh(new T.BoxGeometry(17, 0.25, 10), 0xd4af88, 0, -0.13, 0.58, floor);
    const gold = 0xffc562;
    for (const side of [-1, 1]) {
      const arch = sheet("arches", 9, 6, side * 7, 2.83, -0.45);
      arch.rotation.y = -side * 1.36;
      for (const z of [-3.4, 3.5]) {
        const pillar = mesh(
          new T.CylinderGeometry(0.32, 0.42, 7, 8),
          0xa86c42,
          side * 6.6,
          3.5,
          z,
          tex("vault"),
        );
        for (const y of [0.18, 0.55, 4.8])
          mesh(
            new T.CylinderGeometry(0.53, 0.53, 0.18, 8),
            gold,
            pillar.position.x,
            y,
            z,
          );
      }
    }
    function ring(x: number, y: number, z: number, r: number, color: number) {
      const o = mesh(new T.TorusGeometry(r, 0.032, 6, 48), color, x, y, z);
      o.rotation.x = Math.PI / 2;
      return o;
    }
    for (const r of [1.4, 1.55, 2.25, 2.3]) ring(0, 0.016, 0, r, 0xd8a05c);
    const source = new V(-6.25, 1, -1.4),
      dome = new V(0, 2.65, -4.28);
    const nodes = stations.map((v) => new V(...v));
    const discs = nodes.map(({ x, y, z }, i) => {
      mesh(
        new T.CylinderGeometry(0.12, 0.21, y - 0.51, 12),
        0xca8442,
        x,
        (y - 0.51) / 2,
        z,
      );
      for (const [r, h0] of [
        [0.54, 0.1],
        [0.41, 0.22],
        [0.31, 0.34],
        [0.2, y - 0.55],
      ])
        mesh(new T.CylinderGeometry(r * 0.84, r, 0.12, 16), gold, x, h0, z);
      const rim = mesh(new T.TorusGeometry(0.59, 0.075, 10, 48), gold, x, y, z);
      const glass = mesh(new T.CircleGeometry(0.56, 48), 0x80dce5, x, y, z);
      const halo = ring(x, 0.04, z, 0.77, 0xffce72);
      // Number the stations in beam order with small brass pips.
      for (let j = 0; j <= i; j++)
        mesh(
          new T.SphereGeometry(0.058, 8, 5),
          gold,
          x + (j - i / 2) * 0.18,
          0.12,
          z + 0.87,
        );
      return { glass, rim, halo };
    });
    const rays = Array.from({ length: 5 }, () =>
      [0.038, 0.105].map((r, i) => {
        const beam = mesh(
          new T.CylinderGeometry(r, r, 1, 8),
          i ? 0xff9500 : 0xfff9bb,
          0,
          0,
          0,
        );
        if (i) {
          beam.material.transparent = true;
          beam.material.alphaTest = 0;
          beam.material.opacity = 0.34;
          beam.material.depthWrite = false;
          beam.material.blending = T.AdditiveBlending;
        }
        return beam;
      }),
    );
    function glow(at: T.Vector3, size: number) {
      const sprite = new T.Sprite(
        own(
          new T.SpriteMaterial({
            map: tex("glow"),
            color: 0xffc759,
            depthWrite: false,
            blending: T.AdditiveBlending,
          }),
        ),
      );
      sprite.position.copy(at);
      sprite.scale.setScalar(size);
      scene.add(sprite);
      return sprite;
    }
    const crown = glow(dome, 5),
      end = glow(source, 1.35);
    glow(source, 2.7);
    const petals = Array.from({ length: 12 }, (_, i) =>
      glow(
        new V(
          1.86 * Math.sin((i * Math.PI) / 6),
          2.65 + 1.51 * Math.cos((i * Math.PI) / 6),
          -4.18,
        ),
        0.74,
      ),
    );
    const up = new V(0, 1, 0);
    function beam(i: number, a: T.Vector3, b: T.Vector3) {
      const delta = b.clone().sub(a);
      for (const o of rays[i]) {
        o.visible = true;
        o.position.lerpVectors(a, b, 0.5);
        o.scale.y = delta.length();
        o.quaternion.setFromUnitVectors(up, delta.clone().normalize());
      }
    }
    function optics() {
      const n = lit(s);
      root.dataset.lit = String(n);
      root.dataset.turns = s.turns.join("");
      crown.visible = n === 4;
      petals.forEach((p) => (p.visible = crown.visible));
      rays.flat().forEach((o) => (o.visible = false));
      beam(0, source, nodes[0]);
      nodes.forEach((at, i) => {
        const next = nodes[i + 1] ?? dome;
        const incoming = at
          .clone()
          .sub(nodes[i - 1] ?? source)
          .normalize();
        const goal = next.clone().sub(at).normalize();
        // Four indexed mirror stops. Compute the plane normal from incident
        // and target rays and reflect the actual incident vector across it.
        const angle = ((s.turns[i] - targets[i]) * Math.PI) / 2;
        const aimed = goal.clone().applyAxisAngle(up, angle);
        const normal = incoming.clone().sub(aimed).normalize();
        const d = discs[i];
        d.rim.quaternion.setFromUnitVectors(new V(0, 0, 1), normal);
        d.glass.quaternion.copy(d.rim.quaternion);
        d.glass.material.color.set(i < n ? 0xffdf84 : 0x8addec);
        if (i <= n) {
          const b =
            i < n
              ? next
              : at.clone().addScaledVector(incoming.reflect(normal), 1.9);
          beam(i + 1, at, b);
          end.position.copy(b);
        }
      });
    }
    // Camera-facing cutouts share the shipped sheets and their original UVs.
    function actor(id: string, height: number) {
      const map = tex(id);
      const actor = new T.Sprite(
        own(new T.SpriteMaterial({ map, alphaTest: 0.2, transparent: true })),
      );
      scene.add(actor);
      actor.scale.setScalar(height);
      return { actor, map };
    }
    const hero = actor("meeralane", 1.95),
      bird = actor("cast", 0.68);
    hero.map.repeat.set(0.25, 1 / 3);
    hero.actor.scale.x *= 0.75;
    const shade = mesh(new T.CircleGeometry(0.5, 24), 0x422226, 0, 0.02, 0);
    shade.rotation.x = -Math.PI / 2;
    shade.scale.y = 0.56;
    let face = 0,
      mirror = false,
      stride = 0,
      t = 0,
      previous = 0,
      lastNear = -2,
      until = 0;
    const aim = new V(),
      goal = new V();
    let walking = false;
    const raycaster = new T.Raycaster(),
      plane = new T.Plane(up, 0);
    let request=0;
    function status(msg = "", seconds = 4) {
      const n = lit(s),
        i = nearWing(s);
      request++;
      cap.textContent = paused
        ? "Paused · Press P to resume"
        : msg ||
          (n === 4
            ? "The dome is alight. Esc returns to Journal Lane."
            : (i < 0
                ? "WASD or click to walk"
                : "Mirror " + (i + 1) + " · Q / E to turn") +
              "   •   " +
              n +
              " / 4 aligned");
      until = msg ? t + seconds : 0;
    }
    function stop() {
      keys.clear();
      walking = false;
      save();
    }
    function freeze(value: boolean) {
      if (value === paused) return;
      paused = value;
      stop();
      previous = 0;
      pause.textContent = value ? "Resume" : "Pause";
      h.audio(value);
      status();
    }
    function command(a: string) {
      if (a === "exit") return finish();
      if (a === "pause") return freeze(!paused);
      if (paused) return;
      const i = nearWing(s),
        n = lit(s);
      if(a==="hint"&&n<4&&import.meta.env.VITE_CHOTU_COMPANION!=="0"){
        const token=++request;
        void ask({task:"wing",observation:notes.read(),signal:i===n?1:0,region:5,phase:n,done:false}).then(r=>{
          if(!ended&&!paused&&request===token&&lit(s)===n&&nearWing(s)===i)
            status("Chotu · "+(r.task==="wing"&&!notes.read()?"Mirror review · ":"")+r.line,7);
        });
        return;
      }
      if (a === "hint")
        return status(
          n === 4
            ? "Chotu · The library is awake!"
            : "Chotu · Follow the beam to mirror " +
                (n + 1) +
                ". Each turn also moves the next mirror backwards.",
          6,
        );
      if (a === "reset") {
        s.turns.fill(0);
        optics();
        h.save();
        status("The four mirrors return to their starting positions.");
        return;
      }
      if (n === 4) return;
      if(i<0)miss("distance");
      if (i < 0)
        return status("Meera · I need to stand inside the brass ring.");
      turnWing(s, i, a === "turn" ? 1 : -1);
      if(lit(s)<n)miss("wing");else if(lit(s)>n)notes.clear();
      optics();
      dirty = true;
      save();
      h.sound("pulse" + i);
      if (lit(s) === 4) {
        h.win();
        h.sound("reward");
        status("Meera · Look, Chotu! The whole dome is glowing.", 5);
      } else status();
    }
    const actions: Record<string, string> = {
      Escape: "exit",
      KeyP: "pause",
      KeyE: "turn",
      Enter: "turn",
      KeyQ: "back",
      KeyH: "hint",
      KeyR: "reset",
    };
    window.addEventListener(
      "keydown",
      (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.repeat) return;
        if (actions[e.code]) command(actions[e.code]);
        else if (!paused) {
          keys.add(e.code);
          walking = false;
        }
      },
      opt,
    );
    window.addEventListener(
      "keyup",
      (e) => {
        keys.delete(e.code);
        if (!keys.size) save();
      },
      opt,
    );
    root.addEventListener(
      "click",
      (e) => {
        const a = (e.target as HTMLElement).dataset.wing;
        if (a) return command(a);
        if (paused || e.target !== canvas) return;
        const b = canvas.getBoundingClientRect();
        raycaster.setFromCamera(
          new T.Vector2(
            (2 * (e.clientX - b.left)) / b.width - 1,
            1 - (2 * (e.clientY - b.top)) / b.height,
          ),
          cam,
        );
        const hit = nodes.findIndex(
          (p) => raycaster.ray.distanceToPoint(p) < 0.76,
        );
        if (hit >= 0) {
          if (nearWing(s) === hit) return command("turn");
          goal.copy(nodes[hit]);
          goal.z += 0.95;
        } else if (!raycaster.ray.intersectPlane(plane, goal)) return;
        goal.x = T.MathUtils.clamp(goal.x, -5.8, 5.8);
        goal.z = T.MathUtils.clamp(goal.z, -3.3, 3.3);
        walking = true;
      },
      opt,
    );
    window.addEventListener("blur", () => freeze(true), {
      signal: abort.signal,
    });
    window.addEventListener("scrolls-suspend", () => freeze(true), opt);
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) freeze(true);
      },
      opt,
    );
    window.addEventListener("pagehide", () => finish(), opt);
    function step() {
      const axis = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
      let dx = axis("ArrowRight", "KeyD") - axis("ArrowLeft", "KeyA"),
        dz = axis("ArrowDown", "KeyS") - axis("ArrowUp", "KeyW");
      if (walking) {
        dx = goal.x - s.x;
        dz = goal.z - s.z;
      }
      const len = Math.hypot(dx, dz);
      if (!len || (walking && len < 0.08)) {
        if (walking) stop();
        return;
      }
      dx *= 0.075 / len;
      dz *= 0.075 / len;
      s.x = T.MathUtils.clamp(s.x + dx, -5.8, 5.8);
      s.z = T.MathUtils.clamp(s.z + dz, -3.3, 3.3);
      face = Math.abs(dx) > Math.abs(dz) ? 2 : dz > 0 ? 0 : 1;
      mirror = face === 2 && dx < 0;
      stride += 0.22;
      dirty = true;
    }
    let acc = 0;
    function frame(now: number) {
      if (ended) return;
      raf = requestAnimationFrame(frame);
      if (paused) return;
      const dt = previous ? Math.min(0.1, (now - previous) / 1000) : 0;
      previous = now;
      t += dt;
      acc += dt;
      while (acc >= 1 / 60) {
        step();
        acc -= 1 / 60;
      }
      const i = nearWing(s);
      if (crown.visible && !h.quiet)
        crown.scale.setScalar(4.6 + 0.55 * Math.sin(t * 2));
      if (i !== lastNear || (until && until < t)) {
        if (lastNear !== -2) status();
        lastNear = i;
        discs.forEach((d, j) =>
          d.halo.material.color.set(i === j ? 0x7fffee : 0xffbd4d),
        );
      }
      hero.actor.position.set(s.x, 0.96, s.z);
      shade.position.set(s.x, 0.02, s.z);
      const k = walking || keys.size ? Math.floor(stride) % 4 : 1;
      hero.map.offset.set(k / 4, (2 - face) / 3);
      hero.actor.scale.x = (mirror ? -1 : 1) * 1.46;
      const f = frames[h.quiet || Math.sin(t * 16) > 0 ? "up" : "down"].frame;
      bird.map.repeat.set(f.w / im.cast.width, f.h / im.cast.height);
      bird.map.offset.set(
        f.x / im.cast.width,
        1 - (f.y + f.h) / im.cast.height,
      );
      bird.actor.position.set(
        s.x + 0.72,
        1.97 + (h.quiet ? 0 : 0.11 * Math.sin(t * 4)),
        s.z,
      );
      const x = h.quiet ? 0 : s.x * 0.22,
        z = h.quiet ? 0 : s.z * 0.17;
      cam.position.set(x, 9.8, 15 + z);
      cam.lookAt(aim.set(x, 1.5, z));
      renderer!.render(scene, cam);
    }
    optics();
    status(
      lit(s) === 4
        ? "The dome is alight. R replays the puzzle."
        : "Chotu · Guide the light through four mirrors to the dome. WASD to walk, E to turn.",
      6,
    );
    frame(performance.now());
  } catch (error) {
    console.warn("Sky Library unavailable", error);
    finish(true);
  }
}
