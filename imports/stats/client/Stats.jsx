import React from "react"
import PropTypes from "prop-types"
import "./stats.css"

const lanes = ["ocxo1", "ocxo2"]
const periods = [["8_hour", "8-HOUR"], ["24_hour", "24-HOUR"]]
const lamps = {green: "#85ff85", amber: "#ffd35c", red: "#ff716d"}

function Fact({label, value, unit}) {
    return <div><dt>{label}</dt><dd>{value ?? "---"}{unit && <small> {unit}</small>}</dd></div>
}

function CampaignAltitude({campaign}) {
    return (
        <footer className="stats-alt">
            <span><small>ALT DELTA</small> {campaign?.delta_alt ?? "---"}</span>
        </footer>
    )
}

function campaignTitle(label, campaign) {
    if (!campaign) return label
    return (campaign.active ? label : "LAST " + label) + " · " + campaign.name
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
    const stats = status === "live" ? (snapshot ?? {}) : {}
    const {lantern, tempest, photons_panel: photons} = stats
    const lamp = lamps[stats.norm_tone] ?? "#ccc"
    const lapDelta = lantern?.active === false ? "LAST LAP DELTA" : "LAP DELTA"
    const ppbDelta = tempest?.active === false ? "LAST Δ PPB" : "Δ PPB"
    return (
        <div className="stats-scroll">
            <main className="stats-screen" aria-label="ZPNet Stats">
                <dl className="stats-facts">
                    <Fact label="SYSTEM TIME" value={stats.system_time} unit="UTC"/>
                    <Fact label="ALT" value={stats.altitude}/>
                    <Fact label="BME PD" value={stats.bme_pd} unit="°C"/>
                    <Fact label="MAX31865" value={stats.max31865} unit="°C"/>
                    <Fact label="BME OUT" value={stats.bme_out} unit="°C"/>
                </dl>
                {photons && (
                    <section aria-labelledby="stats-photons">
                        <h2 id="stats-photons">
                            <span>{photons.title}</span>
                            <span className="stats-norm" style={{color: lamps[photons.tone] ?? "#ccc"}}>
                                {photons.badge}
                            </span>
                        </h2>
                        <dl className="stats-facts">
                            {photons.rows.map(row => <Fact key={row.label} {...row}/>)}
                        </dl>
                    </section>
                )}
                <section aria-labelledby="stats-lantern">
                    <h2 id="stats-lantern">
                        <span>{campaignTitle("LANTERN", lantern)}</span>
                        <span className="stats-norm" style={{color: lamp}}>
                            NORM: ● {stats.norm_advisory ?? "NO DATA"}
                        </span>
                    </h2>
                    <dl className="stats-lap">
                        <div><dt>PHOTON LAP · 1-SEC</dt><dd>{stats.lap_1s ?? "---"}</dd></div>
                        <div className="stats-mean"><dt>60-SEC</dt><dd>{stats.lap_60s ?? "---"}</dd></div>
                        <div className="stats-mean"><dt>10-MIN</dt><dd>{stats.lap ?? "---"}</dd></div>
                        <div><dt>1-HOUR</dt><dd>{stats.lap_1h ?? "---"}</dd></div>
                        <div className="stats-mean"><dt>SD · 60-SEC</dt><dd>{stats.lap_sd_60s_ps ?? "---"} <small>ps</small></dd></div>
                        <div><dt>{lapDelta}{lantern?.lap_window && " · " + lantern.lap_window}</dt>
                            <dd>{lantern?.delta ?? "---"}</dd>
                        </div>
                    </dl>
                    <CampaignAltitude campaign={lantern}/>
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
                    <CampaignAltitude campaign={tempest}/>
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

Fact.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    unit: PropTypes.string
}

CampaignAltitude.propTypes = {campaign: PropTypes.object}
