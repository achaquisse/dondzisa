import { useId } from "react";

export const APP_NAME = "Dondzisa";

/**
 * The Dondzisa mark: a teacher pointing at a blackboard on a soft brand
 * gradient. Inline SVG so it can animate (`animated`); the same artwork lives
 * in public/assets/dondzisa-mark.svg for the favicon.
 */
export function BrandMark({ size = 36, animated = false, className = "" }) {
  const id = useId().replace(/:/g, "");
  const bg = `dz-bg-${id}`;
  const tile = `dz-tile-${id}`;
  const inside = `dz-in-${id}`;
  const outside = `dz-out-${id}`;
  return (
    <svg
      role="img"
      aria-label={APP_NAME}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={"dz-mark" + (animated ? " dz-animated" : "") + " " + className}
      style={{ flexShrink: 0, display: "block" }}
    >
      <defs>
        <linearGradient
          id={bg}
          x1="0"
          y1="0"
          x2="64"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#E8335A" />
          <stop offset="1" stopColor="#C8103A" />
        </linearGradient>
        <clipPath id={tile}>
          <rect width="64" height="64" rx="15" />
        </clipPath>
        <clipPath id={inside}>
          <rect x="24" y="10" width="32" height="22" rx="3" />
        </clipPath>
        <mask id={outside}>
          <rect width="64" height="64" fill="#fff" />
          <rect x="24" y="10" width="32" height="22" rx="3" fill="#000" />
        </mask>
      </defs>
      <g clipPath={`url(#${tile})`}>
        <rect width="64" height="64" fill={`url(#${bg})`} />
        <rect x="24" y="10" width="32" height="22" rx="3" fill="#FFFFFF" />
        <g
          stroke="#D9123F"
          strokeOpacity="0.45"
          strokeWidth="2.6"
          strokeLinecap="round"
        >
          <path
            className="dz-chalk dz-chalk-1"
            d="M31 17.5 H49"
            pathLength={1}
          />
          <path
            className="dz-chalk dz-chalk-2"
            d="M39 23.5 H49"
            pathLength={1}
          />
        </g>
        <circle cx="15" cy="31" r="5.2" fill="#FFFFFF" />
        <path
          d="M4 66 V48 C4 42 8.5 38.5 15 38.5 C20 38.5 23.5 41 24.5 45 L25 66 Z"
          fill="#FFFFFF"
        />
        <g mask={`url(#${outside})`}>
          <g className="dz-arm" stroke="#FFFFFF" strokeLinecap="round">
            <path d="M19.5 42 L27 35.5" strokeWidth="4.6" />
            <path d="M27 35.5 L37 25.5" strokeWidth="2.2" />
          </g>
        </g>
        <g clipPath={`url(#${inside})`}>
          <g className="dz-arm" stroke="#D9123F" strokeLinecap="round">
            <path d="M27 35.5 L37 25.5" strokeWidth="2.2" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** Mark + wordmark, for places with room for the full name. */
export function BrandLogo({ size = 36, animated = false, className = "" }) {
  return (
    <span className={"brand-logo " + className}>
      <BrandMark size={size} animated={animated} />
      <span className="brand-wordmark" style={{ fontSize: size * 0.62 }}>
        {APP_NAME}
      </span>
    </span>
  );
}
