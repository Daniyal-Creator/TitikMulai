type AudioWaveProps = {
  className?: string;
};

/**
 * Dekorasi gelombang mengalir (tengah halaman login).
 * Murni dekoratif: aria-hidden, animasi CSS transform, mati saat prefers-reduced-motion (global).
 */
export function AudioWave({ className }: AudioWaveProps) {
  return (
    <svg
      viewBox="0 0 2880 560"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id="aw-blue" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#457CA4" stopOpacity="0.65" />
          <stop offset="25%" stopColor="#8DACC7" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#457CA4" stopOpacity="0.65" />
          <stop offset="75%" stopColor="#8DACC7" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#457CA4" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id="aw-sand" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8DACC7" stopOpacity="0.7" />
          <stop offset="25%" stopColor="#457CA4" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#8DACC7" stopOpacity="0.7" />
          <stop offset="75%" stopColor="#457CA4" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#8DACC7" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id="aw-orange" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#EE8B55" stopOpacity="0.55" />
          <stop offset="25%" stopColor="#EE8B55" stopOpacity="0.22" />
          <stop offset="50%" stopColor="#EE8B55" stopOpacity="0.55" />
          <stop offset="75%" stopColor="#EE8B55" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#EE8B55" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="aw-ink" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#010101" stopOpacity="0.28" />
          <stop offset="25%" stopColor="#457CA4" stopOpacity="0.16" />
          <stop offset="50%" stopColor="#010101" stopOpacity="0.28" />
          <stop offset="75%" stopColor="#457CA4" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#010101" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id="aw-mist" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8DACC7" stopOpacity="0.5" />
          <stop offset="25%" stopColor="#F2F0E9" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#8DACC7" stopOpacity="0.5" />
          <stop offset="75%" stopColor="#F2F0E9" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#8DACC7" stopOpacity="0.5" />
        </linearGradient>
      </defs>

      <g style={{ animation: "tm-flow-bob 10s ease-in-out infinite" }}>
        {/* Layer 1 - biru besar */}
        <path
          d="M0 280 C 120 280, 180 120, 340 140 C 500 160, 560 360, 740 260 C 920 160, 980 220, 1120 200 C 1260 180, 1320 280, 1440 280 C 1560 280, 1620 120, 1780 140 C 1940 160, 2000 360, 2180 260 C 2360 160, 2420 220, 2560 200 C 2700 180, 2760 280, 2880 280 L 2880 340 C 2760 340, 2700 235, 2560 255 C 2420 275, 2360 220, 2180 320 C 2000 420, 1940 230, 1780 210 C 1620 190, 1560 340, 1440 340 C 1320 340, 1260 235, 1120 255 C 980 275, 920 220, 740 320 C 560 420, 500 230, 340 210 C 180 190, 120 340, 0 340 Z"
          fill="url(#aw-sand)"
          opacity="0.55"
        />
        <path
          d="M0 295 C 120 295, 185 138, 340 158 C 500 178, 560 374, 740 278 C 920 178, 980 236, 1120 216 C 1260 196, 1320 295, 1440 295 C 1560 295, 1625 138, 1780 158 C 1940 178, 2000 374, 2180 278 C 2360 178, 2420 236, 2560 216 C 2700 196, 2760 295, 2880 295"
          stroke="#457CA4"
          strokeOpacity="0.22"
          strokeWidth="0.9"
        />

        {/* Layer 2 - biru muda */}
        <path
          d="M0 225 C 110 225, 165 65, 320 92 C 475 119, 540 320, 700 210 C 860 100, 960 185, 1100 155 C 1240 125, 1330 225, 1440 225 C 1550 225, 1605 65, 1760 92 C 1915 119, 1980 320, 2140 210 C 2300 100, 2400 185, 2540 155 C 2680 125, 2770 225, 2880 225 L 2880 272 C 2770 272, 2680 172, 2540 202 C 2400 232, 2300 152, 2140 262 C 1980 372, 1915 174, 1760 147 C 1605 120, 1550 272, 1440 272 C 1330 272, 1240 172, 1100 202 C 960 232, 860 152, 700 262 C 540 372, 475 174, 320 147 C 165 120, 110 272, 0 272 Z"
          fill="url(#aw-blue)"
          opacity="0.6"
        />
        <path
          d="M0 240 C 110 240, 168 82, 320 109 C 475 136, 540 336, 700 228 C 860 120, 960 202, 1100 172 C 1240 142, 1330 240, 1440 240 C 1550 240, 1608 82, 1760 109 C 1915 136, 1980 336, 2140 228 C 2300 120, 2400 202, 2540 172 C 2680 142, 2770 240, 2880 240"
          stroke="#8DACC7"
          strokeOpacity="0.28"
          strokeWidth="0.9"
        />

        {/* Layer 3 - mist */}
        <path
          d="M0 335 C 140 335, 200 185, 380 205 C 560 225, 600 410, 780 320 C 960 230, 1020 300, 1160 272 C 1300 244, 1340 335, 1440 335 C 1580 335, 1640 185, 1820 205 C 2000 225, 2040 410, 2220 320 C 2400 230, 2460 300, 2600 272 C 2740 244, 2780 335, 2880 335 L 2880 375 C 2780 375, 2740 286, 2600 314 C 2460 342, 2400 276, 2220 366 C 2040 456, 2000 276, 1820 256 C 1640 236, 1580 375, 1440 375 C 1340 375, 1300 286, 1160 314 C 1020 342, 960 276, 780 366 C 600 456, 560 276, 380 256 C 200 236, 140 375, 0 375 Z"
          fill="url(#aw-mist)"
          opacity="0.5"
        />
        <path
          d="M0 348 C 140 348, 205 200, 380 220 C 560 240, 602 422, 780 335 C 960 248, 1022 316, 1160 288 C 1300 260, 1340 348, 1440 348 C 1580 348, 1645 200, 1820 220 C 2000 240, 2042 422, 2220 335 C 2400 248, 2462 316, 2600 288 C 2740 260, 2780 348, 2880 348"
          stroke="#8DACC7"
          strokeOpacity="0.24"
          strokeWidth="0.8"
        />

        {/* Layer 4 - oranye aksen */}
        <path
          d="M0 175 C 130 175, 220 42, 400 72 C 580 102, 620 285, 800 180 C 980 75, 1040 165, 1180 135 C 1320 105, 1360 175, 1440 175 C 1570 175, 1660 42, 1840 72 C 2020 102, 2060 285, 2240 180 C 2420 75, 2480 165, 2620 135 C 2760 105, 2800 175, 2880 175 L 2880 218 C 2800 218, 2760 148, 2620 178 C 2480 208, 2420 122, 2240 226 C 2060 330, 2020 152, 1840 122 C 1660 92, 1570 218, 1440 218 C 1360 218, 1320 148, 1180 178 C 1040 208, 980 122, 800 226 C 620 330, 580 152, 400 122 C 220 92, 130 218, 0 218 Z"
          fill="url(#aw-orange)"
          opacity="0.45"
        />
        <path
          d="M0 189 C 130 189, 222 59, 400 89 C 580 119, 622 300, 800 198 C 980 96, 1042 182, 1180 152 C 1320 122, 1360 189, 1440 189 C 1570 189, 1662 59, 1840 89 C 2020 119, 2062 300, 2240 198 C 2420 96, 2482 182, 2620 152 C 2760 122, 2800 189, 2880 189"
          stroke="#EE8B55"
          strokeOpacity="0.2"
          strokeWidth="0.9"
        />

        {/* Layer 5 - tinta tipis depan */}
        <path
          d="M0 278 C 160 278, 240 155, 420 175 C 600 195, 660 355, 840 270 C 1020 185, 1080 250, 1220 232 C 1340 216, 1370 278, 1440 278 C 1600 278, 1680 155, 1860 175 C 2040 195, 2100 355, 2280 270 C 2460 185, 2520 250, 2660 232 C 2780 216, 2810 278, 2880 278 L 2880 304 C 2810 304, 2780 244, 2660 260 C 2520 278, 2460 214, 2280 298 C 2100 382, 2040 225, 1860 205 C 1680 185, 1600 304, 1440 304 C 1370 304, 1340 244, 1220 260 C 1080 278, 1020 214, 840 298 C 660 382, 600 225, 420 205 C 240 185, 160 304, 0 304 Z"
          fill="url(#aw-ink)"
          opacity="0.4"
        />
        <path
          d="M0 288 C 160 288, 242 168, 420 188 C 600 208, 662 365, 840 282 C 1020 199, 1082 262, 1220 244 C 1340 228, 1370 288, 1440 288 C 1600 288, 1682 168, 1860 188 C 2040 208, 2102 365, 2280 282 C 2460 199, 2522 262, 2660 244 C 2780 228, 2810 288, 2880 288"
          stroke="#457CA4"
          strokeOpacity="0.2"
          strokeWidth="0.8"
        />
      </g>
    </svg>
  );
}
