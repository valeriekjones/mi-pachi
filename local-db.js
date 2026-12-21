// Offline version of Mi año en Perú: everything is saved on this phone (localStorage), no Claude needed.
(function () {
  const KEY = "mi-ano-peru-db-v1";
  let store = null;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { alert("Couldn't save on this phone. Download a backup from How to play."); } };
  const subs = {};
  const snap = col => ({ docs: Object.entries(store[col] || {}).map(([id, d]) => ({ id, data: () => ({ ...d }) })) });
  const fire = col => setTimeout(() => (subs[col] || []).forEach(fn => fn(snap(col))), 0);
  const split = p => { const i = p.lastIndexOf("/"); return [p.slice(0, i), p.slice(i + 1)]; };
  const db = {
    collection: col => ({ onSnapshot: (fn) => { (subs[col] = subs[col] || []).push(fn); setTimeout(() => fn(snap(col)), 0); return () => {}; } }),
    doc: path => { const [col, id] = split(path); return {
      set: async o => { store[col] = store[col] || {}; store[col][id] = JSON.parse(JSON.stringify(o)); save(); fire(col); },
      update: async o => { store[col] = store[col] || {}; store[col][id] = { ...(store[col][id] || {}), ...JSON.parse(JSON.stringify(o)) }; save(); fire(col); },
      delete: async () => { if (store[col]) delete store[col][id]; save(); fire(col); },
      get: async () => { const d = (store[col] || {})[id]; return { exists: !!d, data: () => d ? { ...d } : undefined }; },
    }; },
  };
  const ready = (async () => {
    store = load();
    if (!store) { try { store = await (await fetch("seed.json")).json(); } catch (e) { store = {}; } save(); }
  })();
  window.claude = { use: async name => { await ready; return name === "db" ? db : null; } };
  window.PeruBackup = {
    download() {
      const blob = new Blob([JSON.stringify(store, null, 1)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "mi-ano-peru-backup-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove();
    },
    restore(file) {
      const r = new FileReader();
      r.onload = () => { try { const o = JSON.parse(r.result); if (!o || typeof o !== "object" || !o.steps) throw 0; store = o; save(); location.reload(); } catch (e) { alert("That file isn't a Mi año en Perú backup."); } };
      r.readAsText(file);
    },
  };
  // First launch with no goals yet: a banner to load the goals file (kept off the public site on purpose).
  addEventListener("DOMContentLoaded", async () => { await ready; if (Object.keys(store.steps || {}).length) return;
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;left:12px;right:12px;bottom:16px;z-index:80;background:#FFB400;color:#2B1B3D;border-radius:20px;padding:14px 16px;font:700 16px Nunito,system-ui,sans-serif;box-shadow:0 6px 0 rgba(0,0,0,.3)";
    d.innerHTML = '🦙 ¡Hola! Load your goals file to start (mi-ano-peru-my-goals.json, or any backup).<label style="display:block;margin-top:10px;background:#2B1B3D;color:#fff;border-radius:14px;padding:12px;text-align:center;cursor:pointer">Choose file<input type="file" accept="application/json,.json" style="display:none"></label>';
    d.querySelector("input").onchange = e => e.target.files[0] && window.PeruBackup.restore(e.target.files[0]);
    document.body.appendChild(d);
  });
  if ("serviceWorker" in navigator) {
    addEventListener("load", () => navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => r.update()).catch(() => {}));
    let reloaded = false; navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded) { reloaded = true; location.reload(); } });
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); });
  }
})();
