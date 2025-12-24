import * as LucideIcons from 'lucide-react'

/**
 * Icon wrapper for Lucide icons with consistent sizing and styling
 *
 * @example
 * <Icon name="Eye" />
 * <Icon name="Settings" size="lg" color="amber" />
 * <Icon name="Plus" size="sm" className="custom-class" />
 */

const sizes = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 28,
}

const colors = {
  current: 'currentColor',
  primary: 'var(--text-primary)',
  secondary: 'var(--text-secondary)',
  muted: 'var(--text-muted)',
  amber: 'var(--accent-primary)',
  indigo: 'var(--accent-secondary)',
  success: 'var(--accent-success)',
  warning: 'var(--accent-warning)',
  danger: 'var(--accent-danger)',
}

export function Icon({
  name,
  size = 'md',
  color = 'current',
  strokeWidth = 2,
  className = '',
  style = {},
  ...props
}) {
  const LucideIcon = LucideIcons[name]

  if (!LucideIcon) {
    console.warn(`Icon "${name}" not found in Lucide icons`)
    return null
  }

  const pixelSize = typeof size === 'number' ? size : sizes[size] || sizes.md
  const colorValue = colors[color] || color

  return (
    <LucideIcon
      size={pixelSize}
      strokeWidth={strokeWidth}
      color={colorValue}
      className={`ui-icon ${className}`.trim()}
      style={{
        flexShrink: 0,
        ...style,
      }}
      {...props}
    />
  )
}

// Export commonly used icons for convenience
export const Icons = {
  // Navigation & Actions
  Eye: (props) => <Icon name="Eye" {...props} />,
  EyeOff: (props) => <Icon name="EyeOff" {...props} />,
  Settings: (props) => <Icon name="Settings" {...props} />,
  Plus: (props) => <Icon name="Plus" {...props} />,
  Minus: (props) => <Icon name="Minus" {...props} />,
  X: (props) => <Icon name="X" {...props} />,
  Check: (props) => <Icon name="Check" {...props} />,
  ChevronDown: (props) => <Icon name="ChevronDown" {...props} />,
  ChevronUp: (props) => <Icon name="ChevronUp" {...props} />,
  ChevronLeft: (props) => <Icon name="ChevronLeft" {...props} />,
  ChevronRight: (props) => <Icon name="ChevronRight" {...props} />,

  // Data & Files
  Download: (props) => <Icon name="Download" {...props} />,
  Upload: (props) => <Icon name="Upload" {...props} />,
  FileDown: (props) => <Icon name="FileDown" {...props} />,
  FileText: (props) => <Icon name="FileText" {...props} />,
  Copy: (props) => <Icon name="Copy" {...props} />,
  Trash: (props) => <Icon name="Trash2" {...props} />,
  Edit: (props) => <Icon name="Pencil" {...props} />,
  Save: (props) => <Icon name="Save" {...props} />,

  // AI & Features
  Sparkles: (props) => <Icon name="Sparkles" {...props} />,
  Bot: (props) => <Icon name="Bot" {...props} />,
  Zap: (props) => <Icon name="Zap" {...props} />,
  Brain: (props) => <Icon name="Brain" {...props} />,

  // Status & Feedback
  AlertCircle: (props) => <Icon name="AlertCircle" {...props} />,
  CheckCircle: (props) => <Icon name="CheckCircle" {...props} />,
  Info: (props) => <Icon name="Info" {...props} />,
  Loader: (props) => <Icon name="Loader2" {...props} />,

  // Athletes & Sports
  User: (props) => <Icon name="User" {...props} />,
  Users: (props) => <Icon name="Users" {...props} />,
  Trophy: (props) => <Icon name="Trophy" {...props} />,
  Target: (props) => <Icon name="Target" {...props} />,
  TrendingUp: (props) => <Icon name="TrendingUp" {...props} />,

  // UI Elements
  Search: (props) => <Icon name="Search" {...props} />,
  Filter: (props) => <Icon name="Filter" {...props} />,
  MoreVertical: (props) => <Icon name="MoreVertical" {...props} />,
  MoreHorizontal: (props) => <Icon name="MoreHorizontal" {...props} />,
  Menu: (props) => <Icon name="Menu" {...props} />,
  ExternalLink: (props) => <Icon name="ExternalLink" {...props} />,
  Link: (props) => <Icon name="Link" {...props} />,
  Calendar: (props) => <Icon name="Calendar" {...props} />,
  Clock: (props) => <Icon name="Clock" {...props} />,
  Mail: (props) => <Icon name="Mail" {...props} />,
  Phone: (props) => <Icon name="Phone" {...props} />,
  MapPin: (props) => <Icon name="MapPin" {...props} />,
  Globe: (props) => <Icon name="Globe" {...props} />,

  // History & Versions
  History: (props) => <Icon name="History" {...props} />,
  RotateCcw: (props) => <Icon name="RotateCcw" {...props} />,
  RefreshCw: (props) => <Icon name="RefreshCw" {...props} />,
}

export default Icon
