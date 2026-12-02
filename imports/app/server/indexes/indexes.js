/*
 * Set up MongoDB indexes.
 */
Meteor.startup(() => {

    console.log("indexes.js (app) ensuring presence of MongoDB indexes")

    ZPNetEvents._ensureIndex({ timestamp: 1})
    ZPNetEvents._ensureIndex({ event_type: 1, timestamp: 1})

    CampaignMaster._ensureIndex({ campaign_type: 1, campaign: 1, ts: 1 })
    CampaignDetail._ensureIndex({ ts: 1 })
    CampaignDetail._ensureIndex({ campaign_type: 1, campaign: 1, ts: 1 })
    // The legacy receiver kept only millisecond timestamps. Match its rows on replay.
    CampaignDetail._ensureIndex({ timestamp: 1 })

    Aggregates._ensureIndex({ subscriptionName: 1})

    console.log("indexes.js (app) indexes have been ensured")
})
