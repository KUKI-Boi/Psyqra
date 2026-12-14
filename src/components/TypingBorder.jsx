import ElectricBorder from './ElectricBorder'

export default function TypingBorder({children, radius=8, active=true, className=''}) {
  return <ElectricBorder active={active} color="#ad9bff" glowColor="#8170eb"
    speed={0.32} chaos={0.16} spread={0.18} strands={1} thickness={1}
    intensity={0.48} glow={0.22} arcs={0} flicker={0} intro={false}
    interactive={false} borderRadius={radius} className={className}>
    {children}
  </ElectricBorder>
}
