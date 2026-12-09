import React from "react"
import PropTypes from "prop-types"
import "./stats.css"

const facts = [
    ["SYSTEM TIME", "system_time", "UTC"],
    ["ALT", "altitude"],
    ["MAX31865", "max31865", "°C"],
    ["BME PD", "bme_pd", "°C"],
    ["BME OUT", "bme_out", "°C"]
]
const lanes = ["ocxo1", "ocxo2"]
const periods = [["8_hour", "8-HOUR"], ["24_hour", "24-HOUR"]]
const waveform = [["HIGH1", "high1_mv"], ["LOW1", "low1_mv"], ["DELTA", "delta_mv"]]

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
    const ppbDelta = tempest?.active === false ? "LAST Δ PPB" : "Δ PPB"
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
                        <div className="stats-mean"><dt>DRV200</dt><dd>{stats.drv200_v ?? "---"} <small>V</small></dd></div>
                    </dl>
                    <dl className="stats-waveform" aria-label="One-second waveform in millivolts">
                        {waveform.map(([label, field]) => (
                            <div key={field}><dt>{label} <small>mV</small></dt><dd>{stats[field] ?? "---"}</dd></div>
                        ))}
                    </dl>
                    <dl className="stats-lap">
                        <div className="stats-mean"><dt>SD · 60-SEC</dt><dd>{stats.lap_sd_60s_ps ?? "---"} <small>PS</small></dd></div>
                        <div><dt>{lapDelta}{lantern?.lap_window && " · " + lantern.lap_window}</dt>
                            <dd>{lantern?.delta ?? "---"}</dd>
                        </div>
                    </dl>
                    {altitudeDelta(lantern)}
                </section>
                <section aria-labelledby="stats-tempest">
                    <h2 id="stats-tempest">{campaignTitle("TEMPEST", tempest)}</h2>
                    {lanes.map(lane => (
                        <dl className="stats-clock-ppb" key={lane} aria-label={lane.toUpperCase() + " PPB"}>
                            <div><dt>{lane.toUpperCase()} · 1-HOUR PPB</dt>
                                <dd className="stats-masthead">{stats.ocxo_ppb?.["60_min"]?.[lane] ?? "---"}</dd></div>
                            {periods.map(([period, label]) => (
                                <div key={period}><dt>{label}</dt>
                                    <dd>{stats.ocxo_ppb?.[period]?.[lane] ?? "---"}</dd></div>
                            ))}
                            <div><dt>{ppbDelta}{tempest?.ppb_window && " · " + tempest.ppb_window}</dt>
                                <dd className="stats-masthead">{tempest?.[lane]?.bookend_delta_ppb ?? "---"}</dd></div>
                        </dl>
                    ))}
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
