export function IsometricSolarHouse() {
  return (
    <svg
      viewBox="0 0 380 310"
      className="h-auto w-full max-w-[340px] select-none drop-shadow-sm"
      role="img"
      aria-label="ภาพประกอบระบบโซลาร์รูฟท็อป"
    >
      {/* Bottom Teal/Sky Layer Platform */}
      <polygon
        points="190,285 335,212 190,140 45,212"
        fill="#BAE6FD"
      />
      <polygon
        points="45,212 190,285 190,295 45,222"
        fill="#38BDF8"
      />
      <polygon
        points="335,212 190,285 190,295 335,222"
        fill="#0284C7"
      />

      {/* Middle White Layer Platform */}
      <polygon
        points="190,260 335,187 190,115 45,187"
        fill="#FFFFFF"
        stroke="#E5E7EB"
        strokeWidth="1"
      />
      <polygon
        points="45,187 190,260 190,271 45,198"
        fill="#F1F5F9"
      />
      <polygon
        points="335,187 190,260 190,271 335,198"
        fill="#E2E8F0"
      />

      {/* Top Warm Amber/Cream Platform */}
      <polygon
        points="190,226 320,161 190,96 60,161"
        fill="#FDE68A"
      />
      <polygon
        points="60,161 190,226 190,236 60,171"
        fill="#FBBF24"
      />
      <polygon
        points="320,161 190,226 190,236 320,171"
        fill="#D97706"
      />

      {/* Modern House Body */}
      {/* Left Wall */}
      <polygon
        points="115,152 190,190 190,136 115,98"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="1"
      />
      {/* Right Wall */}
      <polygon
        points="190,190 265,152 265,98 190,136"
        fill="#F1F5F9"
        stroke="#E2E8F0"
        strokeWidth="1"
      />

      {/* House Windows */}
      <polygon points="132,126 164,142 164,162 132,146" fill="#0D8A72" opacity="0.85" />
      <polygon points="208,142 246,123 246,143 208,162" fill="#0F172A" opacity="0.85" />

      {/* Sloped Solar Roof */}
      <polygon
        points="105,102 190,52 275,95 190,145"
        fill="#1E293B"
        stroke="#0F172A"
        strokeWidth="1.5"
      />

      {/* Solar Panels Array on Roof */}
      <g stroke="#38BDF8" strokeWidth="0.9">
        <polygon points="128,96 162,76 192,91 158,111" fill="#0369A1" />
        <polygon points="166,74 196,57 226,72 196,89" fill="#0369A1" />
        <polygon points="163,114 197,94 227,109 193,129" fill="#0284C7" />
        <polygon points="201,92 231,74 261,89 231,107" fill="#0284C7" />
      </g>

      {/* Inverter / Smart Meter Box on Side */}
      <polygon points="256,145 274,136 274,160 256,169" fill="#0D8A72" />
      <circle cx="265" cy="148" r="2.5" fill="#A7F3D0" />

      {/* Sun Badge Floating Top-Right */}
      <circle cx="288" cy="64" r="18" fill="#FEF3C7" />
      <circle cx="288" cy="64" r="11" fill="#F59E0B" />

      {/* Mini Subsidy Card Floating Bottom-Left */}
      <g transform="translate(88, 178) rotate(-14)">
        <rect x="0" y="0" width="52" height="30" rx="5" fill="#0D8A72" />
        <rect x="6" y="7" width="16" height="4" rx="2" fill="#A7F3D0" />
        <rect x="6" y="15" width="30" height="5" rx="2" fill="#FFFFFF" />
      </g>
    </svg>
  );
}
