# Dispatch Security and Automation

> *Safety is our priority, with privacy as a core.*

Marketing and architecture-showcase website for **Dispatch Security and Automation**, covering local-first home security, smart home automation, zero-port remote configuration, power/WAN redundancy, and privacy-first residential networking.

## Contents

- `index.html` — Semantic HTML5 markup, SEO/Open Graph metadata, inline SVG favicon, and interactive failover topology schematic.
- `styles.css` — Zero-dependency vanilla CSS design system (warm architectural stone canvas, deep obsidian contrast bands, responsive popover navigation, accessible tabs, accordion, and modal dialog styling).
- `script.js` — Progressive-enhancement JavaScript powering the responsive navbar, Architecture Lab simulators, FAQ controls, live Preliminary Architecture Brief builder, and accessible form validation.
- `assets/` — Optimized architectural WebP photography:
  - `assets/hero-residence.webp`
  - `assets/smart-interior.webp`
  - `assets/networking-rack.webp`

## Key Features

- **Core Capabilities Ledger**: Details all five offerings — CCTV installation, smart home automation, smart home remote configuration, redundancy & continuity, and privacy & network architecture.
- **Interactive Architecture Lab**:
  - **Failover Simulator**: Toggle *Normal Operation*, *ISP Fiber Cut*, *Grid Power Outage*, and *Third-Party Cloud Outage* to inspect SVG topology paths, node statuses, and live telemetry.
  - **VLAN Blueprint**: Review zone posture, outbound WAN policy, firewall rules, and connected hardware across `VLAN 10`, `VLAN 20`, `VLAN 30` (air-gapped CCTV & NVR vault), `VLAN 40`, and `WG-0`.
- **Privacy Covenant, Process & FAQ**: Four client-ownership commitments, a four-stage deployment process, and a 6-item accordion with `Expand all` / `Collapse all`.
- **Preliminary Architecture Brief Builder**: Client-side scope form with live summary updates, accessible inline validation, and a copyable confirmation `<dialog>`.

## Local Development

Serve the directory with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Customization Notes

- Replace the placeholder contact address `hello@dispatchsecurity.example` (and consultation hours) in `index.html` footer.
- The consultation form in `script.js` runs locally in the browser and prepares a copyable brief without transmitting data externally; connect the `submit` handler to your backend or form endpoint before going live.
