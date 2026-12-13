/* Buildless, offline-compatible project page. No framework, analytics or external requests. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const config = window.SAGA_CONFIG || {};
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const hosts = { WAN: 'WAN2.2', Tora: 'Tora', DA: 'DragAnything', IC: 'ImageConductor' };
  let notificationTimer;

  function notify(message) {
    const element = $('#notification');
    element.textContent = message;
    element.classList.add('visible');
    clearTimeout(notificationTimer);
    notificationTimer = setTimeout(() => element.classList.remove('visible'), 4200);
  }

  function safeUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return '';
    try {
      const parsed = new URL(url, location.href);
      return ['http:', 'https:', 'file:'].includes(parsed.protocol) ? url : '';
    } catch { return ''; }
  }

  for (const [type, key] of [['paper', 'paperUrl']]) {
    const url = safeUrl(config[key]);
    if (url) $$(`[data-resource="${type}"]`).forEach(link => { link.href = url; });
  }
  if (config.venue) {
    $('#venue').textContent = config.venue;
    $('#venue').hidden = false;
  }
  if (config.authors?.length) {
    const container = $('#authors');
    container.replaceChildren();
    for (const author of config.authors) {
      const url = safeUrl(author.url);
      const node = document.createElement(url ? 'a' : 'span');
      node.textContent = author.name;
      if (url) { node.href = url; node.target = '_blank'; node.rel = 'noopener'; }
      if (author.affiliations?.length || author.equal || author.corresponding) {
        const sup = document.createElement('sup');
        sup.textContent = [...(author.affiliations || []), ...(author.equal ? ['*'] : []), ...(author.corresponding ? ['†'] : [])].join(',');
        node.append(sup);
      }
      container.append(node);
    }
    container.hidden = false;
  }
  if (config.affiliations?.length) {
    const container = $('#affiliations');
    container.replaceChildren();
    config.affiliations.forEach((name, index) => {
      const node = document.createElement('span');
      node.textContent = `${index + 1} ${name}`;
      container.append(node);
      if (index < config.affiliations.length - 1) container.append(document.createTextNode(' · '));
    });
    if (config.authors?.some(author => author.equal)) {
      const line = document.createElement('div');
      line.textContent = '* Equal contribution';
      container.append(line);
    }
    if (config.authors?.some(author => author.corresponding)) { const line = document.createElement('div'); line.textContent = '† Corresponding author'; container.append(line); }
    container.hidden = false;
  }
  const projectVideo = $('#main-project-video');
  const playDemo = $('#play-demo');
  const projectVideoUrl = safeUrl(config.projectVideoUrl);
  const projectPosterUrl = safeUrl(config.projectVideoPoster);
  if (projectVideoUrl) {
    projectVideo.src = projectVideoUrl;
    if (projectPosterUrl) projectVideo.poster = projectPosterUrl;
    projectVideo.hidden = false;
    $('#project-video-placeholder').hidden = true;
    playDemo.hidden = false;
  } else { projectVideo.hidden = true; $('#project-video-placeholder').hidden = false; }
  playDemo.addEventListener('click', async () => {
    try {
      await projectVideo.play();
    } catch {
      playDemo.hidden = true;
      projectVideo.focus();
    }
  });
  projectVideo.addEventListener('play', () => {
    if (document.activeElement === playDemo) projectVideo.focus({ preventScroll: true });
    playDemo.hidden = true;
  });
  projectVideo.addEventListener('ended', () => { playDemo.hidden = false; });
  projectVideo.addEventListener('error', () => {
    playDemo.hidden = true;
    notify('The project video could not be loaded. Please check its source file.');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) projectVideo.pause();
  });

  function markSelection(button, attribute) {
    $$(`[${attribute}]`, button.parentElement).forEach(item => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
  }

  const rows = window.SAGA_RESULTS || [];
  const chart = $('#endpoint-chart');
  for (const host of ['WAN', 'Tora', 'DA', 'IC']) {
    const single = rows.find(row => row.host === host && row.policy === 'Single');
    const ref = rows.find(row => row.host === host && row.policy === 'Ref');
    if (!single || !ref) continue;
    const column = document.createElement('div');
    column.className = 'chart-host';
    const heading = document.createElement('h4'); heading.textContent = hosts[host]; column.append(heading);
    for (const [row, kind] of [[single, 'single'], [ref, 'ref']]) {
      const line = document.createElement('div'); line.className = `bar-row ${kind}`;
      const track = document.createElement('div'); track.className = 'bar-track';
      const fill = document.createElement('div'); fill.className = 'bar-fill'; fill.style.width = `${row.goal / 60 * 100}%`;
      track.append(fill);
      const label = document.createElement('span'); label.textContent = row.goal.toFixed(1);
      line.append(track, label); column.append(line);
    }
    const drop = document.createElement('div'); drop.className = 'chart-drop';
    drop.textContent = `${((single.goal - ref.goal) / single.goal * 100).toFixed(1)}%`;
    const sub = document.createElement('small'); sub.textContent = 'lower endpoint error'; drop.append(sub); column.append(drop); chart.append(column);
  }

  let tableHost = 'all';
  const columns = [
    ['goal', 'Goal ↓', 1, 'TAPIR endpoint error, pixels'],
    ['s10', 'S10 ↑', 1, 'Visibility-aware success within 10 pixels, percent'],
    ['s20', 'S20 ↑', 1, 'Visibility-aware success within 20 pixels, percent'],
    ['dino', 'ΔDINO ↑', 4, 'Paired first-frame tool-ROI DINOv2 similarity change'],
    ['rcm', 'RCM ↓', 3, 'Width-normalized image-plane axis–pivot residual'],
  ];
  const diagnostics = [['cam', 'Cam. ↓', 2, 'Camera-to-observed-motion magnitude ratio'], ['fe2d', 'FE₂D ↓', 1, 'Raw following error, pixels'], ['fetrue', 'FEtrue ↓', 1, 'Camera-compensated following error, pixels'], ['depth', 'Depth ↓', 3, 'Consecutive standardized depth-map variation'], ['frag', 'Frag. ↓', 1, 'Mean tool-mask connected-component count']];
  function renderTable() {
    const activeColumns = $('#show-diagnostics').checked ? [...columns, ...diagnostics] : columns;
    const head = document.createElement('tr');
    for (const label of ['Host', 'Policy']) { const cell = document.createElement('th'); cell.scope = 'col'; cell.textContent = label; head.append(cell); }
    for (const [, name, , description] of activeColumns) { const cell = document.createElement('th'); cell.scope = 'col'; cell.textContent = name; cell.title = description; head.append(cell); }
    $('#results-head').replaceChildren(head);
    const body = $('#results-body'); body.replaceChildren();
    for (const host of ['WAN', 'Tora', 'DA', 'IC'].filter(host => tableHost === 'all' || tableHost === host)) {
      const groupRows = rows.filter(row => row.host === host);
      for (const [index, row] of groupRows.entries()) {
        const tr = document.createElement('tr');
        if (index === 0) tr.classList.add('group-start');
        if (row.policy === 'Ref') tr.classList.add('final-row');
        if (index === 0) { const cell = document.createElement('th'); cell.scope = 'rowgroup'; cell.rowSpan = groupRows.length; cell.className = 'host-cell'; cell.textContent = hosts[host]; tr.append(cell); }
        const policy = document.createElement('th'); policy.scope = 'row';
        policy.textContent = { Single: 'Single', Bo6: '+ Bo6', Ver: '+ Ver.', Ref: '+ Ref.' }[row.policy];
        tr.append(policy);
        for (const [key, , precision] of activeColumns) {
          const cell = document.createElement('td');
          cell.textContent = key === 'dino' && row.policy === 'Single' ? '—' : `${key === 'dino' && row[key] > 0 ? '+' : ''}${row[key].toFixed(precision)}`;
          tr.append(cell);
        }
        body.append(tr);
      }
    }
  }
  $$('[data-table-host]').forEach(button => button.addEventListener('click', () => { markSelection(button, 'data-table-host'); tableHost = button.dataset.tableHost; renderTable(); }));
  $('#show-diagnostics').addEventListener('change', renderTable);
  renderTable();

  const dialog = $('#figure-dialog');
  let lastFigureButton;
  $$('[data-zoom]').forEach(button => button.addEventListener('click', () => {
    lastFigureButton = button;
    $('#expanded-figure').src = button.dataset.zoom;
    $('#expanded-figure').alt = button.querySelector('img').alt;
    $('#figure-dialog-caption').textContent = button.dataset.caption;
    if (!dialog.showModal) { window.open(button.dataset.zoom, '_blank', 'noopener'); return; }
    dialog.showModal();
    document.body.style.overflow = 'hidden';
  }));
  $('#close-figure').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { document.body.style.overflow = ''; lastFigureButton?.focus(); });

  const navigationLinks = $$('.site-header nav a');
  const navigationSections = $$('section[id]').filter(section =>
    navigationLinks.some(link => link.hash === `#${section.id}`),
  );
  let scheduled = false;
  function updateNavigation() {
    scheduled = false;
    let current = '';
    for (const section of navigationSections) {
      if (section.getBoundingClientRect().top < 135) current = section.id;
    }
    navigationLinks.forEach(link => {
      const active = link.hash === `#${current}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', () => { if (!scheduled) { scheduled = true; requestAnimationFrame(updateNavigation); } }, { passive: true });
  updateNavigation();
})();
