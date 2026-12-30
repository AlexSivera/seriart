/* SERIART — main.js. Classic script, no dependencies.
   Every feature is optional: if one fails the rest still boot, and the HTML is
   fully usable without JavaScript. */
(function () {
  "use strict";

  var cfg = window.__SERIART__ || {};
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, scope) { return (scope || document).querySelector(sel); }
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  function safe(fn, name) { try { fn(); } catch (e) { console.warn("[" + name + "]", e); } }

  /* Count a contact in GoatCounter. The page it came from goes as the referrer, so
     each event shows its total and which pages it comes from. Never blocks the action. */
  function track(name, title) {
    try {
      if (window.goatcounter && window.goatcounter.count) {
        window.goatcounter.count({ path: name, title: title, referrer: window.location.pathname, event: true });
      }
    } catch (e) { /* blocked or offline: carry on */ }
  }
  function initTracking() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a) return;
      var href = a.getAttribute("href");
      if (/^https:\/\/wa\.me\//.test(href)) track("whatsapp", "Clic en WhatsApp");
      else if (/^tel:/.test(href)) track("telefono", "Clic en el teléfono");
      else if (/^mailto:/.test(href)) track("email", "Clic en el email");
    });
  }

  /* Show an element that uses [hidden] + an .is-open class for its transition */
  function openPanel(el) {
    el.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("is-open"); }); });
  }
  function closePanel(el) {
    el.classList.remove("is-open");
    var done = false;
    function finish() { if (done) return; done = true; if (!el.classList.contains("is-open")) el.hidden = true; }
    el.addEventListener("transitionend", finish, { once: true });
    setTimeout(finish, 350);
  }

  /* ---------------------------------------------------------------------
     Header: shadow on scroll, solid background once past the home hero
     --------------------------------------------------------------------- */
  var header = $("[data-header]");
  function setSolid() {
    if (!header) return;
    var megaOpen = $("[data-mega-trigger]") && $("[data-mega-trigger]").getAttribute("aria-expanded") === "true";
    var navOpen = document.body.classList.contains("nav-open");
    var scrolled = window.scrollY > 24;
    header.classList.toggle("is-scrolled", scrolled);
    header.classList.toggle("is-solid", scrolled || megaOpen || navOpen);
  }
  function initHeader() {
    if (!header) return;
    setSolid();
    window.addEventListener("scroll", setSolid, { passive: true });
  }

  /* ---------------------------------------------------------------------
     Mega menu (desktop): hover with small delays, click / keyboard toggle
     --------------------------------------------------------------------- */
  function initMega() {
    var trigger = $("[data-mega-trigger]");
    var menu = $("[data-mega]");
    if (!trigger || !menu) return;
    var openTimer, closeTimer;
    var canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

    function open() {
      clearTimeout(closeTimer);
      if (trigger.getAttribute("aria-expanded") === "true") return;
      trigger.setAttribute("aria-expanded", "true");
      openPanel(menu);
      setSolid();
    }
    function close(returnFocus) {
      clearTimeout(openTimer);
      if (trigger.getAttribute("aria-expanded") !== "true") return;
      trigger.setAttribute("aria-expanded", "false");
      closePanel(menu);
      setSolid();
      if (returnFocus) trigger.focus();
    }
    trigger.addEventListener("click", function () {
      if (trigger.getAttribute("aria-expanded") === "true") close(); else open();
    });
    if (canHover) {
      [trigger, menu].forEach(function (el) {
        el.addEventListener("mouseenter", function () { clearTimeout(closeTimer); openTimer = setTimeout(open, 80); });
        el.addEventListener("mouseleave", function () { clearTimeout(openTimer); closeTimer = setTimeout(close, 220); });
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && trigger.getAttribute("aria-expanded") === "true") close(true);
    });
    document.addEventListener("click", function (e) {
      if (!trigger.contains(e.target) && !menu.contains(e.target)) close();
    });
    menu.addEventListener("focusout", function (e) {
      if (e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== trigger) close();
    });
  }

  /* ---------------------------------------------------------------------
     Mobile menu
     --------------------------------------------------------------------- */
  function initMobileNav() {
    var toggle = $("[data-nav-toggle]");
    var panel = $("[data-mnav]");
    if (!toggle || !panel) return;

    function set(open) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      document.body.classList.toggle("nav-open", open);
      if (open) {
        openPanel(panel);
        var first = $("a, button", panel);
        if (first) setTimeout(function () { first.focus(); }, 60);
      } else {
        closePanel(panel);
      }
      setSolid();
    }
    toggle.addEventListener("click", function () { set(toggle.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { set(false); toggle.focus(); }
    });
    $$("[data-mnav-sub]", panel).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sub = document.getElementById(btn.getAttribute("aria-controls"));
        var open = btn.getAttribute("aria-expanded") !== "true";
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        if (sub) sub.hidden = !open;
      });
    });
    $$("a", panel).forEach(function (a) { a.addEventListener("click", function () { set(false); }); });
    matchMedia("(min-width: 960px)").addEventListener("change", function (e) { if (e.matches) set(false); });
  }

  /* ---------------------------------------------------------------------
     Scroll reveals. Content is only hidden once this runs (html.reveal-on),
     so a JS failure never leaves the page blank. Stagger resets per grid.
     --------------------------------------------------------------------- */
  function initReveals() {
    var targets = $$(".reveal, .reveal-wipe, .step");
    if (!targets.length || reduced || typeof IntersectionObserver === "undefined") return;
    var groups = new Map();
    targets.forEach(function (el) {
      var parent = el.parentElement;
      var i = groups.get(parent) || 0;
      groups.set(parent, i + 1);
      if (i) el.style.setProperty("--d", Math.min(i, 5) * 90 + "ms");
    });
    document.documentElement.classList.add("reveal-on");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add("is-visible");
        io.unobserve(el);
        // Drop the stagger delay afterwards so hover transitions stay instant
        setTimeout(function () { el.style.removeProperty("--d"); }, 1600);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------------------------------------------------------------------
     Hero timelapse video: autoplay muted (unless reduced motion), pause
     button, and pause while off-screen to save battery.
     --------------------------------------------------------------------- */
  function initHeroVideo() {
    var video = $("[data-hero-video]");
    var btn = $("[data-hero-video-toggle]");
    if (!video) return;
    var userPaused = reduced;

    function play() {
      var p = video.play();
      if (p && p.catch) p.catch(function () { setState(false); });
    }
    function setState(playing) {
      if (!btn) return;
      btn.classList.toggle("is-paused", !playing);
      btn.setAttribute("aria-label", playing ? "Pausar vídeo" : "Reproducir vídeo");
    }
    video.addEventListener("playing", function () { video.classList.add("is-playing"); setState(true); });
    video.addEventListener("pause", function () { setState(false); });

    if (btn) btn.addEventListener("click", function () {
      if (video.paused) { userPaused = false; video.preload = "auto"; play(); }
      else { userPaused = true; video.pause(); }
    });
    setState(false);
    if (userPaused) return;

    video.preload = "auto";
    if (typeof IntersectionObserver !== "undefined") {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !userPaused) play(); else if (!entry.isIntersecting) video.pause();
        });
      }, { threshold: 0.2 }).observe(video);
    } else {
      play();
    }
  }

  /* ---------------------------------------------------------------------
     Portfolio filter. The category lives in the address (#competicion), so
     other pages can link to it. Where supported, the works glide to their
     new place (View Transitions).
     --------------------------------------------------------------------- */
  function initFilter() {
    var bar = $("[data-filter-bar]");
    var grid = $("[data-filter-grid]");
    if (!bar || !grid) return;
    var items = $$("[data-filter-item]", grid);
    var buttons = $$("[data-filter]", bar);
    var empty = $("[data-filter-empty]");

    function paint(key) {
      var shown = 0;
      buttons.forEach(function (b) {
        var on = b.getAttribute("data-filter") === key;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      items.forEach(function (item) {
        var show = key === "all" || item.getAttribute("data-filter-item") === key;
        item.classList.toggle("is-hidden", !show);
        if (show) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    }
    function apply(key, animate) {
      if (!animate || reduced || !document.startViewTransition) return paint(key);
      items.forEach(function (item, i) { item.style.viewTransitionName = "trabajo-" + i; });
      var vt = document.startViewTransition(function () { paint(key); });
      function clear() { items.forEach(function (item) { item.style.viewTransitionName = ""; }); }
      vt.finished.then(clear, clear);
    }
    function fromHash(animate) {
      var key = location.hash.slice(1);
      if (key && buttons.some(function (b) { return b.getAttribute("data-filter") === key; })) apply(key, animate);
    }
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-filter");
        apply(key, true);
        btn.scrollIntoView({ block: "nearest", inline: "center", behavior: reduced ? "auto" : "smooth" });
        history.replaceState(null, "", key === "all" ? location.pathname + location.search : "#" + key);
        /* Coming from far down the page, go back to the first result */
        var top = grid.getBoundingClientRect().top;
        if (top < 0) window.scrollTo({ top: window.scrollY + top - bar.offsetHeight - header.offsetHeight - 12, behavior: "auto" });
      });
    });
    fromHash(false);
    window.addEventListener("hashchange", function () { fromHash(true); });
  }

  /* ---------------------------------------------------------------------
     Lightbox with prev / next, keyboard, swipe and focus handling.
     Items: <a data-lightbox-item="group" href="big.webp" data-caption="…">
     --------------------------------------------------------------------- */
  function initLightbox() {
    var box = $("[data-lightbox]");
    var all = $$("[data-lightbox-item]");
    if (!box || !all.length) return;
    var img = $("[data-lb-img]", box);
    var caption = $("[data-lb-caption]", box);
    var count = $("[data-lb-count]", box);
    var prevBtn = $("[data-lb-prev]", box);
    var nextBtn = $("[data-lb-next]", box);
    var cta = $("[data-lb-cta]", box), quote = $("[data-lb-quote]", box);
    var quoteUrl = quote && quote.getAttribute("href");
    var list = [], index = 0, opener = null;

    function visibleGroup(group) {
      return all.filter(function (a) {
        return a.getAttribute("data-lightbox-item") === group && !a.classList.contains("is-hidden");
      });
    }
    function show(i) {
      index = (i + list.length) % list.length;
      var a = list[index];
      var thumb = $("img", a);
      img.classList.add("is-loading");
      img.onload = function () { img.classList.remove("is-loading"); };
      img.src = a.getAttribute("href");
      img.alt = (thumb && thumb.alt) || a.getAttribute("data-caption") || "";
      caption.textContent = a.getAttribute("data-caption") || "";
      count.textContent = list.length > 1 ? (index + 1) + " / " + list.length : "";
      prevBtn.hidden = nextBtn.hidden = list.length < 2;
      var job = a.getAttribute("data-job") || caption.textContent;
      if (cta) cta.href = "https://wa.me/" + cfg.whatsappNumber + "?text=" + encodeURIComponent("Hola, he visto «" + job + "» en vuestra web y quiero algo así.");
      if (quote) quote.href = quoteUrl + (job ? "?trabajo=" + encodeURIComponent(job) : "");
    }
    function open(a) {
      opener = a;
      list = visibleGroup(a.getAttribute("data-lightbox-item"));
      show(list.indexOf(a));
      document.body.classList.add("lb-open");
      openPanel(box);
      setTimeout(function () { $("[data-lb-close]", box).focus(); }, 30);
    }
    function close() {
      document.body.classList.remove("lb-open");
      closePanel(box);
      if (opener) opener.focus();
    }
    all.forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
        e.preventDefault();
        open(a);
      });
    });
    prevBtn.addEventListener("click", function () { show(index - 1); });
    nextBtn.addEventListener("click", function () { show(index + 1); });
    $("[data-lb-close]", box).addEventListener("click", close);
    /* trabajos.html#trabajo-…: arrive with that job open */
    var job = location.hash.indexOf("#trabajo-") === 0 && document.getElementById(location.hash.slice(1));
    if (job) { job.scrollIntoView({ block: "center", behavior: "auto" }); open($("[data-lightbox-item]", job)); }
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    document.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(index - 1);
      else if (e.key === "ArrowRight") show(index + 1);
      else if (e.key === "Tab") {
        var f = $$("button:not([hidden]), a[href]", box);
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var startX = null;
    box.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (startX === null || list.length < 2) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
      startX = null;
    });
  }

  /* ---------------------------------------------------------------------
     Forms: inline validation + Web3Forms. Without an access key, fall back
     to the visitor's mail app with the message already written.
     --------------------------------------------------------------------- */
  var MESSAGES = {
    valueMissing: "Este campo es obligatorio.",
    typeMismatch: "Revisa el formato (por ejemplo, nombre@correo.com).",
    checkbox: "Necesitamos tu aceptación para poder responderte.",
    phone: "Revisa el número: tiene que tener al menos 9 cifras."
  };
  function checkPhone(input) {
    if (input.type === "tel") input.setCustomValidity(input.value.trim() && input.value.replace(/\D/g, "").length < 9 ? MESSAGES.phone : "");
  }
  function fieldError(input) {
    checkPhone(input);
    if (input.validity.valid) return "";
    if (input.validity.customError) return input.validationMessage;
    if (input.type === "checkbox") return MESSAGES.checkbox;
    if (input.validity.typeMismatch) return MESSAGES.typeMismatch;
    return MESSAGES.valueMissing;
  }
  function showError(input) {
    var wrap = input.closest(".field");
    if (!wrap) return;
    var msg = fieldError(input);
    var el = $(".field-error", wrap);
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (msg && !el) {
      el = document.createElement("p");
      el.className = "field-error";
      el.id = input.id + "-error";
      wrap.appendChild(el);
      input.setAttribute("aria-describedby", el.id);
    }
    if (el) el.textContent = msg;
    if (!msg && el) { el.remove(); input.removeAttribute("aria-describedby"); }
  }
  function formToText(form) {
    var lines = [];
    new FormData(form).forEach(function (value, key) {
      if (["access_key", "subject", "from_name", "botcheck"].indexOf(key) !== -1 || !String(value).trim()) return;
      lines.push(key + ": " + value);
    });
    return lines.join("\n");
  }
  /* "¿Por dónde te contestamos?": one channel, one field */
  function initChannels(form) {
    var wrap = $("[data-channels]", form);
    if (!wrap) return;
    function sync() {
      var kind = $("input[data-channel]:checked", wrap).getAttribute("data-channel");
      $$("[data-channel-field]", wrap).forEach(function (field) {
        var on = field.getAttribute("data-channel-field") === kind;
        var input = $("input", field);
        field.hidden = !on;
        input.disabled = !on;
        input.required = on;
      });
    }
    wrap.addEventListener("change", sync);
    sync();
  }
  function initForms() {
    $$("[data-form]").forEach(function (form) {
      var status = $("[data-form-status]", form);
      var submit = $("[data-submit]", form);
      var tried = false;
      /* Read each time: which contact field is required depends on the channel */
      function required() { return $$("input[required], select[required], textarea[required]", form); }
      form.addEventListener("focusout", function (e) {
        var input = e.target;
        if (input.required && input.type !== "checkbox" && (tried || input.value)) showError(input);
      });
      ["input", "change"].forEach(function (n) {
        form.addEventListener(n, function (e) { if (e.target.getAttribute("aria-invalid") === "true") showError(e.target); });
      });
      initChannels(form);

      function setStatus(kind, html) {
        status.className = "form-status" + (kind ? " is-" + kind : "");
        status.innerHTML = html || "";
      }

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        tried = true;
        var invalid = required().filter(function (i) { showError(i); return !i.validity.valid; });
        if (invalid.length) {
          invalid[0].focus();
          setStatus("error", "Revisa los campos marcados.");
          return;
        }
        var kind = form.getAttribute("data-form-kind") || "contacto";
        var key = cfg.web3formsKey;

        if (!key) {
          var subject = $("input[name=subject]", form).value;
          var href = "mailto:" + cfg.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(formToText(form));
          window.location.href = href;
          setStatus("ok", "Se ha abierto tu programa de correo con el mensaje ya escrito: solo tienes que darle a enviar. Si no se ha abierto, escríbenos a <a href=\"mailto:" + cfg.email + "\">" + cfg.email + "</a> o por WhatsApp.");
          return;
        }

        submit.setAttribute("aria-busy", "true");
        var label = submit.textContent;
        submit.textContent = "Enviando…";
        setStatus("", "");
        var data = new FormData(form);
        // Skip optional fields left empty so the email only shows what was filled in
        Array.from(data.keys()).forEach(function (k) { if (!String(data.get(k)).trim()) data.delete(k); });
        data.set("access_key", key);
        var replyTo = $("input[type=email]", form);
        if (replyTo && !replyTo.disabled && replyTo.value) data.set("replyto", replyTo.value);
        fetch("https://api.web3forms.com/submit", { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (r) { return r.json(); })
          .then(function (json) {
            if (!json.success) throw new Error(json.message || "error");
            track("formulario-" + kind, "Formulario enviado: " + kind);
            window.location.href = (form.getAttribute("data-thanks") || "gracias.html") + "?tipo=" + kind;
          })
          .catch(function () {
            submit.removeAttribute("aria-busy");
            submit.textContent = label;
            setStatus("error", "No hemos podido enviar el mensaje. Inténtalo de nuevo o escríbenos por <a href=\"https://wa.me/" + cfg.whatsappNumber + "\" target=\"_blank\" rel=\"noopener\">WhatsApp</a>.");
          });
      });
    });
  }

  /* Coming from "Quiero algo así" (?trabajo=…): the job goes in the request; it can be edited or emptied */
  function initJobRef() {
    var field = $("[data-job-ref]");
    var job = (new URLSearchParams(window.location.search).get("trabajo") || "").trim().slice(0, 120);
    if (!field || !job) return;
    var input = $("input", field);
    input.disabled = false;
    input.value = job;
    field.hidden = false;
  }

  /* Preselect the service from ?servicio=slug */
  function initServicePreselect() {
    var select = $("[data-service-select]");
    if (!select) return;
    var slug = new URLSearchParams(window.location.search).get("servicio");
    var match = slug && $$("option[data-slug]", select).filter(function (o) { return o.getAttribute("data-slug") === slug; })[0];
    if (match) select.value = match.value;

    /* The example in "Cuéntanoslo" follows the chosen service */
    var text = $("[data-service-example]");
    if (!text) return;
    var general = text.placeholder;
    function sync() {
      var option = select.options[select.selectedIndex];
      text.placeholder = (option && option.getAttribute("data-example")) || general;
    }
    select.addEventListener("change", sync);
    window.addEventListener("pageshow", sync); /* the browser may restore the choice on going back */
    sync();
  }

  /* Thank-you page copy depends on which form was sent */
  function initThanks() {
    var title = $("[data-thanks-title]");
    if (!title) return;
    var tipo = new URLSearchParams(window.location.search).get("tipo");
    if (tipo === "presupuesto") {
      title.textContent = "Solicitud recibida";
      $("[data-thanks-text]").textContent = "Gracias. Revisamos tu proyecto y te enviamos el presupuesto lo antes posible. Si tienes logo o diseño, puedes mandárnoslo ya por WhatsApp o email.";
    }
  }

  /* Contact map: when it comes into view, our street is drawn and the sign drops in */
  function initMap() {
    var stage = $(".reveal-map");
    if (!stage || !("IntersectionObserver" in window)) return;
    stage.classList.add("is-waiting");
    var io = new IntersectionObserver(function (entries) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      stage.classList.remove("is-waiting");
    }, { threshold: 0.35 });
    io.observe(stage.parentNode);
  }

  /* ---------------------------------------------------------------------
     Before / after slider: drag anywhere on the photo, or use the arrow keys.
     The first time it is seen, the "after" is uncovered like a vinyl.
     --------------------------------------------------------------------- */
  function initCompare() {
    $$("[data-compare]").forEach(function (box) {
      var range = $("input", box);
      var dragging = false, touched = false;
      function set(v) {
        v = Math.max(0, Math.min(100, v));
        box.style.setProperty("--p", v + "%");
        box.classList.toggle("at-end", v > 74);
        box.classList.toggle("at-start", v < 26);
        range.value = Math.round(v);
        range.setAttribute("aria-valuetext", Math.round(100 - v) + " % del después");
      }
      /* The seam leans, so it travels a little past both edges (--q in the styles) */
      function fromPointer(e) {
        var r = box.getBoundingClientRect();
        set(((e.clientX - r.left) / r.width * 100 + 9) / 1.18);
      }
      function take() { touched = true; box.classList.remove("is-intro"); }
      box.addEventListener("pointerdown", function (e) {
        if (e.button) return;
        take(); dragging = true;
        box.setPointerCapture(e.pointerId);
        /* On touch wait for the first horizontal move, so scrolling past never moves it */
        if (e.pointerType !== "touch") fromPointer(e);
      });
      box.addEventListener("pointermove", function (e) { if (dragging) fromPointer(e); });
      box.addEventListener("click", fromPointer);
      ["pointerup", "pointercancel"].forEach(function (n) { box.addEventListener(n, function () { dragging = false; }); });
      box.addEventListener("dragstart", function (e) { e.preventDefault(); });
      range.addEventListener("input", function () { take(); set(Number(range.value)); });

      if (reduced || typeof IntersectionObserver === "undefined") return set(50);
      set(74);
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        setTimeout(function () {
          if (touched) return;
          box.classList.add("is-intro");
          set(36);
          setTimeout(function () { box.classList.remove("is-intro"); }, 2300);
        }, 500);
      }, { threshold: 0.45 });
      io.observe(box);
    });
  }

  /* One before/after at a time: the buttons swap the car */
  function initCompareTabs() {
    $$("[data-compare-block]").forEach(function (block) {
      var tabs = $$("[data-compare-tab]", block), boxes = $$("[data-compare]", block);
      tabs.forEach(function (tab, n) {
        tab.addEventListener("click", function () {
          tabs.forEach(function (t, i) { t.classList.toggle("is-active", i === n); t.setAttribute("aria-pressed", String(i === n)); });
          boxes.forEach(function (b, i) { b.hidden = i !== n; });
        });
      });
    });
  }

  /* Home opening: the names of the services change the photo behind. It moves on
     by itself until somebody touches it; the button stops it for good. */
  function initShow() {
    var root = $("[data-show]");
    if (!root) return;
    var items = $$("[data-show-item]", root), slides = $$("[data-show-slide]", root);
    var link = $("[data-show-link]", root), name = $("[data-show-name]", root), pause = $("[data-show-pause]", root);
    var list = items[0].closest("ul");
    /* Slide 0 is Seriart itself; slide n is the service n - 1 */
    var home = { name: name.textContent, href: link.href };
    var current = 0, top = slides[0], timer = 0, stopped = reduced, held = false, seen = true;

    function show(n) {
      if (n === current) return;
      current = n;
      items.forEach(function (a, i) { a.classList.toggle("is-on", i + 1 === n); });
      var item = items[n - 1];
      name.textContent = item ? item.textContent : home.name;
      link.href = item ? item.href : home.href;
      if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: item ? item.offsetLeft - 20 : 0, behavior: reduced ? "auto" : "smooth" });
      var slide = slides[n], img = $("img", slide);
      slide.hidden = false;
      img.loading = "eager";
      (img.decode ? img.decode() : Promise.resolve()).catch(function () {}).then(function () {
        if (current !== n) return;
        slides.forEach(function (s) { s.style.zIndex = s === slide ? 2 : s === top ? 1 : 0; });
        top = slide;
        function tidy() { if (current === n) slides.forEach(function (s) { if (s !== slide) s.hidden = true; }); }
        $("img", slides[(n + 1) % slides.length]).loading = "eager"; /* have the next one ready */
        if (reduced || !slide.animate) return tidy();
        slide.animate([
          { clipPath: "polygon(116% 0, 132% 0, 132% 100%, 100% 100%)" },
          { clipPath: "polygon(0% 0, 132% 0, 132% 100%, -16% 100%)" }
        ], { duration: 850, easing: "cubic-bezier(.65, 0, .35, 1)" }).finished.then(tidy, function () {});
      });
    }
    function tick() {
      clearTimeout(timer);
      if (stopped || held || !seen || document.hidden) return;
      timer = setTimeout(function () { show((current + 1) % slides.length); tick(); }, current ? 3400 : 5000);
    }
    function setStopped(v) {
      stopped = v;
      pause.classList.toggle("is-paused", v);
      pause.setAttribute("aria-label", v ? "Pasar los servicios solo" : "Pausar");
      tick();
    }
    items.forEach(function (a, i) {
      a.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { held = true; tick(); show(i + 1); } });
      a.addEventListener("focus", function () { if (a.matches(":focus-visible")) { held = true; tick(); show(i + 1); } });
      a.addEventListener("blur", function () { held = false; tick(); });
      /* On touch the first tap brings up the photo and the second one opens the service */
      a.addEventListener("click", function (e) {
        if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
        if (i + 1 !== current) { e.preventDefault(); show(i + 1); }
        setStopped(true);
      });
    });
    list.addEventListener("pointerleave", function () { held = false; tick(); });
    pause.hidden = false;
    pause.addEventListener("click", function () { setStopped(!stopped); });
    document.addEventListener("visibilitychange", tick);
    if (typeof IntersectionObserver !== "undefined") new IntersectionObserver(function (en) { seen = en[0].isIntersecting; tick(); }, { threshold: 0.25 }).observe(root);
    setStopped(stopped);
  }

  /* Row of client logos: the movement is CSS; this only adds the pause button */
  function initLogos() {
    var root = $("[data-logos]");
    if (!root || reduced) return;
    var btn = $("[data-logos-pause]", root);
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var on = root.classList.toggle("is-paused");
      btn.classList.toggle("is-paused", on);
      btn.setAttribute("aria-label", on ? "Mover los logos" : "Parar los logos");
    });
  }

  /* Wall of services: filter by purpose */
  function initWall() {
    var root = $("[data-wall]");
    if (!root) return;
    var grid = $("[data-wall-grid]", root), tiles = $$("[data-tile]", root), chips = $$("[data-wall-filter]", root);
    var more = $("[data-wall-more]", root);

    /* Phones: a few services first, the rest on request. Without JS they are all there */
    if (more) {
      grid.classList.add("is-short");
      more.hidden = false;
      $("button", more).addEventListener("click", function () {
        grid.classList.remove("is-short");
        more.hidden = true;
        var first = $(".is-extra", grid);
        if (first) first.focus({ preventScroll: true });
      });
    }

    function paint(key) {
      chips.forEach(function (c) { var on = c.getAttribute("data-wall-filter") === key; c.classList.toggle("is-active", on); c.setAttribute("aria-pressed", String(on)); });
      grid.classList.toggle("is-filtered", key !== "all");
      if (more) more.hidden = key !== "all" || !grid.classList.contains("is-short");
      tiles.forEach(function (t) { t.classList.toggle("is-hidden", key !== "all" && t.getAttribute("data-groups").split(" ").indexOf(key) === -1); });
    }
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var key = chip.getAttribute("data-wall-filter");
        chip.scrollIntoView({ block: "nearest", inline: "center", behavior: reduced ? "auto" : "smooth" });
        if (reduced || !document.startViewTransition) return paint(key);
        tiles.forEach(function (t, i) { t.style.viewTransitionName = "servicio-" + i; });
        var vt = document.startViewTransition(function () { paint(key); });
        function clear() { tiles.forEach(function (t) { t.style.viewTransitionName = ""; }); }
        vt.finished.then(clear, clear);
      });
    });
  }

  /* Works strip on the home: arrows move by roughly one screen of photos */
  function initRail() {
    var root = $("[data-rail]");
    if (!root) return;
    var track = $("[data-rail-track]", root), prev = $("[data-rail-prev]", root), next = $("[data-rail-next]", root);
    function sync() {
      prev.disabled = track.scrollLeft < 8;
      next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 8;
    }
    function move(dir) { track.scrollBy({ left: dir * track.clientWidth * 0.7, behavior: reduced ? "auto" : "smooth" }); }
    prev.addEventListener("click", function () { move(-1); });
    next.addEventListener("click", function () { move(1); });
    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  }

  /* Services index: pointing at a service shows its photo next to the list */
  function initSwap() {
    if (!matchMedia("(min-width: 960px)").matches) return;
    $$("[data-swap]").forEach(function (row) {
      function show(slug) {
        $$("[data-swap-img]", row).forEach(function (img) { img.classList.toggle("is-on", img.getAttribute("data-swap-img") === slug); });
      }
      $$("[data-swap-to]", row).forEach(function (a) {
        ["mouseenter", "focus"].forEach(function (n) { a.addEventListener(n, function () { show(a.getAttribute("data-swap-to")); }); });
      });
    });
  }

  /* Phone contact bar: in once the first screen is behind, out at the closing
     block and footer, which already carry the same buttons */
  function initCtaBar() {
    var bar = $("[data-cta-bar]");
    if (!bar) return;
    var closing = $("[data-closing]");
    function sync() {
      var past = window.scrollY > window.innerHeight * 0.75;
      var atEnd = closing && closing.getBoundingClientRect().top < window.innerHeight * 0.7;
      bar.classList.toggle("is-on", past && !atEnd);
    }
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  }

  function boot() {
    safe(initHeader, "header");
    safe(initMega, "mega");
    safe(initMobileNav, "mobileNav");
    safe(initReveals, "reveals");
    safe(initHeroVideo, "heroVideo");
    safe(initFilter, "filter");
    safe(initLightbox, "lightbox");
    safe(initLogos, "logos");
    safe(initForms, "forms");
    safe(initServicePreselect, "servicePreselect");
    safe(initJobRef, "jobRef");
    safe(initThanks, "thanks");
    safe(initMap, "map");
    safe(initCompare, "compare");
    safe(initCompareTabs, "compareTabs");
    safe(initShow, "show");
    safe(initWall, "wall");
    safe(initRail, "rail");
    safe(initSwap, "swap");
    safe(initCtaBar, "ctaBar");
    safe(initTracking, "tracking");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
