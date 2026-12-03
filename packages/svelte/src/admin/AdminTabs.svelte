<script lang="ts">
  import { adminChromePx, adminTabsChrome } from '@iris-ui-kit/core'
  import { isClosable, type TabItem } from '@iris-ui-kit/core/admin'
  import { useTabsNav } from './useTabsNav'
  import IrisIcon from '../primitives/icon/IrisIcon.svelte'
  import IrisDropdown from '../primitives/dropdown/Dropdown.svelte'
  import IrisDropdownTrigger from '../primitives/dropdown/DropdownTrigger.svelte'
  import IrisDropdownMenu from '../primitives/dropdown/DropdownMenu.svelte'
  import IrisDropdownItem from '../primitives/dropdown/DropdownItem.svelte'
  import IrisDropdownSeparator from '../primitives/dropdown/DropdownSeparator.svelte'
  import IrisSortable from '../behaviors/IrisSortable.svelte'
  import { styleToString } from '../internal/style'
  import { getComponentSize } from '../provider'
  import { useI18n } from '../i18n'
  import type { IrisAdminTabsProps } from './types'

  const { locale, t: translate } = useI18n()
  let reactiveT = $state(translate)
  $effect(() => {
    const activeLocale = $locale
    reactiveT = (key, params) => {
      void activeLocale
      return translate(key, params)
    }
  })

  let {
    nav,
    onChange,
    onClose,
    onRefresh,
    reorderable = true,
    onReorder,
    size: sizeProp,
  }: IrisAdminTabsProps = $props()
  // svelte-ignore state_referenced_locally — `nav` is a stable store instance.
  const t = useTabsNav(nav)
  const { tabs, activeKey } = t
  // Bar / chip geometry for the requested tier — one core table, bridged below.
  const size = $derived(getComponentSize(sizeProp))
  const chrome = $derived(adminTabsChrome(size))

  let tablistEl: HTMLDivElement | undefined = $state()
  let pendingFocus: string | null = null

  function focusPending(): void {
    if (!pendingFocus || !tablistEl) return
    const key = pendingFocus
    pendingFocus = null
    tablistEl.querySelectorAll<HTMLElement>('[data-iris-tab-label]').forEach((el) => {
      if (el.getAttribute('data-key') === key) el.focus()
    })
  }

  function activate(key: string): void {
    nav.activate(key)
    onChange?.(key)
  }
  function close(key: string): void {
    nav.close(key)
    onClose?.(key)
  }
  function refresh(key: string): void {
    nav.refresh(key)
    onRefresh?.(key)
  }
  function reorder(items: unknown[]): void {
    const next = items as TabItem[]
    next.forEach((tab, index) => nav.move(tab.key, index))
    onReorder?.(next)
  }

  function onKeyDown(e: KeyboardEvent): void {
    const list = $tabs
    const idx = list.findIndex((x) => x.key === $activeKey)
    if (idx < 0 || list.length === 0) return

    if (e.key === 'Delete' || e.key === 'Backspace') {
      const cur = list[idx]
      if (cur && isClosable(cur)) {
        e.preventDefault()
        close(cur.key)
        pendingFocus = nav.getState().activeKey ?? null
        queueMicrotask(focusPending)
      }
      return
    }
    let target = -1
    if (e.key === 'ArrowRight') target = (idx + 1) % list.length
    else if (e.key === 'ArrowLeft') target = (idx - 1 + list.length) % list.length
    else if (e.key === 'Home') target = 0
    else if (e.key === 'End') target = list.length - 1
    else return
    e.preventDefault()
    const key = list[target]?.key
    if (!key) return
    activate(key)
    pendingFocus = key
    queueMicrotask(focusPending)
  }

  function barStyle(): string {
    return styleToString({
      display: 'flex',
      'align-items': 'center',
      'box-sizing': 'border-box',
      'min-width': adminChromePx(chrome.barMinWidth),
      'min-height': adminChromePx(chrome.barMinHeight),
      gap: adminChromePx(chrome.barGap),
      'padding-block': adminChromePx(chrome.barPaddingBlock),
      'padding-inline': adminChromePx(chrome.barPaddingInline),
      'border-bottom': '1px solid var(--iris-border)',
      background: 'var(--iris-background)',
    })
  }

  function chipStyle(active: boolean): string {
    return styleToString({
      display: 'inline-flex',
      'align-items': 'center',
      gap: adminChromePx(chrome.chipGap),
      'box-sizing': 'border-box',
      // A floor, never a clip: a larger font grows the chip.
      'min-height': adminChromePx(chrome.chipMinHeight),
      'padding-block': adminChromePx(chrome.chipPaddingBlock),
      'padding-inline-start': adminChromePx(chrome.chipPaddingInlineStart),
      'padding-inline-end': adminChromePx(chrome.chipPaddingInlineEnd),
      'border-radius': 'var(--iris-radius-md, 6px)',
      border: `1px solid ${active ? 'var(--iris-primary)' : 'var(--iris-border)'}`,
      background: active ? 'var(--iris-primary)' : 'var(--iris-surface)',
      color: active ? 'var(--iris-primary-foreground, #fff)' : 'var(--iris-foreground)',
      flex: '0 0 auto',
    })
  }

  function labelStyle(): string {
    return styleToString({
      display: 'inline-flex',
      'align-items': 'center',
      gap: adminChromePx(chrome.labelGap),
      border: 'none',
      background: 'transparent',
      color: 'inherit',
      font: 'inherit',
      'font-size': chrome.labelFontSize,
      cursor: 'pointer',
      padding: 0,
    })
  }

  function closeStyle(): string {
    return styleToString({
      display: 'inline-flex',
      'align-items': 'center',
      'justify-content': 'center',
      'box-sizing': 'border-box',
      width: adminChromePx(chrome.closeSize),
      height: adminChromePx(chrome.closeSize),
      border: 'none',
      'border-radius': 'var(--iris-radius-sm, 4px)',
      background: 'transparent',
      color: 'inherit',
      cursor: 'pointer',
      padding: 0,
      opacity: '0.6',
    })
  }

  function actionsStyle(): string {
    return styleToString({
      display: 'inline-flex',
      'align-items': 'center',
      'justify-content': 'center',
      'box-sizing': 'border-box',
      width: adminChromePx(chrome.actionsSize),
      height: adminChromePx(chrome.actionsSize),
      'border-radius': 'var(--iris-radius-md, 6px)',
      border: '1px solid var(--iris-border)',
      background: 'var(--iris-surface)',
      color: 'var(--iris-foreground)',
      cursor: 'pointer',
    })
  }
