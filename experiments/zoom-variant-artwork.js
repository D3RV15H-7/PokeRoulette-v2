/* Test-branch printing carousel. Artwork sources are keyed to the existing
   card ID + variant key and supplied by the preview, never inferred by name. */
(() => {
  const view = document.getElementById('zoomViewArea');
  const modal = document.getElementById('tcgZoomModal');
  let ctx, selected = 0, panel, artworkNote, paintedKey = 'standard', gesture, epoch = 0;
  const front = () => document.getElementById('tcgZoomImg');
  const isSampleSet = card => String(card?.originalSetId || card?.setId || card?.set?.id || '').toLowerCase() === 'smp';
  const clear = () => {
    ++epoch;
    panel?.parentElement?.classList.remove('variant-artwork-eligible', 'variant-artwork-alternate');
    panel?.remove(); panel = null;
    if (artworkNote) artworkNote.textContent = '';
    ctx = null; gesture = null; selected = 0; paintedKey = 'standard';
  };
  function paint(force = false) {
    if (!ctx || !panel) return;
    const {key,label} = ctx.options[selected];
    const rows = ctx.container.querySelectorAll('[data-printing-key]');
    rows.forEach(row => {
      const active = row.dataset.printingKey === key;
      row.classList.toggle('variant-artwork-current', active);
      row.querySelector('[data-artwork-preview]')?.setAttribute('aria-current', active ? 'true' : 'false');
    });
    const rendered = panel.dataset.printing === key;
    if (rendered && !force) return;
    panel.dataset.printing = key;
    const token = ++epoch;
    const status = panel.querySelector('.variant-artwork-label');
    const plot = panel.querySelector('.variant-artwork-content');
    status.textContent = `${label} · ${selected + 1}/${ctx.options.length}`;
    if (artworkNote) artworkNote.textContent = '';
    if (key === 'standard') {
      plot.replaceChildren();
      paintedKey = 'standard';
      panel.parentElement.classList.remove('variant-artwork-alternate');
      return;
    }
    // Keep the last genuine artwork for this card until another scan loads.
    // A missing scan must never blank the card or stand in for another card.
    if (key === paintedKey) return;
    const unavailable = () => {
      if (artworkNote) artworkNote.textContent = 'Version artwork not available';
    };
    const link = window.pokeRouletteTrialScan?.(ctx.card, ctx.options[selected]);
    if (!link) { unavailable(); return; }
    const img = new Image();
    img.alt = ctx.card.name + ' · ' + label;
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    const settle = (ok) => {
      window.clearTimeout(timer);
      img.onload = img.onerror = null;
      if (token !== epoch) return;
      if (!ok || img.naturalWidth < 10 || img.naturalHeight < 10) {
        unavailable();
        return;
      }
      plot.replaceChildren(img);
      paintedKey = key;
      panel.parentElement.classList.add('variant-artwork-alternate');
    };
    const timer = window.setTimeout(() => settle(false), 9000);
    img.onload = () => settle(true);
    img.onerror = () => settle(false);
    img.src = link.image;
  }
  function choose(index) {
    if (!ctx || zoomCarousel.animating || index < 0 || index >= ctx.options.length || index === selected) return;
    stopZoomAutoplay();
    hideZoomCardMagnifier();
    selected = index;
    paint();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      panel.animate([{opacity:.55}, {opacity:1}], {duration:155, easing:'ease-out'});
  }
  function syncArtworkNote(card) {
    const enabled = isSampleSet(card);
    if (enabled && !artworkNote) {
      artworkNote = document.createElement('small');
      artworkNote.className = 'variant-artwork-note';
      artworkNote.setAttribute('role', 'status');
      document.getElementById('zoomVariantArea')?.prepend(artworkNote);
    }
    // Every card in the trial set gets the same space, even single-print cards.
    if (artworkNote) artworkNote.hidden = !enabled;
  }
  function rows(card, container, options, readOnly) {
    syncArtworkNote(card);
    const printings = options.filter(option => option.key !== 'other');
    const slot = front()?.closest('.tcg-carousel-card');
    if (!slot || !isSampleSet(card) || !printings.some(p => p.key === 'standard') || printings.length < 2) { clear(); return; }
    const existingKey = ctx?.card.id === card.id && panel?.parentElement === slot ? ctx.options[selected]?.key : null;
    if (!existingKey) clear();
    ctx = {card, options:printings, container};
    selected = Math.max(0, printings.findIndex(p => p.key === (existingKey || 'standard')));
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'variant-artwork-layer';
      panel.innerHTML = '<div class="variant-artwork-content"></div><span class="variant-artwork-label" aria-live="polite"></span>';
      slot.append(panel);
      slot.classList.add('variant-artwork-eligible');
    }
    container.querySelectorAll('[data-printing-key]').forEach(row => {
      const index = printings.findIndex(p => p.key === row.dataset.printingKey);
      if (index < 0) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.artworkPreview = '';
      button.setAttribute('aria-label', 'Show artwork: ' + printings[index].label);
      if (readOnly) {
        const item = row.querySelector('.tcg-zoom-variant-option');
        button.className = item.className;
        button.dataset.variantKind = item.dataset.variantKind;
        button.replaceChildren(...item.childNodes);
        item.replaceWith(button);
      } else {
        button.className = 'variant-artwork-button';
        button.textContent = '▣';
        const ebay = row.querySelector('.zoom-variant-ebay');
        if (ebay) ebay.before(button); else row.append(button);
      }
      button.addEventListener('click', event => { event.stopPropagation(); choose(index); });
    });
    paint();
  }
  const ownsTarget = el => !!(ctx && panel?.parentElement?.contains(el) &&
    !el?.closest('button,a') && modal.style.display === 'flex');
  // Capture vertical gestures only on the central artwork. Leave horizontal
  // input to the existing carousel and never listen on the price list.
  view.addEventListener('touchstart', event => {
    gesture = null;
    if (event.touches.length !== 1 || !ownsTarget(event.target)) return;
    const t = event.touches[0];
    gesture = {id:t.identifier,x:t.clientX,y:t.clientY,axis:null};
  }, {capture:true,passive:true});
  const axis = (g, dx, dy) => {
    if (g.axis || Math.max(Math.abs(dx),Math.abs(dy)) < 10) return;
    if (Math.abs(dy) > Math.abs(dx)*1.2) g.axis = 'y';
    else if (Math.abs(dx) > Math.abs(dy)*1.15) g.axis = 'x';
  };
  view.addEventListener('touchmove', event => {
    if (!gesture || event.touches.length !== 1) { gesture = null; return; }
    const t = event.touches[0];
    if (t.identifier !== gesture.id) return;
    axis(gesture,t.clientX-gesture.x,t.clientY-gesture.y);
    if (gesture.axis !== 'y') return;
    zoomCarousel.pointer = null;
    if (event.cancelable) event.preventDefault();
  }, {capture:true,passive:false});
  view.addEventListener('touchend', event => {
    if (!gesture) return;
    const g = gesture; gesture = null;
    const t = Array.from(event.changedTouches).find(t => t.identifier === g.id);
    if (!t) return;
    const dy = t.clientY-g.y;
    axis(g,t.clientX-g.x,dy);
    if (g.axis !== 'y' || Math.abs(dy) < 36) return;
    if (event.cancelable) event.preventDefault();
    zoomCarousel.pointer = null;
    zoomCarousel.ignoreClickUntil = performance.now()+350;
    choose(selected + (dy < 0 ? 1 : -1));
  }, {capture:true,passive:false});
  view.addEventListener('touchcancel', () => {gesture = null;}, {capture:true,passive:true});
  view.addEventListener('keydown', event => {
    if (!ownsTarget(event.target) || !['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    choose(selected + (event.key === 'ArrowUp' ? 1 : -1));
  });
  window.zoomVariantArtworkTrial = {
    clear, rows, ownsTarget,
    showingAlternate: () => !!ctx && paintedKey !== 'standard',
    artworkForMagnifier: () => panel?.querySelector('.variant-artwork-content img') || null
  };
})();
