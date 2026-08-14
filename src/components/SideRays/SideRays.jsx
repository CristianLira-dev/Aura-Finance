import { useEffect, useRef, useState } from "react";
import { Mesh, Program, Renderer, Triangle } from "ogl";
import "./SideRays.css";

const hexToRgb = (hex) => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return match
    ? [parseInt(match[1], 16) / 255, parseInt(match[2], 16) / 255, parseInt(match[3], 16) / 255]
    : [1, 1, 1];
};

const originToFlip = (origin) => {
  switch (origin) {
    case "top-left":
      return [1, 0];
    case "bottom-right":
      return [0, 1];
    case "bottom-left":
      return [1, 1];
    default:
      return [0, 0];
  }
};

function SideRays({
  speed = 2.5,
  rayColor1 = "#3ecf8e",
  rayColor2 = "#75aaf9",
  intensity = 1.45,
  spread = 2,
  origin = "top-right",
  tilt = 0,
  saturation = 1.25,
  blend = 0.72,
  falloff = 1.6,
  opacity = 0.58,
  className = "",
}) {
  const containerRef = useRef(null);
  const uniformsRef = useRef(null);
  const rendererRef = useRef(null);
  const animationIdRef = useRef(null);
  const meshRef = useRef(null);
  const cleanupRef = useRef(null);
  const observerRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [hasWebglError, setHasWebglError] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return undefined;
    }

    observerRef.current = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 },
    );
    observerRef.current.observe(container);

    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isVisible || !containerRef.current) return undefined;

    let disposed = false;
    cleanupRef.current?.();
    cleanupRef.current = null;

    const initializeWebGL = async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 10));
      if (disposed || !containerRef.current) return;

      try {
        const renderer = new Renderer({
          dpr: Math.min(window.devicePixelRatio || 1, 2),
          alpha: true,
        });
        rendererRef.current = renderer;

        const gl = renderer.gl;
        gl.canvas.setAttribute("aria-hidden", "true");
        gl.canvas.style.display = "block";
        gl.canvas.style.width = "100%";
        gl.canvas.style.height = "100%";

        while (containerRef.current.firstChild) {
          containerRef.current.removeChild(containerRef.current.firstChild);
        }
        containerRef.current.appendChild(gl.canvas);

        const vertex = `
          attribute vec2 position;
          void main() {
            gl_Position = vec4(position, 0.0, 1.0);
          }
        `;

        const fragment = `
          precision highp float;

          uniform float iTime;
          uniform vec2 iResolution;
          uniform float iSpeed;
          uniform vec3 iRayColor1;
          uniform vec3 iRayColor2;
          uniform float iIntensity;
          uniform float iSpread;
          uniform float iFlipX;
          uniform float iFlipY;
          uniform float iTilt;
          uniform float iSaturation;
          uniform float iBlend;
          uniform float iFalloff;
          uniform float iOpacity;

          float rayStrength(vec2 raySource, vec2 rayRefDirection, vec2 coord, float seedA, float seedB, float speedValue) {
            vec2 sourceToCoord = coord - raySource;
            float cosAngle = dot(normalize(sourceToCoord), rayRefDirection);
            return clamp(
              (0.45 + 0.15 * sin(cosAngle * seedA + iTime * speedValue)) +
              (0.3 + 0.2 * cos(-cosAngle * seedB + iTime * speedValue)),
              0.0,
              1.0
            ) * clamp((iResolution.x - length(sourceToCoord)) / iResolution.x, 0.5, 1.0);
          }

          void main() {
            vec2 fragCoord = gl_FragCoord.xy;
            if (iFlipX > 0.5) fragCoord.x = iResolution.x - fragCoord.x;
            if (iFlipY > 0.5) fragCoord.y = iResolution.y - fragCoord.y;

            vec2 coord = vec2(fragCoord.x, iResolution.y - fragCoord.y);
            vec2 rayPos = vec2(iResolution.x * 1.1, -0.5 * iResolution.y);

            float tiltRad = iTilt * 3.14159265 / 180.0;
            float cs = cos(tiltRad);
            float sn = sin(tiltRad);
            vec2 rel = coord - rayPos;
            vec2 tiltedCoord = vec2(rel.x * cs - rel.y * sn, rel.x * sn + rel.y * cs) + rayPos;

            float halfSpread = iSpread * 0.275;
            vec2 rayRefDirection1 = normalize(vec2(cos(0.785398 + halfSpread), sin(0.785398 + halfSpread)));
            vec2 rayRefDirection2 = normalize(vec2(cos(0.785398 - halfSpread), sin(0.785398 - halfSpread)));

            vec4 rays1 = vec4(iRayColor1, 1.0) * rayStrength(rayPos, rayRefDirection1, tiltedCoord, 36.2214, 21.11349, iSpeed);
            vec4 rays2 = vec4(iRayColor2, 1.0) * rayStrength(rayPos, rayRefDirection2, tiltedCoord, 22.3991, 18.0234, iSpeed * 0.2);
            vec4 color = rays1 * (1.0 - iBlend) * 0.9 + rays2 * iBlend * 0.9;

            float distanceToLight = length(fragCoord.xy - vec2(rayPos.x, iResolution.y - rayPos.y)) / iResolution.y;
            float brightness = iIntensity * 0.4 / pow(max(distanceToLight, 0.001), iFalloff);
            color.rgb *= brightness;

            float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
            color.rgb = mix(vec3(gray), color.rgb, iSaturation);
            color.a = max(color.r, max(color.g, color.b)) * iOpacity;
            gl_FragColor = color;
          }
        `;

        const [flipX, flipY] = originToFlip(origin);
        const uniforms = {
          iTime: { value: 0 },
          iResolution: { value: [1, 1] },
          iSpeed: { value: speed },
          iRayColor1: { value: hexToRgb(rayColor1) },
          iRayColor2: { value: hexToRgb(rayColor2) },
          iIntensity: { value: intensity },
          iSpread: { value: spread },
          iFlipX: { value: flipX },
          iFlipY: { value: flipY },
          iTilt: { value: tilt },
          iSaturation: { value: saturation },
          iBlend: { value: blend },
          iFalloff: { value: falloff },
          iOpacity: { value: opacity },
        };
        uniformsRef.current = uniforms;

        const mesh = new Mesh(gl, {
          geometry: new Triangle(gl),
          program: new Program(gl, { vertex, fragment, uniforms }),
        });
        meshRef.current = mesh;

        const updateSize = () => {
          if (!containerRef.current || !renderer) return;
          renderer.dpr = Math.min(window.devicePixelRatio || 1, 2);
          const { clientWidth: width, clientHeight: height } = containerRef.current;
          renderer.setSize(width, height);
          uniforms.iResolution.value = [width * renderer.dpr, height * renderer.dpr];
        };

        const loop = (time) => {
          if (disposed || !rendererRef.current || !uniformsRef.current || !meshRef.current) return;
          uniforms.iTime.value = time * 0.001;
          renderer.render({ scene: mesh });
          animationIdRef.current = requestAnimationFrame(loop);
        };

        window.addEventListener("resize", updateSize);
        updateSize();
        animationIdRef.current = requestAnimationFrame(loop);

        cleanupRef.current = () => {
          if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
          animationIdRef.current = null;
          window.removeEventListener("resize", updateSize);
          try {
            const loseContext = renderer.gl.getExtension("WEBGL_lose_context");
            loseContext?.loseContext();
            renderer.gl.canvas.parentNode?.removeChild(renderer.gl.canvas);
          } catch {
            // The browser may already have released the WebGL context during navigation.
          }
          rendererRef.current = null;
          uniformsRef.current = null;
          meshRef.current = null;
        };
      } catch {
        setHasWebglError(true);
        rendererRef.current = null;
        uniformsRef.current = null;
        meshRef.current = null;
      }
    };

    initializeWebGL();

    return () => {
      disposed = true;
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, [blend, falloff, intensity, isVisible, opacity, origin, rayColor1, rayColor2, saturation, speed, spread, tilt]);

  return (
    <div
      ref={containerRef}
      className={`sideRaysContainer ${className}`.trim()}
      aria-hidden="true"
      data-webgl-fallback={hasWebglError ? "true" : undefined}
    />
  );
}

export default SideRays;
