const AttachmentsPage = (() => {
  const PAGE_SIZE = 30;
  const alertEl = document.getElementById("attachmentsAlert");
  const leadEl = document.getElementById("attachmentsLead");
  const bodyEl = document.getElementById("attachmentsBody");
  const scrollEl = document.getElementById("attachmentsScroll");
  const sentinel = document.getElementById("attachmentsSentinel");
  const searchEl = document.getElementById("attachmentsSearch");
  const previewDialog = document.getElementById("attachmentPreviewDialog");
  const previewTitle = document.getElementById("attachmentPreviewTitle");
  const previewBody = document.getElementById("attachmentPreviewBody");

  const deleteDialog = document.getElementById("deleteAttachmentDialog");
  const deleteMessage = document.getElementById("deleteAttachmentMessage");

  let items = [];
  let total = 0;
  let offset = 0;
  let loading = false;
  let query = "";
  let previewObjectUrl = null;
  let searchTimer = 0;
  let canAdmin = false;
  let pendingDeleteId = "";
  let pageObserver = null;

  function apiRoot() {
    return typeof Portal.apiRoot === "function" ? Portal.apiRoot() : "/api";
  }

  function credentials() {
    return typeof Portal.apiCredentials === "function" ? Portal.apiCredentials() : "same-origin";
  }

  function attachmentHref(item) {
    if (!item?.id) return "";
    return `${apiRoot()}/dashboard/attachments/${encodeURIComponent(item.id)}`;
  }

  function scopeText(scope) {
    return "ملفات المكتب";
  }

  function rowsHtml(rows) {
    return rows
      .map((item) => {
        const href = attachmentHref(item);
        const viewHref = href ? `${href}?view=1` : "";
        const sections = (item.section_names || []).join("، ") || "—";
        const caseTitle = item.case_title
          ? `${Portal.escapeHtml(item.case_title)}${item.subsection_name ? ` · ${Portal.escapeHtml(item.subsection_name)}` : ""}`
          : "—";
        const label = item.label || item.originalName || item.filename || "مرفق";
        return `<tr data-attachment-id="${Portal.escapeHtml(item.id || "")}">
          <td>${
            canAdmin && item.id
              ? `<input class="portal-attachment-name-input" type="text" value="${Portal.escapeHtml(label)}" data-id="${Portal.escapeHtml(item.id)}" data-saved="${Portal.escapeHtml(label)}" aria-label="اسم المرفق" autocomplete="off" />`
              : `<strong class="portal-attachment-name">${Portal.escapeHtml(label)}</strong>`
          }</td>
          <td>${Portal.escapeHtml(sections)}</td>
          <td>${caseTitle}</td>
          <td>
            <div class="portal-attachment-actions portal-attachment-saved-actions">
              <button type="button" class="portal-detail-icon portal-file-menu-btn" aria-haspopup="menu" aria-expanded="false" aria-label="إجراءات ${Portal.escapeHtml(label)}">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>
              </button>
              <div class="portal-file-menu" role="menu" hidden>
                ${
                  canAdmin && item.id
                    ? `<button type="button" class="portal-file-menu__item portal-file-menu__item--danger" role="menuitem" data-action="delete-attachment" data-id="${Portal.escapeHtml(item.id)}" data-label="${Portal.escapeHtml(label)}">حذف</button>`
                    : ""
                }
                ${href ? `<a class="portal-file-menu__item portal-attachment-download-link" role="menuitem" href="${Portal.escapeHtml(href)}">تنزيل</a>` : ""}
                ${
                  viewHref
                    ? `<button type="button" class="portal-file-menu__item" role="menuitem" data-action="view-attachment" data-view-url="${Portal.escapeHtml(viewHref)}" data-mime-type="${Portal.escapeHtml(item.mimeType || "")}" data-original-name="${Portal.escapeHtml(item.originalName || "")}" data-filename="${Portal.escapeHtml(item.filename || "")}" data-label="${Portal.escapeHtml(label)}">معاينة</button>`
                    : ""
                }
              </div>
            </div>
          </td>
        </tr>`;
      })
      .join("");
  }

  function renderRows(newRows, reset) {
    if (!bodyEl) return;
    if (reset && !items.length) {
      bodyEl.innerHTML = `<tr class="portal-section-board__empty"><td colspan="4">لا توجد مرفقات.</td></tr>`;
      if (sentinel) sentinel.hidden = true;
      return;
    }
    const html = rowsHtml(reset ? items : newRows);
    if (reset) bodyEl.innerHTML = html;
    else bodyEl.insertAdjacentHTML("beforeend", html);
    if (sentinel && reset) {
      sentinel.classList.remove("is-loading");
      sentinel.hidden = offset >= total;
    }
  }

  function watchSentinel() {
    pageObserver?.disconnect();
    pageObserver = null;
    if (!scrollEl || !sentinel || sentinel.hidden || !("IntersectionObserver" in window)) return;
    const canScroll = scrollEl.scrollHeight > scrollEl.clientHeight + 4;
    pageObserver = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      pageObserver?.disconnect();
      pageObserver = null;
      loadPage();
    }, { root: canScroll ? scrollEl : null, rootMargin: "24px" });
    pageObserver.observe(sentinel);
  }

  async function loadPage({ reset = false } = {}) {
    if (loading) return;
    if (!reset && total && offset >= total) return;
    loading = true;
    pageObserver?.disconnect();
    pageObserver = null;
    const started = Date.now();
    let stop = false;
    if (sentinel && !reset) {
      sentinel.hidden = false;
      sentinel.classList.add("is-loading");
      sentinel.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    try {
      const nextOffset = reset ? 0 : offset;
      const params = new URLSearchParams({
        offset: String(nextOffset),
        limit: String(PAGE_SIZE),
      });
      if (query) params.set("q", query);
      const data = await Portal.request(`/library-attachments/catalog?${params.toString()}`);
      const rows = data.attachments || [];
      total = Number(data.total || 0);
      if (leadEl && data.scope) leadEl.textContent = scopeText(data.scope);
      if (!reset && !rows.length) {
        stop = true;
      } else if (!reset) {
        const wait = 280 - (Date.now() - started);
        if (wait > 0) await new Promise((resolve) => window.setTimeout(resolve, wait));
      }
      if (!stop && reset) {
        items = rows;
        offset = rows.length;
        renderRows(rows, true);
      } else if (!stop) {
        const added = [];
        const seen = new Set(items.map((item) => item.id || item.filename));
        for (const row of rows) {
          const key = row.id || row.filename;
          if (key && !seen.has(key)) {
            items.push(row);
            added.push(row);
          }
        }
        offset = items.length;
        renderRows(added, false);
      }
    } catch (error) {
      Portal.showAlert(alertEl, error.message || "تعذر تحميل المرفقات.");
    } finally {
      loading = false;
      if (sentinel) {
        sentinel.classList.remove("is-loading");
        sentinel.hidden = stop || !total || offset >= total;
      }
      watchSentinel();
    }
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

  async function openPreview(viewUrl, mimeType, label, originalName = "", filename = "") {
    if (!viewUrl || !previewDialog || !previewBody) return;
    previewTitle.textContent = label || "معاينة المرفق";
    previewBody.innerHTML = `<p class="portal-detail-loading">جاري تحميل المعاينة...</p>`;
    previewDialog.showModal();
    const guessedType = guessMime(mimeType, originalName, filename, label);
    try {
      const res = await fetch(viewUrl, { credentials: credentials() });
      if (!res.ok) throw new Error("تعذر فتح المرفق.");
      const blob = await res.blob();
      const type = blob.type && blob.type !== "application/octet-stream" ? blob.type : guessedType;
      revokePreview();
      previewObjectUrl = URL.createObjectURL(new Blob([blob], { type }));
      if (type.startsWith("image/")) {
        previewBody.innerHTML = `<img class="portal-preview-image" src="${previewObjectUrl}" alt="${Portal.escapeHtml(label || "مرفق")}" />`;
        return;
      }
      if (type === "application/pdf") {
        previewBody.innerHTML = `<iframe class="portal-preview-frame" src="${previewObjectUrl}" title="${Portal.escapeHtml(label || "مرفق")}"></iframe>`;
        return;
      }
      previewBody.innerHTML = `<div class="portal-preview-fallback">
        <p class="portal-alert">هذا النوع من الملفات لا يُعرض داخل المتصفح. يمكنك تنزيله لفتحه على جهازك.</p>
        <a class="btn" href="${Portal.escapeHtml(previewObjectUrl)}" download="${Portal.escapeHtml(originalName || filename || label || "attachment")}">تنزيل المرفق</a>
      </div>`;
    } catch (error) {
      previewBody.innerHTML = `<p class="portal-alert portal-alert--error">${Portal.escapeHtml(error.message)}</p>`;
    }
  }

  function applyAttachmentLabel(id, label) {
    const item = items.find((row) => row.id === id);
    if (item) item.label = label;
    const row = bodyEl?.querySelector(`tr[data-attachment-id="${CSS.escape(id)}"]`);
    if (!row) return;
    const name = row.querySelector(".portal-attachment-name");
    if (name) name.textContent = label;
    const input = row.querySelector(".portal-attachment-name-input");
    if (input && document.activeElement !== input) {
      input.value = label;
      input.dataset.saved = label;
    }
    row.querySelectorAll("[data-label]").forEach((el) => {
      el.dataset.label = label;
    });
    const menuBtn = row.querySelector(".portal-file-menu-btn");
    if (menuBtn) menuBtn.setAttribute("aria-label", `إجراءات ${label}`);
  }

  function closeFileMenus() {
    document.querySelectorAll(".portal-file-menu").forEach((menu) => {
      menu.hidden = true;
      menu.style.position = "";
      menu.style.top = "";
      menu.style.left = "";
      menu.style.bottom = "";
      menu.style.insetInlineEnd = "";
      menu.style.zIndex = "";
      const btn = menu.parentElement?.querySelector(".portal-file-menu-btn");
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
  }

  function placeFileMenu(menu, button) {
    menu.style.position = "fixed";
    menu.style.insetInlineEnd = "auto";
    menu.style.bottom = "auto";
    menu.style.zIndex = "220";
    const width = menu.offsetWidth || 140;
    const height = menu.offsetHeight || 132;
    const rect = button.getBoundingClientRect();
    let top = rect.bottom + 4;
    if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - height - 4);
    let left = rect.left;
    if (left + width > window.innerWidth - 8) left = window.innerWidth - width - 8;
    if (left < 8) left = 8;
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
  }

  async function saveAttachmentName(input) {
    if (!canAdmin || !input || input.dataset.saving === "1") return;
    const id = input.dataset.id || "";
    const next = input.value.trim();
    const previous = input.dataset.saved || "";
    if (!id || !next) {
      input.value = previous;
      return;
    }
    if (next === previous) return;
    input.dataset.saving = "1";
    try {
      await Portal.request(`/library-attachments/catalog/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ label: next }),
      });
      input.dataset.saved = next;
      applyAttachmentLabel(id, next);
    } catch (error) {
      input.value = previous;
      Portal.showAlert(alertEl, error.message || "تعذر تغيير اسم المرفق.");
    } finally {
      input.dataset.saving = "0";
    }
  }

  async function deleteAttachment(id) {
    if (!canAdmin || !id) return;
    try {
      await Portal.request(`/library-attachments/catalog/${encodeURIComponent(id)}`, { method: "DELETE" });
      items = items.filter((item) => item.id !== id);
      total = Math.max(0, total - 1);
      offset = items.length;
      bodyEl?.querySelector(`tr[data-attachment-id="${CSS.escape(id)}"]`)?.remove();
      if (!items.length) renderRows([], true);
      Portal.showToast("تم حذف المرفق نهائياً.", "success");
    } catch (error) {
      Portal.showAlert(alertEl, error.message || "تعذر حذف المرفق.");
    }
  }

  async function boot() {
    const user = await Portal.requireAuth();
    if (!user) return;
    canAdmin = user.role === "admin";
    document.body.classList.toggle("portal-attachments-admin", canAdmin);
    const canView =
      canAdmin ||
      user.role === "assistant" ||
      user.role === "section_manager" ||
      (user.role === "lawyer" && Array.isArray(user.led_subsections) && user.led_subsections.length > 0);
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
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeFileMenus();
    });
    document.body.addEventListener("click", (event) => {
      const fileMenuBtn = event.target.closest(".portal-file-menu-btn");
      if (fileMenuBtn) {
        event.preventDefault();
        const menu = fileMenuBtn.parentElement?.querySelector(".portal-file-menu");
        const willOpen = Boolean(menu?.hidden);
        closeFileMenus();
        if (menu && willOpen) {
          menu.hidden = false;
          fileMenuBtn.setAttribute("aria-expanded", "true");
          placeFileMenu(menu, fileMenuBtn);
        }
        return;
      }
      if (event.target.closest(".portal-file-menu")) queueMicrotask(() => closeFileMenus());
      else closeFileMenus();

      const viewBtn = event.target.closest("[data-action='view-attachment']");
      if (viewBtn) {
        event.preventDefault();
        openPreview(
          viewBtn.dataset.viewUrl,
          viewBtn.dataset.mimeType,
          viewBtn.dataset.label,
          viewBtn.dataset.originalName,
          viewBtn.dataset.filename
        );
        return;
      }
      const deleteBtn = event.target.closest("[data-action='delete-attachment']");
      if (!deleteBtn || !canAdmin) return;
      event.preventDefault();
      pendingDeleteId = deleteBtn.dataset.id || "";
      if (deleteMessage) {
        const name = deleteBtn.dataset.label || "هذا المرفق";
        deleteMessage.textContent = `سيتم حذف «${name}» نهائياً من المكتب وكل القضايا. لا يمكن التراجع.`;
      }
      deleteDialog?.showModal();
    });
    bodyEl?.addEventListener("focusout", (event) => {
      const input = event.target.closest?.(".portal-attachment-name-input");
      if (input) saveAttachmentName(input);
    });
    bodyEl?.addEventListener("keydown", (event) => {
      const input = event.target.closest?.(".portal-attachment-name-input");
      if (!input) return;
      if (event.key === "Enter") {
        event.preventDefault();
        input.blur();
      } else if (event.key === "Escape") {
        input.value = input.dataset.saved || "";
        input.blur();
      }
    });
    document.getElementById("cancelDeleteAttachmentBtn")?.addEventListener("click", () => {
      pendingDeleteId = "";
      deleteDialog?.close();
    });
    document.getElementById("confirmDeleteAttachmentBtn")?.addEventListener("click", () => {
      const id = pendingDeleteId;
      pendingDeleteId = "";
      deleteDialog?.close();
      if (id) deleteAttachment(id);
    });
    searchEl?.addEventListener("input", () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        query = String(searchEl.value || "").trim();
        loadPage({ reset: true });
      }, 250);
    });
    await loadPage({ reset: true });
  }

  boot();
  return { boot };
})();
