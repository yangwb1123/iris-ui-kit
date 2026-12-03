---
'@iris-ui-kit/react': minor
'@iris-ui-kit/vue': minor
'@iris-ui-kit/solid': minor
'@iris-ui-kit/svelte': minor
---

Move heavy surfaces to `@iris-ui-kit/<framework>/<component>` sub-paths.

`IrisAdminLayout`, `IrisAdminBreadcrumb`, `IrisAdminTabs`, `useAdminPreferences`
and the admin preference types moved to `/admin`; `IrisCascader`,
`IrisColorPicker` and `IrisMonthPicker` moved to `/cascader`, `/color-picker`
and `/month-picker`; `IrisTransfer`, `IrisCommandPalette`, `IrisTreeSelect`,
`IrisCarousel`, `IrisMentions`, `IrisTour`, `IrisMasonry` and `IrisWatermark`
moved to their matching sub-paths. `IrisTable` and its table types now live at
`/table` only. None are re-exported from the barrel any more.

```diff
-import { IrisAdminLayout } from '@iris-ui-kit/react'
+import { IrisAdminLayout } from '@iris-ui-kit/react/admin'
```

This keeps the convenience barrel from paying the admin bundle cost for pages
that never render the admin shell. The registry templates and `plugin-admin`
have been migrated; consumers must update their imports when upgrading.
