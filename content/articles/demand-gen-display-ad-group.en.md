---
title: "Google Ads moved the Display setting in Demand Gen from the campaign to the ad group"
summary: From the week of 1 December 2026, the campaign-level Display setting in Demand Gen campaigns defaults to true for new campaigns, and control moved entirely to ad group level. Trying to turn it off from the campaign returns an error. Delivery for new campaigns stays as it was, because ad group channel controls leave Display off unless you turn it on yourself. The automatic migration touched only old campaigns where Display was off at campaign level, and their ad groups whose only channel was Display moved to paused, which they were not running anyway.
byline: Belal Ayman Ahmed, founder of EBAA
date: 2026-12-07
lang: en
tags: [Google Ads, Demand Gen, Digital Marketing, Campaign Settings]
cover: assets/articles/demand-gen-display-ad-group/cover.svg
og: assets/articles/demand-gen-display-ad-group/cover.svg
draft: false
---

Google published on the Google Ads Developer blog on 9 November 2026 that the campaign-level Display targeting setting in Demand Gen campaigns changes from the week of 1 December 2026. The change is not in the results, it is in where the setting lives: control is now at ad group level only.

## What exactly changed

Before the change, you had two switches: a campaign-level switch called target_content_network, and an ad group level switch inside channel settings. If you turned Display off at campaign level, that overrode any opposite setting in the ad group.

After the change:

- New campaigns: target_content_network is now true by default instead of false.
- You can no longer turn Display off at campaign level. Any attempt to set it to false while creating or updating a campaign returns the error OPERATION_NOT_PERMITTED_FOR_CONTEXT.
- The real control is now at ad group level, through channel settings, or through the channel strategy if you want to select all owned and operated channels in one step.
- Default delivery behavior stays as it was: because Display in the ad group is still off by default, a new campaign targets owned and operated inventory unless you turn Display on yourself.

## Why Google did it

The reason Google gave is that the two switches were overriding each other, so there is now one clear setting in one place. The result is that the same setting is identical in the Google Ads interface, in Google Ads Editor and in the API, with no chance of a value in one place contradicting a value in another.

## Old campaigns: what happens to them

The automatic migration touched only existing campaigns where Display was off at campaign level, and their ad groups were adjusted with them:

- Ad groups with no change: if Display was off in both the campaign and the ad group, the campaign moves to true and the ad groups do not change.
- Ad groups on an all-channels strategy: they move to the owned and operated channels strategy.
- Ad groups targeting Display alongside other channels: they get display set to false explicitly.
- An ad group targeting Display only: it moves to PAUSED, which preserves the state it was already in because it was not running, the reason being that a Demand Gen ad group has to target at least one channel.

Google said these campaigns will not change delivery, because they were already off for Display.

## What to do now

1. If you have a script or an integration that builds Demand Gen campaigns, remove the campaign-level Display setting from it and control it from ad group level.
2. Review every live Demand Gen campaign, and confirm the channels of each ad group are actually what you want.
3. Watch out for ad groups that ended up paused after the migration, because they will not run until you add a channel to them.
4. If you work in the Google Ads interface only, open each Demand Gen campaign and look at the channel settings in each ad group, not the campaign settings.

## The takeaway

The change looks technical, but it touches anyone who runs Demand Gen campaigns or builds them with automation. The setting did not disappear, it moved. Whoever is late to review it may find a paused ad group or an integration returning an error without understanding why.

Source: Google Ads Developer Blog, Display targeting changes in Demand Gen campaigns starting the week of December 1, 2026: https://developers.google.com/ads/blog/posts/2026/11/display-targeting-changes-in-demand-gen
