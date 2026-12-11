export function NorseLogo({ size = 28, light = false }: { size?: number; light?: boolean }) {
  return (
    <span className="norse-brand">
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="norseSeaGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={light ? "#ffffff" : "#0ea5e9"} />
            <stop offset="100%" stopColor={light ? "#e0f2fe" : "#005b8f"} />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="10" fill="url(#norseSeaGrad)" />
        <path
          d="M18 7.5V28.5M7.5 18H28.5"
          stroke={light ? "#0077b6" : "#ffffff"}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M9.5 23.5C12.2 21.4 15.1 21.4 18 23.5C20.9 25.6 23.8 25.6 26.5 23.5"
          stroke={light ? "#38bdf8" : "#bae6fd"}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span className={`wordmark ${light ? "light" : ""}`}>Norse Care</span>
    </span>
  );
}
