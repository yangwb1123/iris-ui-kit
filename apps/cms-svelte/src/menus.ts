import { createCmsNavigation } from '@iris-ui-kit/cms-shared'
import { type NavNode } from '@iris-ui-kit/svelte/admin'

/**
 * Shared workspace navigation plus the schema-driven form-builder showcase.
 * The shell applies role filtering at runtime.
 */
export const menus: NavNode[] = [
  ...createCmsNavigation({ auditLog: true }),
  { key: 'form-builder', title: 'Form builder', icon: 'edit', order: 7 },
  { key: 'vxe-example', title: 'VxeGrid Example', icon: 'table', order: 8 },
  { key: 'tree-example', title: 'Tree Example', icon: 'check-circle', order: 9 },
  { key: 'notifications', title: 'Notifications', icon: 'bell', order: 10 },
  { key: 'query-builder-example', title: 'Query Builder Example', icon: 'filter', order: 11 },
]
