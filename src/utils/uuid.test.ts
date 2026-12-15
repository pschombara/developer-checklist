import {describe, expect, it} from 'vitest'
import {Uuid} from './uuid'

describe('Uuid', () => {
    it('generates a version 4 uuid', () => {
        expect(Uuid.generate()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/)
    })

    it('generates unique values', () => {
        const values = new Set(Array.from({length: 200}, () => Uuid.generate()))

        expect(values.size).toBe(200)
    })
})
