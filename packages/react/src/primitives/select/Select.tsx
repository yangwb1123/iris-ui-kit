import * as React from 'react'
import { createVirtualizer, type Virtualizer } from '@iris-ui-kit/core/grid'
import {
  createKeyboardNav,
  type KeyboardNavController,
  type KeyboardNavAction,
  type Placement,
  type Size,
} from '@iris-ui-kit/core/advanced'
import { useI18n } from '../../i18n'
import { useComponentSize } from '../../provider'
import { useStore } from '../../useStore'
import { IrisPopover } from '../popover/Popover'
import { IrisPopoverTrigger } from '../popover/PopoverTrigger'
import { IrisPopoverContent } from '../popover/PopoverContent'
import type { IrisSelectItem } from './types'
import { SelectListbox } from './SelectListbox'
import { renderIrisSelectTrigger } from './SelectTrigger'

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' || typeof document === 'undefined'
    ? React.useEffect
    : React.useLayoutEffect

export type IrisSelectSize = Size

/**
 * State handed to `renderTrigger`. Additive superset of the historical
 * `{ value, label, open }` — existing destructuring callers keep compiling.
 */
export interface IrisSelectTriggerState<T = unknown> {
  value: T | undefined
  label: string
  open: boolean
  /** Forwarded from the `id` prop; set by `IrisFormField`. */
  id?: string
  /** Forwarded from the `ariaDescribedby` prop; set by `IrisFormField`. */
  ariaDescribedby?: string
  /** Always present; `true` when the FormField (or caller) marks invalid. */
  invalid: boolean
  /** Always present; `true` when the select is disabled. */
  disabled: boolean
}

/** Listbox maxHeight — the virtualizer's viewport (px). */
const LISTBOX_MAX_HEIGHT = 240
/**
 * Fixed per-option row height (px) — option padding 6+6 + 14px line ≈ 32px
 * plus the 4px inter-row gap. A single constant (options use a fixed 14px
 * font in every size), never measured — the combobox estimate approach.
 */
const ROW_HEIGHT = 36

const SIZE_STYLES: Record<
  IrisSelectSize,
  {
    paddingBlock: string
    paddingInlineStart: string
    paddingInlineEnd: string
    fontSize: string
    minHeight: string
  }
> = {
  sm: {
    paddingBlock: '4px',
    paddingInlineStart: '8px',
    paddingInlineEnd: '24px',
    fontSize: 'var(--iris-font-size-xs, 12px)',
    minHeight: 'var(--iris-control-height-sm, 28px)',
  },
  md: {
    paddingBlock: 'var(--iris-padding-sm, 6px)',
    paddingInlineStart: 'var(--iris-padding-md, 12px)',
    paddingInlineEnd: 'var(--iris-space-xl, 24px)',
    fontSize: 'var(--iris-font-size-md, 14px)',
    minHeight: 'var(--iris-control-height-md, 34px)',
  },
  lg: {
    paddingBlock: '8px',
    paddingInlineStart: '12px',
    paddingInlineEnd: '32px',
    fontSize: 'var(--iris-font-size-lg, 16px)',
    minHeight: 'var(--iris-control-height-lg, 40px)',
  },
}

/** Intrinsic floor for the trigger — narrow enough for a short label. */
const TRIGGER_MIN_WIDTH = '140px'

export interface IrisSelectProps<T = unknown> {
  items: IrisSelectItem<T>[]
  /** Single value, or an array when `multiple`. */
  value?: T | T[]
  defaultValue?: T | T[]
  onValueChange?: (value: T | T[]) => void
  /** Allow selecting multiple options (values become arrays). */
  multiple?: boolean
  placeholder?: string
  /**
   * Explicit size. Omit to inherit the nearest `<IrisProvider componentSize>`
   * (`md` when there is none).
   */
  size?: IrisSelectSize
  disabled?: boolean
  placement?: Placement
  invalid?: boolean
  /** id forwarded to the trigger button. Set by `IrisFormField`. */
  id?: string
  /** Forwarded as `aria-describedby` on the trigger. Set by `IrisFormField`. */
  ariaDescribedby?: string
  /** Custom render for the trigger button. Receives label + open state plus
   *  the form wiring (`id` / `ariaDescribedby` / `invalid` / `disabled`). */
  renderTrigger?: (state: IrisSelectTriggerState<T>) => React.ReactNode
  style?: React.CSSProperties
  className?: string
  /** Trigger width — any CSS length, or a number of px. */
  width?: string | number
  /** Stretch the trigger to its container (`width: 100%`). */
  fullWidth?: boolean
  /**
   * Opt-in windowed rendering of the listbox via the core virtualizer.
   * When true, only the visible window (+ buffer) of options is rendered;
   * keyboard navigation scrolls the active option into view. Default false.
   */
  virtual?: boolean
}

