/**
 * MobileHeader - Responsive header with hamburger menu
 *
 * Displays a compact header on mobile with a slide-out menu
 * containing all admin actions.
 */
import { useState, useEffect } from 'react'
import { Icon, Button } from './ui'

/**
 * MobileHeader component
 * @param {Object} props
 * @param {Object} props.user - Current user object
 * @param {Object} props.profile - User profile with role
 * @param {number} props.athleteCount - Total athletes count
 * @param {number} props.selectedCount - Selected athletes count
 * @param {Function} props.onAddAthlete - Handler to open add athlete modal
 * @param {Function} props.onAskAI - Handler to open AI chat
 * @param {Function} props.onQuality - Handler to open quality dashboard
 * @param {Function} props.onExport - Handler to open export modal
 * @param {Function} props.onScrape - Handler to open scrape modal
 * @param {Function} props.onLogout - Handler for logout
 */
export function MobileHeader({
    user,
    profile,
    athleteCount = 0,
    selectedCount = 0,
    onAddAthlete,
    onAskAI,
    onQuality,
    onExport,
    onScrape,
    onLogout
}) {
    const [isMenuOpen, setIsMenuOpen] = useState(false)

    // Close menu on escape key
    useEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape') setIsMenuOpen(false)
        }
        if (isMenuOpen) {
            document.addEventListener('keydown', handleEscape)
            // Prevent body scroll when menu is open
            document.body.style.overflow = 'hidden'
        }
        return () => {
            document.removeEventListener('keydown', handleEscape)
            document.body.style.overflow = ''
        }
    }, [isMenuOpen])

    const handleMenuAction = (action) => {
        setIsMenuOpen(false)
        action?.()
    }

    return (
        <>
            <header className="header">
                <h1>
                    <Icon name="Zap" size="lg" color="amber" />
                    <span>Athlete Quick View</span>
                </h1>
                <div className="header-actions">
                    {/* Mobile menu trigger - visible on mobile via CSS */}
                    <button
                        className="mobile-menu-trigger"
                        onClick={() => setIsMenuOpen(true)}
                        aria-label="Open menu"
                        aria-expanded={isMenuOpen}
                    >
                        <Icon name="Menu" />
                    </button>

                    {/* User menu - always visible */}
                    <div className="user-menu">
                        <span className="user-email">
                            {profile?.role === 'admin' && (
                                <Icon name="Crown" size="sm" color="amber" />
                            )}
                            {user?.email}
                        </span>
                        <Button
                            variant="ghost"
                            size="sm"
                            leftIcon="LogOut"
                            onClick={onLogout}
                        >
                            Logout
                        </Button>
                    </div>
                </div>
            </header>

            {/* Mobile Menu Overlay */}
            <div
                className={`mobile-menu-overlay ${isMenuOpen ? 'open' : ''}`}
                onClick={() => setIsMenuOpen(false)}
                aria-hidden={!isMenuOpen}
            >
                <div
                    className="mobile-menu"
                    onClick={(e) => e.stopPropagation()}
                    role="dialog"
                    aria-label="Menu"
                >
                    <div className="mobile-menu-header">
                        <h2>Menu</h2>
                        <button
                            className="mobile-menu-close"
                            onClick={() => setIsMenuOpen(false)}
                            aria-label="Close menu"
                        >
                            <Icon name="X" />
                        </button>
                    </div>

                    <div className="mobile-menu-items">
                        {/* Primary action */}
                        <button
                            className="mobile-menu-item primary"
                            onClick={() => handleMenuAction(onAddAthlete)}
                        >
                            <Icon name="Plus" />
                            Add Athlete
                        </button>

                        <div className="mobile-menu-divider" />

                        {/* Secondary actions */}
                        <button
                            className="mobile-menu-item"
                            onClick={() => handleMenuAction(onAskAI)}
                        >
                            <Icon name="Sparkles" />
                            Ask AI
                        </button>

                        <button
                            className="mobile-menu-item"
                            onClick={() => handleMenuAction(onQuality)}
                        >
                            <Icon name="BarChart3" />
                            Data Quality
                        </button>

                        {selectedCount > 0 && (
                            <>
                                <div className="mobile-menu-divider" />

                                <button
                                    className="mobile-menu-item"
                                    onClick={() => handleMenuAction(onExport)}
                                >
                                    <Icon name="FileDown" />
                                    Export ({selectedCount} selected)
                                </button>

                                <button
                                    className="mobile-menu-item"
                                    onClick={() => handleMenuAction(onScrape)}
                                >
                                    <Icon name="RefreshCw" />
                                    Scrape Stats
                                </button>
                            </>
                        )}
                    </div>

                    <div className="mobile-menu-footer">
                        <div className="mobile-menu-user">
                            <Icon name="Users" size="sm" />
                            <span>{athleteCount} athletes total</span>
                        </div>
                        <button
                            className="mobile-menu-item"
                            onClick={() => handleMenuAction(onLogout)}
                        >
                            <Icon name="LogOut" />
                            Logout
                        </button>
                    </div>
                </div>
            </div>
        </>
    )
}
