import React from "react"
import PropTypes from "prop-types"
import "./stats.css"

const lanes = ["ocxo1", "ocxo2"]
const periods = [["8_hour", "8-HOUR"], ["24_hour", "24-HOUR"]]
const waveform = [["HIGH1", "high1_mv"], ["LOW1", "low1_mv"], ["DELTA", "delta_mv"]]
const campaignTemperatures = [
    ["Start", "start_c"], ["Target", "target_c"], ["Band ±", "tolerance_c"],
    ["Min error", "min_error_c", true], ["Mean error", "mean_error_c", true],
    ["Max error", "max_error_c", true], ["SD", "sd_c"], ["SE", "se_c"], ["RMS error", "rms_error_c"],
    ["Samples", "n"], ["In band %", "in_band_pct"]
]

function celsius(value, signed = false) {
    return Number.isFinite(value) ? (signed && value >= 0 ? "+" : "") + value.toFixed(3) : "---"
}

function Fact({label, value, unit}) {
    return <div><dt>{label}</dt><dd>{value ?? "---"}{unit && <small> {unit}</small>}</dd></div>
}

function ThermalBand({monitor, showTarget = false}) {
    const state = monitor?.status || "NO_DATA"
    return (
        <div className={"stats-thermal-band" + (showTarget ? "" : " stats-photons-band")}>
            <dt>{showTarget ? "Target " + celsius(monitor?.target_c) + " ± " : "Band ± "}
                {celsius(monitor?.tolerance_c)}{!showTarget && " °C"}</dt>
            <dd>Δ {celsius(monitor?.error_c, true)} · <span data-status={state}>{state.replace("_", " ")}</span></dd>
        </div>
    )
}

function OpticalMasthead({optics}) {
    // A pre-cutover feed with no sensor label used MAX31865.
    const sensor = optics?.sensor_label ?? (optics ? "MAX31865" : "BME PD")
    return (
        <dl className="stats-optics" aria-label="Optical temperature and cooling">
            <div><dt>{sensor} <small>°C</small></dt><dd>{celsius(optics?.current_c)}</dd></div>
            <div><dt>TARGET <small>°C</small></dt><dd>{celsius(optics?.target_c)}</dd></div>
            <div className="stats-actuator"><dt>HEATER <small>{optics?.heater_detail ?? ""}</small></dt>
                <dd>{optics?.heater ?? "---"}</dd></div>
            <div className="stats-actuator"><dt>FAN <small>{optics?.pwm ?? ""}</small></dt>
                <dd>{optics?.fan ?? "---"}</dd></div>
        </dl>
    )
}

function CampaignTemperature({campaign}) {
    const monitor = campaign?.temperature_monitor
    return (
        <>
            <footer className="stats-alt">
                <span><small>ALT DELTA</small> {campaign?.delta_alt ?? "---"}</span>
                <span><small>Δ FROM START °C</small> {celsius(monitor?.delta_start_c, true)}</span>
            </footer>
            <details className="stats-thermal-detail">
                <summary>Campaign temperature statistics · °C</summary>
                <dl className="stats-thermal-grid">
                    {campaignTemperatures.map(([label, field, signed]) => {
                        const value = monitor?.[field]
                        const reading = !Number.isFinite(value) ? "---" :
                            field === "n" ? value.toLocaleString() :
                                field === "in_band_pct" ? value.toFixed(1) : celsius(value, signed)
                        return <div key={field}><dt>{label}</dt><dd>{reading}</dd></div>
                    })}
                </dl>
            </details>
        </>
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
    const {lantern, tempest} = stats
    const lapDelta = lantern?.active === false ? "LAST LAP DELTA" : "LAP DELTA"
    const ppbDelta = tempest?.active === false ? "LAST Δ PPB" : "Δ PPB"
    return (
        <div className="stats-scroll">
            <main className="stats-screen" aria-label="ZPNet Stats">
                <OpticalMasthead optics={stats.optical}/>
                <dl className="stats-facts">
                    <ThermalBand monitor={stats.photons_temperature}/>
                    <Fact label="SYSTEM TIME" value={stats.system_time} unit="UTC"/>
                    <Fact label="ALT" value={stats.altitude}/>
                    <Fact label="BME PI" value={stats.clocks_temperature ?
                        celsius(stats.clocks_temperature.current_c) : stats.bme_pi} unit="°C"/>
                    <ThermalBand monitor={stats.clocks_temperature} showTarget/>
                    <Fact label="BME PD" value={stats.bme_pd} unit="°C"/>
                    <Fact label="BME OUT" value={stats.bme_out} unit="°C"/>
                </dl>
                <section aria-labelledby="stats-lantern">
                    <h2 id="stats-lantern">{campaignTitle("LANTERN", lantern)}</h2>
                    <dl className="stats-lap">
                        <div><dt>PHOTON LAP · 1-SEC</dt><dd>{stats.lap_1s ?? "---"}</dd></div>
                        <div className="stats-mean"><dt>RAW · 1-SEC</dt><dd>{stats.lap_raw_1s ?? "---"} <small>ns</small></dd></div>
                        <div className="stats-mean"><dt>{stats.lap_model ?? "---"} ADJ</dt>
                            <dd>{stats.lap_adj_1s ?? "---"} <small>ns</small></dd></div>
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
                    <CampaignTemperature campaign={lantern}/>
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
                    <CampaignTemperature campaign={tempest}/>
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

ThermalBand.propTypes = {
    monitor: PropTypes.object,
    showTarget: PropTypes.bool
}

OpticalMasthead.propTypes = {optics: PropTypes.object}
CampaignTemperature.propTypes = {campaign: PropTypes.object}