</script>

<div
  data-iris-admin-tabs
  data-iris-size={sizeProp ?? (size === 'md' ? undefined : size)}
  style={barStyle()}
>
  <!-- svelte-ignore a11y_interactive_supports_focus — WAI-ARIA tabs: roving tabindex lives on the tabs -->
  <div
    bind:this={tablistEl}
    data-iris-tabs-scroll
    role="tablist"
    aria-label={reactiveT('admin.openPages')}
    onkeydown={onKeyDown}
    style="overflow-x: auto; flex: 1"
    style:min-width={adminChromePx(chrome.scrollMinWidth)}
  >
    <IrisSortable
      items={$tabs}
      getKey={(item) => (item as TabItem).key}
      onReorder={reorder}
      disabled={!reorderable}
      orientation="horizontal"
      containerRole="presentation"
      itemRole="presentation"
    >
      {#snippet children(value)}
        {@const tab = value as TabItem}
        {@const active = tab.key === $activeKey}
        {@const closable = isClosable(tab)}
        <div data-iris-tab data-active={active ? 'true' : undefined} style={chipStyle(active)}>
          <button
            type="button"
            role="tab"
            data-iris-tab-label
            data-key={tab.key}
            aria-selected={active ? 'true' : 'false'}
            aria-current={active ? 'page' : undefined}
            tabindex={active ? 0 : -1}
            style={labelStyle()}
            onclick={() => activate(tab.key)}
          >
            {#if tab.icon}<IrisIcon name={tab.icon} size={chrome.tabIconSize} />{/if}
            <span style="white-space: nowrap">{tab.title}</span>
          </button>
          {#if closable}
            <button
              type="button"
              tabindex={-1}
              data-iris-tab-close
              aria-label={reactiveT('admin.closeTab', { title: tab.title })}
              style={closeStyle()}
              onclick={(e) => {
                e.stopPropagation()
                close(tab.key)
              }}
            >
              <IrisIcon name="x" size={chrome.closeIconSize} />
            </button>
          {:else if tab.pinned}
            <IrisIcon name="check-circle" size={chrome.closeIconSize} style="opacity: 0.5" />
          {/if}
        </div>
      {/snippet}
    </IrisSortable>
  </div>

  <IrisDropdown>
    <IrisDropdownTrigger aria-label={reactiveT('admin.tabActions')} style={actionsStyle()}>
      <IrisIcon name="more-horizontal" size={chrome.actionsIconSize} />
    </IrisDropdownTrigger>
    <IrisDropdownMenu>
      {#if $activeKey}
        {@const key = $activeKey}
        <IrisDropdownItem onSelect={() => refresh(key)}
          >{reactiveT('admin.refresh')}</IrisDropdownItem
        >
        <IrisDropdownItem onSelect={() => close(key)}>{reactiveT('admin.close')}</IrisDropdownItem>
        <IrisDropdownSeparator />
        <IrisDropdownItem onSelect={() => nav.closeLeft(key)}
          >{reactiveT('admin.closeLeft')}</IrisDropdownItem
        >
        <IrisDropdownItem onSelect={() => nav.closeRight(key)}
          >{reactiveT('admin.closeRight')}</IrisDropdownItem
        >
        <IrisDropdownItem onSelect={() => nav.closeOthers(key)}
          >{reactiveT('admin.closeOthers')}</IrisDropdownItem
        >
        <IrisDropdownItem onSelect={() => nav.closeAll()}
          >{reactiveT('admin.closeAll')}</IrisDropdownItem
        >
      {:else}
        <IrisDropdownItem disabled>{reactiveT('admin.noActiveTab')}</IrisDropdownItem>
      {/if}
    </IrisDropdownMenu>
  </IrisDropdown>
</div>
