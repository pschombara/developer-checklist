import {defineStore} from 'pinia'
import {toRaw} from 'vue'
import {Uuid} from '../utils/uuid.ts'
import {usePopupStorage} from './popup.ts'
import type {JenkinsBuild} from '@/types/storage'

const checkRegex = /(view\/(?<category>.+)\/)?job\/(?<job>[^/]+)/

export const useJenkinsStorage = defineStore('jenkins', {
    state: () => ({
        host: '',
        categories: [] as string[],
        builds: [] as JenkinsBuild[],
        loaded: false,
        currentJob: '',
        currentBuild: null as number | null,
    }),
    getters: {
        getHost: state => state.host,
        getCategories: state => state.categories,
        getBuilds: state => state.builds,
        getBuild: state => {
            return (job: string) => state.builds.find(build => build.job === job)
        },
        isLoaded: state => state.loaded,
        getCurrentJob: state => state.currentJob,
        getCurrentBuild: state => state.currentBuild,
    },
    actions: {
        async load(reload = false) {
            if (this.loaded && false === reload) {
                return
            }

            this.loaded = false

            const options = await chrome.storage.local.get<Record<string, any>>('optionsJenkins')

            this.host = options.optionsJenkins.host
            this.categories = options.optionsJenkins.categories
            this.builds = []

            options.optionsJenkins.builds.forEach((build: JenkinsBuild) => {
                this.builds.push({
                    job: build.job,
                    label: build.label,
                    name: build.name,
                    type: build.type,
                    uuid: build.uuid,
                })
            })

            this.loaded = true
        },
        async save() {
            await chrome.storage.local.set({optionsJenkins: {
                host: toRaw(this.host),
                categories: toRaw(this.categories),
                builds: toRaw(this.builds),
            }})
        },
        updateHost(host: string) {
            this.host = host
        },
        addCategory(category: string) {
            this.categories.push(category)
        },
        renameCategory(previous: string, name: string) {
            const index = this.categories.findIndex(category => category === previous)

            if (-1 !== index) {
                this.categories[index] = name
            }
        },
        removeCategory(name: string) {
            const index = this.categories.findIndex(category => category === name)

            if (-1 !== index) {
                this.categories.splice(index, 1)
            }
        },
        addBuild(type: string, job: string, label: string, name: string) {
            this.builds.push({
                job: job,
                label: label,
                name: name,
                type: type,
                uuid: Uuid.generate(),
            })
        },
        updateBuild(uuid: string, type: string, job: string, label: string, name: string) {
            const build = this.builds.find(build => build.uuid === uuid)

            if (undefined === build) {
                return
            }

            build.type = type
            build.job = job
            build.label = label
            build.name = name
        },
        removeBuild(uuid: string) {
            const index = this.builds.findIndex(build => build.uuid === uuid)

            if (-1 !== index) {
                this.builds.splice(index, 1)
            }
        },
        buildUrl(job: string, build: number, withTag: boolean) {
            const ciBuild = this.builds.find(item => item.job === job)

            if (undefined === ciBuild) {
                return ''
            }

            const name = '' !== ciBuild.label ? ciBuild.label : ciBuild.name
            const url = encodeURI(`${this.host}/view/${ciBuild.type}/job/${ciBuild.job}/${build}/`)

            return withTag ? `<a href="${url}">${name}</a>` : url
        },
        async checkUrl() {
            const popupStorage = usePopupStorage()
            const tab = await popupStorage.fetchCurrentTab()
            const url = tab?.url ?? ''

            if (undefined === tab?.id || '' === this.host || false === url.startsWith(this.host)) {
                return
            }

            const matches = url.match('/job/(?<job>[\\w-_\\+\\d]+)/(?<build>\\d*)')

            if (null === matches || undefined === matches.groups || '' === (matches.groups.job ?? '')) {
                return
            }

            const groups = matches.groups
            const job = this.builds.find(build => build.job === groups.job)

            if (undefined === job) {
                return
            }

            this.currentJob = job.job

            if ('' !== matches.groups.build) {
                this.currentBuild = parseInt(matches.groups.build ?? '')

                return
            }

            const tabId = tab?.id

            await new Promise<void>(resolve => {
                chrome.scripting.executeScript(
                    {
                        target: {tabId},
                        func: () => {
                            const lastBuild = document.querySelector<HTMLElement>('.job')

                            return parseInt(lastBuild?.dataset.runid ?? '')
                        },
                    },
                    injectionResult => {
                        // resolve in any case, otherwise the popup waits forever when the page has no build
                        if (injectionResult?.length > 0 && Number.isFinite(injectionResult[0]?.result)) {
                            this.currentBuild = injectionResult[0]?.result as number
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

            return url.startsWith(this.host) && url.match(checkRegex)
        },
        async autoDetect() {
            const popupStorage = usePopupStorage()
            const tab = await popupStorage.fetchCurrentTab()

            const urlWithoutHost = (tab?.url ?? '').replace(this.host, '')
            const matches = urlWithoutHost.match(checkRegex)

            if (null === matches || undefined === matches.groups) {
                return null
            }

            const category = decodeURI(matches.groups.category ?? '')

            return {
                category: this.categories.includes(category) ? category : '',
                job: decodeURI(matches.groups.job ?? ''),
            }
        },
    },
})
