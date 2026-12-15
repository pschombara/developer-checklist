import {defineStore} from 'pinia'
import Helper from '../utils/helper.ts'
import {toRaw} from 'vue'
import {Uuid} from '../utils/uuid.ts'
import {useIssueStorage} from './issues.ts'
import {usePopupStorage} from './popup.ts'
import {useJenkinsStorage} from './jenkins.ts'
import {useGitLabStorage} from './gitlab.ts'
import type {
    ChecklistCategory,
    JiraBoard,
    JiraChecklist,
    JiraTemplate,
} from '@/types/storage'

export const useJiraStorage = defineStore('jira', {
    state: () => ({
        host: '',
        cleanup: 7,
        maximumIssues: 6,
        boards: [] as JiraBoard[],
        checklists: [] as JiraChecklist[],
        templates: [] as JiraTemplate[],
        loaded: false,
    }),
    getters: {
        getChecklists: state => state.checklists,
        getBoards: state => state.boards,
        getTemplates: state => state.templates,
        getUrl: state => state.host,
        getCleanup: state => state.cleanup,
        getMaximumIssues: state => state.maximumIssues,
        getChecklist: state => {
            return (uuid: string) => {
                return state.checklists.find(checklist => checklist.uuid === uuid)
            }
        },
        getCategory: state => {
            return (uuid: string, uid: string | number) => {
                const checklist = state.checklists.find(checklist => checklist.uuid === uuid)

                return checklist?.checklist.find(category => category.uid === uid)
            }
        },
        isLoaded: state => state.loaded,
    },
    actions: {
        async load(reload = false) {
            if (this.loaded && false === reload) {
                return
            }

            this.loaded = false

            const options = await chrome.storage.local.get<Record<string, any>>('optionsJira')

            this.host = options.optionsJira.url
            this.cleanup = options.optionsJira.cleanup
            this.maximumIssues = options.optionsJira.maximumIssues

            options.optionsJira.boards.forEach((board: JiraBoard) => {
                this.boards.push({key: board.key, default: board.default})
            })

            options.optionsJira.checklists.forEach((checklist: JiraChecklist) => {
                this.checklists.push(
                    {
                        uuid: checklist.uuid,
                        name: checklist.name,
                        icon: checklist.icon,
                        enabled: checklist.enabled,
                        successRequiredAll: checklist.successRequiredAll,
                        buttons: checklist.buttons,
                        checklist: checklist.checklist,
                    },
                )
            })

            options.optionsJira.templates.forEach((template: JiraTemplate) => {
                this.templates.push(
                    {
                        id: template.id,
                        title: template.title,
                        subTitle: template.subTitle,
                        content: template.content,
                        sort: template.sort,
                    },
                )
            })

            Helper.resort(this.templates)

            this.loaded = true
        },
        async save() {
            await chrome.storage.local.set({optionsJira: {
                url: toRaw(this.host),
                cleanup: toRaw(this.cleanup),
                maximumIssues: toRaw(this.maximumIssues),
                boards: toRaw(this.boards),
                checklists: toRaw(this.checklists),
                templates: toRaw(this.templates),
            }})
        },
        updateUrl(url: string) {
            this.host = url
        },
        updateCleanup(cleanup: number) {
            this.cleanup = cleanup
        },
        updateMaximumIssues(maximumIssues: number) {
            this.maximumIssues = maximumIssues
        },
        addBoard(key: string, isDefault: boolean) {
            const currentDefault = this.boards.find(board => board.default)

            if (undefined !== currentDefault) {
                currentDefault.default = !isDefault
            }

            this.boards.push({key: key, default: isDefault})
        },
        updateBoard(prevKey: string, key: string, isDefault: boolean) {
            const board = this.boards.find(board => board.key === prevKey)

            if (undefined === board) {
                return
            }

            board.key = key

            if (isDefault && false === board.default) {
                const prevDefault = this.boards.find(board => board.default)

                board.default = true

                if (undefined !== prevDefault) {
                    prevDefault.default = false
                }
            }
        },
        removeBoard(key: string) {
            const index = this.boards.findIndex(board => board.key === key)

            if (-1 !== index) {
                this.boards.splice(index, 1)
            }
        },
        addTemplate(title: string, subTitle: string, content: string) {
            this.templates.push(
                {
                    id: Uuid.generate(),
                    title: title,
                    subTitle: subTitle,
                    content: content,
                    sort: Number.MAX_SAFE_INTEGER,
                },
            )

            Helper.resort(this.templates)
        },
        updateTemplate(id: string, title: string, subTitle: string, content: string) {
            const template = this.templates.find(template => template.id === id)

            if (undefined === template) {
                return
            }

            template.title = title
            template.subTitle = subTitle
            template.content = content
        },
        removeTemplate(id: string) {
            const index = this.templates.findIndex(template => template.id === id)

            if (-1 !== index) {
                this.templates.splice(index, 1)
            }
        },
        templateSortBefore(currentId: string, refId: string) {
            const current = this.templates.find(template => template.id === currentId)
            const ref = this.templates.find(template => template.id === refId)

            Helper.sortBefore(this.templates, current, ref, 'id')
        },
        templateSortAfter(currentId: string, refId: string) {
            const current = this.templates.find(template => template.id === currentId)
            const ref = this.templates.find(template => template.id === refId)

            Helper.sortAfter(this.templates, current, ref, 'id')
        },
        updateChecklistName(uuid: string, name: string) {
            const checklist = this.checklists.find(checklist => checklist.uuid === uuid)

            if (undefined === checklist) {
                return
            }

            checklist.name = name
        },
        updateChecklistIcon(uuid: string, icon: string) {
            const checklist = this.checklists.find(checklist => checklist.uuid === uuid)

            if (undefined === checklist) {
                return
            }

            checklist.icon = icon
        },
        updateChecklistEnabled(uuid: string, enabled: boolean) {
            const checklist = this.checklists.find(checklist => checklist.uuid === uuid)

            if (undefined === checklist) {
                return
            }

            checklist.enabled = enabled
        },
        updateBtnSuccess(
            uuid: string,
            enabled: boolean,
            text: string,
            comment: string,
            autoComment: boolean,
            successRequiredAll: boolean,
        ) {
            const checklist = this.checklists.find(checklist => checklist.uuid === uuid)

            if (undefined === checklist) {
                return
            }

            checklist.successRequiredAll = successRequiredAll
            checklist.buttons.success = {
                enabled: enabled,
                text: text,
                comment: comment,
                autoComment: autoComment,
            }
        },
        updateBtnFailed(uuid: string, enabled: boolean, text: string, comment: string, autoComment: boolean) {
            const checklist = this.checklists.find(checklist => checklist.uuid === uuid)

            if (undefined === checklist) {
                return
            }

            checklist.buttons.failed = {
                enabled: enabled,
                text: text,
                comment: comment,
                autoComment: autoComment,
            }
        },
        removeCategory(uuid: string, uid: string | number) {
            const checklist = this.checklists.find(checklist => checklist.uuid === uuid)

            if (undefined === checklist) {
                return
            }

            const index = checklist.checklist.findIndex(category => category.uid === uid)

            if (-1 !== index) {
                checklist.checklist.splice(index, 1)
            }
        },
        updateCategory(uuid: string, category: ChecklistCategory) {
            const checklist = this.checklists.find(checklist => checklist.uuid === uuid)
            const currentCategory = checklist?.checklist.find(cat => cat.uid === category.uid)

            if (undefined === currentCategory) {
                return
            }

            currentCategory.title = category.title
            currentCategory.items = category.items

            Helper.resort(currentCategory.items)
        },
        addCategory(uuid: string, category: Pick<ChecklistCategory, 'title' | 'items'>) {
            const checklist = this.checklists.find(checklist => checklist.uuid === uuid)

            if (undefined === checklist) {
                return
            }

            checklist.checklist.push({
                uid: Uuid.generate(),
                title: category.title,
                items: category.items,
                sort: Number.MAX_SAFE_INTEGER,
            })

            Helper.resort(checklist.checklist)
        },
        categorySortBefore(checklistUuid: string, currentId: string | number, refId: string | number) {
            const checklist = this.checklists.find(checklist => checklist.uuid === checklistUuid)

            if (undefined === checklist) {
                return
            }

            const current = checklist.checklist.find(item => item.uid === currentId)
            const ref = checklist.checklist.find(item => item.uid === refId)

            Helper.sortBefore(checklist.checklist, current, ref, 'uid')
        },
        categorySortAfter(checklistUuid: string, currentId: string | number, refId: string | number) {
            const checklist = this.checklists.find(checklist => checklist.uuid === checklistUuid)

            if (undefined === checklist) {
                return
            }

            const current = checklist.checklist.find(item => item.uid === currentId)
            const ref = checklist.checklist.find(item => item.uid === refId)

            Helper.sortAfter(checklist.checklist, current, ref, 'uid')
        },
        async addComment(templateId: string, autoComment: boolean) {
            const template = this.templates.find(item => item.id === templateId)

            if (undefined === template) {
                return
            }

            const comment = await this.replacePlaceholdersInComment(template.content)

            if (null === comment) {
                return
            }

            const popupStorage = usePopupStorage()
            const tab = await popupStorage.fetchCurrentTab()

            if (undefined === tab?.id) {
                return
            }

            chrome.scripting.executeScript({
                target: {tabId: tab?.id},
                func: async (comment: string, autoComment: boolean) => {
                    let commentArea = document.querySelector('.ak-editor-content-area > div[role=textbox]')

                    if (null === commentArea) {
                        document.dispatchEvent(new KeyboardEvent('keydown', {key: 'm'}))
                        await new Promise(resolve => setTimeout(() => resolve(undefined), 50))
                        commentArea = document.querySelector('.ak-editor-content-area > div[role=textbox]')
                    }

                    if (null === commentArea) {
                        return false
                    }

                    commentArea.innerHTML = comment

                    if (false === autoComment) {
                        return true
                    }

                    document.querySelector<HTMLButtonElement>('button[data-testid="comment-save-button"]')?.click()

                    return true
                },
                args: [comment, autoComment],
            }, injectionResult => {
                if (false === injectionResult[0]?.result) {
                    throw new Error('Could not add comment.')
                }
            })
        },
        /**
         * The data collected for the current issue as a plain object, so it can be handed to another tool:
         * the merge requests and CI builds with their links.
         */
        async exportIssue() {
            const issueStorage = useIssueStorage()
            const popupStorage = usePopupStorage()
            const jenkinsStorage = useJenkinsStorage()
            const gitlabStorage = useGitLabStorage()

            await jenkinsStorage.load()
            await gitlabStorage.load()

            const issue = issueStorage.getIssue(popupStorage.getCurrentIssue)

            if (undefined === issue) {
                return null
            }

            return {
                key: issue.key,
                title: issue.title ?? '',
                url: '' === this.host ? '' : `${this.host.replace(/\/+$/, '')}/browse/${issue.key}`,
                mergeRequests: (issue.mergeRequests ?? []).map(mr => ({
                    project: gitlabStorage.getProject(mr.id)?.project ?? '',
                    number: mr.number,
                    source: mr.source,
                    url: gitlabStorage.buildUrl(mr.id, mr.number, mr.source, false),
                })),
                ciBuilds: (issue.ciBuilds ?? []).map(ci => {
                    const build = jenkinsStorage.getBuild(ci.job)

                    return {
                        job: ci.job,
                        name: build?.label || build?.name || '',
                        build: ci.build,
                        url: jenkinsStorage.buildUrl(ci.job, ci.build, false),
                    }
                }),
                exportedAt: new Date().toISOString(),
            }
        },
        async replacePlaceholdersInComment(comment: string) {
            const issueStorage = useIssueStorage()
            const popupStorage = usePopupStorage()
            const jenkinsStorage = useJenkinsStorage()
            const gitlabStorage = useGitLabStorage()

            await jenkinsStorage.load()
            await gitlabStorage.load()

            const issue = issueStorage.getIssue(popupStorage.getCurrentIssue)

            if (undefined === issue) {
                return null
            }

            const mergeRequests: string[] = []
            const ciBuilds: string[] = []

            issue.mergeRequests?.forEach(mr => {
                mergeRequests.push(`<li>${gitlabStorage.buildUrl(mr.id, mr.number, mr.source, true)}</li>`)
            })

            issue.ciBuilds?.forEach(ci => {
                ciBuilds.push(`<li>${jenkinsStorage.buildUrl(ci.job, ci.build, true)}</li>`)
            })

            comment = comment.replace('[mergeRequests]', `<ul>${mergeRequests.join('\n')}</ul>`)

            return comment.replace('[ciBuilds]', `<ul>${ciBuilds.join('\n')}</ul>`)
        },
    },
})
