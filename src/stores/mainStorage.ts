import {defineStore} from 'pinia'
import Migration from '@/utils/migration'

const migration = new Migration()

enum ModuleEnum {chat = 'chat', cheatSheet = 'cheatSheet', gitLab = 'gitLab', jenkins = 'jenkins'}

type Modules = {
    [key in ModuleEnum]: boolean
}

export const useMainStorage = defineStore('mainStorage', {
    state: () => ({
        modules: {
            [ModuleEnum.chat]: false,
            [ModuleEnum.cheatSheet]: false,
            [ModuleEnum.gitLab]: false,
            [ModuleEnum.jenkins]: false,
        } as Modules,
        version: migration.version,
        themeSchema: 'system',
        themeColor: 'blue',
        defaultPopupItemsPerPage: -1,
        openTab: '',
        optionTabs: [
            { id: 'main', name: chrome.i18n.getMessage('general'), icon: 'fas fa-cogs', settings: true },
            { id: 'jira', name: 'Jira', icon: 'fab fa-jira', settings: true },
            { id: 'jenkins', name: 'Jenkins', icon: 'fab fa-jenkins', settings: true },
            { id: 'gitLab', name: 'GitLab', icon: 'fab fa-gitlab', settings: true },
            { id: 'chat', name: 'Chat', icon: 'fas fa-comment', settings: true },
            { id: 'cheatSheet', name: 'Cheat Sheet', icon: 'fas fa-terminal', settings: true },
        ],
    }),
    getters: {
        getModules: (state) => state.modules,
        getOpenTab: (state) => state.openTab,
        getOptionTabs: (state) => state.optionTabs,
        getThemeSchema: (state) => state.themeSchema,
        getThemeColor: (state) => state.themeColor,
        getVersion: (state) => state.version,
        getDefaultPopupItemsPerPage: (state) => state.defaultPopupItemsPerPage,
    },
    actions: {
        async load() {
            chrome.storage.onChanged.addListener((changes: Record<string, {newValue?: any, oldValue?: any}>, area) => {
                if ('local' !== area) {
                    return
                }

                if ('main' !== (changes.optionsTab?.newValue ?? 'main')) {
                    this.openTab = changes.optionsTab?.newValue
                } else if (changes.optionsMain?.newValue.theme.color !== changes.optionsMain?.oldValue?.theme.color
                    || changes.optionsMain?.newValue.theme.schema !== changes.optionsMain?.oldValue?.theme.schema
                ) {
                    window.dispatchEvent(new CustomEvent('themeChanged', {detail: changes.optionsMain?.newValue.theme}))
                }
            })

            await migration.migrate()

            let result = await chrome.storage.local.get<Record<string, any>>('optionsMain')

            if (undefined === result.optionsMain) {
                result = await this.restore()
            }

            this.modules = result.optionsMain.modules
            this.themeSchema = result.optionsMain.theme.schema
            this.themeColor = result.optionsMain.theme.color
            this.defaultPopupItemsPerPage = result.optionsMain.defaultPopupItemsPerPage
            window.dispatchEvent(new CustomEvent('themeChanged', {detail: {schema: this.themeSchema, color: this.themeColor}}))

            const openTab = await chrome.storage.local.get<Record<string, any>>('optionsTab')
            this.openTab = openTab.optionsTab ?? 'main'
            await chrome.storage.local.set({optionsTab: 'main'})
        },
        switchModule(module: `${ModuleEnum}`, checked: boolean) {
            this.modules[module] = checked
            this.updateInStorage()
        },
        setThemeSchema(schema: string) {
            this.themeSchema = schema
            this.updateInStorage()
        },
        setThemeColor(color: string) {
            this.themeColor = color
            this.updateInStorage()
        },
        updateInStorage() {
            chrome.storage.local.set({optionsMain: {
                modules: this.modules,
                theme: {
                    schema: this.themeSchema,
                    color: this.themeColor,
                },
                defaultPopupItemsPerPage: this.defaultPopupItemsPerPage,
            }})
        },
        changeOpenTab(tab: string) {
            this.openTab = tab
        },
        async changeMainTab(tab: string) {
            await chrome.storage.local.set({optionsTab: tab})
        },
        changeDefaultPopupItemsPerPage(items: number) {
            this.defaultPopupItemsPerPage = items
            this.updateInStorage()
        },
        async restore() {
            const configRequest = await fetch(chrome.runtime.getURL('config.json'))
            const config = await configRequest.json()

            await chrome.storage.local.clear()
            await chrome.storage.local.set(config)

            return config
        },
        async exportOptions(exportModules: Array<string>) {
            const exportConfig: Record<string, any> = {
                version: migration.version,
            }

            for (const module of exportModules) {
                const name = `options${module.charAt(0).toUpperCase()}${module.slice(1)}`
                const config = await chrome.storage.local.get<Record<string, any>>(name)

                exportConfig[name] = config[name]
            }

            return exportConfig
        },
        async importOptions(importData: Record<string, any>, importModules: Array<string>) {
            const storeOptions: Record<string, any> = {}

            for (const module of importModules) {
                const name = `options${module.charAt(0).toUpperCase()}${module.slice(1)}`

                storeOptions[name] = importData[name]
            }

            await chrome.storage.local.set(storeOptions)
        },
    },
})
