import * as React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { IrisTable } from '../Table'
import type { IrisTableColumn } from '../types'

afterEach(() => cleanup())

interface Row extends Record<string, unknown> {
  id: number
  a: string
  b: string
}

const rows: Row[] = [{ id: 1, a: 'x', b: 'y' }]

const header = (key: string): HTMLElement =>
  document.querySelector(`[data-iris-table-header="${key}"]`) as HTMLElement

/** Left-pinned leaves need the row box at full grid width and the leading
 *  utility tracks on the same sticky edge, or scrolling squeezes them together. */
describe('@iris-ui-kit/react IrisTable pinned track layout', () => {
  it('keeps full-width grid rows and sticky utility tracks aligned with left-pinned leaves', () => {
    const columns: IrisTableColumn<Row>[] = [
      { key: 'a', title: 'A', width: 100, pinned: 'left' },
      { key: 'b', title: 'B', width: 500 },
    ]
    const { container } = render(
      <IrisTable
        columns={columns}
        data={rows}
        rowKey="id"
        seq
        rowDrag={{ onReorder: () => {} }}
        selectable="multi"
      />,
    )
    const headerRow = container.querySelector('[data-iris-table-row="header"]') as HTMLElement
    const bodyRow = container.querySelector('[data-iris-table-row="1"]') as HTMLElement
    expect(headerRow.style.width).toBe('max-content')
    expect(headerRow.style.minWidth).toBe('100%')
    expect(bodyRow.style.width).toBe('max-content')
    expect(bodyRow.style.minWidth).toBe('100%')
    expect(header('__drag').style.left).toBe('0px')
    expect(header('__seq').style.left).toBe('40px')
    expect(header('a').style.left).toBe('140px')
  })
})
