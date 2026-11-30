import {Mongo} from "meteor/mongo"
import {withTracker} from "meteor/react-meteor-data"
import Stats from "./Stats.jsx"

// A live DDP publication, populated from the Pi with no server-side collection.
const StatsReadout = new Mongo.Collection("stats_readout", {defineMutationMethods: false})

export default withTracker(() => {
    const handle = UX.subscribe("stats_readout")
    if (!Meteor.status().connected) return {status: "offline"}
    if (!handle.ready()) return {status: "connecting"}
    UX.clearLoading()
    const {status, snapshot} = StatsReadout.findOne("readout") || {}
    return {status, snapshot}
})(Stats)
