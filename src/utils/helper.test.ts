import {beforeEach, describe, expect, it, vi} from 'vitest'
import Helper from './helper'

type Entry = {id: string, sort: number}

const list = (): Entry[] => [
    {id: 'a', sort: 0},
    {id: 'b', sort: 1},
    {id: 'c', sort: 2},
    {id: 'd', sort: 3},
]

const order = (entries: Entry[]) => [...entries].sort((x, y) => x.sort - y.sort).map(entry => entry.id).join('')

describe('Helper.isURL', () => {
    it('accepts an empty string', () => {
        expect(Helper.isURL('')).toBe(true)
    })

    it('accepts http and https urls', () => {
        expect(Helper.isURL('http://example.com')).toBe(true)
        expect(Helper.isURL('https://example.com/path?x=1')).toBe(true)
    })

    it('rejects other protocols and invalid values', () => {
        expect(Helper.isURL('ftp://example.com')).toBe(false)
        expect(Helper.isURL('javascript:alert(1)')).toBe(false)
        expect(Helper.isURL('not a url')).toBe(false)
    })

    it('checks the prefix when one is given', () => {
        expect(Helper.isURL('https://discord.com/api/webhooks/1', 'https://discord.com/api/webhooks/')).toBe(true)
        expect(Helper.isURL('https://example.com/hook', 'https://discord.com/api/webhooks/')).toBe(false)
    })
})

describe('Helper sorting', () => {
    it('resort renumbers the entries from zero in order of sort', () => {
        const entries = [{id: 'x', sort: 10}, {id: 'y', sort: 4}, {id: 'z', sort: 7}]

        const result = Helper.resort(entries)

        expect(result.map(entry => entry.id)).toEqual(['y', 'z', 'x'])
        expect(result.map(entry => entry.sort)).toEqual([0, 1, 2])
    })

    it('sortBefore moves an item in front of the reference', () => {
        const entries = list()

        Helper.sortBefore(entries, entries[3], entries[1], 'id')

        expect(order(entries)).toBe('adbc')
    })

    it('sortAfter moves an item behind the reference', () => {
        const entries = list()

        Helper.sortAfter(entries, entries[0], entries[2], 'id')

        expect(order(entries)).toBe('bcad')
    })

    it('keeps sort values contiguous after moving', () => {
        const entries = list()

        Helper.sortBefore(entries, entries[2], entries[0], 'id')

        expect(entries.map(entry => entry.sort).sort()).toEqual([0, 1, 2, 3])
    })
})

describe('Helper.localeDate', () => {
    beforeEach(() => {
        vi.stubGlobal('chrome', {i18n: {getUILanguage: () => 'en-GB'}})
    })

    it('formats a unix timestamp in seconds', () => {
        const timestamp = Date.UTC(2024, 0, 31, 12, 0) / 1000
        const expected = new Date(timestamp * 1000).toLocaleString('en-GB', {
            day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit',
        })

        expect(Helper.localeDate(timestamp)).toBe(expected)
        expect(Helper.localeDate(timestamp)).toMatch(/^\d{2}\/\d{2}\/\d{2}/)
    })
})
