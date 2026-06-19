import { useState, useEffect } from "react";

export default function ProgressCircle({
  size,
  strokeWidth,
  target,
  textColor,
  className,
  gradientId,
  startColor,
  endColor
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setProgress(target);
  }, [target]);

  const offset = circumference - (progress / 100) * circumference;

  return (
    <svg width={size} height={size} className={className}>
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={startColor} />
          <stop offset="100%" stopColor={endColor} />
        </linearGradient>
      </defs>

      {/* الخلفية */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="#e5e5e5"
        strokeWidth={strokeWidth}
        fill="none"
      />

      {/* البروجريس */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={`url(#${gradientId})`}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.6s ease" }}
      />

      {/* النص */}
      <text
        x="50%"
        y="50%"
        dominantBaseline="middle"
        textAnchor="middle"
        fontSize="20"
        fill={textColor}
      >
        {progress}%
      </text>
    </svg>
  );
}
