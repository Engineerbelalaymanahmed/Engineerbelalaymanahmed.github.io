---
title: "Google will pull images from your page automatically in Performance Max from 4 December"
summary: From Friday 4 December 2026, any new Performance Max campaign will have landing page image extraction turned on, even if the setting is off at account level. What changes, what to check before Friday, and how to turn it off if you do not want it.
byline: Belal Ayman Ahmed, founder of EBAA
date: 2026-12-02
lang: en
tags: [Google Ads, Performance Max, Advertising, Digital Marketing]
cover: assets/articles/pmax-image-extraction-default/cover.svg
draft: false
---

Google is changing the default in Performance Max. From Friday 4 December 2026, any new campaign created, from the interface, the API or the Editor, will have landing page image extraction turned on automatically. And the part most people miss is that this happens even if the account-level setting is off.

## What exactly changes

Before 4 December, a new Performance Max campaign without a specific setting took its state from the account setting. If Dynamic images was off at account level, the campaign did not pull images.

From 4 December, a new campaign comes `OPTED_IN` at the campaign level itself, across the three surfaces. Google's announcement says in plain words that this new default applies "even if Dynamic Image Extensions are turned off at the account level".

So anyone relying on the account setting to protect their campaigns no longer has that protection on new campaigns.

## What Google does with those images

Google's AI scans the landing page, takes the high-resolution images from it, and uses them to improve the creative and widen reach across Search, YouTube, Display, Discover, Gmail and Maps.

This is not a new feature. What is new is that it is now the default on new campaigns instead of a choice.

## What does not change

Existing campaigns stay on their current setting. The change is only for campaigns created from 4 December onwards.

So if you have live campaigns set up the way you want, they are not affected on their own. What is affected is the campaigns created after that, whether by you, by someone on the team, or by an agency.

## What to check before Friday

- **Image rights on the landing page.** When extraction is on, you are confirming that you own all the legal rights to the images on the page, and that you allow Google to use them commercially and in advertising. An image from Google Images, from a competitor's site, or from a supplier catalog without a license is an ownership problem, not an advertising problem.
- **Old and wrong images.** Product photos that no longer exist, pictures of staff who have left, partner logos, screenshots with customer data. Any image on the page can appear in an ad under your name.
- **The account setting right now.** From Campaigns to Assets, the three-dot menu, Account-level automated assets, then Advanced settings, and see whether Dynamic images is on or off. That governs campaigns today, and it will not stop the new default.
- **An inventory of existing campaigns.** This GAQL query returns the automation settings for every Performance Max campaign:

```
SELECT campaign.id, campaign.name, campaign.asset_automation_settings
FROM campaign
WHERE campaign.advertising_channel_type = 'PERFORMANCE_MAX'
```

Any campaign without a `GENERATE_IMAGE_EXTRACTION` line is still running on the account setting.

## How to turn it off if you do not want it

- **A new campaign from the interface.** In the Images section of campaign settings there is a checkbox called Landing page images. Clear it.
- **An existing campaign.** From the campaign's Settings, Asset optimization, then Images.
- **Through the API.** In the campaign creation request, set `GENERATE_IMAGE_EXTRACTION` with `OPTED_OUT`.
- **And if you update an existing campaign through the API, note this:** `asset_automation_settings` is a repeated field, and any update replaces the whole array rather than merging into it. You must send the other settings you want to keep, such as `TEXT_ASSET_AUTOMATION`, or you will wipe them by accident.

## What matters if you run a business

- **The default is changing in Google's direction, not yours.** Anyone who wants the images does not need to do anything. Anyone who does not has to say no, per campaign, before creating it.
- **The landing page is now an ad asset.** From 4 December, the images on your page are your creative in new campaigns. Review them with that eye, not as site photos only.
- **The rights are on you.** Engaging with the feature means you confirm you own the images. If you are unsure about one image, remove it before Friday.
- **Whoever creates many campaigns, or hands them to a client, is affected most.** If you build campaigns for clients, the new default applies to every new campaign, and you are the one accountable for the images that appeared.

The feature itself is not bad. What is bad is that it arrives switched on without anyone asking, and people will discover it from an image that showed up in an ad.

Sources: Google Ads Developer Blog, 21 October 2026, and Search Engine Journal, 30 November 2026.
