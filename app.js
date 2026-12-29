/**
 * ============================================================================
 * FAIL 5: app.js (Logik Utama SPA Pelancar PWA)
 * PROJEK: e-BLSNRP PKD Tangkak — Pemantauan Kelayakan BLS & NRP
 * ============================================================================
 * Stack  : Vanilla JavaScript + Bootstrap 5 + SweetAlert2
 * Nota   : Fail statik awam (GitHub Pages). Jangan simpan sebarang No. KP,
 *          kata laluan staf, token sesi, atau SHEET_URL pangkalan data di sini.
 * ============================================================================
 */

"use strict";

/* ==========================================================================
   1. KONFIGURASI UTAMA PELANCAR (TAMPAL URL /exec ANDA DI SINI NANTI)
   ========================================================================== */
const LAUNCHER_CONFIG = Object.freeze({
  // Gantikan teks PAUTAN_WEBAPP_EXEC di bawah dengan URL penuh .../exec WebApp GAS anda
  WEBAPP_EXEC_URL: "https://script.google.com/macros/s/AKfycbwU3awQHwY7rWkbA6eBz74W5nfo2we28VH6twzCZtoiWMA6mqU5iLq8f5Cb_AzUMHli/exec",

  // Pautan Portal Lobi Rasmi Google Sites (moh.gov.my)
  OFFICIAL_PORTAL_URL: "https://sites.google.com/moh.gov.my/blspkdtangkak/bls-pkd-tangkak",

  APP_NAME: "e-BLSNRP PKD Tangkak",
  ORGANIZATION: "Pejabat Kesihatan Daerah Tangkak",
  VALIDITY_YEARS: 2,
  NEAR_EXPIRY_MONTHS: 6,
  TARGET_YEAR: 2027,
  VERSION: "1.0.0"
});

/* ==========================================================================
   2. DATA RUJUKAN AWAM 6 KLINIK KESIHATAN DAERAH TANGKAK
   ========================================================================== */
const FACILITIES_DIRECTORY = Object.freeze([
  {
    id: "FAC-01",
    code: "KK-PYM",
    name: "KK Payamas",
    zone: "Zon Tangkak",
    kdScope: "Termasuk Klinik Desa di bawah seliaan KK Payamas",
    policy: "Sah 2 Tahun (Amaran Awal 6 Bulan)",
    status: "Aktif"
  },
  {
    id: "FAC-02",
    code: "KK-SM",
    name: "KK Sungai Mati",
    zone: "Zon Sungai Mati",
    kdScope: "Termasuk Klinik Desa di bawah seliaan KK Sungai Mati",
    policy: "Sah 2 Tahun (Amaran Awal 6 Bulan)",
    status: "Aktif"
  },
  {
    id: "FAC-03",
    code: "KK-BG",
    name: "KK Bukit Gambir",
    zone: "Zon Bukit Gambir",
    kdScope: "Termasuk Klinik Desa di bawah seliaan KK Bukit Gambir",
    policy: "Sah 2 Tahun (Amaran Awal 6 Bulan)",
    status: "Aktif"
  },
  {
    id: "FAC-04",
    code: "KK-SGL",
    name: "KK Sagil",
    zone: "Zon Sagil",
    kdScope: "Termasuk Klinik Desa di bawah seliaan KK Sagil",
    policy: "Sah 2 Tahun (Amaran Awal 6 Bulan)",
    status: "Aktif"
  },
  {
    id: "FAC-05",
    code: "KK-GRK",
    name: "KK Gersik",
    zone: "Zon Gersik",
    kdScope: "Termasuk Klinik Desa di bawah seliaan KK Gersik",
    policy: "Sah 2 Tahun (Amaran Awal 6 Bulan)",
    status: "Aktif"
  },
  {
    id: "FAC-06",
    code: "KK-BS",
    name: "KK Bukit Serampang",
    zone: "Zon Bukit Serampang",
    kdScope: "Termasuk Klinik Desa di bawah seliaan KK Bukit Serampang",
    policy: "Sah 2 Tahun (Amaran Awal 6 Bulan)",
    status: "Aktif"
  }
]);

/* ==========================================================================
   3. STATE PENGURUSAN ANTARAMUKA (SPA STATE)
   ========================================================================== */
const UI_STATE = {
  activeSection: "section-dashboard",
  deferredInstallPrompt: null,
  isInstalledStandalone: false,
  wizardStep: 1,
  wizardMaxStep: 3,
  wizardComputed: null,
  table: {
    searchQuery: "",
    zoneFilter: "ALL",
    sortField: "id",
    sortAsc: true,
    currentPage: 1,
    pageSize: 5
  }
};

/* ==========================================================================
   4. INISIALISASI APLIKASI APABILA DOM SEDIA
   ========================================================================== */
