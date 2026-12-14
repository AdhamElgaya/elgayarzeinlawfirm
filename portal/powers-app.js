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
        const label = row.clientName || "موكل";
        return `<li class="portal-list-item">
          <div class="portal-list-item__row">
            <div class="portal-list-item__content">
              <div class="portal-list-item__head"><strong>${Portal.escapeHtml(label)}</strong></div>
            </div>
            <div class="portal-task-attachment-item__actions">
              ${
                viewHref
                  ? `<button type="button" class="portal-attachment-view-btn" data-action="view-attachment" data-view-url="${Portal.escapeHtml(viewHref)}" data-mime-type="${Portal.escapeHtml(doc.mimeType || "")}" data-original-name="${Portal.escapeHtml(doc.originalName || "")}" data-filename="${Portal.escapeHtml(doc.filename || "")}" data-label="${Portal.escapeHtml(row.clientName)}" title="معاينة" aria-label="معاينة ${Portal.escapeHtml(row.clientName)}">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>`
                  : ""
              }
              ${
                href
                  ? `<a class="portal-attachment-download-link" href="${Portal.escapeHtml(href)}" title="تنزيل" aria-label="تنزيل ${Portal.escapeHtml(row.clientName)}">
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
    previewTitle.textContent = label || "معاينة";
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

  const addBtn = document.getElementById("addPowerBtn");
  const folderInput = document.getElementById("addPowerFolder");

  function clientNameFromPdf(file) {
    const base = String(file?.name || "")
      .replace(/\.[^.]+$/, "")
      .trim();
    return base.slice(0, 200);
  }

  function isPdf(file) {
    const name = String(file?.name || "").toLowerCase();
    const type = String(file?.type || "").toLowerCase();
    return name.endsWith(".pdf") || type === "application/pdf";
  }

  async function uploadFolder(fileList) {
    const files = [...fileList].filter(isPdf);
    if (!files.length) {
      Portal.showAlert(alertEl, "المجلد لا يحتوي على ملفات PDF.");
      return;
    }
    if (addBtn) addBtn.disabled = true;
    const failed = [];
    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const name = clientNameFromPdf(file);
        Portal.showAlert(alertEl, `جاري رفع التوكيلات… ${i + 1} / ${files.length}`, "info");
        if (!name) {
          failed.push(file.name || "ملف");
          continue;
        }
        const fd = new FormData();
        fd.append("client_name", name);
        fd.append("file", file);
        try {
          await Portal.upload("/admin/powers", fd);
        } catch {
          failed.push(file.name || name);
        }
      }
      await loadRows();
      const saved = files.length - failed.length;
      if (failed.length) {
        Portal.showAlert(alertEl, `تم رفع ${saved} من ${files.length}. تعذر رفع بعض الملفات.`);
      } else {
        Portal.showAlert(alertEl, `تم إضافة ${saved} توكيل.`, "success");
      }
    } finally {
      if (addBtn) addBtn.disabled = false;
      if (folderInput) folderInput.value = "";
    }
  }

  function powerRow(name, doc, createdAt) {
    if (!doc?.id || !(doc.filename || doc.url)) return null;
    return {
      clientName: name || "—",
      createdAt: createdAt || "",
      doc,
    };
  }

  async function loadRows() {
    const [clientsData, powersData] = await Promise.all([
      Portal.request("/admin/clients"),
      Portal.request("/admin/powers"),
    ]);
    const fromClients = (clientsData.clients || [])
      .map((client) => powerRow(client.name, client.poa_document, client.created_at))
      .filter(Boolean);
    const fromPowers = (powersData.powers || [])
      .map((power) => powerRow(power.client_name, power.document, power.created_at))
      .filter(Boolean);
    rows = [...fromClients, ...fromPowers].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    render();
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
    if (addBtn) addBtn.hidden = user.role !== "admin";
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
    addBtn?.addEventListener("click", () => {
      Portal.hideAlert(alertEl);
      folderInput?.click();
    });
    folderInput?.addEventListener("change", () => {
      if (!folderInput.files?.length) return;
      uploadFolder(folderInput.files);
    });
    try {
      await loadRows();
    } catch (error) {
      Portal.showAlert(alertEl, error.message || "تعذر تحميل التوكيلات.");
    }
  }

  boot();
  return { boot };
})();
