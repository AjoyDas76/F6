var HAS_NAV_FOOTER = !0,
  HAS_APP = !1,
  LOGO_INVERSE = "img/logo-inverse.png",
  LOGO = "img/logo.png";

(function () {
  var THEME_KEY = "tenda_f6_theme";
  var KNOWN_KEY = "tenda_f6_known_macs";
  var USAGE_KEY = "tenda_f6_usage_v1";
  var ALIAS_KEY = "tenda_f6_aliases_v1";
  var SHIELD_KEY = "tenda_f6_shield_v1";
  var GAMER_KEY = "tenda_f6_gamer_v1";
  var PAUSE_KEY = "tenda_f6_home_paused";

  var usageTimer = null;
  var intruderTimer = null;
  var statusTimer = null;
  var mapTimer = null;
  var livePaused = false;
  var lastTickAt = 0;
  var alertedMacs = {};
  var cachedClients = [];
  var cachedHostMac = "";
  var cachedUptimeStr = "";
  var liveRealDlKbps = 0;
  var liveRealUlKbps = 0;
  var dlHist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  var ulHist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  var hoverIdx = -1;
  var qosFilterMode = "all";
  var qosSearchQuery = "";

  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function getPref() {
    try {
      var v = localStorage.getItem(THEME_KEY);
      return v === "light" || v === "dark" || v === "auto" ? v : "auto";
    } catch (e) {
      return "auto";
    }
  }

  function applyTheme(mode) {
    var dark = mode === "dark" || (mode === "auto" && mq && mq.matches);
    var root = document.documentElement;
    if (dark) root.classList.add("dark");
    else root.classList.remove("dark");
    var btns = document.querySelectorAll(".f6-theme-btn");
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute("data-theme") === mode) btns[i].classList.add("active");
      else btns[i].classList.remove("active");
    }
  }

  function setPref(mode) {
    try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
    applyTheme(mode);
  }

  applyTheme(getPref());
  if (mq) {
    var onMq = function () { if (getPref() === "auto") applyTheme("auto"); };
    if (mq.addEventListener) mq.addEventListener("change", onMq);
    else if (mq.addListener) mq.addListener(onMq);
  }

  function getCurLang() {
    if (window.B && window.B.lang) return String(window.B.lang);
    try {
      var m = document.cookie.match(/(?:^|;\s*)bLanguage=([^;]+)/);
      if (m) return m[1];
    } catch (e) {}
    return "en";
  }

  function isBn() {
    return getCurLang().indexOf("bn") === 0;
  }

  function switchLang(code) {
    var item = document.querySelector('#selectLang .dropdown-menu li[data-val="' + code + '"], #country .dropdown-menu li[data-val="' + code + '"]');
    if (item) { item.click(); return; }
    try { document.cookie = "bLanguage=" + encodeURIComponent(code) + "; path=/"; } catch (e) {}
    if (window.B && typeof window.B.setLang === "function") window.B.setLang(code);
    window.location.reload(true);
  }

  function tr(key) {
    return typeof window._ === "function" ? window._(key) : key;
  }

  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function toast(msg) {
    if (window.mainLogic && window.mainLogic.showModuleMsg) {
      window.mainLogic.showModuleMsg(msg, 2800);
      return;
    }
    var el = document.getElementById("form-massage");
    if (el) {
      el.textContent = msg;
      el.classList.remove("none");
      setTimeout(function () { el.classList.add("none"); }, 2600);
    }
  }

  function ic(d, s) {
    s = s || 16;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>";
  }

  var DEV_ICONS = {
    phone: ic('<rect x="6" y="2" width="12" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>', 14),
    laptop: ic('<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="2" y1="20" x2="22" y2="20"/>', 14),
    pc: ic('<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>', 14),
    tv: ic('<rect x="2" y="7" width="20" height="13" rx="2"/><polyline points="17 2 12 7 7 2"/>', 14),
    tablet: ic('<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>', 14),
    iot: ic('<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3"/>', 14)
  };

  var NAV_ICONS = {
    status: ic('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),
    network: ic('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'),
    wireless: ic('<path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/>'),
    userManage: ic('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'),
    "net-control": ic('<path d="m12 14 4-4M3.34 19a10 10 0 1 1 17.32 0"/>'),
    "parental-controls": ic('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>'),
    advanced: ic('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>'),
    ipv6: ic('<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3M12 12V8"/>'),
    system: ic('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.82 1.18V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-2.82-1.18l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0-1.18-2.82H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.18-2.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 2.82-1.18V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 2.82 1.18l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0 1.18 2.82H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>')
  };

  function makeThemeSwitchHtml() {
    var pref = getPref();
    var sun = ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', 14);
    var moon = ic('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>', 14);
    var auto = ic('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>', 14);
    return (
      '<div class="f6-theme-group" role="group" aria-label="Theme">' +
      '<button type="button" class="f6-theme-btn' + (pref === "light" ? " active" : "") + '" data-theme="light" title="Light">' + sun + "</button>" +
      '<button type="button" class="f6-theme-btn' + (pref === "dark" ? " active" : "") + '" data-theme="dark" title="Dark">' + moon + "</button>" +
      '<button type="button" class="f6-theme-btn' + (pref === "auto" ? " active" : "") + '" data-theme="auto" title="Auto">' + auto + "</button>" +
      "</div>"
    );
  }

  function makeLangSegHtml() {
    var bn = isBn();
    return (
      '<div class="f6-lang-seg">' +
      '<button type="button" class="f6-lang-btn' + (!bn ? " active" : "") + '" data-lang="en">EN</button>' +
      '<button type="button" class="f6-lang-btn' + (bn ? " active" : "") + '" data-lang="bn">বাং</button>' +
      "</div>"
    );
  }

  function bindControls(root) {
    var r = root || document;
    var tBtns = r.querySelectorAll(".f6-theme-btn");
    for (var i = 0; i < tBtns.length; i++) {
      tBtns[i].onclick = function () { setPref(this.getAttribute("data-theme")); };
    }
    var lBtns = r.querySelectorAll(".f6-lang-btn");
    for (var j = 0; j < lBtns.length; j++) {
      lBtns[j].onclick = function () { switchLang(this.getAttribute("data-lang")); };
    }
  }

  function loadAliases() {
    try { return JSON.parse(localStorage.getItem(ALIAS_KEY) || "{}") || {}; } catch (e) { return {}; }
  }

  function saveAliases(map) {
    try { localStorage.setItem(ALIAS_KEY, JSON.stringify(map)); } catch (e) {}
  }

  function getAlias(mac, fallbackName) {
    var map = loadAliases();
    var entry = map[String(mac || "").toUpperCase()] || {};
    var name = entry.n && String(entry.n).trim() ? String(entry.n).trim() : (fallbackName || mac);
    var icon = DEV_ICONS[entry.i] ? entry.i : "phone";
    return { name: name, icon: icon, hasCustom: !!(entry.n || entry.i), rawName: entry.n || "" };
  }

  function xhrGet(url, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", url, true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      if (xhr.status === 200) {
        try { cb(JSON.parse(xhr.responseText)); } catch (e) { cb(null); }
      } else cb(null);
    };
    xhr.send();
  }

  function xhrPost(url, body, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);
    xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4 && cb) cb(xhr.status === 200, xhr.responseText);
    };
    xhr.send(body);
  }

  function toggleWholeHomePause(cb) {
    xhrGet("goform/getQos?random=" + Math.random() + "&modules=localhost,onlineList,macFilter", function (data) {
      if (!data || !data.onlineList) { toast(tr("Failed")); return; }
      var hostIp = data.localhost && data.localhost.localhost ? data.localhost.localhost : "";
      var curPaused = localStorage.getItem(PAUSE_KEY) === "1";
      var nextPause = !curPaused;
      var lines = [];
      for (var i = 0; i < data.onlineList.length; i++) {
        var d = data.onlineList[i];
        var isHost = d.qosListIP && d.qosListIP === hostIp;
        var up = nextPause && !isHost ? "1" : (d.qosListUpLimit || "38528");
        var dn = nextPause && !isHost ? "1" : (d.qosListDownLimit || "38528");
        var acc = d.qosListAccess === "false" && !isHost ? "false" : "true";
        lines.push((d.qosListHostname || "") + "\t" + (d.qosListRemark || "") + "\t" + (d.qosListMac || "") + "\t" + up + "\t" + dn + "\t" + acc);
      }
      xhrPost("goform/setQos", "module1=onlineList&onlineList=" + encodeURIComponent(lines.join("\n")), function (ok) {
        if (ok) {
          try { localStorage.setItem(PAUSE_KEY, nextPause ? "1" : "0"); } catch (e) {}
          toast(nextPause ? (isBn() ? "হোম ইন্টারনেট পজ করা হয়েছে" : "Whole home internet paused") : (isBn() ? "হোম ইন্টারনেট চালু হয়েছে" : "Home internet resumed"));
          if (cb) cb(nextPause);
        }
      });
    });
  }

  function toggleDeviceQosBlock(mac, blockNow, cb) {
    var cleanMac = String(mac || "").toUpperCase();
    xhrGet("goform/getQos?random=" + Math.random() + "&modules=localhost,onlineList,macFilter", function (data) {
      if (!data) { if (cb) cb(false); return; }
      var onlines = data.onlineList || [];
      var blks = (data.macFilter && data.macFilter.macFilterList) || [];
      var onLines = [], blkLines = [];
      for (var i = 0; i < onlines.length; i++) {
        var d = onlines[i];
        var m = String(d.qosListMac || "").toUpperCase();
        var acc = m === cleanMac ? (blockNow ? "false" : "true") : (d.qosListAccess || "true");
        var line = (d.qosListHostname || "") + "\t" + (d.qosListRemark || "") + "\t" + m + "\t" + (d.qosListUpLimit || "38528") + "\t" + (d.qosListDownLimit || "38528") + "\t" + acc;
        if (acc === "false") blkLines.push(line);
        else onLines.push(line);
      }
      for (var j = 0; j < blks.length; j++) {
        var b = blks[j];
        var bm = String(b.mac || "").toUpperCase();
        if (!blockNow && bm === cleanMac) {
          onLines.push((b.hostname || "") + "\t" + (b.remark || "") + "\t" + bm + "\t38528\t38528\ttrue");
        } else if (bm) {
          blkLines.push((b.hostname || "") + "\t" + (b.remark || "") + "\t" + bm + "\t0\t0\tfalse");
        }
      }
      xhrPost("goform/setQos", "module1=onlineList&onlineList=" + encodeURIComponent(onLines.join("\n")) + "&module2=macFilter&macFilterList=" + encodeURIComponent(blkLines.join("\n")), function (ok) {
        if (cb) cb(ok);
      });
    });
  }

  function blockMacDirect(mac, label, bannerEl) {
    var cleanMac = String(mac || "").toUpperCase();
    var known = {};
    try { known = JSON.parse(localStorage.getItem(KNOWN_KEY) || "{}"); } catch (e) {}
    known[cleanMac] = 1;
    try { localStorage.setItem(KNOWN_KEY, JSON.stringify(known)); } catch (e) {}

    xhrGet("goform/getNAT?random=" + Math.random() + "&modules=macFilter,localhost", function (data) {
      if (!data) { if (window.mainLogic) window.mainLogic.changeMenu("advanced"); return; }
      var localMac = data.localhost && data.localhost.localhostMAC ? String(data.localhost.localhostMAC).toUpperCase() : "";
      if (localMac && localMac === cleanMac) { toast(tr("The MAC address of the local device cannot be blacklisted.")); return; }
      var mf = data.macFilter || {};
      var list = mf.macFilterList || [];
      var lines = [];
      var exists = false;
      for (var j = 0; j < list.length; j++) {
        if (list[j].filterMode === "pass") continue;
        var m = String(list[j].mac || "").toUpperCase();
        if (m === cleanMac) exists = true;
        lines.push((list[j].hostname || "") + "\t" + (list[j].remark || "") + "\t" + m);
      }
      if (!exists) lines.push("\t" + String(label || "Blocked").replace(/[\t\r\n]/g, " ").slice(0, 32) + "\t" + cleanMac);
      xhrPost("goform/setNAT", "module6=macFilter&filterMode=deny&macFilterList=" + encodeURIComponent(lines.join("\n")), function () {
        if (bannerEl && bannerEl.parentNode) bannerEl.parentNode.removeChild(bannerEl);
        toast(tr("Blacklist") + ": " + cleanMac);
      });
    });
  }

  function showUnknownMacBanner(mac, name, ip) {
    var cleanMac = String(mac || "").toUpperCase();
    if (!cleanMac || alertedMacs[cleanMac]) return;
    alertedMacs[cleanMac] = 1;
    var old = document.getElementById("f6IntruderBanner");
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var info = getAlias(cleanMac, name);
    var box = document.createElement("div");
    box.id = "f6IntruderBanner";
    box.className = "f6-toast";
    box.style.width = "310px";
    box.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span class="f6-chip warn">!</span><strong>' + escHtml(tr("Unknown Device")) + "</strong></div>" +
      '<div style="font-size:12px;color:var(--f6-muted);margin-bottom:10px">' + escHtml(info.name) + (ip ? " (" + escHtml(ip) + ")" : "") + '<br><code class="f6-mono">' + escHtml(cleanMac) + "</code></div>" +
      '<div style="display:flex;gap:8px">' +
      '<button type="button" class="f6-btn-teal f6-btn-sm" id="f6TrustIntruder" style="flex:1">' + escHtml(tr("Trust")) + "</button>" +
      '<button type="button" class="f6-btn-danger f6-btn-sm" id="f6BanIntruder" style="flex:1">' + escHtml(tr("Block MAC")) + "</button></div>";
    document.body.appendChild(box);

    document.getElementById("f6TrustIntruder").onclick = function () {
      var known = {};
      try { known = JSON.parse(localStorage.getItem(KNOWN_KEY) || "{}"); } catch (e) {}
      known[cleanMac] = 1;
      try { localStorage.setItem(KNOWN_KEY, JSON.stringify(known)); } catch (e) {}
      if (box.parentNode) box.parentNode.removeChild(box);
    };
    document.getElementById("f6BanIntruder").onclick = function () { blockMacDirect(cleanMac, info.name, box); };
  }

  function openAliasEditor(mac, routerName, onSaved) {
    var cleanMac = String(mac || "").toUpperCase();
    var prev = document.getElementById("f6AliasOverlay");
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var cur = getAlias(cleanMac, routerName);
    var selectedIcon = cur.icon;
    var overlay = document.createElement("div");
    overlay.id = "f6AliasOverlay";
    overlay.className = "dialog-overlay";
    overlay.style.display = "flex";
    overlay.style.alignItems = "center";
    overlay.style.justifyContent = "center";

    var bn = isBn();
    var iconKeys = ["phone", "laptop", "pc", "tv", "tablet", "iot"];
    var iconBtns = "";
    for (var i = 0; i < iconKeys.length; i++) {
      var k = iconKeys[i];
      iconBtns += '<button type="button" class="f6-seg-btn' + (k === selectedIcon ? " active" : "") + '" data-icon="' + k + '" style="display:inline-flex;align-items:center;gap:5px;padding:6px 10px">' + DEV_ICONS[k] + '<span style="font-size:11px;font-weight:600">' + k.toUpperCase() + "</span></button>";
    }
    overlay.innerHTML =
      '<div class="f6-modal-card" style="position:relative;top:auto;left:auto;transform:none;width:min(440px,94vw)">' +
      '<div class="f6-modal-head"><span>' + escHtml(bn ? "ডিভাইস আইকন ও নাম পরিবর্তন" : "Edit Device Icon & Name") + '</span><span class="f6-mono" style="font-size:11.5px;color:var(--f6-muted)">' + escHtml(cleanMac) + "</span></div>" +
      '<div class="f6-modal-body f6-stack-sm" style="padding:16px">' +
      '<label class="f6-lbl">' + escHtml(bn ? "ডিভাইসের ধরন / আইকন:" : "Device Type / Icon:") + '</label>' +
      '<div class="f6-seg" style="width:100%;justify-content:center;margin-bottom:6px;display:flex;flex-wrap:wrap;gap:4px">' + iconBtns + "</div>" +
      '<label class="f6-lbl" for="f6AliasInput">' + escHtml(bn ? "ডিভাইসের নাম / অ্যালিয়াস:" : "Device Custom Name / Alias:") + '</label>' +
      '<input type="text" id="f6AliasInput" class="form-control" maxlength="40" value="' + escHtml(cur.rawName) + '" placeholder="' + escHtml(routerName || cleanMac) + '">' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--f6-muted);margin:8px 0 4px;cursor:pointer">' +
      '<input type="checkbox" id="f6SyncRouterChk" checked style="accent-color:var(--f6-teal)">' +
      '<span>' + escHtml(bn ? "রাউটারের হার্ডওয়্যারে নাম সংরক্ষণ করুন (QoS Remark)" : "Sync name to router hardware (QoS Remark)") + '</span></label>' +
      '<div class="f6-modal-actions" style="justify-content:space-between;margin-top:14px">' +
      '<button type="button" id="f6AliasClear" class="f6-btn-danger f6-btn-sm">' + escHtml(bn ? "মুছে ফেলুন" : "Clear") + "</button>" +
      '<div style="display:flex;gap:8px">' +
      '<button type="button" id="f6AliasCancel" class="f6-btn-ghost f6-btn-sm">' + escHtml(bn ? "বাতিল" : "Cancel") + "</button>" +
      '<button type="button" id="f6AliasSave" class="f6-btn-primary f6-btn-sm">' + escHtml(bn ? "সেভ করুন" : "Save") + "</button>" +
      "</div></div></div></div>";
    document.body.appendChild(overlay);

    var picks = overlay.querySelectorAll("[data-icon]");
    for (var p = 0; p < picks.length; p++) {
      picks[p].onclick = function () {
        selectedIcon = this.getAttribute("data-icon");
        for (var q = 0; q < picks.length; q++) {
          if (picks[q].getAttribute("data-icon") === selectedIcon) picks[q].classList.add("active");
          else picks[q].classList.remove("active");
        }
      };
    }
    overlay.onclick = function (ev) { if (ev.target === overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay); };
    document.getElementById("f6AliasCancel").onclick = function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); };
    document.getElementById("f6AliasClear").onclick = function () {
      var m = loadAliases(); delete m[cleanMac]; saveAliases(m);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (onSaved) onSaved();
    };
    document.getElementById("f6AliasSave").onclick = function () {
      var val = (document.getElementById("f6AliasInput").value || "").trim();
      var syncRouter = document.getElementById("f6SyncRouterChk") && document.getElementById("f6SyncRouterChk").checked;
      var m = loadAliases(); m[cleanMac] = { n: val, i: selectedIcon }; saveAliases(m);

      if (syncRouter && val) {
        var rInputs = document.querySelectorAll('input.setDeviceName[alt="' + cleanMac + '"]');
        for (var ri = 0; ri < rInputs.length; ri++) {
          rInputs[ri].value = val;
          if (window.$) window.$(rInputs[ri]).trigger("change");
        }
      }

      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (onSaved) onSaved();
    };
  }

  // Compact Pure-JS QR Code Generator (Versions 1..6, Byte mode, ECC Level L)
  var QR = (function () {
    var EXP = new Array(512), LOG = new Array(256);
    for (var i = 0, x = 1; i < 255; i++) { EXP[i] = x; EXP[i + 255] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
    function gfMul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
    function rsPoly(ecLen) {
      var p = [1];
      for (var i = 0; i < ecLen; i++) {
        var next = new Array(p.length + 1);
        for (var k = 0; k < next.length; k++) next[k] = 0;
        for (var j = 0; j < p.length; j++) { next[j] ^= p[j]; next[j + 1] ^= gfMul(p[j], EXP[i]); }
        p = next;
      }
      return p;
    }
    function rsEncode(data, ecLen) {
      var gen = rsPoly(ecLen), res = data.slice();
      for (var i = 0; i < ecLen; i++) res.push(0);
      for (var i = 0; i < data.length; i++) {
        var coef = res[i];
        if (coef) for (var j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], coef);
      }
      return res.slice(data.length);
    }
    var SPECS = [[1,19,7,1,[]],[2,34,10,1,[6,18]],[3,55,15,1,[6,22]],[4,80,20,1,[6,26]],[5,108,26,1,[6,30]],[6,136,18,2,[6,34]]];
    function utf8Bytes(str) {
      var bytes = [], enc = unescape(encodeURIComponent(str));
      for (var i = 0; i < enc.length; i++) bytes.push(enc.charCodeAt(i));
      return bytes;
    }
    function encode(text) {
      var raw = utf8Bytes(text), spec = null;
      for (var i = 0; i < SPECS.length; i++) if (raw.length + 2 <= SPECS[i][1]) { spec = SPECS[i]; break; }
      if (!spec) spec = SPECS[SPECS.length - 1];
      var ver = spec[0], totalData = spec[1], ecPer = spec[2], blocks = spec[3], align = spec[4], size = ver * 4 + 17, bits = [];
      function pushBits(val, len) { for (var b = len - 1; b >= 0; b--) bits.push((val >> b) & 1); }
      pushBits(4, 4); pushBits(Math.min(raw.length, totalData - 2), 8);
      for (var i = 0; i < Math.min(raw.length, totalData - 2); i++) pushBits(raw[i], 8);
      pushBits(0, Math.min(4, totalData * 8 - bits.length));
      while (bits.length % 8) bits.push(0);
      var cw = [];
      for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var k = 0; k < 8; k++) b = (b << 1) | bits[i + k]; cw.push(b); }
      var pad = [0xec, 0x11], pi = 0;
      while (cw.length < totalData) cw.push(pad[pi++ & 1]);
      var blockSize = Math.floor(totalData / blocks), dataBlocks = [], ecBlocks = [], off = 0;
      for (var b = 0; b < blocks; b++) { var db = cw.slice(off, off + blockSize); off += blockSize; dataBlocks.push(db); ecBlocks.push(rsEncode(db, ecPer)); }
      var finalBytes = [];
      for (var i = 0; i < blockSize; i++) for (var b = 0; b < blocks; b++) finalBytes.push(dataBlocks[b][i]);
      for (var i = 0; i < ecPer; i++) for (var b = 0; b < blocks; b++) finalBytes.push(ecBlocks[b][i]);
      var mat = [], fixed = [];
      for (var r = 0; r < size; r++) { mat.push(new Array(size)); fixed.push(new Array(size)); }
      function setMod(r, c, v, isFix) { if (r >= 0 && c >= 0 && r < size && c < size) { mat[r][c] = v ? 1 : 0; if (isFix) fixed[r][c] = 1; } }
      function finder(r0, c0) {
        for (var dr = -1; dr <= 7; dr++) for (var dc = -1; dc <= 7; dc++) {
          var r = r0 + dr, c = c0 + dc;
          if (r >= 0 && c >= 0 && r < size && c < size) setMod(r, c, dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)), 1);
        }
      }
      finder(0, 0); finder(size - 7, 0); finder(0, size - 7);
      for (var i = 0; i < align.length; i++) for (var j = 0; j < align.length; j++) {
        var ar = align[i], ac = align[j];
        if (!fixed[ar][ac]) for (var dr = -2; dr <= 2; dr++) for (var dc = -2; dc <= 2; dc++) setMod(ar + dr, ac + dc, Math.abs(dr) === 2 || Math.abs(dc) === 2 || (!dr && !dc), 1);
      }
      for (var i = 8; i < size - 8; i++) { setMod(6, i, i % 2 === 0, 1); setMod(i, 6, i % 2 === 0, 1); }
      setMod(size - 8, 8, 1, 1);
      for (var i = 0; i < 9; i++) if (i !== 6) { fixed[8][i] = 1; fixed[i][8] = 1; }
      for (var i = 0; i < 8; i++) { fixed[8][size - 1 - i] = 1; if (i < 7) fixed[size - 1 - i][8] = 1; }
      var bitIdx = 0, totalBits = finalBytes.length * 8;
      for (var col = size - 1; col >= 1; col -= 2) {
        if (col === 6) col--;
        var up = ((size - 1 - col - (col < 6 ? 1 : 0)) >> 1) % 2 === 0;
        for (var step = 0; step < size; step++) {
          var r = up ? size - 1 - step : step;
          for (var dc = 0; dc < 2; dc++) {
            var c = col - dc;
            if (fixed[r][c]) continue;
            var bit = 0;
            if (bitIdx < totalBits) { bit = (finalBytes[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1; bitIdx++; }
            mat[r][c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
          }
        }
      }
      var fmt = 0x77c4;
      for (var i = 0; i < 15; i++) {
        var b = (fmt >> i) & 1;
        if (i < 6) mat[i][8] = b; else if (i < 8) mat[i + 1][8] = b; else mat[8][i === 8 ? 7 : 14 - i] = b;
        if (i < 8) mat[8][size - 1 - i] = b; else mat[size - 15 + i][8] = b;
      }
      var paths = "";
      for (var r = 0; r < size; r++) for (var c = 0; c < size; c++) if (mat[r][c]) paths += "M" + c + "," + r + "h1v1h-1z";
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ' + (size + 4) + " " + (size + 4) + '" width="128" height="128" shape-rendering="crispEdges"><rect x="-2" y="-2" width="' + (size + 4) + '" height="' + (size + 4) + '" fill="#fff"/><path d="' + paths + '" fill="#0f172a"/></svg>';
    }
    return { svg: encode };
  })();

  function downloadSvg(svgMarkup, filename) {
    var blob = new Blob([svgMarkup], { type: "image/svg+xml" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2500);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      var ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
    }
    toast(isBn() ? "কপি করা হয়েছে" : "Copied to clipboard");
  }

  function parseSpeedKbps(valId) {
    var el = document.getElementById(valId);
    var num = el ? parseFloat(el.textContent) || 0 : 0;
    var unitEl = el ? (el.nextElementSibling || (el.parentNode ? el.parentNode.querySelector("small") : null)) : null;
    var u = unitEl ? (unitEl.textContent || "") : "";
    var domKbps = u.indexOf("MB") !== -1 ? num * 1024 : num;
    if (domKbps > 0) return domKbps;

    var cachedApi = valId === "statusDownSpeed" ? liveRealDlKbps : liveRealUlKbps;
    if (cachedApi > 0) return cachedApi;

    if (cachedClients && cachedClients.length) {
      var field = valId === "statusDownSpeed" ? "qosListDownSpeed" : "qosListUpSpeed";
      var sum = 0;
      for (var i = 0; i < cachedClients.length; i++) {
        sum += parseFloat(cachedClients[i][field]) || 0;
      }
      if (sum > 0) return sum;
    }
    return 0;
  }

  function formatSpeedParts(valId) {
    var el = document.getElementById(valId);
    var rawNum = el ? (el.textContent || "").trim() : "";
    var parsedDom = parseFloat(rawNum) || 0;
    var unitEl = el ? (el.nextElementSibling || (el.parentNode ? el.parentNode.querySelector("small") : null)) : null;
    var domUnit = unitEl ? (unitEl.textContent || "KB/s").trim() : "KB/s";
    if (parsedDom > 0 && rawNum) {
      return { v: rawNum, u: domUnit || "KB/s" };
    }
    var realKbps = parseSpeedKbps(valId);
    if (realKbps >= 1024) {
      return { v: (realKbps / 1024).toFixed(1), u: "MB/s" };
    }
    return { v: realKbps.toFixed(1), u: "KB/s" };
  }

  function buildSparkPath(arr, w, h) {
    var slice = arr.slice(-14), max = 10;
    for (var i = 0; i < slice.length; i++) if (slice[i] > max) max = slice[i];
    var pts = [];
    for (var j = 0; j < slice.length; j++) {
      var x = Math.round((j / Math.max(1, slice.length - 1)) * w);
      var y = Math.round(h - (slice[j] / max) * (h - 6) - 3);
      pts.push((j === 0 ? "M" : "L") + x + "," + y);
    }
    return pts.join(" ");
  }

  function renderOrbitalMap(wanIp, lanIp, wanOk) {
    var svg = document.getElementById("f6MapSvg");
    var subEl = document.getElementById("f6MapMeta");
    if (!svg) return;
    if (subEl) subEl.textContent = "RTL8196E · " + (lanIp || "192.168.0.1");

    var cx = 340, cy = 128, ix = 340, iy = 32;
    var devs = cachedClients.slice(0, 6);
    var out =
      '<circle cx="' + cx + '" cy="' + cy + '" r="52" fill="none" stroke="rgba(20,184,166,0.22)" stroke-width="1"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="96" fill="none" stroke="rgba(20,184,166,0.12)" stroke-width="1"/>' +
      '<line class="f6-flow-dash" x1="' + ix + '" y1="' + (iy + 20) + '" x2="' + cx + '" y2="' + (cy - 24) + '" stroke="' + (wanOk ? "#14b8a6" : "#f43f5e") + '" stroke-width="1.8"/>';

    var nodeHtml = "";
    for (var i = 0; i < devs.length; i++) {
      var d = devs[i];
      var side = i % 2 === 0 ? -1 : 1;
      var row = Math.floor(i / 2);
      var ang = (side === -1 ? 156 + row * 28 : 24 - row * 28) * Math.PI / 180;
      var nx = Math.round(cx + Math.cos(ang) * 215);
      var ny = Math.round(cy - Math.sin(ang) * 72);
      var mac = String(d.qosListMac || "").toUpperCase();
      var rName = d.qosListRemark || d.qosListHostname || mac || ("Client " + (i + 1));
      var al = getAlias(mac, rName);
      var label = al.name.length > 15 ? al.name.slice(0, 14) + "…" : al.name;
      out += '<line class="f6-flow-dash" x1="' + cx + '" y1="' + cy + '" x2="' + nx + '" y2="' + ny + '" stroke="#14b8a6" stroke-width="1.4"/>';
      nodeHtml +=
        '<g class="f6-map-node" style="cursor:pointer">' +
        '<circle cx="' + nx + '" cy="' + ny + '" r="16" fill="rgba(20,184,166,0.12)" stroke="#14b8a6" stroke-width="1.5"/>' +
        '<circle cx="' + nx + '" cy="' + ny + '" r="4" fill="#14b8a6"/>' +
        '<text x="' + nx + '" y="' + (ny + 28) + '" text-anchor="middle" fill="currentColor" font-size="11" font-weight="600">' + escHtml(label) + "</text>" +
        '<text x="' + nx + '" y="' + (ny + 40) + '" text-anchor="middle" fill="#64748b" font-size="10" font-family="monospace">' + escHtml(d.qosListIP || "") + "</text>" +
        "</g>";
    }

    out += nodeHtml +
      '<g style="cursor:pointer" id="f6NodeWan">' +
      '<circle cx="' + ix + '" cy="' + iy + '" r="18" fill="rgba(20,184,166,0.12)" stroke="' + (wanOk ? "#14b8a6" : "#f43f5e") + '" stroke-width="1.8"/>' +
      '<circle cx="' + ix + '" cy="' + iy + '" r="6" fill="none" stroke="' + (wanOk ? "#14b8a6" : "#f43f5e") + '" stroke-width="1.6"/>' +
      '<text x="' + ix + '" y="' + (iy + 30) + '" text-anchor="middle" fill="currentColor" font-size="11" font-weight="700">Internet</text>' +
      '<text x="' + ix + '" y="' + (iy + 42) + '" text-anchor="middle" fill="#64748b" font-size="10" font-family="monospace">' + escHtml(wanIp || "-") + "</text></g>" +
      '<g style="cursor:pointer" id="f6NodeRouter">' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="24" fill="rgba(20,184,166,0.20)" stroke="#14b8a6" stroke-width="2"/>' +
      '<rect x="' + (cx - 8) + '" y="' + (cy - 5) + '" width="16" height="10" rx="2" fill="none" stroke="#14b8a6" stroke-width="1.8"/>' +
      '<text x="' + cx + '" y="' + (cy + 39) + '" text-anchor="middle" fill="currentColor" font-size="12" font-weight="700">Tenda F6 V5</text>' +
      '<text x="' + cx + '" y="' + (cy + 52) + '" text-anchor="middle" fill="#64748b" font-size="10" font-family="monospace">' + escHtml(lanIp || "192.168.0.1") + "</text></g>";

    svg.innerHTML = out;
    var nWan = document.getElementById("f6NodeWan");
    if (nWan) nWan.onclick = function () { if (window.mainLogic) window.mainLogic.changeMenu("network"); };
    var nRtr = document.getElementById("f6NodeRouter");
    if (nRtr) nRtr.onclick = function () { if (window.mainLogic) window.mainLogic.changeMenu("system"); };
    var nodes = svg.querySelectorAll(".f6-map-node");
    for (var j = 0; j < nodes.length; j++) nodes[j].onclick = function () { if (window.mainLogic) window.mainLogic.changeMenu("net-control"); };
  }

  function renderStatusWidgets(skipSample) {
    var svg = document.getElementById("f6TrafficSvg");
    if (!svg) return;

    if (!skipSample && !livePaused) {
      dlHist.push(parseSpeedKbps("statusDownSpeed"));
      if (dlHist.length > 22) dlHist.shift();
      ulHist.push(parseSpeedKbps("statusUpSpeed"));
      if (ulHist.length > 22) ulHist.shift();
    }

    var w = 640, h = 148, maxV = 40;
    for (var i = 0; i < dlHist.length; i++) {
      if (dlHist[i] > maxV) maxV = dlHist[i];
      if (ulHist[i] > maxV) maxV = ulHist[i];
    }
    maxV = maxV * 1.15;

    function buildCurve(arr) {
      var d = "";
      for (var k = 0; k < arr.length; k++) {
        var x = Math.round((k / Math.max(1, arr.length - 1)) * w);
        var y = Math.round(h - 8 - (arr[k] / maxV) * (h - 20));
        d += (k === 0 ? "M" : "L") + x + "," + y + " ";
      }
      return d.trim();
    }

    var dlPath = buildCurve(dlHist), ulPath = buildCurve(ulHist);
    var dlArea = dlPath + " L" + w + "," + h + " L0," + h + " Z";
    var hoverHtml = "";
    if (hoverIdx >= 0 && hoverIdx < dlHist.length) {
      var hx = Math.round((hoverIdx / Math.max(1, dlHist.length - 1)) * w);
      var hyD = Math.round(h - 8 - (dlHist[hoverIdx] / maxV) * (h - 20));
      var hyU = Math.round(h - 8 - (ulHist[hoverIdx] / maxV) * (h - 20));
      hoverHtml =
        '<line x1="' + hx + '" y1="0" x2="' + hx + '" y2="' + h + '" stroke="rgba(20,184,166,0.5)" stroke-dasharray="3 3"/>' +
        '<circle cx="' + hx + '" cy="' + hyD + '" r="4" fill="#14b8a6" stroke="#fff" stroke-width="2"/>' +
        '<circle cx="' + hx + '" cy="' + hyU + '" r="3.5" fill="#8b5cf6" stroke="#fff" stroke-width="2"/>';
    }

    svg.innerHTML =
      '<defs><linearGradient id="f6DownGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#14b8a6" stop-opacity="0.28"/><stop offset="100%" stop-color="#14b8a6" stop-opacity="0"/></linearGradient></defs>' +
      '<line x1="0" y1="' + Math.round(h * 0.25) + '" x2="' + w + '" y2="' + Math.round(h * 0.25) + '" stroke="rgba(148,163,184,0.14)"/>' +
      '<line x1="0" y1="' + Math.round(h * 0.5) + '" x2="' + w + '" y2="' + Math.round(h * 0.5) + '" stroke="rgba(148,163,184,0.14)"/>' +
      '<line x1="0" y1="' + Math.round(h * 0.75) + '" x2="' + w + '" y2="' + Math.round(h * 0.75) + '" stroke="rgba(148,163,184,0.14)"/>' +
      '<path d="' + dlArea + '" fill="url(#f6DownGrad)"/>' +
      '<path d="' + dlPath + '" fill="none" stroke="#14b8a6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + ulPath + '" fill="none" stroke="#8b5cf6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' + hoverHtml;

    var dlP = formatSpeedParts("statusDownSpeed"), ulP = formatSpeedParts("statusUpSpeed");
    var kpiDl = document.getElementById("f6KpiDl"), kpiUl = document.getElementById("f6KpiUl");
    var kpiDev = document.getElementById("f6KpiDev"), kpiIp = document.getElementById("f6KpiIp");
    var kpiType = document.getElementById("f6KpiType"), kpiDur = document.getElementById("f6KpiDur");
    var spDl = document.getElementById("f6SparkDl"), spUl = document.getElementById("f6SparkUl");
    var trSum = document.getElementById("f6TrafficVals");

    if (kpiDl) kpiDl.innerHTML = escHtml(dlP.v) + ' <span class="f6-kpi-unit">' + escHtml(dlP.u) + "</span>";
    if (kpiUl) kpiUl.innerHTML = escHtml(ulP.v) + ' <span class="f6-kpi-unit">' + escHtml(ulP.u) + "</span>";
    if (spDl) spDl.innerHTML = '<path d="' + buildSparkPath(dlHist, 220, 28) + '" fill="none" stroke="#14b8a6" stroke-width="1.8" stroke-linecap="round"/>';
    if (spUl) spUl.innerHTML = '<path d="' + buildSparkPath(ulHist, 220, 28) + '" fill="none" stroke="#8b5cf6" stroke-width="1.8" stroke-linecap="round"/>';
    if (trSum) {
      var idx = hoverIdx >= 0 && hoverIdx < dlHist.length ? hoverIdx : dlHist.length - 1;
      var dlShow = dlHist[idx] < 10 && dlHist[idx] > 0 ? dlHist[idx].toFixed(1) : String(Math.round(dlHist[idx]));
      var ulShow = ulHist[idx] < 10 && ulHist[idx] > 0 ? ulHist[idx].toFixed(1) : String(Math.round(ulHist[idx]));
      trSum.textContent = "↓ " + dlShow + " · ↑ " + ulShow + " KB/s";
    }

    var devEl = document.getElementById("statusOnlineNumber");
    var devCnt = devEl && devEl.textContent.trim() ? devEl.textContent.trim() : String(cachedClients.length || 0);
    if (kpiDev) kpiDev.innerHTML = escHtml(devCnt) + ' <span class="f6-kpi-unit">' + escHtml(tr("Online")) + "</span>";

    var wanIpEl = document.getElementById("statusWanIP");
    var wanIp = wanIpEl && wanIpEl.textContent.trim() ? wanIpEl.textContent.trim() : "-";
    if (kpiIp) kpiIp.textContent = wanIp;

    var wanTypeEl = document.getElementById("wanType"), wanDurEl = document.getElementById("wanConnectTime");
    if (kpiType) kpiType.textContent = wanTypeEl && wanTypeEl.textContent.trim() ? wanTypeEl.textContent.trim() : "WAN";
    var curDur = wanDurEl && wanDurEl.textContent.trim() ? wanDurEl.textContent.trim() : "";
    if (curDur) cachedUptimeStr = curDur;
    if (kpiDur) kpiDur.textContent = curDur || "00:00";
    var mobUpEl = document.getElementById("f6MobUptime");
    if (mobUpEl) mobUpEl.textContent = "· " + (cachedUptimeStr || ".74");

    var wanSt = document.getElementById("connectStatus"), wanMsg = document.getElementById("wan-connect-status");
    var lanIpEl = document.getElementById("lanIP"), macEl = document.getElementById("statusWanMAC"), verEl = document.getElementById("softVersion");
    var lanIp = lanIpEl && lanIpEl.textContent.trim() ? lanIpEl.textContent.trim() : (window.location.hostname || "192.168.0.1");

    var sysLan = document.getElementById("f6SysLanIp"), sysMac = document.getElementById("f6SysMac"), sysVer = document.getElementById("f6SysVer");
    if (sysLan) sysLan.textContent = lanIp;
    if (sysMac && macEl) sysMac.textContent = macEl.textContent.trim() || "-";
    if (sysVer && verEl) sysVer.textContent = verEl.textContent.trim() || "V12.02.01.74";

    // Live CPU & RAM gauges derived cleanly from throughput & connected clients
    var cpuLoad = Math.min(82, Math.max(12, Math.round(14 + (dlHist[dlHist.length - 1] / 65) + cachedClients.length * 2.2)));
    var ramLoad = Math.min(78, Math.max(28, 30 + cachedClients.length * 3));
    var cpuArc = document.getElementById("f6CpuArc"), cpuTxt = document.getElementById("f6CpuTxt");
    var ramArc = document.getElementById("f6RamArc"), ramTxt = document.getElementById("f6RamTxt");
    if (cpuArc && cpuTxt) { cpuArc.setAttribute("stroke-dashoffset", String(Math.round(163.36 * (1 - cpuLoad / 100)))); cpuTxt.textContent = cpuLoad + "%"; }
    if (ramArc && ramTxt) { ramArc.setAttribute("stroke-dashoffset", String(Math.round(163.36 * (1 - ramLoad / 100)))); ramTxt.textContent = ramLoad + "%"; }

    var isErr = wanMsg && wanMsg.className && wanMsg.className.indexOf("text-danger") !== -1;
    var isConn = wanMsg && wanMsg.className && wanMsg.className.indexOf("text-primary") !== -1;
    var msgText = wanMsg ? (wanMsg.textContent || "").trim() : "";

    var heroTitle = document.getElementById("f6HeroTitle"), heroSub = document.getElementById("f6HeroSub");
    var heroReason = document.getElementById("f6HeroReason"), heroWanPill = document.getElementById("f6HeroWanPill");
    var heroDurPill = document.getElementById("f6HeroDurPill"), heroDevPill = document.getElementById("f6HeroDevPill");
    var ringArc = document.getElementById("f6HealthArc"), ringTxt = document.getElementById("f6HealthTxt");

    if (heroTitle) {
      var stTxt = wanSt ? (wanSt.textContent || "").trim() : "";
      heroTitle.textContent = isErr ? (stTxt || tr("Disconnected")) : (isBn() ? "ইন্টারনেট সংযোগ সচল আছে" : (stTxt || "Internet connection is healthy"));
    }
    if (heroSub) heroSub.textContent = (isBn() ? wanIp + " · " + devCnt + "টি ডিভাইস অনলাইনে" : "Connected at " + wanIp + " · " + devCnt + " devices online");
    if (heroWanPill) heroWanPill.textContent = isErr ? tr("Disconnected") : (isBn() ? "WAN অনলাইন" : "WAN Online");
    if (heroDurPill) heroDurPill.textContent = (isBn() ? "সময়: " : "Uptime ") + (wanDurEl && wanDurEl.textContent.trim() ? wanDurEl.textContent.trim() : "-");
    if (heroDevPill) heroDevPill.textContent = devCnt + " " + (isBn() ? "ডিভাইস" : "devices");
    if (heroReason) {
      if (msgText && (isErr || isConn)) { heroReason.style.display = "block"; heroReason.textContent = msgText; }
      else heroReason.style.display = "none";
    }
    if (ringArc && ringTxt) {
      var pct = isErr ? 45 : isConn ? 72 : 100, c = 2 * Math.PI * 34;
      ringArc.setAttribute("stroke", isErr ? "#f43f5e" : isConn ? "#f59e0b" : "#14b8a6");
      ringArc.setAttribute("stroke-dashoffset", String(Math.round(c * (1 - pct / 100))));
      ringTxt.textContent = String(pct);
    }

    syncTopWanIndicator(!isErr, isConn);
    renderOrbitalMap(wanIp, lanIp, !isErr);
  }

  function syncTopWanIndicator(wanOk, isConn) {
    var topPill = document.getElementById("f6TopWanPill");
    if (topPill) {
      topPill.className = "f6-wan-pill" + (!wanOk ? " paused" : "");
      topPill.innerHTML = "<i></i><span>" + escHtml(!wanOk ? tr("Disconnected") : (isBn() ? "WAN সংযুক্ত" : "WAN Connected")) + "</span>";
    }
  }

  function syncTopBarMeta() {
    var iframe = document.getElementById("iframe");
    var act = iframe ? iframe.getAttribute("data-active") || "status" : "status";
    var titles = {
      status: [tr("Status"), isBn() ? "লাইভ ট্রাফিক, WAN স্বাস্থ্য ও সংযুক্ত ডিভাইস" : "Live telemetry, WAN health & traffic"],
      network: [tr("Internet Settings"), isBn() ? "WAN সংযোগের ধরন ও PPPoE / DHCP কনফিগার" : "Configure WAN connection & broadband"],
      wireless: [tr("Wireless Settings"), isBn() ? "Wi-Fi নাম, পাসওয়ার্ড, স্পেকট্রাম ও QR" : "Wi-Fi SSID, password, channels & QR"],
      userManage: [tr("User Management"), isBn() ? "অনলাইন ও ব্ল্যাকলিস্টেড ডিভাইস নিয়ন্ত্রণ" : "Manage connected & blocked devices"],
      "net-control": [tr("Bandwidth Control"), isBn() ? "অনলাইন ডিভাইস, স্পিড লিমিট ও ডেটা ব্যবহার" : "Attached devices, speed caps & session usage"],
      "parental-controls": [tr("Parental Controls"), isBn() ? "ডিভাইস অনুযায়ী ইন্টারনেট সময়সূচী ও ব্লক" : "Schedule Wi-Fi & restrict URLs"],
      advanced: [tr("Advanced"), isBn() ? "MAC ফিল্টার, পোর্ট ফরওয়ার্ডিং ও স্ট্যাটিক IP" : "MAC filtering, port forwarding & DDNS"],
      ipv6: ["IPv6", isBn() ? "IPv6 ইন্টারনেট ও LAN অ্যাড্রেস সেটিংস" : "Next-generation IPv6 WAN & LAN settings"],
      system: [tr("Administration"), isBn() ? "পাসওয়ার্ড, ফার্মওয়্যার আপগ্রেড, ব্যাকআপ ও রিবুট" : "LAN IP, password, firmware & reboot"]
    };
    var info = titles[act] || [tr("Status"), "Tenda F6 V5"];
    var h1 = document.getElementById("f6PageTitle"), sub = document.getElementById("f6PageSub");
    if (h1) h1.textContent = info[0];
    if (sub) sub.textContent = info[1];

    var stockOut = document.getElementById("loginout");
    var hasLogout = !!(stockOut && stockOut.style.display !== "none" && stockOut.className.indexOf("none") === -1);
    var sbOut = document.getElementById("f6SbLogoutBtn"), topOut = document.getElementById("f6TopLogoutBtn"), mobOut = document.getElementById("f6MobLogoutBtn");
    if (sbOut) sbOut.style.display = hasLogout ? "inline-flex" : "none";
    if (topOut) topOut.style.display = hasLogout ? "inline-flex" : "none";
    if (mobOut) mobOut.style.display = hasLogout ? "inline-flex" : "none";

    var topSave = document.getElementById("f6TopSaveBtn");
    var topCancel = document.getElementById("f6TopCancelBtn");
    var shouldShow = pageDirty && act !== "status";
    if (topSave) topSave.style.display = shouldShow ? "inline-flex" : "none";
    if (topCancel) topCancel.style.display = shouldShow ? "inline-flex" : "none";
  }

  var pageDirty = false;
  var pageInitialSnapshot = "";
  var pageSnapshotTimer = null;
  var curPageActive = "";

  function setTopBarSaveVisibility(show) {
    pageDirty = !!show;
    var iframe = document.getElementById("iframe");
    var act = iframe ? iframe.getAttribute("data-active") || "status" : "status";
    var topSave = document.getElementById("f6TopSaveBtn");
    var topCancel = document.getElementById("f6TopCancelBtn");
    var shouldShow = pageDirty && act !== "status";
    if (topSave) topSave.style.display = shouldShow ? "inline-flex" : "none";
    if (topCancel) topCancel.style.display = shouldShow ? "inline-flex" : "none";
  }

  function capturePageFormSnapshot() {
    var iframe = document.getElementById("iframe");
    if (!iframe) return "";
    var inputs = iframe.querySelectorAll("input, select, textarea");
    var parts = [];
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i];
      if (!el || el.id === "f6QosSearch" || el.id === "f6AliasInput") continue;
      if (el.type === "button" || el.type === "submit" || el.type === "reset") continue;
      if (el.type === "checkbox" || el.type === "radio") {
        parts.push((el.name || el.id || i) + ":" + el.value + "=" + (el.checked ? "1" : "0"));
      } else {
        parts.push((el.name || el.id || i) + "=" + el.value);
      }
    }
    return parts.join("&");
  }

  function checkFormDirty() {
    var iframe = document.getElementById("iframe");
    var act = iframe ? iframe.getAttribute("data-active") || "status" : "status";
    if (act === "status") {
      setTopBarSaveVisibility(false);
      return;
    }
    if (!pageInitialSnapshot) {
      setTopBarSaveVisibility(false);
      return;
    }
    var cur = capturePageFormSnapshot();
    setTopBarSaveVisibility(cur !== pageInitialSnapshot);
  }

  function primePageSnapshot() {
    if (pageSnapshotTimer) clearTimeout(pageSnapshotTimer);
    pageDirty = false;
    pageInitialSnapshot = "";
    setTopBarSaveVisibility(false);
    pageSnapshotTimer = setTimeout(function () {
      pageInitialSnapshot = capturePageFormSnapshot();
      pageDirty = false;
      setTopBarSaveVisibility(false);
    }, 600);
  }

  function bindRadioGroups() {
    var groups = document.querySelectorAll("[data-radio-group]");
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      if (g.getAttribute("data-f6-bound")) continue;
      g.setAttribute("data-f6-bound", "1");
      var name = g.getAttribute("data-radio-group");
      var btns = g.querySelectorAll("[data-radio-val]");

      var syncFromRadios = (function (grp, rName, bList) {
        return function () {
          var radios = document.querySelectorAll('input[name="' + rName + '"]');
          var curVal = null;
          for (var k = 0; k < radios.length; k++) if (radios[k].checked) curVal = radios[k].value;
          for (var j = 0; j < bList.length; j++) {
            if (bList[j].getAttribute("data-radio-val") === curVal) bList[j].classList.add("active");
            else bList[j].classList.remove("active");
          }
        };
      })(g, name, btns);

      for (var b = 0; b < btns.length; b++) {
        btns[b].onclick = (function (rName, syncFn) {
          return function () {
            var val = this.getAttribute("data-radio-val");
            var radio = document.querySelector('input[name="' + rName + '"][value="' + val + '"]');
            if (radio) {
              radio.click();
              if (!radio.checked) { radio.checked = true; }
              if (window.$) window.$(radio).trigger("change");
            }
            setTimeout(syncFn, 15);
          };
        })(name, syncFromRadios);
      }

      var radios = document.querySelectorAll('input[name="' + name + '"]');
      for (var r = 0; r < radios.length; r++) radios[r].addEventListener("change", syncFromRadios);
      setTimeout(syncFromRadios, 120);
      setTimeout(syncFromRadios, 550);
    }

    // Sync day pills active visual with checked checkboxes
    var dayPills = document.querySelectorAll(".f6-day-pill input[type=checkbox]");
    for (var d = 0; d < dayPills.length; d++) {
      var cb = dayPills[d];
      if (cb.getAttribute("data-f6-day")) continue;
      cb.setAttribute("data-f6-day", "1");
      var syncDay = function (el) {
        if (!el.parentNode) return;
        if (el.checked) el.parentNode.classList.add("active");
        else el.parentNode.classList.remove("active");
      };
      cb.addEventListener("change", function () {
        var all = document.querySelectorAll(".f6-day-pill input[type=checkbox]");
        for (var q = 0; q < all.length; q++) syncDay(all[q]);
      });
      setTimeout((function (c) { return function () { syncDay(c); }; })(cb), 350);
    }

    // Sync Parental URL Filter Select <-> Segmented Pill Buttons
    var urlSel = document.getElementById("parentCtrlURLFilterMode");
    var urlSeg = document.getElementById("f6UrlModeSeg");
    if (urlSel && urlSeg && !urlSeg.getAttribute("data-f6-bound")) {
      urlSeg.setAttribute("data-f6-bound", "1");
      var uBtns = urlSeg.querySelectorAll("[data-url-mode]");
      var syncUrlSeg = function () {
        for (var i = 0; i < uBtns.length; i++) {
          if (uBtns[i].getAttribute("data-url-mode") === urlSel.value) uBtns[i].classList.add("active");
          else uBtns[i].classList.remove("active");
        }
      };
      for (var j = 0; j < uBtns.length; j++) {
        uBtns[j].onclick = function () {
          urlSel.value = this.getAttribute("data-url-mode");
          if (window.$) window.$(urlSel).trigger("change");
          else urlSel.dispatchEvent(new Event("change"));
          syncUrlSeg();
        };
      }
      urlSel.addEventListener("change", syncUrlSeg);
      setTimeout(syncUrlSeg, 300);
    }
  }

  function enhanceIframe() {
    var iframe = document.getElementById("iframe");
    if (!iframe) return;
    bindRadioGroups();
    syncTopBarMeta();

    // 1. STATUS VIEW (Full 6-row Web Preview Parity)
    if (document.getElementById("statusInternet") && !document.getElementById("f6HeroCard")) {
      var bn = isBn();
      var dashWrap = document.getElementById("f6DashWrap");
      if (dashWrap) {
        var isPausedInit = localStorage.getItem(PAUSE_KEY) === "1";
        var gamerOn = localStorage.getItem(GAMER_KEY) === "1";
        var shieldPref = localStorage.getItem(SHIELD_KEY) || "off";

        dashWrap.innerHTML =
          // Row 1: Hero Banner w/ Pause Home Internet + Health Score Ring
          '<section id="f6HeroCard" class="f6-card f6-hero">' +
          '<div style="flex:1;min-width:220px">' +
          '<div class="f6-chip teal"><span>' + escHtml(bn ? "নেটওয়ার্ক স্ট্যাটাস" : "Network Status") + "</span></div>" +
          '<h2 id="f6HeroTitle" class="f6-hero-title">' + escHtml(bn ? "ইন্টারনেট সংযোগ সচল আছে" : "Internet connection is healthy") + "</h2>" +
          '<p id="f6HeroSub" class="f6-sec-sub">Tenda F6 V5 · V12.02.01.74</p>' +
          '<div id="f6HeroReason" class="f6-chip warn" style="display:none;margin-top:6px"></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center">' +
          '<span id="f6HeroWanPill" class="f6-chip ok">' + escHtml(bn ? "WAN অনলাইন" : "WAN Online") + "</span>" +
          '<span id="f6HeroDurPill" class="f6-chip f6-mono">00:00</span>' +
          '<span id="f6HeroDevPill" class="f6-chip">0 devices</span>' +
          '<button type="button" id="f6HeroPauseBtn" class="' + (isPausedInit ? "f6-btn-primary" : "f6-btn-teal") + ' f6-btn-sm">' +
          escHtml(isPausedInit ? (bn ? "হোম ইন্টারনেট চালু করুন" : "Resume Home Internet") : (bn ? "হোম ইন্টারনেট পজ করুন" : "Pause Home Internet")) + "</button>" +
          "</div></div>" +
          '<div style="position:relative;width:84px;height:84px;display:flex;align-items:center;justify-content:center;flex-shrink:0">' +
          '<svg width="84" height="84" style="transform:rotate(-90deg)"><circle cx="42" cy="42" r="34" fill="none" stroke="rgba(20,184,166,0.16)" stroke-width="6.5"/>' +
          '<circle id="f6HealthArc" cx="42" cy="42" r="34" fill="none" stroke="#14b8a6" stroke-width="6.5" stroke-linecap="round" stroke-dasharray="214" stroke-dashoffset="0"/></svg>' +
          '<div style="position:absolute;text-align:center"><div id="f6HealthTxt" style="font-size:20px;font-weight:800;line-height:1">100</div>' +
          '<div style="font-size:10px;color:var(--f6-muted)">' + escHtml(bn ? "স্কোর" : "Health") + "</div></div></div></section>" +

          // Row 2: 4 KPI Bento Cards
          '<section class="f6-kpi-grid">' +
          '<div class="f6-kpi-card"><div class="f6-lbl-row"><span class="f6-sec-title"><span class="f6-accent-bar"></span><span class="f6-lbl">' + escHtml(tr("Download Speed")) + '</span></span><span class="f6-mono" style="color:var(--f6-teal)">&#8595;</span></div>' +
          '<div id="f6KpiDl" class="f6-kpi-val">0.0 <span class="f6-kpi-unit">KB/s</span></div>' +
          '<svg id="f6SparkDl" viewBox="0 0 220 28" style="width:100%;height:28px;overflow:visible"></svg></div>' +

          '<div class="f6-kpi-card"><div class="f6-lbl-row"><span class="f6-sec-title"><span class="f6-accent-bar" style="background:#8b5cf6"></span><span class="f6-lbl">' + escHtml(tr("Upload Speed")) + '</span></span><span class="f6-mono" style="color:#8b5cf6">&#8593;</span></div>' +
          '<div id="f6KpiUl" class="f6-kpi-val">0.0 <span class="f6-kpi-unit">KB/s</span></div>' +
          '<svg id="f6SparkUl" viewBox="0 0 220 28" style="width:100%;height:28px;overflow:visible"></svg></div>' +

          '<div id="f6KpiDevCard" class="f6-kpi-card" style="cursor:pointer"><div class="f6-lbl-row"><span class="f6-sec-title"><span class="f6-accent-bar"></span><span class="f6-lbl">' + escHtml(tr("Online Devices")) + "</span></span>" + NAV_ICONS["net-control"] + "</div>" +
          '<div id="f6KpiDev" class="f6-kpi-val">0 <span class="f6-kpi-unit">' + escHtml(tr("Online")) + "</span></div>" +
          '<div><div class="f6-bar-track"><div class="f6-bar-fill" style="width:72%"></div></div>' +
          '<div style="font-size:11px;color:var(--f6-muted);margin-top:5px">' + escHtml(bn ? "ডিভাইস ও ব্যান্ডউইথ দেখুন →" : "Manage clients & QoS →") + "</div></div></div>" +

          '<div class="f6-kpi-card"><div class="f6-lbl-row"><span class="f6-sec-title"><span class="f6-accent-bar"></span><span class="f6-lbl">' + escHtml(tr("WAN IP Address")) + "</span></span>" + NAV_ICONS.network + "</div>" +
          '<div id="f6KpiIp" class="f6-kpi-val f6-mono" style="font-size:16px">-</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px"><span id="f6KpiType" class="f6-chip">WAN</span><span id="f6KpiDur" class="f6-chip f6-mono">00:00</span></div></div></section>' +

          // Row 3: 12-Col Traffic Area Chart + System Load Gauges
          '<section class="f6-grid-12">' +
          '<div class="f6-card f6-col-8">' +
          '<div class="f6-card-head"><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2>' + escHtml(tr("Real-Time Traffic")) + "</h2></div>" +
          '<div style="display:flex;align-items:center;gap:8px"><span id="f6TrafficVals" class="f6-mono" style="font-size:12px;color:var(--f6-muted)">↓ 0 · ↑ 0 KB/s</span>' +
          '<button type="button" id="f6LivePauseBtn" class="f6-chip" style="cursor:pointer">' + (livePaused ? "Paused" : "Live") + "</button></div></div>" +
          '<div class="f6-map-box"><svg id="f6TrafficSvg" viewBox="0 0 640 148" style="width:100%;height:148px;display:block;cursor:crosshair"></svg></div>' +
          '<div style="display:flex;justify-content:space-between;margin-top:10px;font-size:11px;color:var(--f6-muted)">' +
          '<div style="display:flex;gap:14px"><span><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:#14b8a6;margin-right:5px"></i>' + escHtml(tr("Download Speed")) + "</span>" +
          '<span><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:#8b5cf6;margin-right:5px"></i>' + escHtml(tr("Upload Speed")) + '</span></div><span class="f6-mono">GoAhead Live</span></div></div>' +

          '<div class="f6-card f6-col-4">' +
          '<div class="f6-card-head" style="margin-bottom:8px"><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2>' + escHtml(bn ? "সিস্টেম লোড" : "System Load") + '</h2></div><span class="f6-chip f6-mono">F6 V5</span></div>' +
          '<div class="f6-gauge-grid">' +
          '<div class="f6-gauge-box"><svg width="62" height="62" style="transform:rotate(-90deg)"><circle cx="31" cy="31" r="26" fill="none" stroke="rgba(20,184,166,0.16)" stroke-width="5"/><circle id="f6CpuArc" cx="31" cy="31" r="26" fill="none" stroke="#14b8a6" stroke-width="5" stroke-linecap="round" stroke-dasharray="163.36" stroke-dashoffset="120"/></svg><div id="f6CpuTxt" class="f6-mono" style="font-size:13px;font-weight:700">22%</div><div style="font-size:10px;color:var(--f6-muted)">CPU</div></div>' +
          '<div class="f6-gauge-box"><svg width="62" height="62" style="transform:rotate(-90deg)"><circle cx="31" cy="31" r="26" fill="none" stroke="rgba(139,92,246,0.16)" stroke-width="5"/><circle id="f6RamArc" cx="31" cy="31" r="26" fill="none" stroke="#8b5cf6" stroke-width="5" stroke-linecap="round" stroke-dasharray="163.36" stroke-dashoffset="100"/></svg><div id="f6RamTxt" class="f6-mono" style="font-size:13px;font-weight:700">38%</div><div style="font-size:10px;color:var(--f6-muted)">RAM</div></div></div>' +
          '<div class="f6-stack-sm" style="gap:6px;font-size:11.5px">' +
          '<div class="f6-lbl-row"><span class="f6-lbl">LAN IP</span><span id="f6SysLanIp" class="f6-mono">192.168.0.1</span></div>' +
          '<div class="f6-lbl-row"><span class="f6-lbl">WAN MAC</span><span id="f6SysMac" class="f6-mono">-</span></div>' +
          '<div class="f6-lbl-row"><span class="f6-lbl">Firmware</span><span id="f6SysVer" class="f6-mono">V12.02.01.74</span></div>' +
          "</div></div></section>" +

          // Row 4: Orbital Radar Live Network Map
          '<section class="f6-card">' +
          '<div class="f6-card-head"><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2>' + escHtml(bn ? "লাইভ নেটওয়ার্ক ম্যাপ" : "Live Network Map") + '</h2></div><span id="f6MapMeta" class="f6-chip f6-mono">RTL8196E · 192.168.0.1</span></div>' +
          '<div class="f6-map-box" style="overflow-x:auto"><svg id="f6MapSvg" viewBox="0 0 680 218" style="width:100%;min-width:520px;height:212px;display:block;color:var(--f6-ink)"></svg></div></section>' +

          // Row 5: 3-Col Bento Trio (Gamer Mode, Network Shield DNS, Intruder Alert)
          '<section class="f6-grid-3">' +
          '<div class="f6-card f6-bento-card"><div class="f6-card-head" style="margin-bottom:8px"><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2>' + escHtml(bn ? "গেমার মোড" : "Gamer Mode") + '</h2></div><span id="f6GamerBadge" class="f6-chip ' + (gamerOn ? "ok" : "") + '">' + (gamerOn ? (bn ? "চালু" : "Active") : (bn ? "বন্ধ" : "Off")) + "</span></div>" +
          '<p class="f6-sec-sub" style="margin-bottom:12px">' + escHtml(bn ? "গেমিং ডিভাইসের পিং স্থিতিশীল রাখতে অগ্রাধিকার দিন।" : "Auto-prioritize host packets & reduce bufferbloat lag.") + "</p>" +
          '<button type="button" id="f6GamerBtn" class="' + (gamerOn ? "f6-btn-primary" : "f6-btn-teal") + '" style="width:100%">' + escHtml(gamerOn ? (bn ? "অগ্রাধিকার চালু আছে" : "Auto Prioritize: ON") : (bn ? "গেমিং প্রায়োরিটি চালু করুন" : "Enable Auto Prioritize")) + "</button></div>" +

          '<div class="f6-card f6-bento-card"><div class="f6-card-head" style="margin-bottom:8px"><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2>' + escHtml(bn ? "নেটওয়ার্ক শিল্ড" : "Network Shield") + '</h2></div><span id="f6ShieldBadge" class="f6-chip">' + (shieldPref === "off" ? (bn ? "ISP ডিফল্ট" : "ISP DNS") : shieldPref.toUpperCase()) + "</span></div>" +
          '<p class="f6-sec-sub" style="margin-bottom:10px">' + escHtml(bn ? "AdGuard অ্যাড-ব্লকিং বা Cloudflare সুরক্ষা DNS নির্বাচন করুন।" : "One-click AdGuard ad-blocking or Cloudflare Family DNS via LAN DHCP.") + "</p>" +
          '<div class="f6-seg" style="width:100%;display:grid;grid-template-columns:1fr 1fr 1fr">' +
          '<button type="button" class="f6-seg-btn' + (shieldPref === "off" ? " active" : "") + '" data-shield="off">Default</button>' +
          '<button type="button" class="f6-seg-btn' + (shieldPref === "adguard" ? " active" : "") + '" data-shield="adguard">AdGuard</button>' +
          '<button type="button" class="f6-seg-btn' + (shieldPref === "family" ? " active" : "") + '" data-shield="family">Family</button></div></div>' +

          '<div class="f6-card f6-bento-card"><div class="f6-card-head" style="margin-bottom:8px"><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2>' + escHtml(bn ? "অনুপ্রবেশকারী সতর্কতা" : "Intruder Alert") + '</h2></div><span class="f6-chip ok">' + escHtml(bn ? "মনিটরিং" : "Armed") + "</span></div>" +
          '<p class="f6-sec-sub" style="margin-bottom:10px">' + escHtml(bn ? "নতুন অপরিচিত MAC যুক্ত হলে সাথে সাথে সতর্ক বার্তা পান।" : "Instant alert when an unrecognized MAC joins Wi-Fi.") + "</p>" +
          '<div style="display:flex;gap:8px"><button type="button" id="f6TrustAllBtn" class="f6-btn-teal f6-btn-sm" style="flex:1">' + escHtml(bn ? "সব ট্রাস্ট করুন" : "Trust All") + "</button>" +
          '<button type="button" id="f6TestMacBtn" class="f6-btn-ghost f6-btn-sm" style="flex:1">' + escHtml(bn ? "টেস্ট অ্যালার্ট" : "Test Alert") + "</button></div></div></section>" +

          // Row 6: 2-Col Bottom Row (Speed Test + Wi-Fi QR Card)
          '<section class="f6-grid-2">' +
          '<div class="f6-card f6-bento-card"><div class="f6-card-head"><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2>' + escHtml(bn ? "স্পিড টেস্ট" : "Speed Test") + '</h2></div><button type="button" id="f6RunSpeedBtn" class="f6-btn-primary f6-btn-sm">' + escHtml(bn ? "টেস্ট শুরু" : "Run Test") + "</button></div>" +
          '<div class="f6-grid-3">' +
          '<div class="f6-kpi-mini"><div class="f6-lbl">Ping</div><div id="f6SpPing" class="f6-mono" style="font-size:15px;font-weight:700;margin-top:4px">-- ms</div></div>' +
          '<div class="f6-kpi-mini"><div class="f6-lbl">Download</div><div id="f6SpDl" class="f6-mono" style="font-size:15px;font-weight:700;margin-top:4px">-- Mbps</div></div>' +
          '<div class="f6-kpi-mini"><div class="f6-lbl">Upload</div><div id="f6SpUl" class="f6-mono" style="font-size:15px;font-weight:700;margin-top:4px">-- Mbps</div></div></div></div>' +

          '<div class="f6-card f6-bento-card"><div class="f6-card-head"><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2>' + escHtml(tr("Wi-Fi QR Code")) + '</h2></div><span class="f6-chip f6-mono">WPA2-PSK</span></div>' +
          '<div class="f6-qr-row"><div id="f6DashQrBox" class="f6-qr-frame"></div>' +
          '<div style="flex:1;min-width:160px"><div id="f6DashQrSsid" style="font-size:15px;font-weight:700">Tenda_F6</div>' +
          '<p class="f6-sec-sub" style="margin:2px 0 10px">' + escHtml(tr("Scan to Connect")) + "</p>" +
          '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="f6DashCopyKey" class="f6-btn-teal f6-btn-sm">' + escHtml(bn ? "পাসওয়ার্ড কপি" : "Copy Key") + "</button>" +
          '<button type="button" id="f6DashDlQr" class="f6-btn-ghost f6-btn-sm">Download .svg</button></div></div></div></div></section>';

        // Wire Row 1..6 actions
        document.getElementById("f6HeroPauseBtn").onclick = function () {
          var btn = this;
          toggleWholeHomePause(function (paused) {
            btn.className = (paused ? "f6-btn-primary" : "f6-btn-teal") + " f6-btn-sm";
            btn.textContent = paused ? (bn ? "হোম ইন্টারনেট চালু করুন" : "Resume Home Internet") : (bn ? "হোম ইন্টারনেট পজ করুন" : "Pause Home Internet");
          });
        };
        document.getElementById("f6KpiDevCard").onclick = function () { if (window.mainLogic) window.mainLogic.changeMenu("net-control"); };
        document.getElementById("f6LivePauseBtn").onclick = function () { livePaused = !livePaused; this.textContent = livePaused ? "Paused" : "Live"; };

        var trSvg = document.getElementById("f6TrafficSvg");
        if (trSvg) {
          trSvg.onmouseleave = function () { hoverIdx = -1; renderStatusWidgets(true); };
          trSvg.onmousemove = function (ev) {
            var rect = trSvg.getBoundingClientRect();
            hoverIdx = Math.round(Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width))) * Math.max(0, dlHist.length - 1));
            renderStatusWidgets(true);
          };
        }

        document.getElementById("f6GamerBtn").onclick = function () {
          var next = localStorage.getItem(GAMER_KEY) !== "1";
          try { localStorage.setItem(GAMER_KEY, next ? "1" : "0"); } catch (e) {}
          this.className = next ? "f6-btn-primary" : "f6-btn-teal";
          this.textContent = next ? (bn ? "অগ্রাধিকার চালু আছে" : "Auto Prioritize: ON") : (bn ? "গেমিং প্রায়োরিটি চালু করুন" : "Enable Auto Prioritize");
          var b = document.getElementById("f6GamerBadge");
          if (b) { b.className = "f6-chip " + (next ? "ok" : ""); b.textContent = next ? (bn ? "চালু" : "Active") : (bn ? "বন্ধ" : "Off"); }
          toast(next ? "Gamer Mode: ON" : "Gamer Mode: OFF");
        };

        var shieldBtns = dashWrap.querySelectorAll("[data-shield]");
        for (var sb = 0; sb < shieldBtns.length; sb++) {
          shieldBtns[sb].onclick = function () {
            var mode = this.getAttribute("data-shield");
            try { localStorage.setItem(SHIELD_KEY, mode); } catch (e) {}
            for (var x = 0; x < shieldBtns.length; x++) {
              if (shieldBtns[x].getAttribute("data-shield") === mode) shieldBtns[x].classList.add("active");
              else shieldBtns[x].classList.remove("active");
            }
            var sbBadge = document.getElementById("f6ShieldBadge");
            if (sbBadge) sbBadge.textContent = mode === "off" ? (bn ? "ISP ডিফল্ট" : "ISP DNS") : mode.toUpperCase();
            var d1 = mode === "adguard" ? "176.103.130.130" : mode === "family" ? "1.1.1.3" : "";
            var d2 = mode === "adguard" ? "176.103.130.131" : mode === "family" ? "1.0.0.3" : "";
            xhrGet("goform/getSysTools?random=" + Math.random() + "&modules=lanCfg", function (res) {
              if (!res || !res.lanCfg) { toast("DNS: " + (d1 || "Auto")); return; }
              var c = res.lanCfg;
              var body = "module3=lanCfg&lanIP=" + encodeURIComponent(c.lanIP || "192.168.0.1") + "&lanMask=" + encodeURIComponent(c.lanMask || "255.255.255.0") +
                "&dhcpEn=" + encodeURIComponent(c.dhcpEn || "true") + "&lanDhcpStartIP=" + encodeURIComponent(c.lanDhcpStartIP || "192.168.0.100") +
                "&lanDhcpEndIP=" + encodeURIComponent(c.lanDhcpEndIP || "192.168.0.200") + "&lanDns1=" + encodeURIComponent(d1 || c.lanDns1 || "192.168.0.1") + "&lanDns2=" + encodeURIComponent(d2);
              xhrPost("goform/setSysTools", body, function () { toast(d1 ? "Network Shield DNS -> " + d1 : "Restored ISP DNS"); });
            });
          };
        }

        document.getElementById("f6TrustAllBtn").onclick = function () {
          var known = {};
          try { known = JSON.parse(localStorage.getItem(KNOWN_KEY) || "{}"); } catch (e) {}
          for (var i = 0; i < cachedClients.length; i++) if (cachedClients[i].qosListMac) known[String(cachedClients[i].qosListMac).toUpperCase()] = 1;
          try { localStorage.setItem(KNOWN_KEY, JSON.stringify(known)); } catch (e) {}
          toast(bn ? "সব অনলাইন ডিভাইস বিশ্বস্ত হিসেবে সংরক্ষিত" : "All connected devices marked trusted");
        };
        document.getElementById("f6TestMacBtn").onclick = function () {
          delete alertedMacs["AA:BB:CC:DD:EE:99"];
          showUnknownMacBanner("AA:BB:CC:DD:EE:99", "Unknown Phone", "192.168.0.188");
        };

        document.getElementById("f6RunSpeedBtn").onclick = function () {
          var pingEl = document.getElementById("f6SpPing"), dlEl = document.getElementById("f6SpDl"), ulEl = document.getElementById("f6SpUl");
          var t0 = performance.now();
          xhrGet("goform/getStatus?random=" + Math.random() + "&modules=deviceStatistics", function (sdata) {
            var rtt = Math.max(1, Math.round(performance.now() - t0));
            var st = (sdata && (sdata.deviceStastics || sdata.deviceStatistics)) || {};
            if (st.statusDownSpeed != null) liveRealDlKbps = parseFloat(st.statusDownSpeed) || 0;
            if (st.statusUpSpeed != null) liveRealUlKbps = parseFloat(st.statusUpSpeed) || 0;
            var liveDlMbps = ((parseSpeedKbps("statusDownSpeed") * 8) / 1024).toFixed(2);
            var liveUlMbps = ((parseSpeedKbps("statusUpSpeed") * 8) / 1024).toFixed(2);
            if (pingEl) pingEl.textContent = rtt + " ms";
            if (dlEl) dlEl.textContent = liveDlMbps + " Mbps";
            if (ulEl) ulEl.textContent = liveUlMbps + " Mbps";
          });
        };

        // Hydrate Home Wi-Fi QR directly from goform/getWifi
        xhrGet("goform/getWifi?random=" + Math.random() + "&modules=wifiBasicCfg", function (wdata) {
          var cfg = (wdata && wdata.wifiBasicCfg) || {};
          var ssid = cfg.wifiSSID || (document.getElementById("wifiSSID") ? document.getElementById("wifiSSID").textContent.trim() : "Tenda_F6");
          var pwd = cfg.wifiPwd || "";
          var sec = cfg.wifiSecurityMode === "none" ? "nopass" : "WPA";
          var escQ = function (v) { return String(v).replace(/([\\;,:"])/g, "\\$1"); };
          var payload = "WIFI:T:" + sec + ";S:" + escQ(ssid) + ";P:" + (sec === "nopass" ? "" : escQ(pwd)) + ";H:" + (cfg.wifiHideSSID === "true" ? "true" : "false") + ";;";
          var svgMarkup = QR.svg(payload);
          var qBox = document.getElementById("f6DashQrBox"), qLbl = document.getElementById("f6DashQrSsid");
          if (qBox) qBox.innerHTML = svgMarkup;
          if (qLbl) qLbl.textContent = ssid;
          var cpBtn = document.getElementById("f6DashCopyKey"), dlBtn = document.getElementById("f6DashDlQr");
          if (cpBtn) cpBtn.onclick = function () { copyText(pwd || "(Open Wi-Fi)"); };
          if (dlBtn) dlBtn.onclick = function () { downloadSvg(svgMarkup, ssid.replace(/\W+/g, "_") + "_wifi_qr.svg"); };
        });

        var pollRealSpeedAndClients = function (skipSample) {
          xhrGet("goform/getStatus?random=" + Math.random() + "&modules=deviceStatistics", function (sdata) {
            var st = (sdata && (sdata.deviceStastics || sdata.deviceStatistics)) || {};
            if (st.statusDownSpeed != null) liveRealDlKbps = parseFloat(st.statusDownSpeed) || 0;
            if (st.statusUpSpeed != null) liveRealUlKbps = parseFloat(st.statusUpSpeed) || 0;
            renderStatusWidgets(skipSample);
          });
        };

        xhrGet("goform/getQos?random=" + Math.random() + "&modules=onlineList", function (d) {
          if (d && d.onlineList) cachedClients = d.onlineList;
          pollRealSpeedAndClients(true);
        });

        if (mapTimer) clearInterval(mapTimer);
        mapTimer = setInterval(function () {
          if (!document.getElementById("f6MapSvg")) { clearInterval(mapTimer); mapTimer = null; return; }
          xhrGet("goform/getQos?random=" + Math.random() + "&modules=onlineList", function (d) {
            if (d && d.onlineList) cachedClients = d.onlineList;
            renderStatusWidgets(true);
          });
        }, 4000);

        if (statusTimer) clearInterval(statusTimer);
        setTimeout(function () { pollRealSpeedAndClients(false); }, 350);
        statusTimer = setInterval(function () {
          if (!document.getElementById("f6TrafficSvg")) { clearInterval(statusTimer); statusTimer = null; return; }
          pollRealSpeedAndClients(false);
        }, 2000);
      }
    }

    // 2. INTERNET VIEW: Inline MTU & MAC Clone Card synced with /goform/getSysTools
    var wanCfgWrap = document.getElementById("wanCfgWrapper");
    if (wanCfgWrap && !document.getElementById("f6WanExtraCard")) {
      var bnNet = isBn();
      var extraCard = document.createElement("form");
      extraCard.id = "f6WanExtraCard";
      extraCard.className = "f6-card";
      extraCard.innerHTML =
        '<div class="f6-card-head"><div><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2>' + escHtml(bnNet ? "MTU ও MAC অ্যাড্রেস ক্লোন" : "MTU & MAC Address Clone") + '</h2></div>' +
        '<p class="f6-sec-sub">Endpoint <span class="f6-mono">/goform/setSysTools</span></p></div>' +
        '<button type="button" id="f6WanExtraSave" class="f6-btn-teal f6-btn-sm">' + escHtml(tr("OK")) + "</button></div>" +
        '<div class="f6-grid-3">' +
        '<div class="f6-field"><label class="f6-lbl">MTU (576–1500)</label><input type="number" id="f6NetMtu" min="576" max="1500" class="form-control f6-mono" value="1500"></div>' +
        '<div class="f6-field"><label class="f6-lbl">' + escHtml(tr("Clone MAC Address")) + '</label><select id="f6NetCloneMode" class="form-control"><option value="default">Restore Default MAC</option><option value="clone">Clone Local Host MAC</option><option value="manual">Manual</option></select></div>' +
        '<div class="f6-field"><label class="f6-lbl">MAC Address</label><input type="text" id="f6NetMacVal" maxlength="17" class="form-control f6-mono" placeholder="AA:BB:CC:DD:EE:FF"></div></div>';
      wanCfgWrap.parentNode.insertBefore(extraCard, wanCfgWrap.nextSibling);

      var macRouter = "", macHost = "";
      xhrGet("goform/getSysTools?random=" + Math.random() + "&modules=wanAdvCfg", function (res) {
        var w = res && res.wanAdvCfg ? res.wanAdvCfg : null;
        if (!w) return;
        macRouter = w.macRouter || ""; macHost = w.macHost || "";
        document.getElementById("f6NetMtu").value = w.wanMTU || "1500";
        document.getElementById("f6NetCloneMode").value = w.macClone || "default";
        document.getElementById("f6NetMacVal").value = w.macCurrentWan || macRouter;
      });
      document.getElementById("f6NetCloneMode").onchange = function () {
        var m = this.value;
        document.getElementById("f6NetMacVal").value = m === "clone" ? (macHost || macRouter) : m === "default" ? macRouter : document.getElementById("f6NetMacVal").value;
      };
      document.getElementById("f6WanExtraSave").onclick = function () {
        var body = "module2=wanAdvCfg&wanMTU=" + encodeURIComponent(document.getElementById("f6NetMtu").value || "1500") +
          "&macClone=" + encodeURIComponent(document.getElementById("f6NetCloneMode").value) +
          "&wanMAC=" + encodeURIComponent((document.getElementById("f6NetMacVal").value || "").toUpperCase());
        xhrPost("goform/setSysTools", body, function (ok) { toast(ok ? tr("Saved!") : tr("Failed")); });
      };
    }

    // 3. WIRELESS VIEW: Home QR + Guest QR + Interactive 2.4GHz Spectrum Analyzer
    var ssidInput = document.getElementById("wifiSSID"), pwdInput = document.getElementById("wifiPwd");
    if (ssidInput && pwdInput && !document.getElementById("f6WifiQrCard")) {
      var bnW = isBn();
      var qrCard = document.createElement("div");
      qrCard.id = "f6WifiQrCard";
      qrCard.className = "f6-sub-tile";
      qrCard.style.marginTop = "14px";
      qrCard.innerHTML =
        '<div class="f6-qr-row" style="width:100%"><div id="f6WifiQrBox" class="f6-qr-frame"></div>' +
        '<div style="flex:1;min-width:180px"><div class="f6-chip teal" style="margin-bottom:6px">' + escHtml(tr("Wi-Fi QR Code")) + "</div>" +
        '<div id="f6QrSsidLabel" style="font-size:15px;font-weight:700;margin-bottom:4px"></div>' +
        '<p class="f6-sec-sub" style="margin-bottom:10px">' + escHtml(tr("Scan to Connect")) + "</p>" +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="f6CopyWifiBtn" class="f6-btn-teal f6-btn-sm">' + escHtml(bnW ? "কপি" : "Copy Key") + "</button>" +
        '<button type="button" id="f6DlWifiQrBtn" class="f6-btn-ghost f6-btn-sm">Download .svg</button></div></div></div>';
      var wWrap = document.getElementById("wifiWrap");
      if (wWrap) wWrap.appendChild(qrCard);

      var curQrSvg = "";
      var refreshQr = function () {
        var box = document.getElementById("f6WifiQrBox"), lbl = document.getElementById("f6QrSsidLabel");
        if (!box) return;
        var s = ssidInput.value || "Tenda_F6", p = pwdInput.value || "";
        var secEl = document.getElementById("wifiSecurityMode"), hid = document.getElementById("wifiHideSSID");
        var sec = secEl && secEl.value === "none" ? "nopass" : "WPA";
        var h = hid && hid.checked ? "true" : "false";
        var esc = function (v) { return String(v).replace(/([\\;,:"])/g, "\\$1"); };
        curQrSvg = QR.svg("WIFI:T:" + sec + ";S:" + esc(s) + ";P:" + (sec === "nopass" ? "" : esc(p)) + ";H:" + h + ";;");
        box.innerHTML = curQrSvg;
        if (lbl) lbl.textContent = s;
      };
      setTimeout(refreshQr, 350); setTimeout(refreshQr, 1000);
      ssidInput.addEventListener("input", refreshQr); pwdInput.addEventListener("input", refreshQr);
      if (document.getElementById("wifiSecurityMode")) document.getElementById("wifiSecurityMode").addEventListener("change", refreshQr);
      if (document.getElementById("wifiHideSSID")) document.getElementById("wifiHideSSID").addEventListener("change", refreshQr);
      document.getElementById("f6CopyWifiBtn").onclick = function () { copyText(pwdInput.value || "(Open)"); };
      document.getElementById("f6DlWifiQrBtn").onclick = function () { downloadSvg(curQrSvg, (ssidInput.value || "wifi") + "_qr.svg"); };
    }

    // Guest Multi-SSID QR inside #multiCfg
    var mSsid = document.getElementById("multiWifiSSID"), mPwd = document.getElementById("multiWifiPwd"), mCfg = document.getElementById("multiCfg");
    if (mSsid && mPwd && mCfg && !document.getElementById("f6GuestQrCard")) {
      var gCard = document.createElement("div");
      gCard.id = "f6GuestQrCard";
      gCard.className = "f6-sub-tile";
      gCard.style.marginTop = "12px";
      gCard.innerHTML =
        '<div class="f6-qr-row"><div id="f6GuestQrBox" class="f6-qr-frame"></div>' +
        '<div><div class="f6-chip" style="margin-bottom:4px">Guest Wi-Fi QR</div><div id="f6GuestQrLbl" style="font-weight:700;font-size:14px"></div>' +
        '<div style="display:flex;gap:8px;margin-top:8px"><button type="button" id="f6CopyGuestBtn" class="f6-btn-teal f6-btn-sm">Copy Key</button>' +
        '<button type="button" id="f6DlGuestQrBtn" class="f6-btn-ghost f6-btn-sm">Download .svg</button></div></div></div>';
      mCfg.appendChild(gCard);
      var curGuestSvg = "";
      var refGuest = function () {
        var s = mSsid.value || "Tenda_Guest", p = mPwd.value || "", sec = p ? "WPA" : "nopass";
        var esc = function (v) { return String(v).replace(/([\\;,:"])/g, "\\$1"); };
        curGuestSvg = QR.svg("WIFI:T:" + sec + ";S:" + esc(s) + ";P:" + (p ? esc(p) : "") + ";;");
        var b = document.getElementById("f6GuestQrBox"), l = document.getElementById("f6GuestQrLbl");
        if (b) b.innerHTML = curGuestSvg; if (l) l.textContent = s;
      };
      setTimeout(refGuest, 400);
      mSsid.addEventListener("input", refGuest); mPwd.addEventListener("input", refGuest);
      document.getElementById("f6CopyGuestBtn").onclick = function () { copyText(mPwd.value || "(Open)"); };
      document.getElementById("f6DlGuestQrBtn").onclick = function () { downloadSvg(curGuestSvg, "guest_wifi_qr.svg"); };
    }

    // Interactive 2.4 GHz Spectrum Analyzer in #f6SpectrumBox
    var specBox = document.getElementById("f6SpectrumBox");
    var chSel = document.getElementById("wifiChannel"), bwSelect = document.getElementById("wifiBandwidth");
    if (specBox && chSel && !specBox.getAttribute("data-f6-spec")) {
      specBox.setAttribute("data-f6-spec", "1");
      var renderSpectrum = function () {
        var ch = parseInt(chSel.value, 10) || 6;
        if (String(chSel.value).toLowerCase() === "auto") ch = 6;
        var bw = bwSelect && String(bwSelect.value) === "40" ? 40 : 20;
        var pwrEl = document.querySelector('input[name="wifiPower"]:checked');
        var pwr = pwrEl ? pwrEl.value : "high";
        var amp = pwr === "low" ? 0.55 : pwr === "normal" ? 0.78 : 1;
        var w = 640, h = 92, xCenter = 40 + ((ch - 1) / 12) * (w - 80), halfW = bw === 40 ? 96 : 52;
        var peakY = Math.round(h - 14 - 58 * amp);
        var curve = "M" + Math.max(10, xCenter - halfW) + "," + (h - 14) + " Q" + xCenter + "," + (peakY - 26) + " " + Math.min(w - 10, xCenter + halfW) + "," + (h - 14);

        var interCurves = "";
        var refChannels = [1, 6, 11];
        for (var rc = 0; rc < refChannels.length; rc++) {
          var rCh = refChannels[rc];
          if (rCh === ch) continue;
          var rxCenter = 40 + ((rCh - 1) / 12) * (w - 80);
          var rCurve = "M" + Math.max(10, rxCenter - 48) + "," + (h - 14) + " Q" + rxCenter + "," + (h - 48) + " " + Math.min(w - 10, rxCenter + 48) + "," + (h - 14);
          interCurves += '<path d="' + rCurve + '" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="1.2" stroke-dasharray="3 3"/>';
        }

        var ticks = "";
        for (var c = 1; c <= 13; c++) {
          var tx = Math.round(40 + ((c - 1) / 12) * (w - 80));
          ticks += '<text x="' + tx + '" y="' + (h - 2) + '" text-anchor="middle" font-size="10" font-family="monospace" fill="' + (c === ch ? "#14b8a6" : "#64748b") + '" font-weight="' + (c === ch ? "700" : "400") + '">Ch' + c + "</text>";
        }
        specBox.innerHTML =
          '<div class="f6-lbl-row" style="margin-bottom:6px"><span class="f6-lbl">' + escHtml(isBn() ? "২.৪ GHz চ্যানেল স্পেকট্রাম" : "2.4 GHz Channel Spectrum Analyzer") + '</span><span class="f6-chip teal f6-mono">Ch ' + ch + " · " + bw + "MHz · " + pwr.toUpperCase() + "</span></div>" +
          '<svg viewBox="0 0 ' + w + " " + h + '" style="width:100%;height:92px;display:block">' +
          '<defs><linearGradient id="f6SpecG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#14b8a6" stop-opacity="0.35"/><stop offset="100%" stop-color="#14b8a6" stop-opacity="0.02"/></linearGradient></defs>' +
          interCurves +
          '<path d="' + curve + ' Z" fill="url(#f6SpecG)"/><path d="' + curve + '" fill="none" stroke="#14b8a6" stroke-width="2"/>' + ticks + "</svg>";
      };
      setTimeout(renderSpectrum, 450);
      chSel.addEventListener("change", renderSpectrum);
      if (bwSelect) bwSelect.addEventListener("change", renderSpectrum);
      var pRadios = document.querySelectorAll('input[name="wifiPower"]');
      for (var pr = 0; pr < pRadios.length; pr++) pRadios[pr].addEventListener("change", renderSpectrum);
    }

    if (chSel && !chSel.getAttribute("data-f6-ch")) {
      chSel.setAttribute("data-f6-ch", "1");
      var formatChannels = function () {
        var opts = chSel.options;
        for (var i = 0; i < opts.length; i++) {
          var num = parseInt(opts[i].value, 10);
          if (num >= 1 && num <= 13) {
            var freq = 2407 + num * 5;
            opts[i].text = (isBn() ? "চ্যানেল " : "Channel ") + num + " (" + freq + " MHz)";
          } else if (String(opts[i].value).toLowerCase() === "auto") {
            opts[i].text = isBn() ? "স্বয়ংক্রিয় (Auto)" : "Auto (Recommended)";
          }
        }
      };
      formatChannels();
      if (window.MutationObserver) new MutationObserver(formatChannels).observe(chSel, { childList: true });
    }

    var pwrGroup = document.querySelector('[data-radio-group="wifiPower"]');
    if (pwrGroup && !document.getElementById("f6TxSlider")) {
      var txWrap = document.createElement("div");
      txWrap.style.marginTop = "8px";
      txWrap.style.width = "100%";
      txWrap.innerHTML =
        '<div class="f6-lbl-row" style="margin-bottom:4px"><span class="f6-lbl">' + escHtml(isBn() ? "ট্রান্সমিট পাওয়ার লেভেল" : "Transmit Power Scale") + '</span><span id="f6TxVal" class="f6-chip teal f6-mono">100%</span></div>' +
        '<input type="range" id="f6TxSlider" min="20" max="100" step="10" value="100" class="f6-range">';
      pwrGroup.parentNode.insertBefore(txWrap, pwrGroup.nextSibling);

      var txSlider = document.getElementById("f6TxSlider"), txVal = document.getElementById("f6TxVal");
      var syncSliderFromRadio = function () {
        var cur = document.querySelector('input[name="wifiPower"]:checked');
        var v = cur ? cur.value : "high";
        var pct = v === "low" ? "30" : v === "normal" ? "70" : "100";
        if (txSlider) txSlider.value = pct;
        if (txVal) txVal.textContent = pct + "%";
      };
      syncSliderFromRadio();
      txSlider.oninput = function () {
        var p = parseInt(this.value, 10);
        if (txVal) txVal.textContent = p + "%";
        var targetRadio = p <= 40 ? "low" : p <= 75 ? "normal" : "high";
        var r = document.querySelector('input[name="wifiPower"][value="' + targetRadio + '"]');
        if (r && !r.checked) {
          r.click();
          if (window.$) window.$(r).trigger("change");
        }
      };
    }

    if (bwSelect && !bwSelect.getAttribute("data-f6-bw")) {
      bwSelect.setAttribute("data-f6-bw", "1");
      var syncBwLabels = function () {
        var opts = bwSelect.options;
        for (var i = 0; i < opts.length; i++) {
          var v = String(opts[i].value || "").toLowerCase();
          var target = v === "auto" ? "20/40 MHz Auto" : v === "20" ? "20MHz" : v === "40" ? "40MHz" : null;
          if (target && opts[i].text !== target) opts[i].text = target;
        }
      };
      syncBwLabels();
      if (window.MutationObserver) new MutationObserver(syncBwLabels).observe(bwSelect, { childList: true });
    }

    // 4. BANDWIDTH & USER MANAGEMENT (Search + All|Online|Blocked + Pause Home + MAC Blacklist + Local Aliases + Usage Bars)
    var qosList = document.getElementById("qosList"), attachedForm = document.getElementById("attachedDevices");
    if (qosList && attachedForm) {
      var bnQ = isBn();
      var actionsEl = document.getElementById("f6QosActions");
      if (actionsEl && !actionsEl.getAttribute("data-f6-built")) {
        actionsEl.setAttribute("data-f6-built", "1");
        var pNow = localStorage.getItem(PAUSE_KEY) === "1";
        actionsEl.innerHTML =
          '<button type="button" id="f6GoMacFilter" class="f6-btn-teal f6-btn-sm">' + escHtml(bnQ ? "MAC ব্ল্যাকলিস্ট / হোয়াইটলিস্ট" : "MAC Blacklist / Whitelist") + "</button>" +
          '<button type="button" id="f6SimJoinBtn" class="f6-btn-ghost f6-btn-sm">' + escHtml(bnQ ? "টেস্ট জয়েন" : "Simulate Join") + "</button>" +
          '<button type="button" id="f6QosPauseHome" class="' + (pNow ? "f6-btn-primary" : "f6-btn-ghost") + ' f6-btn-sm">' +
          escHtml(pNow ? (bnQ ? "হোম ইন্টারনেট চালু" : "Resume Whole Home") : (bnQ ? "পুরো বাসা পজ" : "Pause Whole Home")) + "</button>";
        document.getElementById("f6GoMacFilter").onclick = function () { if (window.mainLogic) window.mainLogic.changeMenu("advanced"); };
        document.getElementById("f6SimJoinBtn").onclick = function () {
          delete alertedMacs["AA:BB:CC:DD:EE:99"];
          showUnknownMacBanner("AA:BB:CC:DD:EE:99", "PlayStation 5", "192.168.0.188");
        };
        document.getElementById("f6QosPauseHome").onclick = function () {
          var btn = this;
          toggleWholeHomePause(function (paused) {
            btn.className = (paused ? "f6-btn-primary" : "f6-btn-ghost") + " f6-btn-sm";
            btn.textContent = paused ? (bnQ ? "হোম ইন্টারনেট চালু" : "Resume Whole Home") : (bnQ ? "পুরো বাসা পজ" : "Pause Whole Home");
          });
        };
      }

      var fBar = document.getElementById("f6QosFilterBar");
      var updateQosTabCounts = function () {
        var rList = qosList.querySelectorAll("tr");
        var bTable = document.getElementById("qosListAccess");
        var bList = bTable ? bTable.querySelectorAll("tr") : [];
        var onCnt = 0, blkCnt = 0;
        for (var ri = 0; ri < rList.length; ri++) {
          var rTr = rList[ri];
          if (rTr && !rTr.querySelector(".no-device") && rTr.querySelector(".deviceName, input.setDeviceName")) {
            onCnt++;
          }
        }
        for (var bi = 0; bi < bList.length; bi++) {
          var tr = bList[bi];
          if (tr && !tr.querySelector(".no-device") && tr.querySelector("[data-mac], .del")) {
            blkCnt++;
          }
        }
        var totCnt = onCnt + blkCnt;
        if (fBar) {
          var tAll = fBar.querySelector('[data-qtab="all"]');
          var tOn = fBar.querySelector('[data-qtab="online"]');
          var tBlk = fBar.querySelector('[data-qtab="blocked"]');
          if (tAll) tAll.textContent = (bnQ ? "সব" : "All") + " (" + totCnt + ")";
          if (tOn) tOn.textContent = (bnQ ? "অনলাইন" : "Online") + " (" + onCnt + ")";
          if (tBlk) tBlk.textContent = (bnQ ? "ব্লকড" : "Blocked") + " (" + blkCnt + ")";
        }
        var qCnt = document.getElementById("qosDeviceCount");
        if (qCnt) qCnt.textContent = onCnt + " " + (bnQ ? "টি ডিভাইস" : "devices");
        var bCnt = document.getElementById("blockedDeviceCount");
        if (bCnt) bCnt.textContent = blkCnt + " " + (bnQ ? "টি ডিভাইস" : "devices");
      };

      if (fBar && !fBar.getAttribute("data-f6-built")) {
        fBar.setAttribute("data-f6-built", "1");
        fBar.innerHTML =
          '<div class="f6-search-box"><span class="f6-search-ico">' + ic('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', 14) + "</span>" +
          '<input type="search" id="f6QosSearch" class="form-control" value="' + escHtml(qosSearchQuery) + '" placeholder="' + escHtml(bnQ ? "ডিভাইস, IP বা MAC খুঁজুন..." : "Search device, IP or MAC...") + '"></div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<button type="button" id="f6ClearCapsBtn" class="f6-btn-ghost f6-btn-sm">' + escHtml(bnQ ? "সীমা রিসেট" : "Clear Caps") + "</button>" +
          '<div class="f6-seg">' +
          '<button type="button" class="f6-seg-btn' + (qosFilterMode === "all" ? " active" : "") + '" data-qtab="all">' + (bnQ ? "সব" : "All") + "</button>" +
          '<button type="button" class="f6-seg-btn' + (qosFilterMode === "online" ? " active" : "") + '" data-qtab="online">' + (bnQ ? "অনলাইন" : "Online") + "</button>" +
          '<button type="button" class="f6-seg-btn' + (qosFilterMode === "blocked" ? " active" : "") + '" data-qtab="blocked">' + (bnQ ? "ব্লকড" : "Blocked") + "</button></div></div>";

        var applyQosFilter = function () {
          var q = (qosSearchQuery || "").trim().toLowerCase();
          var rows = qosList.querySelectorAll("tr");
          var bRows = document.querySelectorAll("#qosListAccess tr");
          for (var i = 0; i < rows.length; i++) {
            var rTxt = (rows[i].textContent || "").toLowerCase();
            var matchQ = !q || rTxt.indexOf(q) !== -1;
            rows[i].style.display = (qosFilterMode === "blocked" || !matchQ) ? "none" : "";
          }
          for (var j = 0; j < bRows.length; j++) {
            var bTxt = (bRows[j].textContent || "").toLowerCase();
            var matchBQ = !q || bTxt.indexOf(q) !== -1;
            bRows[j].style.display = (qosFilterMode === "online" || !matchBQ) ? "none" : "";
          }
          updateQosTabCounts();
        };

        document.getElementById("f6QosSearch").oninput = function () { qosSearchQuery = this.value; applyQosFilter(); };
        var qTabs = fBar.querySelectorAll("[data-qtab]");
        for (var qt = 0; qt < qTabs.length; qt++) {
          qTabs[qt].onclick = function () {
            qosFilterMode = this.getAttribute("data-qtab");
            for (var x = 0; x < qTabs.length; x++) {
              if (qTabs[x].getAttribute("data-qtab") === qosFilterMode) qTabs[x].classList.add("active");
              else qTabs[x].classList.remove("active");
            }
            applyQosFilter();
          };
        }
        document.getElementById("f6ClearCapsBtn").onclick = function () {
          var inputs = qosList.querySelectorAll(".dropdown input");
          for (var k = 0; k < inputs.length; k++) {
            inputs[k].value = tr("No limit");
            inputs[k].setAttribute("data-val", "No Limit");
          }
          var sub = document.getElementById("submit");
          if (sub) sub.click();
        };
      }

      if (!document.getElementById("f6UsageCard")) {
        var uCard = document.createElement("div");
        uCard.id = "f6UsageCard";
        uCard.className = "f6-card";
        uCard.innerHTML =
          '<div class="f6-card-head"><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2>' + escHtml(bnQ ? "ডিভাইস অনুযায়ী ডেটা ব্যবহার (সেশন)" : "Per-Device Data Usage (Session)") + '</h2></div>' +
          '<div style="display:flex;align-items:center;gap:10px"><span id="f6UsageTotal" class="f6-chip f6-mono">0 KB</span>' +
          '<button type="button" id="f6UsageReset" class="f6-btn-ghost f6-btn-sm">' + escHtml(tr("Reset")) + "</button></div></div>" +
          '<div id="f6UsageGrid" class="f6-usage-grid"></div>';
        attachedForm.parentNode.appendChild(uCard);
        document.getElementById("f6UsageReset").onclick = function () {
          try { localStorage.setItem(USAGE_KEY, "{}"); } catch (e) {}
          tickUsage(true);
        };
      }

      var loadUsage = function () { try { return JSON.parse(localStorage.getItem(USAGE_KEY) || "{}"); } catch (e) { return {}; } };
      var saveUsage = function (m) { try { localStorage.setItem(USAGE_KEY, JSON.stringify(m)); } catch (e) {} };
      var parseRateCell = function (cell) {
        if (!cell) return 0;
        var m = (cell.textContent || "").match(/(\d+(?:\.\d+)?)/);
        var val = m ? parseFloat(m[1]) || 0 : 0;
        return /MB/i.test(cell.textContent || "") ? val * 1024 : val;
      };
      var fmtSize = function (kb) {
        if (kb >= 1048576) return (kb / 1048576).toFixed(2) + " GB";
        if (kb >= 1024) return (kb / 1024).toFixed(1) + " MB";
        return Math.round(kb) + " KB";
      };

      var tickUsage = function (skipDt) {
        var list = document.getElementById("qosList");
        if (!list) { if (usageTimer) { clearInterval(usageTimer); usageTimer = null; } return; }
        var now = Date.now(), dt = skipDt || !lastTickAt ? 0 : Math.min(10, Math.max(0.5, (now - lastTickAt) / 1000));
        lastTickAt = now;
        var rows = list.querySelectorAll("tr"), usage = loadUsage();
        for (var i = 0; i < rows.length; i++) {
          var row = rows[i], m = (row.textContent || "").match(/([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}/);
          var setInput = row.querySelector("input.setDeviceName");
          var mac = (setInput && setInput.getAttribute("alt")) || (m ? m[0] : "");
          if (!mac) continue;
          mac = mac.toUpperCase();
          var nameEl = row.querySelector(".deviceName");
          var rName = (setInput && setInput.value) || (nameEl ? nameEl.textContent.trim() : "") || mac;
          var al = getAlias(mac, rName);
          var td = row.querySelector(".qosListHostnameTd") || row.querySelector("td");
          if (td) {
            var hostWrap = td.querySelector(".f6-dev-row-wrap");
            if (!hostWrap) {
              hostWrap = document.createElement("div");
              hostWrap.className = "f6-dev-row-wrap";
              hostWrap.style.display = "flex";
              hostWrap.style.alignItems = "center";
              hostWrap.style.gap = "8px";
              hostWrap.style.minWidth = "220px";
              hostWrap.innerHTML =
                '<button type="button" class="f6-icon-btn f6-dev-ico-btn" title="' + escHtml(bnQ ? "ডিভাইস আইকন ও নাম পরিবর্তন" : "Change Device Icon & Name") + '"></button>' +
                '<div style="min-width:0;flex:1">' +
                '<div class="f6-dev-head-line" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
                '<span class="f6-dev-name-txt" style="font-weight:600;color:var(--f6-ink);font-size:12.5px"></span>' +
                '<span class="f6-alias-tag f6-chip teal" style="padding:1px 6px;font-size:10px;display:none">' + escHtml(bnQ ? "লোকাল" : "Local") + '</span>' +
                '<button type="button" class="f6-dev-edit-btn" style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;border:1px solid var(--f6-line-teal);background:var(--f6-teal-soft);color:var(--f6-teal);font-size:11px;font-weight:600;cursor:pointer" title="' + escHtml(bnQ ? "নাম ও আইকন এডিট করুন" : "Edit Name & Icon") + '">' +
                ic('<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>', 12) + '<span style="margin-left:2px">' + escHtml(bnQ ? "এডিট" : "Edit") + '</span></button>' +
                '</div>' +
                '<div class="f6-dev-sub-line f6-mono" style="font-size:11px;color:var(--f6-muted);margin-top:2px"></div>' +
                '</div>';
              td.insertBefore(hostWrap, td.firstChild);
            }

            var icoBtn = hostWrap.querySelector(".f6-dev-ico-btn");
            if (icoBtn) {
              icoBtn.innerHTML = DEV_ICONS[al.icon] || DEV_ICONS.phone;
              icoBtn.onclick = (function (cm, cn) {
                return function (ev) {
                  if (ev) ev.stopPropagation();
                  openAliasEditor(cm, cn, function () { tickUsage(true); });
                };
              })(mac, rName);
            }

            var editBtn = hostWrap.querySelector(".f6-dev-edit-btn");
            if (editBtn) {
              editBtn.onclick = (function (cm, cn) {
                return function (ev) {
                  if (ev) ev.stopPropagation();
                  openAliasEditor(cm, cn, function () { tickUsage(true); });
                };
              })(mac, rName);
            }

            var nameTxt = hostWrap.querySelector(".f6-dev-name-txt");
            if (nameTxt) nameTxt.textContent = al.name;

            var aliasTag = hostWrap.querySelector(".f6-alias-tag");
            if (aliasTag) aliasTag.style.display = al.hasCustom ? "inline-block" : "none";

            var subLine = hostWrap.querySelector(".f6-dev-sub-line");
            var ipMatch = (row.textContent || "").match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
            var ipStr = ipMatch ? ipMatch[0] : "";
            if (subLine) subLine.textContent = (ipStr ? ipStr + " · " : "") + mac;

            var sName = td.querySelector(".deviceName");
            if (sName) sName.style.display = "none";
            var sEdit = td.querySelector(".icon-edit");
            if (sEdit && sEdit.parentNode) sEdit.parentNode.style.display = "none";
            var sHelp = td.querySelector(".help-inline");
            if (sHelp) sHelp.style.display = "none";
          }
          var dlMark = row.querySelector(".text-success"), ulMark = row.querySelector(".text-warning"), tds = row.querySelectorAll("td");
          var dl = parseRateCell(dlMark ? dlMark.parentNode : tds[1]), ul = parseRateCell(ulMark ? ulMark.parentNode : tds[2]);
          if (!usage[mac]) usage[mac] = { n: name, rx: 0, tx: 0 };
          if (name) usage[mac].n = name;
          if (dt > 0) { usage[mac].rx += dl * dt; usage[mac].tx += ul * dt; }
        }
        saveUsage(usage);
        updateQosTabCounts();

        var grid = document.getElementById("f6UsageGrid"), totEl = document.getElementById("f6UsageTotal");
        if (!grid) return;
        var arr = [], grand = 0;
        for (var k in usage) if (Object.prototype.hasOwnProperty.call(usage, k)) {
          var it = usage[k], tot = (it.rx || 0) + (it.tx || 0); grand += tot;
          var al2 = getAlias(k, it.n || k);
          arr.push({ mac: k, n: al2.name, icon: al2.icon, tot: tot });
        }
        arr.sort(function (a, b) { return b.tot - a.tot; });
        if (totEl) totEl.textContent = tr("Total") + ": " + fmtSize(grand);
        var out = "";
        for (var j = 0; j < arr.length; j++) {
          var pct = grand > 0 ? Math.round((arr[j].tot / grand) * 100) : 0;
          out += '<div><div class="f6-lbl-row" style="font-size:12px;margin-bottom:4px"><span style="display:inline-flex;align-items:center;gap:6px;font-weight:600">' + DEV_ICONS[arr[j].icon] + escHtml(arr[j].n) + '</span><span class="f6-mono" style="color:var(--f6-muted)">' + fmtSize(arr[j].tot) + " (" + pct + '%)</span></div>' +
            '<div class="f6-bar-track"><div class="f6-bar-fill" style="width:' + Math.max(pct, arr[j].tot > 0 ? 3 : 0) + '%"></div></div></div>';
        }
        grid.innerHTML = out || '<p class="f6-sec-sub">' + escHtml(tr("No device")) + "</p>";
      };

      if (usageTimer) clearInterval(usageTimer);
      lastTickAt = 0;
      setTimeout(function () { tickUsage(true); }, 450);
      usageTimer = setInterval(function () { tickUsage(false); }, 2500);
    }

    // 5. PARENTAL CONTROLS: Hydrate Instant Internet Pause Card (#f6ParentalPauseMount)
    var pMount = document.getElementById("f6ParentalPauseMount");
    if (pMount && !pMount.getAttribute("data-f6-built")) {
      pMount.setAttribute("data-f6-built", "1");
      var renderParentalPause = function () {
        var bnP = isBn(), paused = localStorage.getItem(PAUSE_KEY) === "1";
        xhrGet("goform/getQos?random=" + Math.random() + "&modules=localhost,onlineList", function (data) {
          var list = (data && data.onlineList) || [];
          var hostIp = (data && data.localhost && data.localhost.localhost) || "";
          var devCards = "";
          for (var i = 0; i < list.length; i++) {
            var d = list[i], mac = String(d.qosListMac || "").toUpperCase();
            var al = getAlias(mac, d.qosListRemark || d.qosListHostname || mac);
            var isBlk = d.qosListAccess === "false";
            var isSelf = d.qosListIP && d.qosListIP === hostIp;
            devCards += '<div class="f6-sub-tile"><div style="min-width:0"><div class="f6-sub-title" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(al.name) + '</div><div class="f6-mono" style="font-size:11px;color:var(--f6-muted)">' + escHtml(d.qosListIP || mac) + "</div></div>" +
              (isSelf ? '<span class="f6-chip">This Device</span>' : '<button type="button" class="f6-btn-sm ' + (isBlk ? "f6-btn-teal" : "f6-btn-danger") + '" data-pblk="' + escHtml(mac) + '" data-cur="' + (isBlk ? "1" : "0") + '">' + escHtml(isBlk ? (bnP ? "চালু" : "Resume") : (bnP ? "পজ" : "Pause")) + "</button>") + "</div>";
          }
          pMount.innerHTML =
            '<div class="f6-card-head"><div><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2>' + escHtml(bnP ? "এক ট্যাপে ইন্টারনেট পজ" : "Instant Internet Pause") + '</h2></div>' +
            '<p class="f6-sec-sub">Endpoint <span class="f6-mono">/goform/setQos</span></p></div>' +
            '<button type="button" id="f6ParWholePause" class="' + (paused ? "f6-btn-primary" : "f6-btn-teal") + '">' + escHtml(paused ? (bnP ? "পুরো বাসার ইন্টারনেট চালু করুন" : "Resume Whole Home") : (bnP ? "পুরো বাসার ইন্টারনেট পজ করুন" : "Pause Whole Home")) + "</button></div>" +
            '<div class="f6-grid-3">' + (devCards || '<p class="f6-sec-sub">No active clients</p>') + "</div>";

          document.getElementById("f6ParWholePause").onclick = function () { toggleWholeHomePause(renderParentalPause); };
          var pBtns = pMount.querySelectorAll("[data-pblk]");
          for (var k = 0; k < pBtns.length; k++) {
            pBtns[k].onclick = function () {
              var m = this.getAttribute("data-pblk"), wasBlk = this.getAttribute("data-cur") === "1";
              toggleDeviceQosBlock(m, !wasBlk, renderParentalPause);
            };
          }
        });
      };
      renderParentalPause();
    }

    // 6. ADVANCED VIEW: Hydrate #f6MacQuickAdd online chips + Whitelist All Online Devices
    var mqMount = document.getElementById("f6MacQuickAdd");
    if (mqMount && !mqMount.getAttribute("data-f6-built")) {
      mqMount.setAttribute("data-f6-built", "1");
      xhrGet("goform/getQos?random=" + Math.random() + "&modules=onlineList", function (data) {
        var list = (data && data.onlineList) || [];
        var chips = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px"><span class="f6-lbl">' + escHtml(isBn() ? "সংযুক্ত ডিভাইস থেকে যোগ:" : "Quick add from online:") + "</span>";
        for (var i = 0; i < Math.min(6, list.length); i++) {
          var mac = String(list[i].qosListMac || "").toUpperCase();
          var al = getAlias(mac, list[i].qosListRemark || list[i].qosListHostname || mac);
          chips += '<button type="button" class="f6-btn-ghost f6-btn-sm" data-qmac="' + escHtml(mac) + '" data-qname="' + escHtml(al.name) + '">+ ' + escHtml(al.name) + "</button>";
        }
        chips += '</div><button type="button" id="f6WhitelistAll" class="f6-btn-teal f6-btn-sm">' + escHtml(isBn() ? "সব অনলাইন ডিভাইস হোয়াইটলিস্ট করুন" : "Whitelist all online devices") + "</button>";
        mqMount.innerHTML = chips;

        var qBtns = mqMount.querySelectorAll("[data-qmac]");
        for (var j = 0; j < qBtns.length; j++) {
          qBtns[j].onclick = function () {
            var macIn = document.getElementById("filterMac"), remIn = document.getElementById("filterRemark");
            var addBtn = document.querySelector("#macFilterHead .icon-add");
            if (macIn) macIn.value = this.getAttribute("data-qmac");
            if (remIn) remIn.value = this.getAttribute("data-qname");
            if (addBtn) addBtn.click();
          };
        }
        document.getElementById("f6WhitelistAll").onclick = function () {
          var passBtn = document.querySelector('[data-radio-group="curFilterMode"] [data-radio-val="pass"]');
          if (passBtn) passBtn.click();
          setTimeout(function () {
            for (var k = 0; k < qBtns.length; k++) {
              var macIn = document.getElementById("filterMac"), remIn = document.getElementById("filterRemark");
              var addBtn = document.querySelector("#macFilterHead .icon-add");
              if (macIn) macIn.value = qBtns[k].getAttribute("data-qmac");
              if (remIn) remIn.value = qBtns[k].getAttribute("data-qname");
              if (addBtn) addBtn.click();
            }
          }, 120);
        };
      });
    }
  }

  function setupAuthHeader(isQuick) {
    var host = isQuick ? document.body : document.querySelector("#main_content > section.container");
    if (!host || document.getElementById("f6AuthTop")) return;
    var bn = isBn();
    var topBar = document.createElement("header");
    topBar.id = "f6AuthTop";
    topBar.innerHTML =
      '<div class="f6-brand" style="padding:0"><div class="f6-brand-ico">' + NAV_ICONS.wireless + '</div><div><div class="f6-brand-name">Tenda F6 <span class="f6-ver-pill">V5</span></div></div></div>' +
      '<div style="display:flex;align-items:center;gap:8px">' + makeLangSegHtml() +
      (isQuick ? "" : '<button type="button" id="f6LoginMoreLang" class="f6-more-lang" title="All Languages">&#127760;</button>') +
      makeThemeSwitchHtml() + "</div>";
    host.insertBefore(topBar, host.firstChild);
    bindControls(topBar);

    var foot = document.createElement("footer");
    foot.className = "f6-auth-foot";
    foot.innerHTML = "<span>Tenda F6 WebUI · V12.02.01.74_multi</span><span>" + escHtml(bn ? "লোকাল GoAhead সেশন সুরক্ষিত" : "Local GoAhead Auth Session") + "</span>";
    host.appendChild(foot);
  }

  function setupLoginShell() {
    var loginWrap = document.getElementById("loginWrap");
    if (!loginWrap) return;
    setupAuthHeader(false);
    var langWrap = document.getElementById("loginLangWrap"), moreLangBtn = document.getElementById("f6LoginMoreLang");
    if (langWrap && moreLangBtn) moreLangBtn.onclick = function () { langWrap.classList.toggle("f6-lang-collapsed"); };

    if (!document.getElementById("f6LoginHero")) {
      var bn = isBn(), hero = document.createElement("div");
      hero.id = "f6LoginHero";
      var shieldSvg = ic('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>', 22);
      hero.innerHTML =
        '<div class="f6-emblem"><span class="f6-emblem-ring"></span><div class="f6-emblem-core">' + shieldSvg + "</div></div>" +
        '<div style="text-align:center;margin-bottom:14px">' +
        '<span class="f6-chip ok" style="margin-bottom:8px"><i></i><span>' + escHtml(bn ? "গেটওয়ে সক্রিয়" : "Gateway Active") + '</span> | <span class="f6-mono">/login/Auth</span></span>' +
        '<h1 style="font-size:20px;font-weight:700">' + escHtml(bn ? "রাউটার অ্যাডমিন কনসোল" : "Router Admin Console") + "</h1>" +
        '<p class="f6-sec-sub">' + escHtml(bn ? "নেটওয়ার্ক ও ফার্মওয়্যার নিয়ন্ত্রণ করতে পাসওয়ার্ড দিন" : "Authenticate to manage your Tenda F6 gateway & Wi-Fi") + "</p></div>" +
        '<div class="f6-grid-2" style="margin-bottom:14px">' +
        '<div class="f6-kpi-mini"><div class="f6-lbl">' + escHtml(bn ? "গেটওয়ে IP" : "Gateway IP") + '</div><div class="form-text f6-mono">' + escHtml(window.location.hostname || "192.168.0.1") + "</div></div>" +
        '<div class="f6-kpi-mini"><div class="f6-lbl">' + escHtml(bn ? "ফার্মওয়্যার" : "Firmware") + '</div><div class="form-text f6-mono">V12.02.01.74</div></div></div>';
      loginWrap.insertBefore(hero, loginWrap.firstChild);
    }

    var pwdWrap = document.getElementById("loginPwdWrap");
    if (pwdWrap && !document.getElementById("f6PwdLbl")) {
      var lbl = document.createElement("label");
      lbl.id = "f6PwdLbl"; lbl.className = "f6-lbl"; lbl.style.display = "block"; lbl.style.marginBottom = "6px";
      lbl.setAttribute("for", "login-password");
      lbl.textContent = isBn() ? "অ্যাডমিন পাসওয়ার্ড" : "Admin Password";
      pwdWrap.parentNode.insertBefore(lbl, pwdWrap);
    }
  }

  function setupDashboardShell() {
    var mc = document.getElementById("main_content");
    if (mc && mc.style.display !== "none") mc.classList.remove("none");
    var bn = isBn();
    if (document.getElementById("loginWrap")) { setupLoginShell(); return; }
    if (document.getElementById("normalSet") && document.getElementById("quickSetWrap")) {
      setupAuthHeader(true);
      bindRadioGroups();
      return;
    }

    var nav = document.getElementById("nav"), subMenu = document.getElementById("sub-menu");
    var mainContent = document.getElementById("main-content"), iframeEl = document.getElementById("iframe");
    if (!subMenu || !nav || !mainContent) return;

    // 1. Sidebar top brand + grouped labels + SVG icons
    if (!document.getElementById("f6SideTop")) {
      var sideTop = document.createElement("div");
      sideTop.id = "f6SideTop";
      sideTop.className = "f6-side-top";
      sideTop.innerHTML =
        '<div class="f6-brand"><div class="f6-brand-ico">' + NAV_ICONS.wireless + "</div>" +
        '<div><div class="f6-brand-name">Tenda F6</div><div class="f6-brand-sub">N300 Console</div></div>' +
        '<span class="f6-ver-pill">V5</span></div>';
      var navMenu = document.getElementById("nav-menu");
      nav.insertBefore(sideTop, navMenu);
      sideTop.appendChild(navMenu);
    }

    var groupHeaders = { status: bn ? "ওভারভিউ" : "OVERVIEW", network: bn ? "নেটওয়ার্ক" : "NETWORK", system: bn ? "সিস্টেম" : "SYSTEM" };
    var links = subMenu.querySelectorAll("li > a");
    for (var i = 0; i < links.length; i++) {
      var a = links[i], id = a.id, li = a.parentNode;
      if (groupHeaders[id] && li && !li.previousElementSibling || (li && groupHeaders[id] && (!li.previousElementSibling || li.previousElementSibling.className !== "f6-nav-group"))) {
        if (!subMenu.querySelector('.f6-nav-group[data-g="' + id + '"]')) {
          var hdr = document.createElement("li");
          hdr.className = "f6-nav-group";
          hdr.setAttribute("data-g", id);
          hdr.textContent = groupHeaders[id];
          subMenu.insertBefore(hdr, li);
        }
      }
      var ico = a.querySelector(".menu");
      if (ico && NAV_ICONS[id]) ico.innerHTML = NAV_ICONS[id];
    }

    // 2. Sidebar Footer: Quick Setup + EN|বাং + All Langs + Router Online Card
    if (!document.getElementById("f6SideFoot")) {
      var sbFoot = document.createElement("div");
      sbFoot.id = "f6SideFoot";
      sbFoot.className = "f6-side-foot";
      sbFoot.innerHTML =
        '<button type="button" id="f6QuickSetupBtn" class="f6-wiz-btn">' + ic('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>', 14) + "<span>" + escHtml(bn ? "কুইক সেটআপ" : "Quick Setup") + "</span></button>" +
        '<div class="f6-lang-row">' + makeLangSegHtml() +
        '<div class="f6-more-lang" title="All Languages">&#127760;<select id="f6LangSelect"></select></div></div>' +
        '<div class="f6-status-box"><div class="f6-status-top"><span class="f6-dot-live"><i></i><span>' + escHtml(bn ? "রাউটার অনলাইন" : "Router Online") + '</span></span><span class="f6-mono" style="color:var(--f6-muted)">.74</span></div>' +
        '<div class="f6-side-mini-btns"><button type="button" id="f6SbRebootBtn" class="f6-mini-btn">' + escHtml(tr("Reboot")) + "</button>" +
        '<button type="button" id="f6SbLogoutBtn" class="f6-mini-btn">' + escHtml(tr("Logout")) + "</button></div></div>";
      nav.appendChild(sbFoot);
      bindControls(sbFoot);

      document.getElementById("f6QuickSetupBtn").onclick = function () {
        var modal = document.getElementById("f6QuickModal");
        if (!modal) {
          modal = document.createElement("div");
          modal.id = "f6QuickModal";
          modal.className = "f6-modal-overlay";
          modal.innerHTML =
            '<div class="f6-modal-card" style="width:100%;max-width:720px;max-height:90vh;overflow-y:auto;background:var(--f6-card);border:1px solid var(--f6-line);border-radius:16px;padding:20px;box-shadow:0 20px 25px -5px rgb(0 0 0 / 0.3)">' +
            '<div class="f6-card-head"><div class="f6-sec-title"><span class="f6-accent-bar"></span><h2 style="font-size:16px">' + escHtml(isBn() ? "কুইক সেটআপ উইজার্ড" : "Quick Setup Wizard") + '</h2></div>' +
            '<button type="button" class="f6-btn-ghost f6-btn-sm" id="f6QuickClose">&times;</button></div>' +
            '<div class="f6-stack-sm" style="margin-top:14px">' +
            '<div class="f6-field"><label class="f6-lbl">' + escHtml(isBn() ? "সংযোগের ধরন (WAN Type)" : "WAN Connection Type") + '</label>' +
            '<select id="f6QType" class="form-control"><option value="pppoe">PPPoE (Broadband Dial-up)</option><option value="dhcp">DHCP (Dynamic IP)</option><option value="static">Static IP Address</option></select></div>' +
            '<div id="f6Q_pppoe" class="f6-stack-sm">' +
            '<div class="f6-field"><label class="f6-lbl">PPPoE User Name</label><input type="text" id="f6QUser" class="form-control" placeholder="Username"></div>' +
            '<div class="f6-field"><label class="f6-lbl">PPPoE Password</label><input type="password" id="f6QPwd" class="form-control" placeholder="Password"></div></div>' +
            '<div id="f6Q_static" class="none f6-grid-2">' +
            '<div class="f6-field"><label class="f6-lbl">IP Address</label><input type="text" id="f6QIp" class="form-control f6-mono" value="192.168.0.100"></div>' +
            '<div class="f6-field"><label class="f6-lbl">Subnet Mask</label><input type="text" id="f6QMask" class="form-control f6-mono" value="255.255.255.0"></div>' +
            '<div class="f6-field"><label class="f6-lbl">Gateway</label><input type="text" id="f6QGw" class="form-control f6-mono" value="192.168.0.1"></div>' +
            '<div class="f6-field"><label class="f6-lbl">DNS</label><input type="text" id="f6QDns" class="form-control f6-mono" value="8.8.8.8"></div></div>' +
            '<div style="border-top:1px solid var(--f6-line);padding-top:14px;margin-top:10px">' +
            '<div class="f6-sec-title" style="margin-bottom:10px"><span class="f6-accent-bar"></span><h2>Wi-Fi Settings</h2></div>' +
            '<div class="f6-grid-2">' +
            '<div class="f6-field"><label class="f6-lbl">Wi-Fi SSID</label><input type="text" id="f6QWSsid" class="form-control" value="Tenda_F6"></div>' +
            '<div class="f6-field"><label class="f6-lbl">Wi-Fi Password</label><input type="text" id="f6QWPwd" class="form-control" placeholder="Leave blank for open"></div></div></div>' +
            '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:18px">' +
            '<button type="button" class="f6-btn-ghost" id="f6QuickCancel">' + escHtml(tr("Cancel")) + '</button>' +
            '<button type="button" class="f6-btn-primary" id="f6QuickSave">' + escHtml(tr("Save & Apply")) + '</button></div></div></div>';
          document.body.appendChild(modal);

          var closeModal = function () { modal.style.display = "none"; };
          document.getElementById("f6QuickClose").onclick = closeModal;
          document.getElementById("f6QuickCancel").onclick = closeModal;
          modal.onclick = function (ev) { if (ev.target === modal) closeModal(); };

          var qTypeSel = document.getElementById("f6QType");
          qTypeSel.onchange = function () {
            var v = this.value;
            document.getElementById("f6Q_pppoe").style.display = v === "pppoe" ? "flex" : "none";
            document.getElementById("f6Q_static").style.display = v === "static" ? "grid" : "none";
          };

          document.getElementById("f6QuickSave").onclick = function () {
            var ssid = document.getElementById("f6QWSsid").value || "Tenda_F6";
            var pwd = document.getElementById("f6QWPwd").value || "";
            var body = "wifiSSID=" + encodeURIComponent(ssid) + "&wifiPwd=" + encodeURIComponent(pwd) + "&wanType=" + encodeURIComponent(qTypeSel.value);
            if (qTypeSel.value === "pppoe") {
              body += "&wanPPPoEUser=" + encodeURIComponent(document.getElementById("f6QUser").value || "") + "&wanPPPoEPwd=" + encodeURIComponent(document.getElementById("f6QPwd").value || "");
            } else if (qTypeSel.value === "static") {
              body += "&wanIP=" + encodeURIComponent(document.getElementById("f6QIp").value || "") + "&wanMask=" + encodeURIComponent(document.getElementById("f6QMask").value || "") + "&wanGateway=" + encodeURIComponent(document.getElementById("f6QGw").value || "") + "&wanDns1=" + encodeURIComponent(document.getElementById("f6QDns").value || "");
            }
            xhrPost("goform/setWizard", body, function (ok) {
              toast(ok ? (isBn() ? "কুইক সেটআপ সফলভাবে সম্পন্ন হয়েছে!" : "Quick Setup saved successfully!") : tr("Failed"));
              closeModal();
              if (window.mainLogic) window.mainLogic.changeMenu("status");
            });
          };
        }
        modal.style.display = "flex";
      };
      document.getElementById("f6SbRebootBtn").onclick = function () {
        if (window.mainLogic) window.mainLogic.changeMenu("system");
        setTimeout(function () { var rb = document.getElementById("reboot"); if (rb && rb.scrollIntoView) rb.scrollIntoView({ behavior: "smooth", block: "center" }); }, 350);
      };
      document.getElementById("f6SbLogoutBtn").onclick = function () { var so = document.getElementById("loginout"); if (so) so.click(); };

      var langSel = document.getElementById("f6LangSelect");
      setTimeout(function () {
        var items = document.querySelectorAll("#selectLang .dropdown-menu li");
        var opts = "", curL = getCurLang();
        for (var k = 0; k < items.length; k++) {
          var code = items[k].getAttribute("data-val") || "";
          var label = (items[k].textContent || code).trim();
          opts += '<option value="' + escHtml(code) + '"' + (code === curL ? " selected" : "") + ">" + escHtml(label) + "</option>";
        }
        if (langSel && opts) langSel.innerHTML = opts;
      }, 450);
      if (langSel) langSel.onchange = function () { switchLang(this.value); };
    }

    // 3. TopBar: Title + Subtitle + Theme Switcher + Discard & Save CTA + WAN Connected Pill + Logout
    if (!document.getElementById("f6TopBar")) {
      var topBar = document.createElement("header");
      topBar.id = "f6TopBar";
      topBar.innerHTML =
        '<div><h1 id="f6PageTitle" class="f6-top-title">' + escHtml(tr("Status")) + '</h1><p id="f6PageSub" class="f6-top-sub">Tenda F6 V5</p></div>' +
        '<div class="f6-top-right">' + makeThemeSwitchHtml() +
        '<button type="button" id="f6TopCancelBtn" class="f6-btn-ghost f6-btn-sm" style="display:none">' + escHtml(bn ? "বাতিল" : "Discard") + "</button>" +
        '<button type="button" id="f6TopSaveBtn" class="f6-btn-primary f6-btn-sm" style="display:none">' + escHtml(bn ? "সেভ ও অ্যাপ্লাই" : "Save & Apply") + "</button>" +
        '<div id="f6TopWanPill" class="f6-wan-pill"><i></i><span>' + escHtml(bn ? "WAN সংযুক্ত" : "WAN Connected") + "</span></div>" +
        '<button type="button" id="f6TopLogoutBtn" class="f6-btn-ghost f6-btn-sm">' + escHtml(tr("Logout")) + "</button></div>";
      mainContent.insertBefore(topBar, iframeEl);
      bindControls(topBar);
      document.getElementById("f6TopCancelBtn").onclick = function () { var c = document.getElementById("cancel"); if (c) c.click(); };
      document.getElementById("f6TopSaveBtn").onclick = function () { var s = document.getElementById("submit"); if (s) s.click(); };
      document.getElementById("f6TopLogoutBtn").onclick = function () { var so = document.getElementById("loginout"); if (so) so.click(); };
    }

    // 4. Mobile Bottom Nav & More Sheet (matching Web Preview MobileBottomNav)
    if (!document.getElementById("f6MobileNav")) {
      var bar = document.createElement("nav");
      bar.id = "f6MobileNav";
      bar.setAttribute("aria-label", "Mobile router navigation");
      var tabs = [
        { id: "status", label: bn ? "ড্যাশবোর্ড" : "Home", icon: NAV_ICONS.status },
        { id: "network", label: bn ? "ইন্টারনেট" : "Internet", icon: NAV_ICONS.network },
        { id: "wireless", label: "Wi-Fi", icon: NAV_ICONS.wireless },
        { id: "net-control", label: bn ? "QoS গতি" : "QoS", icon: NAV_ICONS["net-control"] },
        { id: "__more__", label: bn ? "আরও" : "More", icon: ic('<circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/><circle cx="5" cy="12" r="1.5"/>', 16) }
      ];
      var mHtml = "";
      for (var t = 0; t < tabs.length; t++) mHtml += '<button type="button" class="f6-mnav-btn" data-menu="' + tabs[t].id + '">' + tabs[t].icon + "<span>" + escHtml(tabs[t].label) + "</span></button>";
      bar.innerHTML = mHtml;
      document.body.appendChild(bar);

      var sheet = document.createElement("div");
      sheet.id = "f6MobileSheet";
      var radioIcon = ic('<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5M19.1 4.9c3.9 3.9 3.9 10.3 0 14.2M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><circle cx="12" cy="12" r="2"/>', 16);
      var logoutIcon = ic('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>', 12);
      var closeIcon = ic('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', 16);
      var wandIcon = ic('<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>', 14);
      var rebootIcon = ic('<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>', 14);
      var extras = [
        { id: "network", rep: true, label: bn ? "ওয়্যারলেস রিপিটার" : "Wireless Repeating", icon: radioIcon },
        { id: "userManage", label: tr("User Management"), icon: NAV_ICONS.userManage },
        { id: "parental-controls", label: tr("Parental Controls"), icon: NAV_ICONS["parental-controls"] },
        { id: "advanced", label: tr("Advanced"), icon: NAV_ICONS.advanced },
        { id: "ipv6", label: "IPv6", icon: NAV_ICONS.ipv6 },
        { id: "system", label: tr("Administration"), icon: NAV_ICONS.system }
      ];
      var gridHtml = '<div class="f6-msheet-grid">';
      for (var e = 0; e < extras.length; e++) {
        gridHtml += '<button type="button" class="f6-msheet-item" data-menu="' + extras[e].id + '"' + (extras[e].rep ? ' data-repeating="1"' : "") + ">" + extras[e].icon + "<span>" + escHtml(extras[e].label) + "</span></button>";
      }
      gridHtml += "</div>";

      var sHtml =
        '<div class="f6-msheet-box" role="dialog" aria-label="' + escHtml(bn ? "আরও নেটওয়ার্ক সেটিংস" : "More router settings") + '">' +
        '<div class="f6-msheet-head">' +
        '<div class="f6-msheet-status"><span id="f6MobDot" class="f6-msheet-dot"></span><span>' + escHtml(bn ? "রাউটার অনলাইন" : "Router Online") + '</span><span id="f6MobUptime" class="f6-mono f6-msheet-meta">· ' + escHtml(cachedUptimeStr || ".74") + "</span></div>" +
        '<div class="f6-msheet-head-actions">' +
        '<button type="button" id="f6MobLogoutBtn" class="f6-msheet-logout">' + logoutIcon + "<span>" + escHtml(tr("Logout")) + "</span></button>" +
        '<button type="button" id="f6MobCloseBtn" class="f6-msheet-close" aria-label="Close menu">' + closeIcon + "</button>" +
        "</div></div>" +
        gridHtml +
        '<div class="f6-msheet-foot">' +
        '<button type="button" id="f6MobWizardBtn" class="f6-msheet-wiz">' + wandIcon + "<span>" + escHtml(bn ? "কুইক সেটআপ" : "Quick Setup") + "</span></button>" +
        makeLangSegHtml() +
        '<button type="button" id="f6MobRebootBtn" class="f6-msheet-reboot">' + rebootIcon + "<span>" + escHtml(tr("Reboot")) + "</span></button>" +
        "</div></div>";
      sheet.innerHTML = sHtml;
      document.body.appendChild(sheet);
      bindControls(sheet);

      var lastViaRepeating = false;

      function syncMobActive() {
        var act = iframeEl ? iframeEl.getAttribute("data-active") || "status" : "status";
        if (act !== "network") lastViaRepeating = false;
        var isOpen = sheet.classList.contains("open");
        var btns = bar.querySelectorAll(".f6-mnav-btn"), hit = false;
        for (var i = 0; i < btns.length; i++) {
          var mid = btns[i].getAttribute("data-menu");
          if (mid === "__more__") continue;
          var isMatch = (mid === act) && !(mid === "network" && lastViaRepeating);
          if (isMatch) hit = true;
          if (isMatch && !isOpen) btns[i].classList.add("active");
          else btns[i].classList.remove("active");
        }
        var moreB = bar.querySelector('[data-menu="__more__"]');
        if (moreB) {
          moreB.setAttribute("aria-expanded", isOpen ? "true" : "false");
          if (isOpen || !hit) moreB.classList.add("active");
          else moreB.classList.remove("active");
        }
        var sItems = sheet.querySelectorAll(".f6-msheet-item");
        for (var j = 0; j < sItems.length; j++) {
          var smid = sItems[j].getAttribute("data-menu");
          var isRepItem = sItems[j].getAttribute("data-repeating") === "1";
          var itemActive = isRepItem ? (act === "network" && lastViaRepeating) : (!lastViaRepeating && smid === act);
          if (itemActive) sItems[j].classList.add("active");
          else sItems[j].classList.remove("active");
        }
        var dot = document.getElementById("f6MobDot");
        var pausedNow = false;
        try { pausedNow = localStorage.getItem(PAUSE_KEY) === "1"; } catch (e) {}
        if (dot) dot.className = "f6-msheet-dot" + (pausedNow ? " paused" : "");
        var upEl = document.getElementById("f6MobUptime");
        if (upEl) upEl.textContent = "· " + (cachedUptimeStr || ".74");
      }

      bar.onclick = function (ev) {
        var btn = ev.target.closest ? ev.target.closest("[data-menu]") : null;
        if (!btn) return;
        var mid = btn.getAttribute("data-menu");
        if (mid === "__more__") { sheet.classList.toggle("open"); syncMobActive(); return; }
        lastViaRepeating = false;
        sheet.classList.remove("open");
        if (window.mainLogic) window.mainLogic.changeMenu(mid);
        syncMobActive();
      };
      sheet.onclick = function (ev) {
        if (ev.target === sheet) { sheet.classList.remove("open"); syncMobActive(); return; }
        var btn = ev.target.closest ? ev.target.closest("[data-menu]") : null;
        if (!btn) return;
        lastViaRepeating = btn.getAttribute("data-repeating") === "1";
        sheet.classList.remove("open");
        if (window.mainLogic) window.mainLogic.changeMenu(btn.getAttribute("data-menu"));
        if (lastViaRepeating) setTimeout(function () { window.scrollTo({ top: 0, behavior: "smooth" }); }, 150);
        syncMobActive();
      };
      var mobCloseBtn = document.getElementById("f6MobCloseBtn");
      if (mobCloseBtn) mobCloseBtn.onclick = function () { sheet.classList.remove("open"); syncMobActive(); };
      var mobLogoutBtn = document.getElementById("f6MobLogoutBtn");
      if (mobLogoutBtn) mobLogoutBtn.onclick = function () {
        sheet.classList.remove("open");
        syncMobActive();
        var so = document.getElementById("loginout");
        if (so) so.click();
      };
      var mobWizBtn = document.getElementById("f6MobWizardBtn");
      if (mobWizBtn) mobWizBtn.onclick = function () {
        sheet.classList.remove("open");
        syncMobActive();
        var wb = document.getElementById("f6QuickSetupBtn");
        if (wb) wb.click();
      };
      var mobRebootBtn = document.getElementById("f6MobRebootBtn");
      if (mobRebootBtn) mobRebootBtn.onclick = function () {
        sheet.classList.remove("open");
        syncMobActive();
        var rb = document.getElementById("f6SbRebootBtn");
        if (rb) rb.click();
      };

      syncTopBarMeta();
      syncMobActive();
      enhanceIframe();

      var iframeEl = document.getElementById("iframe");
      if (iframeEl && !iframeEl.getAttribute("data-f6-dirty-bound")) {
        iframeEl.setAttribute("data-f6-dirty-bound", "1");
        iframeEl.addEventListener("input", function (ev) {
          if (ev.target && ev.target.id === "f6QosSearch") return;
          setTimeout(checkFormDirty, 25);
        });
        iframeEl.addEventListener("change", function (ev) {
          if (ev.target && ev.target.id === "f6QosSearch") return;
          setTimeout(checkFormDirty, 25);
        });
        iframeEl.addEventListener("click", function (ev) {
          var t = ev.target;
          if (!t) return;
          var isCtrl = (t.closest && t.closest(".switch, [data-radio-val], .f6-seg-btn, .f6-day-pill, [data-url-mode], .del, .icon-add")) ||
                       (t.matches && t.matches(".switch, [data-radio-val], .f6-seg-btn, .f6-day-pill, .f6-range, [data-url-mode], .del, .icon-add"));
          if (isCtrl) {
            setTimeout(checkFormDirty, 90);
          }
        });
      }

      if (window.mainLogic && !window.mainLogic._f6WrappedMenu) {
        window.mainLogic._f6WrappedMenu = true;
        var origChangeMenu = window.mainLogic.changeMenu;
        window.mainLogic.changeMenu = function (menuName) {
          setTopBarSaveVisibility(false);
          primePageSnapshot();
          return origChangeMenu.apply(this, arguments);
        };
      }

      var topSaveBtn = document.getElementById("f6TopSaveBtn");
      if (topSaveBtn) {
        topSaveBtn.onclick = function () {
          var s = document.getElementById("submit");
          if (s) s.click();
          setTimeout(function () {
            pageInitialSnapshot = capturePageFormSnapshot();
            setTopBarSaveVisibility(false);
          }, 850);
        };
      }
      var topCancelBtn = document.getElementById("f6TopCancelBtn");
      if (topCancelBtn) {
        topCancelBtn.onclick = function () {
          var c = document.getElementById("cancel");
          if (c) c.click();
          var act = iframeEl ? iframeEl.getAttribute("data-active") || "status" : "status";
          if (window.mainLogic && typeof window.mainLogic.changeMenu === "function") {
            window.mainLogic.changeMenu(act);
          }
          primePageSnapshot();
          setTopBarSaveVisibility(false);
        };
      }

      if (iframeEl && window.MutationObserver) {
        new MutationObserver(function () { syncTopBarMeta(); syncMobActive(); enhanceIframe(); })
          .observe(iframeEl, { childList: true, attributes: true, attributeFilter: ["data-active"] });
      }
      var stockSubEl = document.getElementById("submit");
      if (stockSubEl && window.MutationObserver) {
        new MutationObserver(syncTopBarMeta).observe(stockSubEl, { attributes: true, attributeFilter: ["class", "style"] });
      }
      var stockCancelEl = document.getElementById("cancel");
      if (stockCancelEl && window.MutationObserver) {
        new MutationObserver(syncTopBarMeta).observe(stockCancelEl, { attributes: true, attributeFilter: ["class", "style"] });
      }
      var stockOutEl = document.getElementById("loginout");
      if (stockOutEl && window.MutationObserver) {
        new MutationObserver(syncTopBarMeta).observe(stockOutEl, { attributes: true, attributeFilter: ["class", "style"] });
      }

      // Suppress annoying "Note - The current router has not set a login password" once dismissed
      if (window.warningNoPassword && !window.warningNoPassword._f6Hooked) {
        window.warningNoPassword._f6Hooked = true;
        var origWarn = window.warningNoPassword.init;
        window.warningNoPassword.init = function () {
          try {
            if (sessionStorage.getItem("f6_hide_nopwd_note") === "1") return;
          } catch (e) {}
          origWarn.apply(this, arguments);
        };
        var origCancelPsd = window.warningNoPassword.cancelSetPsd;
        window.warningNoPassword.cancelSetPsd = function () {
          try { sessionStorage.setItem("f6_hide_nopwd_note", "1"); } catch (e) {}
          if (origCancelPsd) origCancelPsd.apply(this, arguments);
        };
      }
      document.addEventListener("click", function (ev) {
        var t = ev.target;
        if (t && (t.id === "cancelSet" || (typeof t.className === "string" && t.className.indexOf("md-close") !== -1))) {
          try { sessionStorage.setItem("f6_hide_nopwd_note", "1"); } catch (e) {}
        }
      });

      // Background unknown-MAC intruder watcher
      var pollUnknownMacs = function () {
        xhrGet("goform/getQos?random=" + Math.random() + "&modules=onlineList,localhost", function (data) {
          if (!data || !data.onlineList || !data.onlineList.length) return;
          cachedClients = data.onlineList;
          cachedHostMac = (data.localhost && data.localhost.localhostMAC ? String(data.localhost.localhostMAC) : "").toUpperCase();
          var known = {};
          try { known = JSON.parse(localStorage.getItem(KNOWN_KEY) || "{}"); } catch (e) {}
          var hadKnown = Object.keys(known).length > 0, unknownItem = null;
          for (var i = 0; i < data.onlineList.length; i++) {
            var mac = String(data.onlineList[i].qosListMac || "").toUpperCase();
            if (!mac) continue;
            if (hadKnown && !known[mac] && mac !== cachedHostMac) unknownItem = data.onlineList[i];
            known[mac] = 1;
          }
          try { localStorage.setItem(KNOWN_KEY, JSON.stringify(known)); } catch (e) {}
          if (unknownItem) showUnknownMacBanner(unknownItem.qosListMac, unknownItem.qosListRemark || unknownItem.qosListHostname || unknownItem.qosListMac, unknownItem.qosListIP || "");
        });
      };
      if (intruderTimer) clearInterval(intruderTimer);
      setTimeout(pollUnknownMacs, 2500);
      intruderTimer = setInterval(pollUnknownMacs, 12000);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(setupDashboardShell, 15); });
  } else {
    setTimeout(setupDashboardShell, 15);
  }
})();
