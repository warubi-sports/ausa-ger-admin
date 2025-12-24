import { forwardRef } from 'react'
import { Icon } from './Icon'

/**
 * Unified Button component with variants and sizes
 *
 * @example
 * <Button>Default</Button>
 * <Button variant="primary">Primary Action</Button>
 * <Button variant="secondary" size="sm">Small Secondary</Button>
 * <Button variant="ghost" leftIcon="Plus">Add Item</Button>
 * <Button variant="danger" loading>Deleting...</Button>
 */

export const Button = forwardRef(function Button(
  {
    children,
    variant = 'secondary',
    size = 'md',
    leftIcon,
    rightIcon,
    loading = false,
    disabled = false,
    fullWidth = false,
    className = '',
    type = 'button',
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={`
        ui-button
        ui-button--${variant}
        ui-button--${size}
        ${fullWidth ? 'ui-button--full-width' : ''}
        ${loading ? 'ui-button--loading' : ''}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      {...props}
    >
      {/* Loading spinner */}
      {loading && (
        <span className="ui-button__spinner">
          <Icon name="Loader2" size={size === 'sm' ? 'xs' : 'sm'} />
        </span>
      )}

      {/* Left icon */}
      {leftIcon && !loading && (
        <span className="ui-button__icon ui-button__icon--left">
          <Icon name={leftIcon} size={size === 'sm' ? 'xs' : 'sm'} />
        </span>
      )}

      {/* Button text */}
      {children && <span className="ui-button__text">{children}</span>}

      {/* Right icon */}
      {rightIcon && !loading && (
        <span className="ui-button__icon ui-button__icon--right">
          <Icon name={rightIcon} size={size === 'sm' ? 'xs' : 'sm'} />
        </span>
      )}
    </button>
  )
})

/**
 * Icon-only button variant
 */
export const IconButton = forwardRef(function IconButton(
  {
    icon,
    label,
    variant = 'ghost',
    size = 'md',
    loading = false,
    disabled = false,
    className = '',
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading

  return (
    <button
      ref={ref}
      type="button"
      disabled={isDisabled}
      aria-label={label}
      title={label}
      className={`
        ui-icon-button
        ui-icon-button--${variant}
        ui-icon-button--${size}
        ${loading ? 'ui-icon-button--loading' : ''}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      {...props}
    >
      {loading ? (
        <Icon name="Loader2" size={size === 'sm' ? 'sm' : 'md'} />
      ) : (
        <Icon name={icon} size={size === 'sm' ? 'sm' : 'md'} />
      )}
    </button>
  )
})

export default Button
