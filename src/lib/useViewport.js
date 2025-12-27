/**
 * useViewport Hook
 *
 * Detects viewport size for responsive rendering.
 * Returns isMobile, isTablet, isDesktop flags.
 */
import { useState, useEffect } from 'react'

const BREAKPOINTS = {
    mobile: 769,  // Changed from 768 to align with CSS max-width: 768px
    tablet: 1024
}

/**
 * Custom hook for viewport detection
 * @returns {{ isMobile: boolean, isTablet: boolean, isDesktop: boolean, width: number }}
 */
export function useViewport() {
    const [width, setWidth] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth : 1024
    )

    useEffect(() => {
        let timeoutId = null

        const handleResize = () => {
            // Debounce resize events for performance
            if (timeoutId) clearTimeout(timeoutId)
            timeoutId = setTimeout(() => {
                setWidth(window.innerWidth)
            }, 100)
        }

        window.addEventListener('resize', handleResize)

        // Initial check in case SSR width doesn't match
        setWidth(window.innerWidth)

        return () => {
            window.removeEventListener('resize', handleResize)
            if (timeoutId) clearTimeout(timeoutId)
        }
    }, [])

    return {
        width,
        isMobile: width < BREAKPOINTS.mobile,
        isTablet: width >= BREAKPOINTS.mobile && width < BREAKPOINTS.tablet,
        isDesktop: width >= BREAKPOINTS.tablet
    }
}
