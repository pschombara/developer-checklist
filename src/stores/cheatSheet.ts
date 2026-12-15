import {defineStore} from 'pinia'
import {toRaw} from 'vue'
import type {CheatSheetItem} from '@/types/storage'

export const useCheatSheetStorage = defineStore('cheatSheet', {
    state: () => ({
        items: [] as CheatSheetItem[],
    }),
    getters: {
        getItems: state => state.items,
    },
    actions: {
        async load() {
            const options = await chrome.storage.local.get<Record<string, any>>('optionsCheatSheet')

            options.optionsCheatSheet.forEach((item: CheatSheetItem) => {
                this.items.push({label: item.label, command: item.command})
            })
        },
        addCommand(label: string, command: string) {
            this.items.push({label: label, command: command})
        },
        updateCommand(previousLabel: string, label: string, command: string) {
            const entry = this.items.find(item => item.label === previousLabel)

            if (undefined === entry) {
                return
            }

            entry.label = label
            entry.command = command
        },
        removeCommand(label: string) {
            const index = this.items.findIndex(item => item.label === label)

            if (-1 !== index) {
                this.items.splice(index, 1)
            }
        },
        async save() {
            await chrome.storage.local.set({optionsCheatSheet: toRaw(this.items)})
        },
    },
})
