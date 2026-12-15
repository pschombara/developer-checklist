<script lang="ts" setup>

import Theme from '../../utils/theme'
import QuickList from '../../components/popup/QuickList.vue'
import {computed, ref} from 'vue'
import {useMainStorage} from '../../stores/mainStorage'
import {usePopupStorage} from '../../stores/popup'
import JiraPopup from '../../components/popup/JiraPopup.vue'
import JenkinsPopup from '../../components/popup/JenkinsPopup.vue'
import GitlabPopup from '../../components/popup/GitlabPopup.vue'
import ChatPopup from '../../components/popup/ChatPopup.vue'
import CheatSheetPopup from '../../components/popup/CheatSheetPopup.vue'

const i18n = chrome.i18n
const loading = ref(true)
const title = i18n.getMessage('extName')

const mainStorage = useMainStorage()
const popupStorage = usePopupStorage()

const tabs = [
    { id: 'bookmark', name: 'Quick Select', icon: 'fas fa-bookmark' },
    { id: 'jira', name: 'Jira', icon: 'fab fa-jira' },
    { id: 'jenkins', name: 'Jenkins', icon: 'fab fa-jenkins' },
    { id: 'gitLab', name: 'GitLab', icon: 'fab fa-gitlab' },
    { id: 'chat', name: 'Chat', icon: 'fas fa-comment' },
    { id: 'cheatSheet', name: 'Cheat Sheet', icon: 'fas fa-terminal' },
]

const tab = ref<string | null>(null)
const optionsValid = computed(() => {
    return popupStorage.hasValidOptions
})

const modules = computed(() => {
    return mainStorage.getModules
})

const openOptions = async (tab: string) => {
    await chrome.storage.local.set({optionsTab: tab})
    chrome.runtime.openOptionsPage()
}

const showTab = (tab: {id: string}) => {
    return (modules.value as Record<string, boolean>)[tab.id] ?? true
}

const checkSwitchTab = () => {
    if (null === popupStorage.getSwitchTab) {
        return
    }

    tab.value = popupStorage.getSwitchTab
}

const theme = new Theme()
theme.registerThemeChanged(mainStorage.getThemeSchema, mainStorage.getThemeColor)

const load = async () => {
    await mainStorage.load()
    await checkTabIsLoaded(await popupStorage.fetchCurrentTab())
}

// Pages that never report "complete" (e.g. long polling) must not block the popup forever.
const maxTabChecks = 10

const checkTabIsLoaded = async (tab: chrome.tabs.Tab | undefined, attempt = 0) => {
    if (tab && 'complete' !== tab.status && attempt < maxTabChecks) {
        setTimeout(async () => checkTabIsLoaded(await popupStorage.fetchCurrentTab(), attempt + 1), 500)
        return
    }

    await popupStorage.checkOptions()
    await popupStorage.checkUrl()
    await checkSwitchTab()
    loading.value = false
}
load()
</script>

<template>
    <v-app>
        <v-container fluid>
            <div v-if="loading" class="text-center">
                <v-progress-circular size="256" width="10" color="primary" indeterminate></v-progress-circular>
            </div>
            <div class="d-grid ga-4" v-else>
                <div class="d-flex ga-2 align-center">
                  <v-img src="icon-48.png" :max-width="20" aspect-ratio="1/1" cover></v-img>
                  <h2 class="d-inline-flex">{{ title }}</h2>
                </div>
                <v-row v-if="modules && optionsValid">
                    <v-col>
                        <v-card>
                            <v-tabs
                                v-model="tab"
                                show-arrows
                            >
                                <v-tooltip
                                    v-for="item in tabs"
                                    :key="item.id"
                                    bottom>
                                    <template #activator="{props}">
                                        <v-tab
                                            v-show="showTab(item)"
                                            v-bind="props"
                                            :value="item.id"
                                        >
                                            <v-icon>{{ item.icon }}</v-icon>
                                        </v-tab>
                                    </template>
                                    {{ item.name }}
                                </v-tooltip>
                            </v-tabs>

                            <v-window v-model="tab">
                                <v-window-item value="bookmark">
                                    <QuickList />
                                </v-window-item>
                                <v-window-item value="jira">
                                    <JiraPopup />
                                </v-window-item>
                                <v-window-item value="jenkins">
                                    <JenkinsPopup />
                                </v-window-item>
                                <v-window-item value="gitLab">
                                    <GitlabPopup />
                                </v-window-item>
                                <v-window-item value="chat">
                                    <ChatPopup />
                                </v-window-item>
                                <v-window-item value="cheatSheet">
                                    <CheatSheetPopup />
                                </v-window-item>
                            </v-window>
                        </v-card>
                    </v-col>
                </v-row>
                <v-row v-else>
                    <v-col>
                        <v-card>
                            <v-card-text>
                                {{i18n.getMessage('missingJiraUrl')}}
                            </v-card-text>
                            <v-card-actions>
                                <v-spacer></v-spacer>
                                <v-btn color="primary" plain @click="openOptions('jira')">{{i18n.getMessage('openOptions')}}</v-btn>
                                <v-spacer></v-spacer>
                            </v-card-actions>
                        </v-card>
                    </v-col>
                </v-row>
            </div>
        </v-container>
    </v-app>
</template>

<style>
html {
  min-width: 720px;
  max-width: 720px;
}
</style>
