<script lang="ts" setup>

import {useChatStorage} from '@/stores/chat'
import {computed, ref, watch} from 'vue'
import {useIssueStorage} from '@/stores/issues'
import {usePopupStorage} from '@/stores/popup'
import {useMainStorage} from '@/stores/mainStorage'
import {ClientProviderEnum} from '@/types/chat/enum/ClientProviderEnum'
import {ChatStatusEnum} from '@/types/chat/enum/ChatStatusEnum'

const chatStorage = useChatStorage()
const issueStorage = useIssueStorage()
const popUpStorage = usePopupStorage()
const mainStorage = useMainStorage()

const i18n = chrome.i18n

const client = ref<ClientProviderEnum | null>(null)
const room = ref<string | null>(null)
const message = ref<string | null>(null)
const attachedIssues = ref<string[]>([])

const clients = computed(() => chatStorage.getClients)

const rooms = computed(() => chatStorage.getRooms(client.value))
const messages = computed(() => chatStorage.getMessages(client.value))

const validClient = computed(() => rooms.value.length > 0 && messages.value.length > 0)

const status = computed(() => chatStorage.getStatus)
const sendReady = computed(() => null !== client.value && null !== room.value && null !== message.value && ChatStatusEnum.Ready === chatStorage.getStatus)

const issues = computed(() => issueStorage.getIssues.map(issue => issue.key))

watch(client, () => {
    room.value = rooms.value[0]?.id ?? null
    message.value = messages.value[0]?.id ?? null
})

const load = async () => {
    await chatStorage.load()
    await issueStorage.load()

    for (const item of clients.value) {
        if (item.main) {
            client.value = item.client
        }
    }

    if (null !== popUpStorage.getCurrentIssue) {
        attachedIssues.value.push(popUpStorage.getCurrentIssue)
    }

    if (null === client.value) {
        return
    }

    message.value = messages.value[0]?.id ?? null
    room.value = rooms.value[0]?.id ?? null
}

const showSendButton = computed(() => {
    return ChatStatusEnum.Ready === status.value || ChatStatusEnum.Progress === status.value
})

const openOptions = (tab: string) => {
    mainStorage.changeMainTab(tab)
    chrome.runtime.openOptionsPage()
}

const send = async () => {
    if (null === client.value || null === room.value || null === message.value) {
        return
    }

    await chatStorage.sendMessage(client.value, room.value, message.value, attachedIssues.value)
}

load()
</script>

<template>
    <v-card>
        <v-card-title>
            <v-row>
                <v-col cols="10">Chat Notifications</v-col>
                <v-col cols="2">
                    <v-btn variant="text" @click="openOptions('chat')"><v-icon>fas fa-cog</v-icon></v-btn>
                </v-col>
            </v-row>
        </v-card-title>
        <v-card-text v-if="client">
            <v-row>
                <v-col cols="12">
                    <v-autocomplete
                        v-model="client"
                        :items="clients"
                        item-title="client"
                        item-value="client"
                        label="Client"
                        variant="underlined"
                    ></v-autocomplete>
                </v-col>
            </v-row>
            <div v-if="validClient">
                <v-row>
                    <v-col cols="12">
                        <v-autocomplete
                            v-model="room"
                            :items="rooms"
                            item-value="id"
                            item-title="name"
                            label="Room"
                            variant="underlined"
                        ></v-autocomplete>
                    </v-col>
                </v-row>
                <v-row class="align-content-center">
                    <v-col cols="10">
                        <v-autocomplete
                            v-model="message"
                            :items="messages"
                            item-value="id"
                            item-title="name"
                            label="Message"
                            variant="underlined"
                        ></v-autocomplete>
                    </v-col>
                    <v-col cols="2">
                        <v-btn
                            v-if="showSendButton"
                            :disabled="!sendReady"
                            color="primary"
                            outlined
                            large
                            @click="send"
                        >
                            <v-icon v-if="ChatStatusEnum.Ready === status">fas fa-play</v-icon>
                            <v-icon v-if="ChatStatusEnum.Progress === status">fas fa-circle-notch fa-spin</v-icon>
                        </v-btn>
                        <v-icon v-if="ChatStatusEnum.Success === status" color="success">fas fa-check</v-icon>
                        <v-icon v-if="ChatStatusEnum.Error === status" color="error">fas fa-times</v-icon>
                    </v-col>
                </v-row>
                <v-row>
                    <v-col cols="12">
                        <v-combobox
                            v-model="attachedIssues"
                            :items="issues"
                            multiple
                            small-chips
                            hide-selected
                            label="Issue to attach (optional)"
                            variant="underlined"
                        >
                            <template #chip="{item, props}">
                                <v-chip
                                    v-bind="props"
                                    closable
                                >
                                    {{item}}
                                </v-chip>
                            </template>
                        </v-combobox>
                    </v-col>
                </v-row>
            </div>
        </v-card-text>
        <v-card-text v-else>
            Missing Options
        </v-card-text>
        <v-card-actions v-if="!client">
            <v-spacer></v-spacer>
            <v-btn color="primary" plain @click="openOptions('chat')">{{i18n.getMessage('openOptions')}}</v-btn>
            <v-spacer></v-spacer>
        </v-card-actions>
    </v-card>
</template>
