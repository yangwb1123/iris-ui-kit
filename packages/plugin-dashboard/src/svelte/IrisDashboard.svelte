<script lang="ts">
  import type { Snippet } from 'svelte'
  import { createSortable, type SortableRect } from '@iris-ui-kit/core/advanced'
  import {
    createDashboard,
    dashboardContentKey,
    type DashboardConfig,
    type DashboardWidget,
  } from '../core'

  let {
    config,
    renderWidget = undefined,
    class: klass = '',
    style = '',
  }: {
    config: DashboardConfig
    /** Render a widget body from its safe content key at the framework edge. */
    renderWidget?: Snippet<[{ contentKey: string; widget: DashboardWidget }]>
    class?: string
    style?: string
  } = $props()

  /** Collect drop-target rects (id + client rect) for every `[attr]` under `root`. */
  function collectRects(root: HTMLElement | null, attr: string): SortableRect[] {
    if (!root) return []
    return Array.from(root.querySelectorAll<HTMLElement>(`[${attr}]`)).map((el) => {
      const r = el.getBoundingClientRect()
      return {
        id: el.getAttribute(attr)!,
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
      }
    })
  }

  // Create the dashboard store ONCE (props are read at construction only).
  // NB: do not name this `state` — Svelte 5 reads `$state` as a rune.
  // svelte-ignore state_referenced_locally
  const store = createDashboard(config)

  let dashboardState = $state(store.getState())

  $effect(() => store.subscribe((s) => (dashboardState = s)))

  // Touch/pen reorder via the shared core controller (cell id is `${col}-${row}`).
  const sortable = createSortable()
  // svelte-ignore state_referenced_locally
  let sortableState = $state(sortable.getState())
  $effect(() => sortable.subscribe((s) => (sortableState = s)))

  // Track dragged widget id in a plain variable — no reactive overhead.
  let dragWidgetId: string | null = null

  // Drop-cell rects, measured ONCE when a drag actually starts (not per move).
  // A plain variable — rects never drive rendering, so no $state needed.
  let dragRects: SortableRect[] = []

  function commitMove(widgetId: string, cellId: string): void {
    const [c, r] = cellId.split('-').map(Number)
    if (Number.isFinite(c) && Number.isFinite(r)) store.moveWidget(widgetId, c!, r!)
  }

  function onHeaderPointerDown(widgetId: string, e: PointerEvent): void {
    if (e.pointerType === 'mouse') return // desktop mouse → native HTML5 DnD
    try {
      ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    } catch {
      /* ignore */
    }
    // Record a pending press — no store write, so a tap never re-renders.
    sortable.press(widgetId, e.clientX, e.clientY)
  }
  function onHeaderPointerMove(widgetId: string, e: PointerEvent): void {
    if (sortable.tryStart(e.clientX, e.clientY)) {
      const root = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-iris-dashboard]')
      dragRects = collectRects(root, 'data-iris-dashboard-cell')
    }
    if (!sortable.isActive(widgetId)) return
    sortable.moveOver({ x: e.clientX, y: e.clientY }, dragRects)
  }
  function onHeaderPointerUp(widgetId: string): void {
    if (!sortable.isActive(widgetId)) {
      sortable.cancel() // clear a pending tap (idle → no re-render)
      return
    }
    const { activeId, overId } = sortable.end()
    if (activeId && overId) commitMove(activeId, overId)
  }
  function onHeaderPointerCancel(): void {
    sortable.cancel() // cancel is idle-safe now (no isActive guard needed)
  }

  function cellOutline(cellId: string): string {
    return sortableState.activeId && sortableState.overId === cellId
      ? ';outline:2px dashed var(--iris-primary,#6366f1);outline-offset:-2px'
      : ''
  }

  const boardStyle = $derived(
    `display:grid;grid-template-columns:repeat(${dashboardState.columns},1fr);gap:var(--iris-dashboard-gap,var(--iris-space-md,16px));position:relative;${style}`,
  )

  function rows(): number {
    return Math.ceil(dashboardState.widgets.length / dashboardState.columns) + 1
  }

  function cellCoords(): Array<[number, number]> {
    const result: Array<[number, number]> = []
    for (let r = 1; r <= rows(); r++) {
      for (let c = 1; c <= dashboardState.columns; c++) {
        result.push([r, c])
      }
    }
    return result
  }
</script>

<div data-iris-dashboard class={klass} style={boardStyle}>
  <!-- Invisible drop cells -->
  {#each cellCoords() as [r, c] (`${r}-${c}`)}
    <div
      data-iris-dashboard-cell={`${c}-${r}`}
      aria-hidden="true"
      style="grid-column:{c}/span 1;grid-row:{r}/span 1;pointer-events:all{cellOutline(
        `${c}-${r}`,
      )}"
      ondragover={(e) => {
        e.preventDefault()
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
      }}
      ondrop={(e) => {
        e.preventDefault()
        if (dragWidgetId) {
          store.moveWidget(dragWidgetId, c, r)
        }
        dragWidgetId = null
      }}
    ></div>
  {/each}

  <!-- Widgets -->
  {#each dashboardState.widgets as widget (widget.id)}
    {@const w = widget as DashboardWidget}
    {@const contentKey = dashboardContentKey(w)}
    <div
      data-iris-dashboard-widget={w.id}
      style="grid-column:{w.col}/span {w.colSpan};grid-row:{w.row}/span {w.rowSpan};background:var(--iris-dashboard-widget-bg,var(--iris-surface,#f8fafc));border:1px solid var(--iris-border,#e2e8f0);border-radius:var(--iris-dashboard-widget-radius,6px);display:flex;flex-direction:column;overflow:hidden;position:relative;z-index:1"
    >
      <!-- Widget header with drag handle -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        data-iris-dashboard-widget-header={w.id}
        role="button"
        tabindex="0"
        draggable="true"
        style="display:flex;align-items:center;gap:var(--iris-space-xs,8px);padding:8px 12px;cursor:grab;border-bottom:1px solid var(--iris-border,#e2e8f0);font-weight:600;user-select:none;touch-action:none"
        ondragstart={(e) => {
          dragWidgetId = w.id
          if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
        }}
        ondragend={() => {
          dragWidgetId = null
        }}
        onpointerdown={(e) => onHeaderPointerDown(w.id, e)}
        onpointermove={(e) => onHeaderPointerMove(w.id, e)}
        onpointerup={() => onHeaderPointerUp(w.id)}
        onpointercancel={() => onHeaderPointerCancel()}
      >
        <span
          data-iris-dashboard-drag-handle
          aria-hidden="true"
          style="font-size:1rem;line-height:1;color:var(--iris-muted,#64748b)">⠿</span
        >
        <span data-iris-dashboard-widget-title={w.id}>{w.title}</span>
      </div>

      <!-- Widget content area -->
      <div
        data-iris-dashboard-widget-content={w.id}
        data-content-key={contentKey}
        style="flex:1;padding:12px"
      >
        {#if contentKey}
          {@render renderWidget?.({ contentKey, widget: w })}
        {/if}
      </div>
    </div>
  {/each}
</div>
