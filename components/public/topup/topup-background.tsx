import { useId } from "react";
import { SceneParallax } from "@/components/public/scene-parallax";

const CHAIN_OVAL_Y = [-18, 8, 34, 60, 86, 112] as const;
const CHAIN_SIDE_Y = [-31, -5, 21, 47, 73, 99, 121] as const;

function AnchorSilhouette({
  className,
  idPrefix,
}: {
  className?: string;
  idPrefix: string;
}) {
  const metalGrad = `${idPrefix}-metal`;
  const rimGrad = `${idPrefix}-rim`;
  const chainGrad = `${idPrefix}-chain`;

  return (
    <svg
      viewBox="0 0 180 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`overflow-visible ${className ?? ""}`}
    >
      <defs>
        {/* Directional metallic 3D shading */}
        <linearGradient id={metalGrad} x1="0%" y1="0%" x2="100%" y2="85%">
          <stop offset="0%" stopColor="#26160d" />
          <stop offset="32%" stopColor="#0f0a08" />
          <stop offset="72%" stopColor="#050505" />
          <stop offset="100%" stopColor="#140c08" />
        </linearGradient>
        {/* Sunset specular rim */}
        <linearGradient id={rimGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255, 237, 213, 0.52)" />
          <stop offset="40%" stopColor="rgba(251, 146, 60, 0.34)" />
          <stop offset="100%" stopColor="rgba(154, 52, 18, 0.16)" />
        </linearGradient>
        {/* Chain fade slightly brighter near the anchor */}
        <linearGradient id={chainGrad} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="rgba(251, 146, 60, 0.24)" />
          <stop offset="65%" stopColor="rgba(251, 146, 60, 0.42)" />
          <stop offset="100%" stopColor="rgba(255, 237, 213, 0.52)" />
        </linearGradient>
      </defs>

      {/* Hanging 3D chain links from top edge down into shackle ring */}
      <g>
        {/* Depth offset shadow for chain */}
        <g transform="translate(2.5, 2)" opacity="0.55">
          {CHAIN_OVAL_Y.map((cy) => (
            <rect
              key={`sh-oval-${cy}`}
              x="83.5"
              y={cy - 11}
              width="13"
              height="22"
              rx="6.5"
              stroke="#020202"
              strokeWidth="4.4"
            />
          ))}
          {CHAIN_SIDE_Y.map((cy) => (
            <rect
              key={`sh-side-${cy}`}
              x="87.6"
              y={cy - 8.5}
              width="4.8"
              height={cy === 121 ? 15 : 17}
              rx="2.4"
              fill="#020202"
            />
          ))}
        </g>

        {/* Front-facing oval links */}
        {CHAIN_OVAL_Y.map((cy) => (
          <g key={`oval-${cy}`}>
            <rect
              x="83.5"
              y={cy - 11}
              width="13"
              height="22"
              rx="6.5"
              fill="none"
              stroke="#0b0807"
              strokeWidth="4.4"
            />
            <rect
              x="82"
              y={cy - 12.5}
              width="16"
              height="25"
              rx="8"
              fill="none"
              stroke={`url(#${chainGrad})`}
              strokeWidth="1"
            />
            <rect
              x="85.2"
              y={cy - 9.2}
              width="9.6"
              height="18.4"
              rx="4.8"
              fill="none"
              stroke="rgba(255, 237, 213, 0.16)"
              strokeWidth="0.7"
            />
          </g>
        ))}

        {/* Interlocking edge-on links */}
        {CHAIN_SIDE_Y.map((cy) => (
          <g key={`side-${cy}`}>
            <rect
              x="87.5"
              y={cy - (cy === 121 ? 7 : 9)}
              width="5"
              height={cy === 121 ? 14 : 18}
              rx="2.5"
              fill={`url(#${metalGrad})`}
              stroke={`url(#${rimGrad})`}
              strokeWidth="0.9"
            />
            <line
              x1="89"
              y1={cy - (cy === 121 ? 4.5 : 6.2)}
              x2="89"
              y2={cy + (cy === 121 ? 4.5 : 6.2)}
              stroke="rgba(255, 237, 213, 0.28)"
              strokeWidth="0.8"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>

      {/* Subtle 3D thickness back-offset layer */}
      <g
        transform="translate(4, 3)"
        fill="#030303"
        opacity="0.7"
      >
        <rect x="82" y="154" width="16" height="118" rx="4" />
        <rect x="52" y="176" width="76" height="13" rx="6.5" />
        <path d="M36 226 C38 286 142 286 144 226 L131 226 C130 272 50 272 49 226 Z" />
        <path d="M78 272 L90 292 L102 272 Z" />
      </g>

      <g
        fill={`url(#${metalGrad})`}
        stroke={`url(#${rimGrad})`}
        strokeWidth="1.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* Top shackle ring */}
        <circle cx="90" cy="138" r="16" fill="none" strokeWidth="7" stroke="#0b0807" />
        <circle
          cx="90"
          cy="138"
          r="19.5"
          fill="none"
          stroke={`url(#${rimGrad})`}
          strokeWidth="1.1"
        />
        <circle
          cx="90"
          cy="138"
          r="12.5"
          fill="none"
          stroke="rgba(251, 146, 60, 0.24)"
          strokeWidth="0.9"
        />

        {/* Vertical shank */}
        <rect x="82" y="154" width="16" height="118" rx="4" />
        {/* Specular chamfer highlight down the left edge of shank */}
        <line
          x1="85.5"
          y1="158"
          x2="85.5"
          y2="266"
          stroke="rgba(255, 237, 213, 0.28)"
          strokeWidth="1.2"
        />

        {/* Horizontal stock crossbar */}
        <rect x="52" y="176" width="76" height="13" rx="6.5" />
        <circle cx="52" cy="182.5" r="7.5" />
        <circle cx="128" cy="182.5" r="7.5" />

        {/* Curved arms & flukes */}
        <path d="M36 226 C38 286 142 286 144 226 L131 226 C130 272 50 272 49 226 Z" />
        <path d="M30 232 L42 206 L58 228 L43 224 Z" />
        <path d="M150 232 L138 206 L122 228 L137 224 Z" />

        {/* Crown base tip */}
        <path d="M78 272 L90 292 L102 272 Z" />
      </g>
    </svg>
  );
}

const TOPUP_PARTICLES = [
  { left: "12%", bottom: "26%", size: "size-1.5", delay: "0.4s", dur: "8.5s", depth: "scene-depth-front" },
  { left: "26%", bottom: "18%", size: "size-1", delay: "2.8s", dur: "10.5s", depth: "scene-depth-back" },
  { left: "82%", bottom: "22%", size: "size-1.5", delay: "1.6s", dur: "9.5s", depth: "scene-depth-mid" },
  { left: "90%", bottom: "40%", size: "size-1", delay: "4.2s", dur: "11s", depth: "scene-depth-back" },
] as const;

export function TopupBackground() {
  const uid = useId().replace(/:/g, "");

  return (
    <SceneParallax>
      {/* Subtle warm edge vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 36%, rgba(8, 8, 8, 0.84) 100%)",
        }}
      />

      {/* Far parallax layer: volumetric backlight orbs behind both anchors */}
      <div
        className="scene-depth-back absolute inset-0"
        style={{
          background:
            "radial-gradient(circle 380px at 14% 38%, rgba(234, 88, 12, 0.22), transparent 100%), radial-gradient(circle 360px at 86% 36%, rgba(234, 88, 12, 0.2), transparent 100%), radial-gradient(circle 340px at 50% 92%, rgba(234, 88, 12, 0.1), transparent 100%)",
        }}
      />

      {/* Subtle mid-depth concentric sonar ring behind topup area */}
      <div className="scene-depth-mid absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center">
        <div className="size-[34rem] rounded-full border border-orange-500/8 sm:size-[42rem]" />
        <div className="absolute size-[24rem] rounded-full border border-orange-400/10 sm:size-[28rem]" />
      </div>

      {/* Drifting 3D depth dust particles */}
      {TOPUP_PARTICLES.map((p, i) => (
        <span
          key={`topup-p-${i}`}
          className={`animate-depth-float ${p.depth} absolute rounded-full bg-orange-300/65 blur-[0.5px] ${p.size}`}
          style={{
            left: p.left,
            bottom: p.bottom,
            animationDelay: p.delay,
            animationDuration: p.dur,
          }}
        />
      ))}

      {/* Foreground 3D parallax + pendulum swaying left anchor */}
      <div className="scene-depth-anchor absolute top-10 left-0 w-28 opacity-65 sm:left-6 sm:w-40 sm:opacity-90 lg:left-14 lg:w-52">
        <div className="animate-anchor-sway">
          <AnchorSilhouette
            idPrefix={`${uid}-left`}
            className="h-auto w-full drop-shadow-[0_14px_26px_rgba(234,88,12,0.18)]"
          />
        </div>
      </div>

      {/* Foreground 3D parallax + counter-swaying right anchor */}
      <div className="scene-depth-anchor absolute top-10 right-0 w-24 opacity-55 sm:right-6 sm:w-36 sm:opacity-80 lg:right-14 lg:w-44">
        <div className="animate-anchor-sway-alt">
          <AnchorSilhouette
            idPrefix={`${uid}-right`}
            className="h-auto w-full -scale-x-100 drop-shadow-[0_14px_26px_rgba(234,88,12,0.16)]"
          />
        </div>
      </div>
    </SceneParallax>
  );
}

export default TopupBackground;
