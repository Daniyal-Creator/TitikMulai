type AudioWaveProps = {
  className?: string;
};

/**
 * Dekorasi gelombang suara tembus pandang.
 * Murni dekoratif: aria-hidden, animasi CSS transform, mati saat prefers-reduced-motion (global).
 */
export function AudioWave({ className }: AudioWaveProps) {
  return (
    <svg
      viewBox="0 0 1440 560"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id="aw-blue" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#457CA4" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#8DACC7" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#8DACC7" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="aw-sand" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8DACC7" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#457CA4" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#457CA4" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="aw-orange" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#EE8B55" stopOpacity="0.8" />
          <stop offset="60%" stopColor="#EE8B55" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#EE8B55" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="aw-ink" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#010101" stopOpacity="0.35" />
          <stop offset="55%" stopColor="#457CA4" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#010101" stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id="aw-mist" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8DACC7" stopOpacity="0.75" />
          <stop offset="60%" stopColor="#F2F0E9" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#8DACC7" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      {/* Pita 1 - biru besar (belakang) */}
      <g style={{ animation: "tm-wave-float 14s ease-in-out infinite" }}>
        <path
          d="M-20 320 C 120 320, 180 120, 340 140 C 500 160, 560 380, 740 260 C 920 140, 980 220, 1120 200 C 1260 180, 1360 210, 1460 200 L 1460 250 C 1360 260, 1260 235, 1120 255 C 980 275, 920 200, 740 320 C 560 440, 500 230, 340 210 C 180 190, 120 380, -20 380 Z"
          fill="url(#aw-sand)"
          opacity="0.55"
        />
        <path
          d="M-20 332 C 120 332, 185 138, 340 158 C 500 178, 560 392, 740 278"
          stroke="#457CA4"
          strokeOpacity="0.22"
          strokeWidth="0.8"
        />
        <path
          d="M740 278 C 920 158, 980 236, 1120 216 C 1260 196, 1360 226, 1460 216"
          stroke="#457CA4"
          strokeOpacity="0.16"
          strokeWidth="0.8"
        />
      </g>

      {/* Pita 2 - biru muda */}
      <g style={{ animation: "tm-wave-float-alt 16s ease-in-out infinite" }}>
        <path
          d="M-20 260 C 100 260, 160 60, 320 90 C 480 120, 540 340, 700 210 C 860 80, 960 180, 1100 150 C 1240 120, 1360 165, 1460 155 L 1460 195 C 1360 205, 1240 165, 1100 195 C 960 225, 860 130, 700 260 C 540 390, 480 175, 320 145 C 160 115, 100 310, -20 310 Z"
          fill="url(#aw-blue)"
          opacity="0.6"
        />
        <path
          d="M-20 275 C 100 275, 165 78, 320 108 C 480 138, 540 352, 700 228 C 860 104, 960 198, 1100 168 C 1240 138, 1360 182, 1460 172"
          stroke="#8DACC7"
          strokeOpacity="0.28"
          strokeWidth="0.8"
        />
        <path
          d="M-20 292 C 100 292, 170 98, 320 126 C 480 154, 542 364, 700 244"
          stroke="#8DACC7"
          strokeOpacity="0.16"
          strokeWidth="0.7"
        />
      </g>

      {/* Pita 3 - mist */}
      <g style={{ animation: "tm-wave-float 18s ease-in-out infinite 1s" }}>
        <path
          d="M-20 360 C 140 350, 200 180, 380 200 C 560 220, 600 420, 780 320 C 960 220, 1020 300, 1160 270 C 1300 240, 1380 280, 1460 270 L 1460 305 C 1380 315, 1300 280, 1160 310 C 1020 340, 960 265, 780 365 C 600 465, 560 270, 380 250 C 200 230, 140 400, -20 410 Z"
          fill="url(#aw-mist)"
          opacity="0.5"
        />
        <path
          d="M-20 372 C 140 362, 205 196, 380 216 C 560 236, 602 432, 780 336 C 960 240, 1022 316, 1160 288 C 1300 260, 1380 296, 1460 286"
          stroke="#8DACC7"
          strokeOpacity="0.28"
          strokeWidth="0.8"
        />
        <path
          d="M-20 388 C 140 378, 210 214, 380 232 C 560 250, 604 444, 780 350"
          stroke="#8DACC7"
          strokeOpacity="0.16"
          strokeWidth="0.7"
        />
      </g>

      {/* Pita 4 - oranye aksen */}
      <g
        style={{ animation: "tm-wave-float-alt 15s ease-in-out infinite 0.5s" }}
      >
        <path
          d="M-20 200 C 120 190, 220 40, 400 70 C 580 100, 620 300, 800 180 C 980 60, 1040 160, 1180 130 C 1320 100, 1400 140, 1460 135 L 1460 170 C 1400 175, 1320 140, 1180 170 C 1040 200, 980 105, 800 225 C 620 345, 580 150, 400 120 C 220 90, 120 240, -20 250 Z"
          fill="url(#aw-orange)"
          opacity="0.45"
        />
        <path
          d="M-20 214 C 120 204, 222 58, 400 88 C 580 118, 622 314, 800 198 C 980 82, 1042 178, 1180 150 C 1320 122, 1400 158, 1460 152"
          stroke="#EE8B55"
          strokeOpacity="0.2"
          strokeWidth="0.8"
        />
        <path
          d="M-20 228 C 120 218, 225 76, 400 104 C 580 132, 624 326, 800 214"
          stroke="#EE8B55"
          strokeOpacity="0.12"
          strokeWidth="0.7"
        />
      </g>

      {/* Pita 5 - tinta tipis (depan, aksen) */}
      <g style={{ animation: "tm-wave-float 20s ease-in-out infinite 2s" }}>
        <path
          d="M-20 300 C 160 290, 240 150, 420 170 C 600 190, 660 360, 840 270 C 1020 180, 1080 250, 1220 230 C 1340 214, 1400 235, 1460 230 L 1460 252 C 1400 258, 1340 240, 1220 256 C 1080 276, 1020 210, 840 300 C 660 390, 600 225, 420 205 C 240 185, 160 325, -20 335 Z"
          fill="url(#aw-ink)"
          opacity="0.4"
        />
        <path
          d="M-20 310 C 160 300, 242 164, 420 184 C 600 204, 662 370, 840 284 C 1020 198, 1082 264, 1220 244 C 1340 228, 1400 248, 1460 242"
          stroke="#457CA4"
          strokeOpacity="0.2"
          strokeWidth="0.8"
        />
      </g>
    </svg>
  );
}
