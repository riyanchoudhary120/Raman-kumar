import React from "react";

interface AppLogoProps {
  className?: string;
  iconClassName?: string;
}

export default function AppLogo({ className = "h-10 w-10 rounded-full", iconClassName }: AppLogoProps) {
  return (
    <div
      className={`relative flex items-center justify-center shrink-0 overflow-hidden shadow-sm ${className}`}
    >
      {/* CSS Animation for a soft floating monogram V */}
      <style>{`
        @keyframes gentleFloat {
          0%, 100% {
            transform: translateY(0.5px) scale(1.01);
          }
          50% {
            transform: translateY(-0.8px) scale(1.03);
          }
        }
        .animate-logo-v {
          animation: gentleFloat 4s ease-in-out infinite;
          transform-origin: 50% 50%;
        }
      `}</style>
      
      {/* Scalable Full-Bleed Vector Scene */}
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full select-none transition-transform duration-300 group-hover:scale-105"
      >
        <defs>
          {/* Rich contrast blend of deep dark royal lavender to luminous bright pale lavender */}
          <linearGradient id="bgLavenderMix" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E0A45" />    {/* Luxurious dark midnight lavender */}
            <stop offset="35%" stopColor="#5B21B6" />   {/* Saturated deep violet */}
            <stop offset="70%" stopColor="#C084FC" />   {/* Light glowing lavender-orchid */}
            <stop offset="100%" stopColor="#FAF5FF" />  {/* Super bright, pale lavender white */}
          </linearGradient>

          {/* Luxury display 'V' gradient - pristine off-whites to warm silver/lilac sheen */}
          <linearGradient id="vDisplayGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="50%" stopColor="#FDFBFF" />
            <stop offset="100%" stopColor="#EADFFF" />
          </linearGradient>

          {/* Smooth drop shadow for the Letter V */}
          <filter id="vShadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="2.5" stdDeviation="1.5" floodColor="#1F083A" floodOpacity="0.35" />
          </filter>

          {/* Outer elegant glass frame border */}
          <linearGradient id="borderGlass" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {/* 1. BACKGROUND: HIGH-CONTRAST MIX OF DARK & LIGHT LAVENDER */}
        <rect width="100" height="100" fill="url(#bgLavenderMix)" />
        
        {/* Soft artistic glow elements blending together */}
        <g opacity="0.8">
          {/* Deep dark lavender glowing nebula */}
          <circle cx="25" cy="30" r="38" fill="#4C1D95" filter="blur(7px)" opacity="0.6" />
          {/* Luminous light lavender spotlight */}
          <circle cx="75" cy="70" r="35" fill="#FAF5FF" filter="blur(6px)" opacity="0.8" />
          {/* Painterly brush stroke of mid-tone lavender */}
          <path d="M-10,35 Q35,10 80,20 T115,85" fill="none" stroke="#D3C5FF" strokeWidth="22" opacity="0.4" filter="blur(5px)" />
        </g>

        {/* 2. THE HIGHEST QUALITY FASHION MONOGRAM 'V' */}
        <g filter="url(#vShadow)" className="animate-logo-v">
          {/* Serif font V with thick and thin lines, highly elegant */}
          <path
            d="M 23 28 
               C 27 28, 30 31, 33 37 
               L 46.5 70.5 
               C 48 73.5, 52 73.5, 53.5 70.5 
               L 67 37 
               C 70 31, 73 28, 77 28 
               V 25 
               H 57 
               V 28 
               C 61 28, 63 30, 63 34 
               L 50 63.5 
               L 37 34 
               C 37 30, 39 28, 43 28 
               V 25 
               H 23 
               Z"
            fill="url(#vDisplayGrad)"
            stroke="#FFFFFF"
            strokeWidth="0.4"
          />

          {/* High-gloss luxury shine along the primary thick stroke of the V */}
          <path
            d="M 33 37 L 44.5 61"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.8"
          />

          {/* Subtle sparkle shine on the upper right wing */}
          <ellipse cx="61.5" cy="30" rx="1.5" ry="0.4" fill="#FFFFFF" transform="rotate(-15, 61.5, 30)" opacity="0.9" />
        </g>

        {/* 3. OPTIONAL GEOMETRIC OUTLINE FOR COUTURE EMBELLISHMENT */}
        <circle cx="50" cy="50" r="44" fill="none" stroke="url(#borderGlass)" strokeWidth="1" opacity="0.4" />
      </svg>
    </div>
  );
}
