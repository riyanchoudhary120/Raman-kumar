import React from "react";

interface VisualizerProps {
  imageUrl: string;
  className?: string;
  name?: string;
}

export default function ClothingVisualizer({ imageUrl, className = "", name = "" }: VisualizerProps) {
  // If the image is a regular remote image or base64 data, use regular img
  if (!imageUrl.startsWith("svg:")) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className={`${className} object-cover`}
        referrerPolicy="no-referrer"
      />
    );
  }

  // Parse custom vector definition: svg:type:bg_color:stroke_color
  const [, type, bgColor = "#e5e7eb", strokeColor = "#374151"] = imageUrl.split(":");

  // Simple elegant vector shapes for clothing presets
  const renderIcon = () => {
    switch (type) {
      case "tshirt":
        return (
          <path
            d="M9 4L5 6V11H8V20H16V11H19V6L15 4C14 5.5 10 5.5 9 4Z"
            fill={bgColor}
            stroke={strokeColor}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        );
      case "shirt":
        return (
          <g>
            <path
              d="M9 4L4 6.5V12H7.5V20H16.5V12H20V6.5L15 4C14.5 5 9.5 5 9 4Z"
              fill={bgColor}
              stroke={strokeColor}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Collar lines */}
            <path d="M9 4L12 8L15 4" stroke={strokeColor} strokeWidth="1.5" strokeLinejoin="round" />
            {/* Button vertical strip */}
            <line x1="12" y1="8" x2="12" y2="20" stroke={strokeColor} strokeWidth="1.5" strokeDasharray="3,3" />
          </g>
        );
      case "sweater":
        return (
          <g>
            <path
              d="M10 4.5L4 7V13H7V20H17V13H20V7L14 4.5C13.5 5.2 10.5 5.2 10 4.5Z"
              fill={bgColor}
              stroke={strokeColor}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Ribbed neck collar details */}
            <path d="M10 4.5C11 5 13 5 14 4.5" stroke={strokeColor} strokeWidth="1.5" />
            <path d="M7 20H17" stroke={strokeColor} strokeWidth="2.5" />
            {/* Ribbed sleeve ends */}
            <path d="M4 13H7" stroke={strokeColor} strokeWidth="1.5" />
            <path d="M20 13H17" stroke={strokeColor} strokeWidth="1.5" />
          </g>
        );
      case "pants":
        return (
          <path
            d="M6 4H18L20 20H14.5L12 11L9.5 20H4L6 4Z"
            fill={bgColor}
            stroke={strokeColor}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        );
      case "coat":
        return (
          <g>
            <path
              d="M7 4L4 7V20H11V11H13V20H20V7L17 4H7Z"
              fill={bgColor}
              stroke={strokeColor}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Trench overlap flaps */}
            <path d="M7 4L12 11M17 4L12 11" stroke={strokeColor} strokeWidth="1.5" />
            {/* Belt lines */}
            <rect x="5.5" y="12" width="13" height="1.5" fill={strokeColor} />
          </g>
        );
      case "suit":
      case "blazer":
        return (
          <g>
            <path
              d="M8 4L4 7V20H20V7L16 4H8Z"
              fill={bgColor}
              stroke={strokeColor}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Lapel design */}
            <path d="M8 4L12 12V20" stroke={strokeColor} strokeWidth="1.5" />
            <path d="M16 4L12 12" stroke={strokeColor} strokeWidth="1.5" />
            {/* Pocket placement */}
            <rect x="5.5" y="14" width="3" height="1.5" fill="none" stroke={strokeColor} strokeWidth="1" />
            <rect x="15.5" y="14" width="3" height="1.5" fill="none" stroke={strokeColor} strokeWidth="1" />
          </g>
        );
      case "jacket":
        return (
          <g>
            <path
              d="M8 4.5L4 7.5V19H8V20H16V19H20V7.5L16 4.5H8Z"
              fill={bgColor}
              stroke={strokeColor}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Center zipper */}
            <line x1="12" y1="4.5" x2="12" y2="19" stroke={strokeColor} strokeWidth="1.5" />
            {/* Side pockets angled line */}
            <line x1="6" y1="14" x2="8" y2="16" stroke={strokeColor} strokeWidth="1.5" />
            <line x1="18" y1="14" x2="16" y2="16" stroke={strokeColor} strokeWidth="1.5" />
          </g>
        );
      default:
        return (
          <path
            d="M12 2L4 10V20H20V10L12 2Z"
            fill={bgColor}
            stroke={strokeColor}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        );
    }
  };

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center p-4 select-none ${className}`}
      style={{ backgroundColor: `${bgColor}0a` }} // Transparent tint base background
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-4/5 h-4/5 transition-transform duration-300 group-hover:scale-105"
      >
        {renderIcon()}
      </svg>
      {/* Tiny subtle aesthetic tag for items */}
      <div className="absolute bottom-2 left-2 right-2 text-center">
        <span
          className="inline-block px-2 py-0.5 text-[9px] font-semibold tracking-wider uppercase rounded-full border opacity-75 truncate max-w-full"
          style={{
            backgroundColor: bgColor,
            borderColor: strokeColor,
            color: strokeColor === "#ffffff" ? "#111827" : strokeColor
          }}
        >
          {name.split(" ")[0]}
        </span>
      </div>
    </div>
  );
}
