import {defineStore} from 'pinia'
import {toRaw} from 'vue'
import {Uuid} from '../utils/uuid.ts'
import {usePopupStorage} from './popup.ts'
import type {GitLabProject} from '@/types/storage'

export const useGitLabStorage = defineStore('gitLab', {
    state: () => ({
        categories: [] as string[],
        projects: [] as GitLabProject[],
        host: '',
        loaded: false,
        currentProject: '',
        currentNumber: null as number | null,
        currentSource: null as string | null,
    }),
    getters: {
        getHost: state => state.host,
        getProjects: state => state.projects,
        getProject: state => {
            return (id: string) => state.projects.find(project => project.uuid === id)
        },
        getCategories: state => state.categories,
        isLoaded: state => state.loaded,
        getCurrentProject: state => state.currentProject,
        getCurrentNumber: state => state.currentNumber,
        getCurrentSource: state => state.currentSource,
    },
    actions: {
        async load(reload = false) {
            if (this.loaded && false === reload) {
                return
            }

            this.loaded = false

            const options = await chrome.storage.local.get<Record<string, any>>('optionsGitLab')

            this.host = options.optionsGitLab.host
            this.categories = options.optionsGitLab.categories

            options.optionsGitLab.projects.forEach((project: GitLabProject) => {
                this.projects.push({
                    ciBuild: project.ciBuild,
                    domain: project.domain,
                    project: project.project,
                    uuid: project.uuid,
                })
            })

            this.loaded = true
        },
        setHost(host: string) {
            this.host = host
        },
        addCategory(name: string) {
            this.categories.push(name)
        },
        removeCategory(name: string) {
            const index = this.categories.findIndex(category => category === name)

            if (-1 !== index) {
                this.categories.splice(index, 1)
            }
        },
        renameCategory(prevName: string, name: string) {
            const index = this.categories.findIndex(category => category === prevName)

            if (-1 !== index) {
                this.categories[index] = name
            }
        },
        addProject(ciBuild: string, domain: string, project: string) {
            this.projects.push({
                ciBuild: ciBuild,
                domain: domain,
                project: project,
                uuid: Uuid.generate(),
            })
        },
        updateProject(uuid: string, ciBuild: string, domain: string, project: string) {
            const item = this.projects.find(item => item.uuid === uuid)

            if (undefined === item) {
                return
            }

            item.ciBuild = ciBuild
            item.domain = domain
            item.project = project
        },
        removeProject(uuid: string) {
            const index = this.projects.findIndex(project => project.uuid === uuid)

            if (-1 !== index) {
                this.projects.splice(index, 1)
            }
        },
        async save() {
            await chrome.storage.local.set({
                optionsGitLab: {
                    host: toRaw(this.host),
                    projects: toRaw(this.projects),
                    categories: toRaw(this.categories),
                },
            })
        },
        buildUrl(id: string, number: number, source: string, withTag: boolean) {
            const project = this.projects.find(item => item.uuid === id)

            if (undefined === project) {
                return ''
            }

            if (false === withTag) {
                return `${this.host}${project.domain}/${project.project}/merge_requests/${number}`
            }

            return `<a href="${this.host}${project.domain}/${project.project}/merge_requests/${number}">${project.project + ('' !== source ? `:${source}` : '')}</a>`
        },
        async checkUrl() {
            const popupStorage = usePopupStorage()
            const tab = await popupStorage.fetchCurrentTab()
            const url = tab?.url ?? ''

            if (undefined === tab?.id || '' === this.host || false === url.startsWith(this.host)) {
                return
            }

            const project = this.projects.find(e => url.includes(`/${e.domain}/${e.project}/`))

            if (undefined === project) {
                return
            }

            const matches = url.match('/merge_requests/(?<number>\\d+)')

            if (null === matches || undefined === matches.groups) {
                return
            }

            this.currentProject = project.uuid
            this.currentNumber = parseInt(matches.groups.number ?? '')

            const tabId = tab?.id

            await new Promise<void>(resolve => {
                chrome.scripting.executeScript(
                    {
                        target: {tabId},
                        func: () => {
                            const ref = document.querySelector('.js-source-branch-copy')

                            if (null !== ref) {
                                return (ref as HTMLElement).dataset.clipboardText
                            }

                            return null
                        },
                    },
                    injectionResult => {
                        if (injectionResult.length > 0) {
                            this.currentSource = injectionResult[0]?.result ?? null
                        }

                        resolve()
                    },
                )
            })
        },
        async onHost() {
            const popupStorage = usePopupStorage()
            const tab = await popupStorage.fetchCurrentTab()

            const url = tab?.url ?? ''

            return url.startsWith(this.host) && url.match(/-\/merge_requests\/\d+/)
        },
        async autoDetect() {
            const popupStorage = usePopupStorage()
            const tab = await popupStorage.fetchCurrentTab()

            const urlWithoutHost = (tab?.url ?? '').replace(this.host, '')
            const matches = urlWithoutHost.match(/(?<category>[^/]+)\/(?<project>[\w\W]+)\/-/)

            if (null === matches
                || undefined === matches.groups
                || false === this.categories.includes(matches.groups.category ?? '')
            ) {
                return null
            }

            return {
                category: matches.groups.category,
                project: matches.groups.project,
            }
        },
    },
})
