const PowersPage = (() => {
  const alertEl = document.getElementById("powersAlert");
  const listEl = document.getElementById("powersList");
  const searchEl = document.getElementById("powersSearch");
  const previewDialog = document.getElementById("attachmentPreviewDialog");
  const previewTitle = document.getElementById("attachmentPreviewTitle");
  const previewBody = document.getElementById("attachmentPreviewBody");

  let rows = [];
  let previewObjectUrl = null;

  function apiRoot() {
    return typeof Portal.apiRoot === "function" ? Portal.apiRoot() : "/api";
  }

  function credentials() {
    return typeof Portal.apiCredentials === "function" ? Portal.apiCredentials() : "same-origin";
  }

  function attachmentHref(doc) {
    if (!doc?.id || !(doc.filename || doc.url)) return "";
    if (doc.filename) return `${apiRoot()}/dashboard/attachments/${encodeURIComponent(doc.id)}`;
    return "";
  }

  function guessMime(mimeType, ...names) {
    const mime = String(mimeType || "").trim().toLowerCase();
    if (mime && mime !== "application/octet-stream") return mime;
    const combined = names.filter(Boolean).join(" ").toLowerCase();
    if (combined.includes(".pdf")) return "application/pdf";
    if (/\.png/.test(combined)) return "image/png";
    if (/\.jpe?g/.test(combined)) return "image/jpeg";
    if (/\.gif/.test(combined)) return "image/gif";
    if (/\.webp/.test(combined)) return "image/webp";
    return mime || "application/octet-stream";
  }

  function revokePreview() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
  }

  function filteredRows() {
    const query = String(searchEl?.value || "").trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((row) => {
      const haystack = [row.clientName, row.doc.originalName, row.doc.filename, row.doc.label]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }

  function render() {
    if (!listEl) return;
    const visible = filteredRows();
    if (!visible.length) {
      listEl.innerHTML = `<li class="portal-detail-empty">${
        rows.length ? "لا توجد نتائج مطابقة للبحث." : "لا توجد توكيلات."
      }</li>`;
      return;
    }
    listEl.innerHTML = visible
      .map((row) => {
        const doc = row.doc;
        const href = attachmentHref(doc);
        const viewHref = href ? `${href}?view=1` : "";
        const label = "توكيل";
        return `<li class="portal-list-item">
          <div class="portal-list-item__row">
            <div class="portal-list-item__content">
              <div class="portal-list-item__head"><strong>${Portal.escapeHtml(label)}</strong></div>
              <span class="portal-list-item__meta">الموكل: ${Portal.escapeHtml(row.clientName)}</span>
            </div>
            <div class="portal-task-attachment-item__actions">
              ${
                viewHref
                  ? `<button type="button" class="portal-attachment-view-btn" data-action="view-attachment" data-view-url="${Portal.escapeHtml(viewHref)}" data-mime-type="${Portal.escapeHtml(doc.mimeType || "")}" data-original-name="${Portal.escapeHtml(doc.originalName || "")}" data-filename="${Portal.escapeHtml(doc.filename || "")}" data-label="${Portal.escapeHtml(row.clientName)}" title="معاينة" aria-label="معاينة توكيل ${Portal.escapeHtml(row.clientName)}">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>`
                  : ""
              }
              ${
                href
                  ? `<a class="portal-attachment-download-link" href="${Portal.escapeHtml(href)}" title="تنزيل" aria-label="تنزيل توكيل ${Portal.escapeHtml(row.clientName)}">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 4v10M8 10l4 4 4-4M5 20h14" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    </a>`
                  : ""
              }
            </div>
          </div>
        </li>`;
      })
      .join("");
  }

  async function openPreview(viewUrl, mimeType, label, originalName = "", filename = "") {
    if (!viewUrl || !previewDialog || !previewBody) return;
    previewTitle.textContent = label ? `توكيل ${label}` : "معاينة التوكيل";
    previewBody.innerHTML = `<p class="portal-detail-loading">جاري تحميل المعاينة...</p>`;
    previewDialog.showModal();
    const guessedType = guessMime(mimeType, originalName, filename, label);
    try {
      const res = await fetch(viewUrl, { credentials: credentials() });
      if (!res.ok) throw new Error("تعذر فتح التوكيل.");
      const blob = await res.blob();
      const type = blob.type && blob.type !== "application/octet-stream" ? blob.type : guessedType;
      revokePreview();
      previewObjectUrl = URL.createObjectURL(new Blob([blob], { type }));
      if (type.startsWith("image/")) {
        previewBody.innerHTML = `<img class="portal-preview-image" src="${previewObjectUrl}" alt="${Portal.escapeHtml(label || "توكيل")}" />`;
        return;
      }
      if (type === "application/pdf") {
        previewBody.innerHTML = `<iframe class="portal-preview-frame" src="${previewObjectUrl}" title="${Portal.escapeHtml(label || "توكيل")}"></iframe>`;
        return;
      }
      previewBody.innerHTML = `<div class="portal-preview-fallback">
        <p class="portal-alert">هذا النوع من الملفات لا يُعرض داخل المتصفح. يمكنك تنزيله لفتحه على جهازك.</p>
        <a class="btn" href="${Portal.escapeHtml(previewObjectUrl)}" download="${Portal.escapeHtml(originalName || filename || "توكيل")}">تنزيل التوكيل</a>
      </div>`;
    } catch (error) {
      previewBody.innerHTML = `<p class="portal-alert portal-alert--error">${Portal.escapeHtml(error.message)}</p>`;
    }
  }

  async function boot() {
    const user = await Portal.requireAuth();
    if (!user) return;
    const canView = user.role === "admin" || user.role === "assistant";
    if (!canView) {
      window.location.href = "home.html";
      return;
    }
    PortalNav.init(user);
    document.getElementById("closeAttachmentPreviewBtn")?.addEventListener("click", () => previewDialog?.close());
    previewDialog?.addEventListener("close", () => {
      revokePreview();
      if (previewBody) previewBody.innerHTML = "";
    });
    listEl?.addEventListener("click", (event) => {
      const viewBtn = event.target.closest("[data-action='view-attachment']");
      if (!viewBtn) return;
      event.preventDefault();
      openPreview(
        viewBtn.dataset.viewUrl,
        viewBtn.dataset.mimeType,
        viewBtn.dataset.label,
        viewBtn.dataset.originalName,
        viewBtn.dataset.filename
      );
    });
    searchEl?.addEventListener("input", () => render());
    try {
      const data = await Portal.request("/admin/clients");
      rows = (data.clients || [])
        .filter((client) => client.poa_document?.id && (client.poa_document.filename || client.poa_document.url))
        .map((client) => ({
          clientId: client.id,
          clientName: client.name || "—",
          doc: client.poa_document,
        }));
      render();
    } catch (error) {
      Portal.showAlert(alertEl, error.message || "تعذر تحميل التوكيلات.");
    }
  }

  boot();
  return { boot };
})();
