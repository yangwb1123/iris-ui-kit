import * as React from 'react'
import { adminChromePx, adminTabsChrome, type AdminChromeSize } from '@iris-ui-kit/core'
import { isClosable, type TabsNav, type TabItem } from '@iris-ui-kit/core/admin'
import { useTabsNav } from './useTabsNav'
import { useComponentSize } from '../provider'
import { IrisIcon } from '../primitives/icon/Icon'
import { IrisDropdown } from '../primitives/dropdown/Dropdown'
import { IrisDropdownTrigger } from '../primitives/dropdown/DropdownTrigger'
import { IrisDropdownMenu } from '../primitives/dropdown/DropdownMenu'
import { IrisDropdownItem, IrisDropdownSeparator } from '../primitives/dropdown/DropdownItem'
import { IrisSortable } from '../behaviors/Sortable'
import { useI18n } from '../i18n'

export interface IrisAdminTabsProps {
  /** Shared tabs store (from `createTabsNav`). */
  nav: TabsNav
  onChange?: (key: string) => void
  onClose?: (key: string) => void
  onRefresh?: (key: string) => void
  /** Enable pointer/touch reordering. */
  reorderable?: boolean
  onReorder?: (tabs: TabItem[]) => void
  /**
   * Bounded bar / chip geometry (`md` = the default, so omitting it keeps the
   * pre-`size` look). Resolved in core — this component only bridges the
   * numbers into inline styles.
   */
  size?: AdminChromeSize
}

/**
 * Vben-style multi-tab bar over a shared {@link TabsNav} store. Each open page is
 * a closable chip; clicking activates (`onChange`), the × closes, and a trailing
 * actions dropdown runs Refresh / Close / Close-others / Close-all on the active
 * tab. The store owns the tab list + active key; the host watches it to sync
 * routing + keep-alive.
 *
 * Keyboard (WAI-ARIA tablist, automatic activation): ←/→ move + activate, Home/
 * End jump, Delete/Backspace closes the focused tab. Roving tabindex keeps a
 * single tab stop. React port of the Vue `IrisAdminTabs`.
 */
