import { MongoInternals } from "meteor/mongo"
import { WebApp } from "meteor/webapp"
import bodyParser from "body-parser"
import { compareNumber, LosslessNumber, parse, stringify } from "lossless-json"

const { Decimal128, Long } = MongoInternals.NpmModules.mongodb.module
const readBody = bodyParser.raw({ type: "application/json", limit: "16mb" })
const utc = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z$/
const writeOptions = { writeConcern: { w: "majority" } }

function bsonNumber(text) {
    const n = Number(text)
    if (Number.isFinite(n) && (!Number.isInteger(n) || Number.isSafeInteger(n)) &&
        compareNumber(text, String(n)) === 0) return n
    if (/^-?\d{1,19}$/.test(text)) {
        const value = Long.fromString(text)
        if (value.toString() === text) return value
    }
    const value = Decimal128.fromString(text)
    if (compareNumber(text, value.toString()) !== 0) throw new Error("Number exceeds BSON precision")
    return value
}

function positiveSourceInteger(value) {
    return value instanceof Long ? value.greaterThan(Long.ZERO) : Number.isSafeInteger(value) && value > 0
}

function prepare(table, row) {
    if (!row || !positiveSourceInteger(row.id) || typeof row.ts !== "string" ||
        !utc.test(row.ts) || !Number.isFinite(Date.parse(row.ts)) || row.payload === undefined) {
        throw new Error("Expected a source id, UTC timestamp and payload")
    }
    if (table === "events") {
        if (typeof row.event_type !== "string") throw new Error("Missing event_type")
        // Keep the BSON Date used by existing power graphs alongside the exact source timestamp.
        row.timestamp = new Date(row.ts)
    } else {
        if (!positiveSourceInteger(row._rev) || typeof row.campaign_type !== "string" ||
            !(typeof row.campaign === "string" || row.campaign === null)) {
            throw new Error("Expected campaign_type, campaign and source revision")
        }
        const fields = table === "campaign_master" ? ["active"] : ["viable", "sequence", "pps_count"]
        if (fields.some(field => row[field] === undefined)) throw new Error("Incomplete campaign row")
    }
    // PostgreSQL restarts serial identities on TRUNCATE. ts retains all six fractional digits.
    row._id = row.id + "@" + row.ts
    return row
}

async function store(table, db, rows) {
    const writes = rows.map(row => {
        const filter = { _id: row._id }
        if (table === "events") return { replaceOne: { filter, replacement: row, upsert: true } }
        // A delayed in-flight POST may arrive after a newer edit. Compare in the write itself.
        const update = [{ $replaceWith: { $cond: [
            { $lt: [{ $ifNull: ["$_rev", 0] }, row._rev] }, { $literal: row }, "$$ROOT"
        ] } }]
        return { updateOne: { filter, update, upsert: true } }
    })
    await db.bulkWrite(writes, writeOptions)

    if (table !== "campaign_master") {
        // V1 inserted random IDs and stored only a millisecond timestamp. Remove its copies
        // only after this exact batch is durable; keep unrelated archive rows.
        const keys = rows.map(row => ({ id: row.id, timestamp: new Date(row.ts) }))
        await db.deleteMany({ ts: { $exists: false }, $or: keys }, writeOptions)
    }
}

export function mountDespool(table, collection) {
    WebApp.connectHandlers.use("/api/" + table, (req, res) => {
        const reply = (status, body) => {
            res.writeHead(status, { "Content-Type": "application/json", "Connection": "close" })
            res.end(stringify(body))
        }
        if (req.method !== "POST") return reply(405, { error: "POST only" })
        readBody(req, res, Meteor.bindEnvironment(async err => {
            if (err) return reply(err.status || 400, { error: err.message })
            if (!Buffer.isBuffer(req.body)) return reply(400, { error: "Expected an application/json body" })
            let rows
            try {
                const batch = parse(req.body.toString("utf8"), null, bsonNumber)
                if (!Array.isArray(batch) || !batch.length) throw new Error("Expected a nonempty batch")
                if (batch.length > 50) return reply(413, { error: "At most 50 rows per batch" })
                rows = batch.map(row => prepare(table, row))
            } catch (error) {
                return reply(400, { error: error.message })
            }
            try {
                await store(table, collection.rawCollection(), rows)
                reply(200, { ids: rows.map(row => new LosslessNumber(row.id.toString())) })
            } catch (error) {
                OLog.error("REST " + table + ": " + error.message)
                reply(500, { error: "MongoDB write failed" })
            }
        }))
    })
}