/**
 * Single-select dropdown. Composes Popover (positioning + dismiss) with an
 * inline listbox (keyboard nav + selection). Arrow-key, typeahead, Home/End, and
 * Enter/Space navigation are single-sourced in `createKeyboardNav` (core).
 *
 * @example
 *   <IrisSelect
 *     items={[{ value: 'a', label: 'Apple' }, { value: 'b', label: 'Banana' }]}
 *     value={fruit}
 *     onValueChange={setFruit}
 *     placeholder="Pick a fruit"
 *   />
 */
export function IrisSelect<T = unknown>({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  multiple = false,
  placeholder,
  size: sizeProp,
  disabled = false,
  placement = 'bottom-start',
  invalid = false,
  id,
  ariaDescribedby,
  renderTrigger,
  style,
  className,
  width,
  fullWidth = false,
  virtual = false,
  ...rest
}: IrisSelectProps<T>): React.ReactElement {
  const { t } = useI18n()
  // No explicit `size` → nearest <IrisProvider componentSize>, else `md`.
  const size = useComponentSize(sizeProp)
  const safeItems = items ?? []
  const resolvedPlaceholder = placeholder ?? t('select.placeholder')
  const isControlled = valueProp !== undefined
  const [internal, setInternal] = React.useState<T | T[] | undefined>(defaultValue)
  const value = isControlled ? valueProp : internal
  const selectedValues: T[] = multiple
    ? Array.isArray(value)
      ? (value as T[])
      : value !== undefined
        ? [value as T]
        : []
    : []
  const [open, setOpen] = React.useState(false)

  // Typeahead-open target, consumed (read + cleared) by the open-reset effect
  // below so a typeahead match isn't clobbered by re-anchoring to the selected
  // item. Freshly set on every open-producing keydown ⇒ never stale.
  const pendingOpenTargetRef = React.useRef<number | null>(null)

  const selectedItems = multiple
    ? safeItems.filter((it) => selectedValues.includes(it.value))
    : (safeItems.find((it) => it.value === value) ?? null)
  const label = Array.isArray(selectedItems)
    ? selectedItems.length > 0
      ? selectedItems.map((it) => it.label ?? String(it.value)).join(', ')
      : resolvedPlaceholder
    : selectedItems
      ? (selectedItems.label ?? String(selectedItems.value))
      : resolvedPlaceholder

  const setValue = (next: T | T[]) => {
    if (!isControlled) setInternal(next)
    onValueChange?.(next)
  }

  // ── Keyboard navigation (single-sourced in core controller) ────────────
  const isEnabled = React.useCallback((i: number) => !safeItems[i]?.disabled, [safeItems])
  const labels = React.useMemo(
    () => safeItems.map((it) => it.label ?? String(it.value)),
    [safeItems],
  )

  const navRef = React.useRef<KeyboardNavController | null>(null)
  if (navRef.current === null) {
    // Initial active index: selected item, or first enabled
    const selIdx = safeItems.findIndex((it) => it.value === value)
    const initial = selIdx >= 0 && !safeItems[selIdx]?.disabled ? selIdx : undefined
    navRef.current = createKeyboardNav({
      count: safeItems.length,
      loop: true,
      isEnabled,
      labels,
      initialIndex: initial,
    })
  }
  const nav = navRef.current

  // Re-center on the selected item when items change
  React.useEffect(() => {
    nav.reset(safeItems.length)
  })

  // Reset active index when opening so focus starts at the selected (or first enabled) item.
  React.useEffect(() => {
    if (open) {
      // A typeahead-open already emitted its match to the store — skip the reset.
      const pending = pendingOpenTargetRef.current
      pendingOpenTargetRef.current = null
      if (pending !== null) return
      const selIdx = safeItems.findIndex((it) => it.value === value)
      if (selIdx >= 0 && !safeItems[selIdx]?.disabled) {
        nav.focus(selIdx)
      } else {
        nav.goFirst()
      }
    }
  }, [open, safeItems, value, nav])

  const activeIndex = useStore(nav.store)
  const [hoveredIndex, setHoveredIndex] = React.useState(-1)

  const listRef = React.useRef<HTMLUListElement>(null)

  // ── Virtualized listbox (opt-in) — combobox precedent ────────────────
  // One controller per mount; reactive inputs read through refs so the
  // instance (scroll offset + keyed cache) survives renders, exactly like
  // IrisCombobox / IrisVirtualScroll.
  const safeItemsRef = React.useRef(safeItems)
  safeItemsRef.current = safeItems
  const virtualizer = React.useMemo<Virtualizer>(
    () =>
      createVirtualizer({
        count: 0,
        estimateSize: () => ROW_HEIGHT,
        getItemKey: (i) => String(safeItemsRef.current[i]?.value ?? i),
        viewportSize: LISTBOX_MAX_HEIGHT,
        buffer: 4,
      }),
    [],
  )
  const vstate = React.useSyncExternalStore(virtualizer.subscribe, virtualizer.getState)
  const [listScrollTop, setListScrollTop] = React.useState(0)

  // L1 (sync layout): push count + scroll into the controller pre-paint and
  // re-clamp the DOM scrollTop when the list shrinks (combobox A8.3).
  useIsomorphicLayoutEffect(() => {
    if (!virtual) return
    virtualizer.setCount(safeItems.length)
    virtualizer.setScroll(listScrollTop)
    const el = listRef.current
    if (el) {
      const max = Math.max(0, virtualizer.totalSize() - LISTBOX_MAX_HEIGHT)
      if (el.scrollTop > max) el.scrollTop = max
    }
  }, [virtual, virtualizer, safeItems.length, listScrollTop])

  // L2 (sync layout): scroll the active option into view ('auto' semantics:
  // no-op when already fully inside the viewport). Estimates are constant
  // and never measured, so `start = index × rowHeight` is exact. Runs before
  // the passive focus effect below, so the focus effect always sees the
  // option already in the (post-scroll) DOM.
  useIsomorphicLayoutEffect(() => {
    if (!virtual || !open || activeIndex < 0) return
    const el = listRef.current
    if (!el) return
    const top = el.scrollTop
    const start = activeIndex * ROW_HEIGHT
    if (start >= top && start + ROW_HEIGHT <= top + LISTBOX_MAX_HEIGHT) return
    const target = virtualizer.scrollToIndex(activeIndex, start < top ? 'start' : 'end')
    el.scrollTop = target
    setListScrollTop(target)
  }, [virtual, open, activeIndex, virtualizer])

  // The listbox unmounts per open (PopoverContent returns null when closed),
  // so the DOM scrollTop resets naturally — but the controller's internal
  // offset must reset too, else the next open re-windows mid-list (A3.4).
  React.useEffect(() => {
    if (!open) setListScrollTop(0)
  }, [open])

  // When activeIndex changes while open, focus that option. In virtual mode
  // the deps include `listScrollTop` (the scroll-triggered window commit from
  // L2): the effect re-runs only after the option has been rendered into the
  // DOM, so the null pre-scroll querySelector result is never acted on.
  // `preventScroll` keeps wheel-driven window shifts from being fought by
  // refocusing (the row is already in view after a nav scroll).
  React.useEffect(() => {
    if (!open || activeIndex < 0) return
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-iris-select-option-index="${activeIndex}"]`,
    )
    el?.focus(virtual ? { preventScroll: true } : undefined)
  }, [open, activeIndex, virtual, listScrollTop])

  const selectItem = (item: IrisSelectItem<T>) => {
    if (item.disabled) return
    if (multiple) {
      const exists = selectedValues.includes(item.value)
      const next = exists
        ? selectedValues.filter((v) => v !== item.value)
        : [...selectedValues, item.value]
      setValue(next)
      // Keep the popover open for multi-select; closing only on outside click.
      return
    }
    setValue(item.value)
    setOpen(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const action: KeyboardNavAction = nav.handleKeyDown({
      key: e.key,
      preventDefault: () => e.preventDefault(),
    })
    if (action.type === 'select') {
      const item = safeItems[action.target]
      if (item) selectItem(item)
    }
    // Escape is implicitly handled by Popover's dismiss
  }

  // Closed-trigger keyboard (combobox pattern, trigger half): ArrowDown and
  // typeahead open the popover via the shared core keymap; all other keys are
  // left untouched so native Space/Enter button activation still toggles.
  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (disabled || open) return
    const action: KeyboardNavAction = nav.handleClosedKeyDown({
      key: e.key,
      preventDefault: () => e.preventDefault(),
    })
    if (action.type === 'open') {
      pendingOpenTargetRef.current = action.target ?? null
      setOpen(true)
    }
  }

  const sizeStyles = SIZE_STYLES[size]
  const triggerStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 'var(--iris-gap-sm, 6px)',
    background: 'var(--iris-background)',
    color: selectedItems ? 'var(--iris-foreground)' : 'var(--iris-muted)',
    border: `1px solid ${invalid ? 'var(--iris-danger)' : 'var(--iris-border)'}`,
    borderRadius: 'var(--iris-radius-md, 6px)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.6 : 1,
    textAlign: 'start',
    fontFamily: 'inherit',
    position: 'relative',
    width: 'auto',
    minWidth: TRIGGER_MIN_WIDTH,
    boxSizing: 'border-box',
    paddingBlock: sizeStyles.paddingBlock,
    paddingInlineStart: sizeStyles.paddingInlineStart,
    paddingInlineEnd: sizeStyles.paddingInlineEnd,
    fontSize: sizeStyles.fontSize,
    minHeight: sizeStyles.minHeight,
    ...(fullWidth ? { width: '100%' } : null),
    ...(width !== undefined ? { width: typeof width === 'number' ? `${width}px` : width } : null),
    ...style,
  }

  const triggerNode = renderIrisSelectTrigger({
    renderTrigger,
    value,
    label,
    open,
    id,
    ariaDescribedby,
    invalid,
    disabled,
    size,
    className,
    style: triggerStyle,
    rest: rest as React.ButtonHTMLAttributes<HTMLButtonElement>,
  })

  return (
    <IrisPopover open={open} onOpenChange={setOpen} placement={placement}>
      <IrisPopoverTrigger asChild onKeyDown={handleTriggerKeyDown}>
        {triggerNode as React.ReactElement}
      </IrisPopoverTrigger>
      <IrisPopoverContent
        autoFocus={false}
        style={{ padding: 'var(--iris-padding-sm, 4px)', minWidth: 180 }}
      >
        <SelectListbox
          items={safeItems}
          value={value}
          multiple={multiple}
          selectedValues={selectedValues}
          activeIndex={activeIndex}
          hoveredIndex={hoveredIndex}
          virtual={virtual}
          virtualState={vstate}
          rowHeight={ROW_HEIGHT}
          listRef={listRef}
          ariaLabel={t('select.options')}
          emptyLabel={t('select.empty')}
          onKeyDown={handleKeyDown}
          onScroll={(event) => {
            if (virtual) setListScrollTop(event.currentTarget.scrollTop)
          }}
          onSelect={selectItem}
          onFocus={(index) => nav.focus(index)}
          onMouseEnter={setHoveredIndex}
          onMouseLeave={(index) => setHoveredIndex((current) => (current === index ? -1 : current))}
        />
      </IrisPopoverContent>
    </IrisPopover>
  )
}
