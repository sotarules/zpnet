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
                        <div><dt>PHOTON LAP · 10-MIN</dt><dd>{stats.lap ?? "---"}</dd></div>
                        <div><dt>{lapDelta}{lantern?.lap_window === "60-SEC" && " · 60-SEC"}</dt>
                            <dd>{lantern?.delta ?? "---"}</dd>
                        </div>
                    </dl>
                    {altitudeDelta(lantern)}
                </section>
                <section aria-labelledby="stats-tempest">
                    <h2 id="stats-tempest">{campaignTitle("TEMPEST", tempest)}</h2>
                    <div className="stats-table">
                        <table aria-labelledby="stats-tempest">
                            <thead><tr><th scope="col">CLOCK</th><th scope="col">PPB</th>
                                <th scope="col">N</th><th scope="col">Δ PPB</th></tr></thead>
                            <tbody>{["ocxo1", "ocxo2"].map(lane => (
                                <tr key={lane}><th scope="row">{lane.toUpperCase()}</th>
                                    <td>{tempest?.[lane]?.ppb ?? "---"}</td>
                                    <td>{tempest?.n ?? "---"}</td>
                                    <td>{tempest?.[lane]?.delta_ppb ?? "---"}</td>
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
