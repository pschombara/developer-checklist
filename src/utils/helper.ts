import _ from 'lodash'

type Sortable = {sort?: number}

export default class Helper {
    static isURL(str: string, startsWith: string | null = null) {
        if ('' === str) {
            return true
        }

        let url

        try {
            url = new URL(str)
        } catch {
            return false
        }

        if (null !== startsWith) {
            return str.startsWith(startsWith)
        }

        return 'http:' === url.protocol || 'https:' === url.protocol
    }

    static sortBefore<T extends Sortable>(list: T[], item: T | null | undefined, ref: T | null | undefined, key: keyof T) {
        if (undefined === item || null === item || undefined === ref || null === ref) {
            return
        }

        const previousSort = item.sort as number
        const refSort = ref.sort as number

        for (const listItem of list) {
            if ((listItem.sort as number) >= refSort && (listItem.sort as number) < previousSort && listItem[key] !== item[key]) {
                listItem.sort = (listItem.sort as number) + 1
            } else if (item[key] === listItem[key]) {
                listItem.sort = refSort
            }
        }

        this.resort(list)
    }

    static sortAfter<T extends Sortable>(list: T[], item: T | null | undefined, ref: T | null | undefined, key: keyof T) {
        if (undefined === item || null === item || undefined === ref || null === ref) {
            return
        }

        const previousSort = item.sort as number
        const refSort = ref.sort as number

        for (const listItem of list) {
            if ((listItem.sort as number) > previousSort && (listItem.sort as number) <= refSort && listItem[key] !== item[key]) {
                listItem.sort = (listItem.sort as number) - 1
            } else if (item[key] === listItem[key]) {
                listItem.sort = refSort
            }
        }

        this.resort(list)
    }

    static resort<T extends Sortable>(list: T[]): T[] {
        let index = 0

        list = _.sortBy(list, ['sort'])

        for (const entry of list) {
            entry.sort = index++
        }

        return list
    }

    static localeDate(timestamp: number) {
        const date = new Date(timestamp * 1000)

        return date.toLocaleString(
            chrome.i18n.getUILanguage(),
            {day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit'},
        )
    }
}
