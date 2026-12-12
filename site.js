(() => {
  'use strict';

  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const menu = header?.querySelector('.nav-toggle');
  const nav = menu && document.getElementById(menu.getAttribute('aria-controls'));

  // Keep explicit filenames for offline copies. On the web, use the sitemap URLs.
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    for (const link of document.querySelectorAll('a[href*="index.html"]')) {
      if (link.origin === location.origin && link.pathname.endsWith('/index.html')) {
        link.pathname = link.pathname.replace(/index\.html$/, '');
      }
    }
  }

  if (nav) {
    const menuIsOpen = () => menu.getAttribute('aria-expanded') === 'true';
    function setMenuOpen(open) {
      header.classList.toggle('nav-open', open);
      menu.setAttribute('aria-expanded', String(open));
    }

    menu.addEventListener('click', () => {
      const open = !menuIsOpen();
      setMenuOpen(open);
      if (open) menu.focus({ preventScroll: true });
    });
    header.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuIsOpen()) {
        setMenuOpen(false);
        menu.focus({ preventScroll: true });
        event.preventDefault();
      }
    });
    header.addEventListener('focusout', (event) => {
      if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenuOpen(false);
    });
    document.addEventListener('click', (event) => {
      if (menuIsOpen() && !header.contains(event.target)) setMenuOpen(false);
    });
    nav.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link || !menuIsOpen()) return;

      const destination = new URL(link.href);
      const samePage = destination.origin === location.origin &&
        destination.pathname === location.pathname && destination.search === location.search;
      const section = samePage && document.getElementById(destination.hash.slice(1));

      setMenuOpen(false);
      if (section && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        if (section.tabIndex < 0 && !section.hasAttribute('tabindex')) section.tabIndex = -1;
        section.focus({ preventScroll: true });
      } else {
        menu.focus({ preventScroll: true });
      }
    });
    header.classList.add('nav-ready');
  }

  const search = document.querySelector('#project-search');
  const filters = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('.project-card[data-category][data-search]')];
  const results = document.querySelector('#result-count');
  const empty = document.querySelector('#empty-state');
  const reset = document.querySelector('#reset-search');
  const allProjects = filters.find((button) => button.dataset.filter === 'All');

  if (search && results && empty && allProjects && cards.length) {
    let category = 'All';

    function filterProjects() {
      const term = search.value.trim();
      const query = term.toLowerCase();
      let shown = 0;

      for (const card of cards) {
        const matchingCategory = category === 'All' || card.dataset.category === category;
        const matchingText = card.dataset.search.toLowerCase().includes(query);
        card.hidden = !(matchingCategory && matchingText);
        if (!card.hidden) shown++;
      }

      const categoryLabel = category === 'All' ? '' : ` · ${category}`;
      const queryLabel = term ? ` · “${term}”` : '';
      results.textContent = `${shown} of ${cards.length} projects${categoryLabel}${queryLabel}`;
      empty.hidden = shown > 0;
    }

    function selectCategory(selected) {
      category = selected.dataset.filter;
      for (const button of filters) {
        button.classList.toggle('active', button === selected);
        button.setAttribute('aria-pressed', String(button === selected));
      }
      filterProjects();
    }

    search.addEventListener('input', filterProjects);
    for (const button of filters) {
      button.addEventListener('click', () => selectCategory(button));
    }
    reset?.addEventListener('click', () => {
      search.value = '';
      selectCategory(allProjects);
      search.focus();
    });
    selectCategory(filters.find((button) => button.getAttribute('aria-pressed') === 'true') || allProjects);
    root.classList.add('search-ready');
  }

  const dialog = document.querySelector('#image-dialog');
  const largeImage = dialog?.querySelector('#large-image');
  const caption = dialog?.querySelector('#large-caption');
  const closeImage = dialog?.querySelector('.close-image');

  if (largeImage && caption && closeImage && typeof dialog.showModal === 'function') {
    let opener;
    for (const link of document.querySelectorAll('a[data-zoom][href]')) {
      link.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

        event.preventDefault();
        opener = link;
        const description = link.dataset.caption || '';
        largeImage.src = link.href;
        largeImage.alt = link.querySelector('img')?.alt || description;
        caption.textContent = description;
        dialog.showModal();
        document.body.classList.add('modal-open');
        closeImage.focus();
      });
    }
    closeImage.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      document.body.classList.remove('modal-open');
      opener?.focus({ preventScroll: true });
      opener = undefined;
    });
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;

      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
        dialog.close();
      }
    });
  }

  const reveals = document.querySelectorAll('[data-reveal]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (reveals.length && 'IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) reveal(entry.target);
      }
    }, { rootMargin: '0px 0px -6% 0px' });

    function reveal(element) {
      element.classList.add('is-revealed');
      observer.unobserve(element);
    }

    for (const element of reveals) observer.observe(element);
    document.addEventListener('focusin', (event) => {
      const element = event.target.closest('[data-reveal]:not(.is-revealed)');
      if (element) reveal(element);
    });
    root.classList.add('motion-ready');
  }

  const progress = document.querySelector('.scroll-progress');
  const hero = document.querySelector('.home .hero');
  if (progress) {
    let frame;
    function updateProgress() {
      frame = undefined;
      const scrollable = root.scrollHeight - root.clientHeight;
      const fraction = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      progress.style.setProperty('--scroll-progress', fraction);
      if (hero && header) {
        header.toggleAttribute('data-over-hero', hero.getBoundingClientRect().bottom > header.offsetHeight);
      }
    }

    function requestProgressUpdate() {
      if (frame === undefined) frame = requestAnimationFrame(updateProgress);
    }

    window.addEventListener('scroll', requestProgressUpdate, { passive: true });
    window.addEventListener('resize', requestProgressUpdate);
    if ('ResizeObserver' in window) new ResizeObserver(requestProgressUpdate).observe(document.body);
    updateProgress();
  }
})();
