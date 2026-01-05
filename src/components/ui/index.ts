/**
 * UI Component Library
 *
 * New primitives (use these for new components):
 * import { Stack, Row, Panel } from '@/components/ui';
 *
 * Legacy exports (for backward compatibility):
 * import { Icon, IconButton, Card } from '@/components/ui';
 */

// ============================================
// NEW PRIMITIVES - Use for all new development
// ============================================

// Layout Primitives
export { Stack, Row, Between, Grid } from './primitives';

// Container Primitives
export { Panel, Toolbar } from './primitives';
export { Card as PrimitiveCard } from './primitives'; // Alias to avoid conflict

// Typography Primitives
export { Label, Text, Value } from './primitives';

// Section Primitives
export { Section } from './primitives';

// Form Primitives (renamed to avoid conflicts)
export { Input as InputPrimitive, Button as ButtonPrimitive } from './primitives';

// Utility Primitives
export { Divider, DividerVertical, StatBlock } from './primitives';

// ============================================
// LEGACY EXPORTS - For backward compatibility
// ============================================

// Icons
export { Icon, Icons } from './Icon';

// Buttons
export { Button, IconButton } from './Button';

// Cards
export { Card, CardSection, CardFooter, StatCard } from './Card';

// Form elements
export { Input, Textarea, Select, FormGroup, FormRow } from './Input';

// Toast notifications
export { ToastProvider, useToast } from './Toast';

// Confirm dialog
export { ConfirmDialog, useConfirmDialog } from './ConfirmDialog';
