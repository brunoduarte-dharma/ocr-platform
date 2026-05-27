import { describe, it, expect } from 'vitest'
import { calculateCost } from './ocr'

describe('calculateCost', () => {
  it('1 PNG: custo base apenas', () => {
    expect(calculateCost(1, false, false)).toBe(0.0015)
  })

  it('1 PDF: custo base + rasterização', () => {
    expect(calculateCost(1, true, false)).toBe(0.3015)
  })

  it('1 PDF + schema: base + rasterização + schema', () => {
    expect(calculateCost(1, true, true)).toBe(6.3015)
  })

  it('3 PDF: 3 páginas + rasterização', () => {
    expect(calculateCost(3, true, false)).toBe(0.3045)
  })

  it('1 PNG + schema: base + schema', () => {
    expect(calculateCost(1, false, true)).toBe(6.0015)
  })

  it('0 páginas sem add-ons: custo zero', () => {
    expect(calculateCost(0, false, false)).toBe(0)
  })

  it('resultado tem no máximo 4 casas decimais', () => {
    const cost = calculateCost(7, true, false)
    const decimals = cost.toString().split('.')[1]?.length ?? 0
    expect(decimals).toBeLessThanOrEqual(4)
  })
})
