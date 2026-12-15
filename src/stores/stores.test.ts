import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {createPinia, setActivePinia} from 'pinia'
import {useCheatSheetStorage} from './cheatSheet'
import {useGitLabStorage} from './gitlab'
import {useIssueStorage} from './issues'
import {useJenkinsStorage} from './jenkins'
import {useJiraStorage} from './jira'
import type {ChecklistCategory, Issue, JiraChecklist, JiraTemplate} from '@/types/storage'

beforeEach(() => {
    setActivePinia(createPinia())
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('cheat sheet store', () => {
    it('adds, updates and removes commands', () => {
        const store = useCheatSheetStorage()

        store.addCommand('ls', 'ls -la')
        store.addCommand('gs', 'git status')
        store.updateCommand('ls', 'list', 'ls -lah')
        store.removeCommand('gs')

        expect(store.getItems).toEqual([{label: 'list', command: 'ls -lah'}])
    })

    it('ignores updates of unknown commands', () => {
        const store = useCheatSheetStorage()

        store.updateCommand('missing', 'x', 'y')

        expect(store.getItems).toEqual([])
    })
})

describe('gitlab store', () => {
    it('removes a category by name', () => {
        const store = useGitLabStorage()
        store.addCategory('backend')
        store.addCategory('frontend')

        store.removeCategory('backend')

        expect(store.getCategories).toEqual(['frontend'])
    })

    it('renames a category', () => {
        const store = useGitLabStorage()
        store.addCategory('backend')
        store.addCategory('frontend')

        store.renameCategory('backend', 'api')

        expect(store.getCategories).toEqual(['api', 'frontend'])
    })

    it('updates a project and ignores unknown ones', () => {
        const store = useGitLabStorage()
        store.addProject('ci', 'group', 'app')
        const uuid = store.getProjects[0]!.uuid

        store.updateProject(uuid, 'ci2', 'group2', 'app2')
        store.updateProject('unknown', 'x', 'y', 'z')

        expect(store.getProjects).toEqual([{uuid, ciBuild: 'ci2', domain: 'group2', project: 'app2'}])
    })

    it('builds merge request urls with and without a link tag', () => {
        const store = useGitLabStorage()
        store.setHost('https://gitlab.example.com/')
        store.addProject('ci', 'group', 'app')
        const uuid = store.getProjects[0]!.uuid

        expect(store.buildUrl(uuid, 7, 'feature', false)).toBe('https://gitlab.example.com/group/app/merge_requests/7')
        expect(store.buildUrl(uuid, 7, 'feature', true))
            .toBe('<a href="https://gitlab.example.com/group/app/merge_requests/7">app:feature</a>')
        expect(store.buildUrl('unknown', 7, '', false)).toBe('')
    })
})

describe('jenkins store', () => {
    it('manages categories', () => {
        const store = useJenkinsStorage()
        store.addCategory('a')
        store.addCategory('b')

        store.renameCategory('a', 'c')
        store.removeCategory('b')

        expect(store.getCategories).toEqual(['c'])
    })

    it('builds the url of a build with the label as link text', () => {
        const store = useJenkinsStorage()
        store.updateHost('https://jenkins.example.com')
        store.addBuild('team', 'my-job', 'Label', 'Name')

        expect(store.buildUrl('my-job', 12, false)).toBe('https://jenkins.example.com/view/team/job/my-job/12/')
        expect(store.buildUrl('my-job', 12, true))
            .toBe('<a href="https://jenkins.example.com/view/team/job/my-job/12/">Label</a>')
        expect(store.buildUrl('other', 12, false)).toBe('')
    })

    describe('checkUrl', () => {
        const stubChrome = (url: string, injectionResult: Array<{result?: unknown}>) => {
            vi.stubGlobal('chrome', {
                tabs: {query: vi.fn().mockResolvedValue([{id: 1, url}])},
                scripting: {executeScript: vi.fn((_options, callback) => callback(injectionResult))},
            })
        }

        const jenkins = () => {
            const store = useJenkinsStorage()
            store.updateHost('https://jenkins.example.com')
            store.addBuild('team', 'my-job', '', 'Name')

            return store
        }

        it('reads the build number from the url', async () => {
            stubChrome('https://jenkins.example.com/job/my-job/42/', [])
            const store = jenkins()

            await store.checkUrl()

            expect(store.getCurrentJob).toBe('my-job')
            expect(store.getCurrentBuild).toBe(42)
        })

        it('reads the last build from the page when the url has none', async () => {
            stubChrome('https://jenkins.example.com/job/my-job/', [{result: 13}])
            const store = jenkins()

            await store.checkUrl()

            expect(store.getCurrentBuild).toBe(13)
        })

        it('does not hang when the page returns no build', async () => {
            stubChrome('https://jenkins.example.com/job/my-job/', [])
            const store = jenkins()

            await expect(store.checkUrl()).resolves.toBeUndefined()
            expect(store.getCurrentBuild).toBeNull()
        })

        it('ignores pages on the host that are not a job', async () => {
            stubChrome('https://jenkins.example.com/manage', [])
            const store = jenkins()

            await expect(store.checkUrl()).resolves.toBeUndefined()
            expect(store.getCurrentJob).toBe('')
        })
    })
})

const checklist = (uuid: string, categories: ChecklistCategory[] = []): JiraChecklist => ({
    uuid,
    name: 'list',
    icon: 'fas fa-check',
    enabled: false,
    successRequiredAll: false,
    buttons: {
        success: {enabled: false, text: '', comment: '', autoComment: false},
        failed: {enabled: false, text: '', comment: '', autoComment: false},
    },
    checklist: categories,
})

describe('jira store', () => {
    const withChecklists = () => {
        const store = useJiraStorage()
        store.checklists.push(
            checklist('first', [{uid: 1, title: 'General', items: [{id: 'i1', text: 'read'}], sort: 0}]),
            checklist('second'),
        )

        return store
    }

    it('keeps one default board', () => {
        const store = useJiraStorage()

        store.addBoard('ABC', true)
        store.addBoard('DEF', true)

        expect(store.getBoards).toEqual([{key: 'ABC', default: false}, {key: 'DEF', default: true}])
    })

    it('ignores unknown boards when updating', () => {
        const store = useJiraStorage()

        expect(() => store.updateBoard('missing', 'X', true)).not.toThrow()
    })

    it('enables a checklist without touching its icon', () => {
        const store = withChecklists()

        store.updateChecklistEnabled('first', true)

        expect(store.getChecklist('first')?.enabled).toBe(true)
        expect(store.getChecklist('first')?.icon).toBe('fas fa-check')
    })

    it('adds a category to the given checklist only', () => {
        const store = withChecklists()

        store.addCategory('second', {title: 'Review', items: []})

        expect(store.getChecklist('second')?.checklist).toHaveLength(1)
        expect(store.getChecklist('second')?.checklist[0]!.title).toBe('Review')
        expect(store.getChecklist('first')?.uuid).toBe('first')
        expect(store.getChecklist('first')?.checklist).toHaveLength(1)
    })

    it('updates the category with the given uid', () => {
        const store = withChecklists()

        store.updateCategory('first', {uid: 1, title: 'Renamed', items: [{id: 'i2', text: 'new', sort: 0}]})

        expect(store.getCategory('first', 1)?.title).toBe('Renamed')
        expect(store.getCategory('first', 1)?.items.map(item => item.id)).toEqual(['i2'])
    })

    it('removes a category by uid', () => {
        const store = withChecklists()

        store.removeCategory('first', 1)

        expect(store.getChecklist('first')?.checklist).toEqual([])
    })

    it('does not fail for unknown checklists', () => {
        const store = withChecklists()

        expect(store.getCategory('missing', 1)).toBeUndefined()
        expect(() => store.addCategory('missing', {title: 'x', items: []})).not.toThrow()
        expect(() => store.updateCategory('missing', {uid: 1, title: 'x', items: []})).not.toThrow()
    })

    it('moves templates and ignores unknown ids', () => {
        const store = useJiraStorage()
        store.addTemplate('a', '', '')
        store.addTemplate('b', '', '')
        const [a, b] = store.getTemplates as [JiraTemplate, JiraTemplate]

        store.templateSortBefore(b.id, a.id)
        expect(() => store.templateSortBefore('missing', a.id)).not.toThrow()

        expect(store.getTemplates.map(template => template.title)).toEqual(['a', 'b'])
        expect(store.getTemplates.find(template => template.title === 'b')?.sort).toBeLessThan(
            store.getTemplates.find(template => template.title === 'a')?.sort as number,
        )
    })
})

describe('issue store', () => {
    const issue = (): Issue => ({
        key: 'ABC-1',
        title: 'Title',
        checklist: {},
        ciBuilds: [],
        mergeRequests: [],
        openTab: 'bookmark',
        pinned: false,
        updateDate: 1,
        work: false,
    })

    beforeEach(() => {
        vi.stubGlobal('chrome', {storage: {local: {set: vi.fn(), remove: vi.fn()}}})
    })

    it('stores an issue under its key without the key inside the value', async () => {
        const store = useIssueStorage()

        await store.updateInStorage(issue())

        const [saved] = vi.mocked(chrome.storage.local.set).mock.calls[0] as unknown as [Record<string, any>]
        expect(Object.keys(saved)).toEqual(['ABC-1'])
        expect(saved['ABC-1']).not.toHaveProperty('key')
        expect(saved['ABC-1'].title).toBe('Title')
    })

    it('toggles a checklist entry', async () => {
        const store = useIssueStorage()
        store.issues.push(issue())

        await store.toggleChecklistEntry('ABC-1', 'list', 'e1')
        expect(store.getIssue('ABC-1')?.checklist.list).toEqual(['e1'])

        await store.toggleChecklistEntry('ABC-1', 'list', 'e1')
        expect(store.getIssue('ABC-1')?.checklist.list).toEqual([])
    })

    it('tracks ci builds and merge requests without duplicates', async () => {
        const store = useIssueStorage()
        store.issues.push(issue())

        await store.addCiBuild('ABC-1', 'job', 1)
        await store.addCiBuild('ABC-1', 'job', 1)
        await store.exchangeCiBuild('ABC-1', 'job', 2)
        await store.addMergeRequest('ABC-1', 'p', 5, 'branch')
        await store.addMergeRequest('ABC-1', 'p', 5, 'branch')

        expect(store.getIssue('ABC-1')?.ciBuilds).toEqual([{job: 'job', build: 2}])
        expect(store.getIssue('ABC-1')?.mergeRequests).toHaveLength(1)

        await store.removeCiBuild('ABC-1', 'job', 2)
        await store.removeMergeRequest('ABC-1', 'p', 5)

        expect(store.getIssue('ABC-1')?.ciBuilds).toEqual([])
        expect(store.getIssue('ABC-1')?.mergeRequests).toEqual([])
    })

    it('ignores pin, unpin and open for unknown issues', async () => {
        const store = useIssueStorage()

        await expect(store.pin('missing')).resolves.toBeUndefined()
        await expect(store.unpin('missing')).resolves.toBeUndefined()
        await expect(store.openIssue('missing')).resolves.toBeUndefined()
    })

    it('finds no issue for a null key', () => {
        expect(useIssueStorage().getIssue(null)).toBeUndefined()
    })
})
