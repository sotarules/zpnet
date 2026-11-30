import WebSocket from "ws"

// Dashboard and Stats share the Pi's existing reverse forward.
const STATS_URL = "ws://127.0.0.1:8765/stats"
const FRAME_TIMEOUT_MS = 5000
const RETRY_MS = 3000
const subscribers = new Set()
let upstream = null
let timer = null
let readout = { status: "connecting", snapshot: null }

function publishReadout(status, snapshot) {
    readout = { status, snapshot }
    for (const subscriber of subscribers) {
        subscriber.changed("stats_readout", "readout", readout)
    }
}

function releaseSocket() {
    Meteor.clearTimeout(timer)
    timer = null
    const socket = upstream
    upstream = null
    if (socket) socket.terminate()
}

function disconnected(socket) {
    if (socket !== upstream) return
    releaseSocket()
    publishReadout("offline", null)
    timer = Meteor.setTimeout(connect, RETRY_MS)
}

function expectFrame(socket) {
    Meteor.clearTimeout(timer)
    timer = Meteor.setTimeout(() => disconnected(socket), FRAME_TIMEOUT_MS)
}

function connect() {
    const socket = new WebSocket(STATS_URL)
    upstream = socket
    const onDisconnect = Meteor.bindEnvironment(() => disconnected(socket))
    socket.on("error", onDisconnect)
    socket.on("close", onDisconnect)
    socket.on("message", Meteor.bindEnvironment(data => {
        if (socket !== upstream) return
        const snapshot = Util.parseJSON(data.toString())
        // An older Dashboard endpoint also accepts /stats and sends header/body.
        if (typeof snapshot?.clocks_live !== "boolean" || typeof snapshot?.photons_live !== "boolean") return
        expectFrame(socket)
        publishReadout("live", snapshot)
    }))
    expectFrame(socket)
}

Meteor.publish("stats_readout", function() {
    if (!this.userId) return []
    subscribers.add(this)
    this.added("stats_readout", "readout", readout)
    this.onStop(() => {
        subscribers.delete(this)
        if (subscribers.size === 0) {
            releaseSocket()
            readout = { status: "connecting", snapshot: null }
        }
    })
    if (subscribers.size === 1) connect()
    this.ready()
})
