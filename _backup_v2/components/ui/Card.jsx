import { forwardRef } from 'react'

/**
 * Card container component with optional header
 *
 * @example
 * <Card>Simple content</Card>
 *
 * <Card title="Section Title" subtitle="Optional description">
 *   Content here
 * </Card>
 *
 * <Card
 *   title="With Action"
 *   headerAction={<Button size="sm">Edit</Button>}
 * >
 *   Content with header action button
 * </Card>
 */

export const Card = forwardRef(function Card(
  {
    children,
    title,
    subtitle,
    headerAction,
    padding = 'md',
    variant = 'default',
    hover = false,
    className = '',
    ...props
  },
  ref
) {
  const hasHeader = title || subtitle || headerAction

  return (
    <div
      ref={ref}
      className={`
        ui-card
        ui-card--${variant}
        ui-card--padding-${padding}
        ${hover ? 'ui-card--hover' : ''}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      {...props}
    >
      {hasHeader && (
        <div className="ui-card__header">
          <div className="ui-card__header-text">
            {title && <h3 className="ui-card__title">{title}</h3>}
            {subtitle && <p className="ui-card__subtitle">{subtitle}</p>}
          </div>
          {headerAction && (
            <div className="ui-card__header-action">{headerAction}</div>
          )}
        </div>
      )}
      <div className="ui-card__body">{children}</div>
    </div>
  )
})

/**
 * Card section for grouping content within a card
 */
export function CardSection({ children, title, className = '' }) {
  return (
    <div className={`ui-card__section ${className}`.trim()}>
      {title && <h4 className="ui-card__section-title">{title}</h4>}
      {children}
    </div>
  )
}

/**
 * Card footer for actions at the bottom
 */
export function CardFooter({ children, align = 'end', className = '' }) {
  return (
    <div
      className={`ui-card__footer ui-card__footer--${align} ${className}`.trim()}
    >
      {children}
    </div>
  )
}

/**
 * Stat card for displaying metrics
 */
export function StatCard({
  label,
  value,
  change,
  changeType = 'neutral',
  icon,
  className = '',
}) {
  return (
    <div className={`ui-stat-card ${className}`.trim()}>
      <div className="ui-stat-card__header">
        <span className="ui-stat-card__label">{label}</span>
        {icon && <span className="ui-stat-card__icon">{icon}</span>}
      </div>
      <div className="ui-stat-card__value">{value}</div>
      {change && (
        <div className={`ui-stat-card__change ui-stat-card__change--${changeType}`}>
          {change}
        </div>
      )}
    </div>
  )
}

export default Card
