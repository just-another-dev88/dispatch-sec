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
     3. Outage Protection Simulator (Plain Language)
     ======================================================================== */
  function initOutageSimulator() {
    const buttons = [...document.querySelectorAll('[data-scenario]')];
    if (!buttons.length) return;

    const scenarios = {
      normal: {
        headline: 'Normal Day — Everything runs quietly and privately inside your property.',
        detail: 'Cameras record directly to locked on-site storage, lights and locks work locally without waiting on outside servers, and your internet traffic stays separated and protected from trackers.',
        paths: {
          'path-grid-battery': 'is-active',
          'path-battery-hub': 'is-active',
          'path-main-hub': 'is-active',
          'path-backup-hub': '',
          'path-hub-cam': 'is-active',
          'path-hub-smart': 'is-active',
          'path-hub-phone': 'is-active'
        },
        nodes: {
          'node-power': { state: 'is-ok', text: 'On & steady' },
          'node-main': { state: 'is-ok', text: 'Connected' },
          'node-backup': { state: 'is-ok', text: 'Cellular or Satellite · Ready' },
          'node-battery': { state: 'is-ok', text: 'Fully charged' },
          'node-hub': { state: 'is-ok', text: 'Protected & running' },
          'node-cam': { state: 'is-ok', text: 'Recording privately' },
          'node-smart': { state: 'is-ok', text: 'Responding instantly' },
          'node-phone': { state: 'is-ok', text: 'Encrypted · You hold the off switch' }
        },
        summary: {
          cctv: { text: 'Active on-site', tone: '', note: 'Video stays on your property with duplicate drive protection.' },
          auto: { text: 'Working normally', tone: '', note: 'All wall switches, schedules, and doors respond right away.' },
          power: { text: 'Main power & internet', tone: '', note: 'Battery fully charged; backup internet standing by.' },
          remote: { text: 'Ready when you are', tone: '', note: 'Private phone viewing works anytime; remote help stays off until enabled.' }
        }
      },
      'internet-out': {
        headline: 'Internet Goes Out — Backup internet takes over within seconds.',
        detail: 'When your main street line drops, the Dispatch Private Hub switches automatically to cellular or satellite backup. Cameras never stop recording, smart switches keep responding inside the building, and mobile alerts stay online.',
        paths: {
          'path-grid-battery': 'is-active',
          'path-battery-hub': 'is-active',
          'path-main-hub': 'is-offline',
          'path-backup-hub': 'is-backup',
          'path-hub-cam': 'is-active',
          'path-hub-smart': 'is-active',
          'path-hub-phone': 'is-backup'
        },
        nodes: {
          'node-power': { state: 'is-ok', text: 'On & steady' },
          'node-main': { state: 'is-down', text: 'Outage detected' },
          'node-backup': { state: 'is-warn', text: 'Backup online · Active' },
          'node-battery': { state: 'is-ok', text: 'Fully charged' },
          'node-hub': { state: 'is-warn', text: 'Switched to backup line' },
          'node-cam': { state: 'is-ok', text: 'Recording · Zero gap' },
          'node-smart': { state: 'is-ok', text: 'Responding instantly' },
          'node-phone': { state: 'is-warn', text: 'Connected via backup' }
        },
        summary: {
          cctv: { text: 'Recording non-stop', tone: '', note: 'Cameras never depend on outside internet to save video.' },
          auto: { text: 'Working normally', tone: '', note: 'Lights, climate, and locks continue working locally.' },
          power: { text: 'Backup internet live', tone: 'is-warn', note: 'Main line is down; backup connection carries alerts seamlessly.' },
          remote: { text: 'Reachable via backup', tone: 'is-warn', note: 'Your phone reconnects automatically without any setup.' }
        }
      },
      'power-out': {
        headline: 'Power Outage — Battery backup keeps your core protection running.',
        detail: 'When utility electricity goes dark, battery backup takes over instantly with no restart. Security cameras, your on-site recorder, essential lighting and locks, and backup internet stay powered so there is no blind spot.',
        paths: {
          'path-grid-battery': 'is-offline',
          'path-battery-hub': 'is-backup',
          'path-main-hub': 'is-offline',
          'path-backup-hub': 'is-backup',
          'path-hub-cam': 'is-active',
          'path-hub-smart': 'is-active',
          'path-hub-phone': 'is-backup'
        },
        nodes: {
          'node-power': { state: 'is-down', text: 'Electricity out' },
          'node-main': { state: 'is-down', text: 'Neighborhood line out' },
          'node-backup': { state: 'is-warn', text: 'Battery-powered · Active' },
          'node-battery': { state: 'is-warn', text: 'Running on battery (~72 min)' },
          'node-hub': { state: 'is-warn', text: 'Battery + backup active' },
          'node-cam': { state: 'is-ok', text: 'Recording · Protected' },
          'node-smart': { state: 'is-ok', text: 'Essential controls live' },
          'node-phone': { state: 'is-warn', text: 'Essential alerts active' }
        },
        summary: {
          cctv: { text: 'Protected on battery', tone: '', note: 'Cameras keep capturing smoothly without rebooting.' },
          auto: { text: 'Essential mode active', tone: 'is-warn', note: 'Entry locks, sensors, and safety lighting stay prioritized.' },
          power: { text: 'Battery + backup line', tone: 'is-warn', note: 'Roughly 72 minutes typical (expandable to 8+ hours or generator).' },
          remote: { text: 'Alerts stay online', tone: 'is-warn', note: 'Important clips and status checks remain reachable on your phone.' }
        }
      },
      'cloud-out': {
        headline: 'Cloud Service Outage — No disruption inside your Dispatch property.',
        detail: 'When outside app providers suffer outages, ordinary cloud cameras and smart switches can stop working. Dispatch systems keep recording, switching, and connecting directly to your phone because no outside company sits in the middle.',
        paths: {
          'path-grid-battery': 'is-active',
          'path-battery-hub': 'is-active',
          'path-main-hub': 'is-active',
          'path-backup-hub': '',
          'path-hub-cam': 'is-active',
          'path-hub-smart': 'is-active',
          'path-hub-phone': 'is-active'
        },
        nodes: {
          'node-power': { state: 'is-ok', text: 'On & steady' },
          'node-main': { state: 'is-ok', text: 'Connected' },
          'node-backup': { state: 'is-ok', text: 'Cellular or Satellite · Ready' },
          'node-battery': { state: 'is-ok', text: 'Fully charged' },
          'node-hub': { state: 'is-ok', text: 'Self-contained & safe' },
          'node-cam': { state: 'is-ok', text: 'Recording privately' },
          'node-smart': { state: 'is-ok', text: 'Working normally' },
          'node-phone': { state: 'is-ok', text: 'Direct phone link active' }
        },
        summary: {
          cctv: { text: 'Completely unaffected', tone: '', note: 'No outside server needed to record or review footage.' },
          auto: { text: 'Completely unaffected', tone: '', note: 'Schedules and wall switches run right inside your building.' },
          power: { text: 'Main power & internet', tone: '', note: 'Outside trackers and unneeded data sharing stay blocked.' },
          remote: { text: 'Direct link working', tone: '', note: 'Your phone talks directly to your property without middlemen.' }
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

      setVal('tel-cctv', data.summary.cctv.text, data.summary.cctv.tone);
      setVal('tel-cctv-note', data.summary.cctv.note, '');
      setVal('tel-auto', data.summary.auto.text, data.summary.auto.tone);
      setVal('tel-auto-note', data.summary.auto.note, '');
      setVal('tel-power', data.summary.power.text, data.summary.power.tone);
      setVal('tel-power-note', data.summary.power.note, '');
      setVal('tel-remote', data.summary.remote.text, data.summary.remote.tone);
      setVal('tel-remote-note', data.summary.remote.note, '');
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => applyScenario(btn.dataset.scenario));
    });
  }

  /* ========================================================================
     4. Traffic Privacy Explorer (Plain Language)
     ======================================================================== */
  function initTrafficPrivacyExplorer() {
    const buttons = [...document.querySelectorAll('[data-privacy]')];
    if (!buttons.length) return;

    const lanes = {
      cameras: {
        kicker: 'Stays strictly inside your property',
        title: 'Camera Footage',
        rationale: 'Think of your security cameras as living in a sealed room with a private hallway straight to your recorder. Even when you are connected to the internet, your cameras are blocked from sending video or activity reports to outside companies or unknown servers. Only you—and people you explicitly approve—can view clips directly from your phone.',
        examples: ['Home & Office Cameras', 'Entrance & Perimeter Video', 'On-Site Storage Unit'],
        goes: 'Straight from your cameras to your locked on-site recorder, and directly to your phone when you check in.',
        blocks: 'No outside cloud uploads, no strangers scanning for open cameras, and no hidden manufacturer data sharing.',
        why: 'Your private routines, family moments, staff movements, and customer spaces never leave your control.'
      },
      devices: {
        kicker: 'Protected lane for work and personal files',
        title: 'Personal & Business Devices',
        rationale: 'Your everyday phones, work laptops, accounting computers, and checkout terminals sit in their own trusted private lane. They can reach everything they need—including your cameras and controls—while smart appliances, guest phones, and outside visitors cannot reach back in to snoop or spread trouble.',
        examples: ['Personal Phones & Laptops', 'Office Computers', 'Point-of-Sale & Shared Drives'],
        goes: 'Directly to the websites and services you choose, with hidden trackers quietly stripped away along the way.',
        blocks: 'Outside ads, background tracking requests, and unwanted connections from smart gadgets or guest Wi-Fi.',
        why: 'Confidential documents, banking, customer records, and family photos stay shielded from riskier devices on the same property.'
      },
      smart: {
        kicker: 'Isolated lane for everyday appliances',
        title: 'Smart Controls & Appliances',
        rationale: 'Smart TVs, thermostats, lighting hubs, and appliances are convenient, yet many quietly collect usage habits behind the scenes. We place them in their own separate lane so they keep working reliably inside your home or building without ever gaining visibility into your computers or camera recordings.',
        examples: ['Wall Switches & Lights', 'Thermostats & Shades', 'Smart Locks & TVs'],
        goes: 'Between your controls and the main local hub inside your building, plus only the essential updates they truly need.',
        blocks: 'Unnecessary background tracking and any attempt to reach personal laptops, business files, or security footage.',
        why: 'Even if a single gadget becomes outdated or compromised, the rest of your property stays completely unaffected.'
      },
      guests: {
        kicker: 'Fast Wi-Fi kept completely separate',
        title: 'Guests & Visitors',
        rationale: 'Family visitors, clients, contractors, and delivery crews get reliable internet access through a separate doorway that never touches your private network. Visitors cannot see your cameras, office printers, smart locks, or computers—and one guest device cannot even see another guest device.',
        examples: ['Visitor Phones', 'Client & Contractor Tablets', 'Lobby or Waiting-Room Wi-Fi'],
        goes: 'Straight out to the internet for everyday browsing, with optional speed limits to keep business or home bandwidth smooth.',
        blocks: 'All visibility into cameras, smart controls, shared files, printers, and every other visitor’s device.',
        why: 'You can welcome guests freely without ever worrying about what is running on their phones or laptops.'
      },
      remote: {
        kicker: 'You hold the key and the off switch',
        title: 'Remote Support & Updates',
        rationale: 'Instead of leaving a permanent open door into your building, remote configuration uses a private, encrypted pathway tailored specifically to your property. You can check in from your own phone anytime, while technician access stays switched off until you decide you want help—and ends the moment you flip it back off.',
        examples: ['Owner Mobile Viewing', 'Owner Travel Laptop', 'On-Demand Dispatch Support'],
        goes: 'Directly between approved devices and your property—never routed through third-party ad or relay networks.',
        blocks: 'Uninvited visitors, constant background monitoring, and any unapproved changes to your settings.',
        why: 'You get quick, convenient remote updates and peace of mind while keeping final authority over who enters your system.'
      }
    };

    const kickerEl = document.getElementById('privacy-kicker');
    const titleEl = document.getElementById('privacy-title');
    const rationaleEl = document.getElementById('privacy-rationale');
    const examplesEl = document.getElementById('privacy-examples');
    const goesEl = document.getElementById('privacy-goes');
    const blocksEl = document.getElementById('privacy-blocks');
    const whyEl = document.getElementById('privacy-why');

    const applyLane = (key) => {
      const lane = lanes[key];
      if (!lane) return;

      buttons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.privacy === key));
      });

      if (kickerEl) kickerEl.textContent = lane.kicker;
      if (titleEl) titleEl.textContent = lane.title;
      if (rationaleEl) rationaleEl.textContent = lane.rationale;
      if (goesEl) goesEl.textContent = lane.goes;
      if (blocksEl) blocksEl.textContent = lane.blocks;
      if (whyEl) whyEl.textContent = lane.why;

      if (examplesEl) {
        examplesEl.replaceChildren(
          ...lane.examples.map((item) => {
            const li = document.createElement('li');
            li.className = 'privacy-chip';
            li.textContent = item;
            return li;
          })
        );
      }
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => applyLane(btn.dataset.privacy));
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
     6. Live Recommended Setup, Accessible Validation & Confirmation Dialog
     ======================================================================== */
  function initConsultationForm() {
    const form = document.getElementById('assessment-form');
    const dialog = document.getElementById('consultation-dialog');
    if (!form || !dialog) return;

    const briefHeading = document.getElementById('brief-heading');
    const briefEquipment = document.getElementById('brief-equipment');
    const briefPrivacy = document.getElementById('brief-privacy');
    const briefOutage = document.getElementById('brief-outage');
    const briefRemote = document.getElementById('brief-remote');
    const briefCount = document.getElementById('brief-count');

    const getFormSelection = () => {
      const propertyType = form.querySelector('input[name="property_type"]:checked')?.value || 'Home / Residence';
      const scale = form.querySelector('input[name="system_scale"]:checked')?.value || 'Standard';
      const capabilities = [...form.querySelectorAll('input[name="capabilities"]:checked')].map((el) => el.value);
      return { propertyType, scale, capabilities };
    };

    const updateBrief = () => {
      const { propertyType, scale, capabilities } = getFormSelection();
      const has = (name) => capabilities.some((c) => c.toLowerCase().includes(name));

      if (briefHeading) briefHeading.textContent = `${scale} · ${propertyType}`;

      const parts = ['Private central hub'];
      if (has('cctv')) {
        const camRange = scale === 'Essential'
          ? '4 security cameras with locked local storage'
          : scale === 'Comprehensive'
            ? '12–24 security cameras with expanded duplicate-drive storage'
            : '8 security cameras with locked duplicate-drive storage';
        parts.push(camRange);
      }
      if (has('automation')) {
        parts.push(scale === 'Comprehensive'
          ? 'full-building lighting, climate, and lock controls'
          : 'local lighting and lock controls');
      }
      if (briefEquipment) {
        const joined = parts.length > 1
          ? `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`
          : parts[0];
        briefEquipment.textContent = `${joined}.`;
      }

      if (briefPrivacy) {
        if (has('traffic privacy')) {
          briefPrivacy.textContent = 'Separate private lanes for cameras, personal/work devices, smart gadgets, and guests—with outside tracking blocked.';
        } else {
          briefPrivacy.textContent = 'Basic separation between everyday Wi-Fi and security equipment (full tracker blocking optional).';
        }
      }

      if (briefOutage) {
        if (has('redundancy')) {
          const runtime = scale === 'Essential'
            ? 'battery backup (~45–60 min runtime)'
            : scale === 'Comprehensive'
              ? 'expanded battery bank (4–8+ hr runtime) with optional generator link'
              : 'battery backup (~60–90 min runtime)';
          briefOutage.textContent = `Main internet paired with automatic backup internet and ${runtime}.`;
        } else {
          briefOutage.textContent = 'Standard single internet line with surge protection (battery backup recommended for continuous recording).';
        }
      }

      if (briefRemote) {
        if (has('remote')) {
          briefRemote.textContent = 'Encrypted remote updates enabled only when you switch access on, with a full record of changes.';
        } else {
          briefRemote.textContent = 'On-site management only; optional direct phone viewing can be added anytime.';
        }
      }

      if (briefCount) {
        briefCount.textContent = `${capabilities.length} of 5 services selected`;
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
          if (copyStatus) copyStatus.textContent = 'Summary copied to clipboard.';
        } catch {
          if (copyStatus) copyStatus.textContent = 'Select and copy the summary text above.';
        }
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();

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
        'DISPATCH SECURITY AND AUTOMATION — CONSULTATION SUMMARY',
        '-------------------------------------------------------',
        `Name:              ${fullName}`,
        `Email:             ${email}`,
        `Phone:             ${phone}`,
        `Property Type:     ${propertyType}`,
        `Coverage Size:     ${scale}`,
        `Services:          ${capabilities.length ? capabilities.join(', ') : 'General consultation'}`,
        '',
        `Equipment:         ${briefEquipment?.textContent || ''}`,
        `Traffic Privacy:   ${briefPrivacy?.textContent || ''}`,
        `Outage Protection: ${briefOutage?.textContent || ''}`,
        `Remote Support:    ${briefRemote?.textContent || ''}`,
        '',
        `Project Notes:     ${notes}`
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

  initNavbar();
  initTabs();
  initOutageSimulator();
  initTrafficPrivacyExplorer();
  initAccordionControls();
  initConsultationForm();
})();
