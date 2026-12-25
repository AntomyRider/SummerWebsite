import { useId } from "react";
import { SceneParallax } from "@/components/public/scene-parallax";

function LoungeChairSilhouette({
  className,
  idPrefix,
}: {
  className?: string;
  idPrefix: string;
}) {
  const bodyGrad = `${idPrefix}-body`;
  const rimGrad = `${idPrefix}-rim`;
  const slatGrad = `${idPrefix}-slat`;

  return (
    <svg
      viewBox="0 0 280 165"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        {/* 3D top-lit sunset fill fading into deep silhouette */}
        <linearGradient id={bodyGrad} x1="0%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#1c110b" />
          <stop offset="48%" stopColor="#090706" />
          <stop offset="100%" stopColor="#030303" />
        </linearGradient>
        {/* Warm rim specular stroke */}
        <linearGradient id={rimGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255, 237, 213, 0.48)" />
          <stop offset="35%" stopColor="rgba(251, 146, 60, 0.34)" />
          <stop offset="100%" stopColor="rgba(154, 52, 18, 0.14)" />
        </linearGradient>
        <linearGradient id={slatGrad} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(251, 146, 60, 0.24)" />
          <stop offset="100%" stopColor="rgba(251, 146, 60, 0.04)" />
        </linearGradient>
      </defs>

      {/* Soft grounded 3D cast shadow */}
      <ellipse
        cx="134"
        cy="152"
        rx="116"
        ry="9"
        fill="rgba(0, 0, 0, 0.72)"
      />

      <g
        fill={`url(#${bodyGrad})`}
        stroke={`url(#${rimGrad})`}
        strokeWidth="1"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* Far rear frame depth offset (subtle 3D thickness) */}
        <path
          d="M36 96 L104 32 C108 28 114 29 116 34 L118 39 L48 106 Z"
          fill="#060404"
          stroke="rgba(251, 146, 60, 0.12)"
        />
        <path
          d="M34 102 L232 102 C236 102 238 107 235 110 L232 113 L38 113 Z"
          fill="#050404"
          stroke="rgba(251, 146, 60, 0.12)"
        />

        {/* Reclined backrest */}
        <path d="M22 92 L92 26 C96 22 103 23 105 28 L108 34 L38 102 Z" />
        {/* Headrest cushion with bevel highlight */}
        <rect
          x="68"
          y="34"
          width="30"
          height="13"
          rx="6.5"
          transform="rotate(-43 82 40)"
        />
        {/* Main seat frame */}
        <path d="M20 98 L224 98 C230 98 232 104 228 108 L224 111 L24 111 C18 111 16 102 20 98 Z" />
        {/* Specular top edge line along seat */}
        <line
          x1="28"
          y1="100"
          x2="220"
          y2="100"
          stroke={`url(#${slatGrad})`}
          strokeWidth="1.2"
        />
        {/* Armrest & support strut */}
        <path d="M58 64 L118 64 L120 71 L62 71 Z" />
        <path d="M74 71 L82 98 L72 98 L65 71 Z" />
        {/* Front & back legs */}
        <path d="M40 111 L28 150 L38 150 L50 111 Z" />
        <path d="M188 111 L204 150 L214 150 L198 111 Z" />
        {/* Cross support brace */}
        <path d="M46 128 L200 128 L202 133 L44 133 Z" />
      </g>
    </svg>
  );
}

const SHOP_PARTICLES = [
  { left: "10%", bottom: "16%", size: "size-1.5", delay: "0s", dur: "8s", depth: "scene-depth-front" },
  { left: "22%", bottom: "24%", size: "size-1", delay: "2.2s", dur: "10s", depth: "scene-depth-back" },
  { left: "78%", bottom: "18%", size: "size-1.5", delay: "1.1s", dur: "9s", depth: "scene-depth-front" },
  { left: "88%", bottom: "28%", size: "size-1", delay: "3.4s", dur: "11s", depth: "scene-depth-back" },
  { left: "48%", bottom: "12%", size: "size-1", delay: "4.6s", dur: "9.5s", depth: "scene-depth-mid" },
] as const;

export function ShopBackground() {
  const uid = useId().replace(/:/g, "");

  return (
    <SceneParallax>
      {/* Subtle depth vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 40%, transparent 38%, rgba(8, 8, 8, 0.84) 100%)",
        }}
      />

      {/* Far parallax layer: volumetric corner light pools */}
      <div
        className="scene-depth-back absolute inset-0"
        style={{
          background:
            "radial-gradient(circle 420px at 8% 92%, rgba(234, 88, 12, 0.2), transparent 100%), radial-gradient(circle 420px at 92% 92%, rgba(234, 88, 12, 0.2), transparent 100%)",
        }}
      />

      {/* Subtle 3D perspective floor plane grid at horizon bottom */}
      <div
        className="absolute inset-x-[-10%] -bottom-10 h-56 opacity-35"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(251, 146, 60, 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(251, 146, 60, 0.12) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          transform:
            "perspective(460px) rotateX(68deg) translate3d(calc(var(--px, 0) * -10px), 0, 0)",
          transformOrigin: "center bottom",
          maskImage:
            "linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, transparent 82%)",
          WebkitMaskImage:
            "linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, transparent 82%)",
        }}
      />

      {/* Floating 3D depth dust particles */}
      {SHOP_PARTICLES.map((p, i) => (
        <span
          key={`shop-p-${i}`}
          className={`animate-depth-float ${p.depth} absolute rounded-full bg-orange-300/70 blur-[0.5px] ${p.size}`}
          style={{
            left: p.left,
            bottom: p.bottom,
            animationDelay: p.delay,
            animationDuration: p.dur,
          }}
        />
      ))}

      {/* Foreground 3D parallax layer: Left lounge chair */}
      <div className="scene-depth-chair-left absolute -bottom-2 -left-6 w-44 opacity-65 sm:w-64 sm:opacity-90 lg:left-4 lg:w-80">
        <LoungeChairSilhouette
          idPrefix={`${uid}-left`}
          className="h-auto w-full drop-shadow-[0_-6px_22px_rgba(234,88,12,0.16)]"
        />
      </div>

      {/* Foreground 3D parallax layer: Right lounge chair */}
      <div className="scene-depth-chair-right absolute -right-6 -bottom-2 w-44 opacity-65 sm:w-64 sm:opacity-90 lg:right-4 lg:w-80">
        <LoungeChairSilhouette
          idPrefix={`${uid}-right`}
          className="h-auto w-full -scale-x-100 drop-shadow-[0_-6px_22px_rgba(234,88,12,0.16)]"
        />
      </div>
    </SceneParallax>
  );
}

export default ShopBackground;
