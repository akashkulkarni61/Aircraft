import { motion } from 'framer-motion'

const ease = [0.22, 1, 0.36, 1]

// Fade + rise when scrolled into view. Usage: <Reveal delay={0.1}>...</Reveal>
export function Reveal({ as = 'div', delay = 0, y = 32, className, children, ...rest }) {
  const Tag = motion[as]
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -80px 0px' }}
      transition={{ duration: 0.8, delay, ease }}
      {...rest}
    >
      {children}
    </Tag>
  )
}