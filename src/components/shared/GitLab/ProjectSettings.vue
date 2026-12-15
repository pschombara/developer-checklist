<script lang="ts" setup>

import type {ProjectDialog} from '@/types/storage'
import type {SubmitEventPromise} from 'vuetify'
import {computed, ref} from 'vue'
import {useJenkinsStorage} from '@/stores/jenkins'
import {useGitLabStorage} from '@/stores/gitlab'

const props = defineProps<{
    project: ProjectDialog
}>()
const emits = defineEmits(['close'])

const jenkinsStorage = useJenkinsStorage()
const gitLabStorage = useGitLabStorage()

const i18n = chrome.i18n

const text = {
    category: i18n.getMessage('Category'),
    project: i18n.getMessage('Project'),
    cancel: i18n.getMessage('Cancel'),
    ciBuild: i18n.getMessage('CiBuild'),
}

const domainRules = [
    (value: string) => !!value || i18n.getMessage('errNotBlank'),
]

const projectRules = [
    (value: string) => !!value || i18n.getMessage('errNotBlank'),
    (value: string) => false === checkProjectDuplicated(value) || i18n.getMessage('errDuplicated'),
]

const ciProjects = computed(() => jenkinsStorage.getBuilds)
const categories = computed(() => {
    return gitLabStorage.getCategories.map(category => {
        return {name: category}
    })
})

const projectData = ref(props.project)
const projectForm = ref()

const saveProject = async (event: SubmitEventPromise) => {
    const result = await event

    if (false === result.valid) {
        return
    }

    if (null === projectData.value.current) {
        gitLabStorage.addProject(
            projectData.value.item.ciBuild as string,
            projectData.value.item.domain as string,
            projectData.value.item.project as string,
        )
    } else {
        gitLabStorage.updateProject(
            projectData.value.item.uuid as string,
            projectData.value.item.ciBuild as string,
            projectData.value.item.domain as string,
            projectData.value.item.project as string,
        )
    }

    emits('close')
}

const checkProjectDuplicated = (value: string) => {
    const projects = gitLabStorage.getProjects

    if (null === value) {
        return false
    }

    let searchResult = projects.find(project => project.domain === projectData.value.item.domain && project.project.toLowerCase() === value.toLowerCase())

    if (undefined === searchResult) {
        return false
    }

    if (null === projectData.value.current) {
        return true
    }

    return searchResult.uuid !== projectData.value.item.uuid || projectData.value.current.uuid !== projectData.value.item.uuid
}

const load = async () => {
    await jenkinsStorage.load()
    await gitLabStorage.load()
}

load()
</script>

<template>
    <v-form
        ref="projectForm"
        validate-on="input"
        @submit.prevent="saveProject">
        <v-card>
            <v-card-title>{{ projectData.title }}</v-card-title>
            <v-card-text>
                <v-autocomplete
                    v-model="projectData.item.domain"
                    :items="categories"
                    :label="text.category"
                    item-title="name"
                    item-value="name"
                    :rules="domainRules"
                    @change="projectForm.validate()"
                />
                <v-text-field
                    v-model="projectData.item.project"
                    :rules="projectRules"
                    :label="text.project"
                />
                <v-autocomplete
                    v-model="projectData.item.ciBuild"
                    :items="ciProjects"
                    :label="text.ciBuild"
                    item-title="name"
                    item-value="uuid"
                />
            </v-card-text>
            <v-card-actions>
                <v-spacer/>
                <v-btn
                    color="secondary"
                    variant="plain"
                    @click="emits('close')">{{ text.cancel }}
                </v-btn>
                <v-btn
                    type="submit"
                    color="primary"
                    variant="plain">{{ projectData.saveButton }}
                </v-btn>
                <v-spacer/>
            </v-card-actions>
        </v-card>
    </v-form>
</template>

<style scoped>

</style>
