/**
 * Haptic Feedback Utility
 *
 * Provides subtle vibration feedback for mobile interactions.
 * Uses the Vibration API with graceful fallback for unsupported devices.
 */

/**
 * Check if haptic feedback is available
 */
const canVibrate = () => 'vibrate' in navigator

/**
 * Light haptic - for taps, selections
 * Quick 10ms pulse
 */
export function hapticLight() {
    if (canVibrate()) {
        navigator.vibrate(10)
    }
}

/**
 * Medium haptic - for confirmations, nav changes
 * Slightly longer 20ms pulse
 */
export function hapticMedium() {
    if (canVibrate()) {
        navigator.vibrate(20)
    }
}

/**
 * Success haptic - for completed actions
 * Double pulse pattern: 15ms on, 50ms off, 15ms on
 */
export function hapticSuccess() {
    if (canVibrate()) {
        navigator.vibrate([15, 50, 15])
    }
}

/**
 * Error haptic - for failed actions
 * Three short pulses
 */
export function hapticError() {
    if (canVibrate()) {
        navigator.vibrate([10, 30, 10, 30, 10])
    }
}
