/* Printing carousel. Artwork must match the exact app card ID and variant key. */
(() => {
  const view = document.getElementById('zoomViewArea');
  const modal = document.getElementById('tcgZoomModal');
  let ctx, selected = 0, panel, artworkNote, paintedKey = 'standard', gesture, epoch = 0;
  const front = () => document.getElementById('tcgZoomImg');
  async function fetchJson(url) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(),6500);
    try {
      const response = await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if (!response.ok) throw Error('Artwork catalogue unavailable');
      return await response.json();
    } finally { clearTimeout(timeout); }
  }
  let setMapRequest;
  let setMapRetryAfter = 0;
  const cardCorpus = window.cardCorpusArtwork;
  const resolveCorpusFront = cardCorpus?.createResolver({
    loadMap: () => {
      if (Date.now() < setMapRetryAfter) return Promise.resolve(null);
      if (!setMapRequest) {
        setMapRequest = fetchJson(new URL('assets/variant-artwork/cardcorpus-sets.json?v=2',document.baseURI))
          .then(data => { if (data?.version !== 1 || !data.sets) throw Error('Unsupported artwork catalogue'); return data; })
          .catch(() => { setMapRequest = null; setMapRetryAfter = Date.now()+30000; return null; });
      }
      return setMapRequest;
    },
    fetchSet: fetchJson,
    displayName: card => getCardDisplayTitle(card)
  });
  const resolveCorpus = resolveCorpusFront && ((card, printing, isDefault, siblings) =>
    resolveCorpusFront(cardCorpus.deltaReignArtworkIdentity(card,getVerifiedDeltaReignVariantNumber),printing,isDefault,siblings));
  let assetsRequest;
  let assetsRetryAfter = 0;
  function artworkManifest() {
    if (assetsRequest) return assetsRequest;
    if (Date.now() < assetsRetryAfter) return Promise.resolve({});
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    assetsRequest = fetch(new URL('assets/variant-artwork/manifest.json?v=6', document.baseURI), {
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
    // Verified CardCorpus fronts use the provider's documented CDN.
    if (typeof value === 'string' && /^https:\/\/img\.cardcorpus\.com\/s1\/(?:240|480|960)\/[a-f0-9]{32}\.avif$/.test(value)) return value;
    // Only visually verified catalogue fronts for exact Sun & Moon promo printings.
    if (typeof value === 'string' &&
        /^https:\/\/tcgplayer-cdn\.tcgplayer\.com\/product\/(?:168212|168213|168246|168247|219066|219067|219106|219107|140165|161463|161464|161465|161466|190940|188320|188321|188322)_in_1000x1000\.jpg$/.test(value)) return value;
    // Verified official Game On! and established Ace Trainer MEP 120 fronts.
    if (value === 'https://asia.pokemon-card.com/sg/wp-content/uploads/sites/6/2026/08/eng_news_card_120mp.png' ||
        value === 'https://www.serebii.net/card/megapromos/120.jpg') return value;
    // Other catalogue scans must be verified, locally published card fronts.
    if (typeof value !== 'string' || !/^(?:images\/|assets\/variant-artwork\/scans\/)[a-z\d][a-z\d/_ -]*\.(?:avif|webp|png|jpe?g)$/i.test(value)) return '';
    return new URL(value, document.baseURI).href;
  }
  // The old render scans omit the numbered circles. Use the exact default
  // non-Holo copy in Sets/Dex thumbnails as well as the enlarged viewer.
  if (typeof SM_PROMO_FRONT_BY_NUMBER !== 'undefined') {
    for (const [number,id] of [['SM127',168212],['SM128',168246]]) {
      const entry = SM_PROMO_FRONT_BY_NUMBER.get(number);
      const url = approvedImageUrl('https://tcgplayer-cdn.tcgplayer.com/product/'+id+'_in_1000x1000.jpg');
      if (entry && url) SM_PROMO_FRONT_BY_NUMBER.set(number,{...entry,front:url});
    }
  }
  // Every carousel slot has its own default front; alternate swipes never modify it.
  // A promoted/demoted slot keeps this layer, so horizontal navigation cannot flash a stamped scan.
  const defaults = new WeakMap();
  function defaultImageFor(baseImg) {
    return defaults.get(baseImg?.closest('.tcg-carousel-card'))?.image || null;
  }
  const defaultSourceFor = baseImg => defaultImageFor(baseImg)?.src || '';
  function refreshDisplayedDefault(slot,card,image) {
    if (Number(slot.dataset.offset) !== 0 || modal.style.display !== 'flex' ||
        slot.classList.contains('variant-artwork-alternate')) return;
    const magnifier = document.getElementById('zoomCardMagnifier');
    const enlarged = document.getElementById('zoomCardMagnifierImage');
    if (image && enlarged && magnifier?.hidden === false) {
      enlarged.src = image.src;
      enlarged.alt = image.alt;
    }
    prepareZoomCardShare(card,image?.src || '');
  }
  function syncDefault(slot,card) {
    const previous = defaults.get(slot);
    const options = card?.id ? getNamedCardVariantDefinitions(card) : [];
    const option = options.find(o=>o.key === 'standard') || options[0];
    const printing = cardCorpus?.uiPrinting(card,option,decodeNamedVariantKey);
    const nativeExact = !!card && (getFossilEditionPair(card) || getVerifiedVintageUnlimitedScan(card));
    const key = printing && !nativeExact && card?.id ? JSON.stringify([
      card.id,card.name,card.number ?? card.localId,card.originalSetId || card.setId || card.set?.id,card.language,printing
    ]) : '';
    if (key && previous?.key === key && (previous.image || previous.pending || previous.retryAfter > Date.now())) return;
    previous?.cancel?.();
    clearTimeout(previous?.placeholderTimer);
    previous?.layer?.remove();
    defaults.delete(slot);
    slot.classList.remove('variant-default-pending','variant-default-ready');
    if (!key || !resolveCorpus) return;
    const entry = {key,pending:true,image:null,layer:null,retryAfter:0,cancel:null};
    defaults.set(slot,entry);
    slot.classList.add('variant-default-pending');
    const current = () => defaults.get(slot) === entry && slot.isConnected;
    entry.placeholderTimer = setTimeout(() => {
      if (current()) slot.classList.remove('variant-default-pending');
    },2300);
    const finish = (image) => {
      if (!current()) return;
      clearTimeout(entry.placeholderTimer);
      entry.pending = false;
      entry.retryAfter = Date.now()+30000;
      slot.classList.remove('variant-default-pending');
      if (!image) return;
      const layer = document.createElement('div');
      layer.className = 'variant-artwork-layer variant-default-layer';
      layer.append(image);
      slot.append(layer);
      entry.layer = layer;
      entry.image = image;
      slot.classList.add('variant-default-ready');
      refreshDisplayedDefault(slot,card,image);
    };
    // Reviewed default fronts prevent a generic provider image from
    // showing the logo of a different printing, including on adjacent cards.
    const reviewedDefault=String(card.id).toLowerCase()+':standard';
    const mayHaveReviewedDefault=/^(?:smp-sm(?:127|128|170|190|198|199|200)|mep-(?:093|120)):standard$/.test(reviewedDefault);
    const scanRequest=mayHaveReviewedDefault ? artworkManifest().then(manifest=>
      approvedImageUrl(manifest[reviewedDefault]?.image) ? manifest[reviewedDefault]
      : resolveCorpus(card,printing,true)) : resolveCorpus(card,printing,true);
    scanRequest.then(scan => {
      if (!current()) return;
      const url = approvedImageUrl(scan?.image);
      if (!url) { finish(null); return; }
      const image = new Image();
      image.alt = card.name;
      image.decoding = 'async';
      image.referrerPolicy = 'no-referrer';
      const settle = (success) => {
        entry.cancel();
        finish(success && image.naturalWidth >= 10 && image.naturalHeight >= 10 ? image : null);
      };
      const timeout = setTimeout(()=>settle(false),6500);
      entry.cancel = () => { clearTimeout(timeout); image.onload = image.onerror = null; entry.cancel = null; };
      image.onload = () => settle(true);
      image.onerror = () => settle(false);
      image.src = url;
    },()=>finish(null));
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
    const card = ctx.card;
    const option = ctx.options[selected];
    if (key === ctx.defaultKey) {
      plot.replaceChildren();
      paintedKey = key;
      panel.parentElement.classList.remove('variant-artwork-alternate');
      prepareZoomCardShare(card,defaultSourceFor(front()));
      return;
    }
    if (key === paintedKey) return;
    // Keep the last genuine art of this card until the new scan decodes.
    const lookupKey = String(card.id).toLowerCase() + ':' + key;
    const fossilScan = getFossilFirstEditionScan(card,option);
    const printing = cardCorpus?.uiPrinting(card,option,decodeNamedVariantKey);
    const showEntry = entry => {
      if (token !== epoch) return;
      const unavailable = () => {
        if (artworkNote) artworkNote.textContent = 'Version artwork not available';
      };
      const imageUrl = approvedImageUrl(entry?.image);
      if (!imageUrl) { unavailable(); return; }
      loadArtwork(imageUrl, label, plot, token, key, unavailable);
    };
    if (fossilScan) showEntry(fossilScan);
    else artworkManifest().then(async manifest => {
      if (token !== epoch) return;
      const fallback = Object.hasOwn(manifest,lookupKey) ? manifest[lookupKey] : null;
      if (approvedImageUrl(fallback?.image)) { showEntry(fallback); return; }
      let exact;
      try { exact = await resolveCorpus?.(card,printing,false,ctx.options.map(o=>cardCorpus.uiPrinting(card,o,decodeNamedVariantKey))); } catch (_) {}
      showEntry(exact || fallback);
    });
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
      const magnifier = document.getElementById('zoomCardMagnifier');
      if (magnifier?.hidden === false) {
        const enlarged = document.getElementById('zoomCardMagnifierImage');
        if (enlarged) { enlarged.src = imageUrl; enlarged.alt = img.alt; }
      }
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
    if (!slot || !card?.id || !printings.length) { clear(); return; }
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
      if (printings.length > 1) slot.classList.add('variant-artwork-eligible');
    }
    if (printings.length > 1) container.querySelectorAll('[data-printing-key]').forEach(row => {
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
  const ownsTarget = el => !!(ctx?.options.length > 1 && panel?.parentElement?.contains(el) &&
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
    clear, rows, ownsTarget, syncDefault, defaultSourceFor,
    showingAlternate: () => !!(panel?.querySelector('.variant-artwork-content img') || defaultImageFor(front())),
    artworkForMagnifier: () => panel?.querySelector('.variant-artwork-content img') || defaultImageFor(front())
  };
})();
