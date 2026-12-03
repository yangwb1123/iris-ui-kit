import * as React from 'react'
import { type SelectionKey, type SelectionMode } from '@iris-ui-kit/core/table'
import { createGridSelectionFeature, type GridCore } from '@iris-ui-kit/core/grid'
import type { SelectionModel } from '@iris-ui-kit/core/table'
import { useStore } from '../useStore'
import { useGridFeature } from './useGridFeature'

function sameKeys<K extends SelectionKey>(left: readonly K[], right: readonly K[]): boolean {
  return (
    left.length === right.length &&
    left.every(
      (key, index) => key === right[index] || (key !== key && right[index] !== right[index]),
    )
  )
}

export interface UseGridSelectionOptions<K extends SelectionKey = string> {
  mode?: SelectionMode
  value?: K[]
  defaultValue?: K[]
  onChange?: (keys: K[]) => void
  getKeys?: () => readonly K[]
}

export interface UseGridSelectionResult<K extends SelectionKey = string> {
  core: GridCore
  model: SelectionModel<K>
  selection: K[]
  controlled: boolean
  /** Rebase mutations on the latest controlled prop before applying them. */
  rebase(): void
}

/** Selection feature + React controlled/uncontrolled reactivity bridge. */
export function useGridSelection<
  Row extends Record<string, unknown> = Record<string, unknown>,
  K extends SelectionKey = string,
>(core: GridCore<Row>, options: UseGridSelectionOptions<K> = {}): UseGridSelectionResult<K> {
  const latest = React.useRef(options)
  latest.current = options

  const model = useGridFeature<Row, SelectionModel<K>>(core, 'selection', 'getSelectionModel', () =>
    createGridSelectionFeature<Row, K>({
      mode: options.mode,
      defaultSelected: options.value ?? options.defaultValue,
      getKeys: () => latest.current.getKeys?.() ?? [],
      onChange: (keys) => latest.current.onChange?.(keys),
    }),
  )
  const internalSelection = useStore(model.store)
  const controlled = options.value !== undefined
  const wasControlled = React.useRef(controlled)
  const uncontrolledSnapshot = React.useRef<K[]>([])
  const hasUncontrolledSnapshot = React.useRef(!controlled)
  const lastControlledSnapshot = React.useRef<K[]>([...(options.value ?? [])])
  const leavingControlled = wasControlled.current && !controlled

  // Capture only genuine uncontrolled state. A rejected controlled mutation may
  // have left the model ahead of the prop; never let that proposal become the
  // next uncontrolled snapshot during the handoff render.
  if (controlled && !wasControlled.current) {
    // Store.batch updates Core synchronously while React may still expose the
    // previous external-store snapshot during this render.
    uncontrolledSnapshot.current = [...model.store.getState()]
    hasUncontrolledSnapshot.current = true
  }
  if (!controlled && !leavingControlled) {
    uncontrolledSnapshot.current = [...internalSelection]
    hasUncontrolledSnapshot.current = true
  }
  if (controlled) lastControlledSnapshot.current = [...(options.value ?? [])]
  const uncontrolledValue = leavingControlled
    ? hasUncontrolledSnapshot.current
      ? uncontrolledSnapshot.current
      : lastControlledSnapshot.current
    : internalSelection

  React.useEffect(() => {
    if (controlled) {
      const next = options.value ?? []
      lastControlledSnapshot.current = [...next]
      if (!sameKeys(model.get(), next)) model.sync(next)
    } else if (wasControlled.current) {
      const next = hasUncontrolledSnapshot.current
        ? uncontrolledSnapshot.current
        : lastControlledSnapshot.current
      if (!hasUncontrolledSnapshot.current) {
        uncontrolledSnapshot.current = [...next]
        hasUncontrolledSnapshot.current = true
      }
      if (!sameKeys(model.get(), next)) model.sync(next)
    }
    wasControlled.current = controlled
  }, [controlled, model, options.value ? [...options.value] : undefined])

  const rebase = React.useCallback(() => {
    if (latest.current.value !== undefined) model.sync(latest.current.value)
  }, [model])

  return {
    core,
    model,
    selection: [...(controlled ? (options.value ?? []) : uncontrolledValue)],
    controlled,
    rebase,
  }
}
