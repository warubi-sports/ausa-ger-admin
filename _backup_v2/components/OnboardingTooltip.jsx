/**
 * OnboardingTooltip - Quick tour for new users
 *
 * Shows helpful tooltips on first visit to introduce key features.
 * Stores completion in localStorage to avoid showing again.
 */
import { useState, useEffect } from 'react'
import { Icon } from './ui'

const STORAGE_KEY = 'ausa_onboarding_completed'

const STEPS = [
    {
        id: 'welcome',
        title: 'Welcome to Athletes USA Quick View!',
        description: 'Let\'s take a quick tour of the key features. This will only take 30 seconds.',
        position: 'center'
    },
    {
        id: 'stats',
        title: 'Stats Bar',
        description: 'See athlete counts at a glance: total athletes, ready to promote, building profiles, and recent additions.',
        target: '.stats-bar',
        position: 'bottom'
    },
    {
        id: 'filters',
        title: 'Smart Filters',
        description: 'Filter by sport, status, or recruiting class. Use the search bar for quick lookups by name.',
        target: '.filter-bar',
        position: 'bottom'
    },
    {
        id: 'grid',
        title: 'Athlete Grid',
        description: 'Click any row to open the athlete\'s full profile. Use keyboard arrows to navigate quickly.',
        target: '.data-grid',
        position: 'top'
    },
    {
        id: 'status',
        title: 'Status Colors',
        description: '🟢 Ready to Promote  🟠 Building Profile  🔵 Placed  ⚫ Inactive — Status shows pipeline progress.',
        position: 'center'
    },
    {
        id: 'done',
        title: 'You\'re Ready!',
        description: 'That\'s the basics. Press ? anytime to see keyboard shortcuts. Happy recruiting!',
        position: 'center'
    }
]

// Mobile-specific steps
const MOBILE_STEPS = [
    {
        id: 'welcome',
        title: 'Welcome to Athletes USA!',
        description: 'Quick tour of the mobile app. Takes 20 seconds.',
        position: 'center'
    },
    {
        id: 'menu',
        title: 'Menu & Filters',
        description: 'Tap the ☰ menu to access filters and navigation options.',
        target: '.mobile-menu-trigger',
        position: 'bottom'
    },
    {
        id: 'cards',
        title: 'Athlete Cards',
        description: 'Scroll through athletes. Color dots show status: 🟢 Ready 🟠 Building 🔵 Placed',
        target: '.athlete-card',
        position: 'top'
    },
    {
        id: 'tap',
        title: 'Tap for Details',
        description: 'Tap any card to see the full athlete profile with all details.',
        position: 'center'
    },
    {
        id: 'done',
        title: 'You\'re Set!',
        description: 'Swipe through athletes and tap to explore. Happy recruiting!',
        position: 'center'
    }
]

export function OnboardingTooltip({ isMobile = false }) {
    const [currentStep, setCurrentStep] = useState(0)
    const [isVisible, setIsVisible] = useState(false)
    const [tooltipStyle, setTooltipStyle] = useState({})

    const steps = isMobile ? MOBILE_STEPS : STEPS

    useEffect(() => {
        // Check if onboarding was already completed
        const completed = localStorage.getItem(STORAGE_KEY)
        if (!completed) {
            // Small delay to let the app render first
            setTimeout(() => setIsVisible(true), 1000)
        }
    }, [])

    useEffect(() => {
        if (!isVisible) return

        const step = steps[currentStep]
        if (step.target) {
            const element = document.querySelector(step.target)
            if (element) {
                const rect = element.getBoundingClientRect()
                const pos = step.position || 'bottom'

                let style = {}
                if (pos === 'bottom') {
                    style = {
                        top: rect.bottom + 12,
                        left: Math.max(16, rect.left + rect.width / 2 - 150)
                    }
                } else if (pos === 'top') {
                    style = {
                        bottom: window.innerHeight - rect.top + 12,
                        left: Math.max(16, rect.left + rect.width / 2 - 150)
                    }
                }
                setTooltipStyle(style)
            }
        } else {
            // Center position
            setTooltipStyle({
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)'
            })
        }
    }, [currentStep, isVisible, steps])

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(prev => prev + 1)
        } else {
            handleComplete()
        }
    }

    const handleSkip = () => {
        handleComplete()
    }

    const handleComplete = () => {
        localStorage.setItem(STORAGE_KEY, 'true')
        setIsVisible(false)
    }

    if (!isVisible) return null

    const step = steps[currentStep]
    const isLast = currentStep === steps.length - 1
    const isFirst = currentStep === 0

    return (
        <>
            {/* Backdrop */}
            <div className="onboarding-backdrop" onClick={handleSkip} />

            {/* Tooltip */}
            <div className="onboarding-tooltip" style={tooltipStyle}>
                <div className="onboarding-header">
                    <span className="onboarding-step">
                        {currentStep + 1} / {steps.length}
                    </span>
                    <button className="onboarding-close" onClick={handleSkip}>
                        <Icon name="X" size="sm" />
                    </button>
                </div>

                <h3 className="onboarding-title">{step.title}</h3>
                <p className="onboarding-description">{step.description}</p>

                <div className="onboarding-actions">
                    {!isFirst && (
                        <button
                            className="onboarding-btn secondary"
                            onClick={() => setCurrentStep(prev => prev - 1)}
                        >
                            Back
                        </button>
                    )}
                    <button className="onboarding-btn primary" onClick={handleNext}>
                        {isLast ? 'Get Started' : 'Next'}
                    </button>
                </div>

                {isFirst && (
                    <button className="onboarding-skip" onClick={handleSkip}>
                        Skip tour
                    </button>
                )}
            </div>
        </>
    )
}

/**
 * Reset onboarding (for testing)
 */
export function resetOnboarding() {
    localStorage.removeItem(STORAGE_KEY)
    window.location.reload()
}