export function IrisAdminTabs({
  nav,
  onChange,
  onClose,
  onRefresh,
  reorderable = true,
  onReorder,
  size: sizeProp,
}: IrisAdminTabsProps): React.ReactElement {
  const t = useTabsNav(nav)
  const { t: translate } = useI18n()
  // Bar / chip geometry for the requested tier — one core table, bridged below.
  const size = useComponentSize(sizeProp)
  const chrome = adminTabsChrome(size)
  const tablistRef = React.useRef<HTMLDivElement>(null)
  const pendingFocus = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (!pendingFocus.current) return
    const key = pendingFocus.current
    pendingFocus.current = null
    tablistRef.current?.querySelectorAll<HTMLElement>('[data-iris-tab-label]').forEach((el) => {
      if (el.getAttribute('data-key') === key) el.focus()
    })
  })

  const activate = (key: string): void => {
    nav.activate(key)
    onChange?.(key)
  }
  const close = (key: string): void => {
    nav.close(key)
    onClose?.(key)
  }
  const refresh = (key: string): void => {
    nav.refresh(key)
    onRefresh?.(key)
  }
  const reorder = (tabs: TabItem[]): void => {
    tabs.forEach((tab, index) => nav.move(tab.key, index))
    onReorder?.(tabs)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>): void => {
    const tabs = t.tabs
    const idx = tabs.findIndex((x) => x.key === t.activeKey)
    if (idx < 0 || tabs.length === 0) return

    if (e.key === 'Delete' || e.key === 'Backspace') {
      const cur = tabs[idx]
      if (cur && isClosable(cur)) {
        e.preventDefault()
        close(cur.key)
        pendingFocus.current = nav.getState().activeKey ?? null
      }
      return
    }

    let target = -1
    if (e.key === 'ArrowRight') target = (idx + 1) % tabs.length
    else if (e.key === 'ArrowLeft') target = (idx - 1 + tabs.length) % tabs.length
    else if (e.key === 'Home') target = 0
    else if (e.key === 'End') target = tabs.length - 1
    else return

    e.preventDefault()
    const key = tabs[target]?.key
    if (!key) return
    activate(key)
    pendingFocus.current = key
  }

  const chip = (tab: TabItem): React.ReactElement => {
    const active = tab.key === t.activeKey
    const closable = isClosable(tab)

    const label = (
      <button
        type="button"
        role="tab"
        data-iris-tab-label=""
        data-key={tab.key}
        aria-selected={active ? 'true' : 'false'}
        aria-current={active ? 'page' : undefined}
        tabIndex={active ? 0 : -1}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: adminChromePx(chrome.labelGap),
          border: 'none',
          background: 'transparent',
          color: 'inherit',
          font: 'inherit',
          fontSize: chrome.labelFontSize,
          cursor: 'pointer',
          padding: 0,
        }}
        onClick={() => activate(tab.key)}
      >
        {tab.icon ? <IrisIcon name={tab.icon} size={chrome.tabIconSize} /> : null}
        <span style={{ whiteSpace: 'nowrap' }}>{tab.title}</span>
      </button>
    )

    const closeBtn = closable ? (
      <button
        type="button"
        tabIndex={-1}
        data-iris-tab-close=""
        aria-label={translate('admin.closeTab', { title: tab.title })}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
          width: adminChromePx(chrome.closeSize),
          height: adminChromePx(chrome.closeSize),
          border: 'none',
          borderRadius: 'var(--iris-radius-sm, 4px)',
          background: 'transparent',
          color: 'inherit',
          cursor: 'pointer',
          padding: 0,
          opacity: 0.6,
        }}
        onClick={(e) => {
          e.stopPropagation()
          close(tab.key)
        }}
      >
        <IrisIcon name="x" size={chrome.closeIconSize} />
      </button>
    ) : tab.pinned ? (
      <IrisIcon name="check-circle" size={chrome.closeIconSize} style={{ opacity: 0.5 }} />
    ) : null

    return (
      <div
        key={tab.key}
        data-iris-tab=""
        data-active={active ? 'true' : undefined}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: adminChromePx(chrome.chipGap),
          boxSizing: 'border-box',
          // A floor, never a clip: a larger font grows the chip.
          minHeight: adminChromePx(chrome.chipMinHeight),
          paddingBlock: adminChromePx(chrome.chipPaddingBlock),
          paddingInlineStart: adminChromePx(chrome.chipPaddingInlineStart),
          paddingInlineEnd: adminChromePx(chrome.chipPaddingInlineEnd),
          borderRadius: 'var(--iris-radius-md, 6px)',
          border: `1px solid ${active ? 'var(--iris-primary)' : 'var(--iris-border)'}`,
          background: active ? 'var(--iris-primary)' : 'var(--iris-surface)',
          color: active ? 'var(--iris-primary-foreground, #fff)' : 'var(--iris-foreground)',
          flex: '0 0 auto',
        }}
      >
        {label}
        {closeBtn}
      </div>
    )
  }

  const activeKey = t.activeKey
  return (
    <div
      data-iris-admin-tabs=""
      data-iris-size={sizeProp ?? (size === 'md' ? undefined : size)}
      style={{
        display: 'flex',
        alignItems: 'center',
        boxSizing: 'border-box',
        minWidth: adminChromePx(chrome.barMinWidth),
        minHeight: adminChromePx(chrome.barMinHeight),
        gap: adminChromePx(chrome.barGap),
        paddingBlock: adminChromePx(chrome.barPaddingBlock),
        paddingInline: adminChromePx(chrome.barPaddingInline),
        borderBottom: '1px solid var(--iris-border)',
        background: 'var(--iris-background)',
      }}
    >
      <div
        ref={tablistRef}
        data-iris-tabs-scroll=""
        role="tablist"
        aria-label={translate('admin.openPages')}
        onKeyDown={onKeyDown}
        style={{ minWidth: adminChromePx(chrome.scrollMinWidth), overflowX: 'auto', flex: 1 }}
      >
        <IrisSortable
          items={t.tabs}
          getKey={(tab) => tab.key}
          onReorder={reorder}
          disabled={!reorderable}
          orientation="horizontal"
          style={{ alignItems: 'center', gap: 'var(--iris-space-xs, 8px)', width: 'max-content' }}
        >
          {t.tabs.map((tab) => chip(tab))}
        </IrisSortable>
      </div>

      <IrisDropdown>
        <IrisDropdownTrigger
          aria-label={translate('admin.tabActions')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
            width: adminChromePx(chrome.actionsSize),
            height: adminChromePx(chrome.actionsSize),
            borderRadius: 'var(--iris-radius-md, 6px)',
            border: '1px solid var(--iris-border)',
            background: 'var(--iris-surface)',
            color: 'var(--iris-foreground)',
            cursor: 'pointer',
          }}
        >
          <IrisIcon name="more-horizontal" size={chrome.actionsIconSize} />
        </IrisDropdownTrigger>
        <IrisDropdownMenu>
          {activeKey ? (
            <>
              <IrisDropdownItem onSelect={() => refresh(activeKey)}>
                {translate('admin.refresh')}
              </IrisDropdownItem>
              <IrisDropdownItem onSelect={() => close(activeKey)}>
                {translate('admin.close')}
              </IrisDropdownItem>
              <IrisDropdownSeparator />
              <IrisDropdownItem onSelect={() => nav.closeLeft(activeKey)}>
                {translate('admin.closeLeft')}
              </IrisDropdownItem>
              <IrisDropdownItem onSelect={() => nav.closeRight(activeKey)}>
                {translate('admin.closeRight')}
              </IrisDropdownItem>
              <IrisDropdownItem onSelect={() => nav.closeOthers(activeKey)}>
                {translate('admin.closeOthers')}
              </IrisDropdownItem>
              <IrisDropdownItem onSelect={() => nav.closeAll()}>
                {translate('admin.closeAll')}
              </IrisDropdownItem>
            </>
          ) : (
            <IrisDropdownItem disabled>{translate('admin.noActiveTab')}</IrisDropdownItem>
          )}
        </IrisDropdownMenu>
      </IrisDropdown>
    </div>
  )
}
