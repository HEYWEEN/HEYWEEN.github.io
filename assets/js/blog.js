/* HEYWEEN: light-only pages, progressive article navigation and original motion. */
(() => {
  'use strict';
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const base = document.body.dataset.baseurl || '';
  const header = $('#site-header');
  header.classList.add('enhanced');
  const hero = $('.hero'), progress = $('.reading-progress'), body = $('#article-content');
  const aboutLinks = $$('.about-nav a');
  let lastSection;
  const sections = aboutLinks.map(link => $(link.hash)).filter(Boolean);
  let syncToc;
  let scrollPending = false;
  const updateScroll = () => {
    scrollPending = false;
    const y = window.scrollY;
    const offset = header.offsetHeight + 28;
    const solid = hero && y > Math.min(hero.offsetHeight * .36, 220);
    if (progress) {
      const article = body.getBoundingClientRect();
      const ratio = (offset - article.top) / Math.max(1, article.height - innerHeight + offset);
      progress.style.transform = `scaleX(${Math.min(1, Math.max(0, ratio))})`;
    }
    if (syncToc) syncToc(offset);
    if (sections.length) {
      // The last heading can't always reach the top of the viewport.
      const atEnd = y + innerHeight >= document.documentElement.scrollHeight - 2;
      let current = sections[0];
      for (const section of sections) {
        if (atEnd || section.getBoundingClientRect().top <= offset) current = section;
      }
      if (current !== lastSection) {
        for (const link of aboutLinks) {
          if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
        lastSection = current;
      }
    }
    if (hero) header.classList.toggle('solid', solid);
    header.classList.toggle('scrolled', y > 8);
  };
  const scheduleScroll = () => {
    if (scrollPending) return;
    scrollPending = true;
    requestAnimationFrame(updateScroll);
  };
  window.addEventListener('scroll', scheduleScroll, {passive: true});
  window.addEventListener('resize', scheduleScroll);
  if (body && window.ResizeObserver) new ResizeObserver(scheduleScroll).observe(body);
  scheduleScroll();

  const landscape = $('#landscape'), scenery = $('.view-sky');
  if (landscape?.showModal) {
    scenery.hidden = false;
    scenery.addEventListener('click', () => {
      if (!$('picture', landscape)) landscape.append($('picture', hero).cloneNode(true));
      landscape.showModal();
    });
    landscape.addEventListener('click', () => landscape.close());
  }

  // Fetch only paths on demand, not the 1+ MB full-text search index.
  const randomPost = $('#random-post');
  randomPost.hidden = false;
  randomPost.addEventListener('click', async () => {
    if (randomPost.disabled) return;
    randomPost.disabled = true;
    let destination = `${base}/articles/`;
    try {
      const response = await fetch(`${base}/assets/data/paths.json`);
      if (response.ok) {
        const paths = (await response.json()).filter(path => path !== location.pathname);
        if (paths.length) destination = paths[Math.floor(Math.random() * paths.length)];
      }
    } catch (_) { /* The regular archive is always the fallback. */ }
    randomPost.disabled = false;
    if (!reduced.matches) startNavigation(new URL(destination, location.href));
    location.assign(destination);
  });

  const outsideClose = dialog => dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });

  // Headings originate in the real Markdown; both desktop and mobile use them.
  if (body) {
    const headings = $$('h1[id], h2[id], h3[id]', body);
    const hasSections = headings.some(heading => heading.tagName !== 'H3');
    const tocTargets = $$('[data-toc]');
    const cleanTitle = heading => [...heading.childNodes].filter(node => node.nodeType === Node.TEXT_NODE || !node.classList?.contains('anchor')).map(node => node.textContent).join('').trim();
    for (const target of tocTargets) {
      const list = document.createElement('ul'); list.className = 'toc-list';
      for (const heading of headings) {
        const item = document.createElement('li'); item.className = hasSections && heading.tagName === 'H3' ? 'toc-subsection' : '';
        const link = document.createElement('a'); link.className = 'toc-link'; link.href = `#${encodeURIComponent(heading.id)}`; link.textContent = cleanTitle(heading); link.dataset.heading = heading.id;
        link.addEventListener('click', () => { const details = target.closest('details'); if (details) details.open = false; });
        item.append(link); list.append(item);
      }
      target.replaceChildren(list);
      target.closest('aside, details').hidden = headings.length === 0;
    }
    if (headings.length && tocTargets.length) {
      const links = tocTargets.map(target => $$('[data-heading]', target));
      let current = -1;
      syncToc = offset => {
        let first = 0, last = headings.length;
        while (first < last) {
          const mid = Math.floor((first + last) / 2);
          if (headings[mid].getBoundingClientRect().top <= offset) first = mid + 1;
          else last = mid;
        }
        const index = Math.max(0, first - 1);
        if (current === index) return;
        for (const group of links) {
          group[current]?.removeAttribute('aria-current');
          group[index].setAttribute('aria-current', 'location');
        }
        current = index;
        const active = $('.reading-toc a[aria-current]');
        if (!active || !active.offsetWidth) return;
        const nav = active.closest('nav');
        const delta = active.getBoundingClientRect().top - nav.getBoundingClientRect().top;
        if (delta < 0 || delta + active.offsetHeight > nav.clientHeight) {
          nav.scrollTop += delta - nav.clientHeight / 3;
        }
      };
    }
  }

  // Only add a tab stop where the keyboard is needed to pan a wide block.
  if (body) {
    const updatePanning = () => {
      for (const block of $$('.table-wrapper, .highlight, pre:not(.rouge-table pre), mjx-container[display="true"]', body)) {
        if (block.scrollWidth > block.clientWidth + 1 && getComputedStyle(block).overflowX === 'auto') {
          block.tabIndex = 0;
        } else {
          block.removeAttribute('tabindex');
        }
      }
    };
    if (window.ResizeObserver) new ResizeObserver(updatePanning).observe(body);
    else updatePanning();
  }

  // Chirpy's content transformer supplies the code/table markup, without its UI bundle.
  $$('.code-header > button').forEach(button => {
    button.type = 'button'; button.classList.add('code-copy'); button.textContent = '复制'; button.setAttribute('aria-label', '复制代码');
    button.addEventListener('click', async () => {
      const container = button.closest('[class*="language-"], .highlighter-rouge') || button.parentElement.parentElement;
      const code = $('.rouge-code', container) || $('.highlight code', container) || $('code', container);
      try {
        await navigator.clipboard.writeText(code?.textContent || '');
        button.textContent = '已复制'; button.setAttribute('aria-label', '代码已复制');
      } catch (_) { button.textContent = '请手动选中复制'; }
      setTimeout(() => { button.textContent = '复制'; button.setAttribute('aria-label', '复制代码'); }, 2200);
    });
  });
  $$('.anchor').forEach(link => { link.textContent = '#'; if (!link.getAttribute('aria-label')) link.setAttribute('aria-label', '链接到此标题'); });
  $$('img[data-src]').forEach(image => { image.src = image.dataset.src; image.removeAttribute('data-src'); });
  $$('a.img-link img').forEach(image => {
    const ready = () => image.closest('.shimmer')?.classList.remove('shimmer');
    image.complete ? ready() : image.addEventListener('load', ready, {once: true});
    image.addEventListener('error', ready, {once: true});
  });
  const imageDialog = $('#image-dialog');
  $$('a.img-link').forEach(link => link.addEventListener('click', event => {
    if (!imageDialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    let image = $('img', imageDialog);
    if (!image) { image = document.createElement('img'); imageDialog.append(image); }
    image.src = link.href; image.alt = $('img', link)?.alt || '文章插图';
    imageDialog.showModal();
  }));
  $('#close-image').addEventListener('click', () => imageDialog.close());
  outsideClose(imageDialog);

  const comments = $('#comments');
  if (comments) {
    const loadComments = () => {
      if (comments.dataset.loaded) return;
      comments.dataset.loaded = 'true';
      const script = document.createElement('script'); script.src = 'https://giscus.app/client.js'; script.async = true; script.crossOrigin = 'anonymous';
      const settings = {...comments.dataset, mapping: 'pathname', strict: '0', reactionsEnabled: '1', emitMetadata: '0', inputPosition: 'bottom', theme: 'light', lang: 'zh-CN', loading: 'lazy'};
      delete settings.loaded;
      for (const [key, value] of Object.entries(settings)) script.setAttribute(`data-${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`, value);
      script.addEventListener('error', () => {
        const link = document.createElement('a'); link.href = `https://github.com/${comments.dataset.repo}/discussions`; link.textContent = '打开 GitHub Discussions 留言'; comments.append(link);
      });
      comments.append(script);
    };
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { loadComments(); observer.disconnect(); } }, {rootMargin: '400px'});
    observer.observe(comments);
  }

  // Select once per page change; relaxation draws again on every opening.
  const intro = $('#intro'), character = $('.intro-character', intro);
  const background = [header, $('#main'), $('.site-footer'), $('.skip-link')].filter(Boolean);
  const relaxScene = character.firstElementChild.cloneNode(true);
  const variants = {
    'fish-hug': {kind: 'sheet', label: '卡皮巴拉与小鱼的手绘动画'},
    'fish-sip': {kind: 'sheet', label: '卡皮巴拉与小鱼的手绘动画'},
    watermelon: {kind: 'sheet', label: '卡皮巴拉与西瓜的手绘动画'},
    'together-spin': {kind: 'spin', duration: '1.4s', label: '一起转圈的卡皮巴拉和萨卡班班甲鱼'},
    relax: {kind: 'rider', label: '暖焦糖色卡皮巴拉骑着萨卡班班甲鱼，向右冲刺'},
    'fish-sleep': {kind: 'sheet', duration: '1.6s', label: '漂在水面睡觉、呼吸冒泡的萨卡班班甲鱼'}
  };
  const variantIds = Object.keys(variants), preparedVariants = new Map();
  const chooseVariant = () => variantIds[Math.floor(Math.random() * variantIds.length)];
  const variantUrl = id => `${base}/assets/img/${id === 'relax' ? 'capybara-sprint.webp' : `loaders/${id}.webp`}`;
  const prepareVariant = id => {
    if (preparedVariants.has(id)) return preparedVariants.get(id);
    const ready = new Promise(resolve => {
      const image = new Image();
      image.onload = () => { if (!image.decode) resolve(true); };
      image.onerror = () => resolve(false);
      image.src = variantUrl(id);
      if (image.decode) image.decode().then(() => resolve(true), () => resolve(false));
    }).then(loaded => {
      if (!loaded) preparedVariants.delete(id);
      return loaded;
    });
    preparedVariants.set(id, ready);
    return ready;
  };
  const renderVariant = id => {
    if (id === 'relax') {
      const scene = relaxScene.cloneNode(true);
      $('.capybara-frames', scene).style.backgroundImage = `url("${variantUrl(id)}")`;
      character.replaceChildren(scene);
      return;
    }
    const variant = variants[id], scene = document.createElement('div');
    scene.className = `intro-loader intro-loader--${id === 'fish-sleep' ? 'sleep' : variant.kind}`;
    scene.setAttribute('role', 'img'); scene.setAttribute('aria-label', variant.label);
    if (id === 'fish-sleep') {
      const fish = document.createElement('div');
      fish.className = 'intro-loader__fish'; fish.setAttribute('aria-hidden', 'true');
      fish.style.backgroundImage = `url("${variantUrl(id)}")`;
      scene.append(fish);
    } else scene.style.backgroundImage = `url("${variantUrl(id)}")`;
    if (variant.duration) scene.style.setProperty('--intro-loader-duration', variant.duration);
    character.replaceChildren(scene);
  };

  // A one-use, tab-local handoff keeps native navigation's two documents in sync.
  const handoffKey = `heyween-loader-handoff:${base || '/'}`, handoffLifetime = 30000;
  const destinationKey = url => `${url.pathname.replace(/\/+$/, '') || '/'}${url.search}`;
  const readHandoff = () => {
    try { return JSON.parse(sessionStorage.getItem(handoffKey)); } catch (_) { return null; }
  };
  const discardHandoff = token => {
    try {
      if (!token || readHandoff()?.token === token) sessionStorage.removeItem(handoffKey);
    } catch (_) { /* Storage can be unavailable; native navigation remains usable. */ }
  };
  const consumeHandoff = () => {
    const handoff = readHandoff();
    discardHandoff();
    const age = Date.now() - handoff?.createdAt;
    return handoff && variantIds.includes(handoff.id) && typeof handoff.token === 'string' &&
      handoff.destination === destinationKey(new URL(location.href)) && age >= 0 && age < handoffLifetime ? handoff.id : null;
  };
  let navigationToken, navigationExpiryTimer;
  const clearNavigationHandoff = () => {
    clearTimeout(navigationExpiryTimer);
    if (navigationToken) discardHandoff(navigationToken);
    navigationToken = null;
  };
  const writeHandoff = (id, destination) => {
    clearNavigationHandoff();
    navigationToken = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      sessionStorage.setItem(handoffKey, JSON.stringify({id, destination: destinationKey(destination), createdAt: Date.now(), token: navigationToken}));
    } catch (_) { /* The selected scene still works when storage is blocked. */ }
    const token = navigationToken;
    navigationExpiryTimer = setTimeout(() => { if (navigationToken === token) clearNavigationHandoff(); }, handoffLifetime);
  };
  const pageVariant = consumeHandoff() || chooseVariant();
  let introActive = false, introMode, introTimer, autoIntroDelay, lastFocus, exitAnimation, introCycle = 0;
  const finishIntro = () => {
    intro.hidden = true; intro.style.opacity = '';
    exitAnimation?.cancel();
    exitAnimation = null;
    document.body.style.overflow = '';
    background.forEach(element => { element.inert = false; });
    const returnFocus = lastFocus?.isConnected && !intro.contains(lastFocus) && lastFocus !== document.body ? lastFocus : $('#main');
    returnFocus?.focus({preventScroll: true});
  };
  const closeIntro = (preserveNavigation = false) => {
    // Only the navigation watchdog preserves its handoff; DOM events are not flags.
    if (preserveNavigation !== true) clearNavigationHandoff();
    // A second click during the fade must not invalidate its cleanup callback.
    if (!introActive && !introMode) return;
    const closing = ++introCycle;
    introMode = null; clearTimeout(introTimer); clearTimeout(autoIntroDelay);
    if (location.hash === '#intro-preview' || location.hash === '#relax') history.replaceState(null, '', `${location.pathname}${location.search}`);
    if (!introActive) {
      if (!intro.hidden) { exitAnimation?.cancel(); finishIntro(); }
      return;
    }
    introActive = false;
    if (reduced.matches || !intro.animate) { finishIntro(); return; }
    exitAnimation = intro.animate([{opacity: 1}, {opacity: 0}], {
      duration: 420, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards'
    });
    exitAnimation.onfinish = () => { if (closing === introCycle) finishIntro(); };
  };
  const showIntro = async (duration = 0, mode = 'preview', variantId = 'relax') => {
    const opening = ++introCycle;
    clearTimeout(introTimer); exitAnimation?.cancel();
    if (mode !== 'loading') clearTimeout(autoIntroDelay);
    if (mode !== 'navigation') clearNavigationHandoff();
    introMode = mode;
    const openingNavigationToken = mode === 'navigation' ? navigationToken : null;
    // Slow native navigation can outlive the UI watchdog and still use its handoff.
    if (duration > 0) introTimer = setTimeout(() => { if (opening === introCycle) closeIntro(mode === 'navigation'); }, duration);
    const loaded = await prepareVariant(variantId);
    if (!loaded && openingNavigationToken && navigationToken === openingNavigationToken) clearNavigationHandoff();
    if (opening !== introCycle) return;
    if (!loaded) { closeIntro(); return; }
    if (landscape?.open) { closeIntro(); return; }
    if (imageDialog.open) {
      if (mode === 'loading') { closeIntro(); return; }
      imageDialog.close();
    }
    if (!intro.contains(document.activeElement)) lastFocus = document.activeElement;
    introActive = true;
    background.forEach(element => { element.inert = true; });
    intro.hidden = false; intro.style.opacity = '1';
    document.body.style.overflow = 'hidden';
    renderVariant(variantId);
    intro.focus({preventScroll: true});
  };
  intro.addEventListener('click', event => {
    if (!character.contains(event.target)) closeIntro();
  });
  intro.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeIntro();
    if (event.key === 'Tab') { event.preventDefault(); intro.focus(); }
  });
  const previewRequested = () => location.hash === '#relax' || location.hash === '#intro-preview';
  const previewVariant = () => {
    if (location.hash === '#relax') return chooseVariant();
    const requested = new URLSearchParams(location.search).get('loader');
    return location.hash === '#intro-preview' && variantIds.includes(requested) ? requested : 'relax';
  };
  window.addEventListener('hashchange', () => {
    if (previewRequested()) showIntro(0, 'preview', previewVariant());
    else if (introMode === 'preview') closeIntro();
  });
  const relax = $('#relax');
  if (relax) relax.hidden = false;
  relax?.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    showIntro(0, 'preview', chooseVariant());
  });
  if (previewRequested()) showIntro(0, 'preview', previewVariant());
  if (!reduced.matches && !previewRequested()) {
    // Only initial/visible images belong to the page load; lazy images stay lazy.
    const images = $$('img', $('#main')).filter(image => {
      if (!image.currentSrc && !image.getAttribute('src')) return false;
      const rect = image.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight;
    });
    // Deferred script: the document is ready. Off-screen media and embeds may finish later.
    const decoded = Promise.allSettled(images.map(image => image.decode?.()));
    autoIntroDelay = setTimeout(() => showIntro(8000, 'loading', pageVariant), 100);
    decoded.finally(() => {
      clearTimeout(autoIntroDelay);
      if (introMode === 'loading') closeIntro();
    });
  }

  reduced.addEventListener?.('change', () => {
    if (reduced.matches) {
      clearTimeout(autoIntroDelay);
      if (introMode === 'loading' || introMode === 'navigation') closeIntro();
    }
  });

  const startNavigation = destination => {
    const variantId = chooseVariant();
    writeHandoff(variantId, destination);
    showIntro(8000, 'navigation', variantId);
  };

  // Keep native link navigation; cover real same-window page changes only.
  document.addEventListener('click', event => {
    if (reduced.matches || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    if (!(link instanceof HTMLAnchorElement)) return;
    const destination = new URL(link.href);
    if (!/^https?:$/.test(destination.protocol) || destination.origin !== location.origin) return;
    if (destination.pathname === location.pathname && destination.search === location.search) return;
    queueMicrotask(() => {
      if (!event.defaultPrevented) startNavigation(destination);
    });
  });

  // A cached document must not retain the outgoing navigation's overlay or locks.
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    ++introCycle; clearTimeout(introTimer); clearTimeout(autoIntroDelay); exitAnimation?.cancel();
    clearNavigationHandoff(); consumeHandoff();
    introActive = false; introMode = null; finishIntro();
  });

  // Retire only the former worker at this blog's root, preserving other projects.
  const retireCache = async () => {
    if (!('serviceWorker' in navigator)) return;
    const scope = new URL(`${base}/`, location.origin).href;
    for (const registration of await navigator.serviceWorker.getRegistrations()) {
      const worker = registration.active || registration.waiting || registration.installing;
      if (registration.scope === scope && worker && new URL(worker.scriptURL).pathname === `${base}/sw.min.js`) await registration.unregister();
    }
    if (!('caches' in window)) return;
    const home = new URL(`${base}/`, location.origin).href, stylesheet = new URL(`${base}/assets/css/jekyll-theme-chirpy.css`, location.origin).href;
    for (const name of await caches.keys()) {
      if (!name.startsWith('chirpy-')) continue;
      const cache = await caches.open(name), keys = await cache.keys(), urls = new Set(keys.map(key => key.url));
      if (urls.has(home) && urls.has(stylesheet)) await caches.delete(name);
    }
  };
  retireCache().catch(() => {});
})();
