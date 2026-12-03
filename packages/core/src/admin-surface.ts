// Core admin domain, split out of the barrel to keep the base small.
export {
  createAdminShell,
  type AdminShell,
  type AdminShellConfig,
  type AdminShellState,
} from './admin-shell'
export {
  createAdminPreferences,
  localStorageAdminPreferencesStorage,
  defaultAdminPreferences,
  type AdminPreferences,
  type AdminPreferencesConfig,
  type AdminPreferencesState,
  type AdminPreferencesStorage,
  type AdminNavigationMode,
  type AdminMenuAlign,
  type AdminContentWidth,
  type AdminContentHeight,
  type AdminDensity,
} from './admin-preferences'
export {
  isBranch,
  visibleNav,
  flattenNav,
  findNavNode,
  findNavPath,
  firstLeaf,
  branchTrail,
  filterNavByAccess,
  nodeAllowsRoles,
  buildNavTree,
  matchRoutePattern,
  type NavNode,
  type FlatNavNode,
} from './nav'
export {
  createTabsNav,
  isClosable,
  type TabsNav,
  type TabsNavState,
  type TabsNavConfig,
  type TabItem,
} from './tabsNav'
