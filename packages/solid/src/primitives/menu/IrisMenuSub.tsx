import { createEffect, createSignal, createUniqueId, onCleanup, Show, type JSX } from 'solid-js'
import { Portal } from 'solid-js/web'
import { getMenuSubDirection } from '@iris-ui-kit/core'
import { nextEnabledIndex } from '@iris-ui-kit/core/grid'
import { useFloating } from '../../floating/useFloating'
import { useDirection } from '../../theme'
import { useDismiss } from '../../floating/useDismiss'
import { MenuContext, useMenuContext } from './context'

export interface IrisMenuSubProps {
  label: string
  disabled?: boolean
  /** Portal target; `false` renders the submenu inline. Default renders to body. */
  portalTarget?: HTMLElement | false
  children?: JSX.Element
}

/**
 * Nested sub-menu. Renders a menuitem that expands a floating submenu on hover/click.
 * Solid port of the Vue IrisMenuSub.
 */
export function IrisMenuSub(props: IrisMenuSubProps): JSX.Element {
  const ctx = useMenuContext('IrisMenuSub')
  const direction = useDirection()
  const submenuDirection = () => getMenuSubDirection(direction())
  const [open, setOpen] = createSignal(false)
  const [trigger, setTrigger] = createSignal<HTMLElement | undefined>()
  const [submenu, setSubmenu] = createSignal<HTMLElement | undefined>()
  const submenuId = createUniqueId()

  // Descendant submenus and items inherit this surface's state, while the
  // root tree id and closeRoot channel continue through the whole tree.
  const submenuContext = {
    open,
    setOpen: (value: boolean) => setOpen(value),
    trigger,
    setTrigger,
    content: submenu,
    setContent: setSubmenu,
    contentId: submenuId,
    treeId: ctx.treeId,
    get placement() {
      return submenuDirection().placement
    },
    offset: 0,
    closeRoot: ctx.closeRoot,
  }

  const { floatingStyles } = useFloating({
    anchor: trigger,
    floating: submenu,
    open,
    placement: submenuDirection().placement,
    offset: 4,
  })

  useDismiss({
    enabled: open,
    exclude: [trigger, submenu],
    // Every surface in this menu tree is inside for dismiss purposes, even
    // when a submenu is portaled outside the root content.
    excludePredicate: (target) =>
      target instanceof Element ? !!target.closest(`[data-iris-menu-tree="${ctx.treeId}"]`) : false,
    onDismiss: () => setOpen(false),
    escape: false, // outer menu handles escape
  })

  const handleKeyDown = (e: KeyboardEvent): void => {
    const root = submenu()
    if (!root) return
    const items = Array.from(
      root.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])'),
    )
    const index = items.indexOf(document.activeElement as HTMLElement)
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        items[nextEnabledIndex(index, 1, items.length)]?.focus()
        break
      case 'ArrowUp':
        e.preventDefault()
        items[nextEnabledIndex(index, -1, items.length)]?.focus()
        break
      case 'Escape':
        e.preventDefault()
        e.stopPropagation()
        setOpen(false)
        trigger()?.focus()
        break
      case 'ArrowLeft':
      case 'ArrowRight':
        if (e.key !== submenuDirection().closeKey) break
        e.preventDefault()
        e.stopPropagation()
        setOpen(false)
        trigger()?.focus()
        break
      case 'Tab':
        ctx.closeRoot()
        break
    }
  }

  // Hover open is debounced ~100ms and pointer-leave does NOT close (it only
  // cancels a pending open) — the submenu stays open until the direction-aware
  // close key / Escape / select / outside-dismiss. Matches the React/Vue
  // reference hover model.
  const HOVER_OPEN_DELAY = 100
  let openTimer: ReturnType<typeof setTimeout> | null = null
  const clearTimer = (): void => {
    if (openTimer) {
      clearTimeout(openTimer)
      openTimer = null
    }
  }
  const scheduleOpen = (): void => {
    if (props.disabled) return
    clearTimer()
    openTimer = setTimeout(() => {
      setOpen(true)
      openTimer = null
    }, HOVER_OPEN_DELAY)
  }
  onCleanup(clearTimer)

  // Close sub when root closes
  createEffect(() => {
    if (!ctx.open()) setOpen(false)
  })

  // Focus first item on open; restore focus to this submenu's trigger on close.
  let wasOpen = false
  createEffect(() => {
    const isOpen = open()
    if (isOpen && !wasOpen) {
      queueMicrotask(() => {
        submenu()
          ?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')
          ?.focus()
      })
    } else if (!isOpen && wasOpen) {
      trigger()?.focus?.()
    }
    wasOpen = isOpen
  })

  const submenuPanel = (): JSX.Element => (
    <div
      ref={setSubmenu}
      id={submenuId}
      role="menu"
      tabindex={-1}
      data-iris-menu-sub-content=""
      data-iris-menu-sub-placement={submenuDirection().placement}
      data-iris-menu-tree={ctx.treeId}
      data-state="open"
      onPointerEnter={clearTimer}
      onKeyDown={handleKeyDown}
      style={{
        ...floatingStyles(),
        background: 'var(--iris-surface-floating)',
        color: 'var(--iris-foreground)',
        border: '1px solid var(--iris-border)',
        'border-radius': 'var(--iris-radius-md, 6px)',
        padding: 'var(--iris-padding-sm, 4px)',
        'box-shadow': 'var(--iris-shadow-lg)',
        'min-width': '140px',
        outline: 'none',
        'z-index': 1001,
      }}
    >
      <MenuContext.Provider value={submenuContext}>{props.children}</MenuContext.Provider>
    </div>
  )

  return (
    <div style={{ position: 'relative' }}>
      <div
        ref={setTrigger}
        role="menuitem"
        tabindex={props.disabled ? -1 : 0}
        aria-haspopup="menu"
        aria-expanded={open()}
        aria-controls={submenuId}
        aria-disabled={props.disabled ? 'true' : undefined}
        data-iris-menu-sub-trigger=""
        data-iris-menu-sub-arrow={submenuDirection().arrow}
        onPointerEnter={scheduleOpen}
        onPointerLeave={clearTimer}
        onClick={() => {
          clearTimer()
          if (!props.disabled) setOpen((v) => !v)
        }}
        onKeyDown={(e: KeyboardEvent) => {
          if (e.key === submenuDirection().openKey || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            clearTimer()
            if (!props.disabled) setOpen(true)
          } else if (e.key === submenuDirection().closeKey) {
            e.preventDefault()
            setOpen(false)
          }
        }}
        style={{
          display: 'flex',
          'align-items': 'center',
          'justify-content': 'space-between',
          padding: 'var(--iris-padding-sm, 6px) var(--iris-padding-md, 12px)',
          'font-size': 'var(--iris-font-size-md, 14px)',
          'border-radius': 'var(--iris-radius-sm, 4px)',
          cursor: props.disabled ? 'not-allowed' : 'pointer',
          color: props.disabled ? 'var(--iris-muted)' : 'var(--iris-foreground)',
          outline: 'none',
        }}
      >
        <span>{props.label}</span>
        <span
          aria-hidden="true"
          style={{ 'font-size': 'var(--iris-font-size-xs, 12px)', opacity: '0.7' }}
        >
          {submenuDirection().arrow === 'right' ? '▶' : '◀'}
        </span>
      </div>
      <Show when={open()}>
        <Show when={props.portalTarget !== false} fallback={submenuPanel()}>
          <Portal
            mount={
              typeof HTMLElement !== 'undefined' && props.portalTarget instanceof HTMLElement
                ? props.portalTarget
                : undefined
            }
          >
            {submenuPanel()}
          </Portal>
        </Show>
      </Show>
    </div>
  )
}
