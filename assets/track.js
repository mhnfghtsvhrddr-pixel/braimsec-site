/* BraimSec first-party analytics — privacy-light by design.
   Sends only: event name, page path, referrer domain, a random
   visitor id kept in localStorage, and mobile/desktop.
   No IP, no fingerprint, no form contents, no ad cookies.
   Respects Do Not Track. */
(function () {
  "use strict";
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return;

  var ENDPOINT = "https://api.braimsec.world/api/track";

  function visitorId() {
    try {
      var id = localStorage.getItem("bs_vid");
      if (!id) {
        id = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID()
          : "v" + Date.now().toString(36) +
            Math.random().toString(36).slice(2, 14);
        localStorage.setItem("bs_vid", id);
      }
      return id;
    } catch (e) {
      return "v" + Math.random().toString(36).slice(2, 18);
    }
  }

  function referrerDomain() {
    try {
      if (!document.referrer) return "";
      var host = new URL(document.referrer).hostname.toLowerCase();
      return host === location.hostname ? "" : host;
    } catch (e) { return ""; }
  }

  function send(event) {
    var payload = JSON.stringify({
      event: event,
      path: location.pathname,
      referrer_domain: referrerDomain(),
      visitor_id: visitorId(),
      device: (window.matchMedia &&
               matchMedia("(pointer: coarse)").matches) ||
              window.innerWidth < 768 ? "mobile" : "desktop"
    });
    try {
      if (navigator.sendBeacon &&
          navigator.sendBeacon(ENDPOINT,
            new Blob([payload], { type: "text/plain" }))) return;
    } catch (e) { /* fall through to fetch */ }
    try {
      fetch(ENDPOINT, { method: "POST", body: payload, keepalive: true,
                        headers: { "Content-Type": "text/plain" } })
        .catch(function () {});
    } catch (e) { /* analytics must never break the page */ }
  }

  send("pageview");

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!a || !a.href) return;
    var url;
    try { url = new URL(a.href); } catch (err) { return; }
    if (url.hostname === "whop.com" || url.hostname.endsWith(".whop.com")) {
      send("payment_click"); /* plan/price never sent, only the click */
    } else if (url.hostname === "wa.me" || url.hostname.endsWith("whatsapp.com")) {
      send("whatsapp_click");
    } else if (url.hostname === "api.braimsec.world" &&
               url.pathname.indexOf("/trial") === 0) {
      send("trial_click");
    } else if (/pricing(\.html)?$/.test(url.pathname)) {
      send("pricing_click");
    } else if (url.pathname.indexOf("/news") !== -1) {
      send("news_click");
    } else if (/docs(\.html)?$/.test(url.pathname)) {
      send("docs_click");
    }
  }, true);

  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (form && form.classList && form.classList.contains("hero-scan")) {
      send("scan_submit"); /* never the typed repo URL */
    }
  }, true);
})();
