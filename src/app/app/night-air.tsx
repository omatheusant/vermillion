import { BloodMist } from "./blood-mist";
import "./night-air.css";

export function Bat({ index }: { index: number }) {
  const shade = `wing-shade-${index}`;
  return (
    <svg className="night-bat" viewBox="0 0 100 70" focusable="false">
      <defs>
        <linearGradient id={shade} x2="0" y2="1">
          <stop stopColor="#30090e" />
          <stop offset=".32" stopColor="#0d0204" />
          <stop offset=".75" stopColor="#010101" />
        </linearGradient>
      </defs>
      <g className="night-pulse" fill={`url(#${shade})`}>
        {[false, true].map((mirror) => (
          <g key={String(mirror)} transform={mirror ? "translate(100 0) scale(-1 1)" : undefined}>
            <path className="night-wing" d="M48 34 Q41 32 33 24 Q19 23 1 32 Q14 31 19 39 Q26 35 32 42 Q38 38 42 44 L49 45 Z" />
          </g>
        ))}
        <path fill="#030102" d="M47 33 Q45 31 46 26 L49 30 H51 L54 26 Q55 31 53 33 Q56 36 53 42 L55 47 L50 45 L45 47 L47 42 Q44 36 47 33Z" />
      </g>
    </svg>
  );
}

export function NightAir() {
  return (
    <div className="night-air" aria-hidden="true">
      <BloodMist />
      {[0, 1, 2, 3].map(index => <Bat key={index} index={index} />)}
    </div>
  );
}
