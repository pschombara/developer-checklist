import semver from 'semver'

export default class Migration {
    private readonly _minimumVersion: string
    private readonly _version: string

    constructor() {
        this._version = '0.13.0'
        this._minimumVersion = '0.10.0'
    }

    migrate = async (): Promise<void> => {
        chrome.storage.local.get(null, async (data: Record<string, any>) => {
            if (0 === Object.keys(data).length) {
                return
            }

            const version = data.version || data.options.version

            if (undefined === version || semver.lt(version, '0.9.1')) {
                throw Error('Unsupported version')
            }

            if ('0.9.1' === version) {
                await chrome.storage.local.set({version: '0.10.1'})
                await chrome.storage.local.set({optionsChat: data.options.chat})
                await chrome.storage.local.set({optionsCheatSheet: data.options.cheatSheet})
                await chrome.storage.local.set({optionsMain: {
                    modules: data.options.general.modules,
                    theme: data.theme,
                    defaultPopupItemsPerPage: -1,
                }})
                await chrome.storage.local.set({optionsGitLab: data.options.gitLab})
                await chrome.storage.local.set({optionsJira: data.options.jira})
                await chrome.storage.local.set({optionsJenkins: data.options.jenkins})

                await chrome.storage.local.remove('options')
                await chrome.storage.local.remove('theme')
            }

            await chrome.storage.local.set({version: '0.13.0'})
        })
    }

    get version(): string {
        return this._version
    }

    isSupported(version: string): boolean {
        return semver.gte(version, this._minimumVersion)
            && semver.lte(version, this._version)
    }
}
