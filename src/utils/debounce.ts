export default class Debounce {
    private timer: ReturnType<typeof setTimeout> | null
    private readonly time: number

    constructor(time = 1000) {
        this.timer = null
        this.time = time
    }

    debounce(callback: (args: unknown[]) => void, ...args: unknown[]) {
        if (null !== this.timer) {
            clearTimeout(this.timer)
        }

        this.timer = setTimeout(() => callback(args), this.time)
    }
}
