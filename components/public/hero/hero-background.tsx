function PalmSilhouette({
  className,
  frondsClassName,
}: {
  className?: string;
  frondsClassName?: string;
}) {
  return (
    <svg
      viewBox="0 0 320 440"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <g
        fill="#050505"
        stroke="rgba(251, 146, 60, 0.16)"
        strokeWidth="0.75"
        strokeLinejoin="round"
      >
        {/* Curved leaning palm trunk */}
        <path d="M52 440 C66 360 92 275 138 195 C154 166 168 148 176 136 L191 142 C182 158 170 182 156 212 C116 292 98 368 88 440 Z" />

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

export function HeroBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Top-down Volumetric Orange Cone Spotlight */}
      <div className="absolute inset-x-0 top-14 bottom-0 overflow-hidden">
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

      {/* Warm corner backlights (full-viewport so glow never clips to a box edge) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle 420px at 8% 88%, rgba(234, 88, 12, 0.2), transparent 100%), radial-gradient(circle 420px at 92% 88%, rgba(234, 88, 12, 0.2), transparent 100%)",
        }}
      />

      {/* Left palm tree silhouette */}
      <div className="absolute bottom-0 -left-6 w-48 sm:w-64 md:w-80 lg:w-[26rem]">
        <div className="animate-palm-left">
          <PalmSilhouette
            className="relative h-auto w-full"
            frondsClassName="animate-palm-fronds-left"
          />
        </div>
      </div>

      {/* Right palm tree silhouette (mirrored & slightly varied) */}
      <div className="absolute bottom-0 -right-6 w-44 translate-y-2 sm:w-60 md:w-76 lg:w-[24rem]">
        <div className="animate-palm-right">
          <PalmSilhouette
            className="relative h-auto w-full -scale-x-100"
            frondsClassName="animate-palm-fronds-right"
          />
        </div>
      </div>
    </div>
  );
}
