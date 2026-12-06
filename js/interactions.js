/* Header menus and selection feedback stay mounted while the catalog renders. */
const rubatoInteractions = (() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function choiceMenu(id, getValue, onChoose) {
    const trigger = document.getElementById(id);
    const menu = document.getElementById(id + '-menu');
    const name = document.getElementById(id + '-name');
    const options = [...menu.querySelectorAll('button[role]')];
    const current = () => options.find(option => option.value === getValue());

    function sync() {
      const selected = current();
      if (name) {
        name.textContent = selected.textContent.trim();
        trigger.setAttribute('aria-label', rubatoLocale.translate('Language') + ', ' + name.textContent);
      }
      options.filter(option => option.matches('[role="menuitemradio"]')).forEach(option => option.setAttribute('aria-checked', String(option === selected)));
    }

    function open(option = current() || options[0]) {
      menu.inert = false;
      trigger.setAttribute('aria-expanded', 'true');
      option.focus({ preventScroll: true });
    }

    function close(returnFocus = false) {
      if (menu.inert) return;
      if (returnFocus) trigger.focus({ preventScroll: true });
      menu.inert = true;
      trigger.setAttribute('aria-expanded', 'false');
    }

    trigger.addEventListener('click', () => menu.inert ? open() : close(true));
    trigger.addEventListener('keydown', event => {
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      event.preventDefault();
      open(event.key === 'ArrowDown' ? options[0] : options[options.length - 1]);
    });
    menu.addEventListener('click', event => {
      const option = event.target.closest('button[role]');
      if (!option) return;
      close(true);
      if (option.matches('[role="menuitemradio"]')) onChoose(option.value);
      sync();
    });
    menu.addEventListener('keydown', event => {
      const index = options.indexOf(document.activeElement);
      switch (event.key) {
        case 'Escape': event.preventDefault(); close(true); return;
        case 'Tab': close(true); return;
        case 'Home': open(options[0]); break;
        case 'End': open(options[options.length - 1]); break;
        case 'ArrowDown': open(options[(index + 1) % options.length]); break;
        case 'ArrowUp': open(options[(index + options.length - 1) % options.length]); break;
        default: return;
      }
      event.preventDefault();
    });
    const control = trigger.parentElement;
    document.addEventListener('pointerdown', event => { if (!control.contains(event.target)) close(); });
    control.addEventListener('focusout', event => { if (!control.contains(event.relatedTarget)) close(); });
    return { sync };
  }

  // Measure within the group so scrolling or a route transition doesn't offset the slide.
  function selectionState(group) {
    const selected = group.querySelector(':scope > .on, :scope > .active');
    if (!selected || !group.getClientRects().length) return null;
    const marker = selected.querySelector('.selection-glide');
    const rect = (marker || selected).getBoundingClientRect();
    const bounds = group.getBoundingClientRect();
    return { selected, index: [...group.children].indexOf(selected),
      x: rect.left - bounds.left, y: rect.top - bounds.top, width: rect.width };
  }

  function captureGroups(groups) {
    if (reducedMotion.matches || !Element.prototype.animate) return () => {};
    const previous = groups.filter(Boolean).map(group => [group.dataset.selection, selectionState(group)]);
    return () => {
      for (const [key, before] of previous) {
        const group = document.querySelector('[data-selection="' + key + '"]');
        if (!before || !group) continue;
        const after = selectionState(group);
        if (!after || before.index === after.index || !after.width) continue;
        group.querySelectorAll('.selection-glide').forEach(node => node.remove());
        const marker = document.createElement('i');
        marker.className = 'selection-glide';
        marker.setAttribute('aria-hidden', 'true');
        after.selected.append(marker);
        const dx = before.x - after.x;
        const dy = group.classList.contains('tabs') || group.classList.contains('subtabs') ? 0 : before.y - after.y;
        const animation = marker.animate([
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scaleX(' + before.width / after.width + ')' },
          { transform: 'none' }
        ], { duration: 260, easing: 'cubic-bezier(.2,.75,.2,1)' });
        animation.onfinish = animation.oncancel = () => marker.remove();
      }
    };
  }

  // A delegated action can replace the button before pointer-up. Find its replacement
  // by its action parameters to finish the tap and preserve keyboard focus.
  function afterButtonAction(button) {
    if (!button.matches('button[data-action]')) return () => {};
    const hadFocus = document.activeElement === button;
    const region = button.closest('#view, #side-lib, #player, #np') || document;
    const group = button.closest('[data-selection]');
    const finishSlide = group ? captureGroups([group]) : null;
    const selector = ['button', ...[...button.attributes].filter(attr => attr.name.startsWith('data-'))
      .map(attr => '[' + attr.name + '="' + CSS.escape(attr.value) + '"]')].join('');
    return () => {
      if (finishSlide) finishSlide();
      if (button.isConnected) return;
      const next = region.querySelector(selector);
      if (!next) return;
      if (hadFocus) next.focus({ preventScroll: true });
      if (!group && !reducedMotion.matches && next.animate) {
        next.animate([{ scale: '.96' }, { scale: '1' }], { duration: 170, easing: 'ease-out' });
      }
    };
  }

  return { choiceMenu, captureGroups, afterButtonAction };
})();
