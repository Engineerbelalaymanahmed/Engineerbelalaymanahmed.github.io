#!/usr/bin/env bash
# Regenerates per-page HTML shells (clean URLs), sitemap.xml and robots.txt.
# Usage from repo root: SITE=https://your-domain/ bash scripts/generate-pages.sh
set -e
# Base URL: data/site.json "siteUrl" through scripts/site.mjs - the single source
# of truth for every absolute URL the build emits. SITE=... overrides it locally.
SITE="${SITE:-$(node --input-type=module -e "import {SITE} from './scripts/site.mjs'; process.stdout.write(SITE)")}"
N="Engineer Belal Ayman Ahmed"; : > sitemap.tmp
gen(){ d="$1"; root="./"; out="index.html"; pg="home"; u=""
  if [ -n "$d" ]; then mkdir -p "$d"; root="../"; out="$d/index.html"; pg="$d"; u="$d/"; fi
  sed -e "s~{{ROOT}}~$root~g" -e "s~{{PAGE}}~$pg~g" -e "s~{{TITLE}}~$2~g" -e "s~{{DESC}}~$3~g" -e "s~{{SITE}}~$SITE~g" -e "s~{{PATH}}~$u~g" scripts/template.html > "$out"
  echo "<url><loc>${SITE}${u}</loc></url>" >> sitemap.tmp; }
gen "" "$N - Digital Marketing and Cybersecurity" "Digital marketing strategist and cybersecurity researcher. Social media management, paid advertising, brand building, and secure digital solutions."
gen services "Services and EBAA packages - $N" "Social media management, paid advertising and the six EBAA digital presence packages by Engineer Belal Ayman Ahmed: what each one includes and what it does not."
gen information "About - $N" "Skills, services and professional profile of digital marketing strategist and cybersecurity researcher Belal Ayman Ahmed."
gen portfolio "Portfolio - $N" "Projects and case studies in digital marketing, social media growth, and cybersecurity research."
gen certifications "Certifications - $N" "Searchable gallery of professional certifications and credentials."
gen social "Social Hub - $N" "Every official account of Engineer Belal Ayman Ahmed in one place: LinkedIn, X, GitHub, YouTube, Facebook, Instagram, TikTok and Threads."
gen contact "Contact - $N" "Professional email, phone, WhatsApp and Telegram for Engineer Belal Ayman Ahmed."
echo "<url><loc>${SITE}press/</loc></url>" >> sitemap.tmp
printf '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s\n</urlset>\n' "$(cat sitemap.tmp)" > sitemap.xml; rm sitemap.tmp
printf 'User-agent: *\nAllow: /\nSitemap: %ssitemap.xml\n' "$SITE" > robots.txt
