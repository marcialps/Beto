/* ============================================================
 * BOMBÁSTICO — super ofertas com popup animado
 * ------------------------------------------------------------
 * Persistência: Firestore, documento único
 *   agrovel_data/bombastico  ->  { v: {
 *     product_id, offer_price, product_id_2, offer_price_2, active, updated_at
 *   } }
 * offer_price 0,00 = valor já está na imagem e não é repetido no popup.
 *
 * O documento único garante a regra de negócio: existe UMA configuração
 * ativa por vez, com até DOIS produtos. Ao salvar, a anterior é
 * substituída automaticamente.
 *
 * Com dois produtos o popup dispara uma explosão para cada um e mostra
 * os dois lado a lado, com um único botão de fechar. Cada produto é um
 * link para a página do respectivo item.
 *
 * O componente público é montado em #bombastico-root (root layout) e o painel
 * administrativo é renderizado pelo renderAdminSection() em index.html.
 * ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'agrovel_bombastico_config_v1';
  var SESSION_SEEN_KEY = 'agrovel_bombastico_seen_v1';
  var SESSION_CLOSED_KEY = 'agrovel_bombastico_closed_v1';
  var STYLE_ID = 'bombastico-styles';
  var DELAY_MS = 30000;          // 30s após a entrada no site
  var FUSE_PHASE_MS = 1200;      // 0 - 1.2s: bombas caindo
  var OFFER_PHASE_MS = 1650;     // 1.2s: explosões; 1.65s+: cards
  var BLAST_STAGGER_MS = 130;    // segunda explosão um pouco depois da primeira
  var COMBO_LIMIT = 150;
  var MAX_PRODUCTS = 2;

  var EMPTY_CONFIG = {
    product_id: null,
    offer_price: 0,
    product_id_2: null,
    offer_price_2: 0,
    active: false,
    updated_at: null
  };

  var state = readCache();
  var remoteLoaded = false;
  var loadAttempted = false;
  var loadPromise = null;
  var loadError = null;

  var initialized = false;
  var showDue = false;
  var timer = null;
  var stageTimers = [];
  var popupOpen = false;
  var lastFocus = null;

  var adminProductsCache = null;
  var comboIndexes = { 1: -1, 2: -1 };

  /* ------------------------------------------------------------
   * Utilidades
   * ---------------------------------------------------------- */
  function cloneConfig(cfg) {
    return {
      product_id: cfg && cfg.product_id ? String(cfg.product_id) : null,
      offer_price: Number(cfg && cfg.offer_price) || 0,
      product_id_2: cfg && cfg.product_id_2 ? String(cfg.product_id_2) : null,
      offer_price_2: Number(cfg && cfg.offer_price_2) || 0,
      active: !!(cfg && cfg.active),
      updated_at: (cfg && cfg.updated_at) || null
    };
  }

  function normalizeConfig(raw) {
    raw = raw || {};

    function price(value) {
      var n = Number(value);
      if (!isFinite(n) || n < 0) n = 0;
      return n;
    }

    var id1 = raw.product_id != null ? raw.product_id : raw.productId;
    var price1 = raw.offer_price != null ? raw.offer_price : raw.offerPrice;
    var id2 = raw.product_id_2 != null ? raw.product_id_2 : raw.productId2;
    var price2 = raw.offer_price_2 != null ? raw.offer_price_2 : raw.offerPrice2;

    var cfg = {
      product_id: id1 ? String(id1) : null,
      offer_price: price(price1),
      product_id_2: id2 ? String(id2) : null,
      offer_price_2: price(price2),
      active: raw.active === true || raw.active === 'true' || raw.active === 1,
      updated_at: raw.updated_at || raw.updatedAt || null
    };

    // Nunca repetir o mesmo produto nas duas ofertas.
    if (cfg.product_id_2 && cfg.product_id && cfg.product_id_2 === cfg.product_id) {
      cfg.product_id_2 = null;
      cfg.offer_price_2 = 0;
    }

    // Compatibilidade: se só a segunda oferta foi preenchida, ela vira a primeira.
    if (!cfg.product_id && cfg.product_id_2) {
      cfg.product_id = cfg.product_id_2;
      cfg.offer_price = cfg.offer_price_2;
      cfg.product_id_2 = null;
      cfg.offer_price_2 = 0;
    }

    return cfg;
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalizeConfig(JSON.parse(raw));
    } catch (e) {}
    return cloneConfig(EMPTY_CONFIG);
  }

  function writeCache() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function getDb() {
    try {
      if (window.firebase && firebase.apps && firebase.apps.length) return firebase.firestore();
    } catch (e) {}
    return null;
  }

  function configRef() {
    var db = getDb();
    if (!db) return null;
    return db.collection('agrovel_data').doc('bombastico');
  }

  function escapeHTML(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatBRL(value) {
    var n = Number(value);
    if (!isFinite(n)) n = 0;
    return 'R$ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatPriceNumber(value) {
    var n = Number(value);
    if (!isFinite(n)) n = 0;
    return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function parsePriceInput(text) {
    var digits = String(text == null ? '' : text).replace(/\D/g, '');
    if (!digits) return 0;
    return parseInt(digits, 10) / 100;
  }

  function normalizeText(value) {
    var s = String(value == null ? '' : value);
    try {
      s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    } catch (e) {}
    return s.toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function toast(message, type) {
    try {
      if (typeof showToast === 'function') {
        showToast(message, type || 'success');
        return;
      }
    } catch (e) {}
    try { console.log('[Bombástico] ' + message); } catch (e2) {}
  }

  function currentAdminSection() {
    try { return typeof State !== 'undefined' ? State.adminSection : null; } catch (e) { return null; }
  }

  function currentView() {
    try { return typeof State !== 'undefined' ? String(State.view || '') : ''; } catch (e) { return ''; }
  }

  function rerenderAdminIfNeeded() {
    if (currentAdminSection() !== 'bombastico') return;
    try {
      if (typeof renderAdminSection === 'function') renderAdminSection();
    } catch (e) {}
  }

  function findProduct(list, id) {
    if (!id) return null;
    for (var i = 0; i < (list || []).length; i++) {
      if (list[i] && String(list[i].id) === String(id)) return list[i];
    }
    return null;
  }

  function retrieveProduct(id) {
    if (!id) return null;
    try {
      var list = (typeof DB !== 'undefined' && DB.products) ? (DB.products() || []) : [];
      return findProduct(list, id);
    } catch (e) {
      return null;
    }
  }

  function allProducts() {
    if (adminProductsCache) return adminProductsCache;
    var list = [];
    try {
      if (typeof DB !== 'undefined' && DB.products) list = DB.products() || [];
    } catch (e) {}
    adminProductsCache = list.filter(function (p) {
      return p && p.id && p.name;
    }).sort(function (a, b) {
      return String(a.name).localeCompare(String(b.name), 'pt-BR');
    });
    return adminProductsCache;
  }

  function activeItems(cfg) {
    var items = [];
    if (cfg && cfg.product_id) {
      items.push({ slot: 1, product_id: cfg.product_id, offer_price: Number(cfg.offer_price) || 0 });
    }
    if (cfg && cfg.product_id_2) {
      items.push({ slot: 2, product_id: cfg.product_id_2, offer_price: Number(cfg.offer_price_2) || 0 });
    }
    return items;
  }

  function productCountLabel(total) {
    return total + ' produto' + (total === 1 ? '' : 's') + ' cadastrado' + (total === 1 ? '' : 's') + '. Digite para buscar.';
  }

  function summaryHTML(cfg, products) {
    var items = activeItems(cfg);
    if (!items.length) {
      return 'Nenhuma oferta configurada ainda. Selecione até dois produtos e salve para começar.';
    }

    var parts = items.map(function (item, index) {
      var selected = findProduct(products, item.product_id);
      var name = '<strong class="text-gray-700">' +
        escapeHTML(selected ? selected.name : 'produto não encontrado no catálogo') +
        '</strong>';
      var priceLine = item.offer_price > 0
        ? ' &middot; <strong class="text-red-600">' + formatBRL(item.offer_price) + '</strong>'
        : ' &middot; <strong class="text-gray-600">valor na imagem</strong>';
      var label = items.length > 1
        ? '<span class="text-gray-400 font-bold">' + (index + 1) + '.</span> '
        : '';
      return label + name + priceLine;
    });

    return (items.length > 1 ? 'Ofertas ativas: ' : 'Produto atual: ') +
      parts.join(' <span class="text-gray-300 font-bold">+</span> ');
  }

  // O catálogo chega em lotes: atualiza os comboboxes sem remontar o painel,
  // preservando o texto que o administrador está digitando.
  function refreshProducts() {
    adminProductsCache = null;
    var products = allProducts();

    var counts = document.querySelectorAll('[data-bombastico-product-count]');
    for (var i = 0; i < counts.length; i++) {
      counts[i].textContent = productCountLabel(products.length);
    }

    var summary = document.getElementById('bombastico-summary');
    if (summary) summary.innerHTML = summaryHTML(state, products);

    for (var slot = 1; slot <= MAX_PRODUCTS; slot++) {
      var box = document.getElementById('bombastico-product-options-' + slot);
      var input = document.getElementById('bombastico-product-search-' + slot);
      var hidden = document.getElementById('bombastico-product-id-' + slot);

      // O catálogo pode chegar depois do painel: preenche o nome do produto
      // já salvo sem sobrescrever o que o administrador está digitando.
      if (input && hidden && hidden.value && !input.value) {
        var chosen = findProduct(products, hidden.value);
        if (chosen) input.value = chosen.name;
      }

      if (box && input && !box.classList.contains('hidden')) {
        renderProductOptions(slot, input.value || '');
      }
    }
  }

  /* ------------------------------------------------------------
   * Firestore — leitura / gravação / toggle
   * ---------------------------------------------------------- */
  function loadConfig(force) {
    if (loadPromise) return loadPromise;
    if (remoteLoaded && !force) return Promise.resolve(cloneConfig(state));

    var ref = configRef();
    if (!ref) return Promise.resolve(cloneConfig(state)); // Firebase ainda não inicializado

    loadAttempted = true;
    loadPromise = ref.get().then(function (snap) {
      var data = snap.exists ? (snap.data() || {}) : {};
      var payload = (data && data.v && typeof data.v === 'object') ? data.v : data;
      state = normalizeConfig(payload);
      writeCache();
      remoteLoaded = true;
      loadError = null;
      return cloneConfig(state);
    }).catch(function (err) {
      console.error('Bombástico: falha ao carregar configuração', err);
      loadError = err;
      return cloneConfig(state);
    }).then(function (out) {
      loadPromise = null;
      rerenderAdminIfNeeded();
      return out;
    }, function (err) {
      loadPromise = null;
      rerenderAdminIfNeeded();
      throw err;
    });

    return loadPromise;
  }

  function saveConfig(payload) {
    payload = payload || {};

    var next = normalizeConfig({
      product_id: payload.product_id !== undefined ? payload.product_id : state.product_id,
      offer_price: payload.offer_price !== undefined ? payload.offer_price : state.offer_price,
      product_id_2: payload.product_id_2 !== undefined ? payload.product_id_2 : state.product_id_2,
      offer_price_2: payload.offer_price_2 !== undefined ? payload.offer_price_2 : state.offer_price_2,
      active: payload.active !== undefined ? payload.active : state.active,
      updated_at: new Date().toISOString()
    });

    var ref = configRef();
    if (!ref) return Promise.reject(new Error('Firebase não inicializado. Verifique a conexão.'));

    // Documento único: substitui a configuração anterior (e, portanto, desativa
    // qualquer oferta antiga) em uma única escrita atômica.
    return ref.set({ v: next }).then(function () {
      state = next;
      writeCache();
      remoteLoaded = true;
      loadError = null;
      return cloneConfig(state);
    }).catch(function (err) {
      console.error('Bombástico: falha ao salvar configuração', err);
      throw err;
    });
  }

  // Equivalente ao PATCH /toggle: alterna apenas o estado ativo da configuração.
  function toggleActive() {
    if (!state.product_id) {
      return Promise.reject(new Error('Selecione um produto antes de ativar o serviço.'));
    }
    return saveConfig({ active: !state.active });
  }

  /* ------------------------------------------------------------
   * Sessão do navegador
   * ---------------------------------------------------------- */
  function readSession(key) {
    try { return sessionStorage.getItem(key) === '1'; } catch (e) { return false; }
  }

  function writeSession(key) {
    try { sessionStorage.setItem(key, '1'); } catch (e) {}
  }

  function sessionConsumed() {
    return readSession(SESSION_SEEN_KEY) || readSession(SESSION_CLOSED_KEY);
  }

  function markSeen() {
    writeSession(SESSION_SEEN_KEY);
  }

  function markClosed() {
    writeSession(SESSION_CLOSED_KEY);
    writeSession(SESSION_SEEN_KEY);
  }

  /* ------------------------------------------------------------
   * Estilos compartilhados
   * ---------------------------------------------------------- */
  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;

    var script = document.currentScript;
    if (!script) {
      var scripts = document.getElementsByTagName('script');
      for (var i = scripts.length - 1; i >= 0; i--) {
        if (scripts[i].src && scripts[i].src.indexOf('bombastico.js') >= 0) {
          script = scripts[i];
          break;
        }
      }
    }

    var base = script && script.src ? script.src : (document.baseURI || location.href);
    var href;
    try {
      href = new URL('css/bombastico.css', base).href;
    } catch (e) {
      href = 'css/bombastico.css';
    }

    var link = document.createElement('link');
    link.id = STYLE_ID;
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  /* ------------------------------------------------------------
   * Painel administrativo
   * ---------------------------------------------------------- */
  function toggleSwitch(on) {
    if (typeof toggleSwitchHtml === 'function') {
      return toggleSwitchHtml(!!on, 'Bombastico.toggleFromAdmin()');
    }
    return '<button type="button" onclick="Bombastico.toggleFromAdmin()" style="width:44px;height:24px;border-radius:999px;background:' +
      (on ? '#16a34a' : '#d1d5db') + ';border:none;position:relative;cursor:pointer;flex-shrink:0">' +
      '<span style="position:absolute;top:4px;left:' + (on ? '24px' : '4px') + ';width:16px;height:16px;border-radius:999px;background:#fff"></span>' +
      '</button>';
  }

  function normalizeSlot(slot) {
    return String(slot) === '2' ? 2 : 1;
  }

  function productSlotHTML(slot, productId, price, products, title, badge, required) {
    var selected = findProduct(products, productId);
    var badgeClass = required ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500';
    var numberClass = required ? 'bg-green-600' : 'bg-gray-400';

    return '<div class="rounded-2xl border border-gray-100 bg-gray-50 p-4">' +
      '<div class="flex items-center justify-between gap-2 mb-3">' +
        '<span class="text-sm font-bold text-gray-700 flex items-center gap-2">' +
          '<span class="w-6 h-6 rounded-lg ' + numberClass + ' text-white text-xs font-black flex items-center justify-center">' + slot + '</span>' +
          title +
        '</span>' +
        '<span class="text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ' + badgeClass + '">' + badge + '</span>' +
      '</div>' +

      '<label for="bombastico-product-search-' + slot + '" class="text-sm font-medium text-gray-600 mb-1.5 block">Produto' + (required ? ' *' : '') + '</label>' +
      '<div id="bombastico-combo-' + slot + '" data-bombastico-combo class="relative">' +
        '<i class="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none"></i>' +
        '<input id="bombastico-product-search-' + slot + '" type="text" role="combobox" aria-expanded="false" aria-controls="bombastico-product-options-' + slot + '" aria-autocomplete="list" autocomplete="off"' +
          ' value="' + escapeHTML(selected ? selected.name : '') + '"' +
          ' placeholder="Digite o nome do produto..."' +
          ' onfocus="bombasticoOpenProducts(' + slot + ')" oninput="bombasticoFilterProducts(' + slot + ', this.value)"' +
          ' onkeydown="bombasticoSearchKeydown(' + slot + ', event)" onblur="bombasticoCloseProductsSoon(' + slot + ')"' +
          ' class="w-full pl-11 pr-11 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none text-sm text-gray-800 bg-white">' +
        '<input id="bombastico-product-id-' + slot + '" type="hidden" value="' + escapeHTML(productId || '') + '">' +
        '<button type="button" onclick="bombasticoClearProduct(' + slot + ')" aria-label="Limpar produto da oferta ' + slot + '"' +
          ' class="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 flex items-center justify-center transition-colors">' +
          '<i class="fas fa-times text-xs"></i></button>' +
        '<div id="bombastico-product-options-' + slot + '" role="listbox" aria-label="Produtos cadastrados" class="bombastico-combo-options hidden"></div>' +
      '</div>' +
      '<p data-bombastico-product-count class="text-xs text-gray-400 mt-1.5">' + productCountLabel(products.length) + '</p>' +

      '<label for="bombastico-offer-price-' + slot + '" class="text-sm font-medium text-gray-600 mb-1.5 mt-3 block">Valor da oferta</label>' +
      '<div class="relative">' +
        '<span class="absolute left-4 top-1/2 -translate-y-1/2 text-green-700 font-bold text-base pointer-events-none">R$</span>' +
        '<input id="bombastico-offer-price-' + slot + '" type="text" inputmode="numeric" autocomplete="off"' +
          ' value="' + escapeHTML(price ? formatPriceNumber(price) : '') + '"' +
          ' placeholder="0,00" oninput="bombasticoPriceMask(this)"' +
          ' class="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none text-base font-bold text-gray-900 bg-white">' +
      '</div>' +
      '<p class="text-xs text-gray-400 mt-1.5 leading-relaxed">' +
        (required
          ? 'O valor aparece em destaque no popup. Deixe <strong class="text-gray-500">0,00</strong> para usar o preço da imagem.'
          : 'Opcional. Preencha apenas se quiser destacar um valor para este produto.') +
      '</p>' +
    '</div>';
  }

  function renderAdminPage() {
    adminProductsCache = null;
    comboIndexes[1] = -1;
    comboIndexes[2] = -1;

    var cfg = state;
    var active = !!cfg.active;
    var products = allProducts();
    var items = activeItems(cfg);

    if (!remoteLoaded && !loadPromise && !loadAttempted) {
      loadConfig().then(function () { rerenderAdminIfNeeded(); });
    }

    var syncLine = '';
    if (loadError) {
      syncLine = '<span class="text-xs font-medium text-red-600"><i class="fas fa-exclamation-circle mr-1"></i>Não foi possível sincronizar. ' +
        '<button type="button" onclick="bombasticoRetryLoad()" class="underline font-bold hover:text-red-700">Tentar novamente</button></span>';
    } else if (!remoteLoaded) {
      syncLine = '<span class="text-xs font-medium text-amber-600"><i class="fas fa-spinner fa-spin mr-1"></i>Sincronizando configuração...</span>';
    } else {
      syncLine = '<span class="text-xs font-medium text-green-600"><i class="fas fa-check-circle mr-1"></i>Configuração sincronizada</span>';
    }

    var statusPill = active
      ? '<span class="inline-flex items-center gap-1.5 text-xs font-bold text-green-700 bg-green-100 px-2.5 py-1 rounded-full"><i class="fas fa-circle" style="font-size:7px"></i>Ativado</span>'
      : '<span class="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full"><i class="fas fa-circle" style="font-size:7px"></i>Desativado</span>';

    var summary = summaryHTML(cfg, products);

    var warning = active
      ? '<div class="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-amber-900">' +
          '<div class="w-9 h-9 rounded-xl bg-amber-200 text-amber-700 flex items-center justify-center flex-shrink-0"><i class="fas fa-clock"></i></div>' +
          '<div><div class="text-sm font-bold">Serviço ativo</div>' +
          '<p class="text-sm leading-relaxed text-amber-800 mt-0.5">' +
            (items.length > 1
              ? 'As duas ofertas aparecerão como Bombástico no site após 30s da visita, lado a lado e com uma explosão para cada.'
              : 'A oferta aparecerá como Bombástico no site após 30s da visita.') +
          '</p></div>' +
        '</div>'
      : '';

    return '<div class="p-4 md:p-8 fade-in max-w-4xl">' +
      '<div class="mb-6">' +
        '<h1 class="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2"><i class="fas fa-bomb text-amber-500"></i>Bombástico</h1>' +
        '<p class="text-gray-400 text-sm mt-1">Configure até duas super ofertas que explodem na tela do cliente 30 segundos após a visita.</p>' +
      '</div>' +

      '<div class="bg-white rounded-2xl p-4 md:p-5 shadow-sm border border-gray-100 mb-6">' +
        '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">' +
          '<div class="flex items-center gap-3 min-w-0">' +
            '<div class="w-11 h-11 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0"><i class="fas fa-bolt text-lg"></i></div>' +
            '<div class="min-w-0">' +
              '<div class="flex items-center gap-2 flex-wrap"><span class="font-bold text-gray-800">Ativar serviço</span>' + statusPill + '</div>' +
              '<div id="bombastico-summary" class="text-xs text-gray-400 mt-0.5">' + summary + '</div>' +
            '</div>' +
          '</div>' +
          '<div id="bombastico-toggle-wrap" class="flex items-center gap-3 flex-shrink-0">' + toggleSwitch(active) + '</div>' +
        '</div>' +
        '<div class="mt-3 pt-3 border-t border-gray-50">' + syncLine + '</div>' +
      '</div>' +

      warning +

      '<div class="bg-white rounded-2xl p-5 md:p-6 shadow-sm border border-gray-100">' +
        '<div class="flex items-start gap-3 mb-5">' +
          '<div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0"><i class="fas fa-bomb"></i></div>' +
          '<div>' +
            '<h2 class="font-bold text-gray-800">Configuração das super ofertas</h2>' +
            '<p class="text-xs text-gray-400 mt-0.5 leading-relaxed">Cadastre até dois produtos. Com dois ativos, o popup mostra um ao lado do outro, dispara uma explosão para cada e usa um único botão de fechar.</p>' +
          '</div>' +
        '</div>' +

        '<form onsubmit="bombasticoSave(event)" novalidate class="space-y-5">' +
          '<div class="grid gap-4 md:grid-cols-2">' +
            productSlotHTML(1, cfg.product_id, cfg.offer_price, products, 'Oferta 1', 'Obrigatório', true) +
            productSlotHTML(2, cfg.product_id_2, cfg.offer_price_2, products, 'Oferta 2', 'Opcional', false) +
          '</div>' +

          '<p class="text-xs text-gray-400 leading-relaxed">Cada produto é clicável no popup e abre a página do respectivo item. O segundo produto é opcional; deixe em branco para manter uma oferta única.</p>' +

          '<div class="flex flex-col sm:flex-row gap-3 pt-1">' +
            '<button id="bombastico-save-btn" type="submit" class="bg-green-600 hover:bg-green-500 text-white font-bold px-6 py-3 rounded-xl transition-colors flex items-center justify-center gap-2">' +
              '<i class="fas fa-save"></i>Salvar</button>' +
            '<button type="button" onclick="bombasticoReloadConfig()" class="px-6 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600 font-medium transition-colors flex items-center justify-center gap-2">' +
              '<i class="fas fa-rotate-right"></i>Recarregar</button>' +
          '</div>' +
        '</form>' +
      '</div>' +
    '</div>';
  }

  function retryLoadFromAdmin() {
    loadError = null;
    loadAttempted = false;
    return loadConfig(true).then(function () {
      rerenderAdminIfNeeded();
      return !loadError;
    }).catch(function () {
      rerenderAdminIfNeeded();
      return false;
    });
  }

  function reloadConfigFromAdmin() {
    retryLoadFromAdmin().then(function (ok) {
      toast(
        ok ? 'Configuração do Bombástico atualizada.' : 'Não foi possível recarregar a configuração do Bombástico.',
        ok ? 'info' : 'error'
      );
    });
  }

  /* ------------------------------------------------------------
   * Combobox de produtos (duas ofertas)
   * ---------------------------------------------------------- */
  function productInput(slot) {
    return document.getElementById('bombastico-product-search-' + normalizeSlot(slot));
  }

  function productHidden(slot) {
    return document.getElementById('bombastico-product-id-' + normalizeSlot(slot));
  }

  function productBox(slot) {
    return document.getElementById('bombastico-product-options-' + normalizeSlot(slot));
  }

  function openProducts(slot) {
    slot = normalizeSlot(slot);
    var input = productInput(slot);
    var box = productBox(slot);
    if (!input || !box) return;

    closeProducts(slot === 1 ? 2 : 1);
    box.classList.remove('hidden');
    input.setAttribute('aria-expanded', 'true');
    renderProductOptions(slot, '');
  }

  function closeProducts(slot) {
    if (slot === undefined || slot === null) {
      closeProducts(1);
      closeProducts(2);
      return;
    }

    slot = normalizeSlot(slot);
    var input = productInput(slot);
    var box = productBox(slot);
    if (input) {
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }
    if (box) box.classList.add('hidden');
    comboIndexes[slot] = -1;
  }

  function closeProductsSoon(slot) {
    setTimeout(function () { closeProducts(slot); }, 160);
  }

  function renderProductOptions(slot, query) {
    slot = normalizeSlot(slot);
    var box = productBox(slot);
    if (!box) return;

    var hidden = productHidden(slot);
    var selectedId = hidden ? String(hidden.value || '') : '';
    var list = allProducts();
    var q = normalizeText(query);
    if (q) {
      list = list.filter(function (p) { return normalizeText(p.name).indexOf(q) >= 0; });
    }

    var total = list.length;
    var shown = list.slice(0, COMBO_LIMIT);
    comboIndexes[slot] = -1;

    if (!shown.length) {
      box.innerHTML = '<div class="bombastico-combo-note">Nenhum produto encontrado.</div>';
      return;
    }

    var html = shown.map(function (p, index) {
      var isSelected = String(p.id) === selectedId;
      return '<button type="button" id="bombastico-opt-' + slot + '-' + index + '" role="option" aria-selected="' + (isSelected ? 'true' : 'false') + '"' +
        ' data-bombastico-product-option="' + escapeHTML(p.id) + '"' +
        ' data-bombastico-slot="' + slot + '"' +
        ' class="bombastico-combo-option' + (isSelected ? ' is-selected' : '') + '">' + escapeHTML(p.name) + '</button>';
    }).join('');

    if (total > COMBO_LIMIT) {
      html += '<div class="bombastico-combo-note">Mostrando ' + COMBO_LIMIT + ' de ' + total + '. Digite para refinar a busca.</div>';
    }
    box.innerHTML = html;
  }

  function filterProducts(slot, value) {
    slot = normalizeSlot(slot);
    var box = productBox(slot);
    var input = productInput(slot);
    if (!box || !input) return;

    // Se o texto digitado não corresponde mais ao produto escolhido, invalida
    // a seleção: evita salvar sem querer o produto anterior.
    var hidden = productHidden(slot);
    if (hidden && hidden.value) {
      var chosen = findProduct(allProducts(), hidden.value);
      if (!chosen || normalizeText(chosen.name) !== normalizeText(value)) hidden.value = '';
    }

    if (box.classList.contains('hidden')) {
      box.classList.remove('hidden');
      input.setAttribute('aria-expanded', 'true');
    }
    renderProductOptions(slot, value || '');
  }

  function selectProduct(slot, id) {
    slot = normalizeSlot(slot);
    var product = findProduct(allProducts(), id);
    if (!product) return;

    var input = productInput(slot);
    var hidden = productHidden(slot);
    if (input) input.value = product.name;
    if (hidden) hidden.value = product.id;
    closeProducts(slot);

    // O mesmo produto não pode ocupar as duas ofertas: limpa a outra.
    var otherSlot = slot === 1 ? 2 : 1;
    var otherHidden = productHidden(otherSlot);
    if (otherHidden && String(otherHidden.value) === String(product.id)) {
      otherHidden.value = '';
      var otherInput = productInput(otherSlot);
      if (otherInput) otherInput.value = '';
    }
  }

  function clearProduct(slot) {
    slot = normalizeSlot(slot);
    var input = productInput(slot);
    var hidden = productHidden(slot);
    if (input) input.value = '';
    if (hidden) hidden.value = '';
    closeProducts(slot);
    if (input) input.focus();
  }

  function updateComboHighlight(slot, options) {
    slot = normalizeSlot(slot);
    var input = productInput(slot);
    var index = comboIndexes[slot];

    options.forEach(function (opt, i) {
      var on = i === index;
      opt.classList.toggle('is-highlighted', on);
      if (on && input) input.setAttribute('aria-activedescendant', opt.id);
    });

    if (index >= 0 && options[index]) {
      try { options[index].scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }
    if (index < 0 && input) input.removeAttribute('aria-activedescendant');
  }

  function searchKeydown(slot, event) {
    if (!event) return;
    slot = normalizeSlot(slot);

    if (event.key === 'Escape') {
      event.preventDefault();
      closeProducts(slot);
      return;
    }

    var box = productBox(slot);
    if (!box || box.classList.contains('hidden')) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        openProducts(slot);
      }
      return;
    }

    var options = Array.prototype.slice.call(box.querySelectorAll('[data-bombastico-product-option]'));
    if (!options.length) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (event.key === 'ArrowDown') {
        comboIndexes[slot] = Math.min(comboIndexes[slot] + 1, options.length - 1);
      } else {
        comboIndexes[slot] = Math.max(comboIndexes[slot] - 1, 0);
      }
      updateComboHighlight(slot, options);
      return;
    }

    if (event.key === 'Enter' && comboIndexes[slot] >= 0 && options[comboIndexes[slot]]) {
      event.preventDefault();
      selectProduct(slot, options[comboIndexes[slot]].getAttribute('data-bombastico-product-option'));
    }
  }

  function priceMask(input) {
    if (!input) return;
    var digits = String(input.value || '').replace(/\D/g, '');
    if (digits.length > 11) digits = digits.slice(0, 11);
    input.value = digits ? formatPriceNumber(parseInt(digits, 10) / 100) : '';
  }

  function readProductSlot(slot) {
    var hidden = productHidden(slot);
    var priceInput = document.getElementById('bombastico-offer-price-' + normalizeSlot(slot));
    return {
      product_id: hidden ? String(hidden.value || '').trim() : '',
      offer_price: priceInput ? parsePriceInput(priceInput.value) : 0
    };
  }

  function saveFromAdmin(event) {
    if (event && event.preventDefault) event.preventDefault();

    var first = readProductSlot(1);
    var second = readProductSlot(2);

    if (!first.product_id) {
      toast('Selecione o produto da Oferta 1 para a super oferta.', 'warn');
      return;
    }
    if (second.product_id && String(second.product_id) === String(first.product_id)) {
      toast('Escolha dois produtos diferentes para as ofertas.', 'warn');
      return;
    }

    var button = document.getElementById('bombastico-save-btn');
    if (button) {
      button.disabled = true;
      button.innerHTML = '<i class="fas fa-spinner fa-spin"></i>Salvando...';
    }

    saveConfig({
      product_id: first.product_id,
      offer_price: first.offer_price,
      product_id_2: second.product_id || null,
      offer_price_2: second.product_id ? second.offer_price : 0,
      active: state.active
    }).then(function (cfg) {
      var count = activeItems(cfg).length;
      toast(
        'Bombástico salvo com sucesso! ' +
        (count > 1 ? 'Duas ofertas configuradas.' : 'Uma oferta configurada.') +
        (cfg.active ? ' O serviço está ativo.' : ''),
        'success'
      );
      rerenderAdminIfNeeded();
    }).catch(function (err) {
      console.error('Bombástico: erro ao salvar', err);
      toast('Não foi possível salvar o Bombástico. Verifique a conexão e tente novamente.', 'error');
      if (button) {
        button.disabled = false;
        button.innerHTML = '<i class="fas fa-save"></i>Salvar';
      }
    });
  }

  function toggleFromAdmin() {
    var wrap = document.getElementById('bombastico-toggle-wrap');
    var button = wrap ? wrap.querySelector('button') : null;
    if (button) button.disabled = true;

    var ready = remoteLoaded ? Promise.resolve(cloneConfig(state)) : loadConfig();
    ready.then(function () {
      if (!state.product_id) {
        toast('Selecione um produto antes de ativar o serviço.', 'warn');
        rerenderAdminIfNeeded();
        return;
      }
      return toggleActive().then(function (cfg) {
        toast(
          cfg.active
            ? 'Bombástico ativado! O popup aparecerá após 30s da visita.'
            : 'Bombástico desativado.',
          'success'
        );
        rerenderAdminIfNeeded();
      });
    }).catch(function (err) {
      console.error('Bombástico: erro ao alternar estado', err);
      toast('Não foi possível alterar o estado do Bombástico. Tente novamente.', 'error');
      rerenderAdminIfNeeded();
    });
  }

  /* ------------------------------------------------------------
   * Componente público — popup animado
   * ---------------------------------------------------------- */
  function bombSVG(uid) {
    uid = String(uid || '1');
    var bodyId = 'bombasticoBody' + uid;
    var fuseId = 'bombasticoFuse' + uid;
    var glowId = 'bombasticoSparkGlow' + uid;

    return '<svg class="bombastico-bomb" viewBox="0 0 140 150" aria-hidden="true" focusable="false">' +
      '<defs>' +
        '<radialGradient id="' + bodyId + '" cx="32%" cy="28%" r="78%">' +
          '<stop offset="0%" stop-color="#6ee7b7"></stop>' +
          '<stop offset="38%" stop-color="#02a95c"></stop>' +
          '<stop offset="100%" stop-color="#014d2c"></stop>' +
        '</radialGradient>' +
        '<linearGradient id="' + fuseId + '" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#fbd341"></stop>' +
          '<stop offset="100%" stop-color="#fde482"></stop>' +
        '</linearGradient>' +
        '<filter id="' + glowId + '" x="-120%" y="-120%" width="340%" height="340%">' +
          '<feGaussianBlur stdDeviation="3.2" result="blur"></feGaussianBlur>' +
          '<feMerge><feMergeNode in="blur"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge>' +
        '</filter>' +
      '</defs>' +
      '<g class="bombastico-bomb-shake">' +
        '<path class="bombastico-fuse" d="M89 49 C105 35, 105 19, 92 12" fill="none" stroke="url(#' + fuseId + ')" stroke-width="6" stroke-linecap="round"></path>' +
        '<rect x="76" y="36" width="24" height="17" rx="5" transform="rotate(40 88 44)" fill="#045c38" stroke="#01291a" stroke-width="2"></rect>' +
        '<circle cx="58" cy="96" r="44" fill="url(#' + bodyId + ')"></circle>' +
        '<circle cx="42" cy="79" r="12" fill="rgba(255,255,255,.2)"></circle>' +
        '<circle cx="43" cy="80" r="5" fill="rgba(255,255,255,.28)"></circle>' +
        '<g class="bombastico-spark" filter="url(#' + glowId + ')">' +
          '<circle cx="92" cy="11" r="8" fill="#fbd341"></circle>' +
          '<path d="M92 -5 L97 6 L108 11 L97 15 L92 27 L87 15 L76 11 L87 6 Z" fill="#fde482"></path>' +
        '</g>' +
      '</g>' +
    '</svg>';
  }

  function stageMarkup(entries) {
    var count = entries.length;
    var bombs = entries.map(function (entry, index) {
      return '<div class="bombastico-bomb-slot" data-bombastico-bomb-slot="' + (index + 1) + '">' +
        '<div class="bombastico-bomb-wrap">' + bombSVG(index + 1) + '</div>' +
      '</div>';
    }).join('');

    // A barra abaixo do texto acompanha o tempo do estopim (FUSE_PHASE_MS),
    // dando ao visitante uma pista visual de que algo vai acontecer.
    return '<div class="bombastico-stage" data-count="' + count + '">' +
      '<div class="bombastico-glow" aria-hidden="true"></div>' +
      '<div class="bombastico-bombs">' + bombs + '</div>' +
      '<div class="bombastico-teaser">' +
        '<span>Prepare-se...</span>' +
        '<strong>' + (count > 1 ? 'Duas super ofertas estão chegando' : 'Uma super oferta está chegando') + '</strong>' +
        '<span class="bombastico-fuse-bar" aria-hidden="true"><i></i></span>' +
      '</div>' +
    '</div>';
  }

  function particlesMarkup() {
    var colors = ['#fde482', '#fbd341', '#fbbf24', '#5eead4', '#34d399', '#ffffff', '#a7f3d0'];
    var parts = [];
    var dots = 22;
    var i;

    for (i = 0; i < dots; i++) {
      var angle = (Math.PI * 2 * i) / dots + (Math.random() - 0.5) * 0.5;
      var distance = 90 + Math.random() * 220;
      var tx = (Math.cos(angle) * distance).toFixed(1);
      var ty = (Math.sin(angle) * distance * 0.9).toFixed(1);
      var size = (3.5 + Math.random() * 8).toFixed(1);
      var color = colors[i % colors.length];
      var duration = (0.7 + Math.random() * 0.55).toFixed(2);
      var delay = (Math.random() * 0.06).toFixed(2);
      var rot = Math.round(Math.random() * 360);
      var radius = i % 4 === 0 ? '2px' : '999px';

      parts.push('<span class="bombastico-particle" style="--bomb-c:' + color +
        ';--tx:' + tx + 'px;--ty:' + ty + 'px;--bomb-rot:' + rot + 'deg;--bomb-dur:' + duration +
        's;animation-delay:' + delay + 's;width:' + size + 'px;height:' + size + 'px;border-radius:' + radius + '"></span>');
    }

    var streaks = 12;
    for (i = 0; i < streaks; i++) {
      var a = (Math.PI * 2 * i) / streaks + (Math.random() - 0.5) * 0.35;
      var dist = 120 + Math.random() * 190;
      var deg = (a * 180 / Math.PI + 90).toFixed(1);
      var color2 = colors[(i + 2) % colors.length];
      var dur2 = (0.55 + Math.random() * 0.35).toFixed(2);
      var delay2 = (Math.random() * 0.05).toFixed(2);

      parts.push('<span class="bombastico-spark-line" style="--bomb-c:' + color2 +
        ';--rot:' + deg + 'deg;--dist:' + dist.toFixed(0) + 'px;--bomb-dur:' + dur2 +
        's;animation-delay:' + delay2 + 's"></span>');
    }

    return parts.join('');
  }

  function blastMarkup() {
    return '<span class="bombastico-blast-glow"></span>' +
      '<span class="bombastico-blast-smoke"></span>' +
      '<span class="bombastico-blast-smoke bombastico-blast-smoke-late"></span>' +
      '<span class="bombastico-blast-flash"></span>' +
      '<span class="bombastico-blast-rays"></span>' +
      '<span class="bombastico-blast-ring"></span>' +
      '<span class="bombastico-blast-ring bombastico-blast-ring-2"></span>' +
      '<span class="bombastico-blast-core"></span>' +
      '<span class="bombastico-blast-particles">' + particlesMarkup() + '</span>';
  }

  function explosionPhase(overlay, entries) {
    if (!overlay || !popupOpen) return;
    var fx = overlay.querySelector('.bombastico-fx');
    if (!fx) return;

    overlay.classList.add('is-exploding');
    fx.classList.add('is-shaking');

    var slots = overlay.querySelectorAll('[data-bombastico-bomb-slot]');
    var fxRect = fx.getBoundingClientRect();

    for (var i = 0; i < slots.length; i++) {
      (function (slot, index) {
        var create = function () {
          if (!popupOpen) return;
          var rect = slot.getBoundingClientRect();
          var blast = document.createElement('div');
          blast.className = 'bombastico-blast';
          blast.style.left = (rect.left + rect.width / 2 - fxRect.left) + 'px';
          blast.style.top = (rect.top + rect.height / 2 - fxRect.top) + 'px';
          blast.innerHTML = blastMarkup();
          fx.appendChild(blast);

          stageTimers.push(setTimeout(function () {
            if (blast.parentNode) blast.parentNode.removeChild(blast);
          }, 1500));
        };

        if (index === 0) create();
        else stageTimers.push(setTimeout(create, BLAST_STAGGER_MS * index));
      })(slots[i], i);
    }
  }

  function openOffer(productId) {
    closePopup();
    if (productId && typeof navigate === 'function') {
      try { navigate('product', { productId: String(productId) }); } catch (e) {}
    }
  }

  function closePopup() {
    if (!popupOpen) return;
    markClosed();
    popupOpen = false;
    clearStageTimers();

    var root = document.getElementById('bombastico-root');
    if (root) root.innerHTML = '';
    document.body.classList.remove('bombastico-open');
    document.removeEventListener('keydown', onKeydown, true);

    if (lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) { try { lastFocus.focus(); } catch (e2) {} }
    }
    lastFocus = null;
  }

  function onKeydown(event) {
    if (!popupOpen || !event) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closePopup();
      return;
    }
    if (event.key !== 'Tab') return;

    var modal = document.querySelector('#bombastico-root .bombastico-modal');
    if (!modal) return;
    var focusables = Array.prototype.slice.call(
      modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
    if (!focusables.length) return;

    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function offerMarkup(entry, index) {
    var product = entry.product;
    var offer = Number(entry.offer_price) || 0;

    var imageSrc = '';
    try {
      if (typeof productCardImgSrc === 'function') imageSrc = productCardImgSrc(product) || '';
    } catch (e) {}
    if (!imageSrc && product.images && product.images[0]) imageSrc = product.images[0];
    if (!imageSrc && product.thumbs && product.thumbs[0]) imageSrc = product.thumbs[0];

    var focal = '';
    try {
      if (typeof imgFocal === 'function') focal = imgFocal(product, 0) || '';
    } catch (e) {}

    var isIdbImage = String(imageSrc).indexOf('idb:') === 0;
    var image = '';
    if (imageSrc) {
      var imgAttrs = 'class="bombastico-product-img" alt="' + escapeHTML(product.name) + '" loading="eager" decoding="async" style="' + focal + '"' +
        ' onload="this.closest(\'.bombastico-media\').classList.add(\'has-image\')"' +
        ' onerror="this.style.display=\'none\';this.closest(\'.bombastico-media\').classList.remove(\'has-image\')"';
      if (isIdbImage) {
        // Foto ainda presa no IndexedDB local: resolveIdbMedia() define o src.
        image = '<img data-idb="' + escapeHTML(imageSrc) + '" ' + imgAttrs + '>';
      } else {
        image = '<img src="' + escapeHTML(imageSrc) + '" ' + imgAttrs + '>';
      }
    }

    // Mesma foto, desfocada, preenchendo o fundo do painel: a imagem do
    // produto fica inteira (contain) e mesmo assim o card nao fica vazio.
    var mediaBg = imageSrc && !isIdbImage
      ? '<span class="bombastico-media-bg" style="background-image:url(' + escapeHTML(imageSrc) + ')" aria-hidden="true"></span>'
      : '';

    // Com oferta em 0,00 o valor já está na imagem: não repete nada abaixo dela.
    var price = offer > 0
      ? '<span class="bombastico-price-block">' +
          '<span class="bombastico-price-label">por</span>' +
          '<span class="bombastico-price" id="bombastico-price-' + index + '">' +
            formatBRL(offer).replace(/^R\$\s*/, '<span class="bombastico-price-currency">R$</span> ') +
          '</span>' +
        '</span>'
      : '';

    return '<button type="button" class="bombastico-offer" data-bombastico-offer="' + escapeHTML(entry.product_id) + '"' +
        ' title="Ver oferta" aria-label="Ver oferta de ' + escapeHTML(product.name) + '">' +
      '<span class="bombastico-media' + (imageSrc && !isIdbImage ? ' has-image' : '') + '">' +
        mediaBg +
        '<span class="bombastico-burst" aria-hidden="true"></span>' +
        '<span class="bombastico-product-frame">' +
          '<span class="bombastico-media-fallback" aria-hidden="true"><i class="fas fa-box-open"></i></span>' +
          image +
        '</span>' +
      '</span>' +
      '<span class="bombastico-content">' +
        '<span class="bombastico-product-name" id="bombastico-title-' + index + '">' + escapeHTML(product.name) + '</span>' +
        price +
      '</span>' +
    '</button>';
  }

  function cardMarkup(entries) {
    var multi = entries.length > 1;
    var cols = entries.map(function (entry, index) {
      return '<div class="bombastico-offer-col">' + offerMarkup(entry, index + 1) + '</div>';
    }).join('');
    var dots = multi
      ? '<div class="bombastico-dots" aria-label="Escolher oferta">' +
          entries.map(function (entry, index) {
            return '<button type="button" class="bombastico-dot' + (index === 0 ? ' is-active' : '') +
              '" data-bombastico-dot="' + index + '" aria-label="Oferta ' + (index + 1) + '"' +
              (index === 0 ? ' aria-current="true"' : '') + '></button>';
          }).join('') +
        '</div>'
      : '';

    return '<button type="button" class="bombastico-close" data-bombastico-close aria-label="Fechar ofertas" title="Fechar">' +
        '<svg class="bombastico-close-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"></path>' +
        '</svg>' +
      '</button>' +
      '<div class="bombastico-deal' + (multi ? ' bombastico-deal--multi' : '') + '">' +
        '<div class="bombastico-cards">' + cols + '</div>' +
        dots +
      '</div>';
  }

  function offerPhase(overlay, entries) {
    if (!overlay || !popupOpen || !entries.length) return;

    // Mantém a explosão viva por instantes atrás dos produtos: os cards entram
    // no mesmo centro/foco das bombas, emendando o clarão com a revelação.
    var fx = overlay.querySelector('.bombastico-fx');
    if (fx) {
      stageTimers.push(setTimeout(function () {
        if (fx.parentNode) fx.remove();
      }, 1100));
    }

    var multi = entries.length > 1;
    var modal = document.createElement('div');
    modal.className = 'bombastico-modal' + (multi ? ' bombastico-modal--multi' : '');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', multi ? 'Duas super ofertas Bombástico' : 'Super oferta Bombástico');
    modal.innerHTML = cardMarkup(entries);

    overlay.appendChild(modal);
    try { if (typeof resolveIdbMedia === 'function') resolveIdbMedia(modal); } catch (e) {}

    // Com duas ofertas, o modal vira um carrossel no celular (scroll lateral
    // com encaixe) e um grid lado a lado no desktop. As bolinhas e o contador
    // mostram qual oferta está em foco.
    if (multi) {
      var cards = modal.querySelector('.bombastico-cards');
      var cardCols = modal.querySelectorAll('.bombastico-offer-col');
      var dots = modal.querySelectorAll('[data-bombastico-dot]');

      function syncOffer(index) {
        for (var d = 0; d < dots.length; d++) {
          dots[d].classList.toggle('is-active', d === index);
          if (d === index) dots[d].setAttribute('aria-current', 'true');
          else dots[d].removeAttribute('aria-current');
        }
      }

      if (cards && cardCols.length) {
        cards.addEventListener('scroll', function () {
          var cardsLeft = cards.getBoundingClientRect().left;
          var best = 0;
          var bestDistance = Infinity;
          for (var i = 0; i < cardCols.length; i++) {
            var distance = Math.abs(cardCols[i].getBoundingClientRect().left - cardsLeft);
            if (distance < bestDistance) { bestDistance = distance; best = i; }
          }
          syncOffer(best);
        }, { passive: true });

        for (var i = 0; i < dots.length; i++) {
          (function (dot, index) {
            dot.addEventListener('click', function (event) {
              event.preventDefault();
              try { cards.scrollTo({ left: cardCols[index].offsetLeft, behavior: 'smooth' }); }
              catch (e) { cards.scrollLeft = cardCols[index].offsetLeft; }
            });
          })(dots[i], i);
        }
      }
    }

    modal.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || !target.closest) return;

      if (target.closest('[data-bombastico-close]')) {
        event.preventDefault();
        event.stopPropagation();
        closePopup();
        return;
      }

      var offer = target.closest('[data-bombastico-offer]');
      if (offer) {
        event.preventDefault();
        openOffer(offer.getAttribute('data-bombastico-offer'));
      }
    });

    var closeBtn = modal.querySelector('[data-bombastico-close]');
    if (closeBtn) {
      setTimeout(function () {
        if (!popupOpen) return;
        try { closeBtn.focus({ preventScroll: true }); } catch (e) { try { closeBtn.focus(); } catch (e2) {} }
      }, 60);
    }
  }

  function mountPopup(entries) {
    if (popupOpen || sessionConsumed() || !entries.length) return;

    var root = document.getElementById('bombastico-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'bombastico-root';
      root.setAttribute('aria-live', 'polite');
      document.body.appendChild(root);
    }

    markSeen();
    popupOpen = true;
    lastFocus = document.activeElement;

    var overlay = document.createElement('div');
    overlay.className = 'bombastico-overlay';
    overlay.id = 'bombastico-overlay';
    overlay.setAttribute('tabindex', '-1');
    overlay.innerHTML = '<div class="bombastico-backdrop" data-bombastico-backdrop></div>' +
      '<div class="bombastico-fx" aria-hidden="true">' + stageMarkup(entries) + '</div>';
    root.appendChild(overlay);

    document.body.classList.add('bombastico-open');
    document.addEventListener('keydown', onKeydown, true);
    try { overlay.focus({ preventScroll: true }); } catch (e) { try { overlay.focus(); } catch (e2) {} }

    var backdrop = overlay.querySelector('[data-bombastico-backdrop]');
    if (backdrop) backdrop.addEventListener('click', function () {
      // Durante a queda das bombas ainda não há cards: evita perder a oferta
      // com um clique acidental antes da explosão.
      if (overlay.querySelector('.bombastico-modal')) closePopup();
    });

    try {
      if (typeof trackEvent === 'function') {
        trackEvent('promo_view', {
          title: 'Bombástico: ' + entries.map(function (entry) {
            return entry.product.name;
          }).join(' + ')
        });
      }
    } catch (e) {}

    stageTimers.push(setTimeout(function () { explosionPhase(overlay, entries); }, FUSE_PHASE_MS));
    stageTimers.push(setTimeout(function () { offerPhase(overlay, entries); }, OFFER_PHASE_MS));
  }

  function clearStageTimers() {
    stageTimers.forEach(function (id) { try { clearTimeout(id); } catch (e) {} });
    stageTimers = [];
  }

  function attemptShow() {
    if (sessionConsumed()) return;

    if (!remoteLoaded) {
      // Tenta de novo no momento de exibir: uma falha passageira de rede no
      // boot não pode impedir o popup de aparecer 30s depois.
      loadConfig().then(function () {
        if (remoteLoaded) attemptShow();
      });
      return;
    }

    var cfg = cloneConfig(state);
    if (!cfg.active) return;

    var items = activeItems(cfg);
    if (!items.length) return;

    var view = currentView();
    if (view === 'login' || view.indexOf('admin') === 0) return;

    function collect(entriesSource) {
      var collected = [];
      entriesSource.forEach(function (item) {
        var product = retrieveProduct(item.product_id);
        if (product) {
          collected.push({
            product_id: item.product_id,
            offer_price: item.offer_price,
            product: product
          });
        }
      });
      return collected;
    }

    var missing = items.filter(function (item) { return !retrieveProduct(item.product_id); });
    var entries = collect(items);

    if (!missing.length) {
      if (entries.length) mountPopup(entries);
      return;
    }

    // O catálogo pode estar carregando: busca os documentos completos que
    // faltam e tenta de novo, exibindo os produtos que já estão disponíveis.
    var loader = null;
    try {
      if (typeof DB !== 'undefined' && DB._loadProduct) {
        loader = Promise.all(missing.map(function (item) {
          return DB._loadProduct(item.product_id).catch(function () { return false; });
        }));
      }
    } catch (e) {
      loader = null;
    }

    if (!loader) {
      if (entries.length) mountPopup(entries);
      return;
    }

    loader.then(function () {
      if (sessionConsumed()) return;

      var latest = cloneConfig(state);
      if (!latest.active) return;

      var latestItems = activeItems(latest);
      var before = items.map(function (item) { return item.product_id; }).join('|');
      var after = latestItems.map(function (item) { return item.product_id; }).join('|');
      if (before !== after) return;

      var loaded = collect(latestItems);
      if (loaded.length) mountPopup(loaded);
    }).catch(function () {});
  }

  /* ------------------------------------------------------------
   * Ciclo de vida
   * ---------------------------------------------------------- */
  function init() {
    ensureStyles();

    if (!initialized) {
      initialized = true;
      if (!sessionConsumed()) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          timer = null;
          showDue = true;
          attemptShow();
        }, DELAY_MS);
      }
      try { window.addEventListener('pagehide', destroy); } catch (e) {}
    }

    if (!remoteLoaded) {
      loadConfig().then(function () {
        if (remoteLoaded) {
          rerenderAdminIfNeeded();
          if (showDue) attemptShow();
        }
      });
    }
  }

  function destroy() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    clearStageTimers();
    if (popupOpen) closePopup();
  }

  function onDocumentClick(event) {
    var target = event && event.target;
    if (!target || !target.closest) return;

    var option = target.closest('[data-bombastico-product-option]');
    if (option) {
      event.preventDefault();
      selectProduct(
        option.getAttribute('data-bombastico-slot') || '1',
        option.getAttribute('data-bombastico-product-option')
      );
      return;
    }

    var combos = document.querySelectorAll('[data-bombastico-combo]');
    for (var i = 0; i < combos.length; i++) {
      if (combos[i].contains(target)) return;
    }
    closeProducts();
  }

  try { document.addEventListener('click', onDocumentClick, false); } catch (e) {}

  /* ------------------------------------------------------------
   * API pública (usada pelo index.html e pelos handlers inline)
   * ---------------------------------------------------------- */
  window.Bombastico = {
    init: init,
    destroy: destroy,
    load: loadConfig,
    save: saveConfig,
    toggle: toggleActive,
    get: function () { return cloneConfig(state); },
    isLoaded: function () { return remoteLoaded; },
    refreshProducts: refreshProducts,
    toggleFromAdmin: toggleFromAdmin
  };

  window.renderBombasticoAdmin = renderAdminPage;
  window.bombasticoOpenProducts = openProducts;
  window.bombasticoCloseProducts = closeProducts;
  window.bombasticoCloseProductsSoon = closeProductsSoon;
  window.bombasticoFilterProducts = filterProducts;
  window.bombasticoSearchKeydown = searchKeydown;
  window.bombasticoClearProduct = clearProduct;
  window.bombasticoPriceMask = priceMask;
  window.bombasticoSave = saveFromAdmin;
  window.bombasticoRetryLoad = retryLoadFromAdmin;
  window.bombasticoReloadConfig = reloadConfigFromAdmin;
})();
