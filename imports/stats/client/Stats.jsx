import React from "react"
import PropTypes from "prop-types"
import "./stats.css"

const facts = [
    ["SYSTEM TIME", "system_time", "UTC"],
    ["ALT", "altitude"],
    ["MAX31865", "max31865", "°C"],
    ["DRV200", "drv200_v", "V"],
    ["BME PD", "bme_pd", "°C"],
    ["BME OUT", "bme_out", "°C"]
]
const lanes = ["ocxo1", "ocxo2"]
const periods = [["60_sec", "60-SEC"], ["10_min", "10-MIN"], ["60_min", "1-HOUR"]]

function campaignTitle(label, campaign) {
    if (!campaign) return label
    return (campaign.active ? label : "LAST " + label) + " · " + campaign.name
}

function altitudeDelta(campaign) {
    return <footer className="stats-alt"><span>ALT DELTA</span>{campaign?.delta_alt ?? "---"}</footer>
}

function statusMessage(status, snapshot) {
    if (status === "offline") return "ZPNET CONNECTION LOST"
    if (status !== "live") return "CONNECTING TO ZPNET"
    const unavailable = []
    if (!snapshot.clocks_live) unavailable.push("CLOCKS")
    if (!snapshot.photons_live) unavailable.push("PHOTONS")
    return unavailable.length ? unavailable.join(" + ") + " FEED UNAVAILABLE" : ""
}

export default function Stats({status = "connecting", snapshot}) {
    const stats = status === "live" ? snapshot : {}
    const {lantern, tempest} = stats
    const lapDelta = lantern?.active === false ? "LAST LAP DELTA" : "LAP DELTA"
    return (
        <div className="stats-scroll">
            <main className="stats-screen" aria-label="ZPNet Stats">
                <dl className="stats-facts">
                    {facts.map(([label, field, unit]) => (
                        <div key={field}><dt>{label}</dt>
                            <dd>{stats[field] ?? "---"}{unit && <small> {unit}</small>}</dd>
                        </div>
                    ))}
                </dl>
                <section aria-labelledby="stats-lantern">
                    <h2 id="stats-lantern">{campaignTitle("LANTERN", lantern)}</h2>
                    <dl className="stats-lap">
                        <div><dt>PHOTON LAP · 1-SEC RAW</dt><dd>{stats.lap_raw_1s ?? "---"}</dd></div>
                        <div className="stats-mean"><dt>60-SEC</dt><dd>{stats.lap_60s ?? "---"}</dd></div>
                        <div className="stats-mean"><dt>10-MIN</dt><dd>{stats.lap ?? "---"}</dd></div>
                        <div><dt>{lapDelta}{lantern?.lap_window === "60-SEC" && " · 60-SEC"}</dt>
                            <dd>{lantern?.delta ?? "---"}</dd>
                        </div>
                    </dl>
                    {altitudeDelta(lantern)}
                </section>
                <section aria-labelledby="stats-tempest">
                    <h2 id="stats-tempest">{campaignTitle("TEMPEST", tempest)}</h2>
                    <dl className="stats-clock-ppb">
                        {lanes.map(lane => (
                            <React.Fragment key={lane}>
                                <div><dt>{lane.toUpperCase()} PPB</dt>
                                    <dd className="stats-masthead">{tempest?.[lane]?.ppb ?? "---"}</dd></div>
                                <div><dt>Δ PPB</dt><dd>{tempest?.[lane]?.delta_ppb ?? "---"}</dd></div>
                            </React.Fragment>
                        ))}
                    </dl>
                    <div className="stats-table">
                        <table aria-label="Live OCXO rolling PPB">
                            <thead><tr><th scope="col">LIVE PPB</th>
                                {lanes.map(lane => <th scope="col" key={lane}>{lane.toUpperCase()}</th>)}
                            </tr></thead>
                            <tbody>{periods.map(([period, label]) => (
                                <tr key={period}><th scope="row">{label}</th>
                                    {lanes.map(lane => <td key={lane}>{stats.ocxo_ppb?.[period]?.[lane] ?? "---"}</td>)}
                                </tr>
                            ))}</tbody>
                        </table>
                    </div>
                    {altitudeDelta(tempest)}
                </section>
                <p role="status">{statusMessage(status, stats)}</p>
            </main>
        </div>
    )
}

Stats.propTypes = {
    status: PropTypes.string,
    snapshot: PropTypes.object
}
