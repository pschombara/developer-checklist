import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import Debounce from './debounce'

describe('Debounce', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('calls the callback once after the delay with the arguments', () => {
        const callback = vi.fn()
        const debounce = new Debounce(500)

        debounce.debounce(callback, 'a', 'b')
        vi.advanceTimersByTime(499)
        expect(callback).not.toHaveBeenCalled()

        vi.advanceTimersByTime(1)
        expect(callback).toHaveBeenCalledTimes(1)
        expect(callback).toHaveBeenCalledWith(['a', 'b'])
    })

    it('only runs the last call when called repeatedly', () => {
        const callback = vi.fn()
        const debounce = new Debounce(500)

        debounce.debounce(callback, 1)
        vi.advanceTimersByTime(300)
        debounce.debounce(callback, 2)
        vi.advanceTimersByTime(500)

        expect(callback).toHaveBeenCalledTimes(1)
        expect(callback).toHaveBeenCalledWith([2])
    })

    it('uses one second by default', () => {
        const callback = vi.fn()

        new Debounce().debounce(callback)
        vi.advanceTimersByTime(999)
        expect(callback).not.toHaveBeenCalled()

        vi.advanceTimersByTime(1)
        expect(callback).toHaveBeenCalledTimes(1)
    })
})
