
import React, { useMemo } from 'react';

interface Segment {
  color: string;
  value: number | string; // Changed to allow 'Mystery' or special labels
  text?: string;
}

interface WheelProps {
  segments: Segment[];
  rotation: number;
  isSpinning: boolean;
}

export const Wheel: React.FC<WheelProps> = ({ segments, rotation, isSpinning }) => {
  const numSegments = segments.length;
  const radius = 140; 
  const centerX = 150;
  const centerY = 150;

  // Generate SVG paths for wheel segments
  const wheelPaths = useMemo(() => {
    const anglePerSegment = 360 / numSegments;
    const paths = [];

    for (let i = 0; i < numSegments; i++) {
      const startAngle = i * anglePerSegment;
      const endAngle = (i + 1) * anglePerSegment;
      
      const startRad = (startAngle - 90) * (Math.PI / 180);
      const endRad = (endAngle - 90) * (Math.PI / 180);

      const x1 = centerX + radius * Math.cos(startRad);
      const y1 = centerY + radius * Math.sin(startRad);
      const x2 = centerX + radius * Math.cos(endRad);
      const y2 = centerY + radius * Math.sin(endRad);

      const d = `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2} Z`;
      
      const midAngle = startAngle + anglePerSegment / 2;
      const textRadius = radius * 0.7; 
      const textRad = (midAngle - 90) * (Math.PI / 180);
      const textX = centerX + textRadius * Math.cos(textRad);
      const textY = centerY + textRadius * Math.sin(textRad);

      paths.push({
        d,
        color: segments[i].color,
        value: segments[i].value,
        label: segments[i].text,
        textX,
        textY,
        rotation: midAngle
      });
    }
    return paths;
  }, [segments, numSegments]);

  return (
    <div className="relative w-[300px] h-[300px] md:w-[450px] md:h-[450px] lg:w-[550px] lg:h-[550px] xl:w-[640px] xl:h-[640px] mx-auto transition-all duration-300">
      <style>{`
        @keyframes tick {
          0% { transform: translate(-50%, -1rem) rotate(0deg); }
          50% { transform: translate(-50%, -1rem) rotate(-15deg); }
          100% { transform: translate(-50%, -1rem) rotate(0deg); }
        }
        .animate-tick {
          animation: tick 0.15s infinite;
          transform-origin: top center;
        }
      `}</style>

      {/* Pointer with Ticker Animation */}
      <div className={`absolute top-0 left-1/2 z-20 text-red-600 wheel-pointer drop-shadow-lg ${isSpinning ? 'animate-tick' : '-translate-x-1/2 -translate-y-4'}`}>
         <svg width="60" height="60" viewBox="0 0 40 40">
            <path d="M20 40 L5 10 L35 10 Z" fill="currentColor" stroke="white" strokeWidth="2" />
            <circle cx="20" cy="10" r="5" fill="#991b1b" />
         </svg>
      </div>

      {/* The Wheel */}
      <div 
        className="w-full h-full rounded-full border-8 border-white shadow-2xl overflow-hidden"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: isSpinning ? 'transform 4s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none'
        }}
      >
        <svg viewBox="0 0 300 300" className="w-full h-full">
          {wheelPaths.map((segment, i) => (
            <g key={i}>
              <path d={segment.d} fill={segment.color} stroke="white" strokeWidth="3" />
              {/* Text Value */}
              <text
                x={segment.textX}
                y={segment.textY}
                fill="white"
                fontSize={typeof segment.value === 'string' ? "40" : "28"}
                fontWeight="900"
                textAnchor="middle"
                dominantBaseline="middle"
                style={{ textShadow: '2px 2px 0px rgba(0,0,0,0.3)' }}
                transform={`rotate(${segment.rotation}, ${segment.textX}, ${segment.textY})`}
              >
                {segment.label || segment.value}
              </text>
            </g>
          ))}
          {/* Center Hub */}
          <circle cx={centerX} cy={centerY} r="25" fill="white" className="drop-shadow-md" />
          <circle cx={centerX} cy={centerY} r="15" fill="#e5e7eb" />
          <text x={centerX} y={centerY} dy="2" textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="#666">⭐</text>
        </svg>
      </div>
      
      {/* Base/Stand Visual Shadow */}
      <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-48 h-12 bg-gray-400 rounded-full -z-10 blur-xl opacity-40"></div>
    </div>
  );
};
