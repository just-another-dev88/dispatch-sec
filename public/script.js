(() => {
  'use strict';

  /* ========================================================================
     1. Responsive Popover Navbar (Modern Web Guidance pattern)
     ======================================================================== */
  function initNavbar() {
    const header = document.getElementById('site-header');
    const inner = header?.querySelector('.header-inner');
    const menuBtn = document.getElementById('menu-button');
    const menu = document.getElementById('site-menu');
    if (!header || !inner || !menuBtn || !menu) return;

    const hasNativePopover = Object.hasOwn(HTMLElement.prototype, 'popover');

    const isMenuOpen = () => {
      if (hasNativePopover) {
        try {
          return menu.matches(':popover-open');
        } catch {
          return menu.classList.contains(':popover-open');
        }
      }
      return menu.classList.contains(':popover-open');
    };

    const closeMenu = () => {
      if (!isMenuOpen()) return;
      if (hasNativePopover && menu.hasAttribute('popover')) {
        try {
          menu.hidePopover();
        } catch {
          menu.classList.remove(':popover-open');
        }
      } else {
        menu.classList.remove(':popover-open');
      }
    };

    const openMenu = () => {
      if (hasNativePopover && menu.hasAttribute('popover')) {
        try {
          menu.showPopover();
        } catch {
          menu.classList.add(':popover-open');
        }
      } else {
        menu.classList.add(':popover-open');
      }
    };

    // Minimal inline fallback when native Popover API is unavailable
    if (!hasNativePopover) {
      menuBtn.addEventListener('click', () => {
        if (header.classList.contains('is-wide')) return;
        if (isMenuOpen()) closeMenu();
        else openMenu();
      });

      document.addEventListener('click', (e) => {
        if (header.classList.contains('is-wide') || !isMenuOpen()) return;
        if (!menu.contains(e.target) && !menuBtn.contains(e.target)) {
          closeMenu();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isMenuOpen()) {
          closeMenu();
          menuBtn.focus();
        }
      });
    }

    let lastMeasuredWidth = 0;
    let rafId = 0;

    const updateLayout = (force = false) => {
      const currentWidth = header.clientWidth;
      const wasWide = header.classList.contains('is-wide');
      if (!force && !wasWide && currentWidth <= lastMeasuredWidth) {
        return;
      }
      lastMeasuredWidth = currentWidth;

      const wasOpen = !wasWide && isMenuOpen();

      header.classList.add('is-measuring');
      menu.removeAttribute('popover');
      menu.classList.remove(':popover-open');
      header.classList.add('is-wide');

      const fitsInline = inner.scrollWidth <= inner.clientWidth;

      if (fitsInline) {
        header.classList.add('is-wide');
        menu.removeAttribute('popover');
        menu.classList.remove(':popover-open');
      } else {
        header.classList.remove('is-wide');
        menu.setAttribute('popover', 'auto');
        if (wasOpen) openMenu();
      }

      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    };

    // Close mobile popover when following an anchor link
    menu.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (link && !header.classList.contains('is-wide')) {
        closeMenu();
      }
    });

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => updateLayout(false));
      ro.observe(header);
      ro.observe(menu);
    } else {
      window.addEventListener('resize', () => updateLayout(true));
    }

    // Re-measure once webfonts finish loading
    document.fonts?.ready?.then(() => updateLayout(true));
    updateLayout(true);

    // Subtle current-section highlighting in inline navigation
    const sectionLinks = [...menu.querySelectorAll('a[href^="#"]:not(.nav-cta)')];
    const sections = sectionLinks
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length) {
      const navObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (!visible) return;
          const id = `#${visible.target.id}`;
          for (const link of sectionLinks) {
            if (link.getAttribute('href') === id) {
              link.setAttribute('aria-current', 'page');
            } else {
              link.removeAttribute('aria-current');
            }
          }
        },
        { rootMargin: '-25% 0px -60% 0px', threshold: [0.1, 0.35, 0.6] }
      );
      sections.forEach((section) => navObserver.observe(section));
    }
  }

  /* ========================================================================
     2. Accessible Tabs (focusgroup + hidden="until-found" + beforematch)
     ======================================================================== */
  function initTabs() {
    const tablist = document.querySelector('.lab-tablist');
    if (!tablist) return;

    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((tab) => document.querySelector(`[aria-labelledby="${tab.id}"]`)).filter(Boolean);
    const hasFocusGroup = Object.hasOwn(HTMLElement.prototype, 'focusGroup');

    const selectTab = (selectedTab, moveFocus = false) => {
      tabs.forEach((tab, index) => {
        const isSelected = tab === selectedTab;
        tab.setAttribute('aria-selected', String(isSelected));
        tab.toggleAttribute('focusgroupstart', isSelected);
        if (!hasFocusGroup) {
          tab.tabIndex = isSelected ? 0 : -1;
        }

        const panel = panels[index];
        if (panel) {
          if (isSelected) {
            panel.hidden = false;
            panel.tabIndex = 0;
          } else {
            panel.hidden = 'until-found';
            panel.removeAttribute('tabindex');
          }
        }
      });

      selectedTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (moveFocus) selectedTab.focus();
    };

    // Initialize roving tabindex fallback if native focusgroup is unsupported
    if (!hasFocusGroup) {
      tabs.forEach((tab) => {
        tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
      });

      tablist.addEventListener('keydown', (e) => {
        const idx = tabs.indexOf(document.activeElement);
        if (idx === -1) return;

        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;

        if (nextIdx !== -1) {
          e.preventDefault();
          selectTab(tabs[nextIdx], true);
        }
      });
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => selectTab(tab, false));
      tab.addEventListener('focus', () => {
        // Selection follows focus (instant client-side panels, no network fetch)
        if (tab.getAttribute('aria-selected') !== 'true') {
          selectTab(tab, false);
        }
      });
    });

    // Reveal matching tab when browser Find-in-Page hits hidden="until-found" panel
    panels.forEach((panel, index) => {
      panel.addEventListener('beforematch', () => {
        selectTab(tabs[index], false);
      });
    });
  }

  /* ========================================================================
     3. Outage & Failover Simulator
     ======================================================================== */
  function initFailoverSimulator() {
    const buttons = [...document.querySelectorAll('[data-scenario]')];
    if (!buttons.length) return;

    const scenarios = {
      normal: {
        headline: 'Normal Operation — All primary links nominal and isolated.',
        detail: 'Video stays inside the home on RAID-1 storage, automations run locally with zero cloud dependency, and the WireGuard remote configuration interface remains key-locked with zero open firewall ports.',
        paths: {
          'path-grid-ups': 'is-active',
          'path-ups-gw': 'is-active',
          'path-fiber-gw': 'is-active',
          'path-cell-gw': '',
          'path-gw-nvr': 'is-active',
          'path-gw-auto': 'is-active',
          'path-gw-wg': 'is-active'
        },
        nodes: {
          'node-grid': { state: 'is-ok', text: 'ONLINE · 120V/230V' },
          'node-fiber': { state: 'is-ok', text: 'ACTIVE · LOW LATENCY' },
          'node-cell': { state: 'is-ok', text: 'STANDBY · READY' },
          'node-ups': { state: 'is-ok', text: 'PASS-THROUGH · 100% CHARGED' },
          'node-gw': { state: 'is-ok', text: 'HEALTHY · 0 OPEN PORTS' },
          'node-nvr': { state: 'is-ok', text: 'RECORDING · AIR-GAPPED' },
          'node-auto': { state: 'is-ok', text: 'LOCAL EXECUTION · <30ms' },
          'node-wg': { state: 'is-ok', text: 'ENCRYPTED · CLIENT-GATED' }
        },
        telemetry: {
          cctv: { text: 'ACTIVE · 100% LOCAL', tone: '', note: 'Continuous 4K PoE capture to mirrored NVR drives.' },
          auto: { text: 'ONLINE · 14ms LOCAL', tone: '', note: 'All wall keypads, schedules, and sensors active.' },
          wan: { text: 'AC + FIBER PRIMARY', tone: '', note: 'UPS at 100%; 5G/SAT standby link monitored.' },
          remote: { text: 'READY · WG-0 STANDBY', tone: '', note: 'Owner kill switch armed; zero exposed ports.' }
        }
      },
      'isp-cut': {
        headline: 'ISP Fiber Cut — Automatic failover to 5G / Satellite in under 3 seconds.',
        detail: 'When primary fiber drops, the dual-WAN gateway promotes the cellular or satellite link transparently. Local camera recording and home automations never blink, and encrypted WireGuard remote viewing re-establishes over the backup path.',
        paths: {
          'path-grid-ups': 'is-active',
          'path-ups-gw': 'is-active',
          'path-fiber-gw': 'is-offline',
          'path-cell-gw': 'is-backup',
          'path-gw-nvr': 'is-active',
          'path-gw-auto': 'is-active',
          'path-gw-wg': 'is-backup'
        },
        nodes: {
          'node-grid': { state: 'is-ok', text: 'ONLINE · 120V/230V' },
          'node-fiber': { state: 'is-down', text: 'LINK DOWN · NO CARRIER' },
          'node-cell': { state: 'is-warn', text: 'FAILOVER ACTIVE · 5G/SAT' },
          'node-ups': { state: 'is-ok', text: 'PASS-THROUGH · 100% CHARGED' },
          'node-gw': { state: 'is-warn', text: 'REROUTED · WAN 2 ACTIVE' },
          'node-nvr': { state: 'is-ok', text: 'RECORDING · ZERO DROP' },
          'node-auto': { state: 'is-ok', text: 'LOCAL EXECUTION · <30ms' },
          'node-wg': { state: 'is-warn', text: 'RE-TUNNELED · WAN 2' }
        },
        telemetry: {
          cctv: { text: 'ACTIVE · 0 FRAMES LOST', tone: '', note: 'Air-gapped PoE LAN unaffected by ISP failure.' },
          auto: { text: 'ONLINE · 14ms LOCAL', tone: '', note: 'Zero reliance on external fiber or DNS.' },
          wan: { text: 'FAILOVER · 5G/SAT LIVE', tone: 'is-warn', note: 'Primary fiber cut; backup WAN carrying alerts.' },
          remote: { text: 'LIVE VIA WAN 2', tone: 'is-warn', note: 'WireGuard endpoint shifted automatically.' }
        }
      },
      'power-outage': {
        headline: 'Grid Power Outage — Pure sine-wave UPS sustains core security stack.',
        detail: 'Utility AC drops out; the rackmount UPS switches instantaneously with no reboot. Exterior PoE cameras, the RAID-1 NVR, dual-WAN gateway, and emergency lighting automations remain continuously powered while non-essential loads stay shed.',
        paths: {
          'path-grid-ups': 'is-offline',
          'path-ups-gw': 'is-backup',
          'path-fiber-gw': 'is-offline',
          'path-cell-gw': 'is-backup',
          'path-gw-nvr': 'is-active',
          'path-gw-auto': 'is-active',
          'path-gw-wg': 'is-backup'
        },
        nodes: {
          'node-grid': { state: 'is-down', text: 'BLACKOUT · 0V INPUT' },
          'node-fiber': { state: 'is-down', text: 'ISP NODE OFFLINE' },
          'node-cell': { state: 'is-warn', text: 'BATTERY-BACKED 5G/SAT' },
          'node-ups': { state: 'is-warn', text: 'ON BATTERY · 84% (~72m)' },
          'node-gw': { state: 'is-warn', text: 'UPS + WAN 2 ACTIVE' },
          'node-nvr': { state: 'is-ok', text: 'RECORDING · PROTECTED' },
          'node-auto': { state: 'is-ok', text: 'ESSENTIAL SCENES LIVE' },
          'node-wg': { state: 'is-warn', text: 'LOW-BANDWIDTH ALERTING' }
        },
        telemetry: {
          cctv: { text: 'ACTIVE · ON UPS', tone: '', note: 'All PoE cameras recording smoothly without reboot.' },
          auto: { text: 'ONLINE · SAFE MODE', tone: 'is-warn', note: 'Entry locks, sensors, and egress lighting prioritized.' },
          wan: { text: 'UPS + 5G BACKUP', tone: 'is-warn', note: 'Est. 72 min runtime remaining (expandable to 8h+).' },
          remote: { text: 'ALERTS + WG ACTIVE', tone: 'is-warn', note: 'Compact event clips remain reachable away from home.' }
        }
      },
      'cloud-outage': {
        headline: 'Third-Party Cloud Outage — Zero impact inside your Dispatch home.',
        detail: 'While cloud-tethered cameras and smart switches go offline across the neighborhood, every Dispatch camera, NVR, wall keypad, lock, and remote WireGuard peer continues working normally because no vendor cloud sits in the critical path.',
        paths: {
          'path-grid-ups': 'is-active',
          'path-ups-gw': 'is-active',
          'path-fiber-gw': 'is-active',
          'path-cell-gw': '',
          'path-gw-nvr': 'is-active',
          'path-gw-auto': 'is-active',
          'path-gw-wg': 'is-active'
        },
        nodes: {
          'node-grid': { state: 'is-ok', text: 'ONLINE · 120V/230V' },
          'node-fiber': { state: 'is-ok', text: 'ACTIVE · LOW LATENCY' },
          'node-cell': { state: 'is-ok', text: 'STANDBY · READY' },
          'node-ups': { state: 'is-ok', text: 'PASS-THROUGH · 100% CHARGED' },
          'node-gw': { state: 'is-ok', text: 'HEALTHY · NO CLOUD REQ' },
          'node-nvr': { state: 'is-ok', text: 'RECORDING · SOVEREIGN' },
          'node-auto': { state: 'is-ok', text: 'LOCAL EXECUTION · <30ms' },
          'node-wg': { state: 'is-ok', text: 'DIRECT PEER · NO RELAY' }
        },
        telemetry: {
          cctv: { text: 'UNAFFECTED · LOCAL', tone: '', note: 'No vendor server required to record or scrub history.' },
          auto: { text: 'UNAFFECTED · 14ms', tone: '', note: 'Local controller executes every scene on-premise.' },
          wan: { text: 'AC + FIBER PRIMARY', tone: '', note: 'Outbound camera telemetry already blocked by policy.' },
          remote: { text: 'DIRECT P2P ACTIVE', tone: '', note: 'Phone connects directly home over WireGuard.' }
        }
      }
    };

    const setVal = (id, text, tone) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = text;
      el.classList.remove('is-warn', 'is-alert');
      if (tone) el.classList.add(tone);
    };

    const applyScenario = (key) => {
      const data = scenarios[key];
      if (!data) return;

      buttons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.scenario === key));
      });

      Object.entries(data.paths).forEach(([id, cls]) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.setAttribute('class', cls ? `sch-path ${cls}` : 'sch-path');
      });

      Object.entries(data.nodes).forEach(([id, info]) => {
        const group = document.getElementById(id);
        if (!group) return;
        group.setAttribute('class', `sch-node ${info.state}`);
        const statusEl = group.querySelector('.sch-status');
        if (statusEl) statusEl.textContent = info.text;
      });

      const headlineEl = document.getElementById('tel-headline');
      const detailEl = document.getElementById('tel-detail');
      if (headlineEl) headlineEl.textContent = data.headline;
      if (detailEl) detailEl.textContent = data.detail;

      setVal('tel-cctv', data.telemetry.cctv.text, data.telemetry.cctv.tone);
      setVal('tel-cctv-note', data.telemetry.cctv.note, '');
      setVal('tel-auto', data.telemetry.auto.text, data.telemetry.auto.tone);
      setVal('tel-auto-note', data.telemetry.auto.note, '');
      setVal('tel-wan', data.telemetry.wan.text, data.telemetry.wan.tone);
      setVal('tel-wan-note', data.telemetry.wan.note, '');
      setVal('tel-remote', data.telemetry.remote.text, data.telemetry.remote.tone);
      setVal('tel-remote-note', data.telemetry.remote.note, '');
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => applyScenario(btn.dataset.scenario));
    });
  }

  /* ========================================================================
     4. Zero-Trust VLAN Blueprint Inspector
     ======================================================================== */
  function initVlanInspector() {
    const buttons = [...document.querySelectorAll('[data-vlan]')];
    if (!buttons.length) return;

    const zones = {
      vlan10: {
        badge: 'SUBNET 10.10.10.0/24 // TRUSTED',
        title: 'VLAN 10 · Trusted Household',
        rationale: 'Reserved strictly for family phones, laptops, and personal workstations. Devices in this zone can initiate encrypted sessions down into the NVR and local automation controller for viewing and control, while compromised IoT or guest hardware can never initiate traffic back into personal computers.',
        hardware: ['Personal Phones', 'Workstations & Laptops', 'Encrypted Home NAS'],
        posture: 'High Trust · Initiator Only',
        wan: 'Allowed via local DNS telemetry filter (DoH/DoT enforced).',
        rule: 'Allow established/related replies only; outbound access permitted to VLAN 20 & VLAN 30 management ports.'
      },
      vlan20: {
        badge: 'SUBNET 10.10.20.0/24 // AUTOMATION & IOT',
        title: 'VLAN 20 · Smart Home & IoT',
        rationale: 'Houses lighting bridges, thermostats, shading controllers, smart appliances, and media boxes. Local automation hubs talk cleanly within this segment, while outbound cloud access is restricted per device and blocked from sniffing or reaching personal files in VLAN 10.',
        hardware: ['Wall Keypads & Dimmers', 'HVAC & Shading Hubs', 'Perimeter Sensors', 'Smart Locks'],
        posture: 'Segmented · Least Privilege',
        wan: 'Selective allow-list only; vendor telemetry domains sinkholed locally.',
        rule: 'Drop all new connections to VLAN 10, VLAN 30, and VLAN 40; allow responses back to established requests.'
      },
      vlan30: {
        badge: 'SUBNET 10.10.30.0/24 // AIR-GAPPED VAULT',
        title: 'VLAN 30 · CCTV & NVR Vault',
        rationale: 'Every exterior and interior PoE camera and the mirrored RAID-1 NVR sit inside a fully air-gapped VLAN with zero outbound internet access. Cameras cannot phone home, receive unsolicited firmware updates, or stream video outside your walls. Local NTP keeps timestamps accurate offline.',
        hardware: ['4K PoE Turret Cameras', 'RAID-1 Local NVR', 'Dedicated PoE+ Switch Ports'],
        posture: 'Maximum Isolation · Offline Vault',
        wan: 'DENY ALL outbound and inbound internet traffic.',
        rule: 'Allow RTSP/ONVIF only between cameras and NVR inside VLAN 30; viewing allowed solely from VLAN 10 & WG-0.'
      },
      vlan40: {
        badge: 'SUBNET 10.10.40.0/24 // CLIENT ISOLATED',
        title: 'VLAN 40 · Guest Network',
        rationale: 'Gives visitors, contractors, and delivery personnel fast internet without granting visibility into your cameras, smart locks, printers, or local computers. Client-to-client isolation also prevents guest laptops from probing one another.',
        hardware: ['Visitor Phones', 'Contractor Tablets', 'Temporary Smart Displays'],
        posture: 'Untrusted · Internet Only',
        wan: 'Allowed with optional bandwidth cap and DNS filtering.',
        rule: 'Client isolation enabled; DROP ALL traffic to RFC1918 private subnets (VLAN 10, 20, 30).'
      },
      wg0: {
        badge: 'TUNNEL 10.10.99.0/24 // ZERO-PORT VPN',
        title: 'WG-0 · Remote Config Tunnel',
        rationale: 'Replaces insecure port-forwarding and third-party cloud relays with modern, quiet WireGuard cryptography. Owner devices reach the NVR directly from anywhere; the technician maintenance peer stays disabled until you flip the permission switch for scheduled remote configuration.',
        hardware: ['Owner Mobile Peers', 'Owner Laptop Peer', 'Gated Dispatch Support Peer'],
        posture: 'Key-Authenticated · Stealth Endpoint',
        wan: 'No open TCP ports; drops all unauthenticated UDP packets silently.',
        rule: 'Owner keys access NVR & automation UI; support peer restricted to maintenance window & fully logged.'
      }
    };

    const badgeEl = document.getElementById('vlan-badge');
    const titleEl = document.getElementById('vlan-title');
    const rationaleEl = document.getElementById('vlan-rationale');
    const hardwareEl = document.getElementById('vlan-hardware');
    const postureEl = document.getElementById('vlan-posture');
    const wanEl = document.getElementById('vlan-wan');
    const ruleEl = document.getElementById('vlan-rule');

    const applyVlan = (key) => {
      const zone = zones[key];
      if (!zone) return;

      buttons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.vlan === key));
      });

      if (badgeEl) badgeEl.textContent = zone.badge;
      if (titleEl) titleEl.textContent = zone.title;
      if (rationaleEl) rationaleEl.textContent = zone.rationale;
      if (postureEl) postureEl.textContent = zone.posture;
      if (wanEl) wanEl.textContent = zone.wan;
      if (ruleEl) ruleEl.textContent = zone.rule;

      if (hardwareEl) {
        hardwareEl.replaceChildren(
          ...zone.hardware.map((item) => {
            const li = document.createElement('li');
            li.className = 'vlan-chip';
            li.textContent = item;
            return li;
          })
        );
      }
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => applyVlan(btn.dataset.vlan));
    });
  }

  /* ========================================================================
     5. FAQ Accordion Expand/Collapse All (Invoker Commands + Fallback)
     ======================================================================== */
  function initAccordionControls() {
    const accordion = document.getElementById('faq-accordion');
    const toggleBtn = document.getElementById('faq-toggle-all');
    if (!accordion || !toggleBtn) return;

    const runToggleAll = () => {
      const expand = toggleBtn.getAttribute('aria-expanded') !== 'true';
      for (const details of accordion.querySelectorAll(':scope > details')) {
        details.open = expand;
      }
    };

    if (Object.hasOwn(HTMLButtonElement.prototype, 'commandForElement')) {
      document.addEventListener(
        'command',
        (event) => {
          if (event.command !== '--toggle-all' || event.target !== accordion) return;
          runToggleAll();
        },
        { capture: true }
      );
    } else {
      toggleBtn.addEventListener('click', runToggleAll);
    }

    // Keep toggle button state synced when items open or close individually
    document.addEventListener(
      'toggle',
      (event) => {
        if (!event.target.matches('#faq-accordion > details')) return;
        const items = [...accordion.querySelectorAll(':scope > details')];
        toggleBtn.setAttribute('aria-expanded', String(items.every((d) => d.open)));
      },
      { capture: true }
    );
  }

  /* ========================================================================
     6. Live Architecture Brief, Accessible Validation & Confirmation Dialog
     ======================================================================== */
  function initConsultationForm() {
    const form = document.getElementById('assessment-form');
    const dialog = document.getElementById('consultation-dialog');
    if (!form || !dialog) return;

    // Live Preliminary Architecture Brief
    const briefHeading = document.getElementById('brief-heading');
    const briefHardware = document.getElementById('brief-hardware');
    const briefVlan = document.getElementById('brief-vlan');
    const briefRedundancy = document.getElementById('brief-redundancy');
    const briefRemote = document.getElementById('brief-remote');
    const briefCount = document.getElementById('brief-count');

    const getFormSelection = () => {
      const propertyType = form.querySelector('input[name="property_type"]:checked')?.value || 'Single-Family Home';
      const scale = form.querySelector('input[name="system_scale"]:checked')?.value || 'Standard';
      const capabilities = [...form.querySelectorAll('input[name="capabilities"]:checked')].map((el) => el.value);
      return { propertyType, scale, capabilities };
    };

    const updateBrief = () => {
      const { propertyType, scale, capabilities } = getFormSelection();
      const has = (name) => capabilities.some((c) => c.toLowerCase().includes(name));

      if (briefHeading) briefHeading.textContent = `${scale} · ${propertyType}`;

      const hwParts = ['Dual-WAN gateway & managed PoE+ core'];
      if (has('cctv')) {
        const camRange = scale === 'Compact' ? '4-camera' : scale === 'Comprehensive' ? '12–24 camera' : '8-camera';
        hwParts.push(`${camRange} RAID-1 local NVR`);
      }
      if (has('automation')) {
        hwParts.push(scale === 'Comprehensive' ? 'redundant local automation controllers & flush keypads' : 'local automation hub & tactile wall controls');
      }
      if (briefHardware) briefHardware.textContent = `${hwParts.join(', ')}.`;

      if (briefVlan) {
        if (has('privacy')) {
          briefVlan.textContent = '4-Zone Zero-Trust layout (Trusted VLAN 10, IoT VLAN 20, air-gapped CCTV VLAN 30, Guest VLAN 40) with local DNS telemetry filtering.';
        } else {
          briefVlan.textContent = 'Baseline segmentation separating household traffic from cameras and smart hardware (full DNS filtering optional).';
        }
      }

      if (briefRedundancy) {
        if (has('redundancy')) {
          const upsSpec = scale === 'Compact'
            ? '1000VA pure sine-wave UPS (~45–60 min runtime)'
            : scale === 'Comprehensive'
              ? 'LiFePO4 rackmount battery bank (4–8+ hr runtime) + generator sync'
              : '1500VA pure sine-wave rackmount UPS (~60–90 min runtime)';
          briefRedundancy.textContent = `Fiber primary + automatic 5G/SAT failover with ${upsSpec}.`;
        } else {
          briefRedundancy.textContent = 'Single WAN with standard surge protection (UPS & failover strongly recommended for continuous CCTV).';
        }
      }

      if (briefRemote) {
        if (has('remote')) {
          briefRemote.textContent = 'Zero-port WireGuard VPN tunnel with client-gated support window, one-tap kill switch, and full edit audit log.';
        } else {
          briefRemote.textContent = 'Local-only on-premise administration; owner-only encrypted remote viewing optional.';
        }
      }

      if (briefCount) {
        briefCount.textContent = `${capabilities.length} of 5 core disciplines selected`;
      }
    };

    form.addEventListener('change', updateBrief);
    updateBrief();

    // Accessible Error Announcement (sync aria-invalid + data-error + live region)
    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.classList.add('visually-hidden');
    document.body.append(announcer);

    let announceTimer;
    let announcedField;

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      return copy.textContent.replace(/\s+/g, ' ').trim();
    };

    const announceError = (el) => {
      const error = el.dataset.error ? document.getElementById(el.dataset.error) : null;
      if (!error) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 500);
    };

    const flagged = new WeakSet();
    const announced = new WeakSet();
    const dirtyState = new WeakMap();
    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');

    const syncAria = (el, announce = false, forceFallback = false) => {
      if (!el.matches?.('input, select, textarea')) return;
      if (el.id === 'company-website') return;

      const invalid = forceFallback
        ? !el.validity.valid
        : supportsUserInvalid
          ? el.matches(':user-invalid') || el.classList.contains('user-invalid-fallback')
          : el.classList.contains('user-invalid-fallback');

      if (invalid) {
        if (forceFallback) el.classList.add('user-invalid-fallback');
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.classList.remove('user-invalid-fallback');
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
      }
    };

    // Start every control at aria-invalid="false" so AT doesn't announce empty required fields early
    form.querySelectorAll('input, select, textarea').forEach((el) => syncAria(el));

    form.addEventListener(
      'blur',
      (e) => {
        const el = e.target;
        if (!el.matches?.('input, select, textarea')) return;
        const st = dirtyState.get(el) || { interacted: false, blurred: false };
        st.blurred = true;
        dirtyState.set(el, st);
        syncAria(el, true, !supportsUserInvalid && st.interacted && !el.validity.valid);
      },
      true
    );

    form.addEventListener('input', (e) => {
      const el = e.target;
      if (!el.matches?.('input, select, textarea')) return;
      const st = dirtyState.get(el) || { interacted: false, blurred: false };
      st.interacted = true;
      dirtyState.set(el, st);

      if (el.validity.valid) {
        el.classList.remove('user-invalid-fallback');
        syncAria(el, false, false);
      } else if (el.classList.contains('user-invalid-fallback') || st.blurred) {
        syncAria(el, false, !supportsUserInvalid);
      }
    });

    form.addEventListener(
      'change',
      (e) => {
        const el = e.target;
        if (el.matches?.('input, select, textarea')) {
          syncAria(el, true, false);
        }
      },
      true
    );

    form.addEventListener(
      'invalid',
      (e) => {
        announced.add(e.target);
        syncAria(e.target, false, true);
      },
      true
    );

    form.addEventListener('reset', () => {
      setTimeout(() => {
        [...form.elements].forEach((el) => {
          dirtyState.delete(el);
          el.classList.remove('user-invalid-fallback');
          syncAria(el, false, false);
        });
        updateBrief();
      });
    });

    // Confirmation dialog controls & Safari closedby="any" fallback
    const summaryEl = document.getElementById('dialog-summary');
    const copyBtn = document.getElementById('copy-brief-btn');
    const copyStatus = document.getElementById('copy-status');
    let latestBriefText = '';

    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
      if (copyStatus) copyStatus.textContent = '';
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(latestBriefText);
          } else {
            const ta = document.createElement('textarea');
            ta.value = latestBriefText;
            ta.className = 'visually-hidden';
            document.body.append(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
          }
          if (copyStatus) copyStatus.textContent = 'Brief copied to clipboard.';
        } catch {
          if (copyStatus) copyStatus.textContent = 'Select and copy the summary text above.';
        }
      });
    }

    // Submit handler
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      // Honeypot check
      const hp = document.getElementById('company-website');
      if (hp && hp.value.trim() !== '') return;

      if (!form.checkValidity()) {
        const firstInvalid = form.querySelector(':invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const { propertyType, scale, capabilities } = getFormSelection();
      const fullName = document.getElementById('full-name')?.value.trim() || '';
      const email = document.getElementById('email-address')?.value.trim() || '';
      const phone = document.getElementById('phone-number')?.value.trim() || 'Not provided';
      const notes = document.getElementById('project-notes')?.value.trim() || 'None provided';

      latestBriefText = [
        'DISPATCH SECURITY AND AUTOMATION — ASSESSMENT BRIEF',
        '---------------------------------------------------',
        `Client:        ${fullName}`,
        `Email:         ${email}`,
        `Phone:         ${phone}`,
        `Property:      ${propertyType}`,
        `System Scale:  ${scale}`,
        `Capabilities:  ${capabilities.length ? capabilities.join(', ') : 'Consultation only'}`,
        '',
        `Core Hardware: ${briefHardware?.textContent || ''}`,
        `VLAN Plan:     ${briefVlan?.textContent || ''}`,
        `Redundancy:    ${briefRedundancy?.textContent || ''}`,
        `Remote Config: ${briefRemote?.textContent || ''}`,
        '',
        `Project Notes: ${notes}`
      ].join('\n');

      if (summaryEl) summaryEl.textContent = latestBriefText;
      if (copyStatus) copyStatus.textContent = '';

      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    });
  }

  /* Initialize all modules cleanly */
  initNavbar();
  initTabs();
  initFailoverSimulator();
  initVlanInspector();
  initAccordionControls();
  initConsultationForm();
})();
