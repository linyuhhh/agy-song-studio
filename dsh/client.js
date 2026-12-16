window.__ModuleLoader__.load({
  id: "agy-song-studio",
  factory: function () {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    var BINDING_NAME = "__agySongStudioDshInvoke";
    var name = "agy-song-studio";
    var inject = [];

    function tagDshComposer() {
      var prev = document.querySelectorAll('[data-agy-song-composer="1"]');
      var best = null;
      var editors = document.querySelectorAll('[contenteditable="true"], textarea');
      for (var i = 0; i < editors.length; i++) {
        var ed = editors[i];
        var card = ed.closest('[class*="_card"]');
        if (!card) continue;
        var rect = card.getBoundingClientRect();
        if (rect.width >= 260 && rect.height >= 40) {
          best = card;
          break;
        }
      }
      for (var j = 0; j < prev.length; j++) {
        if (prev[j] !== best) prev[j].removeAttribute("data-agy-song-composer");
      }
      if (best && best.getAttribute("data-agy-song-composer") !== "1") {
        best.setAttribute("data-agy-song-composer", "1");
      }
    }

    function loadRuntimeScript() {
      if (window.__agySongStudioDshBundle) {
        return Promise.resolve(window.__agySongStudioDshBundle);
      }
      return new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src = "/song-studio/api/runtime.js?t=" + Date.now();
        s.async = true;
        s.onload = function () {
          s.remove();
          if (window.__agySongStudioDshBundle) resolve(window.__agySongStudioDshBundle);
          else reject(new Error("Song Studio bundle missing"));
        };
        s.onerror = function () {
          s.remove();
          reject(new Error("Failed to load Song Studio runtime"));
        };
        document.head.appendChild(s);
      });
    }

    function apply(ctx) {
      var disposed = false;
      var observer = null;
      var tagTimer = null;
      var lastLoadedScrollId = "";

      document.documentElement.dataset.agySongHost = "dsh";
      tagDshComposer();

      var scheduleTag = function () {
        if (disposed || tagTimer) return;
        tagTimer = setTimeout(function () {
          tagTimer = null;
          if (!disposed) tagDshComposer();
        }, 120);
      };

      observer = new MutationObserver(scheduleTag);
      if (document.body) observer.observe(document.body, { childList: true, subtree: true });

      window[BINDING_NAME] = function (rawPayload) {
        if (disposed) return;
        var payload = null;
        try { payload = JSON.parse(rawPayload); } catch (_) { return; }
        fetch("/song-studio/api/invoke", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        })
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (disposed || !data) return;
            var rt = window.__agySongStudioRuntime;
            if (!rt) return;
            if (data.catalog && typeof rt.setScrollCatalog === "function") {
              rt.setScrollCatalog(data.catalog);
            }
            if (data.activeScrollId && data.activeScrollId !== lastLoadedScrollId && typeof rt.setActiveScroll === "function") {
              lastLoadedScrollId = data.activeScrollId;
              rt.setActiveScroll(data.activeScrollId, data.activeScrollUri || "");
            } else if (payload && payload.action === "uploadWallpaper" && typeof rt.setActiveScroll === "function") {
              lastLoadedScrollId = data.activeScrollId || "";
              rt.setActiveScroll(lastLoadedScrollId, data.activeScrollUri || "");
            }
            if (data.settings && typeof rt.updateSettings === "function") {
              rt.updateSettings(data.settings, data.revMeta || {});
            }
            if (data.message && typeof rt.notify === "function") {
              rt.notify(data.message, Boolean(data.isError));
            }
          })
          .catch(function () {});
      };

      Promise.all([
        loadRuntimeScript(),
        fetch("/song-studio/api/bootstrap").then(function (r) { return r.json(); }),
      ])
        .then(function (results) {
          if (disposed) return;
          var bundle = results[0];
          var boot = results[1];
          if (!bundle || !boot || typeof bundle.install !== "function") return;
          tagDshComposer();

          var res = bundle.install(
            Number(boot.owner) || Date.now(),
            String(boot.hash || "dsh"),
            BINDING_NAME,
            boot.settings,
            boot.themes,
            boot.dynasties,
            boot.fonts,
            boot.scrolls,
            boot.scenes,
            bundle.createBloom
          );
          if (!res) return;

          var rt = window.__agySongStudioRuntime;
          if (!rt) return;
          if (boot.catalog) rt.setScrollCatalog(boot.catalog);
          if (boot.activeScrollId) {
            lastLoadedScrollId = boot.activeScrollId;
            rt.setActiveScroll(boot.activeScrollId, boot.activeScrollUri || "");
          }
          if (boot.introScrollUri) rt.setIntroScroll(boot.introScrollUri);

          fetch("/song-studio/api/thumbs")
            .then(function (r) { return r.json(); })
            .then(function (thumbs) {
              if (!disposed && window.__agySongStudioRuntime) {
                window.__agySongStudioRuntime.setScrollThumbnails(thumbs);
              }
            })
            .catch(function () {});

          fetch("/song-studio/api/bloom-assets")
            .then(function (r) { return r.json(); })
            .then(function (assets) {
              if (!disposed && window.__agySongStudioRuntime) {
                window.__agySongStudioRuntime.setSongBloomAssets(assets);
              }
            })
            .catch(function () {});
        })
        .catch(function (err) {
          try { console.warn("[agy-song-studio] DSH bootstrap failed:", err); } catch (_) {}
        });

      var cleanup = function () {
        disposed = true;
        if (tagTimer) { clearTimeout(tagTimer); tagTimer = null; }
        if (observer) { observer.disconnect(); observer = null; }
        try { window.__agySongStudioRuntime && window.__agySongStudioRuntime.dispose && window.__agySongStudioRuntime.dispose(); } catch (_) {}
        try { delete window[BINDING_NAME]; } catch (_) {}
        var tagged = document.querySelectorAll('[data-agy-song-composer="1"]');
        for (var i = 0; i < tagged.length; i++) tagged[i].removeAttribute("data-agy-song-composer");
        delete document.documentElement.dataset.agySongHost;
      };

      if (ctx && typeof ctx.effect === "function") {
        ctx.effect(function () { return cleanup; }, "agy-song-studio: client lifecycle");
      } else if (ctx && typeof ctx.on === "function") {
        ctx.on("dispose", cleanup);
      }
    }

    exports.name = name;
    exports.inject = inject;
    exports.apply = apply;
    return module.exports;
  },
});
