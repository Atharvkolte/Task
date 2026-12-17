import "./TickRing.css";

const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315];

// on: shows the ticked state. animate: plays the draw + comet + spark burst.
export default function TickRing({ on = false, animate = false, size = 20 }) {
  return (
    <svg
      className={`tick-ring ${on ? "on" : ""} ${on && animate ? "play" : ""}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle className="tr-base" cx="12" cy="12" r="10" />
      <circle className="tr-disc" cx="12" cy="12" r="10" />
      <circle className="tr-draw" cx="12" cy="12" r="10" pathLength="1" />
      <path className="tr-check" d="M7 12.5l3.3 3.3L17 9" pathLength="1" />
      <g className="tr-comet">
        <circle cx="12" cy="2" r="2" />
      </g>
      <g className="tr-sparks">
        {SPARKS.map((deg) => (
          <g key={deg} transform={`rotate(${deg} 12 12)`}>
            <line x1="12" y1="0" x2="12" y2="-4" pathLength="1" />
          </g>
        ))}
      </g>
    </svg>
  );
}