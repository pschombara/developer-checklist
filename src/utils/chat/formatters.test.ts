import {describe, expect, it} from 'vitest'
import {Discord} from './discord'
import {Google} from './google'
import {Matrix} from './matrix'

const jira = 'https://jira.example.com'

describe('Discord.format', () => {
    it('sends only the message without issues and name', () => {
        const data = JSON.parse(Discord.format('done', [], jira, ''))

        expect(data.content).toBe('done')
        expect(data.username).toBeUndefined()
        expect(data.embeds).toBeUndefined()
    })

    it('adds the sender name and an embed with links to the issues', () => {
        const data = JSON.parse(Discord.format('done', ['ABC-1', 'ABC-2'], jira, 'Bot'))

        expect(data.username).toBe('Bot (Checklist)')
        expect(data.embeds[0].fields[0].value)
            .toBe(`[ABC-1](${jira}/browse/ABC-1)\n[ABC-2](${jira}/browse/ABC-2)\n`)
    })
})

describe('Matrix.format', () => {
    it('uses the plain message without issues', () => {
        const data = JSON.parse(Matrix.format('done', [], jira, ''))

        expect(data).toEqual({text: 'done'})
    })

    it('adds the sender name and a link per issue', () => {
        const data = JSON.parse(Matrix.format('done', ['ABC-1', 'ABC-2'], jira, 'Bot'))

        expect(data.username).toBe('Bot (Checklist)')
        expect(data.text).toContain('done')
        expect(data.text).toContain(`[ABC-1](${jira}/browse/ABC-1)`)
        expect(data.text).toContain(`[ABC-2](${jira}/browse/ABC-2)`)
    })
})

describe('Google.format', () => {
    it('sends only the text without issues and name', () => {
        const data = JSON.parse(Google.format('done', [], jira, ''))

        expect(data).toEqual({text: 'done'})
    })

    it('creates a card with a button per issue', () => {
        const data = JSON.parse(Google.format('done', ['ABC-1', 'ABC-2'], jira, ''))
        const buttons = data.cardsV2[0].card.sections[0].widgets[0].buttonList.buttons

        expect(data.cardsV2[0].card.header.title).toBe('Issues')
        expect(buttons).toEqual([
            {text: 'ABC-1', onClick: {openLink: {url: `${jira}/browse/ABC-1`}}},
            {text: 'ABC-2', onClick: {openLink: {url: `${jira}/browse/ABC-2`}}},
        ])
    })

    it('adds the sender name to the card title and as sender', () => {
        const data = JSON.parse(Google.format('done', ['ABC-1'], jira, 'Bot'))

        expect(data.cardsV2[0].card.header.title).toBe('Issues (Bot)')
        expect(data.sender).toEqual({name: 'users/app', displayName: 'Bot (Checklist)'})
    })

    it('does not fail when a name is set but there are no issues', () => {
        const data = JSON.parse(Google.format('done', [], jira, 'Bot'))

        expect(data.text).toBe('done')
        expect(data.cardsV2).toBeUndefined()
        expect(data.sender.displayName).toBe('Bot (Checklist)')
    })
})
