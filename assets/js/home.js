(() => {
  'use strict';
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  // One shared state keeps the visible face, focus and available links in sync.
  const touchTopics = matchMedia('(hover: none), (max-width: 740px)');
  const topicCards = $$('[data-topic-card]');
  const topicGrid = $('.topic-grid');
  const compactView = () => topicGrid.classList.contains('compact');
  const setTopicFace = (card, flipped, focusArticle = false) => {
    if (flipped && compactView()) return;
    const button = $('.topic-flip', card), front = $('.topic-front', card), back = $('.topic-back', card);
    card.classList.toggle('is-flipped', flipped);
    button.setAttribute('aria-expanded', String(flipped));
    button.setAttribute('aria-label', (flipped ? '收起' : '翻看') + card.getAttribute('aria-label') + '分类');
    const visible = flipped ? back : front, hidden = flipped ? front : back;
    visible.inert = false;
    visible.removeAttribute('aria-hidden');
    if (flipped && (focusArticle || front.contains(document.activeElement))) {
      $('a', back).focus({preventScroll: true});
    } else if (!flipped && back.contains(document.activeElement)) {
      button.focus({preventScroll: true});
    }
    hidden.inert = true;
    hidden.setAttribute('aria-hidden', 'true');
  };
  for (const card of topicCards) {
    const button = $('.topic-flip', card), front = $('.topic-front', card);
    button.hidden = false;
    setTopicFace(card, false);
    button.addEventListener('click', () => setTopicFace(card, !card.classList.contains('is-flipped'), true));
    front.addEventListener('click', event => {
      if (compactView() || !touchTopics.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.detail === 0) return;
      event.preventDefault();
      topicCards.forEach(other => { if (other !== card) setTopicFace(other, false); });
      setTopicFace(card, true);
    });
    card.addEventListener('mouseenter', () => { if (!touchTopics.matches && !front.matches(':focus-visible')) setTopicFace(card, true); });
    card.addEventListener('mouseleave', () => {
      if (!touchTopics.matches && !card.contains(document.activeElement)) setTopicFace(card, false);
    });
    card.addEventListener('focusout', event => {
      if (!card.contains(event.relatedTarget) && !(card.matches(':hover') && !touchTopics.matches)) setTopicFace(card, false);
    });
    card.addEventListener('keydown', event => {
      if (event.key === 'Escape' && card.classList.contains('is-flipped')) {
        event.preventDefault();
        button.focus({preventScroll: true});
        setTopicFace(card, false);
      }
    });
  }

  if (topicGrid) {
    const viewSwitch = $('.view-switch');
    viewSwitch.hidden = false;
    const changeView = view => {
      topicCards.forEach(card => setTopicFace(card, false));
      topicGrid.classList.toggle('compact', view === 'list');
      for (const button of $$('[data-view]', viewSwitch)) {
        button.setAttribute('aria-pressed', String(button.dataset.view === view));
      }
    };
    const key = 'heyween-topic-view';
    try { if (localStorage.getItem(key) === 'list') changeView('list'); } catch (_) {}
    viewSwitch.addEventListener('click', event => {
      const button = event.target.closest('[data-view]');
      if (!button) return;
      changeView(button.dataset.view);
      try { localStorage.setItem(key, button.dataset.view); } catch (_) {}
    });
  }
})();
