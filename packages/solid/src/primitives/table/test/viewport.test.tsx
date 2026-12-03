import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@solidjs/testing-library'
import { IrisTable } from '../IrisTable'
import type { IrisTableColumn } from '../types'

afterEach(cleanup)

const columns: IrisTableColumn[] = [
  { key: 'name', title: 'Name', width: 120 },
  { key: 'age', title: 'Age', width: 80, summary: 'count' },
]
const data = [{ id: 1, name: 'Alice', age: 30 }]

const root = (): HTMLElement => document.querySelector('[data-iris-table]') as HTMLElement

describe('@iris-ui-kit/solid IrisTable managed viewport', () => {
  it('defaults off: no viewport marker and the clipped surface is unchanged', () => {
    render(() => <IrisTable columns={columns} data={data} rowKey="id" />)
    const node = root()
    expect(node.hasAttribute('data-iris-viewport')).toBe(false)
    expect(node.style.overflow).toBe('hidden')
    expect(node.style.height).toBe('')
  })

  it('hosts one bounded scroll surface from number and CSS-length sizes', () => {
    render(() => (
      <IrisTable
        columns={columns}
        data={data}
        rowKey="id"
        viewport={{ height: 240, minHeight: '10rem', maxHeight: '60dvh' }}
      />
    ))
    const node = root()
    expect(node.hasAttribute('data-iris-viewport')).toBe(true)
    expect(node.style.overflow).toBe('auto')
    expect(node.style.height).toBe('240px')
    expect(node.style.minHeight).toBe('10rem')
    expect(node.style.maxHeight).toBe('60dvh')
  })

  it('pins the header and summary rows on request, and leaves them in flow by default', () => {
    render(() => <IrisTable columns={columns} data={data} rowKey="id" stickyHeader stickyFooter />)
    const header = root().querySelector('[data-iris-table-header-row]') as HTMLElement
    const summary = root().querySelector('[data-iris-table-row="summary"]') as HTMLElement
    expect(header.style.position).toBe('sticky')
    expect(header.style.top).toBe('0px')
    expect(header.style.zIndex).toBe('4')
    expect(summary.style.position).toBe('sticky')
    expect(summary.style.bottom).toBe('0px')
    expect(summary.style.zIndex).toBe('3')
    cleanup()

    render(() => <IrisTable columns={columns} data={data} rowKey="id" />)
    expect(
      (root().querySelector('[data-iris-table-header-row]') as HTMLElement).style.position,
    ).not.toBe('sticky')
    expect(
      (root().querySelector('[data-iris-table-row="summary"]') as HTMLElement).style.position,
    ).not.toBe('sticky')
  })

  it('does not compete with the virtual scroller that owns the surface', () => {
    render(() => (
      <IrisTable
        columns={columns}
        data={data}
        rowKey="id"
        viewport={{ height: 240 }}
        virtualScroll={{ itemHeight: 40, height: 200 }}
      />
    ))
    const node = root()
    expect(node.hasAttribute('data-iris-viewport')).toBe(false)
    expect(node.style.height).toBe('')
    expect(node.style.overflow).toBe('hidden')
  })
})
