/**
 * ZPNet SERVER/SYSTEM Subsystem
 *
 * Meteor port of the Pi-side system process pattern.
 *
 * This is the SERVER machine's SYSTEM subsystem — the first and
 * primary subsystem registered on the Meteor server.
 *
 * EVENTS mirrors events, campaign masters and always-on detail rows via REST.
 * The pubsub bus is used only for commands.
 *
 * Commands:
 *   • REPORT   — basic SERVER health snapshot
 *   • HEALTH   — simple alive/ok response
 */

// ---------------------------------------------------------------------
// State
// ---------------------------------------------------------------------

let _connected = false

// ---------------------------------------------------------------------
// Command handlers
// ---------------------------------------------------------------------

function cmdReport() {
    return {
        success: true,
        message: "OK",
        payload: {
            machine: "SERVER",
            subsystem: "SYSTEM",
            connected: _connected,
        },
    }
}

function cmdHealth() {
    return {
        success: true,
        message: "OK",
        payload: {
            health_state: _connected ? "NOMINAL" : "DOWN",
        },
    }
}

function cmdDeleteCampaign(args) {

    if (typeof args?.campaign !== "string" || !args.campaign || typeof args.campaign_type !== "string" || !args.campaign_type) {
        return {
            success: false,
            message: "BAD",
            payload: { "error": "campaign_type and campaign are required" }
        }
    }

    const selector = { campaign_type: args.campaign_type, campaign: args.campaign }
    CampaignDetail.remove(selector)
    CampaignMaster.remove(selector)
    return {
        success: true,
        message: "OK",
        payload: { status: "OK" }
    }
}

function cmdTruncate() {

    CampaignDetail.remove({})
    CampaignMaster.remove({})
    return {
        success: true,
        message: "OK",
        payload: { status: "OK" }
    }
}

// ---------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------

ZPNetProcess.onConnect(() => {
    _connected = true
    OLog.debug("system.js SERVER *connected* to ZPNet bus")
})

ZPNetProcess.onDisconnect(() => {
    _connected = false
    OLog.debug("system.js SERVER *disconnected* from ZPNet bus")
})

// ---------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------

/**
 * Initialize the SERVER/SYSTEM subsystem.
 *
 * Call from Meteor.startup() or doAppServerStartup().
 */
ZPNetSystem = {
    init() {
        ZPNetProcess.serverSetup({
            subsystem: "SYSTEM",
            commands: {
                REPORT: cmdReport,
                HEALTH: cmdHealth,
                DELETE_CAMPAIGN: cmdDeleteCampaign,
                TRUNCATE: cmdTruncate,
            },
        })

        ZPNetProcess.connect()
        OLog.debug("system.js ZPNetSystem *init*")
    }
}
