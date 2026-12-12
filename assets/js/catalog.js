(() => {
  'use strict';
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Full catalog: every row and permanent URL already exists in the HTML.
  const catalog = $('#catalog');
  if (catalog) {
    const rows = $$('#article-list .post-row');
    const select = $('#category-filter'), input = $('#list-search');
    const categoryNames = new Set([...select.options].map(option => option.value));
    const entries = rows.map(row => {
      const categories = JSON.parse(row.dataset.categories);
      return {row, categories, text: [row.textContent, ...categories].join(' ').toLocaleLowerCase()};
    });
    $('.article-search kbd').hidden = false;
    document.addEventListener('keydown', event => {
      if (event.key !== '/' || event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
          event.target.matches('input, textarea, [contenteditable]') || document.querySelector('dialog[open], .intro:not([hidden])')) return;
      event.preventDefault();
      input.focus();
    });
    let syncPicker = () => {};
    const paint = (remember = false, animate = false) => {
      const category = select.value, query = input.value.trim().toLocaleLowerCase();
      let count = 0;
      for (const entry of entries) {
        entry.row.hidden = !!((category && !entry.categories.includes(category)) || (query && !entry.text.includes(query)));
        if (!entry.row.hidden) count++;
      }
      $('#catalog-count').textContent = category ? `${category.replace(/ⅠⅠ/g, 'Ⅱ')} · ${count} 篇` : `共 ${count} 篇`;
      $('#catalog-empty').hidden = count > 0;
      if (remember) {
        if (catalog.getBoundingClientRect().top < 0) {
          window.scrollTo({top: 0, behavior: 'instant'});
        }
        const url = new URL(location.href);
        category ? url.searchParams.set('category', category) : url.searchParams.delete('category');
        query ? url.searchParams.set('q', input.value.trim()) : url.searchParams.delete('q');
        history.replaceState(null, '', url);
      }
      if (animate && !reduced.matches) {
        $('#article-list').animate?.([{opacity: .5}, {opacity: 1}], {duration: 190, easing: 'ease-out'});
      }
      syncPicker();
    };
    const readQuery = () => {
      const params = new URLSearchParams(location.search), requested = params.get('category') || '';
      select.value = categoryNames.has(requested) ? requested : '';
      input.value = params.get('q') || '';
      paint();
    };
    select.addEventListener('change', () => paint(true, true));
    input.addEventListener('input', () => paint(true));
    $('#reset-catalog').addEventListener('click', () => { select.value = ''; input.value = ''; paint(true, true); input.focus(); });
    window.addEventListener('popstate', readQuery);
    readQuery();

    // Enhance the real select; its values and no-script fallback remain the source of truth.
    const categoryLabel = $('label[for="category-filter"]', catalog);
    const picker = document.createElement('div'); picker.className = 'category-picker';
    const trigger = document.createElement('button');
    trigger.type = 'button'; trigger.id = 'category-picker-toggle'; trigger.className = 'category-picker-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox'); trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'category-picker-options');
    categoryLabel.id = 'category-filter-label';
    const triggerText = document.createElement('span'); triggerText.id = 'category-picker-current'; trigger.append(triggerText);
    trigger.setAttribute('aria-labelledby', 'category-filter-label category-picker-current');
    const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chevron.setAttribute('viewBox', '0 0 24 24'); chevron.setAttribute('aria-hidden', 'true');
    const chevronPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    chevronPath.setAttribute('d', 'm6 9 6 6 6-6'); chevron.append(chevronPath); trigger.append(chevron);
    const options = document.createElement('div'); options.className = 'category-picker-options';
    options.id = 'category-picker-options'; options.setAttribute('role', 'listbox');
    options.setAttribute('aria-label', '全部分类'); options.hidden = true;
    const choices = [...select.options].map(option => {
      const choice = document.createElement('button'); choice.type = 'button'; choice.tabIndex = -1;
      choice.className = 'category-picker-option'; choice.setAttribute('role', 'option'); choice.dataset.value = option.value;
      const check = document.createElement('span'); check.className = 'category-picker-check'; check.textContent = '✓'; check.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span'); label.className = 'category-picker-name'; label.textContent = option.textContent.replace(/（\d+）$/, '');
      choice.append(check, label);
      const count = option.textContent.match(/（(\d+)）$/);
      if (count) { const total = document.createElement('span'); total.className = 'category-picker-count'; total.textContent = count[1]; choice.append(total); }
      choice.addEventListener('click', () => {
        select.value = option.value; select.dispatchEvent(new Event('change', {bubbles: true})); closePicker(true);
      });
      options.append(choice); return choice;
    });
    syncPicker = () => {
      triggerText.textContent = select.selectedOptions[0].textContent.replace(/（\d+）$/, '');
      choices.forEach(choice => choice.setAttribute('aria-selected', String(choice.dataset.value === select.value)));
    };
    const closePicker = (restoreFocus = false) => {
      options.hidden = true; trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) trigger.focus();
    };
    const focusChoice = index => {
      const choice = choices[(index + choices.length) % choices.length];
      choice.focus({preventScroll: true});
      if (choice.offsetTop < options.scrollTop) options.scrollTop = choice.offsetTop;
      if (choice.offsetTop + choice.offsetHeight > options.scrollTop + options.clientHeight) {
        options.scrollTop = choice.offsetTop + choice.offsetHeight - options.clientHeight;
      }
    };
    const openPicker = (index = select.selectedIndex) => {
      if (trigger.getBoundingClientRect().bottom > innerHeight - 205) {
        trigger.scrollIntoView({block: 'start', behavior: 'instant'});
      }
      options.hidden = false; trigger.setAttribute('aria-expanded', 'true'); focusChoice(index);
    };
    trigger.addEventListener('click', () => options.hidden ? openPicker() : closePicker());
    trigger.addEventListener('keydown', event => {
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault(); openPicker(event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1 : select.selectedIndex);
      }
    });
    options.addEventListener('keydown', event => {
      const index = choices.indexOf(document.activeElement);
      const offset = {ArrowDown: 1, ArrowUp: -1}[event.key];
      if (offset || event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); focusChoice(event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1 : index + offset);
      } else if (event.key === 'Escape') { event.preventDefault(); closePicker(true); }
    });
    picker.addEventListener('focusout', event => { if (!picker.contains(event.relatedTarget)) closePicker(); });
    document.addEventListener('pointerdown', event => { if (!picker.contains(event.target)) closePicker(); });
    picker.append(trigger, options); select.after(picker); select.hidden = true;
    categoryLabel.htmlFor = trigger.id;
    syncPicker();
  }
})();
