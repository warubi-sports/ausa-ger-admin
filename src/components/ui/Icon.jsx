/**
 * Icon wrapper for Lucide icons with tree-shaking support
 *
 * IMPORTANT: Only icons explicitly imported here will be included in the bundle.
 * This reduces bundle size from ~585KB to ~15KB.
 *
 * To add a new icon:
 * 1. Import it from 'lucide-react'
 * 2. Add it to ICON_MAP
 *
 * @example
 * <Icon name="Eye" />
 * <Icon name="Settings" size="lg" color="amber" />
 */

import {
  // Navigation & Actions
  Eye,
  EyeOff,
  Settings,
  Plus,
  Minus,
  X,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,

  // Data & Files
  Download,
  Upload,
  FileDown,
  FileText,
  FileSpreadsheet,
  Copy,
  Trash2,
  Pencil,
  Save,
  Clipboard,
  Archive,
  Folder,

  // AI & Features
  Sparkles,
  Bot,
  Zap,
  Brain,

  // Status & Feedback
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  Loader2,
  Cloud,

  // Athletes & Sports
  User,
  UserPlus,
  Users,
  Trophy,
  Target,
  TrendingUp,
  Crown,
  Star,
  Activity,

  // UI Elements
  Search,
  Filter,
  MoreVertical,
  MoreHorizontal,
  Menu,
  Columns,
  LayoutGrid,
  BarChart3,

  // Links & External
  ExternalLink,
  Link,
  Globe,
  Video,

  // Time & Location
  Calendar,
  Clock,
  MapPin,

  // Communication
  Mail,
  Phone,

  // History & Versions
  History,
  RotateCcw,
  RefreshCw,

  // Auth & Users
  LogOut,

  // Education & Buildings
  GraduationCap,
  Building,
  DollarSign,

  // Nature & Seasons (for cycle tabs)
  Leaf,
  Sprout,
} from 'lucide-react'

// Static icon map - only these icons will be in the bundle
const ICON_MAP = {
  // Navigation & Actions
  Eye,
  EyeOff,
  Settings,
  Plus,
  Minus,
  X,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,

  // Data & Files
  Download,
  Upload,
  FileDown,
  FileText,
  FileSpreadsheet,
  Copy,
  Trash2,
  Pencil,
  Save,
  Clipboard,
  Archive,
  Folder,

  // AI & Features
  Sparkles,
  Bot,
  Zap,
  Brain,

  // Status & Feedback
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  Loader2,
  Cloud,

  // Athletes & Sports
  User,
  UserPlus,
  Users,
  Trophy,
  Target,
  TrendingUp,
  Crown,
  Star,
  Activity,

  // UI Elements
  Search,
  Filter,
  MoreVertical,
  MoreHorizontal,
  Menu,
  Columns,
  LayoutGrid,
  BarChart3,

  // Links & External
  ExternalLink,
  Link,
  Globe,
  Video,

  // Time & Location
  Calendar,
  Clock,
  MapPin,

  // Communication
  Mail,
  Phone,

  // History & Versions
  History,
  RotateCcw,
  RefreshCw,

  // Auth & Users
  LogOut,

  // Education & Buildings
  GraduationCap,
  Building,
  DollarSign,

  // Nature & Seasons (for cycle tabs)
  Leaf,
  Sprout,
}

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
  const LucideIcon = ICON_MAP[name]

  if (!LucideIcon) {
    if (process.env.NODE_ENV === 'development') {
      console.warn(`Icon "${name}" not found. Add it to ICON_MAP in Icon.jsx`)
    }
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

// Export commonly used icons as components for convenience
export const Icons = {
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
  Download: (props) => <Icon name="Download" {...props} />,
  Upload: (props) => <Icon name="Upload" {...props} />,
  FileDown: (props) => <Icon name="FileDown" {...props} />,
  FileText: (props) => <Icon name="FileText" {...props} />,
  Copy: (props) => <Icon name="Copy" {...props} />,
  Trash: (props) => <Icon name="Trash2" {...props} />,
  Edit: (props) => <Icon name="Pencil" {...props} />,
  Save: (props) => <Icon name="Save" {...props} />,
  Sparkles: (props) => <Icon name="Sparkles" {...props} />,
  Bot: (props) => <Icon name="Bot" {...props} />,
  Zap: (props) => <Icon name="Zap" {...props} />,
  Brain: (props) => <Icon name="Brain" {...props} />,
  AlertCircle: (props) => <Icon name="AlertCircle" {...props} />,
  CheckCircle: (props) => <Icon name="CheckCircle" {...props} />,
  Info: (props) => <Icon name="Info" {...props} />,
  Loader: (props) => <Icon name="Loader2" {...props} />,
  User: (props) => <Icon name="User" {...props} />,
  Users: (props) => <Icon name="Users" {...props} />,
  Trophy: (props) => <Icon name="Trophy" {...props} />,
  Target: (props) => <Icon name="Target" {...props} />,
  TrendingUp: (props) => <Icon name="TrendingUp" {...props} />,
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
  History: (props) => <Icon name="History" {...props} />,
  RotateCcw: (props) => <Icon name="RotateCcw" {...props} />,
  RefreshCw: (props) => <Icon name="RefreshCw" {...props} />,
}

export default Icon
