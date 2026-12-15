import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import Migration from './migration'

describe('Migration.isSupported', () => {
    const migration = new Migration()

    it('supports the current version and the minimum version', () => {
        expect(migration.isSupported(migration.version)).toBe(true)
        expect(migration.isSupported('0.10.0')).toBe(true)
    })

    it('rejects versions below the minimum', () => {
        expect(migration.isSupported('0.9.1')).toBe(false)
    })

    it('rejects versions from the future', () => {
        expect(migration.isSupported('99.0.0')).toBe(false)
    })
})

describe('Migration.migrate', () => {
    let store: Record<string, any>
    let get: ReturnType<typeof vi.fn>
    let set: ReturnType<typeof vi.fn>
    let remove: ReturnType<typeof vi.fn>

    beforeEach(() => {
        store = {}
        get = vi.fn((_keys, callback) => callback({...store}))
        set = vi.fn(async (values: Record<string, any>) => {
            Object.assign(store, values)
        })
        remove = vi.fn(async (key: string) => {
            delete store[key]
        })
        vi.stubGlobal('chrome', {storage: {local: {get, set, remove}}})
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    // migrate() does not await the storage callback, so wait for pending promises
    const settle = () => new Promise(resolve => setTimeout(resolve, 0))

    it('does nothing for an empty storage', async () => {
        await new Migration().migrate()
        await settle()

        expect(set).not.toHaveBeenCalled()
    })

    it('only bumps the version for a current storage', async () => {
        store = {version: '0.12.0', optionsMain: {}}

        await new Migration().migrate()
        await settle()

        expect(set).toHaveBeenCalledTimes(1)
        expect(store.version).toBe('0.13.0')
    })

    it('moves the 0.9.1 layout to the separate option keys', async () => {
        store = {
            version: '0.9.1',
            theme: {color: 'blue', schema: 'dark'},
            options: {
                chat: {c: 1},
                cheatSheet: [1],
                general: {modules: {chat: true}},
                gitLab: {g: 1},
                jira: {j: 1},
                jenkins: {k: 1},
            },
        }

        await new Migration().migrate()
        await settle()

        expect(store.optionsChat).toEqual({c: 1})
        expect(store.optionsCheatSheet).toEqual([1])
        expect(store.optionsMain).toEqual({
            modules: {chat: true},
            theme: {color: 'blue', schema: 'dark'},
            defaultPopupItemsPerPage: -1,
        })
        expect(store.optionsGitLab).toEqual({g: 1})
        expect(store.optionsJira).toEqual({j: 1})
        expect(store.optionsJenkins).toEqual({k: 1})
        expect(store.options).toBeUndefined()
        expect(store.theme).toBeUndefined()
        expect(store.version).toBe('0.13.0')
    })
})
