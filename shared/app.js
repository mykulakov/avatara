/* Avatara test landing pages: shared/app.js
   Loads texts from content/vN/LANG.json, handles language, URL params, form embed, analytics.
   Plain JavaScript, no libraries, no cookies, no localStorage.
   Include with <script src="../shared/app.js" defer></script> */
(function () {
  'use strict';

  /* ===== 1. SETTINGS: fill these in later. An empty value switches the feature off. ===== */

  // Tally form ID for the CLIENT form (versions 1, 3-8).
  // Find it in the form URL https://tally.so/r/XXXXXX -> the ID is XXXXXX. Example: 'wA1b2C'
  // (Version 2 will need its own Avatar form ID; that is a separate task.)
  var TALLY_CLIENT_FORM_ID = '';

  // GoatCounter code (cookieless analytics). If your site is avatara.goatcounter.com, the code is 'avatara'.
  var ANALYTICS_CODE = '';

  // Public contact email shown in the footer. While empty, the contact link stays hidden.
  var CONTACT_EMAIL = '';

  /* ===== 2. Constants and page settings ===== */
  var LANGS = ['de', 'en', 'it', 'sl', 'uk', 'ru'];
  var LANG_NAMES = {
    de: 'Deutsch', en: 'English', it: 'Italiano', sl: 'Slovenščina', uk: 'Українська', ru: 'Русский'
  };

  var body = document.body;
  var VERSION = body.dataset.version || '1';
  var DEFAULT_LANG = LANGS.indexOf(body.dataset.defaultLang) !== -1 ? body.dataset.defaultLang : 'de';

  // Site root (the folder that contains shared/, content/, privacy/); works on GitHub Pages sub-paths
  var scriptUrl = document.currentScript ? document.currentScript.src : '';
  var ROOT = new URL('../', scriptUrl || location.href);

  document.documentElement.classList.add('js');

  /* ===== 3. Interface texts that are the same on every version (6 languages) ===== */
  var UI = {
    de: {
      skip: 'Zum Inhalt springen', how: 'So funktioniert’s', examples: 'Beispiele', faq: 'Häufige Fragen',
      langLabel: 'Sprache', formTitle: 'Anfrageformular',
      formSoon: 'Das Formular wird gerade eingerichtet und ist bald hier.',
      thanks: 'Danke! Wir antworten dir innerhalb von 24 Stunden.',
      heroAlt: 'Eine Person zeigt per Smartphone live, was vor ihr zu sehen ist',
      loadError: 'Die Seite konnte nicht geladen werden. Bitte lade sie neu.'
    },
    en: {
      skip: 'Skip to content', how: 'How it works', examples: 'Examples', faq: 'FAQ',
      langLabel: 'Language', formTitle: 'Request form',
      formSoon: 'The form is being set up and will appear here soon.',
      thanks: 'Thank you! We will reply within 24 hours.',
      heroAlt: 'A person showing live on a smartphone what is in front of them',
      loadError: 'The page could not be loaded. Please reload it.'
    },
    it: {
      skip: 'Vai al contenuto', how: 'Come funziona', examples: 'Esempi', faq: 'Domande frequenti',
      langLabel: 'Lingua', formTitle: 'Modulo di richiesta',
      formSoon: 'Il modulo è in preparazione e sarà presto qui.',
      thanks: 'Grazie! Ti risponderemo entro 24 ore.',
      heroAlt: 'Una persona mostra in diretta con lo smartphone ciò che ha davanti',
      loadError: 'Impossibile caricare la pagina. Ricaricala, per favore.'
    },
    sl: {
      skip: 'Preskoči na vsebino', how: 'Kako deluje', examples: 'Primeri', faq: 'Pogosta vprašanja',
      langLabel: 'Jezik', formTitle: 'Obrazec za povpraševanje',
      formSoon: 'Obrazec se pripravlja in bo kmalu tukaj.',
      thanks: 'Hvala! Odgovorili ti bomo v 24 urah.',
      heroAlt: 'Oseba s pametnim telefonom v živo pokaže, kaj je pred njo',
      loadError: 'Strani ni bilo mogoče naložiti. Osveži jo, prosim.'
    },
    uk: {
      skip: 'Перейти до вмісту', how: 'Як це працює', examples: 'Приклади', faq: 'Часті запитання',
      langLabel: 'Мова', formTitle: 'Форма заявки',
      formSoon: 'Форму зараз налаштовують, незабаром вона з’явиться тут.',
      thanks: 'Дякуємо! Ми відповімо протягом 24 годин.',
      heroAlt: 'Людина показує наживо на смартфоні те, що перед нею',
      loadError: 'Не вдалося завантажити сторінку. Оновіть її, будь ласка.'
    },
    ru: {
      skip: 'Перейти к содержимому', how: 'Как это работает', examples: 'Примеры', faq: 'Частые вопросы',
      langLabel: 'Язык', formTitle: 'Форма заявки',
      formSoon: 'Форма в настройке и скоро появится здесь.',
      thanks: 'Спасибо! Мы ответим в течение 24 часов.',
      heroAlt: 'Человек показывает по видео на смартфоне то, что перед ним',
      loadError: 'Не удалось загрузить страницу. Обновите её, пожалуйста.'
    }
  };

  /* ===== 4. Small helpers ===== */
  function $(selector) { return document.querySelector(selector); }

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Read "a.b.c" from a nested object
  function getPath(obj, path) {
    return path.split('.').reduce(function (o, key) {
      return o && o[key] !== undefined ? o[key] : undefined;
    }, obj);
  }

  /* ===== 5. URL parameters: ?lang=xx and &src=name ===== */
  var query = new URLSearchParams(location.search);
  var requestedLang = (query.get('lang') || '').toLowerCase();
  // src: only letters, digits, "_" and "-", max 40 characters (e.g. fb-klagenfurt)
  var SRC = (query.get('src') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);

  var currentLang = LANGS.indexOf(requestedLang) !== -1 ? requestedLang : DEFAULT_LANG;
  var initialLang = currentLang;
  var formSubmitted = false;
  var heroImg = null;

  function hrefFor(lang) {
    return '?lang=' + lang + (SRC ? '&src=' + SRC : '');
  }

  function ui() { return UI[currentLang] || UI[DEFAULT_LANG]; }

  /* ===== 6. Content loading (falls back to the default language) ===== */
  var cache = {};

  function fetchContent(lang) {
    if (cache[lang]) return Promise.resolve(cache[lang]);
    return fetch(ROOT.href + 'content/v' + VERSION + '/' + lang + '.json').then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + lang);
      return res.json();
    }).then(function (data) {
      cache[lang] = data;
      return data;
    });
  }

  function loadWithFallback(lang) {
    return fetchContent(lang).then(function (data) {
      return { lang: lang, data: data };
    }).catch(function (err) {
      if (lang === DEFAULT_LANG) throw err;
      console.warn('Language "' + lang + '" missing, using "' + DEFAULT_LANG + '".', err);
      return fetchContent(DEFAULT_LANG).then(function (data) {
        return { lang: DEFAULT_LANG, data: data };
      });
    });
  }

  /* ===== 7. Rendering ===== */
  function fillText(data) {
    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      var value = getPath(data, node.dataset.i18n);
      if (typeof value === 'string') node.textContent = value;
      else console.warn('Missing text key: ' + node.dataset.i18n);
    });
    document.querySelectorAll('[data-ui]').forEach(function (node) {
      var value = ui()[node.dataset.ui];
      if (value) node.textContent = value;
    });
  }

  function replaceList(selector, items, build) {
    var box = $(selector);
    if (!box) return;
    box.textContent = '';
    (items || []).forEach(function (item, index) {
      var node = build(item);
      node.classList.add('reveal');
      node.style.setProperty('--i', index);
      box.appendChild(node);
    });
  }

  function renderLists(data) {
    replaceList('#steps', data.steps, function (s) {
      var li = make('li', 'step');
      li.appendChild(make('h3', 'step__title', s.title));
      li.appendChild(make('p', 'step__text', s.text));
      return li;
    });
    replaceList('#examples-list', data.examples, function (x) {
      var li = make('li', 'example');
      li.appendChild(make('h3', 'example__title', x.title));
      li.appendChild(make('p', 'example__text', x.text));
      return li;
    });
    replaceList('#rules-list', (data.rules && data.rules.items) || [], function (text) {
      return make('li', '', text);
    });
    replaceList('#faq-list', data.faq, function (f) {
      var details = make('details', 'faq__item');
      details.appendChild(make('summary', '', f.q));
      details.appendChild(make('p', 'faq__answer', f.a));
      return details;
    });
  }

  function renderHead(data, lang) {
    document.documentElement.lang = lang;
    if (data.meta && data.meta.title) document.title = data.meta.title;
    if (data.meta && data.meta.description) {
      var tag = $('meta[name="description"]');
      if (!tag) {
        tag = make('meta');
        tag.setAttribute('name', 'description');
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', data.meta.description);
    }
  }

  function renderFooter(lang) {
    var contact = $('#footer-contact');
    if (contact) {
      if (CONTACT_EMAIL) {
        contact.textContent = contact.textContent + ': ' + CONTACT_EMAIL;
        contact.href = 'mailto:' + CONTACT_EMAIL;
        contact.hidden = false;
      } else {
        contact.hidden = true; // no email yet: hide instead of showing a dead link
      }
    }
    var privacy = $('#footer-privacy');
    if (privacy) privacy.href = ROOT.href + 'privacy/?lang=' + lang;
  }

  function renderLangSwitch() {
    var nav = $('#lang-switch');
    if (!nav) return;
    nav.setAttribute('aria-label', ui().langLabel);
    nav.querySelectorAll('a').forEach(function (a) {
      if (a.dataset.lang === currentLang) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    var brand = $('#brand');
    if (brand) brand.href = hrefFor(currentLang);
  }

  function buildLangSwitch() {
    var nav = $('#lang-switch');
    if (!nav) return;
    nav.textContent = '';
    LANGS.forEach(function (lang) {
      var a = make('a', 'lang-switch__link', lang.toUpperCase());
      a.href = hrefFor(lang);
      a.lang = lang;
      a.hreflang = lang;
      a.dataset.lang = lang;
      a.setAttribute('aria-label', LANG_NAMES[lang]);
      nav.appendChild(a);
    });
    nav.addEventListener('click', function (event) {
      var a = event.target.closest('a[data-lang]');
      // Let the browser handle ctrl/cmd/shift clicks (open in new tab)
      if (!a || event.button || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      if (a.dataset.lang === currentLang) return;
      history.replaceState(null, '', hrefFor(a.dataset.lang));
      show(a.dataset.lang, false);
    });
  }

  /* ===== 8. Logo and hero photo slots (optional image files) ===== */
  function setupLogo() {
    var brand = $('#brand');
    if (!brand) return;
    var img = new Image();
    img.onload = function () {
      img.className = 'brand__logo';
      img.alt = 'Avatara';
      brand.textContent = '';
      brand.appendChild(img);
    };
    // LOGO SLOT: shared/img/logo.svg (SVG, height 28 px, transparent background)
    img.src = ROOT.href + 'shared/img/logo.svg';
  }

  function setupHeroImage() {
    var box = $('#hero-media');
    if (!box) return;
    var img = new Image();
    img.onload = function () {
      img.className = 'hero__img';
      img.width = 1200;
      img.height = 900;
      img.alt = ui().heroAlt;
      heroImg = img;
      box.classList.remove('is-placeholder');
      box.removeAttribute('aria-hidden');
      box.appendChild(img);
    };
    // HERO PHOTO SLOT: shared/img/hero-v<version>.jpg (JPG, 1200 x 900 px, 4:3, under 250 KB)
    img.src = ROOT.href + 'shared/img/hero-v' + VERSION + '.jpg';
  }

  /* ===== 9. Scroll animation (light, one-time, skipped for reduced motion) ===== */
  var observer = null;

  function setupReveal(animate) {
    var items = document.querySelectorAll('.reveal');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animate || reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (node) { node.classList.add('is-visible'); });
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15 });
    }
    items.forEach(function (node) { observer.observe(node); });
  }

  /* ===== 10. Tally form embed (hidden fields version, lang, src go in the URL) ===== */
  var tallyState = 'idle'; // idle | loading | ready | failed

  function setPendingIframes() {
    document.querySelectorAll('iframe[data-tally-src]:not([src])').forEach(function (frame) {
      frame.src = frame.dataset.tallySrc;
    });
  }

  function activateTally() {
    if (tallyState === 'ready' && window.Tally) { window.Tally.loadEmbeds(); return; }
    if (tallyState === 'failed') { setPendingIframes(); return; }
    if (tallyState === 'loading') return; // onload below handles the current iframe
    tallyState = 'loading';
    var script = document.createElement('script');
    script.src = 'https://tally.so/widgets/embed.js';
    script.async = true;
    script.onload = function () {
      if (window.Tally && typeof window.Tally.loadEmbeds === 'function') {
        tallyState = 'ready';
        window.Tally.loadEmbeds();
      } else {
        tallyState = 'failed';
        setPendingIframes();
      }
    };
    script.onerror = function () { tallyState = 'failed'; setPendingIframes(); };
    document.head.appendChild(script);
  }

  function renderForm() {
    var box = $('#form-embed');
    if (!box) return;
    box.textContent = '';

    if (formSubmitted) {
      var thanks = make('p', 'form-thanks', ui().thanks);
      thanks.setAttribute('role', 'status');
      box.appendChild(thanks);
      return;
    }
    if (!TALLY_CLIENT_FORM_ID) {
      box.appendChild(make('p', 'form-soon', ui().formSoon));
      return;
    }

    var params = new URLSearchParams({
      alignLeft: '1', hideTitle: '1', transparentBackground: '1', dynamicHeight: '1',
      version: VERSION, lang: currentLang
    });
    if (SRC) params.set('src', SRC);

    var frame = document.createElement('iframe');
    frame.dataset.tallySrc = 'https://tally.so/embed/' + TALLY_CLIENT_FORM_ID + '?' + params.toString();
    frame.title = ui().formTitle;
    frame.loading = 'lazy';
    frame.width = '100%';
    frame.height = '420';
    frame.setAttribute('frameborder', '0');
    box.appendChild(frame);
    activateTally();
  }

  // Tally tells the page when the form was sent: show our own translated thank-you message
  window.addEventListener('message', function (event) {
    if (event.origin !== 'https://tally.so') return;
    var message = event.data;
    if (typeof message === 'string') {
      try { message = JSON.parse(message); } catch (e) { return; }
    }
    if (message && message.event === 'Tally.FormSubmitted') {
      formSubmitted = true;
      renderForm();
    }
  });

  /* ===== 11. Cookieless analytics (GoatCounter) ===== */
  function loadAnalytics() {
    if (!ANALYTICS_CODE) return;
    // Count the visit under a path that includes language and source, e.g. /v1/?lang=uk&src=tg-klagenfurt
    window.goatcounter = {
      path: function () { return location.pathname + hrefFor(initialLang); }
    };
    var script = document.createElement('script');
    script.async = true;
    script.dataset.goatcounter = 'https://' + ANALYTICS_CODE + '.goatcounter.com/count';
    script.src = 'https://gc.zgo.at/count.js';
    document.head.appendChild(script);
  }

  /* ===== 12. Main flow ===== */
  function showLoadError() {
    var main = $('#main') || body;
    var message = location.protocol === 'file:'
      ? 'Open this page through a web server, not as a file (see LAUNCH.md).'
      : UI[DEFAULT_LANG].loadError + ' / ' + UI.en.loadError;
    var box = make('p', 'load-error container', message);
    box.setAttribute('role', 'alert');
    main.prepend(box);
  }

  function show(lang, animate) {
    return loadWithFallback(lang).then(function (result) {
      currentLang = result.lang;
      renderHead(result.data, currentLang);
      fillText(result.data);
      renderLists(result.data);
      renderFooter(currentLang);
      renderLangSwitch();
      renderForm();
      if (heroImg) heroImg.alt = ui().heroAlt;
      setupReveal(animate);
    }).catch(function (err) {
      console.error(err);
      showLoadError();
    });
  }

  buildLangSwitch();
  setupLogo();
  setupHeroImage();
  loadAnalytics();
  show(currentLang, true);
})();
