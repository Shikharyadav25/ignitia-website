"use client";

import Image from "next/image";
import type { Texture } from "three";
import { useEffect, useRef } from "react";

const vertexShader = `
  varying vec2 photoUv;
  void main() {
    photoUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D photograph;
  uniform vec2 crop;
  uniform vec2 aperture;
  uniform float aspect;
  uniform float progress;
  uniform float opening;
  varying vec2 photoUv;
  void main() {
    vec2 sampled = vec2(.5) + (photoUv - vec2(.5)) * crop / (1.0 + progress * .18);
    vec3 original = texture2D(photograph, sampled).rgb;
    float light = dot(original, vec3(.2126, .7152, .0722));
    vec3 toned = mix(light * vec3(1.18, .83, 1.12), original, .48);
    vec2 offset = (photoUv - aperture) * vec2(aspect, 1.0);
    float radius = (.28 + progress * .59) * opening;
    float edge = length(offset);
    float inside = 1.0 - smoothstep(radius - .006, radius + .006, edge);
    float rim = (1.0 - smoothstep(.001, .004, abs(edge - radius))) * opening * (1.0 - progress);
    gl_FragColor = vec4(mix(mix(toned, original, inside), vec3(.87, .56, .22), rim * .72), 1.0);
    #include <colorspace_fragment>
  }
`;

export default function HeroPortrait({ src, alt }: { src: string; alt: string }) {
  const media = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = media.current;
    const output = canvas.current;
    if (!host || !output) return;
    const stage = host.closest(".hero-stage");
    if (!stage) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    let generation = 0;

    async function start() {
      dispose?.();
      dispose = undefined;
      const revision = ++generation;
      if (preference.matches || !host || !output || !stage) return;

      try {
        const {
          MathUtils, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
          SRGBColorSpace, TextureLoader, Vector2, WebGLRenderer,
        } = await import("three");
        if (revision !== generation) return;
        const renderer = new WebGLRenderer({ canvas: output, antialias: false, alpha: false });
        const scene = new Scene();
        const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const geometry = new PlaneGeometry(2, 2);
        const resting = new Vector2(.52, .55);
        const pointer = resting.clone();
        const uniforms = {
          photograph: { value: null as Texture | null },
          crop: { value: new Vector2(1, 1) },
          aperture: { value: resting.clone() },
          aspect: { value: 1 },
          progress: { value: 0 },
          opening: { value: 0 },
        };
        const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false });
        const plane = new Mesh(geometry, material);
        plane.frustumCulled = false;
        scene.add(plane);

        let frame = 0;
        let hasContext = true;
        let progress = 0;
        let startTime = 0;
        let priorTime = 0;

        function draw(time: number) {
          frame = 0;
          if (revision !== generation) return;
          if (!startTime) startTime = time;
          const seconds = Math.min(.05, (time - (priorTime || time - 16)) / 1000);
          priorTime = time;
          uniforms.aperture.value.lerp(pointer, 1 - Math.exp(-13 * seconds));
          uniforms.progress.value = MathUtils.damp(uniforms.progress.value, progress, 12, seconds);
          uniforms.opening.value = MathUtils.smoothstep(time - startTime, 0, 850);
          renderer.render(scene, camera);
          output!.dataset.rendered = "";
          if (uniforms.opening.value < 1 || uniforms.aperture.value.distanceToSquared(pointer) > .00001 ||
            Math.abs(uniforms.progress.value - progress) > .001) {
            schedule();
          }
        }
        function schedule() {
          if (hasContext && !frame && uniforms.photograph.value) frame = window.requestAnimationFrame(draw);
        }
        function scroll() {
          const bounds = stage!.getBoundingClientRect();
          progress = MathUtils.clamp(-bounds.top / (bounds.height * .65), 0, 1);
          schedule();
        }
        function resize() {
          const bounds = host!.getBoundingClientRect();
          const photo = uniforms.photograph.value?.image as HTMLImageElement | undefined;
          if (!bounds.width || !bounds.height || !photo) return;
          const aspect = bounds.width / bounds.height;
          const photoAspect = photo.naturalWidth / photo.naturalHeight;
          uniforms.aspect.value = aspect;
          uniforms.crop.value.set(Math.min(1, aspect / photoAspect), Math.min(1, photoAspect / aspect));
          renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
          renderer.setSize(bounds.width, bounds.height, false);
          scroll();
        }
        function move(event: PointerEvent) {
          if (event.pointerType !== "mouse") return;
          const bounds = host!.getBoundingClientRect();
          pointer.set((event.clientX - bounds.left) / bounds.width, 1 - (event.clientY - bounds.top) / bounds.height);
          schedule();
        }
        function leave() {
          pointer.copy(resting);
          schedule();
        }
        function contextLost() {
          hasContext = false;
          output!.removeAttribute("data-rendered");
          window.cancelAnimationFrame(frame);
          frame = 0;
        }

        const observer = new ResizeObserver(resize);
        dispose = () => {
          window.cancelAnimationFrame(frame);
          observer.disconnect();
          window.removeEventListener("scroll", scroll);
          host.removeEventListener("pointermove", move);
          host.removeEventListener("pointerleave", leave);
          output.removeEventListener("webglcontextlost", contextLost);
          output.removeAttribute("data-rendered");
          uniforms.photograph.value?.dispose();
          geometry.dispose();
          material.dispose();
          renderer.dispose();
        };
        const texture = await new TextureLoader().loadAsync(src);
        if (revision !== generation) {
          texture.dispose();
          return;
        }
        texture.colorSpace = SRGBColorSpace;
        uniforms.photograph.value = texture;
        resize();
        observer.observe(host);
        window.addEventListener("scroll", scroll, { passive: true });
        host.addEventListener("pointermove", move, { passive: true });
        host.addEventListener("pointerleave", leave);
        output.addEventListener("webglcontextlost", contextLost);
      } catch {
        if (revision === generation) {
          dispose?.();
          dispose = undefined;
        }
      }
    }

    void start();
    preference.addEventListener("change", start);
    return () => {
      generation += 1;
      preference.removeEventListener("change", start);
      dispose?.();
    };
  }, [src]);

  return <div className="hero-media" ref={media}>
    <Image src={src} alt={alt} fill preload sizes="(max-width: 760px) 100vw, 58vw" />
    <canvas className="hero-canvas" ref={canvas} aria-hidden="true" />
  </div>;
}
