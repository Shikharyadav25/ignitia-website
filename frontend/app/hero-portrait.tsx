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
  uniform float progress;
  varying vec2 photoUv;
  void main() {
    float travel = smoothstep(0.0, 1.0, progress);
    vec2 center = vec2(.5, mix(.55, .47, travel));
    vec2 sampled = center + (photoUv - vec2(.5)) * crop * mix(.80, .93, travel);
    gl_FragColor = vec4(texture2D(photograph, sampled).rgb, 1.0);
    #include <colorspace_fragment>
  }
`;

export default function HeroPortrait({ src, alt }: { src: string; alt: string }) {
  const media = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    let generation = 0;

    async function start() {
      dispose?.();
      dispose = undefined;
      const revision = ++generation;
      const host = media.current;
      const output = canvas.current;
      if (preference.matches || !host || !output) return;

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
        const uniforms = {
          photograph: { value: null as Texture | null },
          crop: { value: new Vector2(1, 1) },
          progress: { value: 0 },
        };
        const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false });
        const plane = new Mesh(geometry, material);
        plane.frustumCulled = false;
        scene.add(plane);

        let frame = 0;
        let hasContext = true;
        let progress = 0;
        let priorTime = 0;

        function draw(time: number) {
          frame = 0;
          if (revision !== generation) return;
          const seconds = Math.min(.05, (time - (priorTime || time - 16)) / 1000);
          priorTime = time;
          uniforms.progress.value = MathUtils.damp(uniforms.progress.value, progress, 12, seconds);
          renderer.render(scene, camera);
          output!.dataset.rendered = "";
          if (Math.abs(uniforms.progress.value - progress) > .001) schedule();
        }
        function schedule() {
          if (hasContext && !frame && uniforms.photograph.value) frame = window.requestAnimationFrame(draw);
        }
        function scroll() {
          const bounds = host!.getBoundingClientRect();
          if (!bounds.height) return;
          progress = MathUtils.clamp((window.innerHeight * .12 - bounds.top) / (bounds.height * .7), 0, 1);
          schedule();
        }
        function resize() {
          const bounds = host!.getBoundingClientRect();
          const photo = uniforms.photograph.value?.image as HTMLImageElement | undefined;
          if (!bounds.width || !bounds.height || !photo) return;
          const aspect = bounds.width / bounds.height;
          const photoAspect = photo.naturalWidth / photo.naturalHeight;
          uniforms.crop.value.set(Math.min(1, aspect / photoAspect), Math.min(1, photoAspect / aspect));
          renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
          renderer.setSize(bounds.width, bounds.height, false);
          scroll();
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
