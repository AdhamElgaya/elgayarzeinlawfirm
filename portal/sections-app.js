const SectionsApp = (() => {
  const grid = document.getElementById("sectionsGrid");
  const alertEl = document.getElementById("sectionsAlert");
  const leadEl = document.getElementById("sectionsLead");
  let currentUser = null;
  let sections = [];

  function statCell(value, label) {
    return `<td>
      <strong>${Portal.formatNumber(value || 0)}</strong>
      <span>${label}</span>
    </td>`;
  }

  function renderBoard(section) {
    const stats = section.stats || { cases: 0, lawyers: 0, tasks_done: 0, tasks_open: 0 };
    const managerName = section.manager?.name || "غير معيّن";
    return `<a class="portal-section-board" href="/portal/section?id=${encodeURIComponent(section.id)}" data-section-id="${Portal.escapeHtml(section.id)}">
      <header class="portal-section-board__head">
        <div>
          <h2>${Portal.escapeHtml(section.name)}</h2>
          <p>مدير القسم: <strong>${Portal.escapeHtml(managerName)}</strong></p>
        </div>
      </header>
      <table class="portal-section-table">
        <thead>
          <tr>
            <th>القضايا</th>
            <th>المحامون</th>
            <th>مهام مكتملة</th>
            <th>مهام غير مكتملة</th>
          </tr>
        </thead>
        <tbody>
          <tr class="portal-section-board__summary">
            ${statCell(stats.cases, "قضية")}
            ${statCell(stats.lawyers, "محامٍ")}
            ${statCell(stats.tasks_done, "منجزة")}
            ${statCell(stats.tasks_open, "قيد الانتظار")}
          </tr>
        </tbody>
      </table>
    </a>`;
  }

  function render() {
    if (!grid) return;
    if (!sections.length) {
      grid.innerHTML =
        '<p class="portal-detail-empty">لا توجد أقسام للعرض. إن لم تكن مدير قسم بعد، اطلب من المدير تعيينك.</p>';
      return;
    }
    grid.innerHTML = sections.map(renderBoard).join("");
  }

  function rememberSection(sectionId, caseId) {
    try {
      if (sectionId) sessionStorage.setItem("gz_portal_section_id", sectionId);
      if (caseId) sessionStorage.setItem("gz_portal_section_case", caseId);
    } catch {
      /* ignore */
    }
  }

  async function load() {
    Portal.hideAlert(alertEl);
    const data = await Portal.request("/sections");
    sections = data.sections || [];
    render();
  }

  async function boot() {
    const user = await Portal.requireAuth();
    if (!user) return;
    currentUser = user;
    if (!["admin", "assistant", "section_manager"].includes(user.role)) {
      window.location.href = "home.html";
      return;
    }
    if (user.role === "section_manager") {
      const managedId = user.managed_section?.id;
      if (managedId) {
        window.location.replace(`section.html?id=${encodeURIComponent(managedId)}`);
        return;
      }
      try {
        const data = await Portal.request("/sections");
        const first = (data.sections || [])[0];
        if (first?.id) {
          window.location.replace(`section.html?id=${encodeURIComponent(first.id)}`);
          return;
        }
      } catch {
        /* fall through to empty overview */
      }
    }
    PortalNav.init(user);
    if (leadEl) {
      leadEl.textContent = "أربعة أقسام. اضغط القسم لفتحه.";
    }

    grid?.addEventListener("click", (event) => {
      const board = event.target.closest(".portal-section-board");
      if (!board) return;
      rememberSection(board.dataset.sectionId || "");
    });

    try {
      await load();
    } catch (error) {
      Portal.showAlert(alertEl, error.message || "تعذر تحميل الأقسام.");
    }
  }

  boot();
  return { boot, load };
})();
