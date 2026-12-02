#!/usr/bin/env bash
# Regenerates per-page HTML shells (clean URLs, both languages), sitemap.xml and robots.txt.
# Usage from repo root: bash scripts/generate-pages.sh
# The base URL comes from data/site.json "siteUrl" via scripts/site.mjs, so it is set in one
# place; SITE=... in the environment still overrides it for local previews.
set -e
node scripts/build-shells.mjs
