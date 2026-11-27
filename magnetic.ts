
import { gsap } from 'gsap'

export function addMagneticEffect(
  selector = 'button, a, [role="button"]'
) {
  const elements = document.querySelectorAll<HTMLElement>(selector)
  const cleanups: (() => void)[] = []

  elements.forEach((element) => {
    // Avoid moving large navigation or full-width links.
    if (element.dataset.magnetic === 'off') return

    const moveX = gsap.quickTo(element, 'x', {
      duration: 0.35,
      ease: 'power3.out',
    })

    const moveY = gsap.quickTo(element, 'y', {
      duration: 0.35,
      ease: 'power3.out',
    })

    const onMove = (event: MouseEvent) => {
      const rect = element.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2

      // Gentle movement toward the cursor.
      moveX((event.clientX - centerX) * 0.18)
      moveY((event.clientY - centerY) * 0.18)
    }

    const onLeave = () => {
      moveX(0)
      moveY(0)
    }

    element.addEventListener('mousemove', onMove)
    element.addEventListener('mouseleave', onLeave)

    cleanups.push(() => {
      element.removeEventListener('mousemove', onMove)
      element.removeEventListener('mouseleave', onLeave)
      gsap.killTweensOf(element, 'x,y')
      gsap.set(element, { x: 0, y: 0 })
    })
  })

  return () => cleanups.forEach((cleanup) => cleanup())
}
