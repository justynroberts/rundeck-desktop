/* MIT License - Copyright (c) fintonlabs.com */
// Download links are baked into the HTML for the current release, so they work without
// JavaScript. This script points them at the latest release, offers the visitor's own
// platform first, runs the "About" dialog, and marks the guide section in view.
(function () {
  "use strict";
  var REPO = "justynroberts/pagerduty-automation-releases";
  var PATTERNS = {
    mac: /^Rundeck-Desktop-[\d.]+\.dmg$/,
    win: /^Rundeck-Desktop-Setup-[\d.]+\.exe$/,
    "linux-x64": /^Rundeck-Desktop-[\d.]+-x86_64\.AppImage$/,
    "linux-arm64": /^Rundeck-Desktop-[\d.]+-arm64\.AppImage$/,
  };
  var LABELS = { mac: "Download for macOS", win: "Download for Windows", "linux-x64": "Download for Linux", "linux-arm64": "Download for Linux (ARM)" };
  var NOTES = { mac: "macOS 12 or later · Apple silicon and Intel · signed and notarised", win: "Windows 10 or 11 · x64 and ARM · beta, not yet code-signed", "linux-x64": "Linux x64 AppImage · beta", "linux-arm64": "Linux ARM64 AppImage · beta" };

  function platform() {
    var p = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "").toLowerCase();
    var ua = navigator.userAgent.toLowerCase();
    if (p.indexOf("win") === 0 || ua.indexOf("windows") > -1) return "win";
    if (p.indexOf("linux") > -1 || ua.indexOf("linux") > -1) {
      if (ua.indexOf("android") > -1) return "mac";
      return ua.indexOf("aarch64") > -1 || ua.indexOf("arm") > -1 ? "linux-arm64" : "linux-x64";
    }
    return "mac";
  }

  var mine = platform();
  var assets = {};
  document.querySelectorAll("a[data-dl]").forEach(function (a) {
    assets[a.getAttribute("data-dl")] = { url: a.href, size: a.getAttribute("data-size") };
  });

  function applyHero() {
    var hero = document.getElementById("hero-dl");
    if (!hero) return;
    var a = assets[mine] || assets.mac;
    hero.href = a.url;
    hero.querySelector("span").textContent = LABELS[mine] || LABELS.mac;
    var note = document.getElementById("hero-note");
    if (note) note.firstChild.textContent = (NOTES[mine] || NOTES.mac) + (a.size ? " · " + a.size + " MB" : "") + " · ";
  }
  applyHero();

  // Upgrade to the latest release; on any failure the baked links stay.
  if (document.querySelector("a[data-dl]") && window.fetch) {
    fetch("https://api.github.com/repos/" + REPO + "/releases/latest", { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rel) {
        if (!rel || !rel.tag_name) return;
        var ver = rel.tag_name.replace(/^v/, "");
        (rel.assets || []).forEach(function (x) {
          Object.keys(PATTERNS).forEach(function (k) {
            if (PATTERNS[k].test(x.name)) assets[k] = { url: x.browser_download_url, size: String(Math.round(x.size / 1048576)) };
          });
        });
        document.querySelectorAll("a[data-dl]").forEach(function (a) {
          var k = a.getAttribute("data-dl");
          if (!assets[k]) return;
          a.href = assets[k].url;
          var cell = document.querySelector('[data-size-for="' + k + '"]');
          if (cell) cell.textContent = assets[k].size + " MB";
        });
        document.querySelectorAll(".dl-ver").forEach(function (s) { s.textContent = ver; });
        document.querySelectorAll("a.dl-tag").forEach(function (a) { a.href = rel.html_url; });
        applyHero();
      })
      .catch(function () {});
  }

  // About dialog (the FintonLabs credit).
  var btn = document.getElementById("about-btn");
  var dlg = document.getElementById("about");
  if (btn && dlg && dlg.showModal) {
    btn.addEventListener("click", function () { dlg.showModal(); });
    dlg.querySelector("button").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  }

  // Guide: mark the section in view.
  var links = document.querySelectorAll(".toc a");
  if (links.length && "IntersectionObserver" in window) {
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("on"); });
        var a = byId[e.target.id];
        if (a) a.classList.add("on");
      });
    }, { rootMargin: "-80px 0px -70% 0px" });
    document.querySelectorAll(".doc section[id]").forEach(function (s) { io.observe(s); });
  }
})();
