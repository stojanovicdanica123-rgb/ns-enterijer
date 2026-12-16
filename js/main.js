/* NS Enterijer: tabovi + GSAP (klizna vrata, ulazak u salon, pojavljivanje sekcija) */
(function () {
  "use strict";
  var root = document.documentElement;

  /* ---------- Mobilni meni ---------- */
  var nav = document.getElementById("nav");
  var menuBtn = nav && nav.querySelector(".nav__menu");
  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Zatvori meni" : "Otvori meni");
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
    nav.querySelectorAll(".nav__links a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); menuBtn.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("is-open") && !nav.contains(e.target)) setMenu(false);
    });
  }

  /* ---------- Telefon: dugme za poziv na dnu (posle hero sekcije, sakriveno kod kontakta) ---------- */
  var mbar = document.querySelector(".mbar");
  var usluge = document.getElementById("usluge");
  var kontakt = document.getElementById("kontakt");
  if (mbar && usluge && kontakt) {
    var ticking = false;
    var updateBar = function () {
      ticking = false;
      var vh = window.innerHeight;
      var pastHero = usluge.getBoundingClientRect().top < vh * 0.6;
      var atContact = kontakt.getBoundingClientRect().top < vh * 0.9;
      var on = pastHero && !atContact;
      if (on !== mbar.classList.contains("is-on")) {
        mbar.classList.toggle("is-on", on);
        mbar.setAttribute("aria-hidden", on ? "false" : "true");
        mbar.tabIndex = on ? 0 : -1;
      }
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(updateBar); }
    }, { passive: true });
    updateBar();
  }

  /* ---------- Tabovi (pristupačni, strelice na tastaturi) ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
    var panel = document.getElementById(tab.getAttribute("aria-controls"));
    if (window.gsap && !root.classList.contains("no-motion") && panel) {
      gsap.fromTo(panel, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" });
    }
    if (tab.scrollIntoView && window.matchMedia("(max-width: 960px)").matches) {
      tab.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    }
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { selectTab(tab, false); });
    tab.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === "Home") next = tabs[0];
      if (e.key === "End") next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });

  /* ---------- Bez GSAP-a: statičan hero ---------- */
  if (!window.gsap || !window.ScrollTrigger) {
    root.classList.add("no-motion");
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  /* telefon: bez skokova kad se traka adrese pojavi/sakrije */
  ScrollTrigger.config({ ignoreMobileResize: true });

  var mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: reduce)", function () {
    root.classList.add("no-motion");
    return function () { root.classList.remove("no-motion"); };
  });

  /* Hero: kamera ulazi u salon. Na uspravnom ekranu ramovi stoje u nizu na širem zidu,
     a kamera na kraju klizi od prvog do trećeg rama (isti ritam kao šetnja kroz galeriju). */
  mm.add({
    motion: "(prefers-reduced-motion: no-preference)",
    portrait: "(max-aspect-ratio: 4/5)"
  }, function (ctx) {
    if (!ctx.conditions.motion) return;
    var portrait = ctx.conditions.portrait;
    function depth() { return parseFloat(getComputedStyle(root).getPropertyValue("--D")) || 2600; }
    function zEnd() { return depth() - (portrait ? 150 : 330); }
    function pan() { return window.innerWidth * 0.72; } /* razmak centara ramova = 72vw */

    gsap.set("#scene", { z: -120, x: 0 });
    gsap.set(".frame__label", { autoAlpha: 0, y: 16 });

    var tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: ".salon",
        start: "top top",
        end: portrait ? "+=330%" : "+=220%",
        pin: true,
        anticipatePin: 1,
        scrub: 0.8,
        invalidateOnRefresh: true
      }
    });

    tl.to(".hint", { autoAlpha: 0, duration: 0.05 }, 0)
      .to(".intro__cols", { autoAlpha: 0, duration: 0.12 }, 0.02)
      .to(".intro", { autoAlpha: 0, y: -50, duration: 0.2, ease: "power1.in" }, 0.04)
      .to(".door--l", { xPercent: -101, duration: 0.32, ease: "power2.inOut" }, 0.08)
      .to(".door--r", { xPercent: 101, duration: 0.32, ease: "power2.inOut" }, 0.08)
      .to(".shafts", { opacity: 1, duration: 0.3 }, 0.16)
      .to("#scene", { z: zEnd, duration: 0.7, ease: "power2.inOut" }, 0.12);

    var labels = gsap.utils.toArray(".frame__label");
    if (portrait) {
      /* tokom ulaska kamera skreće ka prvom ramu, zatim klizi udesno */
      tl.to("#scene", { x: pan, duration: 0.5, ease: "power2.inOut" }, 0.32)
        .to(labels[0], { autoAlpha: 1, y: 0, duration: 0.08, ease: "power2.out" }, 0.8)
        .to("#scene", { x: 0, duration: 0.22, ease: "power2.inOut" }, 0.92)
        .to(labels[0], { autoAlpha: 0, duration: 0.06 }, 0.92)
        .to(labels[1], { autoAlpha: 1, y: 0, duration: 0.08, ease: "power2.out" }, 1.1)
        .to("#scene", { x: function () { return -pan(); }, duration: 0.22, ease: "power2.inOut" }, 1.24)
        .to(labels[1], { autoAlpha: 0, duration: 0.06 }, 1.24)
        .to(labels[2], { autoAlpha: 1, y: 0, duration: 0.08, ease: "power2.out" }, 1.42)
        .to({}, { duration: 0.12 });
    } else {
      tl.to(labels, { autoAlpha: 1, y: 0, stagger: 0.03, duration: 0.08, ease: "power2.out" }, 0.8)
        .to({}, { duration: 0.1 });
    }
  });

  mm.add("(prefers-reduced-motion: no-preference)", function () {
    /* ulazak hero teksta pri učitavanju */
    gsap.from(".intro > *", { autoAlpha: 0, y: 24, duration: 1, stagger: 0.1, ease: "power3.out", delay: 0.15 });
    gsap.from(".door__handle", { scaleY: 0, duration: 1.2, ease: "power3.out", delay: 0.3 });

    /* sekcije: pojavljivanje odozdo */
    gsap.set(".reveal", { autoAlpha: 0, y: 32 });
    ScrollTrigger.batch(".reveal", {
      start: "top 88%",
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08, ease: "power3.out", overwrite: true });
      }
    });

    return function () { gsap.set(".reveal", { clearProps: "all" }); };
  });

  /* osveži posle učitavanja fontova i slika */
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
