// Shapes of the data kept in chrome.storage.local (see public/config.json) and in the Pinia stores.

export type CheatSheetItem = {
    label: string,
    command: string
}

export type GitLabProject = {
    uuid: string,
    ciBuild: string,
    domain: string,
    project: string
}

export type JenkinsBuild = {
    uuid: string,
    type: string,
    job: string,
    label: string,
    name: string
}

export type JiraBoard = {
    key: string,
    default: boolean
}

export type JiraTemplate = {
    id: string,
    title: string,
    subTitle: string,
    content: string,
    sort: number
}

export type ChecklistItem = {
    id: string,
    text: string,
    // only present in the items shipped with config.json, the state is kept per issue
    checked?: boolean,
    sort?: number
}

export type ChecklistCategory = {
    // Categories shipped in config.json use numbers, new ones get a uuid
    uid: string | number,
    title: string,
    items: ChecklistItem[],
    sort?: number
}

export type ChecklistButton = {
    enabled: boolean,
    text: string,
    comment: string,
    autoComment: boolean
}

export type JiraChecklist = {
    uuid: string,
    name: string,
    icon: string,
    enabled: boolean,
    successRequiredAll: boolean,
    buttons: {
        success: ChecklistButton,
        failed: ChecklistButton
    },
    checklist: ChecklistCategory[]
}

export type IssueMergeRequest = {
    id: string,
    number: number,
    source: string
}

export type IssueCiBuild = {
    job: string,
    build: number
}

export type Issue = {
    key: string,
    title: string,
    // checked entries per checklist uuid
    checklist: Record<string, Array<string | number>>,
    ciBuilds: IssueCiBuild[],
    mergeRequests: IssueMergeRequest[],
    openTab: string,
    pinned: boolean,
    updateDate: number,
    work: boolean
}

// the form models of the settings dialogs, the fields stay empty until the user fills them in
export type ProjectDraft = {
    domain: string | null,
    project: string | null,
    uuid: string | null,
    ciBuild: string | null
}

export type BuildDraft = {
    uuid: string | null,
    type: string | null,
    job: string | null,
    label: string,
    name: string
}

export type ProjectDialog = {
    title: string,
    item: ProjectDraft,
    current: GitLabProject | null,
    saveButton: string
}
