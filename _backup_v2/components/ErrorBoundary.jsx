/**
 * ErrorBoundary - Catches React component errors
 *
 * Prevents app crashes by catching errors in child components
 * and displaying a friendly error message with reload option.
 */
import { Component } from 'react'
import { Icon } from './ui'

export class ErrorBoundary extends Component {
    constructor(props) {
        super(props)
        this.state = { hasError: false, error: null }
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error }
    }

    componentDidCatch(error, errorInfo) {
        console.error('ErrorBoundary caught:', error, errorInfo)
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="error-boundary">
                    <Icon name="AlertTriangle" size="xl" color="danger" />
                    <h2>Something went wrong</h2>
                    <p className="error-message">
                        {this.state.error?.message || 'An unexpected error occurred'}
                    </p>
                    <button
                        className="error-reload-btn"
                        onClick={() => window.location.reload()}
                    >
                        <Icon name="RefreshCw" size="sm" />
                        Reload App
                    </button>
                </div>
            )
        }
        return this.props.children
    }
}
