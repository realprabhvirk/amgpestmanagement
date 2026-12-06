/* A.M.G Pest Management — site behaviour. Vanilla JS, no dependencies. */
(function () {
  'use strict';

  /*
   * FORM_ENDPOINT: the client must pick a form service (e.g. Formspree or Netlify Forms)
   * and paste its endpoint URL here. While it is empty, forms fall back to opening a
   * pre-filled email to info@amgpest.com.au. See open item 13 in the build brief.
   */
  var FORM_ENDPOINT = '';
  var FALLBACK_EMAIL = 'info@amgpest.com.au';
  var PHONE_DISPLAY = '0410 045 884';

  var root = document.documentElement;
  root.classList.add('js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Footer year ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-year]'), function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Mobile nav toggle ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  function closeNav(returnFocus) {
    if (!toggle || !nav) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    if (returnFocus) toggle.focus();
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  /* ---------- Services dropdown ---------- */
  var subToggle = document.querySelector('.sub-toggle');
  var subItem = subToggle ? subToggle.closest('.has-sub') : null;
  function closeSub(returnFocus) {
    if (!subToggle) return;
    subItem.classList.remove('is-open');
    subToggle.setAttribute('aria-expanded', 'false');
    if (returnFocus) subToggle.focus();
  }
  if (subToggle) {
    subToggle.addEventListener('click', function () {
      var open = subItem.classList.toggle('is-open');
      subToggle.setAttribute('aria-expanded', String(open));
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (subItem && subItem.classList.contains('is-open')) {
      closeSub(subItem.contains(document.activeElement));
    }
    if (nav && nav.classList.contains('is-open')) closeNav(true);
  });
  document.addEventListener('click', function (e) {
    if (subItem && !subItem.contains(e.target)) closeSub(false);
    if (nav && toggle && nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
      closeNav(false);
    }
  });
  // Close menus after following an on-page link.
  if (nav) {
    nav.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) { closeNav(false); closeSub(false); }
    });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    Array.prototype.forEach.call(revealEls, function (el) { io.observe(el); });
  } else {
    Array.prototype.forEach.call(revealEls, function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Thermal read ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-thermal]'), function (fig) {
    var slider = fig.querySelector('input[type="range"]');
    if (!slider) return;
    var userTouched = false;
    function setHeat(v) {
      fig.style.setProperty('--heat', String(v / 100));
      slider.value = String(v);
      slider.setAttribute('aria-valuetext', Math.round(v) + ' percent revealed');
    }
    slider.addEventListener('input', function () {
      userTouched = true;
      fig.style.setProperty('--heat', String(slider.value / 100));
      slider.setAttribute('aria-valuetext', slider.value + ' percent revealed');
    });
    if (reduceMotion) { setHeat(100); return; }

    var ticking = false;
    function onScroll() {
      if (userTouched || ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        var r = fig.getBoundingClientRect();
        var vh = window.innerHeight || 800;
        // 0 when the figure is just entering at the bottom, 1 once it reaches the upper-middle.
        var p = (vh * 0.95 - r.top) / (vh * 0.95 - vh * 0.3);
        setHeat(Math.max(0, Math.min(1, p)) * 100);
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  });

  /* ---------- Forms ---------- */
  function fieldError(input) {
    return document.getElementById(input.id + '-err');
  }
  function validateField(input) {
    var val = (input.value || '').trim();
    var msg = '';
    if (input.hasAttribute('data-required') && !val) {
      msg = input.getAttribute('data-msg') || 'Fill this in so we can help.';
    } else if (val && input.type === 'tel' && val.replace(/\D/g, '').length < 8) {
      msg = 'That phone number looks short. Add the full number so we can ring you back.';
    } else if (val && input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      msg = 'That email address doesn’t look right. Check it, or leave it blank and we’ll ring you.';
    }
    var err = fieldError(input);
    if (msg) {
      input.setAttribute('aria-invalid', 'true');
      if (err) { err.textContent = msg; err.hidden = false; }
    } else {
      input.removeAttribute('aria-invalid');
      if (err) { err.textContent = ''; err.hidden = true; }
    }
    return !msg;
  }

  function showStatus(form, kind, text) {
    var box = form.querySelector('.form-status');
    if (!box) return;
    box.className = 'form-status ' + (kind === 'ok' ? 'is-ok' : 'is-err');
    box.textContent = text;
  }

  function collect(form) {
    var data = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.type === 'submit') return;
      data[el.name] = (el.value || '').trim();
    });
    return data;
  }

  function sendViaMailto(form, data) {
    var kind = form.getAttribute('data-form') === 'callback' ? 'Callback request' : 'Quote request';
    var lines = [];
    Object.keys(data).forEach(function (k) {
      if (k === 'company_website') return;
      if (data[k]) lines.push(k.replace(/_/g, ' ') + ': ' + data[k]);
    });
    window.location.href = 'mailto:' + FALLBACK_EMAIL +
      '?subject=' + encodeURIComponent(kind + ' from the website') +
      '&body=' + encodeURIComponent(lines.join('\n'));
    showStatus(form, 'ok', 'Your email app should have opened. If it didn’t, call us on ' + PHONE_DISPLAY + '.');
  }

  Array.prototype.forEach.call(document.querySelectorAll('form[data-form]'), function (form) {
    form.setAttribute('novalidate', '');
    Array.prototype.forEach.call(form.querySelectorAll('[data-required], input[type="email"], input[type="tel"]'), function (input) {
      input.addEventListener('blur', function () { if (input.value || input.hasAttribute('aria-invalid')) validateField(input); });
      input.addEventListener('input', function () { if (input.hasAttribute('aria-invalid')) validateField(input); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      Array.prototype.forEach.call(form.querySelectorAll('input, select, textarea'), function (input) {
        if (input.name === 'company_website') return;
        if (!validateField(input) && !firstBad) firstBad = input;
      });
      if (firstBad) {
        showStatus(form, 'err', 'A couple of things need fixing before we can send this.');
        firstBad.focus();
        return;
      }
      var data = collect(form);
      if (data.company_website) return; // honeypot: bots only

      if (!FORM_ENDPOINT) { sendViaMailto(form, data); return; }

      var btn = form.querySelector('[type="submit"]');
      if (btn) btn.disabled = true;
      fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (!res.ok) throw new Error('bad status');
        form.reset();
        showStatus(form, 'ok', 'Thanks, we’ll call you back.');
      }).catch(function () {
        showStatus(form, 'err', 'That didn’t send. Call us on ' + PHONE_DISPLAY + ' and we’ll sort it.');
      }).then(function () { if (btn) btn.disabled = false; });
    });
  });
})();
