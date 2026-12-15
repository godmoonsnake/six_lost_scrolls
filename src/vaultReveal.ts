import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  Texture,
  WebGLRenderer,
  LinearFilter,
  DoubleSide,
} from "three";
import frames from "../assets/hampi/frames.json";

type Art = Record<string, HTMLImageElement>;
const aspect = 16 / 9;
function ease(t: number, from: number, to: number) {
  const p = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return p * p * (3 - 2 * p);
}

// One unit of depth spans one frame height. The hinge and UV coordinates
// below trace the painted doorway in an 800 x 450 reference space.
function theatre(canvas: HTMLCanvasElement, art: Art) {
  const gl = canvas.getContext("webgl2", {
    powerPreference: "low-power",
    alpha: false,
    antialias: false,
  });
  if (!gl) throw Error("No WebGL2");
  const renderer = new WebGLRenderer({ canvas, context: gl });
  const scene = new Scene();
  const camera = new PerspectiveCamera(53.1301024, aspect, 0.04, 80);
  const textures = new Map<string, Texture>();
  function dispose() {
    scene.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    scene.clear();
    textures.forEach((tex) => tex.dispose());
    textures.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  try {
    function panel(id: string, geo: BufferGeometry, cutout = false) {
      let map = textures.get(id);
      if (!map) {
        map = new Texture(art[id]);
        map.colorSpace = SRGBColorSpace;
        map.minFilter = LinearFilter;
        map.generateMipmaps = false;
        map.needsUpdate = true;
        textures.set(id, map);
      }
      const obj = new Mesh(
        geo,
        new MeshBasicMaterial({
          map,
          side: DoubleSide,
          alphaTest: cutout ? 0.45 : 0,
        }),
      );
      scene.add(obj);
      return obj;
    }
    const vault = panel("vault", new PlaneGeometry(aspect, 1));
    vault.position.z = -37;
    // Split only the painted leaves. The jambs and the trees stay still.
    const profile = [
      [0, 0],
      [134, 0],
      [145, 30],
      [158, 49],
      [174, 59],
      [190, 63],
      [291, 63],
      [291, 0],
      [450, 0],
    ];
    const doors = [-1, 1].map((side) => {
      function half(leaf: boolean) {
        const pos: number[] = [],
          uv: number[] = [],
          indices: number[] = [];
        const pivot = leaf ? side * 63 : 0;
        profile.forEach(([y, w], i) => {
          for (const x of leaf ? [0, w] : [w, 400]) {
            pos.push((side * x - pivot) / 75, (225 - y) / 75, 0);
            uv.push(0.5 + (side * x) / 800, 1 - y / 450);
          }
          const n = 2 * i;
          if (i && y !== profile[i - 1][0])
            indices.push(n - 2, n - 1, n, n, n - 1, n + 1);
        });
        const geo = new BufferGeometry();
        geo.setIndex(indices);
        geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
        const mesh = panel("nalanda", geo);
        mesh.position.set(pivot / 75, 0, -6);
        return mesh;
      }
      half(false);
      return { side, leaf: half(true) };
    });
    // Two nested prosceniums. Keep the central opening clear of the camera.
    for (const [z, h] of [
      [-9, 5.8],
      [-13, 4.6],
    ]) {
      const arch = panel("arches", new PlaneGeometry(h * aspect, h), true);
      arch.position.set(0, -0.45, z);
    }
    const f = frames.scroll.frame;
    const scrolls = Array.from({ length: 6 }, (_, i) => {
      const mesh = panel(
        "relics",
        new PlaneGeometry(0.58, (0.58 * f.h) / f.w),
        true,
      );
      const side = i % 2 ? 1 : -1;
      mesh.position.set(side * 0.94, 0, -8.2 - Math.floor(i / 2) * 2.3);
      return { mesh, side };
    });
    const atlas = textures.get("relics")!;
    atlas.repeat.set(f.w / art.relics.width, f.h / art.relics.height);
    atlas.offset.set(
      f.x / art.relics.width,
      1 - (f.y + f.h) / art.relics.height,
    );
    const library = panel("library", new PlaneGeometry(aspect, 1));
    library.material.transparent = true;
    library.material.depthWrite = false;
    library.renderOrder = 10;
    textures.forEach((tex) => renderer.initTexture(tex));
    return {
      dispose,
      draw(t: number) {
        const travel = 14.5 * ease(t, 0, 26);
        camera.position.set(
          0.14 * Math.sin(t * 0.52) * ease(t, 8, 14),
          0.09 * Math.sin(travel * 0.8),
          -travel,
        );
        for (const { leaf, side } of doors)
          leaf.rotation.y = -side * 1.49 * ease(t, 3, 8);
        for (const [i, { mesh, side }] of scrolls.entries()) {
          const a = t * 0.74 + i * 1.25;
          mesh.position.y = 0.23 * Math.sin(a);
          mesh.position.x = side * (0.93 + 0.12 * Math.cos(a));
          mesh.rotation.z = 0.17 * Math.sin(a);
          mesh.rotation.y = side < 0 ? 0 : Math.PI;
        }
        vault.scale.setScalar((37 - travel) * (1.03 + 0.28 * ease(t, 14, 27)));
        vault.position.y = -1.6 * ease(t, 15, 26);
        library.visible = t > 25;
        library.position.copy(camera.position);
        library.position.z -= 1;
        library.material.opacity = ease(t, 25, 29.8);
        renderer.render(scene, camera);
      },
    };
  } catch (err) {
    dispose();
    throw err;
  }
}

export function playVault(
  art: Art,
  quiet: boolean,
  quality: string,
  done: () => void,
) {
  const root = document.createElement("div");
  root.id = "vault-reveal";
  root.style.cssText =
    "position:absolute;inset:0;z-index:1000;background:#110b07;isolation:isolate";
  const skip = document.createElement("button");
  skip.textContent = "Skip  ·  Esc";
  skip.style.cssText = "position:absolute;right:2%;bottom:3%;font-size:1.25cqw";
  root.append(skip);
  document.getElementById("stage")!.append(root);
  const events = new AbortController();
  const options = { signal: events.signal, capture: true };
  let movie: ReturnType<typeof theatre> | undefined;
  let canvas: HTMLCanvasElement;
  let raf = 0,
    elapsed = 0,
    last = 0,
    paused = false,
    ended = false;
  function screen() {
    const el = document.createElement("canvas");
    el.width = quality === "LOW" ? 1280 : 1600;
    el.height = el.width / aspect;
    root.prepend(el);
    return el;
  }
  function finish() {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    events.abort();
    try {
      movie?.dispose();
    } finally {
      root.remove();
      done();
    }
  }
  function fallback() {
    const old = movie;
    movie = undefined;
    canvas.remove();
    old?.dispose();
    canvas = screen();
    root.dataset.mode = quiet ? "quiet" : "fallback";
  }
  function pause() {
    paused = true;
    last = 0;
    root.dataset.paused = "true";
  }
  function resume() {
    if (!document.hidden) {
      paused = false;
      last = 0;
      delete root.dataset.paused;
    }
  }
  window.addEventListener("blur", pause, { signal: events.signal });
  window.addEventListener("scrolls-suspend", pause, options);
  window.addEventListener("focus", resume, { signal: events.signal });
  document.addEventListener(
    "visibilitychange",
    () => (document.hidden ? pause() : resume()),
    options,
  );
  window.addEventListener(
    "keydown",
    (e) => {
      e.stopImmediatePropagation();
      e.preventDefault();
      if (!e.repeat && ["Escape", "Enter", "Space"].includes(e.code)) finish();
    },
    options,
  );
  root.addEventListener("click", finish, options);
  window.addEventListener("pagehide", finish, options);
  canvas = screen();
  // Loose file:// images are opaque origins in Chromium. WebGL silently
  // discards their pixels even though the regular canvas can draw them.
  if (!quiet && location.protocol !== "file:") {
    try {
      movie = theatre(canvas, art);
      root.dataset.mode = "flight";
      canvas.addEventListener(
        "webglcontextlost",
        () => {
          if (movie && !ended) fallback();
        },
        options,
      );
    } catch {
      fallback();
    }
  } else root.dataset.mode = quiet ? "quiet" : "fallback";
  function frame(now: number) {
    if (ended) return;
    raf = requestAnimationFrame(frame);
    if (paused) return;
    if (last) elapsed += (now - last) / 1000;
    last = now;
    if (elapsed >= 30) return finish();
    if (movie) {
      try {
        movie.draw(elapsed);
        return;
      } catch {
        fallback();
      }
    }
    const c = canvas.getContext("2d");
    if (!c) return finish();
    try {
      c.globalAlpha = 1;
      c.drawImage(
        elapsed < 16 ? art.nalanda : art.vault,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      c.globalAlpha =
        elapsed < 16 ? ease(elapsed, 6, 12) : ease(elapsed, 21, 29);
      c.drawImage(
        elapsed < 16 ? art.vault : art.library,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    } catch {
      finish();
    }
  }
  raf = requestAnimationFrame(frame);
}
