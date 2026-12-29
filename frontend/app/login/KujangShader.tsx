"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type KujangShaderProps = {
  src: string;
  className?: string;
};

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  v_uv.y = 1.0 - v_uv.y;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

// Lightweight procedural PBR-inspired 2D shader with true sky alpha cutout:
// Normal mapping (Sobel luminance), roughness map, ambient occlusion,
// soft directional shadows, subsurface scattering, water caustics,
// fresnel rim light, and ACES Filmic tone mapping.
const FRAGMENT_SHADER = `
precision mediump float;

varying vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_resolution;
uniform vec2 u_texSize;
uniform vec2 u_focus; // object-position equivalent (0..1)
uniform vec2 u_pointer;
uniform float u_time;

float luma(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

// Compute cover UV matching CSS object-fit: cover + object-position
vec2 coverUv(vec2 uv, vec2 viewSize, vec2 imgSize, vec2 focus) {
  float viewAspect = viewSize.x / max(viewSize.y, 1.0);
  float imgAspect = imgSize.x / max(imgSize.y, 1.0);
  vec2 scale = vec2(1.0);
  if (viewAspect > imgAspect) {
    scale.y = imgAspect / viewAspect;
  } else {
    scale.x = viewAspect / imgAspect;
  }
  return (uv - focus) * scale + focus;
}

// ACES Filmic Tone Mapping (Narkowicz approximation)
vec3 acesFilm(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

// Smooth caustic shimmer for lower cool regions
float caustics(vec2 p, float t) {
  float w1 = sin(p.x * 16.0 + t * 0.9 + sin(p.y * 10.0 - t * 0.6));
  float w2 = sin(p.y * 22.0 - t * 0.7 + cos(p.x * 14.0 + t * 0.5));
  float c = 0.5 + 0.5 * (w1 * w2);
  return smoothstep(0.65, 1.0, c);
}

void main() {
  vec2 uv = coverUv(v_uv, u_resolution, u_texSize, u_focus);
  vec2 texel = 1.0 / max(u_texSize, vec2(1.0));

  // Outside image bounds is fully transparent so waves show cleanly
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec3 base = texture2D(u_tex, clamp(uv, 0.001, 0.999)).rgb;

  // Sample exact sky color from the top-left corner so flat cream sky turns
  // truly transparent with no rectangular vertical seam around the monument.
  vec3 skyColor = texture2D(u_tex, vec2(0.02, 0.02)).rgb;
  float skyDist = length(base - skyColor);

  // Sample a small neighborhood around the pixel so light cream stone faces
  // inside the obelisk & pillars stay opaque while flat open sky stays transparent.
  float n1 = length(texture2D(u_tex, clamp(uv + texel * vec2( 4.0,  0.0), 0.001, 0.999)).rgb - skyColor);
  float n2 = length(texture2D(u_tex, clamp(uv + texel * vec2(-4.0,  0.0), 0.001, 0.999)).rgb - skyColor);
  float n3 = length(texture2D(u_tex, clamp(uv + texel * vec2( 0.0,  4.0), 0.001, 0.999)).rgb - skyColor);
  float n4 = length(texture2D(u_tex, clamp(uv + texel * vec2( 0.0, -4.0), 0.001, 0.999)).rgb - skyColor);
  float n5 = length(texture2D(u_tex, clamp(uv + texel * vec2( 8.0,  0.0), 0.001, 0.999)).rgb - skyColor);
  float n6 = length(texture2D(u_tex, clamp(uv + texel * vec2(-8.0,  0.0), 0.001, 0.999)).rgb - skyColor);
  float enclosed = min(max(n1, n5), max(n2, n6));
  float alpha = max(
    smoothstep(0.008, 0.036, skyDist),
    smoothstep(0.055, 0.14, enclosed) * smoothstep(0.04, 0.12, max(n3, n4))
  );

  // Skip heavy lighting calculations on fully transparent sky pixels
  if (alpha < 0.01) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // 1) Normal mapping via Sobel luminance gradient
  float tl = luma(texture2D(u_tex, clamp(uv + texel * vec2(-1.5, -1.5), 0.001, 0.999)).rgb);
  float tr = luma(texture2D(u_tex, clamp(uv + texel * vec2( 1.5, -1.5), 0.001, 0.999)).rgb);
  float bl = luma(texture2D(u_tex, clamp(uv + texel * vec2(-1.5,  1.5), 0.001, 0.999)).rgb);
  float br = luma(texture2D(u_tex, clamp(uv + texel * vec2( 1.5,  1.5), 0.001, 0.999)).rgb);
  float l  = luma(texture2D(u_tex, clamp(uv + texel * vec2(-1.5,  0.0), 0.001, 0.999)).rgb);
  float r  = luma(texture2D(u_tex, clamp(uv + texel * vec2( 1.5,  0.0), 0.001, 0.999)).rgb);
  float t  = luma(texture2D(u_tex, clamp(uv + texel * vec2( 0.0, -1.5), 0.001, 0.999)).rgb);
  float b  = luma(texture2D(u_tex, clamp(uv + texel * vec2( 0.0,  1.5), 0.001, 0.999)).rgb);

  float dx = (tr + 2.0 * r + br) - (tl + 2.0 * l + bl);
  float dy = (bl + 2.0 * b + br) - (tl + 2.0 * t + tr);
  vec3 normal = normalize(vec3(-dx * 2.4, -dy * 2.4, 1.0));
  float edge = clamp(length(vec2(dx, dy)) * 2.2, 0.0, 1.0);

  // 2) Roughness map
  float centerLum = luma(base);
  float isWarm = smoothstep(0.06, 0.22, base.r - base.b);
  float isCool = smoothstep(0.03, 0.14, base.b - base.r);
  float isGoldTip = isWarm * smoothstep(0.10, 0.35, 1.0 - uv.y) * smoothstep(0.30, 0.45, uv.x) * (1.0 - smoothstep(0.45, 0.56, uv.x));
  float roughness = mix(0.88, 0.36, clamp(isGoldTip * 0.95 + isCool * 0.45, 0.0, 1.0));

  // 3) Ambient occlusion
  float avgLum = (tl + tr + bl + br + l + r + t + b) * 0.125;
  float ao = clamp(1.0 - max(0.0, avgLum - centerLum) * 1.15, 0.85, 1.0);

  // 4) Soft directional light & moving shadow angle from the sun
  vec2 sunPos = vec2(0.53, 0.30);
  float sway = sin(u_time * 0.28) * 0.14;
  vec3 lightDir = normalize(vec3(
    0.55 + sway + (u_pointer.x - 0.5) * 0.28,
    -0.42 + cos(u_time * 0.22) * 0.08 + (u_pointer.y - 0.5) * 0.18,
    0.72
  ));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 halfVec = normalize(lightDir + viewDir);

  float ndl = clamp(dot(normal, lightDir), 0.0, 1.0);
  float softDirShadow = mix(0.92, 1.06, smoothstep(0.15, 0.9, ndl));
  float specPow = mix(6.0, 42.0, 1.0 - roughness);
  float spec = pow(max(dot(normal, halfVec), 0.0), specPow) * (1.0 - roughness) * 0.24;

  // Sun radiant bloom
  float sunDist = length((uv - sunPos) * vec2(1.6, 1.0));
  float sunPulse = 0.88 + 0.12 * sin(u_time * 0.9);
  float sunGlow = exp(-sunDist * sunDist * 18.0) * 0.15 * sunPulse;

  // 5) Subsurface scattering
  float backLit = smoothstep(0.55, 0.98, centerLum) * 0.35 + isWarm * 0.65;
  float sss = backLit * pow(max(dot(-normal, lightDir), 0.0), 2.0) * (1.0 - sunDist * 0.4);
  vec3 sssColor = vec3(1.0, 0.72, 0.52) * clamp(sss, 0.0, 1.0) * 0.16;

  // 6) Water caustics
  float waveMask = isCool * smoothstep(0.32, 0.52, uv.y) * (1.0 - smoothstep(0.88, 0.98, uv.y));
  float causticVal = caustics(uv * vec2(1.8, 1.3), u_time) * waveMask;
  vec3 causticColor = vec3(0.82, 0.92, 1.0) * causticVal * 0.12;

  // 7) Fresnel rim light
  float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.6) * edge;
  vec3 rimColor = vec3(0.98, 0.84, 0.64) * fresnel * (0.28 + 0.12 * sin(u_time * 0.7));

  vec3 color = base * ao * softDirShadow;
  color += vec3(1.0, 0.92, 0.80) * spec;
  color += vec3(1.0, 0.82, 0.55) * sunGlow;
  color += sssColor;
  color += causticColor;
  color += rimColor;

  // 8) Subtle saturation boost + ACES Filmic Tone Mapping for richer contrast
  float finalLuma = luma(color);
  color = mix(vec3(finalLuma), color, 1.22);
  vec3 mapped = acesFilm(color * 1.12);
  vec3 finalColor = mix(color, mapped, 0.56);

  gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0) * alpha, alpha);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function KujangShader({ src, className }: KujangShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      powerPreference: "low-power",
    });

    if (!gl) {
      setFallback(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      setFallback(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setFallback(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFallback(true);
      return;
    }

    gl.useProgram(program);
    gl.clearColor(0, 0, 0, 0);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const resLoc = gl.getUniformLocation(program, "u_resolution");
    const texSizeLoc = gl.getUniformLocation(program, "u_texSize");
    const focusLoc = gl.getUniformLocation(program, "u_focus");
    const pointerLoc = gl.getUniformLocation(program, "u_pointer");
    const timeLoc = gl.getUniformLocation(program, "u_time");

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let disposed = false;
    let rafId = 0;
    let imgW = 16;
    let imgH = 9;
    let ready = false;
    const pointer = { x: 0.5, y: 0.5 };
    const startTime = performance.now();

    const getFocus = (width: number) => {
      if (width < 640) return [0.38, 0.24] as const;
      if (width < 1024) return [0.36, 0.24] as const;
      return [0.22, 0.22] as const;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(resLoc, w, h);
      const [fx, fy] = getFocus(rect.width);
      gl.uniform2f(focusLoc, fx, fy);
    };

    const renderFrame = (now: number) => {
      if (disposed || !ready) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      const t = reduceMotion ? 0 : (now - startTime) * 0.001;
      gl.uniform1f(timeLoc, t);
      gl.uniform2f(pointerLoc, pointer.x, pointer.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!reduceMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (disposed) return;
      imgW = img.naturalWidth || 1600;
      imgH = img.naturalHeight || 900;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.uniform2f(texSizeLoc, imgW, imgH);
      ready = true;
      resize();
      renderFrame(performance.now());
    };
    img.onerror = () => {
      if (!disposed) setFallback(true);
    };
    img.src = src;

    const onResize = () => {
      resize();
      if (reduceMotion && ready) renderFrame(performance.now());
    };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX / Math.max(window.innerWidth, 1);
      pointer.y = e.clientY / Math.max(window.innerHeight, 1);
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [src]);

  if (fallback) {
    return (
      <Image
        src={src}
        alt=""
        fill
        priority
        sizes="100vw"
        className={`object-cover object-[38%_24%] sm:object-[36%_24%] lg:object-[22%_22%] ${className ?? ""}`}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className={`block h-full w-full ${className ?? ""}`}
      aria-hidden="true"
    />
  );
}
