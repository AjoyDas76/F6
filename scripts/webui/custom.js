var HAS_NAV_FOOTER = !0,
  HAS_APP = !1,
  LOGO_INVERSE = "img/logo-inverse.png",
  LOGO = "img/logo.png";

(function () {
  var THEME_KEY = "tenda_f6_theme";
  var KNOWN_KEY = "tenda_f6_known_macs";
  var USAGE_KEY = "tenda_f6_usage_v1";
  var ALIAS_KEY = "tenda_f6_aliases_v1";

  var usageTimer = null;
  var intruderTimer = null;
  var statusTimer = null;
  var mapTimer = null;
  var livePaused = false;
  var lastTickAt = 0;
  var alertedMacs = {};
  var cachedClients = [];
  var dlHist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  var ulHist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  var hoverIdx = -1;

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
    try {
      localStorage.setItem(THEME_KEY, mode);
    } catch (e) {}
    applyTheme(mode);
  }

  applyTheme(getPref());
  if (mq) {
    var onMq = function () {
      if (getPref() === "auto") applyTheme("auto");
    };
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
    if (item) {
      item.click();
      return;
    }
    if (window.B && typeof window.B.setLang === "function") {
      window.B.setLang(code);
    }
    window.location.reload(true);
  }

  function tr(key) {
    return typeof window._ === "function" ? window._(key) : key;
  }

  function escHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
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
      '<div class="f6-theme-switch" role="group" aria-label="Theme">' +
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
      tBtns[i].onclick = function () {
        setPref(this.getAttribute("data-theme"));
      };
    }
    var lBtns = r.querySelectorAll(".f6-lang-btn");
    for (var j = 0; j < lBtns.length; j++) {
      lBtns[j].onclick = function () {
        switchLang(this.getAttribute("data-lang"));
      };
    }
  }

  function loadAliases() {
    try {
      return JSON.parse(localStorage.getItem(ALIAS_KEY) || "{}") || {};
    } catch (e) {
      return {};
    }
  }

  function saveAliases(map) {
    try {
      localStorage.setItem(ALIAS_KEY, JSON.stringify(map));
    } catch (e) {}
  }

  function getAlias(mac, fallbackName) {
    var map = loadAliases();
    var entry = map[String(mac || "").toUpperCase()] || {};
    var name = entry.n && String(entry.n).trim() ? String(entry.n).trim() : (fallbackName || mac);
    var icon = DEV_ICONS[entry.i] ? entry.i : "phone";
    return { name: name, icon: icon, hasCustom: !!(entry.n || entry.i), rawName: entry.n || "" };
  }

  function blockMacDirect(mac, label, bannerEl) {
    var cleanMac = String(mac || "").toUpperCase();
    var known = {};
    try {
      known = JSON.parse(localStorage.getItem(KNOWN_KEY) || "{}");
    } catch (e) {}
    known[cleanMac] = 1;
    try {
      localStorage.setItem(KNOWN_KEY, JSON.stringify(known));
    } catch (e) {}

    var qosRows = document.querySelectorAll("#qosList tr");
    for (var i = 0; i < qosRows.length; i++) {
      var rTxt = (qosRows[i].textContent || "").toUpperCase();
      if (rTxt.indexOf(cleanMac) !== -1) {
        var sw = qosRows[i].querySelector(".internet-ctl .switch");
        var subBtn = document.getElementById("submit");
        if (sw && sw.className.indexOf("icon-toggle-on") !== -1 && sw.className.indexOf("native-device") === -1 && subBtn) {
          sw.click();
          if (sw.className.indexOf("icon-toggle-off") !== -1) {
            if (bannerEl && bannerEl.parentNode) bannerEl.parentNode.removeChild(bannerEl);
            subBtn.click();
          }
          return;
        }
      }
    }

    var xhr = new XMLHttpRequest();
    xhr.open("GET", "goform/getNAT?random=" + Math.random() + "&modules=macFilter,localhost", true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      if (xhr.status !== 200) {
        if (window.mainLogic && window.mainLogic.changeMenu) window.mainLogic.changeMenu("advanced");
        return;
      }
      var data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch (e) {}
      var localMac = data.localhost && data.localhost.localhostMAC ? String(data.localhost.localhostMAC).toUpperCase() : "";
      if (localMac && localMac === cleanMac) {
        if (window.mainLogic && window.mainLogic.showModuleMsg) {
          window.mainLogic.showModuleMsg(tr("The MAC address of the local device cannot be blacklisted."), 3000);
        }
        return;
      }
      var mf = data.macFilter || {};
      if (mf.curFilterMode === "pass") {
        if (window.mainLogic && window.mainLogic.changeMenu) window.mainLogic.changeMenu("advanced");
        return;
      }
      var list = mf.macFilterList || [];
      var lines = [];
      var exists = false;
      for (var j = 0; j < list.length; j++) {
        if (list[j].filterMode === "pass") continue;
        var m = String(list[j].mac || "").toUpperCase();
        if (m === cleanMac) exists = true;
        lines.push((list[j].hostname || "") + "\t" + (list[j].remark || "") + "\t" + m);
      }
      if (!exists) {
        if (lines.length >= 10) {
          if (window.mainLogic && window.mainLogic.changeMenu) window.mainLogic.changeMenu("advanced");
          return;
        }
        var safeRemark = String(label || "Blocked").replace(/[\t\r\n]/g, " ").slice(0, 32);
        lines.push("\t" + safeRemark + "\t" + cleanMac);
      }
      var body = "module6=macFilter&filterMode=deny&macFilterList=" + encodeURIComponent(lines.join("\n"));
      var post = new XMLHttpRequest();
      post.open("POST", "goform/setNAT", true);
      post.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
      post.onreadystatechange = function () {
        if (post.readyState === 4) {
          if (bannerEl && bannerEl.parentNode) bannerEl.parentNode.removeChild(bannerEl);
          if (window.mainLogic && window.mainLogic.showModuleMsg) {
            window.mainLogic.showModuleMsg(tr("Blacklist") + ": " + cleanMac, 3000);
          }
        }
      };
      post.send(body);
    };
    xhr.send();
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
    box.className = "f6-intruder-toast";
    box.innerHTML =
      '<div class="f6-intruder-head"><span class="f6-dot warn"></span><strong>' + escHtml(tr("Unknown Device")) + '</strong></div>' +
      '<div class="f6-intruder-meta">' + escHtml(info.name) + (ip ? " (" + escHtml(ip) + ")" : "") + "<br><code>" + escHtml(cleanMac) + '</code></div>' +
      '<div class="f6-intruder-actions">' +
      '<button type="button" class="f6-btn-trust">' + escHtml(tr("Trust")) + '</button>' +
      '<button type="button" class="f6-btn-ban">' + escHtml(tr("Block MAC")) + '</button>' +
      '</div>';
    document.body.appendChild(box);

    box.querySelector(".f6-btn-trust").onclick = function () {
      var known = {};
      try {
        known = JSON.parse(localStorage.getItem(KNOWN_KEY) || "{}");
      } catch (e) {}
      known[cleanMac] = 1;
      try {
        localStorage.setItem(KNOWN_KEY, JSON.stringify(known));
      } catch (e) {}
      if (box.parentNode) box.parentNode.removeChild(box);
    };
    box.querySelector(".f6-btn-ban").onclick = function () {
      blockMacDirect(cleanMac, info.name, box);
    };
  }

  function openAliasEditor(mac, routerName, onSaved) {
    var cleanMac = String(mac || "").toUpperCase();
    var prev = document.getElementById("f6AliasOverlay");
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var cur = getAlias(cleanMac, routerName);
    var selectedIcon = cur.icon;
    var overlay = document.createElement("div");
    overlay.id = "f6AliasOverlay";
    overlay.className = "f6-alias-overlay";
    var iconKeys = ["phone", "laptop", "pc", "tv", "tablet", "iot"];
    var iconBtns = "";
    for (var i = 0; i < iconKeys.length; i++) {
      var k = iconKeys[i];
      iconBtns += '<button type="button" class="f6-icon-pick' + (k === selectedIcon ? " active" : "") + '" data-icon="' + k + '">' + DEV_ICONS[k] + "<span>" + k.toUpperCase() + "</span></button>";
    }
    overlay.innerHTML =
      '<div class="f6-alias-modal">' +
      '<div class="f6-alias-title">' + escHtml(tr("Local Alias")) + ' · <code>' + escHtml(cleanMac) + '</code></div>' +
      '<div class="f6-icon-grid">' + iconBtns + '</div>' +
      '<input type="text" id="f6AliasInput" class="form-control" maxlength="40" value="' + escHtml(cur.rawName) + '" placeholder="' + escHtml(routerName || cleanMac) + '">' +
      '<div class="f6-alias-btns">' +
      '<button type="button" id="f6AliasClear" class="f6-reset-btn">' + escHtml(tr("Clear")) + '</button>' +
      '<div style="display:flex;gap:6px">' +
      '<button type="button" id="f6AliasCancel" class="f6-reset-btn">' + escHtml(tr("Cancel")) + '</button>' +
      '<button type="button" id="f6AliasSave" class="btn btn-primary btn-sm">' + escHtml(tr("OK")) + '</button>' +
      '</div></div></div>';
    document.body.appendChild(overlay);

    var picks = overlay.querySelectorAll(".f6-icon-pick");
    for (var p = 0; p < picks.length; p++) {
      picks[p].onclick = function () {
        selectedIcon = this.getAttribute("data-icon");
        for (var q = 0; q < picks.length; q++) {
          if (picks[q].getAttribute("data-icon") === selectedIcon) picks[q].classList.add("active");
          else picks[q].classList.remove("active");
        }
      };
    }
    overlay.onclick = function (ev) {
      if (ev.target === overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    };
    document.getElementById("f6AliasCancel").onclick = function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    };
    document.getElementById("f6AliasClear").onclick = function () {
      var m = loadAliases();
      delete m[cleanMac];
      saveAliases(m);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (onSaved) onSaved();
    };
    document.getElementById("f6AliasSave").onclick = function () {
      var val = (document.getElementById("f6AliasInput").value || "").trim();
      var m = loadAliases();
      m[cleanMac] = { n: val, i: selectedIcon };
      saveAliases(m);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (onSaved) onSaved();
    };
  }

  // Compact Pure-JS QR Code Generator (Versions 1..6, Byte mode, ECC Level L)
  var QR = (function () {
    var EXP = new Array(512), LOG = new Array(256);
    for (var i = 0, x = 1; i < 255; i++) {
      EXP[i] = x;
      EXP[i + 255] = x;
      LOG[x] = i;
      x = (x << 1) ^ (x & 128 ? 0x11d : 0);
    }
    function gfMul(a, b) {
      return a && b ? EXP[LOG[a] + LOG[b]] : 0;
    }
    function rsPoly(ecLen) {
      var p = [1];
      for (var i = 0; i < ecLen; i++) {
        var next = new Array(p.length + 1);
        for (var k = 0; k < next.length; k++) next[k] = 0;
        for (var j = 0; j < p.length; j++) {
          next[j] ^= p[j];
          next[j + 1] ^= gfMul(p[j], EXP[i]);
        }
        p = next;
      }
      return p;
    }
    function rsEncode(data, ecLen) {
      var gen = rsPoly(ecLen), res = data.slice();
      for (var i = 0; i < ecLen; i++) res.push(0);
      for (var i = 0; i < data.length; i++) {
        var coef = res[i];
        if (coef) {
          for (var j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], coef);
        }
      }
      return res.slice(data.length);
    }
    var SPECS = [
      [1, 19, 7, 1, []],
      [2, 34, 10, 1, [6, 18]],
      [3, 55, 15, 1, [6, 22]],
      [4, 80, 20, 1, [6, 26]],
      [5, 108, 26, 1, [6, 30]],
      [6, 136, 18, 2, [6, 34]]
    ];
    function utf8Bytes(str) {
      var bytes = [], enc = unescape(encodeURIComponent(str));
      for (var i = 0; i < enc.length; i++) bytes.push(enc.charCodeAt(i));
      return bytes;
    }
    function encode(text) {
      var raw = utf8Bytes(text), spec = null;
      for (var i = 0; i < SPECS.length; i++) {
        if (raw.length + 2 <= SPECS[i][1]) {
          spec = SPECS[i];
          break;
        }
      }
      if (!spec) spec = SPECS[SPECS.length - 1];
      var ver = spec[0], totalData = spec[1], ecPer = spec[2], blocks = spec[3], align = spec[4];
      var size = ver * 4 + 17;
      var bits = [];
      function pushBits(val, len) {
        for (var b = len - 1; b >= 0; b--) bits.push((val >> b) & 1);
      }
      pushBits(4, 4);
      pushBits(Math.min(raw.length, totalData - 2), 8);
      for (var i = 0; i < Math.min(raw.length, totalData - 2); i++) pushBits(raw[i], 8);
      pushBits(0, Math.min(4, totalData * 8 - bits.length));
      while (bits.length % 8) bits.push(0);
      var cw = [];
      for (var i = 0; i < bits.length; i += 8) {
        var b = 0;
        for (var k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
        cw.push(b);
      }
      var pad = [0xec, 0x11], pi = 0;
      while (cw.length < totalData) cw.push(pad[pi++ & 1]);

      var blockSize = Math.floor(totalData / blocks), dataBlocks = [], ecBlocks = [], off = 0;
      for (var b = 0; b < blocks; b++) {
        var db = cw.slice(off, off + blockSize);
        off += blockSize;
        dataBlocks.push(db);
        ecBlocks.push(rsEncode(db, ecPer));
      }
      var finalBytes = [];
      for (var i = 0; i < blockSize; i++) for (var b = 0; b < blocks; b++) finalBytes.push(dataBlocks[b][i]);
      for (var i = 0; i < ecPer; i++) for (var b = 0; b < blocks; b++) finalBytes.push(ecBlocks[b][i]);

      var mat = [], fixed = [];
      for (var r = 0; r < size; r++) {
        mat.push(new Array(size));
        fixed.push(new Array(size));
      }
      function setMod(r, c, v, isFix) {
        if (r < 0 || c < 0 || r >= size || c >= size) return;
        mat[r][c] = v ? 1 : 0;
        if (isFix) fixed[r][c] = 1;
      }
      function finder(r0, c0) {
        for (var dr = -1; dr <= 7; dr++) {
          for (var dc = -1; dc <= 7; dc++) {
            var r = r0 + dr, c = c0 + dc;
            if (r < 0 || c < 0 || r >= size || c >= size) continue;
            var on = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
            setMod(r, c, on, 1);
          }
        }
      }
      finder(0, 0);
      finder(size - 7, 0);
      finder(0, size - 7);
      for (var i = 0; i < align.length; i++) {
        for (var j = 0; j < align.length; j++) {
          var ar = align[i], ac = align[j];
          if (fixed[ar][ac]) continue;
          for (var dr = -2; dr <= 2; dr++) {
            for (var dc = -2; dc <= 2; dc++) {
              setMod(ar + dr, ac + dc, Math.abs(dr) === 2 || Math.abs(dc) === 2 || (!dr && !dc), 1);
            }
          }
        }
      }
      for (var i = 8; i < size - 8; i++) {
        setMod(6, i, i % 2 === 0, 1);
        setMod(i, 6, i % 2 === 0, 1);
      }
      setMod(size - 8, 8, 1, 1);
      for (var i = 0; i < 9; i++) {
        if (i !== 6) {
          fixed[8][i] = 1;
          fixed[i][8] = 1;
        }
      }
      for (var i = 0; i < 8; i++) {
        fixed[8][size - 1 - i] = 1;
        if (i < 7) fixed[size - 1 - i][8] = 1;
      }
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
            if (bitIdx < totalBits) {
              bit = (finalBytes[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            mat[r][c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
          }
        }
      }
      var fmt = 0x77c4;
      for (var i = 0; i < 15; i++) {
        var b = (fmt >> i) & 1;
        if (i < 6) mat[i][8] = b;
        else if (i < 8) mat[i + 1][8] = b;
        else mat[8][i === 8 ? 7 : 14 - i] = b;
        if (i < 8) mat[8][size - 1 - i] = b;
        else mat[size - 15 + i][8] = b;
      }
      var paths = "";
      for (var r = 0; r < size; r++) {
        for (var c = 0; c < size; c++) {
          if (mat[r][c]) paths += "M" + c + "," + r + "h1v1h-1z";
        }
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ' + (size + 4) + " " + (size + 4) + '" width="136" height="136" shape-rendering="crispEdges"><rect x="-2" y="-2" width="' + (size + 4) + '" height="' + (size + 4) + '" fill="#fff"/><path d="' + paths + '" fill="#0f172a"/></svg>';
    }
    return { svg: encode };
  })();

  function parseSpeedKbps(valId) {
    var el = document.getElementById(valId);
    if (!el) return 0;
    var num = parseFloat(el.textContent) || 0;
    var unitEl = el.parentNode ? el.parentNode.querySelector("small") : null;
    var u = unitEl ? unitEl.textContent : "";
    return u.indexOf("MB") !== -1 ? num * 1024 : num;
  }

  function formatSpeedParts(valId) {
    var el = document.getElementById(valId);
    if (!el) return { v: "0.0", u: "KB/s" };
    var num = (el.textContent || "0.0").trim();
    var unitEl = el.parentNode ? el.parentNode.querySelector("small") : null;
    var u = unitEl ? (unitEl.textContent || "KB/s").trim() : "KB/s";
    return { v: num || "0.0", u: u || "KB/s" };
  }

  function renderOrbitalMap(wanIp, lanIp, wanOk) {
    var svg = document.getElementById("f6MapSvg");
    var subEl = document.getElementById("f6MapMeta");
    if (!svg) return;
    if (subEl) subEl.textContent = "RTL8196E · " + (lanIp || "192.168.0.1");

    var w = 680, h = 224, cx = 340, cy = 134, ix = 340, iy = 34;
    var devs = cachedClients.slice(0, 6);
    var out =
      '<circle cx="' + cx + '" cy="' + cy + '" r="54" fill="none" stroke="rgba(20,184,166,0.22)" stroke-width="1"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="98" fill="none" stroke="rgba(20,184,166,0.12)" stroke-width="1"/>' +
      '<line x1="' + ix + '" y1="' + (iy + 20) + '" x2="' + cx + '" y2="' + (cy - 24) + '" stroke="' + (wanOk ? "#14b8a6" : "#94a3b8") + '" stroke-width="1.6" stroke-dasharray="4 4"/>';

    var nodeHtml = "";
    for (var i = 0; i < devs.length; i++) {
      var d = devs[i];
      var side = i % 2 === 0 ? -1 : 1;
      var row = Math.floor(i / 2);
      var ang = (side === -1 ? 155 + row * 28 : 25 - row * 28) * Math.PI / 180;
      var nx = Math.round(cx + Math.cos(ang) * 215);
      var ny = Math.round(cy - Math.sin(ang) * 74);
      var mac = String(d.qosListMac || "").toUpperCase();
      var rName = d.qosListRemark || d.qosListHostname || mac || ("Client " + (i + 1));
      var al = getAlias(mac, rName);
      var label = al.name.length > 15 ? al.name.slice(0, 14) + "…" : al.name;
      out += '<line x1="' + cx + '" y1="' + cy + '" x2="' + nx + '" y2="' + ny + '" stroke="#14b8a6" stroke-width="1.3" stroke-dasharray="4 4"/>';
      nodeHtml +=
        '<g class="f6-map-node" style="cursor:pointer">' +
        '<circle cx="' + nx + '" cy="' + ny + '" r="17" fill="rgba(20,184,166,0.12)" stroke="#14b8a6" stroke-width="1.5"/>' +
        '<circle cx="' + nx + '" cy="' + ny + '" r="4" fill="#14b8a6"/>' +
        '<text x="' + nx + '" y="' + (ny + 29) + '" text-anchor="middle" fill="currentColor" font-size="11" font-weight="600">' + escHtml(label) + "</text>" +
        '<text x="' + nx + '" y="' + (ny + 41) + '" text-anchor="middle" fill="#64748b" font-size="10" font-family="monospace">' + escHtml(d.qosListIP || "") + "</text>" +
        "</g>";
    }

    // Internet Node + Router Core Node
    out += nodeHtml +
      '<g style="cursor:pointer" id="f6NodeWan">' +
      '<circle cx="' + ix + '" cy="' + iy + '" r="19" fill="rgba(20,184,166,0.12)" stroke="' + (wanOk ? "#14b8a6" : "#f43f5e") + '" stroke-width="1.6"/>' +
      '<circle cx="' + ix + '" cy="' + iy + '" r="6" fill="none" stroke="' + (wanOk ? "#14b8a6" : "#f43f5e") + '" stroke-width="1.6"/>' +
      '<text x="' + ix + '" y="' + (iy + 32) + '" text-anchor="middle" fill="currentColor" font-size="11" font-weight="700">Internet</text>' +
      '<text x="' + ix + '" y="' + (iy + 44) + '" text-anchor="middle" fill="#64748b" font-size="10" font-family="monospace">' + escHtml(wanIp || "-") + "</text>" +
      "</g>" +
      '<g style="cursor:pointer" id="f6NodeRouter">' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="25" fill="rgba(20,184,166,0.2)" stroke="#14b8a6" stroke-width="2"/>' +
      '<rect x="' + (cx - 8) + '" y="' + (cy - 5) + '" width="16" height="10" rx="2" fill="none" stroke="#14b8a6" stroke-width="1.8"/>' +
      '<text x="' + cx + '" y="' + (cy + 40) + '" text-anchor="middle" fill="currentColor" font-size="12" font-weight="700">Tenda F6 V5</text>' +
      '<text x="' + cx + '" y="' + (cy + 53) + '" text-anchor="middle" fill="#64748b" font-size="10" font-family="monospace">' + escHtml(lanIp || "192.168.0.1") + "</text>" +
      "</g>";

    svg.innerHTML = out;
    var nWan = document.getElementById("f6NodeWan");
    if (nWan) nWan.onclick = function () { if (window.mainLogic) window.mainLogic.changeMenu("network"); };
    var nRtr = document.getElementById("f6NodeRouter");
    if (nRtr) nRtr.onclick = function () { if (window.mainLogic) window.mainLogic.changeMenu("system"); };
    var nodes = svg.querySelectorAll(".f6-map-node");
    for (var j = 0; j < nodes.length; j++) {
      nodes[j].onclick = function () { if (window.mainLogic) window.mainLogic.changeMenu("net-control"); };
    }
  }

  function fetchOnlineClients(callback) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "goform/getQos?random=" + Math.random() + "&modules=onlineList", true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4 || xhr.status !== 200) return;
      try {
        var data = JSON.parse(xhr.responseText);
        if (data && data.onlineList) {
          cachedClients = data.onlineList;
          if (callback) callback();
        }
      } catch (e) {}
    };
    xhr.send();
  }

  function buildSparkPath(arr, w, h) {
    var slice = arr.slice(-14);
    var max = 10;
    for (var i = 0; i < slice.length; i++) if (slice[i] > max) max = slice[i];
    var pts = [];
    for (var j = 0; j < slice.length; j++) {
      var x = Math.round((j / Math.max(1, slice.length - 1)) * w);
      var y = Math.round(h - (slice[j] / max) * (h - 6) - 3);
      pts.push((j === 0 ? "M" : "L") + x + "," + y);
    }
    return pts.join(" ");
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

    var w = 640, h = 132;
    var maxV = 40;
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

    var dlPath = buildCurve(dlHist);
    var ulPath = buildCurve(ulHist);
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
      '<defs><linearGradient id="f6DownGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#14b8a6" stop-opacity="0.28"/>' +
      '<stop offset="100%" stop-color="#14b8a6" stop-opacity="0"/>' +
      "</linearGradient></defs>" +
      '<line x1="0" y1="' + Math.round(h * 0.25) + '" x2="' + w + '" y2="' + Math.round(h * 0.25) + '" stroke="rgba(148,163,184,0.14)"/>' +
      '<line x1="0" y1="' + Math.round(h * 0.5) + '" x2="' + w + '" y2="' + Math.round(h * 0.5) + '" stroke="rgba(148,163,184,0.14)"/>' +
      '<line x1="0" y1="' + Math.round(h * 0.75) + '" x2="' + w + '" y2="' + Math.round(h * 0.75) + '" stroke="rgba(148,163,184,0.14)"/>' +
      '<path d="' + dlArea + '" fill="url(#f6DownGrad)"/>' +
      '<path d="' + dlPath + '" fill="none" stroke="#14b8a6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + ulPath + '" fill="none" stroke="#8b5cf6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      hoverHtml;

    // Update KPI cards from live stock status spans
    var dlP = formatSpeedParts("statusDownSpeed");
    var ulP = formatSpeedParts("statusUpSpeed");
    var kpiDl = document.getElementById("f6KpiDl");
    var kpiUl = document.getElementById("f6KpiUl");
    var kpiDev = document.getElementById("f6KpiDev");
    var kpiIp = document.getElementById("f6KpiIp");
    var kpiType = document.getElementById("f6KpiType");
    var kpiDur = document.getElementById("f6KpiDur");
    var spDl = document.getElementById("f6SparkDl");
    var spUl = document.getElementById("f6SparkUl");
    var trSum = document.getElementById("f6TrafficVals");

    if (kpiDl) kpiDl.innerHTML = escHtml(dlP.v) + ' <span class="f6-kpi-unit">' + escHtml(dlP.u) + "</span>";
    if (kpiUl) kpiUl.innerHTML = escHtml(ulP.v) + ' <span class="f6-kpi-unit">' + escHtml(ulP.u) + "</span>";
    if (spDl) spDl.innerHTML = '<path d="' + buildSparkPath(dlHist, 220, 28) + '" fill="none" stroke="#14b8a6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
    if (spUl) spUl.innerHTML = '<path d="' + buildSparkPath(ulHist, 220, 28) + '" fill="none" stroke="#8b5cf6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
    if (trSum) {
      var idx = hoverIdx >= 0 && hoverIdx < dlHist.length ? hoverIdx : dlHist.length - 1;
      trSum.textContent = "↓ " + Math.round(dlHist[idx]) + " · ↑ " + Math.round(ulHist[idx]) + " KB/s";
    }

    var devEl = document.getElementById("statusOnlineNumber");
    var devCnt = devEl && devEl.textContent.trim() ? devEl.textContent.trim() : "0";
    if (kpiDev) kpiDev.innerHTML = escHtml(devCnt) + ' <span class="f6-kpi-unit">' + escHtml(tr("Online")) + "</span>";

    var wanIpEl = document.getElementById("statusWanIP");
    var wanIp = wanIpEl && wanIpEl.textContent.trim() ? wanIpEl.textContent.trim() : "-";
    if (kpiIp) kpiIp.textContent = wanIp;

    var wanTypeEl = document.getElementById("wanType");
    var wanDurEl = document.getElementById("wanConnectTime");
    if (kpiType) kpiType.textContent = wanTypeEl && wanTypeEl.textContent.trim() ? wanTypeEl.textContent.trim() : "WAN";
    if (kpiDur) kpiDur.textContent = wanDurEl && wanDurEl.textContent.trim() ? wanDurEl.textContent.trim() : "00:00";

    var wanSt = document.getElementById("connectStatus");
    var wanMsg = document.getElementById("wan-connect-status");
    var lanIpEl = document.getElementById("lanIP");
    var lanIp = lanIpEl && lanIpEl.textContent.trim() ? lanIpEl.textContent.trim() : (window.location.hostname || "192.168.0.1");

    var isErr = wanMsg && wanMsg.className && wanMsg.className.indexOf("text-danger") !== -1;
    var isConn = wanMsg && wanMsg.className && wanMsg.className.indexOf("text-primary") !== -1;
    var msgText = wanMsg ? (wanMsg.textContent || "").trim() : "";

    var heroTitle = document.getElementById("f6HeroTitle");
    var heroSub = document.getElementById("f6HeroSub");
    var heroReason = document.getElementById("f6HeroReason");
    var heroCard = document.getElementById("f6HeroCard");
    var heroWanPill = document.getElementById("f6HeroWanPill");
    var heroDurPill = document.getElementById("f6HeroDurPill");
    var heroDevPill = document.getElementById("f6HeroDevPill");
    var ringArc = document.getElementById("f6HealthArc");
    var ringTxt = document.getElementById("f6HealthTxt");

    if (heroTitle) {
      var stTxt = wanSt ? (wanSt.textContent || "").trim() : "";
      heroTitle.textContent = isErr
        ? (stTxt || tr("Disconnected"))
        : (isBn() ? "ইন্টারনেট সংযোগ সচল আছে" : (stTxt || "Internet connection is healthy"));
    }
    if (heroSub) {
      heroSub.textContent = (isBn() ? wanIp + " · " + devCnt + "টি ডিভাইস অনলাইনে" : "Connected at " + wanIp + " · " + devCnt + " devices online");
    }
    if (heroWanPill) {
      heroWanPill.textContent = isErr ? tr("Disconnected") : (isBn() ? "WAN অনলাইন" : "WAN Online");
    }
    if (heroDurPill) {
      heroDurPill.textContent = (isBn() ? "সময়: " : "Uptime ") + (wanDurEl && wanDurEl.textContent.trim() ? wanDurEl.textContent.trim() : "-");
    }
    if (heroDevPill) {
      heroDevPill.textContent = devCnt + " " + (isBn() ? "ডিভাইস" : "devices");
    }
    if (heroReason) {
      if (msgText && (isErr || isConn)) {
        heroReason.style.display = "block";
        heroReason.className = "f6-hero-reason " + (isErr ? "err" : "warn");
        heroReason.textContent = msgText;
      } else {
        heroReason.style.display = "none";
      }
    }
    if (heroCard) {
      if (isErr) heroCard.classList.add("is-err");
      else heroCard.classList.remove("is-err");
    }
    if (ringArc && ringTxt) {
      var pct = isErr ? 45 : isConn ? 72 : 100;
      var c = 2 * Math.PI * 34;
      ringArc.setAttribute("stroke", isErr ? "#f43f5e" : isConn ? "#f59e0b" : "#14b8a6");
      ringArc.setAttribute("stroke-dashoffset", String(Math.round(c * (1 - pct / 100))));
      ringTxt.textContent = String(pct);
    }

    syncTopWanIndicator(!isErr, isConn);
    renderOrbitalMap(wanIp, lanIp, !isErr);
  }

  function syncTopWanIndicator(wanOk, isConn) {
    var topPill = document.getElementById("f6TopWanPill");
    var sbDot = document.getElementById("f6SbDot");
    var sbTitle = document.getElementById("f6SbStatusTitle");
    if (topPill) {
      topPill.className = "f6-wan-pill" + (!wanOk ? " is-err" : isConn ? " is-warn" : "");
      topPill.innerHTML =
        '<span class="f6-dot' + (!wanOk ? " err" : isConn ? " warn" : "") + '"></span>' +
        "<span>" + escHtml(!wanOk ? tr("Disconnected") : (isBn() ? "WAN সংযুক্ত" : "WAN Connected")) + "</span>";
    }
    if (sbDot) {
      sbDot.className = "f6-dot" + (!wanOk ? " err" : isConn ? " warn" : "");
    }
    if (sbTitle) {
      sbTitle.textContent = isBn() ? "রাউটার অনলাইন" : "Router Online";
    }
  }

  function syncTopBarMeta() {
    var iframe = document.getElementById("iframe");
    var act = iframe ? iframe.getAttribute("data-active") || "status" : "status";
    var titles = {
      status: [tr("Status"), isBn() ? "লাইভ ট্রাফিক, WAN স্বাস্থ্য ও সংযুক্ত ডিভাইস" : "Live telemetry, WAN health & traffic"],
      network: [tr("Internet Settings"), isBn() ? "WAN সংযোগের ধরন ও PPPoE / DHCP কনফিগার" : "Configure WAN connection & broadband"],
      wireless: [tr("Wireless Settings"), isBn() ? "Wi-Fi নাম, পাসওয়ার্ড, নিরাপত্তা ও QR" : "Wi-Fi SSID, password, channels & QR"],
      userManage: [tr("User Management"), isBn() ? "রাউটার অ্যাডমিন ও ইউজার অ্যাক্সেস" : "Manage admin accounts & access"],
      "net-control": [tr("Bandwidth Control"), isBn() ? "অনলাইন ডিভাইস, স্পিড লিমিট ও ডেটা ব্যবহার" : "Attached devices, speed caps & session usage"],
      "parental-controls": [tr("Parental Controls"), isBn() ? "ডিভাইস অনুযায়ী ইন্টারনেট সময়সূচী ও ব্লক" : "Schedule Wi-Fi & restrict URLs"],
      advanced: [tr("Advanced"), isBn() ? "MAC ফিল্টার, পোর্ট ফরওয়ার্ডিং ও স্ট্যাটিক IP" : "MAC filtering, port forwarding & DDNS"],
      ipv6: ["IPv6", isBn() ? "IPv6 ইন্টারনেট ও LAN অ্যাড্রেস সেটিংস" : "Next-generation IPv6 WAN & LAN settings"],
      system: [tr("Administration"), isBn() ? "পাসওয়ার্ড, ফার্মওয়্যার আপগ্রেড, ব্যাকআপ ও রিবুট" : "LAN IP, password, firmware & reboot"]
    };
    var info = titles[act] || [tr("Status"), "Tenda F6 V5"];
    var h1 = document.getElementById("f6PageTitle");
    var sub = document.getElementById("f6PageSub");
    if (h1) h1.textContent = info[0];
    if (sub) sub.textContent = info[1];

    // Sync Logout visibility with stock #loginout
    var stockOut = document.getElementById("loginout");
    var hasLogout = !!(stockOut && stockOut.style.display !== "none" && stockOut.className.indexOf("none") === -1);
    var sbOut = document.getElementById("f6SbLogoutBtn");
    var topOut = document.getElementById("f6TopLogoutBtn");
    if (sbOut) sbOut.style.display = hasLogout ? "inline-flex" : "none";
    if (topOut) topOut.style.display = hasLogout ? "inline-flex" : "none";
  }

  function enhanceIframe() {
    var iframe = document.getElementById("iframe");
    if (!iframe) return;

    // 1. Futuristic Status Dashboard (Hero + 4 KPI Cards + Filled Gradient Traffic Chart + Orbital Radar Map)
    if (document.getElementById("statusInternet") && !document.getElementById("f6HeroCard")) {
      var bn = isBn();
      var dashWrap = document.createElement("div");
      dashWrap.id = "f6DashWrap";

      dashWrap.innerHTML =
        // Row 1: Hero Banner
        '<section id="f6HeroCard" class="f6-hero-card">' +
        '<div style="flex:1;min-width:220px">' +
        '<div class="f6-chip"><span class="f6-dot"></span><span>' + escHtml(bn ? "নেটওয়ার্ক স্ট্যাটাস" : "Network Status") + "</span></div>" +
        '<h2 id="f6HeroTitle" class="f6-hero-title">' + escHtml(bn ? "ইন্টারনেট সংযোগ সচল আছে" : "Internet connection is healthy") + "</h2>" +
        '<p id="f6HeroSub" class="f6-hero-sub">Tenda F6 V5 · V12.02.01.74</p>' +
        '<div id="f6HeroReason" class="f6-hero-reason" style="display:none"></div>' +
        '<div class="f6-hero-pills">' +
        '<span id="f6HeroWanPill" class="f6-chip">' + escHtml(bn ? "WAN অনলাইন" : "WAN Online") + "</span>" +
        '<span id="f6HeroDurPill" class="f6-chip">00:00</span>' +
        '<span id="f6HeroDevPill" class="f6-chip">0 devices</span>' +
        "</div></div>" +
        '<div style="position:relative;width:84px;height:84px;display:flex;align-items:center;justify-content:center;flex-shrink:0">' +
        '<svg width="84" height="84" style="transform:rotate(-90deg)"><circle cx="42" cy="42" r="34" fill="none" stroke="rgba(20,184,166,0.16)" stroke-width="6.5"/>' +
        '<circle id="f6HealthArc" cx="42" cy="42" r="34" fill="none" stroke="#14b8a6" stroke-width="6.5" stroke-linecap="round" stroke-dasharray="214" stroke-dashoffset="0"/></svg>' +
        '<div style="position:absolute;text-align:center"><div id="f6HealthTxt" style="font-size:20px;font-weight:800;line-height:1">100</div>' +
        '<div style="font-size:10px;color:var(--f6-muted)">' + escHtml(bn ? "স্কোর" : "Health") + "</div></div></div>" +
        "</section>" +

        // Row 2: 4 KPI Bento Cards
        '<section class="f6-kpi-grid">' +
        '<div class="f6-kpi-card"><div class="f6-kpi-head"><span class="f6-kpi-lbl"><span class="f6-kpi-bar"></span>' + escHtml(tr("Download Speed")) + '</span><span class="f6-kpi-ico">&#8595;</span></div>' +
        '<div id="f6KpiDl" class="f6-kpi-val">0.0 <span class="f6-kpi-unit">KB/s</span></div>' +
        '<svg id="f6SparkDl" viewBox="0 0 220 28" style="width:100%;height:28px;overflow:visible"></svg></div>' +

        '<div class="f6-kpi-card"><div class="f6-kpi-head"><span class="f6-kpi-lbl"><span class="f6-kpi-bar violet"></span>' + escHtml(tr("Upload Speed")) + '</span><span class="f6-kpi-ico" style="color:var(--f6-violet)">&#8593;</span></div>' +
        '<div id="f6KpiUl" class="f6-kpi-val">0.0 <span class="f6-kpi-unit">KB/s</span></div>' +
        '<svg id="f6SparkUl" viewBox="0 0 220 28" style="width:100%;height:28px;overflow:visible"></svg></div>' +

        '<div id="f6KpiDevCard" class="f6-kpi-card clickable"><div class="f6-kpi-head"><span class="f6-kpi-lbl"><span class="f6-kpi-bar"></span>' + escHtml(tr("Online Devices")) + '</span><span class="f6-kpi-ico">' + NAV_ICONS["net-control"] + "</span></div>" +
        '<div id="f6KpiDev" class="f6-kpi-val">0 <span class="f6-kpi-unit">' + escHtml(tr("Online")) + "</span></div>" +
        '<div><div class="f6-split-bar"><div class="f6-split-fill" style="width:70%"></div></div>' +
        '<div style="font-size:11px;color:var(--f6-muted);margin-top:5px">' + escHtml(bn ? "ডিভাইস ও ব্যান্ডউইথ দেখুন →" : "Manage clients & QoS →") + "</div></div></div>" +

        '<div class="f6-kpi-card"><div class="f6-kpi-head"><span class="f6-kpi-lbl"><span class="f6-kpi-bar"></span>' + escHtml(tr("WAN IP Address")) + '</span><span class="f6-kpi-ico">' + NAV_ICONS.network + "</span></div>" +
        '<div id="f6KpiIp" class="f6-kpi-val ip">-</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px"><span id="f6KpiType" class="f6-chip">WAN</span><span id="f6KpiDur" class="f6-chip">00:00</span></div></div>' +
        "</section>" +

        // Row 3: Real-Time Traffic Gradient Area Chart
        '<section id="f6TrafficCard" class="f6-chart-card">' +
        '<div class="f6-chart-head"><span class="f6-chart-title"><span class="f6-kpi-bar"></span>' + escHtml(tr("Real-Time Traffic")) + "</span>" +
        '<div style="display:flex;align-items:center;gap:10px">' +
        '<span id="f6TrafficVals" style="font-family:var(--f6-mono);font-size:12px;color:var(--f6-muted)">↓ 0 · ↑ 0 KB/s</span>' +
        '<button type="button" id="f6LivePauseBtn" class="f6-chip" style="cursor:pointer">' + (livePaused ? "Paused" : "Live") + "</button></div></div>" +
        '<div class="f6-chart-box"><svg id="f6TrafficSvg" viewBox="0 0 640 132" style="width:100%;height:132px;display:block;cursor:crosshair"></svg></div>' +
        '<div class="f6-chart-foot"><div style="display:flex;gap:16px">' +
        '<span style="display:inline-flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:3px;background:#14b8a6;display:inline-block"></span>' + escHtml(tr("Download Speed")) + "</span>" +
        '<span style="display:inline-flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:3px;background:#8b5cf6;display:inline-block"></span>' + escHtml(tr("Upload Speed")) + "</span>" +
        '</div><span style="font-family:var(--f6-mono)">GoAhead Live</span></div>' +
        "</section>" +

        // Row 4: Live Network Map (Orbital Radar Topology)
        '<section id="f6MapCard" class="f6-map-card">' +
        '<div class="f6-chart-head"><span class="f6-chart-title"><span class="f6-kpi-bar"></span>' + escHtml(bn ? "লাইভ নেটওয়ার্ক ম্যাপ" : "Live Network Map") + "</span>" +
        '<span id="f6MapMeta" style="font-family:var(--f6-mono);font-size:11px;color:var(--f6-muted)">RTL8196E · 192.168.0.1</span></div>' +
        '<div class="f6-chart-box" style="overflow-x:auto"><svg id="f6MapSvg" viewBox="0 0 680 224" style="width:100%;min-width:520px;height:210px;display:block;color:var(--f6-text)"></svg></div>' +
        "</section>";

      iframe.insertBefore(dashWrap, iframe.firstChild);

      var kpiDevCard = document.getElementById("f6KpiDevCard");
      if (kpiDevCard) {
        kpiDevCard.onclick = function () {
          if (window.mainLogic) window.mainLogic.changeMenu("net-control");
        };
      }
      var liveBtn = document.getElementById("f6LivePauseBtn");
      if (liveBtn) {
        liveBtn.onclick = function () {
          livePaused = !livePaused;
          liveBtn.textContent = livePaused ? "Paused" : "Live";
        };
      }
      var trSvg = document.getElementById("f6TrafficSvg");
      if (trSvg) {
        trSvg.onmouseleave = function () {
          hoverIdx = -1;
          renderStatusWidgets(true);
        };
        trSvg.onmousemove = function (ev) {
          var rect = trSvg.getBoundingClientRect();
          var rel = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
          hoverIdx = Math.round(rel * Math.max(0, dlHist.length - 1));
          renderStatusWidgets(true);
        };
      }

      fetchOnlineClients(function () { renderStatusWidgets(true); });
      if (mapTimer) clearInterval(mapTimer);
      mapTimer = setInterval(function () {
        if (!document.getElementById("f6MapSvg")) {
          clearInterval(mapTimer);
          mapTimer = null;
          return;
        }
        fetchOnlineClients(function () { renderStatusWidgets(true); });
      }, 6000);

      if (statusTimer) clearInterval(statusTimer);
      setTimeout(function () { renderStatusWidgets(false); }, 350);
      statusTimer = setInterval(function () {
        if (!document.getElementById("f6TrafficSvg")) {
          clearInterval(statusTimer);
          statusTimer = null;
          return;
        }
        renderStatusWidgets(false);
      }, 1500);
    }

    // 2. Wireless Wi-Fi QR Code card
    var ssidInput = document.getElementById("wifiSSID");
    var pwdInput = document.getElementById("wifiPwd");
    if (ssidInput && pwdInput && !document.getElementById("f6WifiQrCard")) {
      var qrCard = document.createElement("div");
      qrCard.id = "f6WifiQrCard";
      qrCard.className = "f6-qr-card";
      qrCard.innerHTML =
        '<div id="f6WifiQrBox" class="f6-qr-box"></div>' +
        '<div style="flex:1;min-width:180px">' +
        '<div class="f6-chip" style="margin-bottom:6px">' + escHtml(tr("Wi-Fi QR Code")) + "</div>" +
        '<div id="f6QrSsidLabel" style="font-size:15px;font-weight:800;margin-bottom:4px"></div>' +
        '<p style="font-size:12px;color:var(--f6-muted);margin:0">' + escHtml(tr("Scan to Connect")) + "</p></div>";
      var wWrap = document.getElementById("wifiWrap");
      if (wWrap) wWrap.appendChild(qrCard);

      var refreshQr = function () {
        var box = document.getElementById("f6WifiQrBox");
        var lbl = document.getElementById("f6QrSsidLabel");
        if (!box) return;
        var s = ssidInput.value || "Tenda_F6";
        var p = pwdInput.value || "";
        var secEl = document.getElementById("wifiSecurityMode");
        var sec = secEl && secEl.value === "none" ? "nopass" : "WPA";
        var hid = document.getElementById("wifiHideSSID");
        var h = hid && hid.checked ? "true" : "false";
        var esc = function (v) { return String(v).replace(/([\\;,:"])/g, "\\$1"); };
        var payload = "WIFI:T:" + sec + ";S:" + esc(s) + ";P:" + (sec === "nopass" ? "" : esc(p)) + ";H:" + h + ";;";
        box.innerHTML = QR.svg(payload);
        if (lbl) lbl.textContent = s;
      };
      setTimeout(refreshQr, 350);
      setTimeout(refreshQr, 1100);
      ssidInput.addEventListener("input", refreshQr);
      pwdInput.addEventListener("input", refreshQr);
      var secEl = document.getElementById("wifiSecurityMode");
      if (secEl) secEl.addEventListener("change", refreshQr);
      var hidEl = document.getElementById("wifiHideSSID");
      if (hidEl) hidEl.addEventListener("change", refreshQr);
    }

    // 2b. Channel Width options display (20MHz, 40MHz, 20/40 MHz Auto)
    var bwSelect = document.getElementById("wifiBandwidth");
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
      if (window.MutationObserver) {
        new MutationObserver(syncBwLabels).observe(bwSelect, { childList: true });
      }
      var modeSel = document.getElementById("wifiMode");
      if (modeSel) {
        modeSel.addEventListener("change", function () {
          setTimeout(syncBwLabels, 20);
        });
      }
    }

    // 3. New connected device alert + Per-Device Data Usage Tracker on Bandwidth Control
    var qosList = document.getElementById("qosList");
    if (qosList) {
      var loadUsage = function () {
        try {
          return JSON.parse(localStorage.getItem(USAGE_KEY) || "{}");
        } catch (e) {
          return {};
        }
      };
      var saveUsage = function (map) {
        try {
          localStorage.setItem(USAGE_KEY, JSON.stringify(map));
        } catch (e) {}
      };
      var parseRateCell = function (cell) {
        if (!cell) return 0;
        var txt = (cell.textContent || "").replace(/[^\d.MBKBmbkb/]/g, " ");
        var m = txt.match(/(\d+(?:\.\d+)?)/);
        if (!m) return 0;
        var val = parseFloat(m[1]) || 0;
        return /MB/i.test(cell.textContent || "") ? val * 1024 : val;
      };
      var fmtSize = function (kb) {
        if (kb >= 1048576) return (kb / 1048576).toFixed(2) + " GB";
        if (kb >= 1024) return (kb / 1024).toFixed(1) + " MB";
        return Math.round(kb) + " KB";
      };
      var attachedForm = document.getElementById("attachedDevices");
      if (attachedForm && !document.getElementById("f6MacShortcut") && attachedForm.querySelector("fieldset")) {
        var macBar = document.createElement("div");
        macBar.id = "f6MacShortcut";
        macBar.className = "f6-mac-shortcut";
        macBar.innerHTML =
          '<span class="f6-chip">' + escHtml(tr("MAC Address Filter")) + ": " + escHtml(tr("Blacklist")) + " / " + escHtml(tr("Whitelist")) + "</span>" +
          '<button type="button" id="f6GoMacFilter" class="f6-reset-btn">' + escHtml(tr("Advanced")) + " &rarr;</button>";
        attachedForm.insertBefore(macBar, attachedForm.querySelector("fieldset"));
        document.getElementById("f6GoMacFilter").onclick = function () {
          if (window.mainLogic && typeof window.mainLogic.changeMenu === "function") {
            window.mainLogic.changeMenu("advanced");
          }
        };
      }
      if (attachedForm && !document.getElementById("f6UsageCard") && attachedForm.querySelector(".table-responsive")) {
        var card = document.createElement("div");
        card.id = "f6UsageCard";
        card.className = "f6-chart-card";
        card.style.marginTop = "14px";
        card.innerHTML =
          '<div class="f6-chart-head"><span>' + escHtml(tr("Data Usage (Session)")) + "</span>" +
          '<div style="display:flex;align-items:center;gap:8px">' +
          '<span id="f6UsageTotal" style="font-size:11px;font-weight:700;color:var(--f6-accent)">0 KB</span>' +
          '<button type="button" id="f6UsageReset" class="f6-reset-btn">' + escHtml(tr("Reset Usage")) + "</button></div></div>" +
          '<div id="f6UsageGrid" class="f6-usage-grid"></div>';
        attachedForm.parentNode.insertBefore(card, attachedForm.nextSibling);
        document.getElementById("f6UsageReset").onclick = function () {
          saveUsage({});
          tickUsage(true);
        };
      }
      var refreshRowAliases = function () {
        var list = document.getElementById("qosList");
        if (!list) return;
        var rows = list.querySelectorAll("tr");
        for (var i = 0; i < rows.length; i++) {
          var row = rows[i];
          var txt = row.textContent || "";
          var m = txt.match(/([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}/);
          if (!m) continue;
          var mac = m[0].toUpperCase();
          var td = row.querySelector(".qosListHostnameTd") || row.querySelector("td");
          if (!td) continue;
          var nameEl = row.querySelector(".deviceName");
          var rName = nameEl ? nameEl.textContent.trim() : mac;
          var alias = getAlias(mac, rName);
          var chip = td.querySelector(".f6-alias-chip");
          if (!chip) {
            chip = document.createElement("div");
            chip.className = "f6-alias-chip";
            td.appendChild(chip);
          }
          chip.innerHTML =
            '<span class="f6-alias-ico">' + DEV_ICONS[alias.icon] + "</span>" +
            '<span class="f6-alias-txt">' + (alias.hasCustom ? escHtml(alias.name) : escHtml(tr("Local Alias"))) + "</span>";
          chip.title = tr("Local Alias");
          chip.onclick = (function (cMac, cName) {
            return function (ev) {
              if (ev && ev.stopPropagation) ev.stopPropagation();
              openAliasEditor(cMac, cName, function () {
                refreshRowAliases();
                tickUsage(true);
              });
            };
          })(mac, rName);
        }
      };

      var tickUsage = function (skipDt) {
        var list = document.getElementById("qosList");
        if (!list) {
          if (usageTimer) {
            clearInterval(usageTimer);
            usageTimer = null;
          }
          return;
        }
        refreshRowAliases();
        var now = Date.now();
        var dt = skipDt || !lastTickAt ? 0 : Math.min(10, Math.max(0.5, (now - lastTickAt) / 1000));
        lastTickAt = now;

        var rows = list.querySelectorAll("tr");
        var usage = loadUsage();
        var known = {};
        try {
          known = JSON.parse(localStorage.getItem(KNOWN_KEY) || "{}");
        } catch (e) {}
        var hadKnown = Object.keys(known).length > 0;
        var newFound = null;

        for (var i = 0; i < rows.length; i++) {
          var row = rows[i];
          var txt = row.textContent || "";
          var m = txt.match(/([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}/);
          if (!m) continue;
          var mac = m[0].toUpperCase();
          var nameEl = row.querySelector(".deviceName");
          var name = nameEl ? nameEl.textContent.trim() : mac;
          var isLocalRow = !!row.querySelector(".native-device");
          if (hadKnown && !known[mac] && !isLocalRow) newFound = { mac: mac, name: name };
          known[mac] = 1;

          var tds = row.querySelectorAll("td");
          var dlMark = row.querySelector(".text-success");
          var ulMark = row.querySelector(".text-warning");
          var dl = parseRateCell(dlMark ? dlMark.parentNode : tds[1]);
          var ul = parseRateCell(ulMark ? ulMark.parentNode : tds[2]);
          if (!usage[mac]) usage[mac] = { n: name, rx: 0, tx: 0 };
          if (name) usage[mac].n = name;
          if (dt > 0) {
            usage[mac].rx += dl * dt;
            usage[mac].tx += ul * dt;
          }
        }

        saveUsage(usage);
        try {
          localStorage.setItem(KNOWN_KEY, JSON.stringify(known));
        } catch (e) {}
        if (newFound) {
          showUnknownMacBanner(newFound.mac, newFound.name, "");
        }

        var grid = document.getElementById("f6UsageGrid");
        var totEl = document.getElementById("f6UsageTotal");
        if (!grid) return;
        var arr = [];
        var grand = 0;
        for (var k in usage) {
          if (Object.prototype.hasOwnProperty.call(usage, k)) {
            var item = usage[k];
            var tot = (item.rx || 0) + (item.tx || 0);
            grand += tot;
            var al = getAlias(k, item.n || k);
            arr.push({ mac: k, n: al.name, icon: al.icon, rx: item.rx || 0, tx: item.tx || 0, tot: tot });
          }
        }
        arr.sort(function (a, b) { return b.tot - a.tot; });
        if (totEl) totEl.textContent = tr("Total") + ": " + fmtSize(grand);
        var outHtml = "";
        for (var j = 0; j < arr.length; j++) {
          var d = arr[j];
          var rxPct = grand > 0 ? Math.round((d.rx / grand) * 100) : 0;
          var txPct = grand > 0 ? Math.round((d.tx / grand) * 100) : 0;
          var totPct = grand > 0 ? Math.round((d.tot / grand) * 100) : 0;
          outHtml +=
            '<div class="f6-usage-row">' +
            '<div class="f6-usage-meta"><strong style="display:inline-flex;align-items:center;gap:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + DEV_ICONS[d.icon] + escHtml(d.n) + "</strong>" +
            '<span style="font-family:monospace;font-size:11px;color:var(--f6-muted);white-space:nowrap">' +
            "&darr;" + fmtSize(d.rx) + " &uarr;" + fmtSize(d.tx) + " (" + totPct + "%)</span></div>" +
            '<div class="f6-usage-bar">' +
            '<div class="f6-usage-dl" style="width:' + rxPct + '%"></div>' +
            '<div class="f6-usage-ul" style="width:' + txPct + '%"></div>' +
            "</div></div>";
        }
        grid.innerHTML = outHtml || '<div style="font-size:12px;color:var(--f6-muted)">' + escHtml(tr("No device")) + "</div>";
      };

      if (usageTimer) clearInterval(usageTimer);
      lastTickAt = 0;
      setTimeout(function () { tickUsage(true); }, 450);
      usageTimer = setInterval(function () { tickUsage(false); }, 2500);
    }
  }

  function setupLoginShell() {
    var loginWrap = document.getElementById("loginWrap");
    if (!loginWrap || document.getElementById("f6LoginTopBar")) return;

    var container = document.querySelector("#main_content > section.container");
    var form = document.querySelector('#main_content form[name="Login"]');
    var bn = isBn();

    // 1. Top Utility Bar (Tenda F6 V5 + EN|বাং + All Languages toggle + 3-icon Sun/Moon/Auto)
    if (container && form) {
      var topBar = document.createElement("header");
      topBar.id = "f6LoginTopBar";
      topBar.className = "f6-login-topbar";
      topBar.innerHTML =
        '<div class="f6-login-brand">' +
        '<div class="f6-login-rbox">' + NAV_ICONS.wireless + "</div>" +
        '<span class="f6-sb-title">Tenda F6</span>' +
        '<span class="f6-v5-tag">V5</span>' +
        "</div>" +
        '<div class="f6-login-tools">' +
        makeLangSegHtml() +
        '<button type="button" id="f6LoginMoreLang" class="f6-lang-more-btn" title="All Languages">&#127760;</button>' +
        makeThemeSwitchHtml() +
        "</div>";
      container.insertBefore(topBar, form);
      bindControls(topBar);

      var foot = document.createElement("footer");
      foot.className = "f6-login-foot";
      foot.innerHTML =
        "<span>Tenda F6 WebUI · V12.02.01.74_multi</span>" +
        "<span>" + escHtml(bn ? "লোকাল GoAhead সেশন সুরক্ষিত" : "Local GoAhead Auth Session") + "</span>";
      container.appendChild(foot);
    }

    // 2. Collapse stock country dropdown by default unless user clicks 🌐
    var langWrap = document.getElementById("loginLangWrap");
    if (langWrap) {
      langWrap.classList.add("f6-lang-collapsed");
      var moreLangBtn = document.getElementById("f6LoginMoreLang");
      if (moreLangBtn) {
        moreLangBtn.onclick = function () {
          langWrap.classList.toggle("f6-lang-collapsed");
        };
      }
    }

    // 3. Hero Orbital ShieldCheck + Gateway Strip inside #loginWrap
    var hero = document.createElement("div");
    hero.id = "f6LoginHero";
    hero.className = "f6-login-hero";
    var shieldSvg = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>';
    var gwHost = window.location.hostname || "192.168.0.1";
    hero.innerHTML =
      '<div class="f6-orbit"><span class="f6-orbit-ring1"></span><span class="f6-orbit-ring2"></span>' +
      '<div class="f6-orbit-core">' + shieldSvg + "</div></div>" +
      '<div class="f6-auth-pill"><span class="f6-dot"></span><span>' + escHtml(bn ? "গেটওয়ে সক্রিয়" : "Gateway Active") + '</span><span style="opacity:0.4">|</span><span style="color:var(--f6-accent)">/login/Auth</span></div>' +
      '<h1 class="f6-login-h1">' + escHtml(bn ? "রাউটার অ্যাডমিন কনসোল" : "Router Admin Console") + "</h1>" +
      '<p class="f6-login-sub">' + escHtml(bn ? "নেটওয়ার্ক ও ফার্মওয়্যার নিয়ন্ত্রণ করতে পাসওয়ার্ড দিন" : "Authenticate to manage your Tenda F6 gateway & Wi-Fi") + "</p>" +
      '<div class="f6-login-strip">' +
      '<div class="f6-strip-cell"><div class="f6-strip-k">' + escHtml(bn ? "গেটওয়ে IP" : "Gateway IP") + '</div><div class="f6-strip-v">' + escHtml(gwHost) + "</div></div>" +
      '<div class="f6-strip-cell"><div class="f6-strip-k">' + escHtml(bn ? "ফার্মওয়্যার" : "Firmware") + '</div><div class="f6-strip-v">V12.02.01.74</div></div>' +
      "</div>";
    loginWrap.insertBefore(hero, loginWrap.firstChild);

    // 4. Clean password label
    var pwdWrap = document.getElementById("loginPwdWrap");
    if (pwdWrap && !document.getElementById("f6PwdLbl")) {
      var lbl = document.createElement("label");
      lbl.id = "f6PwdLbl";
      lbl.className = "f6-pwd-lbl";
      lbl.setAttribute("for", "login-password");
      lbl.textContent = bn ? "অ্যাডমিন পাসওয়ার্ড" : "Admin Password";
      pwdWrap.parentNode.insertBefore(lbl, pwdWrap);
    }
  }

  function setupDashboardShell() {
    var bn = isBn();

    // If login page, mount futuristic login shell and exit
    if (document.getElementById("loginWrap")) {
      setupLoginShell();
      return;
    }

    var nav = document.getElementById("nav");
    var subMenu = document.getElementById("sub-menu");
    var mainContent = document.getElementById("main-content");
    var iframeEl = document.getElementById("iframe");
    if (!subMenu || !nav || !mainContent) return;

    // 1. Sidebar Brand Header + Grouped Sections + Lucide SVG Nav Icons
    if (!document.getElementById("f6SbBrand")) {
      var brand = document.createElement("div");
      brand.id = "f6SbBrand";
      brand.className = "f6-sb-brand";
      brand.innerHTML =
        '<span class="f6-sb-title">Tenda F6</span>' +
        '<span class="f6-v5-tag">V5</span>';
      nav.insertBefore(brand, nav.firstChild);
    }

    var groupMap = {
      status: bn ? "ওভারভিউ" : "OVERVIEW",
      network: bn ? "নেটওয়ার্ক" : "NETWORK",
      system: bn ? "সিস্টেম" : "SYSTEM"
    };
    var links = subMenu.querySelectorAll("li > a");
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var id = a.id;
      if (groupMap[id] && a.parentNode) {
        a.parentNode.setAttribute("data-group", groupMap[id]);
      }
      var ico = a.querySelector(".menu");
      if (ico && NAV_ICONS[id]) {
        ico.innerHTML = NAV_ICONS[id];
      }
      if (id === "ipv6" && !a.querySelector(".nav-des")) {
        var sp = document.createElement("span");
        sp.className = "nav-des";
        sp.textContent = "IPv6";
        var oldTxt = [];
        for (var c = 0; c < a.childNodes.length; c++) {
          if (a.childNodes[c].nodeType === 3) oldTxt.push(a.childNodes[c]);
        }
        for (var r = 0; r < oldTxt.length; r++) a.removeChild(oldTxt[r]);
        a.appendChild(sp);
      }
    }

    // 2. Sidebar Bottom Controls (EN|বাং + All Languages + Router Online card w/ Reboot & Logout)
    if (!document.getElementById("f6SbFoot")) {
      var sbFoot = document.createElement("div");
      sbFoot.id = "f6SbFoot";
      sbFoot.className = "f6-sb-foot";
      var rebSvg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>';
      var outSvg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';

      sbFoot.innerHTML =
        '<div class="f6-sb-langrow">' +
        makeLangSegHtml() +
        '<div class="f6-lang-all-wrap">' +
        '<button type="button" id="f6AllLangBtn" class="f6-lang-more-btn" title="Languages">&#127760; <span>' + escHtml(getCurLang().toUpperCase()) + "</span></button>" +
        '<div id="f6AllLangMenu" class="f6-lang-menu"></div>' +
        "</div></div>" +
        '<div class="f6-sb-online">' +
        '<span id="f6SbDot" class="f6-dot"></span>' +
        '<div class="f6-sb-online-txt">' +
        '<div id="f6SbStatusTitle" class="f6-sb-online-title">' + escHtml(bn ? "রাউটার অনলাইন" : "Router Online") + "</div>" +
        '<div class="f6-sb-online-ver">F6 V5 · V12.02.01.74</div>' +
        "</div>" +
        '<button type="button" id="f6SbRebootBtn" class="f6-ico-btn" title="' + escHtml(tr("Reboot")) + '">' + rebSvg + "</button>" +
        '<button type="button" id="f6SbLogoutBtn" class="f6-ico-btn danger" title="' + escHtml(tr("Logout")) + '">' + outSvg + "</button>" +
        "</div>";
      nav.appendChild(sbFoot);
      bindControls(sbFoot);

      var allLangBtn = document.getElementById("f6AllLangBtn");
      var allLangMenu = document.getElementById("f6AllLangMenu");
      if (allLangBtn && allLangMenu) {
        allLangBtn.onclick = function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          var srcItems = document.querySelectorAll("#selectLang .dropdown-menu li");
          var mHtml = "";
          var curL = getCurLang();
          for (var k = 0; k < srcItems.length; k++) {
            var code = srcItems[k].getAttribute("data-val") || "";
            var label = (srcItems[k].textContent || code).trim();
            mHtml += '<button type="button" class="f6-lang-opt' + (code === curL ? " active" : "") + '" data-lang="' + escHtml(code) + '">' + escHtml(label) + "</button>";
          }
          allLangMenu.innerHTML = mHtml;
          var opts = allLangMenu.querySelectorAll(".f6-lang-opt");
          for (var o = 0; o < opts.length; o++) {
            opts[o].onclick = function () {
              switchLang(this.getAttribute("data-lang"));
            };
          }
          allLangMenu.classList.toggle("open");
        };
        document.addEventListener("click", function () {
          allLangMenu.classList.remove("open");
        });
      }

      document.getElementById("f6SbRebootBtn").onclick = function () {
        if (window.mainLogic) window.mainLogic.changeMenu("system");
        setTimeout(function () {
          var rb = document.getElementById("reboot");
          if (rb && rb.scrollIntoView) rb.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 400);
      };
      document.getElementById("f6SbLogoutBtn").onclick = function () {
        var so = document.getElementById("loginout");
        if (so) so.click();
      };
    }

    // 3. Floating TopBar inside #main-content above #iframe
    if (!document.getElementById("f6TopBar")) {
      var topBar = document.createElement("header");
      topBar.id = "f6TopBar";
      topBar.className = "f6-topbar";
      var outSvgTop = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';
      topBar.innerHTML =
        '<div class="f6-topbar-left">' +
        '<div class="f6-topbar-title-row">' +
        '<span class="f6-topbar-mobtag">Tenda F6</span>' +
        '<h1 id="f6PageTitle" class="f6-topbar-h1">' + escHtml(tr("Status")) + "</h1>" +
        "</div>" +
        '<p id="f6PageSub" class="f6-topbar-sub">Tenda F6 V5</p>' +
        "</div>" +
        '<div class="f6-topbar-right">' +
        makeThemeSwitchHtml() +
        '<div id="f6TopWanPill" class="f6-wan-pill"><span class="f6-dot"></span><span>' + escHtml(bn ? "WAN সংযুক্ত" : "WAN Connected") + "</span></div>" +
        '<button type="button" id="f6TopLogoutBtn" class="f6-ico-btn danger" title="' + escHtml(tr("Logout")) + '">' + outSvgTop + "</button>" +
        "</div>";
      mainContent.insertBefore(topBar, iframeEl);
      bindControls(topBar);
      document.getElementById("f6TopLogoutBtn").onclick = function () {
        var so = document.getElementById("loginout");
        if (so) so.click();
      };
    }

    // 4. Mobile Bottom Navigation Bar + More Sheet (<= 767px)
    if (!document.getElementById("f6MobileNav")) {
      var bar = document.createElement("nav");
      bar.id = "f6MobileNav";
      bar.className = "f6-mobile-nav";
      var tabs = [
        { id: "status", label: tr("Status"), icon: NAV_ICONS.status },
        { id: "network", label: tr("Internet"), icon: NAV_ICONS.network },
        { id: "wireless", label: "Wi-Fi", icon: NAV_ICONS.wireless },
        { id: "net-control", label: "QoS", icon: NAV_ICONS["net-control"] },
        { id: "__more__", label: tr("More"), icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>' }
      ];
      var html = "";
      for (var t = 0; t < tabs.length; t++) {
        html += '<button type="button" class="f6-mob-btn" data-menu="' + tabs[t].id + '">' + tabs[t].icon + "<span>" + escHtml(tabs[t].label) + "</span></button>";
      }
      bar.innerHTML = html;
      document.body.appendChild(bar);

      var sheet = document.createElement("div");
      sheet.id = "f6MoreDrawer";
      sheet.className = "f6-more-sheet";
      var extras = [
        { id: "userManage", label: tr("User Management") },
        { id: "parental-controls", label: tr("Parental Controls") },
        { id: "advanced", label: tr("Advanced") },
        { id: "ipv6", label: "IPv6" },
        { id: "system", label: tr("Administration") }
      ];
      var sHtml = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' + makeLangSegHtml() + "</div><div class=\"f6-more-grid\">";
      for (var e = 0; e < extras.length; e++) {
        sHtml += '<button type="button" class="f6-more-item" data-menu="' + extras[e].id + '">' + escHtml(extras[e].label) + "</button>";
      }
      sHtml += "</div>";
      sheet.innerHTML = sHtml;
      document.body.appendChild(sheet);
      bindControls(sheet);

      function syncMobActive() {
        var ifr = document.getElementById("iframe");
        var act = ifr ? ifr.getAttribute("data-active") || "status" : "status";
        var mBtns = bar.querySelectorAll(".f6-mob-btn");
        var hitMain = false;
        for (var i = 0; i < mBtns.length; i++) {
          var mid = mBtns[i].getAttribute("data-menu");
          if (mid === act) {
            mBtns[i].classList.add("active");
            hitMain = true;
          } else {
            mBtns[i].classList.remove("active");
          }
        }
        var moreBtn = bar.querySelector('[data-menu="__more__"]');
        if (moreBtn) {
          if (!hitMain) moreBtn.classList.add("active");
          else moreBtn.classList.remove("active");
        }
        var items = sheet.querySelectorAll(".f6-more-item");
        for (var k = 0; k < items.length; k++) {
          var eid = items[k].getAttribute("data-menu");
          var orig = document.getElementById(eid);
          items[k].style.display = orig ? "" : "none";
          if (eid === act) items[k].classList.add("active");
          else items[k].classList.remove("active");
        }
      }

      var closestCls = function (el, cls) {
        while (el && el !== document) {
          if (el.className && (" " + el.className + " ").indexOf(" " + cls + " ") !== -1) return el;
          el = el.parentNode;
        }
        return null;
      };

      bar.addEventListener("click", function (ev) {
        var btn = closestCls(ev.target, "f6-mob-btn");
        if (!btn) return;
        var mid = btn.getAttribute("data-menu");
        if (mid === "__more__") {
          sheet.classList.toggle("open");
          syncMobActive();
          return;
        }
        sheet.classList.remove("open");
        if (window.mainLogic && typeof window.mainLogic.changeMenu === "function") {
          window.mainLogic.changeMenu(mid);
        }
      });

      sheet.addEventListener("click", function (ev) {
        var btn = closestCls(ev.target, "f6-more-item");
        if (!btn) return;
        var eid = btn.getAttribute("data-menu");
        sheet.classList.remove("open");
        if (window.mainLogic && typeof window.mainLogic.changeMenu === "function") {
          window.mainLogic.changeMenu(eid);
        }
      });

      syncTopBarMeta();
      syncMobActive();
      enhanceIframe();

      if (iframeEl && window.MutationObserver) {
        var obs = new MutationObserver(function () {
          syncTopBarMeta();
          syncMobActive();
          enhanceIframe();
        });
        obs.observe(iframeEl, { childList: true, attributes: true, attributeFilter: ["data-active"] });
      }

      var stockOutEl = document.getElementById("loginout");
      if (stockOutEl && window.MutationObserver) {
        new MutationObserver(syncTopBarMeta).observe(stockOutEl, { attributes: true, attributeFilter: ["style", "class"] });
      }

      // Lightweight background unknown-MAC watcher across all tabs
      var pollUnknownMacs = function () {
        var xhr = new XMLHttpRequest();
        xhr.open("GET", "goform/getQos?random=" + Math.random() + "&modules=onlineList,localhost", true);
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4 || xhr.status !== 200) return;
          var data = {};
          try {
            data = JSON.parse(xhr.responseText);
          } catch (e) {
            return;
          }
          var list = data.onlineList || [];
          if (!list.length) return;
          cachedClients = list;
          var localMac = data.localhost && data.localhost.localhostMAC ? String(data.localhost.localhostMAC).toUpperCase() : "";
          var known = {};
          try {
            known = JSON.parse(localStorage.getItem(KNOWN_KEY) || "{}");
          } catch (e) {}
          var hadKnown = Object.keys(known).length > 0;
          var unknownItem = null;
          for (var i = 0; i < list.length; i++) {
            var mac = String(list[i].qosListMac || "").toUpperCase();
            if (!mac) continue;
            if (hadKnown && !known[mac] && mac !== localMac) {
              unknownItem = list[i];
            }
            known[mac] = 1;
          }
          try {
            localStorage.setItem(KNOWN_KEY, JSON.stringify(known));
          } catch (e) {}
          if (unknownItem) {
            var dName = unknownItem.qosListRemark || unknownItem.qosListHostname || unknownItem.qosListMac;
            showUnknownMacBanner(unknownItem.qosListMac, dName, unknownItem.qosListIP || "");
          }
        };
        xhr.send();
      };
      if (intruderTimer) clearInterval(intruderTimer);
      setTimeout(pollUnknownMacs, 2500);
      intruderTimer = setInterval(pollUnknownMacs, 12000);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(setupDashboardShell, 15);
    });
  } else {
    setTimeout(setupDashboardShell, 15);
  }
})();