document.addEventListener("DOMContentLoaded", function () {
  try {
    populateWizardDropdowns();
    bindNavigationEvents();
    bindTableEvents();
    bindWizardEvents();
    bindNetworkEvents();
    initPwaInstallManager();
    registerServiceWorker();
    renderFacilitiesTable();
    updateWizardUI();
    hideLoading();
  } catch (err) {
    console.error("[e-BLSNRP Init Error]:", err);
    hideLoading();
  }
});

/**
 * Pastikan Loading Overlay ditutup semula jika pengguna menekan butang 'Back'
 * selepas berpindah ke halaman WebApp /exec pada pelayar mudah alih.
 */
window.addEventListener("pageshow", function () {
  hideLoading();
});

/* ==========================================================================
   5. UTILITI KESELAMATAN, SANITASI, LOADING & SWEETALERT2
   ========================================================================== */

/**
 * Melindungi paparan HTML daripada suntikan skrip (XSS)
 */
function escapeHtml(rawValue) {
  if (rawValue === null || rawValue === undefined) return "";
  return String(rawValue)
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, """)
    .replace(/'/g, "'");
}

/**
 * Membersihkan input teks pengguna pada borang
 */
function sanitizeText(inputValue) {
  if (inputValue === null || inputValue === undefined) return "";
  return String(inputValue).replace(/<[^>]*>?/gm, "").trim();
}

/**
 * Memaparkan Loading Overlay (z-index: 10000)
 */
function showLoading(message) {
  const overlay = document.getElementById("loading-overlay");
  const msgEl = document.getElementById("loading-message");
  if (msgEl) {
    msgEl.textContent = message || "Sedang memproses...";
  }
  if (overlay) {
    overlay.classList.remove("d-none");
  }
}

/**
 * Menyembunyikan Loading Overlay
 */
function hideLoading() {
  const overlay = document.getElementById("loading-overlay");
  if (overlay) {
    overlay.classList.add("d-none");
  }
}

/**
 * Dialog maklum balas seragam menggunakan SweetAlert2 (menggantikan alert())
 */
function showAlert(iconType, titleText, bodyHtml) {
  if (typeof Swal === "undefined") return;
  Swal.fire({
    icon: iconType || "info",
    title: titleText || "Makluman",
    html: bodyHtml || "",
    confirmButtonText: "Faham",
    confirmButtonColor: "#3b82f6"
  });
}

/**
 * Notifikasi Toast ringkas di penjuru atas kanan menggunakan SweetAlert2
 */
function showToast(iconType, titleText) {
  if (typeof Swal === "undefined") return;
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: iconType || "success",
    title: titleText || "Berjaya",
    showConfirmButton: false,
    timer: 2400,
    timerProgressBar: true
  });
}

/* ==========================================================================
   6. KAWALAN NAVIGASI SPA & SIDEBAR RESPONSIF (DESKTOP / TABLET / MOBILE)
   ========================================================================== */

function bindNavigationEvents() {
  // Pautan navigasi pada Sidebar Desktop/Tablet & Offcanvas Mobile
  const navLinks = document.querySelectorAll(".js-nav-link");
  navLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      const targetSection = link.getAttribute("data-section");
      if (targetSection) {
        navigateSection(targetSection);
      }
    });
  });

  // Butang toggle Sidebar pada Desktop & Tablet
  const btnSidebarToggle = document.getElementById("btn-toggle-sidebar");
  if (btnSidebarToggle) {
    btnSidebarToggle.addEventListener("click", toggleResponsiveSidebar);
  }
}

/**
 * Menukar seksyen kandungan utama secara SPA tanpa reload halaman
 */
function navigateSection(sectionId) {
  const allSections = document.querySelectorAll(".spa-section");
  const targetEl = document.getElementById(sectionId);
  if (!targetEl) return;

  allSections.forEach(function (sec) {
    sec.classList.add("d-none");
  });
  targetEl.classList.remove("d-none");
  UI_STATE.activeSection = sectionId;

  // Kemas kini status aktif pada semua menu Sidebar & Offcanvas
  const navLinks = document.querySelectorAll(".js-nav-link");
  navLinks.forEach(function (link) {
    const isMatch = link.getAttribute("data-section") === sectionId;
    link.classList.toggle("active", isMatch);
  });

  // Tutup Offcanvas Mobile secara automatik selepas item menu dipilih
  const mobileOffcanvasEl = document.getElementById("mobileSidebar");
  if (mobileOffcanvasEl && typeof bootstrap !== "undefined") {
    const instance = bootstrap.Offcanvas.getInstance(mobileOffcanvasEl);
    if (instance) {
      instance.hide();
    }
  }

  // Tutup Sidebar pengembangan sementara pada mod Tablet
  document.body.classList.remove("tablet-sidebar-expanded");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/**
 * Mengawal pengembangan/pengecilan Sidebar mengikut saiz skrin peranti
 */
function toggleResponsiveSidebar() {
  const viewportWidth = window.innerWidth;
  if (viewportWidth >= 992) {
    document.body.classList.toggle("sidebar-collapsed");
  } else if (viewportWidth >= 768) {
    document.body.classList.toggle("tablet-sidebar-expanded");
  }
}

/* ==========================================================================
   7. PELANCAR UTAMA KE WEBAPP GOOGLE APPS SCRIPT (/exec) & PORTAL RASMI
   ========================================================================== */

/**
 * Menyemak konfigurasi URL /exec dan status internet sebelum membuka sistem utama
 */
function launchMainWebApp(openNewTab) {
  try {
    if (!navigator.onLine) {
      showAlert(
        "warning",
        "Tiada Sambungan Internet",
        "Sistem pangkalan data <strong>e-BLSNRP PKD Tangkak</strong> memerlukan sambungan internet aktif untuk log masuk dan memuat naik sijil."
      );
      return;
    }

    const targetUrl = String(LAUNCHER_CONFIG.WEBAPP_EXEC_URL || "").trim();
    const isPlaceholder =
      !targetUrl ||
      targetUrl === "PAUTAN_WEBAPP_EXEC" ||
      targetUrl.indexOf("https://script.google.com/macros/s/") !== 0;

    if (isPlaceholder) {
      showAlert(
        "warning",
        "Pautan WebApp (/exec) Belum Ditetapkan",
        "Sila buka fail <code>app.js</code> dan gantikan nilai <code>PAUTAN_WEBAPP_EXEC</code> pada pemalar <code>LAUNCHER_CONFIG.WEBAPP_EXEC_URL</code> dengan URL penuh <strong>/exec</strong> Google Apps Script anda."
      );
      return;
    }

    // Jika dibuka dalam tab baharu pada Desktop
    if (openNewTab && !UI_STATE.isInstalledStandalone) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
      showToast("success", "Sistem e-BLSNRP dibuka pada tab baharu");
      return;
    }

    // Navigasi skrin penuh yang lancar (sesuai untuk PWA pada telefon pintar)
    showLoading("Menghubungkan ke Sistem e-BLSNRP PKD Tangkak...");
    setTimeout(function () {
      window.location.href = targetUrl;
    }, 280);
  } catch (err) {
    hideLoading();
    console.error("[launchMainWebApp Error]:", err);
    showAlert("error", "Gagal Melancarkan Sistem", escapeHtml(err.message));
  }
}

/**
 * Membuka Portal Lobi Rasmi Google Sites (moh.gov.my)
 */
function openOfficialPortal() {
  if (!navigator.onLine) {
    showAlert("warning", "Tiada Sambungan Internet", "Sila aktifkan capaian internet terlebih dahulu.");
    return;
  }
  window.open(LAUNCHER_CONFIG.OFFICIAL_PORTAL_URL, "_blank", "noopener,noreferrer");
}

/* ==========================================================================
   8. PENGURUS PEMASANGAN PWA (ANDROID, DESKTOP & SAFARI IPHONE) + SW
   ========================================================================== */

function detectStandaloneMode() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function isIosDevice() {
  const ua = window.navigator.userAgent || "";
  const isAppleMobile = /iPhone|iPad|iPod/i.test(ua);
  const isIpadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return isAppleMobile || isIpadOs;
}

function initPwaInstallManager() {
  UI_STATE.isInstalledStandalone = detectStandaloneMode();
  updatePwaInstallButtons();

  // Tangkap acara pemasangan asli pada Android Chrome / Microsoft Edge / Desktop Chrome
  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    UI_STATE.deferredInstallPrompt = event;
    updatePwaInstallButtons();
  });

  // Kesan apabila aplikasi selesai dipasang ke skrin utama
  window.addEventListener("appinstalled", function () {
    UI_STATE.deferredInstallPrompt = null;
    UI_STATE.isInstalledStandalone = true;
    updatePwaInstallButtons();
    showAlert(
      "success",
      "Aplikasi Berjaya Dipasang!",
      "Ikon <strong>e-BLSNRP</strong> kini tersedia pada skrin utama peranti anda."
    );
  });
}

function updatePwaInstallButtons() {
  const statusEl = document.getElementById("pwa-status-text");
  const btnTopbarInstall = document.getElementById("btn-topbar-install");

  if (UI_STATE.isInstalledStandalone) {
    if (statusEl) {
      statusEl.innerHTML = '<i class="bi bi-patch-check-fill text-success me-1"></i>Mod Aplikasi Dipasang (Standalone Aktif)';
    }
    if (btnTopbarInstall) {
      btnTopbarInstall.classList.add("d-none");
    }
    return;
  }

  if (btnTopbarInstall) {
    btnTopbarInstall.classList.remove("d-none");
  }

  if (statusEl) {
    if (UI_STATE.deferredInstallPrompt) {
      statusEl.innerHTML = '<i class="bi bi-download text-info me-1"></i>Sedia dipasang terus ke skrin utama peranti ini';
    } else if (isIosDevice()) {
      statusEl.innerHTML = '<i class="bi bi-apple text-light me-1"></i>Peranti iOS dikesan — guna menu Share > Add to Home Screen';
    } else {
      statusEl.innerHTML = '<i class="bi bi-phone text-light me-1"></i>Menyokong pemasangan pantas pada Android, iPhone & Komputer';
    }
  }
}

/**
 * Mencetuskan pemasangan PWA secara automatik (Android/Chrome) atau memaparkan
 * panduan khusus mengikut peranti menggunakan SweetAlert2.
 */
function triggerPwaInstall() {
  if (UI_STATE.isInstalledStandalone) {
    showAlert(
      "success",
      "Sudah Dipasang",
      "Anda sedang menggunakan pelancar <strong>e-BLSNRP PKD Tangkak</strong> dalam mod aplikasi penuh."
    );
    return;
  }

  // Jika pelayar menyediakan prompt pemasangan asli (Android / Chrome / Edge)
  if (UI_STATE.deferredInstallPrompt) {
    const promptEvent = UI_STATE.deferredInstallPrompt;
    promptEvent.prompt();
    promptEvent.userChoice
      .then(function (choiceResult) {
        if (choiceResult.outcome === "accepted") {
          showToast("success", "Memasang ikon e-BLSNRP...");
        }
        UI_STATE.deferredInstallPrompt = null;
        updatePwaInstallButtons();
      })
      .catch(function (err) {
        console.warn("[PWA Prompt Error]:", err);
      });
    return;
  }

  // Jika pengguna membuka daripada iPhone / iPad (Safari)
  if (isIosDevice()) {
    showIosInstallGuide();
    return;
  }

  // Panduan umum bagi pelayar lain
  showAlert(
    "info",
    "Cara Pasang ke Skrin Utama",
    '<div class="text-start small">' +
      '<p class="mb-2">Untuk memasang ikon <strong>e-BLSNRP</strong> pada peranti ini:</p>' +
      '<ol class="mb-0 ps-3">' +
        '<li class="mb-1">Klik ikon menu pelayar <strong>(⋮)</strong> di penjuru kanan atas Google Chrome atau Microsoft Edge.</li>' +
        '<li class="mb-1">Pilih <strong>"Install app"</strong> atau <strong>"Add to Home screen"</strong>.</li>' +
        '<li>Sahkan dengan menekan butang <strong>Install / Pasang</strong>.</li>' +
      "</ol>" +
    "</div>"
  );
}

/**
 * Panduan visual langkah demi langkah khas untuk pengguna iPhone / iPad (Safari)
 */
function showIosInstallGuide() {
  showAlert(
    "info",
    "Pemasangan di iPhone / iPad",
    '<div class="text-start small">' +
      '<p class="mb-2">Pelayar Safari iOS menggunakan langkah manual yang sangat mudah:</p>' +
      '<ol class="mb-2 ps-3">' +
        '<li class="mb-2">Pastikan halaman ini dibuka menggunakan pelayar <strong>Safari</strong>.</li>' +
        '<li class="mb-2">Tekan butang <strong>Share / Kongsi</strong> <i class="bi bi-box-arrow-up text-primary fw-bold"></i> di bar bawah (atau atas) skrin.</li>' +
        '<li class="mb-2">Tatal ke bawah dan pilih <strong>"Add to Home Screen"</strong> <i class="bi bi-plus-square text-primary"></i>.</li>' +
        '<li>Tekan <strong>"Add"</strong> di penjuru kanan atas. Ikon <strong>e-BLSNRP</strong> akan muncul pada skrin utama anda!</li>' +
      "</ol>" +
    "</div>"
  );
}

/**
 * Pendaftaran Service Worker (sw.js) untuk membolehkan pemasangan PWA
 */
function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  window.addEventListener("load", function () {
    navigator.serviceWorker
      .register("./sw.js")
      .then(function (registration) {
        // Kesan sekiranya terdapat kemas kini versi baharu sw.js
        registration.addEventListener("updatefound", function () {
          const newWorker = registration.installing;
          if (!newWorker) return;

          newWorker.addEventListener("statechange", function () {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              newWorker.postMessage({ type: "SKIP_WAITING" });
              showToast("info", "Versi baharu pelancar telah dikemas kini");
            }
          });
        });
      })
      .catch(function (err) {
        console.warn("[SW Registration Warning]:", err);
      });
  });
}

/**
 * Memantau perubahan status talian internet secara langsung
 */
function bindNetworkEvents() {
  updateNetworkBadge();
  window.addEventListener("online", function () {
    updateNetworkBadge();
    showToast("success", "Sambungan internet aktif semula");
  });
  window.addEventListener("offline", function () {
    updateNetworkBadge();
    showToast("warning", "Peranti kini berada dalam mod luar talian");
  });
}

function updateNetworkBadge() {
  const badge = document.getElementById("network-status-badge");
  if (!badge) return;

  if (navigator.onLine) {
    badge.className = "badge rounded-pill text-bg-success d-none d-sm-inline-flex align-items-center gap-1";
    badge.innerHTML = '<i class="bi bi-wifi"></i><span>Dalam Talian</span>';
  } else {
    badge.className = "badge rounded-pill text-bg-danger d-inline-flex align-items-center gap-1";
    badge.innerHTML = '<i class="bi bi-wifi-off"></i><span>Luar Talian</span>';
  }
}

/* ==========================================================================
   9. JADUAL DIREKTORI 6 KK (SEARCH, FILTER, SORT, PAGINATION & .readonly-ui)
   ========================================================================== */

function bindTableEvents() {
  const searchInput = document.getElementById("facility-search-input");
  if (searchInput) {
    searchInput.addEventListener("input", function (e) {
      UI_STATE.table.searchQuery = sanitizeText(e.target.value).toLowerCase();
      UI_STATE.table.currentPage = 1;
      renderFacilitiesTable();
    });
  }

  const zoneSelect = document.getElementById("facility-zone-filter");
  if (zoneSelect) {
    zoneSelect.addEventListener("change", function (e) {
      UI_STATE.table.zoneFilter = e.target.value || "ALL";
      UI_STATE.table.currentPage = 1;
      renderFacilitiesTable();
    });
  }

  const pageSizeSelect = document.getElementById("facility-page-size");
  if (pageSizeSelect) {
    pageSizeSelect.addEventListener("change", function (e) {
      const parsed = parseInt(e.target.value, 10);
      UI_STATE.table.pageSize = !isNaN(parsed) && parsed > 0 ? parsed : 5;
      UI_STATE.table.currentPage = 1;
      renderFacilitiesTable();
    });
  }
}

/**
 * Menyusun kolum jadual apabila tajuk kolum diklik
 */
function sortFacilitiesBy(fieldName) {
  if (UI_STATE.table.sortField === fieldName) {
    UI_STATE.table.sortAsc = !UI_STATE.table.sortAsc;
  } else {
    UI_STATE.table.sortField = fieldName;
    UI_STATE.table.sortAsc = true;
  }
  renderFacilitiesTable();
}

/**
 * Menukar halaman jadual (Pagination)
 */
function goFacilityPage(pageNumber) {
  UI_STATE.table.currentPage = pageNumber;
  renderFacilitiesTable();
}

/**
 * Merender baris jadual 6 Klinik Kesihatan beserta maklumat halaman
 */
function renderFacilitiesTable() {
  const tbody = document.getElementById("facility-table-body");
  const infoEl = document.getElementById("facility-table-info");
  const paginationEl = document.getElementById("facility-pagination");
  if (!tbody) return;

  // 1. Tapisan carian & zon
  const filtered = FACILITIES_DIRECTORY.filter(function (item) {
    const matchZone = UI_STATE.table.zoneFilter === "ALL" || item.zone === UI_STATE.table.zoneFilter;
    if (!matchZone) return false;

    if (!UI_STATE.table.searchQuery) return true;
    const haystack = (item.id + " " + item.code + " " + item.name + " " + item.zone + " " + item.kdScope).toLowerCase();
    return haystack.indexOf(UI_STATE.table.searchQuery) !== -1;
  });

  // 2. Susunan (Sorting)
  const field = UI_STATE.table.sortField;
  const dir = UI_STATE.table.sortAsc ? 1 : -1;
  filtered.sort(function (a, b) {
    const valA = String(a[field] || "").toLowerCase();
    const valB = String(b[field] || "").toLowerCase();
    if (valA < valB) return -1 * dir;
    if (valA > valB) return 1 * dir;
    return 0;
  });

  // 3. Pengiraan Pagination
  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / UI_STATE.table.pageSize));
  if (UI_STATE.table.currentPage > totalPages) {
    UI_STATE.table.currentPage = totalPages;
  }
  const startIdx = (UI_STATE.table.currentPage - 1) * UI_STATE.table.pageSize;
  const pageItems = filtered.slice(startIdx, startIdx + UI_STATE.table.pageSize);

  // 4. Render Baris HTML
  if (pageItems.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="6" class="text-center text-muted py-4">' +
      '<i class="bi bi-inbox fs-4 d-block mb-1"></i>Tiada rekod fasiliti sepadan dengan carian.' +
      "</td></tr>";
  } else {
    tbody.innerHTML = pageItems
      .map(function (fac) {
        return (
          "<tr>" +
            '<td class="fw-semibold text-primary">' + escapeHtml(fac.id) + "</td>" +
            '<td><span class="badge text-bg-light border">' + escapeHtml(fac.code) + "</span></td>" +
            '<td class="fw-semibold">' + escapeHtml(fac.name) + "</td>" +
            "<td>" + escapeHtml(fac.kdScope) + "</td>" +
            '<td><span class="badge text-bg-success">' + escapeHtml(fac.status) + "</span></td>" +
            '<td class="text-end">' +
              '<button type="button" class="btn btn-sm btn-outline-primary" onclick="openFacilityDetailModal(\'' + escapeHtml(fac.id) + '\')">' +
                '<i class="bi bi-eye me-1"></i>Butiran' +
              "</button>" +
            "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  // 5. Kemas kini teks info rekod
  if (infoEl) {
    if (totalItems === 0) {
      infoEl.textContent = "Memaparkan 0 daripada 0 fasiliti";
    } else {
      const endNum = Math.min(startIdx + pageItems.length, totalItems);
      infoEl.textContent = "Memaparkan " + (startIdx + 1) + " – " + endNum + " daripada " + totalItems + " fasiliti induk";
    }
  }

  // 6. Render butang Pagination
  if (paginationEl) {
    let pageHtml = "";
    const prevDisabled = UI_STATE.table.currentPage <= 1 ? " disabled" : "";
    pageHtml +=
      '<li class="page-item' + prevDisabled + '">' +
        '<button type="button" class="page-link" onclick="goFacilityPage(' + (UI_STATE.table.currentPage - 1) + ')">Sebelumnya</button>' +
      "</li>";

    for (let p = 1; p <= totalPages; p++) {
      const activeCls = p === UI_STATE.table.currentPage ? " active" : "";
      pageHtml +=
        '<li class="page-item' + activeCls + '">' +
          '<button type="button" class="page-link" onclick="goFacilityPage(' + p + ')">' + p + "</button>" +
        "</li>";
    }

    const nextDisabled = UI_STATE.table.currentPage >= totalPages ? " disabled" : "";
    pageHtml +=
      '<li class="page-item' + nextDisabled + '">' +
        '<button type="button" class="page-link" onclick="goFacilityPage(' + (UI_STATE.table.currentPage + 1) + ')">Seterusnya</button>' +
      "</li>";

    paginationEl.innerHTML = pageHtml;
  }
}

/**
 * Membuka Bootstrap Modal Butiran Fasiliti dalam mod baca sahaja (.readonly-ui)
 * tanpa meletakkan atribut disabled pada setiap input.
 */
function openFacilityDetailModal(facilityId) {
  const record = FACILITIES_DIRECTORY.find(function (f) {
    return f.id === facilityId;
  });
  if (!record) return;

  const setVal = function (elId, val) {
    const el = document.getElementById(elId);
    if (el) el.value = val || "-";
  };

  setVal("modal-fac-id", record.id);
  setVal("modal-fac-code", record.code);
  setVal("modal-fac-name", record.name);
  setVal("modal-fac-zone", record.zone);
  setVal("modal-fac-kd", record.kdScope);
  setVal("modal-fac-policy", record.policy);
  setVal("modal-fac-status", record.status);

  // Pastikan kontena borang menggunakan kelas CSS .readonly-ui
  const formContainer = document.getElementById("modal-fac-form");
  if (formContainer) {
    formContainer.classList.add("readonly-ui");
  }

  const modalEl = document.getElementById("facilityDetailModal");
  if (modalEl && typeof bootstrap !== "undefined") {
    const modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
    modalInstance.show();
  }
}

/* ==========================================================================
   10. STEP WIZARD SEMAKAN TARIKH LUPUT SIJIL BLS & NRP (NEXT / PREVIOUS)
   ========================================================================== */

function populateWizardDropdowns() {
  const facSelect = document.getElementById("wiz-facility");
  if (facSelect) {
    const optionsHtml = FACILITIES_DIRECTORY.map(function (f) {
      return '<option value="' + escapeHtml(f.name) + '">' + escapeHtml(f.name) + " (" + escapeHtml(f.code) + ")</option>";
    }).join("");
    facSelect.innerHTML = '<option value="">-- Pilih Klinik Kesihatan --</option>' + optionsHtml;
  }
}

function bindWizardEvents() {
  const btnPrev = document.getElementById("btn-wizard-prev");
  const btnNext = document.getElementById("btn-wizard-next");
  const btnReset = document.getElementById("btn-wizard-reset");
  const dateInput = document.getElementById("wiz-course-date");

  if (btnPrev) {
    btnPrev.addEventListener("click", function () {
      if (UI_STATE.wizardStep > 1) {
        UI_STATE.wizardStep -= 1;
        updateWizardUI();
      }
    });
  }

  if (btnNext) {
    btnNext.addEventListener("click", handleWizardNext);
  }

  if (btnReset) {
    btnReset.addEventListener("click", resetWizardForm);
  }

  if (dateInput) {
    dateInput.addEventListener("change", computeCourseValidityPreview);
  }
}

function handleWizardNext() {
  // Validasi Langkah 1: Maklumat Jawatan, Fasiliti & Jenis Kursus
  if (UI_STATE.wizardStep === 1) {
    const jawatan = sanitizeText(getInputValue("wiz-jawatan"));
    const facility = sanitizeText(getInputValue("wiz-facility"));
    const courseType = sanitizeText(getInputValue("wiz-course-type"));

    if (!jawatan || !facility || !courseType) {
      showAlert(
        "warning",
        "Maklumat Belum Lengkap",
        "Sila pilih <strong>Skim Jawatan</strong>, <strong>Klinik Kesihatan</strong>, dan <strong>Jenis Kursus (BLS / NRP)</strong> sebelum ke langkah seterusnya."
      );
      return;
    }

    UI_STATE.wizardStep = 2;
    computeCourseValidityPreview();
    updateWizardUI();
    return;
  }

  // Validasi Langkah 2: Tarikh Kursus & Pengiraan Status 2 Tahun
  if (UI_STATE.wizardStep === 2) {
    const dateVal = sanitizeText(getInputValue("wiz-course-date"));
    if (!dateVal) {
      showAlert(
        "warning",
        "Tarikh Kursus Diperlukan",
        "Sila masukkan <strong>Tarikh Kursus</strong> pada sijil anda untuk mengira tarikh luput 2 tahun secara automatik."
      );
      return;
    }

    const selectedDate = new Date(dateVal + "T00:00:00");
    const tomorrow = new Date();
    tomorrow.setHours(23, 59, 59, 999);

    if (isNaN(selectedDate.getTime()) || selectedDate > tomorrow) {
      showAlert(
        "error",
        "Tarikh Tidak Sah",
        "Tarikh kursus tidak boleh melebihi tarikh hari ini. Sila semak semula tarikh pada sijil anda."
      );
      return;
    }

    computeCourseValidityPreview();
    populateWizardFinalSummary();
    UI_STATE.wizardStep = 3;
    updateWizardUI();
  }
}

function getInputValue(id) {
  const el = document.getElementById(id);
  return el ? el.value : "";
}

function formatDateMalay(dateObj) {
  if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) return "-";
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const year = dateObj.getFullYear();
  return day + "/" + month + "/" + year;
}

/**
 * Mengira tarikh luput (+2 tahun), tarikh amaran awal (-6 bulan), dan baki hari
 */
function computeCourseValidityPreview() {
  const rawDate = sanitizeText(getInputValue("wiz-course-date"));
  const resultBox = document.getElementById("wiz-result-box");
  if (!rawDate) {
    UI_STATE.wizardComputed = null;
    if (resultBox) resultBox.classList.add("d-none");
    return;
  }

  const courseDate = new Date(rawDate + "T00:00:00");
  if (isNaN(courseDate.getTime())) return;

  const expiryDate = new Date(courseDate.getTime());
  expiryDate.setFullYear(expiryDate.getFullYear() + LAUNCHER_CONFIG.VALIDITY_YEARS);

  const warningDate = new Date(expiryDate.getTime());
  warningDate.setMonth(warningDate.getMonth() - LAUNCHER_CONFIG.NEAR_EXPIRY_MONTHS);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffDays = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const nearThresholdDays = Math.round(LAUNCHER_CONFIG.NEAR_EXPIRY_MONTHS * 30.44);

  let statusLabel = "Valid ( Aktif )";
  let badgeClass = "text-bg-success";
  if (diffDays < 0) {
    statusLabel = "Telah Luput";
    badgeClass = "text-bg-danger";
  } else if (diffDays <= nearThresholdDays) {
    statusLabel = "Hampir Luput (Perlu Pembaharuan)";
    badgeClass = "text-bg-warning";
  }

  UI_STATE.wizardComputed = {
    courseDateStr: formatDateMalay(courseDate),
    expiryDateStr: formatDateMalay(expiryDate),
    warningDateStr: formatDateMalay(warningDate),
    diffDays: diffDays,
    statusLabel: statusLabel,
    badgeClass: badgeClass
  };

  setText("wiz-out-course-date", UI_STATE.wizardComputed.courseDateStr);
  setText("wiz-out-expiry-date", UI_STATE.wizardComputed.expiryDateStr);
  setText("wiz-out-warning-date", UI_STATE.wizardComputed.warningDateStr);
  setText(
    "wiz-out-days-left",
    diffDays >= 0 ? diffDays + " hari lagi" : "Tamat " + Math.abs(diffDays) + " hari lalu"
  );

  const badgeEl = document.getElementById("wiz-out-status-badge");
  if (badgeEl) {
    badgeEl.className = "badge " + badgeClass;
    badgeEl.textContent = statusLabel;
  }

  if (resultBox) {
    resultBox.classList.remove("d-none");
  }
}

function populateWizardFinalSummary() {
  const summaryEl = document.getElementById("wiz-summary-text");
  if (!summaryEl || !UI_STATE.wizardComputed) return;

  const jawatan = escapeHtml(sanitizeText(getInputValue("wiz-jawatan")));
  const facility = escapeHtml(sanitizeText(getInputValue("wiz-facility")));
  const courseType = escapeHtml(sanitizeText(getInputValue("wiz-course-type")));
  const calc = UI_STATE.wizardComputed;

  summaryEl.innerHTML =
    '<div class="mb-1"><strong>Skim & Fasiliti:</strong> ' + jawatan + " — " + facility + "</div>" +
    '<div class="mb-1"><strong>Jenis Sijil:</strong> Kursus ' + courseType + " (Tarikh: " + escapeHtml(calc.courseDateStr) + ")</div>" +
    '<div class="mb-1"><strong>Tarikh Luput (2 Tahun):</strong> ' + escapeHtml(calc.expiryDateStr) + "</div>" +
    '<div><strong>Status Semasa:</strong> <span class="badge ' + calc.badgeClass + '">' + escapeHtml(calc.statusLabel) + "</span></div>";
}

function setText(id, textValue) {
  const el = document.getElementById(id);
  if (el) el.textContent = textValue;
}

/**
 * Mengemas kini paparan Step Wizard beserta animasi fade Bootstrap dan butang Next / Previous
 */
function updateWizardUI() {
  const step = UI_STATE.wizardStep;

  for (let i = 1; i <= UI_STATE.wizardMaxStep; i++) {
    const pill = document.getElementById("wizard-pill-" + i);
    const pane = document.getElementById("wizard-pane-" + i);

    if (pill) {
      pill.classList.remove("active", "completed");
      if (i === step) {
        pill.classList.add("active");
      } else if (i < step) {
        pill.classList.add("completed");
      }
    }

    if (pane) {
      if (i === step) {
        pane.classList.remove("d-none");
        // Cetuskan animasi fade Bootstrap secara bersih
        setTimeout(function () {
          pane.classList.add("show");
        }, 15);
      } else {
        pane.classList.remove("show");
        pane.classList.add("d-none");
      }
    }
  }

  const btnPrev = document.getElementById("btn-wizard-prev");
  const btnNext = document.getElementById("btn-wizard-next");
  const btnLaunch = document.getElementById("btn-wizard-launch");

  if (btnPrev) {
    btnPrev.classList.toggle("d-none", step === 1);
  }
  if (btnNext) {
    btnNext.classList.toggle("d-none", step === UI_STATE.wizardMaxStep);
  }
  if (btnLaunch) {
    btnLaunch.classList.toggle("d-none", step !== UI_STATE.wizardMaxStep);
  }
}

function resetWizardForm() {
  const formEl = document.getElementById("wizard-checker-form");
  if (formEl) formEl.reset();
  UI_STATE.wizardStep = 1;
  UI_STATE.wizardComputed = null;
  const resultBox = document.getElementById("wiz-result-box");
  if (resultBox) resultBox.classList.add("d-none");
  updateWizardUI();
  showToast("info", "Borang semakan telah diset semula");
}

/* ==========================================================================
   11. PENDAFTARAN FUNGSI AWAM PADA OBJEK WINDOW
   ========================================================================== */
Object.assign(window, {
  navigateSection: navigateSection,
  launchMainWebApp: launchMainWebApp,
  openOfficialPortal: openOfficialPortal,
  triggerPwaInstall: triggerPwaInstall,
  showIosInstallGuide: showIosInstallGuide,
  sortFacilitiesBy: sortFacilitiesBy,
  goFacilityPage: goFacilityPage,
  openFacilityDetailModal: openFacilityDetailModal
});