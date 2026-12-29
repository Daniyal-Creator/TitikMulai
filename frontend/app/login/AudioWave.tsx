type AudioWaveProps = {
  className?: string;
};

/**
 * Dekorasi gelombang mengalir mulus (seamless loop) di belakang Tugu Kujang.
 * Murni dekoratif: aria-hidden, animasi CSS transform, mati saat prefers-reduced-motion (global).
 */
export function AudioWave({ className }: AudioWaveProps) {
  return (
    <div
      className={`pointer-events-none overflow-hidden ${className ?? ""}`}
      aria-hidden="true"
    >
      {/* Lapisan belakang - mengalir lebih pelan */}
      <div
        className="absolute inset-y-0 left-0 h-full w-[200%]"
        style={{ animation: "tm-flow-left-slow 24s linear infinite" }}
      >
        <svg
          viewBox="0 0 2880 560"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="h-full w-full"
          focusable="false"
        >
          <defs>
            <linearGradient id="aw-sand-2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B79A4" stopOpacity="0.88" />
              <stop offset="25%" stopColor="#1B527A" stopOpacity="0.68" />
              <stop offset="50%" stopColor="#3B79A4" stopOpacity="0.88" />
              <stop offset="75%" stopColor="#1B527A" stopOpacity="0.68" />
              <stop offset="100%" stopColor="#3B79A4" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="aw-orange-2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#DE662B" stopOpacity="0.82" />
              <stop offset="25%" stopColor="#EE9B48" stopOpacity="0.58" />
              <stop offset="50%" stopColor="#DE662B" stopOpacity="0.82" />
              <stop offset="75%" stopColor="#EE9B48" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#DE662B" stopOpacity="0.82" />
            </linearGradient>
          </defs>

          <g style={{ animation: "tm-flow-bob 8s ease-in-out infinite" }}>
            {/* Pita oranye hangat */}
            <path
              d="M0 245 C 180 245, 240 120, 440 145 C 640 170, 720 340, 940 245 C 1160 150, 1280 245, 1440 245 C 1620 245, 1680 120, 1880 145 C 2080 170, 2160 340, 2380 245 C 2600 150, 2720 245, 2880 245 L 2880 300 C 2720 300, 2600 212, 2380 304 C 2160 396, 2080 232, 1880 206 C 1680 180, 1620 300, 1440 300 C 1280 300, 1160 212, 940 304 C 720 396, 640 232, 440 206 C 240 180, 180 300, 0 300 Z"
              fill="url(#aw-orange-2)"
              opacity="0.88"
            />
            <path
              d="M0 260 C 180 260, 245 138, 440 163 C 640 188, 722 356, 940 262 C 1160 168, 1280 260, 1440 260 C 1620 260, 1685 138, 1880 163 C 2080 188, 2162 356, 2380 262 C 2600 168, 2720 260, 2880 260"
              stroke="#B84B1B"
              strokeOpacity="0.48"
              strokeWidth="1.2"
            />

            {/* Pita biru lebar */}
            <path
              d="M0 320 C 160 320, 260 180, 480 205 C 700 230, 800 410, 1020 315 C 1240 220, 1320 320, 1440 320 C 1600 320, 1700 180, 1920 205 C 2140 230, 2240 410, 2460 315 C 2680 220, 2760 320, 2880 320 L 2880 395 C 2760 395, 2680 296, 2460 388 C 2240 480, 2140 308, 1920 282 C 1700 256, 1600 395, 1440 395 C 1320 395, 1240 296, 1020 388 C 800 480, 700 308, 480 282 C 260 256, 160 395, 0 395 Z"
              fill="url(#aw-sand-2)"
              opacity="0.86"
            />
          </g>
        </svg>
      </div>

      {/* Lapisan depan - mengalir sedikit lebih cepat & kontras halus */}
      <div
        className="absolute inset-y-0 left-0 h-full w-[200%]"
        style={{ animation: "tm-flow-left 14s linear infinite" }}
      >
        <svg
          viewBox="0 0 2880 560"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="h-full w-full"
          focusable="false"
        >
          <defs>
            <linearGradient id="aw-blue-2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#164A70" stopOpacity="0.88" />
              <stop offset="25%" stopColor="#4683AD" stopOpacity="0.64" />
              <stop offset="50%" stopColor="#164A70" stopOpacity="0.88" />
              <stop offset="75%" stopColor="#4683AD" stopOpacity="0.64" />
              <stop offset="100%" stopColor="#164A70" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="aw-mist-2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#5288B0" stopOpacity="0.72" />
              <stop offset="25%" stopColor="#D7E2EC" stopOpacity="0.38" />
              <stop offset="50%" stopColor="#5288B0" stopOpacity="0.72" />
              <stop offset="75%" stopColor="#D7E2EC" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#5288B0" stopOpacity="0.72" />
            </linearGradient>
          </defs>

          <g
            style={{ animation: "tm-flow-bob 6.5s ease-in-out 0.8s infinite" }}
          >
            {/* Pita biru utama */}
            <path
              d="M0 290 C 140 290, 220 155, 420 180 C 620 205, 700 375, 920 280 C 1140 185, 1280 290, 1440 290 C 1580 290, 1660 155, 1860 180 C 2060 205, 2140 375, 2360 280 C 2580 185, 2720 290, 2880 290 L 2880 342 C 2720 342, 2580 242, 2360 335 C 2140 428, 2060 264, 1860 238 C 1660 212, 1580 342, 1440 342 C 1280 342, 1140 242, 920 335 C 700 428, 620 264, 420 238 C 220 212, 140 342, 0 342 Z"
              fill="url(#aw-blue-2)"
              opacity="0.88"
            />
            <path
              d="M0 304 C 140 304, 224 172, 420 197 C 620 222, 704 388, 920 296 C 1140 204, 1280 304, 1440 304 C 1580 304, 1664 172, 1860 197 C 2060 222, 2144 388, 2360 296 C 2580 204, 2720 304, 2880 304"
              stroke="#123855"
              strokeOpacity="0.48"
              strokeWidth="1.2"
            />

            {/* Pita kabut bawah */}
            <path
              d="M0 370 C 180 370, 280 250, 500 272 C 720 294, 820 440, 1040 365 C 1260 290, 1340 370, 1440 370 C 1620 370, 1720 250, 1940 272 C 2160 294, 2260 440, 2480 365 C 2700 290, 2780 370, 2880 370 L 2880 412 C 2780 412, 2700 335, 2480 408 C 2260 480, 2160 338, 1940 316 C 1720 294, 1620 412, 1440 412 C 1340 412, 1260 335, 1040 408 C 820 480, 720 338, 500 316 C 280 294, 180 412, 0 412 Z"
              fill="url(#aw-mist-2)"
              opacity="0.82"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}
