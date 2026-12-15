---
title: "Jlila51 v0.1.1: a Python framework for authorized security analysis, from audit to first public release"
summary: The first public release of Jlila51 on GitHub: a Python framework for OSINT and authorized security analysis, six modules and one core serving a CLI, a REST API and a desktop UI. 157 tests pass on Python 3.11 and 3.12, a pre-release audit fixed 11 defects, and the known limits are stated plainly.
byline: Belal Ayman Ahmed, founder of EBAA
date: 2026-12-10
lang: en
tags: [Cybersecurity, OSINT, Python, Open Source]
cover: assets/articles/jlila51-v0-1-1/cover.svg
og: assets/articles/jlila51-v0-1-1/cover.svg
draft: false
---

The first public release of Jlila51 is out on GitHub: version v0.1.1, the main branch at commit a396423, tag v0.1.1. This is a description of what the framework does, what the pre-release audit found, and what it does not do yet.

## What shipped today

Jlila51 is a Python framework for authorized security analysis. It covers DNS lookups, HTTP security header checks, TLS certificate checks, TCP port checks, WHOIS and GeoIP, then generates a report for every session.

- Repository: [https://github.com/Engineerbelalaymanahmed/Jlila51](https://github.com/Engineerbelalaymanahmed/Jlila51) (public, MIT license)
- Release v0.1.1: [release page on GitHub](https://github.com/Engineerbelalaymanahmed/Jlila51/releases/tag/v0.1.1)
- Release notes: [docs/RELEASE-NOTES-v0.1.1.md](https://github.com/Engineerbelalaymanahmed/Jlila51/blob/main/docs/RELEASE-NOTES-v0.1.1.md)
- Main branch: main at a396423

The version number is 0.1.1, not 1.0. The project is pre-1.0: module names and the data keys in module output are stable, but the Python package layout itself may change before 1.0.

## What changed in v0.1.1

v0.1.0 shipped the same evening, and v0.1.1 followed minutes later. The change is narrow, and it touches no module, command, REST endpoint, report format or stored data.

v0.1.0 included four PEM files under `tests/fixtures/` used by the TLS tests: a self-signed certificate and its key, and an expired certificate and its key. The localhost certificates were temporary, created for those tests, and granted no authority, but a public security project should not carry private keys in its tree. The files were removed from the current tree, and the tests now generate a temporary certificate in a temporary directory at runtime, so coverage is unchanged: one case for a certificate that does not verify, and one case for an expired certificate. The four files remain only in the older commit history at 91869f2, with no value: self-signed, expired localhost certificates created for testing.

v0.1.1 also added the `jlila51 --version` and `-V` option, which prints the version number and exits, and works before configuration and logging load, so the number is written in one place only: `pyproject.toml`.

## How we got here

In July 2026 an announcement said the project would be available on GitHub starting 10 July 2026. That did not happen on time, and there had been no public release since. The real release is this one, and the page you are reading now is the first actual publication of the code.

On 29 August 2026 the project was submitted to the Bibliotheca Alexandrina Young Innovators Award 2026, second round, technological creativity track. The library announced the winners' names on 3 November 2026, and the award for that track went to another project. The result is documented in the library's statement, and that is all there is to it: the project did not win, and the code is being published now because it is ready to be published, not because it won an award.

## What it does

Six built-in modules, each returning structured data with results classified by severity level:

- `dns_lookup`: A, AAAA, MX, TXT, NS, CNAME and SOA records, plus PTR when the target is an IP address.
- `http_headers`: the headers returned, and any missing security headers.
- `ssl_checker`: issuer, certificate validity, days remaining, SAN names, and whether the chain verifies.
- `port_scanner`: TCP-connect checks on a defined port list, with a service name guess.
- `whois_lookup`: registrar, registration and expiry dates, name servers and status.
- `geoip`: approximate country, region and city, ISP, organization and ASN.

Around those modules:

- One core serving three interfaces. The command line, the REST API built on FastAPI, and the desktop UI built on PySide6 all call the same module loader, plugin manager, session repository and report generator. A module is written once and works in all three.
- Plugin SDK: a folder with `plugin.py` placed under `plugins/` and loaded at runtime without reinstalling, with a working example.
- HTML, Markdown and PDF reports from any saved session, with an automatic recommendation for every result.
- Session storage in SQLite through SQLAlchemy with Alembic migrations.
- REST API with an `X-API-Key` key, per-key rate limiting, pagination, OpenAPI documentation at `/docs`, and Prometheus metrics.
- Parallel execution of one module against several targets from the command line (`batch-scan`), and an optional cache the GeoIP module uses to stay inside the provider's limit.

## What it does not do

The framework is defensive. It does not contain, and does not intend to contain: vulnerability exploitation, malware, credential theft, password cracking, evasion of monitoring, or scanning across a wide address range. No module works across a range of addresses on its own. Port scanning is full-handshake TCP-connect, with no raw sockets and no SYN techniques.

It runs only against systems you own or have written permission to test. Testing without permission can be a crime in your jurisdiction, and that is documented in `SECURITY.md`.

## What the pre-release audit found

Before release, the project went through an audit that fixed 11 defects, each with a regression test. Three of them are fundamental:

1. Stored XSS in generated reports. HTML escaping was silently off because the template name ends in `.jinja2`, so a scanned host could inject a script into a report you open or share afterwards. Any tool that reads data the target controls becomes an attack surface itself.
2. SSRF through the REST API. Anyone holding an API key could point the server at `127.0.0.1`, internal domains or cloud metadata addresses. The API now rejects local and private addresses by default, and the exception needs an explicit configuration change.
3. A freshly cloned copy could not open its database, so the quick start written in the documentation did not work from the first command.

The other eight are not cosmetic. The results view in the desktop UI displayed text coming from the target as formatted text without escaping. The TLS checker did not check an expired, self-signed or mismatched certificate, which is exactly the case it exists for. Alongside those, errors in storing the timezone through SQLite, matching a session ID prefix as a `LIKE` pattern, a database session corrupted after a failed save, and an invalid port reported as "closed" instead of an error.

## Engineering status, in numbers

- 157 tests pass on Python 3.11 and 3.12.
- 86.23% coverage, with an accepted minimum of 80%.
- ruff, ruff format, mypy across 47 files, bandit and pip-audit: clean.
- CI on GitHub Actions, with the same steps on both interpreters.

The first CI run on GitHub was not green. The 3.11 job failed at the pip-audit step, because the setuptools bundled with the runner image was 79.0.1 and had two known vulnerabilities, while 3.12 passed because its version was newer. The fix was upgrading pip, setuptools and wheel before installing, not disabling the check: the audit step still fails the job on any finding. After the upgrade, both jobs passed.

## Known limits right now

- SSRF protection is best effort: it does not protect against DNS rebinding or redirect chains.
- `/metrics` and `/api/v1/health` are unauthenticated by design, so do not expose the API to the internet directly without a reverse proxy and TLS.
- GeoIP uses the provider's free tier over plain HTTP.
- No accounts and no roles: one key grants everything.
- mypy covers the framework core, and the CLI and GUI layers are not fully typed yet.
- The port scanner has no allowlist: it scans the host you name exactly, and choosing the host is your responsibility.

## To try it

- `git clone https://github.com/Engineerbelalaymanahmed/Jlila51.git && cd Jlila51`
- `python3 -m venv .venv && source .venv/bin/activate`
- `pip install -e ".[dev]"`
- `jlila51 --version`
- `jlila51 scan example.com`

The documentation lives inside the repository: `docs/ARCHITECTURE.md` for design decisions, `docs/AUDIT.md` for the details of what the audit fixed with reproduction evidence, `docs/TEST-REPORT.md` for the verification command behind this release, and `ROADMAP.md` for what is planned and what is out of scope.

## Sources

- Repository: [Engineerbelalaymanahmed/Jlila51](https://github.com/Engineerbelalaymanahmed/Jlila51)
- Release v0.1.1: [releases/tag/v0.1.1](https://github.com/Engineerbelalaymanahmed/Jlila51/releases/tag/v0.1.1)
- Release notes: [docs/RELEASE-NOTES-v0.1.1.md](https://github.com/Engineerbelalaymanahmed/Jlila51/blob/main/docs/RELEASE-NOTES-v0.1.1.md)
- Security and usage policy: [SECURITY.md](https://github.com/Engineerbelalaymanahmed/Jlila51/blob/main/SECURITY.md)
- Bibliotheca Alexandrina Young Innovators Award 2026 results statement, 3 November 2026.
