/**
 * ============================================================================
 * FAIL 3: sw.js (Service Worker Pelancar PWA)
 * PROJEK: e-BLSNRP PKD Tangkak — Pemantauan Kelayakan BLS & NRP
 * ============================================================================
 * Fungsi Utama:
 * 1. Memenuhi syarat teknikal pemasangan PWA (Add to Home Screen) pada pelayar.
 * 2. Menyimpan (cache) aset statik halaman pelancar sahaja untuk muatan pantas.
 * 3. Memadam cache versi lama secara automatik apabila CACHE_VERSION dinaikkan.
 * 4. Mengabaikan semua permintaan luaran (termasuk Google Apps Script) supaya
 *    tiada data anggota atau token sesi disimpan di dalam cache Service Worker.
 * ============================================================================
 */

"use strict";

// Tukar nombor versi ini (contoh: v1.0.1) setiap kali anda mengemas kini fail di GitHub Pages
const CACHE_VERSION = "v1.0.1";
const STATIC_CACHE_NAME = "eblsnrp-pkd-tangkak-shell-" + CACHE_VERSION;

// Senarai fail statik tempatan (laluan relatif './' agar serasi dengan subfolder GitHub Pages)
const STATIC_SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./styles.css",
  "./app.js",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

/**
 * 1. KITARAN INSTALL
 * Menyimpan aset asas pelancar ke dalam Cache Storage secara satu per satu
 * dengan kawalan ralat supaya kegagalan satu fail sampingan tidak menggagalkan keseluruhan SW.
 */
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME).then(function (cache) {
      return Promise.all(
        STATIC_SHELL_ASSETS.map(function (assetUrl) {
          return cache.add(assetUrl).catch(function (err) {
            console.warn("[SW e-BLSNRP] Gagal menyimpan aset awal:", assetUrl, err);
          });
        })
      );
    }).then(function () {
      // Aktifkan Service Worker baharu dengan segera tanpa menunggu tab lama ditutup
      return self.skipWaiting();
    })
  );
});

/**
 * 2. KITARAN ACTIVATE
 * Membersihkan cache daripada versi terdahulu bagi mengelakkan konflik fail lama.
 */
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (cacheNames) {
      return Promise.all(
        cacheNames.map(function (name) {
          if (name.indexOf("eblsnrp-pkd-tangkak-shell-") === 0 && name !== STATIC_CACHE_NAME) {
            console.info("[SW e-BLSNRP] Memadam cache versi lama:", name);
            return caches.delete(name);
          }
          return Promise.resolve();
        })
      );
    }).then(function () {
      // Ambil alih kawalan halaman aktif serta-merta
      return self.clients.claim();
    })
  );
});

/**
 * 3. KITARAN FETCH
 * Mengawal strategi pemuatan aset untuk permintaan GET pada domain yang sama sahaja.
 */
self.addEventListener("fetch", function (event) {
  const request = event.request;

  // Hanya kendalikan permintaan GET
  if (request.method !== "GET") {
    return;
  }

  let requestUrl;
  try {
    requestUrl = new URL(request.url);
  } catch (err) {
    return;
  }

  // KESELAMATAN: Jangan pintas atau simpan sebarang permintaan ke domain luar
  // (seperti script.google.com, googleusercontent.com, atau CDN pihak ketiga)
  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  // Strategi A: Navigasi Halaman HTML -> Network-First (utamakan versi terkini di pelayan)
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(function (networkResponse) {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(STATIC_CACHE_NAME).then(function (cache) {
              cache.put("./index.html", responseClone);
            });
          }
          return networkResponse;
        })
        .catch(function () {
          // Jika peranti tiada sambungan internet, paparkan kerangka index.html daripada cache
          return caches.match("./index.html");
        })
    );
    return;
  }

  // Strategi B: Aset Statik Tempatan (CSS, JS, Ikon, Manifest) -> Stale-While-Revalidate
  event.respondWith(
    caches.match(request).then(function (cachedResponse) {
      const networkFetch = fetch(request)
        .then(function (networkResponse) {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === "basic") {
            const responseClone = networkResponse.clone();
            caches.open(STATIC_CACHE_NAME).then(function (cache) {
              cache.put(request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(function () {
          // Abaikan ralat rangkaian latar belakang jika salinan cache sudah tersedia
          return cachedResponse;
        });

      return cachedResponse || networkFetch;
    })
  );
});

/**
 * 4. PENGENDALI MESEJ KEMAS KINI
 * Membolehkan app.js meminta Service Worker baharu mengambil alih secara terus.
 */
self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
