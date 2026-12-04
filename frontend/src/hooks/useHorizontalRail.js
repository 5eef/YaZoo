import { useEffect, useRef, useState } from 'react'

export function useHorizontalRail(isRtl, itemCount) {
  const ref = useRef(null)
  const [limits, setLimits] = useState({ start: true, end: true })

  useEffect(() => {
    const rail = ref.current
    if (!rail) return undefined
    const measure = () => {
      const offset = Math.abs(rail.scrollLeft)
      const start = offset < 2
      const end = rail.scrollWidth - rail.clientWidth - offset < 2
      setLimits((current) => current.start === start && current.end === end ? current : { start, end })
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(rail)
    window.addEventListener('resize', measure)
    rail.addEventListener('scroll', measure, { passive: true })
    measure()
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
      rail.removeEventListener('scroll', measure)
    }
  }, [isRtl, itemCount])

  const scroll = (direction) => {
    const rail = ref.current
    rail?.scrollBy({
      left: direction * (isRtl ? -1 : 1) * rail.clientWidth * 0.8,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return { ref, limits, scroll }
}
