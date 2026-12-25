import { useId } from "react";
import { SceneParallax } from "@/components/public/scene-parallax";

function PalmSilhouette({
  className,
  frondsClassName,
  idPrefix,
}: {
  className?: string;
  frondsClassName?: string;
  idPrefix: string;
}) {
  const bodyGrad = `${idPrefix}-body`;
  const rimGrad = `${idPrefix}-rim`;
  const backGrad = `${idPrefix}-back`;

  return (
    <svg
      viewBox="0 0 320 440"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        {/* 3D top-lit sunset fill fading into deep silhouette */}
        <linearGradient id={bodyGrad} x1="25%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#26150b" />
          <stop offset="38%" stopColor="#0a0706" />
          <stop offset="100%" stopColor="#030303" />
        </linearGradient>
        {/* Warm rim specular stroke */}
        <linearGradient id={rimGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255, 237, 213, 0.44)" />
          <stop offset="38%" stopColor="rgba(251, 146, 60, 0.28)" />
          <stop offset="100%" stopColor="rgba(154, 52, 18, 0.1)" />
        </linearGradient>
        <linearGradient id={backGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#090605" />
          <stop offset="100%" stopColor="#020202" />
        </linearGradient>
      </defs>

      {/* Subtle 3D thickness offset behind curved trunk */}
      <path
        d="M52 440 C66 360 92 275 138 195 C154 166 168 148 176 136 L191 142 C182 158 170 182 156 212 C116 292 98 368 88 440 Z"
        transform="translate(4, 3)"
        fill={`url(#${backGrad})`}
        opacity="0.72"
      />

      <g
        fill={`url(#${bodyGrad})`}
        stroke={`url(#${rimGrad})`}
        strokeWidth="0.9"
        strokeLinejoin="round"
      >
        {/* Curved leaning palm trunk */}
        <path d="M52 440 C66 360 92 275 138 195 C154 166 168 148 176 136 L191 142 C182 158 170 182 156 212 C116 292 98 368 88 440 Z" />

        {/* Subtle sunlit ridge highlight along upper-inner trunk */}
        <path
          d="M174 140 C166 152 152 170 137 198 C93 276 68 358 56 432"
          fill="none"
          stroke="rgba(255, 237, 213, 0.2)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        <g className={frondsClassName}>
          {/* Upper-left arching frond */}
          <path d="M180 140 C150 96 105 74 44 88 C82 94 114 108 136 126 C116 116 86 112 58 118 C92 122 122 132 146 144 C128 139 108 139 88 144 C118 147 146 150 176 146 Z" />

          {/* Top-left frond */}
          <path d="M182 138 C166 84 140 44 96 20 C124 44 142 74 152 104 C138 78 118 56 96 42 C118 66 134 92 146 120 C134 102 118 86 102 78 C126 96 148 118 176 142 Z" />

          {/* Top-center crown frond */}
          <path d="M184 138 C184 82 198 38 228 12 C206 42 194 78 192 112 C204 82 222 56 244 38 C222 64 206 94 196 124 C208 104 224 88 242 78 C218 98 198 120 188 142 Z" />

          {/* Upper-right sweeping frond */}
          <path d="M186 140 C222 102 268 88 312 106 C276 106 244 114 218 128 C246 120 276 122 302 134 C268 132 238 136 210 144 C232 142 256 146 276 156 C246 150 216 148 184 146 Z" />

          {/* Mid-right drooping frond */}
          <path d="M186 144 C232 136 276 154 306 196 C274 174 242 162 212 158 C242 166 268 182 288 210 C258 188 228 174 198 164 C222 174 244 190 258 212 C230 188 206 168 182 150 Z" />

          {/* Lower-right heavy drooping frond */}
          <path d="M182 148 C216 166 240 202 246 254 C228 220 212 194 194 176 C210 204 220 234 220 264 C208 232 198 202 184 176 C192 198 196 220 194 242 C188 212 182 182 178 152 Z" />

          {/* Lower-left drooping frond */}
          <path d="M176 144 C132 152 94 178 72 222 C100 194 128 176 154 166 C128 180 106 202 90 232 C114 206 138 186 164 172 C144 188 126 208 116 232 C136 202 156 174 178 150 Z" />
        </g>
      </g>
    </svg>
  );
}

const HERO_PARTICLES = [
  { left: "14%", bottom: "20%", size: "size-1.5", delay: "0s", dur: "8.5s", depth: "scene-depth-front" },
  { left: "30%", bottom: "32%", size: "size-1", delay: "2.4s", dur: "10.5s", depth: "scene-depth-back" },
  { left: "44%", bottom: "16%", size: "size-1", delay: "4.1s", dur: "9.5s", depth: "scene-depth-mid" },
  { left: "62%", bottom: "26%", size: "size-1.5", delay: "1.3s", dur: "9s", depth: "scene-depth-front" },
  { left: "78%", bottom: "22%", size: "size-1", delay: "3.2s", dur: "11s", depth: "scene-depth-back" },
  { left: "88%", bottom: "34%", size: "size-1", delay: "5s", dur: "10s", depth: "scene-depth-mid" },
] as const;

export function HeroBackground() {
  const uid = useId().replace(/:/g, "");

  return (
    <SceneParallax>
      {/* Far parallax layer: top-down volumetric orange cone spotlight */}
      <div className="scene-depth-back absolute inset-x-0 top-14 bottom-0 overflow-hidden">
        {/* Top source line flare */}
        <div className="mx-auto h-px w-72 bg-gradient-to-r from-transparent via-orange-400/80 to-transparent" />
        <div className="mx-auto -mt-3 h-10 w-64 rounded-full bg-orange-500/25 blur-2xl" />

        {/* Outer volumetric cone */}
        <div
          className="absolute inset-0 blur-2xl"
          style={{
            background:
              "conic-gradient(from 180deg at 50% 0%, transparent 148deg, rgba(194, 65, 12, 0.24) 170deg, rgba(251, 146, 60, 0.36) 180deg, rgba(194, 65, 12, 0.24) 190deg, transparent 212deg)",
            maskImage:
              "linear-gradient(to bottom, black 0%, rgba(0, 0, 0, 0.6) 55%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, rgba(0, 0, 0, 0.6) 55%, transparent 100%)",
          }}
        />

        {/* Inner focused cone core */}
        <div
          className="absolute inset-0 blur-xl"
          style={{
            background:
              "conic-gradient(from 180deg at 50% 0%, transparent 166deg, rgba(255, 237, 213, 0.16) 178deg, rgba(251, 146, 60, 0.28) 180deg, rgba(255, 237, 213, 0.16) 182deg, transparent 194deg)",
            maskImage:
              "linear-gradient(to bottom, black 0%, rgba(0, 0, 0, 0.5) 45%, transparent 90%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, rgba(0, 0, 0, 0.5) 45%, transparent 90%)",
          }}
        />
      </div>

      {/* Edge vignette for high-contrast foreground */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 35%, rgba(10, 10, 10, 0.85) 100%)",
        }}
      />

      {/* Far parallax layer: warm corner backlights */}
      <div
        className="scene-depth-back absolute inset-0"
        style={{
          background:
            "radial-gradient(circle 420px at 8% 88%, rgba(234, 88, 12, 0.22), transparent 100%), radial-gradient(circle 420px at 92% 88%, rgba(234, 88, 12, 0.22), transparent 100%)",
        }}
      />

      {/* Subtle 3D perspective floor plane grid at horizon bottom */}
      <div
        className="absolute inset-x-[-10%] -bottom-10 h-52 opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(251, 146, 60, 0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(251, 146, 60, 0.12) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
          transform:
            "perspective(460px) rotateX(68deg) translate3d(calc(var(--px, 0) * -10px), 0, 0)",
          transformOrigin: "center bottom",
          maskImage:
            "linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, transparent 80%)",
          WebkitMaskImage:
            "linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, transparent 80%)",
        }}
      />

      {/* Floating 3D depth dust particles */}
      {HERO_PARTICLES.map((p, i) => (
        <span
          key={`hero-p-${i}`}
          className={`animate-depth-float ${p.depth} absolute rounded-full bg-orange-300/70 blur-[0.5px] ${p.size}`}
          style={{
            left: p.left,
            bottom: p.bottom,
            animationDelay: p.delay,
            animationDuration: p.dur,
          }}
        />
      ))}

      {/* Foreground 3D parallax layer: Left palm tree silhouette */}
      <div className="scene-depth-palm-left absolute bottom-0 -left-6 w-48 sm:w-64 md:w-80 lg:w-[26rem]">
        <div className="animate-palm-left">
          <PalmSilhouette
            idPrefix={`${uid}-left`}
            className="relative h-auto w-full drop-shadow-[0_-8px_26px_rgba(234,88,12,0.16)]"
            frondsClassName="animate-palm-fronds-left"
          />
        </div>
      </div>

      {/* Foreground 3D parallax layer: Right palm tree silhouette (mirrored) */}
      <div className="scene-depth-palm-right absolute -right-6 bottom-0 w-44 translate-y-2 sm:w-60 md:w-76 lg:w-[24rem]">
        <div className="animate-palm-right">
          <PalmSilhouette
            idPrefix={`${uid}-right`}
            className="relative h-auto w-full -scale-x-100 drop-shadow-[0_-8px_26px_rgba(234,88,12,0.16)]"
            frondsClassName="animate-palm-fronds-right"
          />
        </div>
      </div>
    </SceneParallax>
  );
}