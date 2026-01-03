import { forwardRef, useState, useId } from 'react'
import { Icon } from './Icon'

/**
 * Form Input component with label, error states, and variants
 *
 * @example
 * <Input label="Email" type="email" />
 * <Input label="Name" error="Name is required" />
 * <Input label="Website" type="url" helperText="Enter full URL" />
 * <Input label="Score" type="number" min={0} max={10} />
 */

export const Input = forwardRef(function Input(
  {
    label,
    type = 'text',
    error,
    helperText,
    leftIcon,
    rightIcon,
    size = 'md',
    variant = 'default',
    fullWidth = true,
    className = '',
    id: providedId,
    disabled = false,
    required = false,
    ...props
  },
  ref
) {
  const generatedId = useId()
  const id = providedId || generatedId
  const [isFocused, setIsFocused] = useState(false)

  const hasError = Boolean(error)
  const hasValue = Boolean(props.value || props.defaultValue)

  return (
    <div
      className={`
        ui-input-wrapper
        ui-input-wrapper--${size}
        ui-input-wrapper--${variant}
        ${fullWidth ? 'ui-input-wrapper--full-width' : ''}
        ${hasError ? 'ui-input-wrapper--error' : ''}
        ${isFocused ? 'ui-input-wrapper--focused' : ''}
        ${disabled ? 'ui-input-wrapper--disabled' : ''}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {label && (
        <label
          htmlFor={id}
          className={`
            ui-input__label
            ${isFocused || hasValue ? 'ui-input__label--active' : ''}
          `.trim()}
        >
          {label}
          {required && <span className="ui-input__required">*</span>}
        </label>
      )}

      <div className="ui-input__container">
        {leftIcon && (
          <span className="ui-input__icon ui-input__icon--left">
            <Icon name={leftIcon} size="sm" />
          </span>
        )}

        <input
          ref={ref}
          id={id}
          type={type}
          disabled={disabled}
          required={required}
          className={`
            ui-input
            ${leftIcon ? 'ui-input--with-left-icon' : ''}
            ${rightIcon ? 'ui-input--with-right-icon' : ''}
          `.trim()}
          onFocus={(e) => {
            setIsFocused(true)
            props.onFocus?.(e)
          }}
          onBlur={(e) => {
            setIsFocused(false)
            props.onBlur?.(e)
          }}
          {...props}
        />

        {rightIcon && (
          <span className="ui-input__icon ui-input__icon--right">
            <Icon name={rightIcon} size="sm" />
          </span>
        )}
      </div>

      {(error || helperText) && (
        <span
          className={`ui-input__helper ${hasError ? 'ui-input__helper--error' : ''}`}
        >
          {error || helperText}
        </span>
      )}
    </div>
  )
})

/**
 * Textarea variant for multi-line input
 */
export const Textarea = forwardRef(function Textarea(
  {
    label,
    error,
    helperText,
    rows = 3,
    size = 'md',
    fullWidth = true,
    className = '',
    id: providedId,
    disabled = false,
    required = false,
    ...props
  },
  ref
) {
  const generatedId = useId()
  const id = providedId || generatedId
  const [isFocused, setIsFocused] = useState(false)

  const hasError = Boolean(error)
  const hasValue = Boolean(props.value || props.defaultValue)

  return (
    <div
      className={`
        ui-input-wrapper
        ui-input-wrapper--${size}
        ${fullWidth ? 'ui-input-wrapper--full-width' : ''}
        ${hasError ? 'ui-input-wrapper--error' : ''}
        ${isFocused ? 'ui-input-wrapper--focused' : ''}
        ${disabled ? 'ui-input-wrapper--disabled' : ''}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {label && (
        <label
          htmlFor={id}
          className={`
            ui-input__label
            ${isFocused || hasValue ? 'ui-input__label--active' : ''}
          `.trim()}
        >
          {label}
          {required && <span className="ui-input__required">*</span>}
        </label>
      )}

      <textarea
        ref={ref}
        id={id}
        rows={rows}
        disabled={disabled}
        required={required}
        className="ui-input ui-textarea"
        onFocus={(e) => {
          setIsFocused(true)
          props.onFocus?.(e)
        }}
        onBlur={(e) => {
          setIsFocused(false)
          props.onBlur?.(e)
        }}
        {...props}
      />

      {(error || helperText) && (
        <span
          className={`ui-input__helper ${hasError ? 'ui-input__helper--error' : ''}`}
        >
          {error || helperText}
        </span>
      )}
    </div>
  )
})

/**
 * Select dropdown component
 */
export const Select = forwardRef(function Select(
  {
    label,
    options = [],
    error,
    helperText,
    placeholder = 'Select...',
    size = 'md',
    fullWidth = true,
    className = '',
    id: providedId,
    disabled = false,
    required = false,
    ...props
  },
  ref
) {
  const generatedId = useId()
  const id = providedId || generatedId
  const [isFocused, setIsFocused] = useState(false)

  const hasError = Boolean(error)
  const hasValue = Boolean(props.value)

  return (
    <div
      className={`
        ui-input-wrapper
        ui-input-wrapper--${size}
        ${fullWidth ? 'ui-input-wrapper--full-width' : ''}
        ${hasError ? 'ui-input-wrapper--error' : ''}
        ${isFocused ? 'ui-input-wrapper--focused' : ''}
        ${disabled ? 'ui-input-wrapper--disabled' : ''}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {label && (
        <label
          htmlFor={id}
          className={`
            ui-input__label
            ${isFocused || hasValue ? 'ui-input__label--active' : ''}
          `.trim()}
        >
          {label}
          {required && <span className="ui-input__required">*</span>}
        </label>
      )}

      <div className="ui-input__container">
        <select
          ref={ref}
          id={id}
          disabled={disabled}
          required={required}
          className="ui-input ui-select"
          onFocus={(e) => {
            setIsFocused(true)
            props.onFocus?.(e)
          }}
          onBlur={(e) => {
            setIsFocused(false)
            props.onBlur?.(e)
          }}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) =>
            typeof opt === 'string' ? (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ) : (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            )
          )}
        </select>

        <span className="ui-select__chevron">
          <Icon name="ChevronDown" size="sm" />
        </span>
      </div>

      {(error || helperText) && (
        <span
          className={`ui-input__helper ${hasError ? 'ui-input__helper--error' : ''}`}
        >
          {error || helperText}
        </span>
      )}
    </div>
  )
})

/**
 * Form group for organizing multiple inputs
 */
export function FormGroup({ children, label, className = '' }) {
  return (
    <div className={`ui-form-group ${className}`.trim()}>
      {label && <div className="ui-form-group__label">{label}</div>}
      <div className="ui-form-group__fields">{children}</div>
    </div>
  )
}

/**
 * Inline form row for horizontal input layout
 */
export function FormRow({ children, className = '' }) {
  return (
    <div className={`ui-form-row ${className}`.trim()}>
      {children}
    </div>
  )
}

export default Input
