(() => {
  'use strict';

  /* ========================================================================
     1. Responsive Popover Navbar + Fixed Scroll-Spy (aria-current="location")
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

    const syncExpanded = (open) => {
      menuBtn.setAttribute('aria-expanded', String(Boolean(open)));
    };

    const closeMenu = () => {
      if (!isMenuOpen()) return;
      if (hasNativePopover && menu.hasAttribute('popover')) {
        try {
          menu.hidePopover();
        } catch {
          menu.classList.remove(':popover-open');
          syncExpanded(false);
        }
      } else {
        menu.classList.remove(':popover-open');
        syncExpanded(false);
      }
    };

    const openMenu = () => {
      if (hasNativePopover && menu.hasAttribute('popover')) {
        try {
          menu.showPopover();
        } catch {
          menu.classList.add(':popover-open');
          syncExpanded(true);
        }
      } else {
        menu.classList.add(':popover-open');
        syncExpanded(true);
      }
    };

    if (hasNativePopover) {
      menu.addEventListener('toggle', (e) => {
        syncExpanded(e.newState === 'open');
      });
    } else {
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
        syncExpanded(false);
      } else {
        header.classList.remove('is-wide');
        menu.setAttribute('popover', 'auto');
        if (wasOpen) openMenu();
        else syncExpanded(false);
      }

      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    };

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

    // Only re-measure on font readiness if user hasn't opened mobile menu
    document.fonts?.ready?.then(() => {
      if (!isMenuOpen()) updateLayout(true);
    });
    updateLayout(true);

    // Fixed Scroll-Spy tracking all main sections and clearing stale highlights
    const sectionLinks = [...menu.querySelectorAll('a[href^="#"]:not(.nav-cta)')];
    const observedSections = [...document.querySelectorAll('main > section[id]')];
    const activeSet = new Set();

    if ('IntersectionObserver' in window && observedSections.length) {
      const setActive = (id) => {
        for (const link of sectionLinks) {
          if (id && link.getAttribute('href') === `#${id}`) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        }
      };

      const navObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) activeSet.add(entry.target.id);
            else activeSet.delete(entry.target.id);
          }

          if (!activeSet.size) {
            setActive('');
            return;
          }

          // Pick the intersecting section whose live top edge is closest to the viewport band
          const current = [...activeSet]
            .sort((a, b) => {
              const topA = document.getElementById(a)?.getBoundingClientRect().top ?? Infinity;
              const topB = document.getElementById(b)?.getBoundingClientRect().top ?? Infinity;
              return Math.abs(topA) - Math.abs(topB);
            })[0];

          const hasNavLink = sectionLinks.some((a) => a.getAttribute('href') === `#${current}`);
          setActive(hasNavLink ? current : '');
        },
        { rootMargin: '-20% 0px -75% 0px', threshold: 0 }
      );
      observedSections.forEach((section) => navObserver.observe(section));
    }
  }

  /* ========================================================================
     2. Unified Interactive Traffic Privacy 5-Lane Explorer
     ======================================================================== */
  function initTrafficPrivacyExplorer() {
    const buttons = [...document.querySelectorAll('.lane-box[data-privacy]')];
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
        examples: ['Personal Phones & Laptops', 'Office Computers', 'Checkout & Shared Drives'],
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
        const isActive = btn.dataset.privacy === key;
        btn.setAttribute('aria-pressed', String(isActive));
        const glyphEl = btn.querySelector('.lane-box-glyph');
        const textEl = btn.querySelector('.lane-state-text');
        if (glyphEl) glyphEl.textContent = isActive ? '●' : '⊘';
        if (textEl) textEl.textContent = isActive ? 'Viewing now' : 'Separated';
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
     3. Responsive Outage Protection Flow Simulator (Inline SVG Icons)
     ======================================================================== */
  function createStatusIcon(kind) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'status-svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    if (kind === 'ok') {
      const p = document.createElementNS(svgNS, 'path');
      p.setAttribute('d', 'M3 8.5l3.2 3.2L13 4.8');
      p.setAttribute('stroke', 'currentColor');
      p.setAttribute('stroke-width', '2');
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('stroke-linejoin', 'round');
      svg.append(p);
    } else if (kind === 'warn') {
      const p = document.createElementNS(svgNS, 'path');
      p.setAttribute('d', 'M9.2 1.8L3.5 9H8l-1.2 5.2L12.5 7H8l1.2-5.2Z');
      p.setAttribute('stroke', 'currentColor');
      p.setAttribute('stroke-width', '1.6');
      p.setAttribute('stroke-linejoin', 'round');
      svg.append(p);
    } else if (kind === 'down') {
      const p = document.createElementNS(svgNS, 'path');
      p.setAttribute('d', 'M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6');
      p.setAttribute('stroke', 'currentColor');
      p.setAttribute('stroke-width', '2');
      p.setAttribute('stroke-linecap', 'round');
      svg.append(p);
    } else {
      const c = document.createElementNS(svgNS, 'circle');
      c.setAttribute('cx', '8');
      c.setAttribute('cy', '8');
      c.setAttribute('r', '4.8');
      c.setAttribute('stroke', 'currentColor');
      c.setAttribute('stroke-width', '1.8');
      svg.append(c);
    }
    return svg;
  }

  function initOutageSimulator() {
    const buttons = [...document.querySelectorAll('[data-scenario]')];
    if (!buttons.length) return;

    const scenarios = {
      normal: {
        headline: 'Normal Day — Everything runs quietly and privately inside your property.',
        detail: 'Cameras record directly to locked on-site storage, lights and locks work locally without waiting on outside servers, and your internet traffic stays separated and protected from trackers.',
        connLeft: { cls: '', arrowH: '→', arrowV: '↓', icon: '', label: 'Normal' },
        connRight: { cls: '', arrowH: '→', arrowV: '↓', icon: '', label: 'Protected' },
        nodes: {
          'node-power': { state: 'is-ok', icon: 'ok', text: 'On & steady' },
          'node-main': { state: 'is-ok', icon: 'ok', text: 'Connected' },
          'node-backup': { state: 'is-standby', icon: 'standby', text: 'Ready on standby' },
          'node-battery': { state: 'is-ok', icon: 'ok', text: 'Fully charged' },
          'node-hub': { state: 'is-ok', icon: 'ok', text: 'Protected & running' },
          'node-cam': { state: 'is-ok', icon: 'ok', text: 'Recording privately' },
          'node-smart': { state: 'is-ok', icon: 'ok', text: 'Responding instantly' },
          'node-phone': { state: 'is-ok', icon: 'ok', text: 'Ready when you are' }
        },
        summary: {
          cctv: { icon: 'ok', text: 'Active on-site', tone: '', note: 'Video stays on your property with duplicate drive protection.' },
          auto: { icon: 'ok', text: 'Working normally', tone: '', note: 'All wall switches, schedules, and doors respond right away.' },
          power: { icon: 'ok', text: 'Main power & internet', tone: '', note: 'Battery fully charged; backup internet standing by.' },
          remote: { icon: 'ok', text: 'Ready when you are', tone: '', note: 'Private phone viewing works anytime; remote help stays off until enabled.' }
        }
      },
      'internet-out': {
        headline: 'Internet Goes Out — Backup internet takes over within seconds.',
        detail: 'When your main street line drops, the Dispatch Private Hub switches automatically to cellular or satellite backup. Cameras never stop recording, smart switches keep responding inside the building, and mobile alerts stay online.',
        connLeft: { cls: 'is-backup', icon: 'warn', label: 'Switched' },
        connRight: { cls: '', arrowH: '→', arrowV: '↓', icon: '', label: 'Online' },
        nodes: {
          'node-power': { state: 'is-ok', icon: 'ok', text: 'On & steady' },
          'node-main': { state: 'is-down', icon: 'down', text: 'Outage detected' },
          'node-backup': { state: 'is-warn', icon: 'warn', text: 'Backup online & active' },
          'node-battery': { state: 'is-ok', icon: 'ok', text: 'Fully charged' },
          'node-hub': { state: 'is-warn', icon: 'warn', text: 'Switched to backup line' },
          'node-cam': { state: 'is-ok', icon: 'ok', text: 'Recording · Zero gap' },
          'node-smart': { state: 'is-ok', icon: 'ok', text: 'Responding instantly' },
          'node-phone': { state: 'is-warn', icon: 'warn', text: 'Connected via backup' }
        },
        summary: {
          cctv: { icon: 'ok', text: 'Recording non-stop', tone: '', note: 'Cameras never depend on outside internet to save video.' },
          auto: { icon: 'ok', text: 'Working normally', tone: '', note: 'Lights, climate, and locks continue working locally.' },
          power: { icon: 'warn', text: 'Backup internet live', tone: 'is-warn', note: 'Main line is down; backup connection carries alerts seamlessly.' },
          remote: { icon: 'warn', text: 'Reachable via backup', tone: 'is-warn', note: 'Your phone reconnects automatically without any setup.' }
        }
      },
      'power-out': {
        headline: 'Power Outage — Battery backup keeps your core protection running.',
        detail: 'When utility electricity goes dark, battery backup takes over instantly with no restart. Security cameras, your on-site recorder, essential lighting and locks, and backup internet stay powered so there is no blind spot.',
        connLeft: { cls: 'is-backup', icon: 'warn', label: 'Backup only' },
        connRight: { cls: 'is-backup', icon: 'warn', label: 'On battery' },
        nodes: {
          'node-power': { state: 'is-down', icon: 'down', text: 'Electricity out' },
          'node-main': { state: 'is-down', icon: 'down', text: 'Neighborhood line out' },
          'node-backup': { state: 'is-warn', icon: 'warn', text: 'Battery-powered · Active' },
          'node-battery': { state: 'is-warn', icon: 'warn', text: 'Running on battery (~72 min)' },
          'node-hub': { state: 'is-warn', icon: 'warn', text: 'Battery + backup active' },
          'node-cam': { state: 'is-ok', icon: 'ok', text: 'Recording · Protected' },
          'node-smart': { state: 'is-ok', icon: 'ok', text: 'Essential controls live' },
          'node-phone': { state: 'is-warn', icon: 'warn', text: 'Essential alerts active' }
        },
        summary: {
          cctv: { icon: 'ok', text: 'Protected on battery', tone: '', note: 'Cameras keep capturing smoothly without rebooting.' },
          auto: { icon: 'warn', text: 'Essential mode active', tone: 'is-warn', note: 'Entry locks, sensors, and safety lighting stay prioritized.' },
          power: { icon: 'warn', text: 'Battery + backup line', tone: 'is-warn', note: 'Roughly 72 minutes typical (expandable to 8+ hours or generator).' },
          remote: { icon: 'warn', text: 'Alerts stay online', tone: 'is-warn', note: 'Important clips and status checks remain reachable on your phone.' }
        }
      },
      'cloud-out': {
        headline: 'Cloud Service Outage — No disruption inside your Dispatch property.',
        detail: 'When outside app providers suffer outages, ordinary cloud cameras and smart switches can stop working. Dispatch systems keep recording, switching, and connecting directly to your phone because no outside company sits in the middle.',
        connLeft: { cls: '', arrowH: '→', arrowV: '↓', icon: '', label: 'Normal' },
        connRight: { cls: '', arrowH: '→', arrowV: '↓', icon: '', label: 'Local only' },
        nodes: {
          'node-power': { state: 'is-ok', icon: 'ok', text: 'On & steady' },
          'node-main': { state: 'is-ok', icon: 'ok', text: 'Connected' },
          'node-backup': { state: 'is-standby', icon: 'standby', text: 'Ready on standby' },
          'node-battery': { state: 'is-ok', icon: 'ok', text: 'Fully charged' },
          'node-hub': { state: 'is-ok', icon: 'ok', text: 'Self-contained & safe' },
          'node-cam': { state: 'is-ok', icon: 'ok', text: 'Recording privately' },
          'node-smart': { state: 'is-ok', icon: 'ok', text: 'Working normally' },
          'node-phone': { state: 'is-ok', icon: 'ok', text: 'Direct phone link active' }
        },
        summary: {
          cctv: { icon: 'ok', text: 'Completely unaffected', tone: '', note: 'No outside server needed to record or review footage.' },
          auto: { icon: 'ok', text: 'Completely unaffected', tone: '', note: 'Schedules and wall switches run right inside your building.' },
          power: { icon: 'ok', text: 'Main power & internet', tone: '', note: 'Outside trackers and unneeded data sharing stay blocked.' },
          remote: { icon: 'ok', text: 'Direct link working', tone: '', note: 'Your phone talks directly to your property without middlemen.' }
        }
      }
    };

    const setStatusContent = (el, icon, text) => {
      const span = document.createElement('span');
      span.textContent = text;
      el.replaceChildren(createStatusIcon(icon), span);
    };

    const setVal = (id, item) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (item.icon) {
        setStatusContent(el, item.icon, item.text);
      } else {
        el.textContent = item.text;
      }
      el.classList.remove('is-warn', 'is-alert');
      if (item.tone) el.classList.add(item.tone);
    };

    const setConnector = (id, labelId, cfg) => {
      const conn = document.getElementById(id);
      if (!conn || !cfg) return;
      conn.className = cfg.cls ? `flow-connector ${cfg.cls}` : 'flow-connector';

      const lbl = document.createElement('span');
      lbl.className = 'flow-connector-text';
      lbl.id = labelId;
      lbl.textContent = cfg.label;

      if (cfg.icon) {
        conn.replaceChildren(createStatusIcon(cfg.icon), lbl);
      } else {
        const ah = document.createElement('span');
        ah.className = 'flow-arrow-h';
        ah.textContent = cfg.arrowH || '→';
        const av = document.createElement('span');
        av.className = 'flow-arrow-v';
        av.textContent = cfg.arrowV || '↓';
        conn.replaceChildren(ah, av, lbl);
      }
    };

    const applyScenario = (key) => {
      const data = scenarios[key];
      if (!data) return;

      buttons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.scenario === key));
      });

      setConnector('conn-left', 'conn-left-label', data.connLeft);
      setConnector('conn-right', 'conn-right-label', data.connRight);

      Object.entries(data.nodes).forEach(([id, info]) => {
        const node = document.getElementById(id);
        if (!node) return;
        node.className = `flow-node ${info.state}`;
        const statusEl = node.querySelector('.flow-node-status');
        if (statusEl) setStatusContent(statusEl, info.icon, info.text);
      });

      const headlineEl = document.getElementById('tel-headline');
      const detailEl = document.getElementById('tel-detail');
      if (headlineEl) headlineEl.textContent = data.headline;
      if (detailEl) detailEl.textContent = data.detail;

      setVal('tel-cctv', data.summary.cctv);
      setVal('tel-cctv-note', { text: data.summary.cctv.note });
      setVal('tel-auto', data.summary.auto);
      setVal('tel-auto-note', { text: data.summary.auto.note });
      setVal('tel-power', data.summary.power);
      setVal('tel-power-note', { text: data.summary.power.note });
      setVal('tel-remote', data.summary.remote);
      setVal('tel-remote-note', { text: data.summary.remote.note });
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => applyScenario(btn.dataset.scenario));
    });
  }

  /* ========================================================================
     4. FAQ Accordion Expand/Collapse All (Invoker Commands + Fallback)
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
     5. Dynamic Consultation Builder, Hardened Validation & Summary Dialog
     ======================================================================== */
  function initConsultationForm() {
    const form = document.getElementById('assessment-form');
    const dialog = document.getElementById('consultation-dialog');
    if (!form || !dialog) return;

    // Enable custom accessible inline validation and re-enable submit only when JS loads
    // (prevents no-JS GET submission from leaking PII into URL query strings)
    form.noValidate = true;
    const submitBtn = document.getElementById('consultation-submit');
    if (submitBtn) submitBtn.disabled = false;

    const fullNameInput = document.getElementById('full-name');
    const briefHeading = document.getElementById('brief-heading');
    const briefEquipment = document.getElementById('brief-equipment');
    const briefPrivacy = document.getElementById('brief-privacy');
    const briefOutage = document.getElementById('brief-outage');
    const briefRemote = document.getElementById('brief-remote');
    const briefCount = document.getElementById('brief-count');
    const mobileBriefHeading = document.getElementById('mobile-brief-heading');
    const mobileBriefText = document.getElementById('mobile-brief-text');
    const mobileBriefEquipment = document.getElementById('mobile-brief-equipment');
    const mobileBriefPrivacy = document.getElementById('mobile-brief-privacy');
    const mobileBriefOutage = document.getElementById('mobile-brief-outage');
    const mobileBriefRemote = document.getElementById('mobile-brief-remote');

    const setSplitHeading = (el, scale, propertyType) => {
      if (!el) return;
      const scaleEl = el.querySelector('.brief-scale');
      const typeEl = el.querySelector('.brief-type');
      if (scaleEl && typeEl) {
        scaleEl.textContent = scale;
        typeEl.textContent = propertyType;
      } else {
        el.textContent = `${scale} · ${propertyType}`;
      }
    };

    const getFormSelection = () => {
      const propertyType = form.querySelector('input[name="property_type"]:checked')?.value || 'Home / Residence';
      const scale = form.querySelector('input[name="system_scale"]:checked')?.value || 'Standard';
      const capabilities = [...form.querySelectorAll('input[name="capabilities"]:checked')].map((el) => el.value);
      return { propertyType, scale, capabilities };
    };

    const updateBrief = () => {
      const { propertyType, scale, capabilities } = getFormSelection();
      const has = (name) => capabilities.some((c) => c.toLowerCase().includes(name));
      const isCommercial = propertyType === 'Business / Office';
      const isEnterprise = propertyType === 'Enterprise / Multi-Site';
      const isEstate = propertyType === 'Estate / Compound';

      setSplitHeading(briefHeading, scale, propertyType);
      setSplitHeading(mobileBriefHeading, scale, propertyType);

      let equipText;
      if (capabilities.length === 0) {
        equipText = 'Custom walkthrough recommended—select one or more services to preview tailored equipment.';
      } else {
        const parts = [
          isEnterprise
            ? 'Commercial central cabinet with multi-site coordination'
            : isCommercial
              ? 'Locked office equipment cabinet'
              : 'Private central hub'
        ];
        if (has('cctv')) {
          const camLabel = isEnterprise
            ? (scale === 'Essential' ? '12–16 commercial cameras across key entries' : scale === 'Comprehensive' ? '24+ vetted commercial cameras with expanded retention' : '16–24 commercial cameras with locked backup storage')
            : isCommercial
              ? (scale === 'Essential' ? '4–6 storefront & entry cameras' : scale === 'Comprehensive' ? '12–20 commercial cameras covering interior and exterior' : '8–12 office/retail cameras with locked backup storage')
              : (scale === 'Essential' ? '4 security cameras with locked local storage' : scale === 'Comprehensive' ? '12–24 security cameras with expanded duplicate-drive storage' : '8 security cameras with locked duplicate-drive storage');
          parts.push(camLabel);
        }
        if (has('automation')) {
          parts.push(
            isEnterprise || isCommercial
              ? 'after-hours lighting, climate, and badge entry controls'
              : (scale === 'Comprehensive' || isEstate ? 'multi-area lighting, climate, gate, and lock controls' : 'local lighting and lock controls')
          );
        }
        const joined = parts.length === 1
          ? parts[0]
          : parts.length === 2
            ? `${parts[0]} and ${parts[1]}`
            : `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
        equipText = `${joined}.`;
      }

      const privacyText = has('traffic privacy')
        ? (isEnterprise
          ? 'Strict separation between security cameras, corporate workstations, building controls, and visitor Wi-Fi—aligned with your IT team.'
          : isCommercial
            ? 'Separate private lanes for cameras, registers/office computers, smart systems, and customer Wi-Fi—blocking trackers.'
            : 'Separate private lanes for cameras, family devices, smart gadgets, and guests—with outside tracking blocked.')
        : 'Basic separation between everyday Wi-Fi and security equipment (full tracker blocking optional).';

      let outageText;
      if (has('redundancy')) {
        const runtime = isEnterprise || scale === 'Comprehensive'
          ? 'expanded battery bank (4–8+ hr runtime) with optional generator link'
          : scale === 'Essential'
            ? 'battery backup (~45–60 min runtime)'
            : 'battery backup (~60–90 min runtime)';
        outageText = `Main internet paired with automatic backup internet and ${runtime}.`;
      } else {
        outageText = 'Standard internet line with surge protection (battery backup and backup internet available anytime).';
      }

      const remoteText = has('remote')
        ? (isEnterprise
          ? 'Encrypted on-demand support tunnel coordinated with your IT staff, with full activity logs and instant shutoff.'
          : 'Encrypted remote updates enabled only when you switch access on, with a full record of changes.')
        : 'On-site management only; optional direct phone viewing can be added anytime.';

      if (briefEquipment) briefEquipment.textContent = equipText;
      if (briefPrivacy) briefPrivacy.textContent = privacyText;
      if (briefOutage) briefOutage.textContent = outageText;
      if (briefRemote) briefRemote.textContent = remoteText;

      if (mobileBriefEquipment) mobileBriefEquipment.textContent = equipText;
      if (mobileBriefPrivacy) mobileBriefPrivacy.textContent = privacyText;
      if (mobileBriefOutage) mobileBriefOutage.textContent = outageText;
      if (mobileBriefRemote) mobileBriefRemote.textContent = remoteText;

      const countText = `${capabilities.length} of 5 services selected`;
      if (briefCount) briefCount.textContent = countText;
      if (mobileBriefText) mobileBriefText.textContent = `${equipText} ${countText}.`;
    };

    form.addEventListener('change', updateBrief);
    updateBrief();

    // Trim whitespace-only full names before validation
    const enforceNameTrim = () => {
      if (!fullNameInput) return;
      if (fullNameInput.value.length > 0 && fullNameInput.value.trim() === '') {
        fullNameInput.setCustomValidity('Please enter your full name.');
      } else {
        fullNameInput.setCustomValidity('');
      }
    };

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

    const announceText = (text, delay = 350) => {
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announceTimer = setTimeout(() => {
        announcer.textContent = text;
      }, delay);
    };

    const announceError = (el) => {
      const error = el.dataset.error ? document.getElementById(el.dataset.error) : null;
      if (!error) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
      announcedField = el;
      announceText(label + spokenText(error), 450);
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
        if (el === fullNameInput) enforceNameTrim();
        const st = dirtyState.get(el) || { interacted: false, blurred: false };
        st.blurred = true;
        dirtyState.set(el, st);
        syncAria(el, true, !el.validity.valid && st.interacted);
      },
      true
    );

    form.addEventListener('input', (e) => {
      const el = e.target;
      if (!el.matches?.('input, select, textarea')) return;
      if (el === fullNameInput) enforceNameTrim();
      const st = dirtyState.get(el) || { interacted: false, blurred: false };
      st.interacted = true;
      dirtyState.set(el, st);

      if (el.validity.valid) {
        el.classList.remove('user-invalid-fallback');
        syncAria(el, false, false);
      } else if (el.classList.contains('user-invalid-fallback') || st.blurred) {
        syncAria(el, false, !supportsUserInvalid || el.classList.contains('user-invalid-fallback'));
      }
    });

    form.addEventListener(
      'change',
      (e) => {
        const el = e.target;
        if (el.matches?.('input, select, textarea')) {
          if (el === fullNameInput) enforceNameTrim();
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
        if (fullNameInput) fullNameInput.setCustomValidity('');
        [...form.elements].forEach((el) => {
          dirtyState.delete(el);
          el.classList.remove('user-invalid-fallback');
          syncAria(el, false, false);
        });
        updateBrief();
      });
    });

    const summaryEl = document.getElementById('dialog-summary');
    const copyBtn = document.getElementById('copy-brief-btn');
    const emailLink = document.getElementById('email-brief-link');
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

    const buildBriefPlainText = (rows) => [
      'Dispatch Security and Automation — Consultation Summary',
      '',
      ...rows.map(([label, value]) => `${label}: ${value}`)
    ].join('\n');

    const buildSafeMailto = (subjectText, rows) => {
      const MAX_MAILTO_LEN = 1800;
      const prefix = `mailto:hello@dispatchsecurity.example?subject=${encodeURIComponent(subjectText)}&body=`;
      const fullBody = buildBriefPlainText(rows);
      const fullUri = prefix + encodeURIComponent(fullBody);
      if (fullUri.length <= MAX_MAILTO_LEN) {
        return { href: fullUri, truncated: false };
      }

      // Trim Project Notes progressively to fit safe cross-client mailto limits
      const noteIdx = rows.findIndex(([label]) => label === 'Project Notes');
      const trimmedRows = rows.map((pair) => [...pair]);
      const marker = '[Full notes trimmed for email link — please paste copied summary]';

      if (noteIdx >= 0) {
        let noteText = trimmedRows[noteIdx][1];
        while (noteText.length > 0) {
          noteText = noteText.slice(0, Math.floor(noteText.length * 0.65)).trimEnd();
          trimmedRows[noteIdx][1] = noteText ? `${noteText}... ${marker}` : marker;
          const candidate = prefix + encodeURIComponent(buildBriefPlainText(trimmedRows));
          if (candidate.length <= MAX_MAILTO_LEN) {
            return { href: candidate, truncated: true };
          }
        }
      }

      const minimalBody = buildBriefPlainText([
        ...rows.slice(0, 6),
        ['Summary', 'Full details trimmed for email link — please click Copy Summary and paste here.']
      ]);
      const minimalUri = prefix + encodeURIComponent(minimalBody);
      return {
        href: minimalUri.length <= MAX_MAILTO_LEN ? minimalUri : prefix + encodeURIComponent('Please paste the copied consultation summary here.'),
        truncated: true
      };
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const hp = document.getElementById('company-website');
      if (hp && hp.value.trim() !== '') return;

      enforceNameTrim();

      if (!form.checkValidity()) {
        const invalidFields = [...form.querySelectorAll('input, select, textarea')].filter((el) => !el.validity.valid);
        const firstInvalid = invalidFields[0];
        const fieldNames = invalidFields
          .map((el) => (el.labels?.[0] ? spokenText(el.labels[0]).replace('*', '').trim() : el.name))
          .join(', ');

        // Always announce on submit failure (fixes silent Enter-key submit when field already focused)
        announceText(
          `${invalidFields.length} ${invalidFields.length === 1 ? 'field needs' : 'fields need'} attention: ${fieldNames}.`,
          150
        );

        if (firstInvalid && document.activeElement !== firstInvalid) {
          firstInvalid.focus();
        }
        return;
      }

      const { propertyType, scale, capabilities } = getFormSelection();
      const fullName = fullNameInput?.value.trim() || '';
      const email = document.getElementById('email-address')?.value.trim() || '';
      const phone = document.getElementById('phone-number')?.value.trim() || 'Not provided';
      const company = document.getElementById('company-name')?.value.trim() || 'Not provided';
      const notes = document.getElementById('project-notes')?.value.trim() || 'None provided';

      const summaryRows = [
        ['Name', fullName],
        ['Email', email],
        ['Phone', phone],
        ['Company / Property', company],
        ['Property Type', propertyType],
        ['Coverage Size', scale],
        ['Services', capabilities.length ? capabilities.join(', ') : 'General consultation'],
        ['Equipment', briefEquipment?.textContent || ''],
        ['Traffic Privacy', briefPrivacy?.textContent || ''],
        ['Outage Protection', briefOutage?.textContent || ''],
        ['Remote Support', briefRemote?.textContent || ''],
        ['Project Notes', notes]
      ];

      latestBriefText = buildBriefPlainText(summaryRows);

      if (summaryEl) {
        summaryEl.replaceChildren(
          ...summaryRows.map(([label, value]) => {
            const row = document.createElement('div');
            row.className = 'dialog-summary-row';
            const dt = document.createElement('dt');
            dt.textContent = label;
            const dd = document.createElement('dd');
            dd.textContent = value;
            row.append(dt, dd);
            return row;
          })
        );
      }

      let mailtoResult = { href: 'mailto:hello@dispatchsecurity.example', truncated: false };
      if (emailLink) {
        mailtoResult = buildSafeMailto(`Consultation Request — ${propertyType} (${fullName})`, summaryRows);
        emailLink.href = mailtoResult.href;
      }

      if (copyStatus) {
        copyStatus.textContent = mailtoResult.truncated
          ? 'Email link shortened for compatibility — use Copy Summary for full text.'
          : '';
      }

      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    });
  }

  initNavbar();
  initTrafficPrivacyExplorer();
  initOutageSimulator();
  initAccordionControls();
  initConsultationForm();
})();
