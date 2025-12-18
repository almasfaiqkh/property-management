type Subscriber = (data: any) => void

const channels = new Map<string, Set<Subscriber>>()

export function subscribe(channel: string, cb: Subscriber) {
    let set = channels.get(channel)
    if (!set) {
        set = new Set()
        channels.set(channel, set)
    }
    set.add(cb)
    return () => {
        set?.delete(cb)
        if (set && set.size === 0) channels.delete(channel)
    }
}

export function publish(channel: string, data: any) {
    const set = channels.get(channel)
    if (!set) return
    for (const cb of set) {
        try { cb(data) } catch { }
    }
}
