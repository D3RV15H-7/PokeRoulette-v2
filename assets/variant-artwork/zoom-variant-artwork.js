/* Printing carousel. Artwork must match the exact app card ID and variant key. */
(() => {
  const view = document.getElementById('zoomViewArea');
  const modal = document.getElementById('tcgZoomModal');
  let ctx, selected = 0, panel, artworkNote, paintedKey = 'standard', gesture, epoch = 0;
  const front = () => document.getElementById('tcgZoomImg');
  let assetsRequest;
  let assetsRetryAfter = 0;
  function artworkManifest() {
    if (assetsRequest) return assetsRequest;
    if (Date.now() < assetsRetryAfter) return Promise.resolve({});
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    assetsRequest = fetch(new URL('assets/variant-artwork/manifest.json?v=1', document.baseURI), {
      signal:controller.signal, credentials:'same-origin'
    }).then(response => {
      if (!response.ok) throw new Error('Artwork index unavailable');
      return response.json();
    }).then(data => data?.version === 1 ? (data.byVariant || {}) : {}).catch(() => {
      assetsRetryAfter = Date.now() + 30000;
      assetsRequest = null;
      return {};
    }).finally(() => clearTimeout(timer));
    return assetsRequest;
  }
  function approvedImageUrl(value) {
    // Verified CardCorpus Fossil fronts use the provider's documented CDN.
    if (typeof value === 'string' && /^https:\/\/img\.cardcorpus\.com\/s1\/(?:240|480|960)\/[a-f0-9]{32}\.avif$/.test(value)) return value;
    // Other catalogue scans must be verified, locally published card fronts.
    if (typeof value !== 'string' || !/^(?:images\/|assets\/variant-artwork\/scans\/)[a-z\d][a-z\d/_ -]*\.(?:avif|webp|png|jpe?g)$/i.test(value)) return '';
    return new URL(value, document.baseURI).href;
  }
  function catalogReference(value) {
    if (typeof value !== 'string') return '';
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && !url.username && !url.password &&
          ['pennysleeve.app','www.tcgplayer.com'].includes(url.hostname)) return url.href;
    } catch (_) {}
    return '';
  }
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
    if (key === ctx.defaultKey) {
      plot.replaceChildren();
      paintedKey = key;
      panel.parentElement.classList.remove('variant-artwork-alternate');
      prepareZoomCardShare(ctx.card);
      return;
    }
    // Keep the last genuine artwork for this card until another scan loads.
    // A missing scan must never blank the card or stand in for another card.
    if (key === paintedKey) return;
    const lookupKey = String(ctx.card.id).toLowerCase() + ':' + key;
    const fossilScan = getFossilFirstEditionScan(ctx.card,ctx.options[selected]);
    const showEntry = entry => {
      if (token !== epoch) return;
      const reference = catalogReference(entry?.reference);
      const unavailable = () => {
        if (!artworkNote) return;
        artworkNote.textContent = 'Version artwork not available';
        if (reference) {
          const ref = document.createElement('a');
          ref.href = reference; ref.target = '_blank'; ref.rel = 'noopener noreferrer';
          ref.textContent = 'View source';
          artworkNote.append(' · ',ref);
        }
      };
      const imageUrl = approvedImageUrl(entry?.image);
      if (!imageUrl) { unavailable(); return; }
      loadArtwork(imageUrl, label, plot, token, key, unavailable);
    };
    if (fossilScan) showEntry(fossilScan);
    else artworkManifest().then(manifest => showEntry(Object.hasOwn(manifest,lookupKey) ? manifest[lookupKey] : null));
  }
  function loadArtwork(imageUrl, label, plot, token, key, unavailable) {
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
      prepareZoomCardShare(ctx.card,imageUrl);
    };
    const timer = window.setTimeout(() => settle(false), 9000);
    img.onload = () => settle(true);
    img.onerror = () => settle(false);
    img.src = imageUrl;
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
    const enabled = !!card;
    if (enabled && !artworkNote) {
      artworkNote = document.createElement('small');
      artworkNote.className = 'variant-artwork-note';
      artworkNote.setAttribute('role', 'status');
      document.getElementById('zoomVariantArea')?.prepend(artworkNote);
    }
    // Reserve the same space for all cards, even single-print cards.
    if (artworkNote) artworkNote.hidden = !enabled;
  }
  function rows(card, container, options, readOnly) {
    syncArtworkNote(card);
    const printings = options.filter(option => option.key !== 'other');
    const slot = front()?.closest('.tcg-carousel-card');
    if (!slot || !card?.id || printings.length < 2) { clear(); return; }
    const defaultKey = printings.find(p => p.key === 'standard')?.key || printings[0].key;
    const existingKey = ctx?.card.id === card.id && panel?.parentElement === slot ? ctx.options[selected]?.key : null;
    if (!existingKey) clear();
    ctx = {card, options:printings, container, defaultKey};
    selected = Math.max(0, printings.findIndex(p => p.key === (existingKey || defaultKey)));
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
      button.dataset.artworkPreview = printings[index].key;
      button.setAttribute('aria-label', 'Show artwork: ' + printings[index].label);
      const item = row.querySelector('.tcg-zoom-variant-option');
      if (!item) return;
      const label = item.querySelector('.tcg-variant-label');
      if (!label) return;
      button.className = item.className;
      button.dataset.variantKind = item.dataset.variantKind;
      button.append(label);
      if (readOnly) item.replaceWith(button);
      else {
        // Tapping a price/label previews; only the separate tick mutates ownership.
        item.classList.add('variant-artwork-ownership');
        const owned = item.getAttribute('aria-pressed') === 'true';
        const action = (owned ? 'Remove collected: ' : 'Mark collected: ') + printings[index].label;
        item.setAttribute('aria-label',action);
        item.title = action;
        item.before(button);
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
  window.zoomVariantArtwork = {
    clear, rows, ownsTarget,
    showingAlternate: () => !!ctx && paintedKey !== ctx.defaultKey,
    artworkForMagnifier: () => panel?.querySelector('.variant-artwork-content img') || null
  };
})();
