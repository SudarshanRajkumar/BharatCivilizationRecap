export function Wheel({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" aria-hidden>
      <circle cx="24" cy="24" r="20.8" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="18.3" />
      {Array.from({ length: 24 }, (_, i) => (
        <g key={i} transform={'rotate(' + i * 15 + ' 24 24)'}>
          <path d="M24 5.8L23.15 17L24 23L24.85 17Z" fill="currentColor" stroke="none" />
          <circle cx="26.36" cy="6.4" r=".7" />
        </g>
      ))}
      <circle cx="24" cy="24" r="4.7" fill="currentColor" />
      <circle cx="24" cy="24" r="2.4" fill="#101b24" />
    </svg>
  )
}
export function Compass({ angle }: { angle: number }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" style={{ transform: 'rotate(' + -angle + 'deg)' }} aria-hidden>
      <circle cx="50" cy="50" r="42" fill="#0c1824" fillOpacity=".83" stroke="#e0c17e" />
      <circle cx="50" cy="50" r="38" stroke="#d0b472" strokeWidth=".6" />
      {Array.from({ length: 48 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 7.5 + ' 50 50)'}
          d={i % 3 ? 'M50 12v2' : 'M50 12v5'}
          stroke="#cbad70"
          strokeWidth=".9"
        />
      ))}
      {['N', 'E', 'S', 'W'].map((v, i) => (
        <g key={v} transform={'rotate(' + i * 90 + ' 50 50)'}>
          <text
            x="50"
            y="24"
            transform={'rotate(' + -i * 90 + ' 50 20)'}
            textAnchor="middle"
            fill="#ffda86"
            fontSize="11"
            fontFamily="Cinzel"
          >
            {v}
          </text>
          <path d="M50 50L35 35L45 50L35 65Z" fill="#a6844b" stroke="#dac58d" strokeWidth=".5" />
          <path d="M50 50L50 26L56 49Z" fill="#ac8246" />
          <path d="M50 50L50 26L44 49Z" fill="#ffde96" />
        </g>
      ))}
      <circle cx="50" cy="50" r="4" fill="#142632" stroke="#ffdf90" />
    </svg>
  )
}
