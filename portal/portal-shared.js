const PortalDash = (() => {
  const PREVIEW_LIMIT = 5;
  const LIST_PAGE_SIZE = 30;
  let listObserver = null;
  let pageType = "home";
  const welcomeText = document.getElementById("welcomeText");
  const statsGrid = document.getElementById("statsGrid");
  const casesList = document.getElementById("casesList");
  const tasksList = document.getElementById("tasksList");
  const adminLink = document.getElementById("adminLink");
  const adminNavLinks = document.getElementById("adminNavLinks");
  const addCaseBtn = document.getElementById("addCaseBtn");
  const addTaskBtn = document.getElementById("addTaskBtn");
  const addClientBtn = document.getElementById("addClientBtn");
  const clientsPanel = document.getElementById("clientsPanel");
  const clientsList = document.getElementById("clientsList");
  let addCaseDialog;
  let addTaskDialog;
  let editTaskDialog;
  let editCaseDialog;
  let addClientDialog;
  let detailDialog;
  let detailDialogBody;
  let confirmDeleteDialog;
  let confirmDeleteMessage;
  let confirmDeleteCancel;
  let confirmDeleteOk;
  let attachmentPreviewDialog;
  let attachmentPreviewBody;
  let attachmentPreviewTitle;
  let previewObjectUrl = null;
  let addCaseForm;
  let addTaskForm;
  let editTaskForm;
  let editCaseForm;
  let addClientForm;
  let addCaseAlert;
  let addTaskAlert;
  let editTaskAlert;
  let editCaseAlert;
  let addClientAlert;
  let caseAssigneeSelect;
  let caseSectionSelect;
  let caseClientSelect;
  let taskAssigneeSelect;
  let editTaskAssigneeSelect;
  let taskAssigneeField;
  let taskCaseSelect;
  const clientsSearch = document.getElementById("clientsSearch");
  const casesSearch = document.getElementById("casesSearch");
  const tasksSearch = document.getElementById("tasksSearch");
  const taskStatusFilter = document.getElementById("taskStatusFilter");
  const taskAssigneeFilter = document.getElementById("taskAssigneeFilter");
  const taskAssigneeFilterWrap = document.getElementById("taskAssigneeFilterWrap");
  const taskDateInput = document.getElementById("taskDateInput");
  const taskDatePrev = document.getElementById("taskDatePrev");
  const taskDateNext = document.getElementById("taskDateNext");
  const taskDateToday = document.getElementById("taskDateToday");
  const taskShowAllBtn = document.getElementById("taskShowAllBtn");
  const taskScopeGroup = document.getElementById("taskScopeGroup");
  const taskScopeMineBtn = document.getElementById("taskScopeMineBtn");
  const taskScopeAllBtn = document.getElementById("taskScopeAllBtn");
  const taskKindAllBtn = document.getElementById("taskKindAllBtn");
  const taskKindCaseBtn = document.getElementById("taskKindCaseBtn");
  const taskKindGeneralBtn = document.getElementById("taskKindGeneralBtn");

  let assignees = [];
  let sections = [];
  let clients = [];
  let assigneeNames = {};
  let isAdminUser = false;
  let isAdminOnly = false;
  let isSectionManager = false;
  let isSubsectionLead = false;
  let canCreateTasks = false;
  let canAssignTaskToOthers = false;
  let caseInboxMode = new URLSearchParams(window.location.search).get("inbox") === "1" ? "inbox" : "all";
  let libraryPickerTarget = null;
  let libraryPickerItems = [];
  let libraryPickerTotal = 0;
  let libraryPickerOffset = 0;
  let libraryPickerLoading = false;
  const LIBRARY_PAGE_SIZE = 25;
  let dashboardUser = null;
  let dashboardData = null;
  let archivedCases = [];
  let taskDateMode = "today";
  let taskScopeMode = "mine";
  let taskKindMode = "all";
  let generalAssignees = null;
  let addTaskKind = "case";
  let selectedTaskDate = Portal.formatDateInput(new Date());

  function badge(status) {
    const valid = ["active", "finished", "open", "done", "missed", "archived"];
    if (!valid.includes(status)) return "";
    const cls =
      status === "active"
        ? "portal-badge--active"
        : status === "finished" || status === "done"
          ? "portal-badge--finished"
          : status === "missed"
            ? "portal-badge--missed"
            : "portal-badge--open";
    return `<span class="portal-badge ${cls}">${Portal.statusLabel(status)}</span>`;
  }

  function showMoreBtn(action, id, label = "عرض") {
    return `<button type="button" class="portal-link-btn" data-action="${action}" data-id="${Portal.escapeHtml(id)}">${Portal.escapeHtml(label)}</button>`;
  }

  function caseInfoLink(id, label = "عرض") {
    return `<a class="portal-quick-btn portal-quick-btn--info" href="case.html?id=${encodeURIComponent(id)}" title="${Portal.escapeHtml(label)}" aria-label="${Portal.escapeHtml(label)}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6" stroke-linecap="round" />
        <circle cx="12" cy="8" r="1" fill="currentColor" stroke="none" />
      </svg>
    </a>`;
  }

  function infoIconBtn(action, id, label = "التفاصيل") {
    return `<button type="button" class="portal-quick-btn portal-quick-btn--info" data-action="${action}" data-id="${Portal.escapeHtml(id)}" title="${Portal.escapeHtml(label)}" aria-label="${Portal.escapeHtml(label)}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6" stroke-linecap="round" />
        <circle cx="12" cy="8" r="1" fill="currentColor" stroke="none" />
      </svg>
    </button>`;
  }

  function archiveIconBtn(action, id) {
    return `<button type="button" class="portal-quick-btn" data-action="${action}" data-id="${Portal.escapeHtml(id)}" title="أرشفة" aria-label="أرشفة">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <path d="M4 7h16v3H4V7Z" stroke-linejoin="round" />
        <path d="M6 10v8h12v-8" stroke-linejoin="round" />
        <path d="M10 14h4" stroke-linecap="round" />
      </svg>
    </button>`;
  }

  function taskQuickActions(task) {
    if (task.status === "missed") {
      return `<div class="portal-quick-actions">${infoIconBtn("show-task", task.id)}</div>`;
    }
    const checkActive = task.status === "done" ? " is-active" : "";
    const missActive = task.status === "open" ? " is-active" : "";
    return `<div class="portal-quick-actions">
      <button type="button" class="portal-quick-btn portal-quick-btn--done${checkActive}" data-action="task-done" data-id="${Portal.escapeHtml(task.id)}" title="مكتملة" aria-label="مكتملة">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
          <path d="M5 12.5l5 5L19 7" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button type="button" class="portal-quick-btn portal-quick-btn--open${missActive}" data-action="task-incomplete" data-id="${Portal.escapeHtml(task.id)}" title="غير مكتملة" aria-label="غير مكتملة">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
        </svg>
      </button>
      ${infoIconBtn("show-task", task.id)}
    </div>`;
  }

  function renderWelcome(user) {
    if (!welcomeText) return;
    welcomeText.textContent = `${Portal.t("portal.dashboard.welcome", "مرحباً،")} ${user.name}`;
  }

  function renderStats(stats) {
    if (!statsGrid) return;
    const items = [
      [Portal.t("portal.dashboard.stat.activeCases", "قضايا جارية"), stats.activeCases],
      [Portal.t("portal.dashboard.stat.finishedCases", "قضايا موقوفة"), stats.finishedCases],
      [Portal.t("portal.dashboard.stat.archivedCases", "قضايا محفوظة"), stats.archivedCases],
      [Portal.t("portal.dashboard.stat.openTasks", "مهام مفتوحة"), stats.openTasks],
    ];
    statsGrid.innerHTML = items
      .map(
        ([label, value]) =>
          `<div class="portal-stat"><strong>${Portal.formatNumber(value)}</strong><span>${label}</span></div>`
      )
      .join("");
  }

  function emptyState(message) {
    return `<li class="portal-list-empty"><div class="portal-empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <path d="M4 8h16M4 8l1.5 10h13L20 8M9 12h6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <p>${message}</p>
    </div></li>`;
  }

  function normalizeSearch(value) {
    return String(value || "").trim().toLowerCase();
  }

  function filterClients(rows) {
    const q = normalizeSearch(clientsSearch?.value);
    if (!q) return rows;
    return rows.filter((client) => {
      const relatedCases = (dashboardData?.cases || []).filter((c) => c.client_id === client.id);
      return Portal.matchesSearch(
        [
          client.name,
          client.phone,
          client.email,
          client.address,
          ...relatedCases.flatMap((c) => [c.title, c.case_number, c.opponent_name, c.notes]),
        ],
        q
      );
    });
  }

  function caseSectionLabel(c) {
    if (c?.section_name) return c.section_name;
    if (c?.section_id) return c.section_id;
    return "صندوق الوارد";
  }

  function isStaffInboxCase(c) {
    return Boolean(isAdminUser && c && !c.section_id && c.status !== "archived");
  }

  function assignSectionBtn(id) {
    return `<button type="button" class="btn" data-action="assign-case-section" data-id="${Portal.escapeHtml(id)}">تعيين إلى الأقسام</button>`;
  }

  function setEditCaseDialogMode(assignSection) {
    const dialog = document.getElementById("editCaseDialog");
    const form = document.getElementById("editCaseForm");
    const titleEl = dialog?.querySelector("h2");
    const submitBtn = dialog?.querySelector('button[type="submit"]');
    if (form) form.dataset.assignSection = assignSection ? "1" : "";
    if (titleEl) titleEl.textContent = assignSection ? "تعيين إلى الأقسام" : "تعديل القضية";
    if (submitBtn) submitBtn.textContent = assignSection ? "تعيين" : "حفظ التعديلات";
  }

  function filterCases(rows) {
    let filtered = [...rows];
    if (pageType === "cases" && isAdminUser && caseInboxMode === "inbox") {
      filtered = filtered.filter((c) => !c.section_id);
    }
    const q = normalizeSearch(casesSearch?.value);
    if (!q) return filtered;
    return filtered.filter((c) => {
      const attachmentText = (Array.isArray(c.attachments) ? c.attachments : []).flatMap((item) => [
        item?.label,
        item?.originalName,
      ]);
      return Portal.matchesSearch(
        [
          c.case_number,
          c.opponent_name,
          c.title,
          c.client_name,
          c.client_phone,
          caseSectionLabel(c),
          c.subsection_name,
          c.lawyer_name,
          assigneeNames[c.assigned_to],
          c.notes,
          Portal.statusLabel(c.status),
          ...attachmentText,
        ],
        q
      );
    });
  }

  function filterTasks(rows) {
    let filtered = [...rows];

    if ((isAdminUser || isSectionManager || isSubsectionLead) && pageType === "tasks" && taskScopeMode === "mine" && dashboardUser?.id) {
      filtered = filtered.filter((t) => t.assigned_to === dashboardUser.id);
    }

    if (pageType === "tasks" && taskKindMode === "general") {
      filtered = filtered.filter((t) => t.kind === "general");
    } else if (pageType === "tasks" && taskKindMode === "case") {
      filtered = filtered.filter((t) => t.kind !== "general");
    }

    if (taskDateMode === "today") {
      filtered = filtered.filter((t) => {
        if (!t.due_at) return Portal.sameCalendarDay(t.created_at, selectedTaskDate);
        return Portal.sameCalendarDay(t.due_at, selectedTaskDate);
      });
    }

    const status = taskStatusFilter?.value || "";
    if (status) {
      filtered = filtered.filter((t) => t.status === status);
    }

    const assignee = taskAssigneeFilter?.value || "";
    if (assignee) {
      filtered = filtered.filter((t) => t.assigned_to === assignee);
    }

    const q = normalizeSearch(tasksSearch?.value);
    if (q) {
      filtered = filtered.filter((t) => {
        const assigneeName = assigneeNames[t.assigned_to] || t.assignee_name || "";
        return Portal.matchesSearch(
          [t.title, t.case_title, t.case_number, t.client_name, t.incomplete_reason, assigneeName, Portal.statusLabel(t.status)],
          q
        );
      });
    }

    return filtered;
  }

  function clearListObserver() {
    listObserver?.disconnect();
    listObserver = null;
  }

  function paintLazyList(listEl, itemHtml) {
    clearListObserver();
    if (!listEl) return;
    let shown = 0;

    const paint = () => {
      listObserver?.disconnect();
      listObserver = null;
      const slice = itemHtml.slice(shown, shown + LIST_PAGE_SIZE);
      listEl.querySelector(":scope > .portal-list-sentinel")?.remove();
      if (shown === 0) listEl.innerHTML = "";
      if (slice.length) listEl.insertAdjacentHTML("beforeend", slice.join(""));
      shown += slice.length;
      if (shown >= itemHtml.length) return;
      listEl.insertAdjacentHTML(
        "beforeend",
        `<li class="portal-list-sentinel" role="status"><span class="portal-lazy-spinner" aria-hidden="true"></span><span>جاري التحميل...</span></li>`
      );
      const sentinel = listEl.querySelector(":scope > .portal-list-sentinel");
      if (!sentinel || !("IntersectionObserver" in window)) {
        listEl.insertAdjacentHTML("beforeend", itemHtml.slice(shown).join(""));
        sentinel?.remove();
        return;
      }
      listObserver = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        listObserver?.disconnect();
        listObserver = null;
        window.setTimeout(paint, 280);
      }, { rootMargin: "48px" });
      listObserver.observe(sentinel);
    };

    paint();
  }

  function renderClients(clientRows, listEl = clientsList) {
    if (!listEl) return;
    const rows = pageType === "clients" ? filterClients(clientRows) : clientRows;
    if (!rows.length) {
      clearListObserver();
      listEl.innerHTML = emptyState(
        clientRows.length ? "لا توجد نتائج مطابقة للبحث." : "لا يوجد موكلون بعد. أضف موكلاً أولاً."
      );
      return;
    }
    paintLazyList(
      listEl,
      rows.map(
        (client) => `<li class="portal-list-item" data-action="show-client" data-id="${Portal.escapeHtml(client.id)}">
          <div class="portal-list-item__row">
            <div class="portal-list-item__content">
              <div class="portal-list-item__head">
                <strong>${Portal.escapeHtml(client.name)}</strong>
              </div>
              ${
                client.email
                  ? `<span class="portal-list-item__meta">${Portal.escapeHtml(client.email)}</span>`
                  : ""
              }
            </div>
            ${showMoreBtn("show-client", client.id)}
          </div>
        </li>`
      )
    );
  }

  function renderCases(cases, listEl = casesList) {
    if (!listEl) return;
    const usesCaseFilter = pageType === "cases" || pageType === "archived";
    const rows = usesCaseFilter ? filterCases(cases) : cases;
    if (!rows.length) {
      const emptyMsg =
        pageType === "archived"
          ? cases.length
            ? "لا توجد نتائج مطابقة للبحث."
            : "لا توجد قضايا مؤرشفة."
          : normalizeSearch(casesSearch?.value)
            ? "لا توجد نتائج مطابقة للبحث."
            : caseInboxMode === "inbox"
              ? "لا توجد قضايا في صندوق الوارد."
              : Portal.t("portal.dashboard.noCases", "لا توجد قضايا معينة بعد.");
      clearListObserver();
      listEl.innerHTML = emptyState(emptyMsg);
      return;
    }
    const assigned = Portal.t("portal.dashboard.assignedTo", "معيّنة إلى:");
    paintLazyList(
      listEl,
      rows.map((c) => {
        const assigneeLine =
          (isAdminUser || isSectionManager) && c.assigned_to && (assigneeNames[c.assigned_to] || c.lawyer_name)
            ? `${assigned} ${Portal.escapeHtml(assigneeNames[c.assigned_to] || c.lawyer_name)}`
            : "";
        const sectionLine = `القسم: ${Portal.escapeHtml([caseSectionLabel(c), c.subsection_name].filter(Boolean).join(" — "))}`;
        const clientLine = c.client_name ? `الموكل: ${Portal.escapeHtml(c.client_name)}` : "";
        const opponentLine = c.opponent_name ? `الخصم: ${Portal.escapeHtml(c.opponent_name)}` : "";
        const numberLine = c.case_number ? Portal.escapeHtml(c.case_number) : Portal.escapeHtml(c.title);
        return `<li class="portal-list-item" data-action="show-case" data-id="${Portal.escapeHtml(c.id)}">
          <div class="portal-list-item__row">
            <div class="portal-list-item__content">
              <div class="portal-list-item__head">
                <strong>${numberLine}</strong>
                ${badge(c.status)}
              </div>
              ${clientLine ? `<span class="portal-list-item__assignee">${clientLine}</span>` : ""}
              ${opponentLine ? `<span class="portal-list-item__assignee">${opponentLine}</span>` : ""}
              ${sectionLine ? `<span class="portal-list-item__assignee">${sectionLine}</span>` : ""}
              ${assigneeLine ? `<span class="portal-list-item__assignee">${assigneeLine}</span>` : ""}
            </div>
            <div class="portal-list-item__actions">
              ${caseInfoLink(c.id, "عرض")}
              ${isAdminOnly && c.status !== "archived" ? archiveIconBtn("archive-case", c.id) : ""}
            </div>
          </div>
        </li>`;
      })
    );
  }

  function renderTasks(tasks, listEl = tasksList) {
    if (!listEl) return;
    const rows = pageType === "tasks" ? filterTasks(tasks) : tasks;
    if (!rows.length) {
      const hasFilters =
        pageType === "tasks" &&
        (taskDateMode === "today" ||
          tasksSearch?.value ||
          taskStatusFilter?.value ||
          taskAssigneeFilter?.value ||
          taskKindMode !== "all" ||
          ((isAdminUser || isSectionManager || isSubsectionLead) && taskScopeMode === "mine"));
      const emptyMsg = hasFilters
        ? "لا توجد مهام مطابقة للبحث أو التاريخ المحدد."
        : Portal.t("portal.dashboard.noTasks", "لا توجد مهام بعد.");
      clearListObserver();
      listEl.innerHTML = emptyState(emptyMsg);
      return;
    }
    const due = Portal.t("portal.dashboard.due", "موعد:");
    paintLazyList(
      listEl,
      rows.map((t) => {
        const assignmentLine = taskAssignmentHtml(t);
        const assigneeLine = assignmentLine || "";
        const statusClass =
          t.status === "done"
            ? "portal-list-item--done"
            : t.status === "missed"
              ? "portal-list-item--missed"
              : "portal-list-item--open";
        return `<li class="portal-list-item ${statusClass}" data-action="show-task" data-id="${Portal.escapeHtml(t.id)}">
          <div class="portal-list-item__row">
            <div class="portal-list-item__content">
              <div class="portal-list-item__head">
                <strong>${Portal.escapeHtml(t.title)}</strong>
                ${badge(t.status)}
              </div>
              ${assigneeLine ? `<span class="portal-list-item__assignee">${assigneeLine}</span>` : ""}
              <span class="portal-list-item__meta">${Portal.escapeHtml(taskCaseLabel(t))}${t.due_at ? ` — ${due} ${Portal.formatTaskDue(t.due_at)}` : ""}</span>
            </div>
            ${taskQuickActions(t)}
          </div>
        </li>`;
      })
    );
  }

  function fillClientSelectOptions(select, selectedId = null, allowEmpty = false) {
    if (!select) return;
    const emptyOption = allowEmpty
      ? `<option value=""${!selectedId ? " selected" : ""}>بدون موكل</option>`
      : "";
    if (!clients.length) {
      if (allowEmpty) {
        select.disabled = false;
        select.innerHTML = emptyOption;
        return;
      }
      select.innerHTML = '<option value="">لا يوجد موكلون — أضف موكلاً أولاً</option>';
      select.disabled = true;
      return;
    }
    select.disabled = false;
    select.innerHTML =
      emptyOption +
      clients
        .map((c) => {
          const selected = selectedId === c.id ? " selected" : "";
          return `<option value="${c.id}"${selected}>${Portal.escapeHtml(c.name)}</option>`;
        })
        .join("");
  }

  function fillClientSelect() {
    fillClientSelectOptions(caseClientSelect, "", isAdminOnly);
    if (caseClientSelect) caseClientSelect.required = !isAdminOnly;
  }

  function knownSections() {
    return sections.length
      ? sections
      : [
          { id: "section-1", name: "قسم 1" },
          { id: "section-2", name: "قسم 2" },
          { id: "section-3", name: "قسم 3" },
          { id: "section-4", name: "قسم 4" },
        ];
  }

  function subsectionsForSection(sectionId) {
    const row = knownSections().find((item) => item.id === sectionId);
    if (row?.subsections?.length) return row.subsections;
    if (["section-1", "section-2", "section-3", "section-4"].includes(sectionId)) {
      return [
        { id: "civil", name: "مدني" },
        { id: "criminal", name: "جنائي" },
        { id: "personal_status", name: "أحوال شخصية" },
        { id: "commercial", name: "تجاري" },
      ];
    }
    return [];
  }

  function fillSubsectionSelect(select, sectionId, selectedId = "") {
    if (!select) return;
    const rows = subsectionsForSection(sectionId);
    select.innerHTML =
      `<option value="">اختر القسم الفرعي</option>` +
      rows
        .map((item) => {
          const selected = selectedId === item.id ? " selected" : "";
          return `<option value="${Portal.escapeHtml(item.id)}"${selected}>${Portal.escapeHtml(item.name)}</option>`;
        })
        .join("");
    if (selectedId) select.value = selectedId;
  }

  function syncSubsectionField(sectionSelect, field, select, selectedId = "", sectionIdOverride = "") {
    const sectionId = sectionIdOverride || sectionSelect?.value || "";
    const rows = subsectionsForSection(sectionId);
    if (field) field.hidden = !rows.length;
    if (select) {
      select.required = Boolean(rows.length);
      fillSubsectionSelect(select, sectionId, rows.length ? selectedId : "");
    }
  }

  function fillSectionSelectOptions(select, selectedId = null, { requireSection = false } = {}) {
    if (!select) return;
    const rows = knownSections();
    const inboxSelected = !requireSection && !selectedId;
    const placeholder = requireSection
      ? `<option value="">اختر القسم</option>`
      : `<option value=""${inboxSelected ? " selected" : ""}>صندوق الوارد</option>`;
    select.required = requireSection;
    select.innerHTML =
      placeholder +
      rows
        .map((section) => {
          const selected = selectedId === section.id ? " selected" : "";
          const managerName = section.manager?.name ? ` — ${section.manager.name}` : " — بدون مدير";
          return `<option value="${Portal.escapeHtml(section.id)}"${selected}>${Portal.escapeHtml(section.name)}${Portal.escapeHtml(managerName)}</option>`;
        })
        .join("");
    if (requireSection && selectedId) select.value = selectedId;
  }

  function isSelfAssignee(id) {
    return Boolean(id && dashboardUser?.id && String(id) === String(dashboardUser.id));
  }

  function assigneeOptionText(user) {
    const role = Portal.roleLabel(user?.role || dashboardUser?.role || "lawyer");
    if (isSelfAssignee(user?.id)) return `لنفسي — ${role}`;
    return `${user.name} — ${role}`;
  }

  function fillAssigneeSelectOptions(select, selectedId = null) {
    if (!select) return;
    select.innerHTML = assignees
      .map((u) => {
        const selected = selectedId === u.id ? " selected" : "";
        return `<option value="${u.id}"${selected}>${Portal.escapeHtml(assigneeOptionText(u))}</option>`;
      })
      .join("");

    if (selectedId && ![...select.options].some((option) => option.value === selectedId)) {
      const name = isSelfAssignee(selectedId) ? "لنفسي" : assigneeNames[selectedId];
      if (name) {
        const option = document.createElement("option");
        option.value = selectedId;
        option.textContent = name;
        option.selected = true;
        select.append(option);
      }
    }
  }

  function fillAssigneeSelect(select) {
    fillAssigneeSelectOptions(select);
  }

  function taskAssigneesForCase(caseId) {
    if (!isSubsectionLead) return assignees;
    const caseRow = (dashboardData?.cases || []).find((item) => item.id === caseId);
    if (!caseRow?.subsection_id) return [];
    return assignees.filter(
      (user) =>
        user.subsection_id === caseRow.subsection_id &&
        (!user.section_id || user.section_id === caseRow.section_id)
    );
  }

  function fillTaskAssigneeSelect(select, selectedId = null, caseId = null, options = null) {
    if (!select) return;
    const source =
      options?.source ||
      (isSubsectionLead ? taskAssigneesForCase(caseId || taskCaseSelect?.value) : assignees);
    const selfId = options?.includeSelf === false ? "" : dashboardUser?.id || "";
    const selfOption = selfId
      ? `<option value="${Portal.escapeHtml(selfId)}">${Portal.escapeHtml(
          assigneeOptionText({ id: selfId, role: dashboardUser.role })
        )}</option>`
      : "";
    const teamOptions = source
      .filter((u) => u.id !== selfId)
      .map((u) => `<option value="${u.id}">${Portal.escapeHtml(assigneeOptionText(u))}</option>`)
      .join("");
    select.innerHTML = `<option value="" disabled${selectedId ? "" : " selected"}>اختر المعيّن</option>${selfOption}${teamOptions}`;

    const targetId = selectedId || null;
    if (!targetId) return;

    if (![...select.options].some((option) => option.value === targetId)) {
      const label = isSelfAssignee(targetId) ? "لنفسي" : assigneeNames[targetId] || "معيّن سابق";
      select.insertAdjacentHTML(
        "beforeend",
        `<option value="${Portal.escapeHtml(targetId)}">${Portal.escapeHtml(label)}</option>`
      );
    }
    select.value = targetId;
  }

  function syncTaskAssigneeFromCase(caseId) {
    if ((!isAdminUser && !isSubsectionLead) || !taskAssigneeSelect || !caseId) return;
    if (isSubsectionLead) {
      fillTaskAssigneeSelect(taskAssigneeSelect, null, caseId);
      return;
    }
    const caseRow = (dashboardData?.cases || []).find((item) => item.id === caseId);
    if (!caseRow?.section_id) return;
    const manager = assignees.find((user) => user.section_id === caseRow.section_id);
    if (manager) fillTaskAssigneeSelect(taskAssigneeSelect, manager.id);
  }

  function fillTaskAssigneeFilter() {
    if ((!isAdminUser && !isSectionManager && !isSubsectionLead) || !taskAssigneeFilter) return;
    taskAssigneeFilter.innerHTML =
      `<option value="">الكل</option>` +
      assignees
        .map((u) => `<option value="${u.id}">${Portal.escapeHtml(u.name)}</option>`)
        .join("");
  }

  function casePickerLabel(c) {
    const number = String(c?.case_number || "").trim();
    let client = String(c?.client_name || "").trim();
    if (!client && c?.client_id) {
      client = String(clients.find((row) => row.id === c.client_id)?.name || "").trim();
    }
    if (number && client) return `${number} — ${client}`;
    return client || number || "قضية";
  }

  function taskCaseLabel(task) {
    if (task?.kind === "general") return "مهمة عامة";
    const match = (dashboardData?.cases || []).find((item) => item.id === task?.case_id);
    if (match) return casePickerLabel(match);
    return task?.case_title || "—";
  }

  function fillCaseSelect() {
    if (!taskCaseSelect) return;
    const cases = dashboardData?.cases || [];
    if (!cases.length) {
      taskCaseSelect.innerHTML = '<option value="">لا توجد قضايا بعد</option>';
      taskCaseSelect.disabled = true;
      return;
    }
    taskCaseSelect.disabled = false;
    taskCaseSelect.innerHTML = cases
      .map((c) => `<option value="${c.id}">${Portal.escapeHtml(casePickerLabel(c))}</option>`)
      .join("");
  }

  async function renderTaskCaseAttachmentPicks(caseId, options = {}) {
    const wrapId = options.wrapId || "taskCaseAttachmentsWrap";
    const listId = options.listId || "taskCaseAttachmentsList";
    const selectedIds = new Set(options.selectedIds || []);
    const checkboxName = options.checkboxName || "task_attachment_ids";
    const wrap = document.getElementById(wrapId);
    const list = document.getElementById(listId);
    if (!wrap || !list) return;

    if (!caseId) {
      wrap.hidden = true;
      list.innerHTML = "";
      return;
    }

    let attachments = [];
    try {
      const data = await Portal.request(`/dashboard/cases/${caseId}`);
      attachments = (data.case?.attachments || []).filter(isSavedAttachment);
    } catch {
      const localCase = (dashboardData?.cases || []).find((c) => c.id === caseId);
      attachments = (localCase?.attachments || []).filter(isSavedAttachment);
    }

    if (!attachments.length) {
      wrap.hidden = true;
      list.innerHTML = "";
      return;
    }

    wrap.hidden = false;
    list.innerHTML = attachments
      .map(
        (item) =>
          `<label class="portal-task-attachment-pick">
            <input type="checkbox" name="${Portal.escapeHtml(checkboxName)}" value="${Portal.escapeHtml(item.id)}"${selectedIds.has(item.id) ? " checked" : ""} />
            <span>${Portal.escapeHtml(item.label || item.originalName || item.filename || "مرفق")}</span>
          </label>`
      )
      .join("");
  }

  async function loadAssignees() {
    const path = isAdminUser ? "/admin/assignees" : "/dashboard/assignees";
    try {
      const data = await Portal.request(path);
      assignees = data.users || [];
    } catch {
      assignees = [];
    }
    assigneeNames = Object.fromEntries(assignees.map((u) => [u.id, u.name]));
    if (dashboardUser) {
      assigneeNames[dashboardUser.id] = dashboardUser.name;
    }
    try {
      if (isAdminUser || isSectionManager) {
        const sectionData = await Portal.request("/sections");
        sections = sectionData.sections || [];
        for (const section of sections) {
          if (section.manager?.id) assigneeNames[section.manager.id] = section.manager.name;
          for (const member of section.members || []) {
            assigneeNames[member.id] = member.name;
          }
        }
      }
    } catch {
      sections = [];
    }
    if (isAdminUser) {
      fillSectionSelectOptions(caseSectionSelect);
      fillSectionSelectOptions(document.getElementById("editCaseSectionSelect"));
      fillTaskAssigneeSelect(taskAssigneeSelect);
      fillTaskAssigneeFilter();
    }
    if (isSectionManager) {
      fillAssigneeSelectOptions(document.getElementById("editCaseAssigneeSelect"));
      fillTaskAssigneeSelect(taskAssigneeSelect);
      fillTaskAssigneeFilter();
    }
    if (isSubsectionLead) {
      fillTaskAssigneeSelect(taskAssigneeSelect);
      fillTaskAssigneeFilter();
    }
  }

  function syncClientsFromDashboard() {
    clients = dashboardData?.clients || [];
    fillClientSelect();
    if (isAdminUser) {
      renderClients(clients);
    }
  }

  function detailRow(label, value) {
    if (!value) return "";
    return `<div class="portal-detail-row"><span>${label}</span><strong>${value}</strong></div>`;
  }

  function clientDocumentRow(label, doc) {
    if (!doc?.id || !(doc.filename || doc.url)) {
      return detailRow(label, "—");
    }
    return `<div class="portal-detail-row portal-detail-row--file"><span>${label}</span><strong><ul class="portal-task-attachment-list">${renderTaskAttachmentListItem(doc)}</ul></strong></div>`;
  }

  function taskAssignmentHtml(task) {
    const name =
      ((isAdminUser || isSectionManager) && task.assigned_to && assigneeNames[task.assigned_to]) ||
      task.assignee_name ||
      "";
    if (!name) return "";
    const when = Portal.formatAssignmentStamp(task.assigned_at || task.created_at);
    return when ? `${Portal.escapeHtml(name)} @ ${when}` : Portal.escapeHtml(name);
  }

  function deleteBtn(action, id, label = "حذف") {
    return `<button type="button" class="portal-detail-icon portal-detail-icon--danger" data-action="${action}" data-id="${id}" title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M8 7l1 13h6l1-13" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  }

  function editBtn(action, id, label = "تعديل") {
    return `<button type="button" class="portal-detail-icon" data-action="${action}" data-id="${id}" title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z" stroke-linejoin="round"/><path d="M13.5 6.5l3 3" stroke-linecap="round"/></svg></button>`;
  }

  function archiveBtn(action, id, label = "أرشفة") {
    return `<button type="button" class="portal-btn-ghost portal-btn-ghost--sm portal-btn-archive" data-action="${action}" data-id="${id}">${label}</button>`;
  }

  function askDeleteConfirm(type) {
    const messages = {
      client: "سيتم حذف الموكل وجميع القضايا والمهمات المرتبطة به. هل تريد المتابعة؟",
      case: "سيتم حذف القضية وجميع المهام المرتبطة بها. هل تريد المتابعة؟",
      task: "هل أنت متأكد من حذف هذه المهمة؟",
    };
    confirmDeleteMessage.textContent = messages[type];
    return new Promise((resolve) => {
      const onCancel = () => {
        cleanup();
        resolve(false);
      };
      const onOk = () => {
        cleanup();
        resolve(true);
      };
      const cleanup = () => {
        confirmDeleteCancel.removeEventListener("click", onCancel);
        confirmDeleteOk.removeEventListener("click", onOk);
        confirmDeleteDialog.close();
      };
      confirmDeleteCancel.addEventListener("click", onCancel);
      confirmDeleteOk.addEventListener("click", onOk);
      confirmDeleteDialog.showModal();
    });
  }

  function askArchiveConfirm() {
    const titleEl = confirmDeleteDialog.querySelector("h2");
    const previousTitle = titleEl.textContent;
    const previousOkLabel = confirmDeleteOk.textContent;
    const previousOkClass = confirmDeleteOk.className;

    titleEl.textContent = "تأكيد الأرشفة";
    confirmDeleteMessage.textContent =
      "سيتم أرشفة القضية وإخفاؤها من القوائم النشطة. ستبقى في صفحة المؤرشفة. هل تريد المتابعة؟";
    confirmDeleteOk.textContent = "أرشفة";
    confirmDeleteOk.className = "btn";

    return new Promise((resolve) => {
      const onCancel = () => {
        cleanup();
        resolve(false);
      };
      const onOk = () => {
        cleanup();
        resolve(true);
      };
      const cleanup = () => {
        confirmDeleteCancel.removeEventListener("click", onCancel);
        confirmDeleteOk.removeEventListener("click", onOk);
        titleEl.textContent = previousTitle;
        confirmDeleteOk.textContent = previousOkLabel;
        confirmDeleteOk.className = previousOkClass;
        confirmDeleteDialog.close();
      };
      confirmDeleteCancel.addEventListener("click", onCancel);
      confirmDeleteOk.addEventListener("click", onOk);
      confirmDeleteDialog.showModal();
    });
  }

  function closeDetailDialog() {
    if (detailDialog?.open) detailDialog.close();
  }

  function caseDetailRoot() {
    if (pageType === "case") return document.getElementById("casePageBody") || detailDialogBody;
    return detailDialogBody;
  }

  function arrangeCasePage(root) {
    const detail = root.querySelector(".portal-detail");
    if (!detail || detail.querySelector(".portal-case-layout")) return;
    detail.classList.add("portal-case-sheet");
    const head = detail.querySelector(".portal-detail-head");
    const cta = detail.querySelector(".portal-detail-cta");
    const alert = detail.querySelector("#caseDetailAlert");
    const layout = document.createElement("div");
    layout.className = "portal-case-layout";
    const facts = document.createElement("section");
    facts.className = "portal-case-facts";
    const work = document.createElement("section");
    work.className = "portal-case-work";
    const nodes = [...detail.children].filter((el) => el !== head && el !== cta && el !== alert);
    let inWork = false;
    for (const node of nodes) {
      if (node.matches?.("h3") && (node.textContent || "").includes("مستجدات")) inWork = true;
      (inWork ? work : facts).appendChild(node);
    }
    layout.append(facts, work);
    if (alert) detail.insertBefore(layout, alert);
    else detail.append(layout);
    detail.querySelectorAll("#closeDetailBtn").forEach((btn) => btn.remove());
    const titleInput = head?.querySelector("#caseNumberInput");
    const title = (titleInput?.value || head?.querySelector("h2")?.textContent || "").trim();
    if (title) document.title = `مكتب الجيار و زين | ${title}`;
  }

  async function archiveCaseEntity(id) {
    if (!id) return;
    const confirmed = await askArchiveConfirm();
    if (!confirmed) return;

    try {
      await Portal.request(`/dashboard/cases/${id}/archive`, { method: "POST" });
      closeDetailDialog();
      await refresh();
    } catch (error) {
      const alertEl = document.getElementById("caseDetailAlert");
      if (alertEl) Portal.showAlert(alertEl, error.message);
      else window.alert(error.message);
    }
  }

  async function deleteEntity(type, id) {
    if (!id) return;
    if (isAdminUser && !isAdminOnly) return;
    const confirmed = await askDeleteConfirm(type);
    if (!confirmed) return;

    const endpoints = {
      client: `/admin/clients/${id}`,
      case: `/admin/cases/${id}`,
      task: `/dashboard/tasks/${id}`,
    };

    try {
      await Portal.request(endpoints[type], { method: "DELETE" });
      closeDetailDialog();
      await refresh();
    } catch (error) {
      const alertId =
        type === "client" ? "clientDetailAlert" : type === "case" ? "caseDetailAlert" : "taskDetailAlert";
      const alertEl = document.getElementById(alertId);
      if (alertEl) Portal.showAlert(alertEl, error.message);
      else window.alert(error.message);
    }
  }

  async function openClientDetail(clientId) {
    detailDialogBody.innerHTML = `<p class="portal-detail-loading">جاري التحميل...</p>`;
    detailDialog.showModal();
    try {
      const data = await Portal.request(`/dashboard/clients/${clientId}`);
      const { client, cases } = data;
      const casesHtml = cases.length
        ? `<ul class="portal-detail-list">${cases
            .map(
              (c) =>
                `<li><button type="button" class="portal-inline-link" data-action="show-case" data-id="${c.id}">${Portal.escapeHtml(c.title)}</button> ${badge(c.status)}</li>`
            )
            .join("")}</ul>`
        : `<p class="portal-detail-empty">لا توجد قضايا مرتبطة بهذا الموكل.</p>`;
      detailDialogBody.innerHTML = `
        <div class="portal-detail" data-client-id="${client.id}">
          <div class="portal-detail-head portal-detail-head--client">
            <div class="portal-detail-title-block">
              <span class="portal-detail-label">اسم الموكل</span>
              <p class="portal-detail-name">${Portal.escapeHtml(client.name)}</p>
            </div>
            <div class="portal-detail-head-actions">
              ${isAdminOnly ? `<button type="button" class="portal-detail-icon" data-action="edit-client" data-id="${Portal.escapeHtml(client.id)}" title="تعديل" aria-label="تعديل"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z" stroke-linejoin="round"/><path d="M13.5 6.5l3 3" stroke-linecap="round"/></svg></button>` : ""}
              ${isAdminOnly ? `<button type="button" class="portal-detail-icon portal-detail-icon--danger" data-action="delete-client" data-id="${Portal.escapeHtml(client.id)}" title="حذف" aria-label="حذف"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M8 7l1 13h6l1-13" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ""}
              <button type="button" class="portal-detail-icon" id="closeDetailBtn" title="إغلاق" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg></button>
            </div>
          </div>
          ${detailRow("الهاتف", client.phone ? Portal.escapeHtml(client.phone) : "—")}
          ${detailRow(
            "البريد الإلكتروني",
            client.email
              ? `<a href="mailto:${Portal.escapeHtml(client.email)}" dir="ltr">${Portal.escapeHtml(client.email)}</a>`
              : "—"
          )}
          ${detailRow("العنوان", client.address ? Portal.escapeHtml(client.address) : "—")}
          ${clientDocumentRow("صورة التوكيل", client.poa_document)}
          ${clientDocumentRow("صورة البطاقة", client.id_document)}
          <h3 class="portal-detail-subtitle">القضايا المرتبطة</h3>
          ${casesHtml}
          <div id="clientDetailAlert" class="portal-alert portal-alert--error" hidden></div>
        </div>`;
    } catch (error) {
      detailDialogBody.innerHTML = `<p class="portal-alert portal-alert--error">${Portal.escapeHtml(error.message)}</p>`;
    }
  }

  function isSavedAttachment(item) {
    return Boolean(item?.id && (item.filename || item.url));
  }

  function safeExternalUrl(url) {
    const value = String(url || "").trim();
    if (!value) return "";
    try {
      const parsed = new URL(value, window.location.origin);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
      return parsed.href;
    } catch {
      return "";
    }
  }

  function attachmentHref(item) {
    const api = typeof Portal.apiRoot === "function" ? Portal.apiRoot() : "/api";
    if (item?.filename && item?.id) return `${api}/dashboard/attachments/${encodeURIComponent(item.id)}`;
    return safeExternalUrl(item?.url);
  }

  function attachmentViewHref(item) {
    const href = attachmentHref(item);
    return href ? `${href}?view=1` : "";
  }

  function guessAttachmentMime(mimeType, ...names) {
    const mime = String(mimeType || "").trim().toLowerCase();
    if (mime && mime !== "application/octet-stream") return mime;

    const combined = names.filter(Boolean).join(" ").toLowerCase();
    if (combined.includes(".pdf")) return "application/pdf";
    if (/\.png/.test(combined)) return "image/png";
    if (/\.jpe?g/.test(combined)) return "image/jpeg";
    if (/\.gif/.test(combined)) return "image/gif";
    if (/\.webp/.test(combined)) return "image/webp";
    if (/\.docx$/.test(combined)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (/\.doc$/.test(combined)) return "application/msword";
    if (/\.xlsx$/.test(combined)) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    if (/\.xls$/.test(combined)) return "application/vnd.ms-excel";
    if (/\.txt$/.test(combined)) return "text/plain";
    return mime || "application/octet-stream";
  }

  function previewFetchCredentials() {
    return typeof Portal.apiCredentials === "function" ? Portal.apiCredentials() : "same-origin";
  }

  function isOfficeAttachment(type, ...names) {
    const mime = String(type || "").toLowerCase();
    const combined = names.filter(Boolean).join(" ").toLowerCase();
    return (
      mime.includes("word") ||
      mime.includes("msword") ||
      mime.includes("excel") ||
      mime.includes("spreadsheet") ||
      /\.(docx?|xlsx?)$/i.test(combined)
    );
  }

  function revokePreviewObjectUrl() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
  }

  function renderTaskAttachmentListItem(item) {
    const href = attachmentHref(item);
    const viewHref = attachmentViewHref(item);
    const label = item.label || item.originalName || item.filename || "مرفق";
    const mimeType = item.mimeType || "";
    const originalName = item.originalName || "";
    const filename = item.filename || "";
    const canView = Boolean(viewHref && item.filename);

    return `<li class="portal-task-attachment-item">
      <span class="portal-task-attachment-item__label">${Portal.escapeHtml(label)}</span>
      <div class="portal-task-attachment-item__actions">
        ${
          canView
            ? `<button type="button" class="portal-attachment-view-btn" data-action="view-attachment" data-view-url="${Portal.escapeHtml(viewHref)}" data-mime-type="${Portal.escapeHtml(mimeType)}" data-original-name="${Portal.escapeHtml(originalName)}" data-filename="${Portal.escapeHtml(filename)}" data-label="${Portal.escapeHtml(label)}" aria-label="عرض ${Portal.escapeHtml(label)}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>`
            : ""
        }
        ${
          href
            ? `<a class="portal-attachment-download-link" href="${Portal.escapeHtml(href)}" title="تنزيل" aria-label="تنزيل ${Portal.escapeHtml(label)}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 4v10M8 10l4 4 4-4M5 20h14" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </a>`
            : ""
        }
      </div>
    </li>`;
  }

  async function openAttachmentPreview(viewUrl, mimeType, label, originalName = "", filename = "") {
    if (!viewUrl || !attachmentPreviewDialog || !attachmentPreviewBody || !attachmentPreviewTitle) return;

    attachmentPreviewTitle.textContent = label || "معاينة المرفق";
    attachmentPreviewBody.innerHTML = `<p class="portal-detail-loading">جاري تحميل المعاينة...</p>`;
    attachmentPreviewDialog.showModal();

    const guessedType = guessAttachmentMime(mimeType, originalName, filename, label);

    try {
      const res = await fetch(viewUrl, { credentials: previewFetchCredentials() });
      if (!res.ok) {
        let message = "تعذر فتح المرفق.";
        try {
          const data = await res.json();
          if (data?.error) message = data.error;
        } catch {
          /* ignore non-JSON errors */
        }
        throw new Error(message);
      }

      const blob = await res.blob();
      const type =
        blob.type && blob.type !== "application/octet-stream" ? blob.type : guessedType;
      const downloadName = originalName || filename || label || "attachment";
      revokePreviewObjectUrl();
      previewObjectUrl = URL.createObjectURL(new Blob([blob], { type }));

      if (type.startsWith("image/")) {
        attachmentPreviewBody.innerHTML = `<img class="portal-preview-image" src="${previewObjectUrl}" alt="${Portal.escapeHtml(label || "مرفق")}" />`;
        return;
      }

      if (type === "application/pdf") {
        attachmentPreviewBody.innerHTML = `<iframe class="portal-preview-frame" src="${previewObjectUrl}" title="${Portal.escapeHtml(label || "مرفق")}"></iframe>`;
        return;
      }

      if (type === "text/plain" || type.startsWith("text/")) {
        attachmentPreviewBody.innerHTML = `<pre class="portal-preview-text">${Portal.escapeHtml(await blob.text())}</pre>`;
        return;
      }

      const downloadHref = Portal.escapeHtml(previewObjectUrl);
      const officeHint = isOfficeAttachment(type, originalName, filename, label)
        ? "ملفات Word وExcel لا تُعرض داخل المتصفح."
        : "هذا النوع من الملفات لا يُعرض داخل المتصفح.";
      attachmentPreviewBody.innerHTML = `<div class="portal-preview-fallback">
        <p class="portal-alert">${officeHint} يمكنك تنزيله لفتحه على جهازك.</p>
        <a class="btn" href="${downloadHref}" download="${Portal.escapeHtml(downloadName)}">تنزيل المرفق</a>
      </div>`;
    } catch (error) {
      attachmentPreviewBody.innerHTML = `<p class="portal-alert portal-alert--error">${Portal.escapeHtml(error.message)}</p>`;
    }
  }

  function setupAttachmentPreview() {
    document.getElementById("closeAttachmentPreviewBtn")?.addEventListener("click", () => {
      attachmentPreviewDialog?.close();
    });
    attachmentPreviewDialog?.addEventListener("close", () => {
      revokePreviewObjectUrl();
      if (attachmentPreviewBody) attachmentPreviewBody.innerHTML = "";
    });
  }

  function savedAttachmentRow(item, canDelete = true, canRename = false) {
    const href = attachmentHref(item);
    const viewHref = attachmentViewHref(item);
    const label = item.label || item.originalName || item.filename || "مرفق";
    const mimeType = item.mimeType || "";
    const originalName = item.originalName || "";
    const filename = item.filename || "";
    const canView = Boolean(viewHref && item.filename);
    const nameField = `<span class="portal-attachment-saved-label">${Portal.escapeHtml(label)}</span>`;

    return `<div class="portal-attachment-row portal-attachment-row--saved"
      data-attachment-id="${Portal.escapeHtml(item.id)}"
      data-label="${Portal.escapeHtml(item.label || label)}"
      data-filename="${Portal.escapeHtml(item.filename || "")}"
      data-original-name="${Portal.escapeHtml(item.originalName || "")}"
      data-mime-type="${Portal.escapeHtml(item.mimeType || "")}"
      data-size="${item.size ?? ""}"
      data-url="${Portal.escapeHtml(item.url || "")}"
      data-folder="${Portal.escapeHtml(item.folder || "")}">
      ${nameField}
      <div class="portal-attachment-saved-actions">
        <button type="button" class="portal-detail-icon portal-file-menu-btn" aria-haspopup="menu" aria-expanded="false" aria-label="إجراءات ${Portal.escapeHtml(label)}">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>
        </button>
        <div class="portal-file-menu" role="menu" hidden>
          ${
            canView
              ? `<button type="button" class="portal-file-menu__item" role="menuitem" data-action="view-attachment" data-view-url="${Portal.escapeHtml(viewHref)}" data-mime-type="${Portal.escapeHtml(mimeType)}" data-original-name="${Portal.escapeHtml(originalName)}" data-filename="${Portal.escapeHtml(filename)}" data-label="${Portal.escapeHtml(label)}">معاينة</button>`
              : ""
          }
          ${href ? `<a class="portal-file-menu__item" role="menuitem" href="${Portal.escapeHtml(href)}">تنزيل</a>` : ""}
          ${canRename ? `<button type="button" class="portal-file-menu__item" role="menuitem" data-action="rename-attachment">تعديل</button>` : ""}
          ${canDelete ? `<button type="button" class="portal-file-menu__item portal-file-menu__item--danger portal-attachment-remove" data-saved="1" role="menuitem">حذف</button>` : ""}
        </div>
      </div>
    </div>`;
  }

  function draftAttachmentRow(item = {}, index = 0) {
    const displayName = item.originalName || item.label || item.filename || "";

    return `<div class="portal-attachment-row portal-attachment-row--draft"
      data-index="${index}">
      <input type="text" class="portal-attachment-label" placeholder="اسم المرفق" value="${Portal.escapeHtml(item.label || "")}" />
      <div class="portal-attachment-file-wrap">
        <label class="portal-attachment-file-field" title="اختيار ملف" aria-label="اختيار ملف">
          <span class="portal-attachment-file-btn portal-detail-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 12.5 14.5 6a3 3 0 0 1 4.2 4.2l-7.8 7.8a4.2 4.2 0 0 1-6-6L12.2 5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
          <input type="file" class="portal-attachment-file-input" accept="${Portal.UPLOAD_ACCEPT || ".pdf,.png,.jpg,.jpeg,.gif,.webp,.doc,.docx,.xls,.xlsx,.txt"}" />
        </label>
        <span class="portal-attachment-file-name">${displayName ? Portal.escapeHtml(displayName) : "لم يُرفَع ملف بعد"}</span>
      </div>
      <button type="button" class="portal-detail-icon portal-attachment-remove" title="إزالة" aria-label="إزالة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg></button>
    </div>`;
  }

  function caseAttachmentListHtml(items = [], canDelete = false, canRename = false) {
    if (!items.length) return `<p class="portal-detail-empty">لا توجد مرفقات.</p>`;
    const loose = [];
    const folders = new Map();
    for (const item of items) {
      const folder = String(item.folder || "").trim();
      if (!folder) loose.push(item);
      else {
        if (!folders.has(folder)) folders.set(folder, []);
        folders.get(folder).push(item);
      }
    }
    const folderHtml = [...folders.entries()]
      .map(([name, files]) => {
        const rows = files.map((item) => savedAttachmentRow(item, canDelete, canRename)).join("");
        return `<div class="portal-attachment-folder" data-folder="${Portal.escapeHtml(name)}">
          <button type="button" class="portal-attachment-folder__toggle" aria-expanded="false">
            <svg class="portal-case-files__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <svg class="portal-attachment-folder__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 7.5h6l2 2H21v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11.5z" stroke-linejoin="round"/></svg>
            <span>${Portal.escapeHtml(name)}</span>
            <span dir="ltr">${files.length}</span>
          </button>
          <div class="portal-attachment-folder__files" hidden>${rows}</div>
        </div>`;
      })
      .join("");
    const looseHtml = loose.map((item) => savedAttachmentRow(item, canDelete, canRename)).join("");
    return folderHtml + looseHtml;
  }

  function renderCaseAttachments(attachments = [], canDelete = isAdminUser) {
    const list = document.getElementById("caseAttachmentsList");
    if (!list) return;
    list.innerHTML = caseAttachmentListHtml(attachments, canDelete, isAdminOnly);
    refreshCaseAttachmentCount();
  }

  function closeFileMenus() {
    document.getElementById("addAttachmentBtn")?.setAttribute("aria-expanded", "false");
    document.querySelectorAll(".portal-file-menu").forEach((menu) => {
      menu.hidden = true;
      const btn = menu.parentElement?.querySelector(".portal-file-menu-btn");
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
  }

  function openCaseFilesPanel() {
    const panel = document.getElementById("caseFilesPanel");
    const toggle = document.getElementById("caseFilesToggle");
    if (panel) panel.hidden = false;
    if (toggle) toggle.setAttribute("aria-expanded", "true");
  }

  function showAttachmentName(input, label) {
    if (!input?.isConnected) return;
    const span = document.createElement("span");
    span.className = "portal-attachment-saved-label";
    span.textContent = label;
    input.replaceWith(span);
  }

  function beginCaseAttachmentRename(row) {
    if (!row || row.querySelector(".portal-attachment-name-input")) return;
    const labelEl = row.querySelector(".portal-attachment-saved-label");
    const label = row.dataset.label || labelEl?.textContent || "";
    const input = document.createElement("input");
    input.className = "portal-attachment-name-input";
    input.type = "text";
    input.value = label;
    input.dataset.saved = label;
    input.setAttribute("aria-label", "اسم المرفق");
    input.autocomplete = "off";
    if (labelEl) labelEl.replaceWith(input);
    else row.prepend(input);
    requestAnimationFrame(() => {
      input.focus();
      input.select();
    });
  }

  async function saveCaseAttachmentName(input) {
    if (!input || input.dataset.saving === "1") return;
    const next = input.value.trim();
    const previous = input.dataset.saved || "";
    if (!next || next === previous) {
      showAttachmentName(input, previous);
      return;
    }
    const row = input.closest(".portal-attachment-row");
    const caseId = caseDetailRoot()?.querySelector("[data-case-id]")?.dataset.caseId;
    if (!row || !caseId) return;
    input.dataset.saving = "1";
    row.dataset.label = next;
    const saved = await queueCaseSave(caseId, { skipAttachmentRender: true });
    if (saved === false) {
      row.dataset.label = previous;
      showAttachmentName(input, previous);
    } else {
      const menuBtn = row.querySelector(".portal-file-menu-btn");
      if (menuBtn) menuBtn.setAttribute("aria-label", `إجراءات ${next}`);
      const viewBtn = row.querySelector("[data-action='view-attachment']");
      if (viewBtn) viewBtn.dataset.label = next;
      showAttachmentName(input, next);
    }
    delete input.dataset.saving;
  }

  function refreshCaseAttachmentCount() {
    const el = document.getElementById("caseAttachmentCount");
    const list = document.getElementById("caseAttachmentsList");
    if (!el || !list) return;
    el.textContent = String(list.querySelectorAll(".portal-attachment-row").length);
  }

  function caseEditRow(label, control, field) {
    const attr = field ? ` data-case-field="${field}"` : "";
    return `<div class="portal-detail-row"${attr}><span>${label}</span><strong>${control}</strong></div>`;
  }

  function caseClientSelectHtml(c) {
    const selectedId = c.client?.id || "";
    const rows = [...clients];
    if (selectedId && !rows.some((item) => item.id === selectedId)) {
      rows.unshift({ id: selectedId, name: c.client?.name || "الموكل" });
    }
    const blank = !selectedId ? `<option value="" selected>بدون موكل</option>` : "";
    const options = rows.length
      ? blank +
        rows
          .map(
            (item) =>
              `<option value="${Portal.escapeHtml(item.id)}"${item.id === selectedId ? " selected" : ""}>${Portal.escapeHtml(item.name)}</option>`
          )
          .join("")
      : `${blank}<option value="${Portal.escapeHtml(selectedId)}">${Portal.escapeHtml(c.client?.name || "—")}</option>`;
    return `<select id="caseClientInput" class="portal-case-inline" aria-label="اسم الموكل">${options}</select>`;
  }

  function caseSectionSelectHtml(c) {
    const selectedId = c.section_id || "";
    const options =
      `<option value=""${!selectedId ? " selected" : ""}>صندوق الوارد</option>` +
      knownSections()
        .map((section) => {
          const selected = selectedId === section.id ? " selected" : "";
          return `<option value="${Portal.escapeHtml(section.id)}"${selected}>${Portal.escapeHtml(section.name)}</option>`;
        })
        .join("");
    return `<select id="caseSectionInput" class="portal-case-inline" aria-label="القسم">${options}</select>`;
  }

  function caseStatusSelectHtml(c) {
    const finished = c.status === "finished";
    return `<select id="caseStatusInput" class="portal-case-inline" aria-label="الحالة"><option value="active"${finished ? "" : " selected"}>متداوله</option><option value="finished"${finished ? " selected" : ""}>موقوفه</option></select>`;
  }

  function caseAssigneeSelectHtml(c) {
    const selectedId = c.assigned_to || "";
    let options = assignees
      .map((user) => {
        const selected = user.id === selectedId ? " selected" : "";
        return `<option value="${Portal.escapeHtml(user.id)}"${selected}>${Portal.escapeHtml(user.name)}</option>`;
      })
      .join("");
    if (selectedId && !assignees.some((user) => user.id === selectedId)) {
      const name = c.lawyer?.name || assigneeNames[selectedId] || "المسؤول";
      options += `<option value="${Portal.escapeHtml(selectedId)}" selected>${Portal.escapeHtml(name)}</option>`;
    }
    return `<select id="caseAssigneeInput" class="portal-case-inline" aria-label="المسؤول الحالي">${options}</select>`;
  }

  function caseSubsectionSelectHtml(c, rows) {
    const selectedId = c.subsection_id || "";
    const options = rows
      .map(
        (item) =>
          `<option value="${Portal.escapeHtml(item.id)}"${item.id === selectedId ? " selected" : ""}>${Portal.escapeHtml(item.name)}</option>`
      )
      .join("");
    return `<select id="caseSubsectionInput" class="portal-case-inline" aria-label="القسم الفرعي">${options}</select>`;
  }

  function caseLawyerHtml(c) {
    if (!c.lawyer?.name) return "—";
    return `${Portal.escapeHtml(c.lawyer.name)} (${Portal.escapeHtml(Portal.roleLabel(c.lawyer.role))})`;
  }

  function caseFactRows(c, inlineMode) {
    const text = (label, value, field) => caseEditRow(label, value ? Portal.escapeHtml(value) : "—", field);
    if (inlineMode === "admin") {
      return [
        caseEditRow("الموكل", caseClientSelectHtml(c)),
        caseEditRow(
          "الخصم",
          `<input id="caseOpponentInput" class="portal-case-inline" type="text" value="${Portal.escapeHtml(c.opponent_name || "")}" aria-label="اسم الخصم" autocomplete="off" placeholder="اسم الخصم" />`
        ),
        caseEditRow("القسم", caseSectionSelectHtml(c)),
        c.subsection_name ? text("القسم الفرعي", c.subsection_name, "subsection") : "",
        caseEditRow("المسؤول الحالي", caseLawyerHtml(c), "lawyer"),
        caseEditRow("الحالة", caseStatusSelectHtml(c)),
      ].join("");
    }
    if (inlineMode === "manager") {
      const subs = subsectionsForSection(c.section_id);
      return [
        text("الموكل", c.client?.name || ""),
        text("الخصم", c.opponent_name || ""),
        text("القسم", caseSectionLabel(c)),
        subs.length
          ? caseEditRow("القسم الفرعي", caseSubsectionSelectHtml(c, subs))
          : c.subsection_name
            ? text("القسم الفرعي", c.subsection_name, "subsection")
            : "",
        caseEditRow("المسؤول الحالي", caseAssigneeSelectHtml(c)),
        caseEditRow("الحالة", caseStatusSelectHtml(c)),
      ].join("");
    }
    return [
      text("الموكل", c.client?.name || ""),
      text("الخصم", c.opponent_name || ""),
      text("القسم", caseSectionLabel(c)),
      c.subsection_name ? text("القسم الفرعي", c.subsection_name, "subsection") : "",
      caseEditRow("المسؤول الحالي", caseLawyerHtml(c), "lawyer"),
      text("الحالة", Portal.statusLabel(c.status)),
    ].join("");
  }

  async function openCaseDetail(caseId) {
    const onPage = pageType === "case";
    const root = onPage ? document.getElementById("casePageBody") : detailDialogBody;
    if (!root) return;
    root.innerHTML = `<p class="portal-detail-loading">جاري التحميل...</p>`;
    if (!onPage && detailDialog) detailDialog.showModal();
    try {
      const data = await Portal.request(`/dashboard/cases/${caseId}`);
      const c = data.case;
      const canEdit = isAdminUser || isSectionManager || c.assigned_to === dashboardUser?.id;
      const canAddAttachments = canEdit || c.lawyer?.id === dashboardUser?.id;
      const canDeleteAttachments = isAdminOnly;
      const canEditCaseInfo = (isAdminOnly || isSectionManager) && c.status !== "archived";
      const canArchiveCase = isAdminUser && c.status !== "archived";
      const attachments = c.attachments || [];
      const savedAttachments = attachments.filter(isSavedAttachment);
      const inlineMode =
        onPage && c.status !== "archived" ? (isAdminOnly ? "admin" : isSectionManager ? "manager" : "") : "";
      if (inlineMode === "admin" && !clients.length) {
        try {
          const clientData = await Portal.request("/admin/clients");
          clients = clientData.clients || [];
        } catch {
          clients = [];
        }
      }
      const caseNumberField =
        inlineMode === "admin"
          ? `<input id="caseNumberInput" class="portal-case-inline portal-case-inline--title" type="text" value="${Portal.escapeHtml(c.case_number || "")}" aria-label="رقم القضية" autocomplete="off" placeholder="رقم القضية" />`
          : Portal.escapeHtml(c.case_number || c.title);
      root.innerHTML = `
          <div class="portal-detail" data-case-id="${c.id}" data-section-id="${Portal.escapeHtml(c.section_id || "")}" data-opponent="${Portal.escapeHtml(c.opponent_name || "")}" data-case-number="${Portal.escapeHtml(c.case_number || "")}" data-client-id="${Portal.escapeHtml(c.client?.id || "")}" data-status="${Portal.escapeHtml(c.status || "")}" data-assigned-to="${Portal.escapeHtml(c.assigned_to || "")}" data-subsection-id="${Portal.escapeHtml(c.subsection_id || "")}">
          <div class="portal-detail-head">
            <h2>${caseNumberField}</h2>
            <div class="portal-detail-head-actions">
              ${canEditCaseInfo && !inlineMode ? `<button type="button" class="portal-detail-icon" data-action="edit-case" data-id="${Portal.escapeHtml(c.id)}" title="تعديل" aria-label="تعديل"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z" stroke-linejoin="round"/><path d="M13.5 6.5l3 3" stroke-linecap="round"/></svg></button>` : ""}
              ${canArchiveCase ? `<button type="button" class="portal-detail-icon" data-action="archive-case" data-id="${Portal.escapeHtml(c.id)}" title="أرشفة" aria-label="أرشفة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8z" stroke-linejoin="round"/><path d="M3 4h18v4H3zM10 12h4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ""}
              ${!canEdit ? `<button type="button" class="portal-detail-icon" id="closeDetailBtn" title="إغلاق" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg></button>` : ""}
            </div>
          </div>
          ${caseFactRows(c, inlineMode)}
          <h3 class="portal-detail-subtitle">ملاحظات القضيه</h3>
          ${caseRemarksField(c, canEdit)}
          <h3 class="portal-detail-subtitle">مستجدات القضيه</h3>
          ${caseNotesFields(c, canEdit)}
          <div class="portal-case-files">
            <div class="portal-case-files__head">
              <button type="button" class="portal-case-files__toggle" id="caseFilesToggle" aria-expanded="false" aria-controls="caseFilesPanel">
                <svg class="portal-case-files__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span>مرفقات القضية</span>
                <span id="caseAttachmentCount" dir="ltr">${savedAttachments.length}</span>
              </button>
              ${
                canAddAttachments
                  ? `<div class="portal-add-files">
                      <button type="button" class="portal-detail-icon" id="addAttachmentBtn" title="إضافة" aria-label="إضافة" aria-haspopup="menu" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg></button>
                      <div class="portal-file-menu" id="addAttachmentMenu" role="menu" hidden>
                        <button type="button" class="portal-file-menu__item" id="addAttachmentFilesBtn" role="menuitem">ملفات</button>
                        <button type="button" class="portal-file-menu__item" id="addAttachmentFolderBtn" role="menuitem">مجلد</button>
                      </div>
                    </div>`
                  : ""
              }
            </div>
            <div id="caseFilesPanel" class="portal-case-files__panel" hidden>
              <div id="caseAttachmentsList" class="portal-attachments">
                ${caseAttachmentListHtml(savedAttachments, canDeleteAttachments, canDeleteAttachments)}
              </div>
            </div>
          </div>
          <div id="caseDetailAlert" class="portal-alert portal-alert--error" hidden></div>
        </div>`;
      if (onPage) arrangeCasePage(root);
      bindCaseNotesAutosave(root);
      bindCaseInlineAutosave(root);
    } catch (error) {
      root.innerHTML = `<p class="portal-alert portal-alert--error">${Portal.escapeHtml(error.message)}</p>`;
    }
  }

  async function openEditCaseDialog(caseId, { assignSection = false } = {}) {
    if (!isAdminUser && !isSectionManager) return;
    if (!isAdminOnly && !isSectionManager && !assignSection) return;
    const dialog = document.getElementById("editCaseDialog");
    const form = document.getElementById("editCaseForm");
    if (!dialog || !form) {
      Portal.showToast("تعذر فتح نافذة التعديل. حدّث الصفحة.", "error");
      return;
    }
    const alertEl = document.getElementById("editCaseAlert");
    Portal.hideAlert(alertEl);
    try {
      const data = await Portal.request(`/dashboard/cases/${caseId}`);
      const c = data.case;
      if (c.status === "archived") {
        Portal.showToast("لا يمكن تعديل قضية مؤرشفة.", "error");
        return;
      }
      syncClientsFromDashboard();
      document.getElementById("editCaseId").value = c.id;
      form.dataset.sectionId = c.section_id || "";
      const titleInput = document.getElementById("editCaseTitle");
      const opponentInput = document.getElementById("editCaseOpponent");
      const numberInput = document.getElementById("editCaseNumber");
      const opponentField = document.getElementById("editCaseOpponentField");
      const numberField = document.getElementById("editCaseNumberField");
      const titleField = document.getElementById("editCaseTitleField");
      if (titleInput) titleInput.value = c.title || "";
      if (opponentInput) opponentInput.value = c.opponent_name || "";
      if (numberInput) numberInput.value = c.case_number || "";
      fillClientSelectOptions(document.getElementById("editCaseClientSelect"), c.client?.id, isAdminOnly && !c.client?.id);
      const sectionField = document.getElementById("editCaseSectionField");
      const lawyerField = document.getElementById("editCaseLawyerField");
      const clientSelect = document.getElementById("editCaseClientSelect");
      const statusEl = document.getElementById("editCaseStatus");
      if (isSectionManager && !isAdminUser) {
        if (sectionField) sectionField.hidden = true;
        if (lawyerField) lawyerField.hidden = false;
        fillAssigneeSelectOptions(document.getElementById("editCaseAssigneeSelect"), c.assigned_to);
        syncSubsectionField(
          null,
          document.getElementById("editCaseSubsectionField"),
          document.getElementById("editCaseSubsectionSelect"),
          c.subsection_id || "",
          c.section_id
        );
        if (titleField) titleField.hidden = false;
        if (titleInput) {
          titleInput.disabled = true;
          titleInput.required = false;
        }
        if (opponentField) opponentField.hidden = true;
        if (numberField) numberField.hidden = true;
        if (opponentInput) {
          opponentInput.required = false;
          opponentInput.disabled = true;
        }
        if (numberInput) {
          numberInput.required = false;
          numberInput.disabled = true;
        }
        if (clientSelect) clientSelect.disabled = true;
        if (statusEl) statusEl.disabled = false;
      } else {
        const clientField = document.getElementById("editCaseClientField");
        const statusField = document.getElementById("editCaseStatusField");
        if (clientField) clientField.hidden = false;
        if (statusField) statusField.hidden = false;
        if (sectionField) sectionField.hidden = false;
        if (lawyerField) lawyerField.hidden = true;
        fillSectionSelectOptions(document.getElementById("editCaseSectionSelect"), c.section_id);
        const editSubField = document.getElementById("editCaseSubsectionField");
        if (editSubField) editSubField.hidden = true;
        const editSubSelect = document.getElementById("editCaseSubsectionSelect");
        if (editSubSelect) editSubSelect.required = false;
        if (titleField) titleField.hidden = true;
        if (titleInput) {
          titleInput.disabled = true;
          titleInput.required = false;
        }
        if (opponentField) opponentField.hidden = false;
        if (numberField) numberField.hidden = false;
        if (opponentInput) {
          opponentInput.required = true;
          opponentInput.disabled = false;
        }
        if (numberInput) {
          numberInput.required = true;
          numberInput.disabled = false;
        }
        if (clientSelect) {
          clientSelect.disabled = false;
          clientSelect.required = !(isAdminOnly && !c.client?.id);
        }
        if (statusEl) statusEl.disabled = false;
      }
      if (statusEl) statusEl.value = c.status === "finished" ? "finished" : "active";

      const assignSectionOnly = Boolean(assignSection && !isAdminOnly && isStaffInboxCase(c));
      if (assignSectionOnly) {
        const clientField = document.getElementById("editCaseClientField");
        const statusField = document.getElementById("editCaseStatusField");
        if (clientField) clientField.hidden = true;
        if (statusField) statusField.hidden = true;
        if (titleField) titleField.hidden = true;
        if (opponentField) opponentField.hidden = true;
        if (numberField) numberField.hidden = true;
        if (lawyerField) lawyerField.hidden = true;
        const editSubField = document.getElementById("editCaseSubsectionField");
        if (editSubField) editSubField.hidden = true;
        if (sectionField) sectionField.hidden = false;
        if (clientSelect) {
          clientSelect.required = false;
          clientSelect.disabled = true;
        }
        if (opponentInput) {
          opponentInput.required = false;
          opponentInput.disabled = true;
        }
        if (numberInput) {
          numberInput.required = false;
          numberInput.disabled = true;
        }
        if (statusEl) statusEl.disabled = true;
        fillSectionSelectOptions(document.getElementById("editCaseSectionSelect"), c.section_id, {
          requireSection: true,
        });
      }

      setEditCaseDialogMode(assignSection && isStaffInboxCase(c));
      form.dataset.live = "0";
      dialog.showModal();
      form.dataset.live = "1";
      if (assignSection && isStaffInboxCase(c)) {
        document.getElementById("editCaseSectionSelect")?.focus();
      }
    } catch (error) {
      Portal.showToast(error.message, "error");
    }
  }

  async function openEditTaskDialog(taskId) {
    if (!isAdminUser && !isSectionManager && !isSubsectionLead) return;
    const dialog = document.getElementById("editTaskDialog");
    const form = document.getElementById("editTaskForm");
    if (!dialog || !form) {
      Portal.showToast("تعذر فتح نافذة التعديل. حدّث الصفحة.", "error");
      return;
    }
    const alertEl = document.getElementById("editTaskAlert");
    Portal.hideAlert(alertEl);
    try {
      const data = await Portal.request(`/dashboard/tasks/${taskId}`);
      const t = data.task;
      if (isSectionManager && !isAdminUser && t.status !== "open") {
        Portal.showToast("يمكن إعادة تعيين المهام غير المكتملة فقط.", "error");
        return;
      }
      document.getElementById("editTaskId").value = t.id;
      const caseLabel = document.getElementById("editTaskCaseLabel");
      if (caseLabel) caseLabel.textContent = t.kind === "general" ? "التصنيف" : "القضية";
      document.getElementById("editTaskCaseTitle").textContent = taskCaseLabel(t);
      document.getElementById("editTaskTitle").value = t.title;
      form.dataset.kind = t.kind === "general" ? "general" : "case";
      const assigneeLabel = document.getElementById("editTaskAssigneeLabel");
      const general = t.kind === "general";
      if (assigneeLabel) {
        assigneeLabel.textContent = general
          ? dashboardUser?.role === "admin"
            ? "تعيين إلى"
            : "تعيين للمحامي"
          : (isSectionManager && !isAdminUser) || isSubsectionLead
            ? "تعيين للمحامي"
            : "تعيين إلى مدير القسم";
      }
      if (general) await loadGeneralAssignees();
      fillTaskAssigneeSelect(
        document.getElementById("editTaskAssigneeSelect"),
        t.assigned_to,
        t.case_id,
        general
          ? { source: generalAssignees, includeSelf: dashboardUser?.role === "admin" }
          : null
      );
      document.getElementById("editTaskDueAt").value = t.due_at ? Portal.formatDateInput(t.due_at) : "";
      document.getElementById("editTaskDueTime").value = Portal.formatTimeInput(t.due_at);
      const selectedIds = (t.attachments || []).filter(isSavedAttachment).map((item) => item.id);
      const editAttachWrap = document.getElementById("editTaskCaseAttachmentsWrap");
      if (editAttachWrap) editAttachWrap.hidden = t.kind === "general";
      if (t.kind !== "general") await renderTaskCaseAttachmentPicks(t.case_id, {
        wrapId: "editTaskCaseAttachmentsWrap",
        listId: "editTaskCaseAttachmentsList",
        selectedIds,
        checkboxName: "edit_task_attachment_ids",
      });
      dialog.showModal();
    } catch (error) {
      Portal.showToast(error.message, "error");
    }
  }

  async function openTaskDetail(taskId) {
    detailDialogBody.innerHTML = `<p class="portal-detail-loading">جاري التحميل...</p>`;
    detailDialog.showModal();
    try {
      const data = await Portal.request(`/dashboard/tasks/${taskId}`);
      const t = data.task;
      const canDeleteTask = isAdminOnly || (!isAdminUser && t.assigned_to === dashboardUser?.id);
      const canEditTask = isAdminUser || (isSectionManager && t.status === "open") || (isSubsectionLead && t.status === "open");
      const canChangeTaskStatus = isAdminUser || isSectionManager || t.assigned_to === dashboardUser?.id;
      const taskAttachments = (t.attachments || []).filter(isSavedAttachment);
      const generalTask = t.kind === "general";
      const attachmentsHtml = taskAttachments.length
        ? `<ul class="portal-task-attachment-list">${taskAttachments.map((a) => renderTaskAttachmentListItem(a)).join("")}</ul>`
        : `<p class="portal-detail-empty">لا توجد مرفقات مرتبطة بهذه المهمة.</p>`;
      detailDialogBody.innerHTML = `
        <div class="portal-detail" data-task-id="${t.id}">
          <div class="portal-detail-head">
            <h2>${Portal.escapeHtml(t.title)}</h2>
            <div class="portal-detail-head-actions">
              ${canEditTask ? editBtn("edit-task", t.id) : ""}
              ${canDeleteTask ? deleteBtn("delete-task", t.id) : ""}
              <button type="button" class="portal-detail-icon" id="closeDetailBtn" title="إغلاق" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg></button>
            </div>
          </div>
          ${detailRow(generalTask ? "التصنيف" : "القضية", Portal.escapeHtml(generalTask ? "مهمة عامة" : t.case_title || "—"))}
          ${detailRow("معيّنة إلى", taskAssignmentHtml(t) || "—")}
          ${detailRow("الحالة", Portal.statusLabel(t.status))}
          ${
            t.incomplete_reason && (t.status === "open" || t.status === "missed")
              ? detailRow("سبب عدم الاكتمال", Portal.escapeHtml(t.incomplete_reason))
              : ""
          }
          ${detailRow("موعد المهمة", t.due_at ? Portal.formatTaskDue(t.due_at) : "—")}
          ${
            generalTask
              ? ""
              : `<h3 class="portal-detail-subtitle">مرفقات المهمة</h3>
          ${attachmentsHtml}`
          }
          ${
            canChangeTaskStatus && t.status !== "missed"
              ? `<div class="portal-detail-actions portal-detail-actions--status">
            <button type="button" class="portal-status-btn portal-status-btn--done" data-status="done">مكتملة</button>
            <button type="button" class="portal-status-btn portal-status-btn--open" data-status="open">غير مكتملة</button>
          </div>`
              : ""
          }
          <div id="taskDetailAlert" class="portal-alert portal-alert--error" hidden></div>
        </div>`;
      highlightTaskStatus(t.status);
    } catch (error) {
      detailDialogBody.innerHTML = `<p class="portal-alert portal-alert--error">${Portal.escapeHtml(error.message)}</p>`;
    }
  }

  function highlightTaskStatus(status) {
    detailDialogBody.querySelectorAll(".portal-status-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.status === status);
    });
  }

  let incompleteReasonTaskId = "";
  let incompleteReasonOpenDetail = true;

  function setupIncompleteReasonDialog() {
    const dialog = document.getElementById("incompleteReasonDialog");
    const form = document.getElementById("incompleteReasonForm");
    const input = document.getElementById("incompleteReasonInput");
    const alertEl = document.getElementById("incompleteReasonAlert");
    const cancelBtn = document.getElementById("incompleteReasonCancel");
    if (!dialog || !form || dialog.dataset.bound) return;
    dialog.dataset.bound = "1";

    cancelBtn?.addEventListener("click", () => {
      incompleteReasonTaskId = "";
      dialog.close();
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const reason = String(input?.value || "").trim();
      if (!reason) {
        Portal.showAlert(alertEl, "السبب مطلوب.");
        return;
      }
      const taskId = incompleteReasonTaskId;
      incompleteReasonTaskId = "";
      dialog.close();
      if (taskId) await updateTaskStatus(taskId, "open", reason, { openDetail: incompleteReasonOpenDetail });
    });
  }

  function askIncompleteReason(taskId, { openDetail = true } = {}) {
    setupIncompleteReasonDialog();
    const dialog = document.getElementById("incompleteReasonDialog");
    const form = document.getElementById("incompleteReasonForm");
    const alertEl = document.getElementById("incompleteReasonAlert");
    if (!dialog || !form) return;
    incompleteReasonTaskId = taskId;
    incompleteReasonOpenDetail = openDetail;
    Portal.hideAlert(alertEl);
    form.reset();
    dialog.showModal();
  }

  async function updateTaskStatus(taskId, status, incompleteReason = "", { openDetail = true } = {}) {
    const alertEl = document.getElementById("taskDetailAlert");
    Portal.hideAlert(alertEl);
    try {
      const body = { status };
      if (status === "open") body.incomplete_reason = incompleteReason;
      await Portal.request(`/dashboard/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      dashboardData = await Portal.request("/dashboard/summary");
      renderPage();
      const openId = detailDialogBody?.querySelector("[data-task-id]")?.dataset.taskId;
      if (openDetail || (detailDialog?.open && openId === taskId)) {
        await openTaskDetail(taskId);
      }
    } catch (error) {
      Portal.showAlert(alertEl, error.message);
    }
  }

  async function collectCaseAttachments(caseId, root = caseDetailRoot()) {
    const rows = [...(root || document).querySelectorAll(".portal-attachment-row")];
    const attachments = [];

    for (const row of rows) {
      if (row.classList.contains("portal-attachment-row--saved")) {
        const id = row.dataset.attachmentId;
        if (!id) continue;

        const item = {
          id,
          label: row.dataset.label || "",
        };
        if (row.dataset.filename) {
          item.filename = row.dataset.filename;
          if (row.dataset.originalName) item.originalName = row.dataset.originalName;
          if (row.dataset.mimeType) item.mimeType = row.dataset.mimeType;
          if (row.dataset.size) item.size = Number(row.dataset.size);
        }
        if (row.dataset.url) item.url = row.dataset.url;
        if (row.dataset.folder) item.folder = row.dataset.folder;
        attachments.push(item);
        continue;
      }

      const label = row.querySelector(".portal-attachment-label")?.value?.trim() || "";
      const fileInput = row.querySelector(".portal-attachment-file-input");
      const pendingFile = fileInput?.files?.[0];

      if (!label && !pendingFile) continue;

      if (!label) {
        throw new Error("يرجى إدخال اسم لكل مرفق.");
      }

      if (!pendingFile) {
        throw new Error(`يرجى اختيار ملف للمرفق «${label}».`);
      }

      if (Portal.isBlockedUploadFile?.(pendingFile)) {
        throw new Error(Portal.ZIP_REJECT_MESSAGE || "لا يمكن رفع ملفات ZIP.");
      }

      if (pendingFile) {
        const presign = await Portal.request(`/dashboard/cases/${caseId}/attachments/presign`, {
          method: "POST",
          body: JSON.stringify({
            originalName: pendingFile.name,
            mimeType: pendingFile.type || "application/octet-stream",
            size: pendingFile.size,
            label,
          }),
        });

        let uploadRes;
        try {
          uploadRes = await fetch(presign.uploadUrl, {
            method: "PUT",
            headers: {
              "Content-Type": pendingFile.type || "application/octet-stream",
            },
            body: pendingFile,
          });
        } catch {
          throw new Error("تعذر رفع الملف. تحقق من الاتصال وحاول مرة أخرى.");
        }
        if (!uploadRes.ok) {
          throw new Error("تعذر رفع الملف مباشرة إلى التخزين.");
        }

        const data = await Portal.request(`/dashboard/cases/${caseId}/attachments/finalize`, {
          method: "POST",
          body: JSON.stringify({
            attachmentId: presign.attachmentId,
            key: presign.key,
            label,
            originalName: pendingFile.name,
            mimeType: pendingFile.type || "application/octet-stream",
            size: pendingFile.size,
          }),
        });
        attachments.push(data.attachment);
      }
    }

    return attachments;
  }

  let caseNotesTimer = 0;
  let caseInlineTimer = 0;
  let caseSaveTail = Promise.resolve();
  let editCaseSaveTimer = 0;

  function queueCaseSave(caseId, options = {}) {
    if (!caseId) return caseSaveTail;
    caseSaveTail = caseSaveTail.catch(() => {}).then(() => saveCaseDetail(caseId, { quiet: true, ...options }));
    return caseSaveTail;
  }

  function splitStoredNotes(notes) {
    const text = String(notes || "");
    let remarks = "";
    let rest = text;
    const remarksMatch = text.match(/^ملاحظات القضيه: ([\s\S]*?)\n===\n?([\s\S]*)$/);
    if (remarksMatch) {
      remarks = remarksMatch[1];
      rest = remarksMatch[2];
    }
    const match = rest.match(/^تاريخ الجلسه: ([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!match) return { remarks, sessionDate: "", decision: rest };
    return { remarks, sessionDate: match[1], decision: match[2] };
  }

  function joinStoredNotes(sessionDate, decision, remarks) {
    const date = String(sessionDate || "").trim();
    const body = String(decision ?? "");
    const memo = String(remarks || "").trim();
    const updates = date ? `تاريخ الجلسه: ${date}\n---\n${body}` : body;
    if (!memo) return updates;
    return `ملاحظات القضيه: ${memo}\n===\n${updates}`;
  }

  const UPDATE_RULE = "ـــــــــــــــــــــــــــــــــــ";

  function splitUpdateParts(text) {
    const raw = String(text || "").replace(/\r\n/g, "\n").trim();
    if (!raw) return [];
    const parts = raw.split(/\n[ \t]*[ـ_]{5,}[ \t]*(?=\n|$)/).map((part) => part.trim());
    while (parts.length && !parts[0]) parts.shift();
    while (parts.length && !parts[parts.length - 1]) parts.pop();
    return parts;
  }

  function joinUpdateParts(parts) {
    return parts.join(`\n${UPDATE_RULE}\n`);
  }

  function updateRows(sessionDate, decision) {
    const dates = splitUpdateParts(sessionDate);
    const decisions = splitUpdateParts(decision);
    const count = Math.max(dates.length, decisions.length);
    const rows = [];
    for (let i = 0; i < count; i += 1) {
      rows.push({
        date: String(dates[i] || "").replace(/\s*\n\s*/g, " ").trim(),
        decision: decisions[i] || "",
      });
    }
    return rows;
  }

  function readCaseUpdateColumns() {
    const rows = [...document.querySelectorAll("#caseUpdatesBody .portal-updates__row")];
    const dates = [];
    const decisions = [];
    rows.forEach((row) => {
      const date = row.querySelector(".portal-update-date")?.value ?? "";
      const decision = row.querySelector(".portal-update-decision")?.value ?? "";
      if (!String(date).trim() && !String(decision).trim()) return;
      dates.push(String(date).trim());
      decisions.push(String(decision).trim());
    });
    return {
      sessionDate: joinUpdateParts(dates),
      decision: joinUpdateParts(decisions),
    };
  }

  function updateRowHtml(row, canEdit) {
    if (!canEdit) {
      return `<tr class="portal-updates__row">
        <td class="portal-updates__date">${row.date ? Portal.escapeHtml(row.date) : "—"}</td>
        <td class="portal-updates__decision">${row.decision ? Portal.escapeHtml(row.decision) : "—"}</td>
      </tr>`;
    }
    return `<tr class="portal-updates__row">
      <td class="portal-updates__date"><input type="text" class="portal-update-date" value="${Portal.escapeHtml(row.date || "")}" placeholder="21/8/2023" dir="ltr" autocomplete="off" /></td>
      <td class="portal-updates__decision"><textarea class="portal-update-decision" rows="1" placeholder="القرار">${Portal.escapeHtml(row.decision || "")}</textarea></td>
    </tr>`;
  }

  function caseRemarksField(c, canEdit) {
    const stored = splitStoredNotes(c?.notes);
    if (!canEdit) {
      return `<p class="portal-detail-text">${stored.remarks ? Portal.escapeHtml(stored.remarks) : "لا توجد ملاحظات."}</p>`;
    }
    return `<textarea id="caseRemarksInput" class="portal-detail-notes portal-case-remarks" rows="4" placeholder="أضف ملاحظات القضيه...">${Portal.escapeHtml(stored.remarks)}</textarea>`;
  }

  function caseNotesFields(c, canEdit) {
    const stored = splitStoredNotes(c?.notes);
    const rows = updateRows(stored.sessionDate, stored.decision);
    const body = rows.length
      ? rows.map((row) => updateRowHtml(row, canEdit)).join("")
      : canEdit
        ? ""
        : `<tr class="portal-updates__row"><td colspan="2" class="portal-detail-empty">لا توجد مستجدات.</td></tr>`;
    const addBtn = canEdit
      ? `<button type="button" class="portal-detail-icon" id="addCaseUpdateBtn" title="إضافة" aria-label="إضافة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg></button>`
      : "";
    return `<table class="portal-updates">
      <thead>
        <tr>
          <th class="portal-updates__date">تاريخ الجلسه</th>
          <th class="portal-updates__decision"><div class="portal-updates__decision-head"><span>القرار</span>${addBtn}</div></th>
        </tr>
      </thead>
      <tbody id="caseUpdatesBody">${body}</tbody>
    </table>`;
  }

  function bindCaseNotesAutosave(root) {
    const notes = root.querySelector("#caseNotesInput");
    const sessionDate = root.querySelector("#caseSessionDateInput");
    const remarks = root.querySelector("#caseRemarksInput");
    const updates = root.querySelector("#caseUpdatesBody");
    const caseId = root.querySelector("[data-case-id]")?.dataset.caseId;
    if ((!notes && !sessionDate && !remarks && !updates) || !caseId) return;
    const schedule = () => {
      window.clearTimeout(caseNotesTimer);
      caseNotesTimer = window.setTimeout(() => queueCaseSave(caseId), 700);
    };
    notes?.addEventListener("input", schedule);
    sessionDate?.addEventListener("input", schedule);
    remarks?.addEventListener("input", schedule);
    updates?.addEventListener("input", schedule);
    root.querySelector("#addCaseUpdateBtn")?.addEventListener("click", () => {
      updates?.insertAdjacentHTML("beforeend", updateRowHtml({ date: "", decision: "" }, true));
      updates?.querySelector(".portal-updates__row:last-child .portal-update-date")?.focus();
    });
  }

  function bindCaseInlineAutosave(root) {
    const caseId = root.querySelector("[data-case-id]")?.dataset.caseId;
    const fields = root.querySelectorAll(".portal-case-inline");
    if (!caseId || !fields.length) return;
    fields.forEach((el) => {
      const immediate = el.matches("select");
      el.addEventListener(immediate ? "change" : "input", () => {
        window.clearTimeout(caseInlineTimer);
        if (immediate) queueCaseSave(caseId);
        else caseInlineTimer = window.setTimeout(() => queueCaseSave(caseId), 700);
      });
    });
  }

  function caseInlineChanges(root) {
    if (!root) return {};
    const extra = {};
    const opponent = root.querySelector("#caseOpponentInput");
    const number = root.querySelector("#caseNumberInput");
    if (opponent || number) {
      const opponentName = String(opponent?.value || "").trim();
      const caseNumber = String(number?.value || "").trim();
      const changed = opponentName !== (root.dataset.opponent || "") || caseNumber !== (root.dataset.caseNumber || "");
      if (changed && opponentName && caseNumber) {
        extra.opponent_name = opponentName;
        extra.case_number = caseNumber;
      }
    }
    const client = root.querySelector("#caseClientInput");
    if (client?.value && client.value !== (root.dataset.clientId || "")) extra.client_id = client.value;
    const section = root.querySelector("#caseSectionInput");
    if (section && section.value !== (root.dataset.sectionId || "")) extra.section_id = section.value;
    const status = root.querySelector("#caseStatusInput");
    if (status?.value && status.value !== (root.dataset.status || "")) extra.status = status.value;
    const assignee = root.querySelector("#caseAssigneeInput");
    if (assignee?.value && assignee.value !== (root.dataset.assignedTo || "")) extra.assigned_to = assignee.value;
    const subsection = root.querySelector("#caseSubsectionInput");
    if (subsection?.value && subsection.value !== (root.dataset.subsectionId || "")) extra.subsection_id = subsection.value;
    return extra;
  }

  function rememberCaseInline(root, extra, saved) {
    if (!root) return;
    if (extra.opponent_name !== undefined) root.dataset.opponent = extra.opponent_name;
    if (extra.case_number !== undefined) {
      root.dataset.caseNumber = extra.case_number;
      document.title = `مكتب الجيار و زين | ${extra.case_number}`;
    }
    if (extra.client_id !== undefined) {
      root.dataset.clientId = extra.client_id;
      root.querySelector("#caseClientInput option[value='']")?.remove();
    }
    if (extra.section_id !== undefined) root.dataset.sectionId = extra.section_id;
    if (extra.status !== undefined) root.dataset.status = extra.status;
    if (extra.assigned_to !== undefined) root.dataset.assignedTo = extra.assigned_to;
    if (extra.subsection_id !== undefined) root.dataset.subsectionId = extra.subsection_id;
    const assignee = root.querySelector("#caseAssigneeInput");
    if (assignee && saved?.assigned_to && document.activeElement !== assignee) {
      root.dataset.assignedTo = saved.assigned_to;
      if ([...assignee.options].some((option) => option.value === saved.assigned_to)) {
        assignee.value = saved.assigned_to;
      }
    }
    const lawyer = root.querySelector("[data-case-field='lawyer'] strong");
    if (lawyer && !assignee && saved) {
      lawyer.textContent = saved.lawyer_name
        ? `${saved.lawyer_name}${saved.lawyer_role ? ` (${Portal.roleLabel(saved.lawyer_role)})` : ""}`
        : "—";
    }
    const sub = root.querySelector("[data-case-field='subsection']");
    if (sub && !root.querySelector("#caseSubsectionInput") && saved) {
      const strong = sub.querySelector("strong");
      if (saved.subsection_name && strong) strong.textContent = saved.subsection_name;
      else if (!saved.subsection_name) sub.remove();
    }
    const cta = root.querySelector(".portal-detail-cta");
    if (cta) cta.hidden = Boolean(root.dataset.sectionId);
  }

  async function saveCaseDetail(caseId, options = {}) {
    const { quiet = false, skipAttachmentRender = false } = options;
    const alertEl = document.getElementById("caseDetailAlert");
    const saveBtn = document.getElementById("saveCaseBtn");
    Portal.hideAlert(alertEl);
    const updates = document.getElementById("caseUpdatesBody") ? readCaseUpdateColumns() : null;
    const notes = joinStoredNotes(
      updates ? updates.sessionDate : document.getElementById("caseSessionDateInput")?.value || "",
      updates ? updates.decision : document.getElementById("caseNotesInput")?.value || "",
      document.getElementById("caseRemarksInput")?.value || ""
    );

    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.setAttribute("aria-busy", "true");
      saveBtn.setAttribute("aria-label", "جاري الحفظ");
    }

    try {
      const detailRoot = document.querySelector(`[data-case-id="${CSS.escape(caseId)}"]`);
      const inline = caseInlineChanges(detailRoot);
      const attachments = await collectCaseAttachments(caseId);
      const canWriteNotes = Boolean(
        document.getElementById("caseRemarksInput") ||
          document.querySelector("#caseUpdatesBody .portal-update-date") ||
          document.getElementById("caseNotesInput")
      );
      const result = await Portal.request(`/dashboard/cases/${caseId}`, {
        method: "PATCH",
        body: JSON.stringify({ ...(canWriteNotes ? { notes } : {}), attachments, ...inline }),
      });
      rememberCaseInline(detailRoot, inline, result.case);
      if (!skipAttachmentRender) {
        renderCaseAttachments(result.case?.attachments || [], isAdminUser);
      }
      dashboardData = await Portal.request("/dashboard/summary");
      if (pageType === "archived") {
        const archivedData = await Portal.request("/dashboard/archived");
        archivedCases = archivedData.cases;
      }
      renderPage();
      if (!quiet) {
        Portal.hideAlert(alertEl);
        Portal.showToast("تم الحفظ.", "success");
      }
      return true;
    } catch (error) {
      Portal.showAlert(alertEl, error.message);
      return false;
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.removeAttribute("aria-busy");
        saveBtn.setAttribute("aria-label", "حفظ");
      }
    }
  }

  function askFileAddConfirm(fileName) {
    const titleEl = confirmDeleteDialog.querySelector("h2");
    const previousTitle = titleEl?.textContent;
    const previousOkLabel = confirmDeleteOk.textContent;
    const previousOkClass = confirmDeleteOk.className;

    if (titleEl) titleEl.textContent = "تأكيد إضافة الملف";
    confirmDeleteMessage.textContent = `هل أنت متأكد أنك تريد إضافة ${fileName}؟`;
    confirmDeleteOk.textContent = "إضافة";
    confirmDeleteOk.className = "btn";

    return new Promise((resolve) => {
      const keepParentOpen = (event) => event.preventDefault();
      const onCancel = () => {
        cleanup();
        resolve(false);
      };
      const onOk = () => {
        cleanup();
        resolve(true);
      };
      const cleanup = () => {
        confirmDeleteCancel.removeEventListener("click", onCancel);
        confirmDeleteOk.removeEventListener("click", onOk);
        confirmDeleteDialog.removeEventListener("cancel", onCancel);
        addClientDialog?.removeEventListener("cancel", keepParentOpen);
        if (titleEl && previousTitle) titleEl.textContent = previousTitle;
        confirmDeleteOk.textContent = previousOkLabel;
        confirmDeleteOk.className = previousOkClass;
        confirmDeleteDialog.close();
      };
      confirmDeleteCancel.addEventListener("click", onCancel);
      confirmDeleteOk.addEventListener("click", onOk);
      confirmDeleteDialog.addEventListener("cancel", onCancel);
      addClientDialog?.addEventListener("cancel", keepParentOpen);
      confirmDeleteDialog.showModal();
    });
  }

  function syncClientFilePicker(input) {
    const wrap = input.closest(".portal-client-file");
    const nameEl = wrap?.querySelector(".portal-client-file__name");
    const clearBtn = wrap?.querySelector(".portal-client-file__clear");
    const file = input.files?.[0];
    if (nameEl) nameEl.textContent = file?.name || "لم يُختر ملف";
    wrap?.classList.toggle("has-file", Boolean(file));
    wrap?.classList.toggle("is-locked", Boolean(file) && !isAdminOnly);
    if (clearBtn) clearBtn.hidden = !(isAdminOnly && file);
  }

  function resetClientFileNames() {
    addClientForm?.querySelectorAll(".portal-client-file__input").forEach((input) => {
      input.value = "";
      syncClientFilePicker(input);
    });
  }

  function setupClientControls() {
    if (!isAdminUser) return;
    if (addClientBtn) addClientBtn.hidden = false;

    addClientForm?.querySelectorAll(".portal-client-file__input").forEach((input) => {
      if (input.dataset.bound) return;
      input.dataset.bound = "1";
      const wrap = input.closest(".portal-client-file");
      const clearBtn = wrap?.querySelector(".portal-client-file__clear");
      input.addEventListener("change", async () => {
        const file = input.files?.[0];
        if (!file) {
          syncClientFilePicker(input);
          return;
        }
        if (!isAdminOnly) {
          const ok = await askFileAddConfirm(file.name);
          if (!ok) {
            input.value = "";
            syncClientFilePicker(input);
            return;
          }
        }
        syncClientFilePicker(input);
      });
      clearBtn?.addEventListener("click", () => {
        if (!isAdminOnly) return;
        input.value = "";
        syncClientFilePicker(input);
      });
    });

    addClientBtn?.addEventListener("click", () => {
      openAddClientDialog();
    });

    document.getElementById("cancelClientBtn")?.addEventListener("click", () => addClientDialog.close());

    addClientForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      Portal.hideAlert(addClientAlert);
      const fd = new FormData(addClientForm);
      const clientId = String(fd.get("client_id") || "").trim();
      fd.delete("client_id");
      if (!clientId) {
        if (!fd.get("poa") || !(fd.get("poa") instanceof File) || !fd.get("poa").size) {
          Portal.showAlert(addClientAlert, "صورة التوكيل مطلوبة.");
          return;
        }
        if (!fd.get("id_card") || !(fd.get("id_card") instanceof File) || !fd.get("id_card").size) {
          Portal.showAlert(addClientAlert, "صورة البطاقة مطلوبة.");
          return;
        }
      }
      const submitBtn = addClientForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      try {
        if (clientId) {
          if (!isAdminOnly) throw new Error("تعديل الموكل متاح للمدير فقط.");
          await Portal.upload(`/admin/clients/${clientId}`, fd, { method: "PATCH" });
        } else {
          await Portal.upload("/admin/clients", fd);
        }
        addClientDialog.close();
        await refresh();
      } catch (error) {
        Portal.showAlert(addClientAlert, error.message);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  function setClientFormMode(mode, client = null) {
    const titleEl = document.getElementById("addClientTitle");
    const submitBtn = document.getElementById("saveClientBtn");
    const idInput = document.getElementById("addClientId");
    if (titleEl) titleEl.textContent = mode === "edit" ? "تعديل الموكل" : "إضافة موكل";
    if (submitBtn) submitBtn.textContent = mode === "edit" ? "حفظ التعديلات" : "إضافة الموكل";
    if (idInput) idInput.value = client?.id || "";
    if (!addClientForm) return;
    const filesRequired = mode !== "edit";
    addClientForm.querySelectorAll('[name="poa"], [name="id_card"]').forEach((input) => {
      input.required = filesRequired;
    });
    addClientForm.elements.name.value = client?.name || "";
    addClientForm.elements.phone.value = client?.phone || "";
    addClientForm.elements.email.value = client?.email || "";
    addClientForm.elements.address.value = client?.address || "";
    const poaName = addClientForm.querySelector('[name="poa"]')?.closest(".portal-client-file")?.querySelector(".portal-client-file__name");
    const idName = addClientForm.querySelector('[name="id_card"]')?.closest(".portal-client-file")?.querySelector(".portal-client-file__name");
    if (poaName) poaName.textContent = client?.poa_document?.originalName || client?.poa_document?.filename || "لم يُختر ملف";
    if (idName) idName.textContent = client?.id_document?.originalName || client?.id_document?.filename || "لم يُختر ملف";
  }

  function openAddClientDialog() {
    Portal.hideAlert(addClientAlert);
    addClientForm.reset();
    resetClientFileNames();
    setClientFormMode("add");
    addClientDialog.showModal();
  }

  async function openEditClientDialog(clientId) {
    if (!isAdminOnly || !clientId) return;
    Portal.hideAlert(addClientAlert);
    addClientForm.reset();
    resetClientFileNames();
    setClientFormMode("add");
    addClientDialog.showModal();
    try {
      const data = await Portal.request(`/dashboard/clients/${clientId}`);
      setClientFormMode("edit", data.client);
    } catch (error) {
      addClientDialog.close();
      Portal.showToast(error.message || "تعذر فتح بيانات الموكل.", "error");
    }
  }

  function sectionDisplayName(id) {
    const row = knownSections().find((item) => item.id === id);
    return row?.name || id || "";
  }

  function uploadSectionIds() {
    const targetId = libraryPickerTarget?.id || "";
    let sectionId = "";
    if (targetId === "caseAttachmentsList") {
      const select = document.getElementById("caseSectionInput");
      sectionId = select ? String(select.value || "") : libraryPickerTarget?.dataset.sectionId || "";
    } else if (targetId === "addCaseAttachmentsList") {
      sectionId = String(caseSectionSelect?.value || libraryPickerTarget?.dataset.sectionId || "");
    } else {
      sectionId = libraryPickerTarget?.dataset.sectionId || "";
    }
    return sectionId ? [sectionId] : [];
  }

  function libraryPickerDialog() {
    return document.getElementById("libraryPickerDialog");
  }

  function currentCaseAttachmentIds() {
    if (!libraryPickerTarget) return [];
    return [...libraryPickerTarget.querySelectorAll("[data-attachment-id]")].map((row) => row.dataset.attachmentId);
  }

  function resetLibraryUploadForm(form) {
    if (!form) return;
    form.hidden = true;
    form.reset();
    const nameEl = document.getElementById("libraryUploadFileName");
    if (nameEl) nameEl.textContent = "";
  }

  function setLibraryPickerMode(mode) {
    const uploading = mode === "upload";
    const uploadForm = document.getElementById("libraryUploadForm");
    const scrollEl = document.getElementById("libraryPickerScroll");
    const footer = document.getElementById("libraryPickerFooter");
    const addBtn = document.getElementById("libraryAddNewBtn");
    const title = document.getElementById("libraryPickerTitle");
    if (uploadForm) uploadForm.hidden = !uploading;
    if (scrollEl) scrollEl.hidden = uploading;
    if (footer) footer.hidden = uploading;
    if (addBtn) addBtn.hidden = uploading;
    if (title) title.textContent = uploading ? "ملف جديد" : "اختر ملفاً";
  }

  function attachLibraryItem(item) {
    if (!libraryPickerTarget || !item?.id) return;
    if (currentCaseAttachmentIds().includes(item.id)) return;
    libraryPickerTarget.insertAdjacentHTML("beforeend", savedAttachmentRow(item, true));
    if (libraryPickerTarget.id === "caseAttachmentsList") {
      refreshCaseAttachmentCount();
      const caseId = caseDetailRoot()?.querySelector("[data-case-id]")?.dataset.caseId;
      queueCaseSave(caseId);
    }
  }

  async function loadLibraryPage({ reset = false } = {}) {
    if (libraryPickerLoading) return;
    if (!reset && libraryPickerTotal && libraryPickerOffset >= libraryPickerTotal) return;
    libraryPickerLoading = true;
    const started = Date.now();
    const sentinel = document.getElementById("libraryPickerSentinel");
    if (sentinel && !reset) sentinel.classList.add("is-loading");
    try {
      const offset = reset ? 0 : libraryPickerOffset;
      const data = await Portal.request(
        `/library-attachments?offset=${encodeURIComponent(offset)}&limit=${LIBRARY_PAGE_SIZE}`
      );
      const rows = data.attachments || [];
      libraryPickerTotal = Number(data.total || 0);
      if (reset) {
        libraryPickerItems = rows;
        libraryPickerOffset = rows.length;
      } else {
        const seen = new Set(libraryPickerItems.map((item) => item.id));
        for (const row of rows) {
          if (!seen.has(row.id)) libraryPickerItems.push(row);
        }
        libraryPickerOffset = libraryPickerItems.length;
      }
    } finally {
      if (!reset) {
        const wait = 280 - (Date.now() - started);
        if (wait > 0) await new Promise((resolve) => window.setTimeout(resolve, wait));
      }
      libraryPickerLoading = false;
      if (sentinel) {
        sentinel.classList.remove("is-loading");
        if (libraryPickerTotal) sentinel.hidden = libraryPickerOffset >= libraryPickerTotal;
      }
    }
  }

  function renderLibraryPickerTable() {
    const body = document.getElementById("libraryPickerBody");
    if (!body) return;
    if (!libraryPickerItems.length) {
      body.innerHTML = `<li class="portal-empty">لا توجد ملفات. اضغط «ملف جديد».</li>`;
      return;
    }
    const onCase = new Set(currentCaseAttachmentIds());
    body.innerHTML = libraryPickerItems
      .map((item) => {
        const added = onCase.has(item.id);
        return `<li class="portal-list-item${added ? " is-picked" : ""}" data-row-id="${Portal.escapeHtml(item.id)}">
          <div class="portal-list-item__row">
            <div class="portal-list-item__content">
              <strong>${Portal.escapeHtml(item.label || "ملف")}</strong>
            </div>
            <span class="portal-link-btn" aria-hidden="true">${added ? "مضاف" : "اختيار"}</span>
          </div>
        </li>`;
      })
      .join("");
  }

  async function openLibraryPicker(listEl, sectionId) {
    const dialog = libraryPickerDialog();
    const alertEl = document.getElementById("libraryPickerAlert");
    if (!dialog || !listEl) return;
    libraryPickerTarget = listEl;
    Portal.hideAlert(alertEl);
    resetLibraryUploadForm(document.getElementById("libraryUploadForm"));
    setLibraryPickerMode("pick");
    try {
      await loadLibraryPage({ reset: true });
      renderLibraryPickerTable();
      dialog.showModal();
    } catch (error) {
      Portal.showAlert(alertEl, error.message || "تعذر تحميل المرفقات.");
      dialog.showModal();
    }
  }

  function setupLibraryPicker() {
    const dialog = libraryPickerDialog();
    if (!dialog || dialog.dataset.bound) return;
    dialog.dataset.bound = "1";

    const uploadForm = document.getElementById("libraryUploadForm");

    const fileInput = document.getElementById("libraryUploadFile");
    const fileName = document.getElementById("libraryUploadFileName");
    fileInput?.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (fileName) fileName.textContent = file?.name || "";
      const labelInput = uploadForm?.querySelector('input[name="label"]');
      if (labelInput && !labelInput.value.trim() && file?.name) {
        labelInput.value = file.name.replace(/\.[^.]+$/, "");
      }
    });

    const scrollEl = document.getElementById("libraryPickerScroll");
    const sentinel = document.getElementById("libraryPickerSentinel");
    if (scrollEl && sentinel && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        async (entries) => {
          if (!dialog.open || !entries.some((entry) => entry.isIntersecting)) return;
          await loadLibraryPage();
          renderLibraryPickerTable();
        },
        { root: scrollEl, rootMargin: "80px" }
      );
      observer.observe(sentinel);
    } else {
      scrollEl?.addEventListener("scroll", async () => {
        if (!dialog.open || libraryPickerLoading) return;
        if (scrollEl.scrollTop + scrollEl.clientHeight < scrollEl.scrollHeight - 80) return;
        await loadLibraryPage();
        renderLibraryPickerTable();
      });
    }

    document.getElementById("libraryAddNewBtn")?.addEventListener("click", () => {
      if (!uploadForm) return;
      uploadForm.reset();
      if (fileName) fileName.textContent = "";
      setLibraryPickerMode("upload");
    });

    document.getElementById("cancelLibraryUploadBtn")?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      resetLibraryUploadForm(uploadForm);
      setLibraryPickerMode("pick");
    });

    document.getElementById("cancelLibraryPickerBtn")?.addEventListener("click", () => dialog.close());

    async function uploadLibraryFile(label, file, sectionIds) {
      try {
        const presign = await Portal.request("/library-attachments/presign", {
          method: "POST",
          body: JSON.stringify({
            originalName: file.name,
            mimeType: file.type || "application/octet-stream",
            size: file.size,
            label,
            section_ids: sectionIds,
          }),
        });
        let uploadRes;
        try {
          uploadRes = await fetch(presign.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": file.type || "application/octet-stream" },
            body: file,
          });
        } catch {
          throw new Error("تعذر رفع الملف. تحقق من الاتصال وحاول مرة أخرى.");
        }
        if (!uploadRes.ok) throw new Error("تعذر رفع الملف مباشرة إلى التخزين.");
        return Portal.request("/library-attachments/finalize", {
          method: "POST",
          body: JSON.stringify({
            attachmentId: presign.attachmentId,
            key: presign.key,
            label,
            originalName: file.name,
            mimeType: file.type || "application/octet-stream",
            size: file.size,
            section_ids: sectionIds,
          }),
        });
      } catch (error) {
        if (!String(error.message || "").includes("الرفع المباشر")) throw error;
      }

      const uploadFd = new FormData();
      uploadFd.append("label", label);
      uploadFd.append("file", file);
      uploadFd.append("section_ids", JSON.stringify(sectionIds));
      return Portal.upload("/library-attachments", uploadFd);
    }

    uploadForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const alertEl = document.getElementById("libraryPickerAlert");
      Portal.hideAlert(alertEl);
      const fd = new FormData(uploadForm);
      const label = String(fd.get("label") || "").trim();
      const file = fd.get("file");
      if (!label || !file || (file instanceof File && !file.size && !file.name)) {
        Portal.showAlert(alertEl, "اختر ملفاً.");
        return;
      }
      if (file instanceof File && Portal.isBlockedUploadFile?.(file)) {
        Portal.showAlert(alertEl, Portal.ZIP_REJECT_MESSAGE || "لا يمكن رفع ملفات ZIP.");
        return;
      }
      const sectionIds = uploadSectionIds();
      try {
        const data = await uploadLibraryFile(label, file, sectionIds);
        if (data.attachment) attachLibraryItem(data.attachment);
        dialog.close();
        Portal.showToast("تم رفع الملف.", "success");
      } catch (error) {
        Portal.showAlert(alertEl, error.message);
      }
    });

    dialog.addEventListener("click", (event) => {
      if (!event.target.closest("#libraryPickerBody")) return;
      const row = event.target.closest("[data-row-id]");
      if (!row) return;
      const item = libraryPickerItems.find((entry) => entry.id === row.dataset.rowId);
      if (!item) return;
      attachLibraryItem(item);
      dialog.close();
    });
  }

  function setupCaseControls() {
    if (!isAdminUser) return;
    if (addCaseBtn) addCaseBtn.hidden = false;

    addCaseBtn?.addEventListener("click", () => {
      Portal.hideAlert(addCaseAlert);
      addCaseForm.reset();
      const attachmentsList = document.getElementById("addCaseAttachmentsList");
      if (attachmentsList) attachmentsList.innerHTML = "";
      clients = dashboardData?.clients || [];
      fillSectionSelectOptions(caseSectionSelect);
      fillClientSelect();
      const addSubField = document.getElementById("caseSubsectionField");
      const addSubSelect = document.getElementById("caseSubsectionSelect");
      if (addSubField) addSubField.hidden = true;
      if (addSubSelect) {
        addSubSelect.required = false;
        addSubSelect.value = "";
      }
      addCaseDialog.showModal();
    });

    document.getElementById("cancelCaseBtn")?.addEventListener("click", () => addCaseDialog?.close());

    document.getElementById("addCaseAttachmentBtn")?.addEventListener("click", () => {
      const list = document.getElementById("addCaseAttachmentsList");
      const sectionId = caseSectionSelect?.value || "";
      if (list) list.dataset.sectionId = sectionId;
      openLibraryPicker(list, sectionId);
    });

    addCaseForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      Portal.hideAlert(addCaseAlert);
      const fd = new FormData(addCaseForm);
      if (!isAdminOnly && !fd.get("client_id")) {
        Portal.showAlert(addCaseAlert, "أضف موكلاً أولاً.");
        return;
      }
      const sectionId = String(fd.get("section_id") || "");

      const submitBtn = document.getElementById("saveAddCaseBtn");
      const attachmentsRoot = document.getElementById("addCaseAttachmentsList");
      const notes = joinStoredNotes(
        document.getElementById("addCaseSessionDateInput")?.value || "",
        document.getElementById("addCaseNotesInput")?.value?.trim() || ""
      );

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "جاري الإنشاء...";
      }

      try {
        const opponentName = String(fd.get("opponent_name") || "").trim();
        const caseNumber = String(fd.get("case_number") || "").trim();
        if (!opponentName || !caseNumber) {
          Portal.showAlert(addCaseAlert, "اسم الخصم ورقم القضية مطلوبان.");
          return;
        }
        const data = await Portal.request("/admin/cases", {
          method: "POST",
          body: JSON.stringify({
            opponent_name: opponentName,
            case_number: caseNumber,
            client_id: fd.get("client_id"),
            section_id: sectionId,
            notes,
          }),
        });
        const caseId = data.case?.id;
        if (caseId && (notes || attachmentsRoot?.querySelector(".portal-attachment-row"))) {
          const attachments = await collectCaseAttachments(caseId, attachmentsRoot);
          await Portal.request(`/dashboard/cases/${caseId}`, {
            method: "PATCH",
            body: JSON.stringify({ notes, attachments }),
          });
        }
        addCaseDialog.close();
        Portal.showToast(data.message || "تم إنشاء القضية.", "success");
        await refresh();
      } catch (error) {
        Portal.showAlert(addCaseAlert, error.message);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "إنشاء القضية";
        }
      }
    });
  }

  function updateTasksPanelTitle() {
    const el = document.getElementById("tasksPanelTitle");
    if (!el || pageType !== "tasks") return;
    if (isAdminUser) {
      el.textContent = taskScopeMode === "all" ? "كل مهام المكتب" : "مهامي";
      return;
    }
    if (isSectionManager) {
      el.textContent = taskScopeMode === "all" ? "مهام القسم" : "مهامي";
      return;
    }
    if (isSubsectionLead) {
      el.textContent = taskScopeMode === "all" ? "مهام القسم الفرعي" : "مهامي";
      return;
    }
    el.textContent = Portal.t("portal.dashboard.tasks", "مهامي");
  }

  function setupTaskScopeControls() {
    if ((!isAdminUser && !isSectionManager && !isSubsectionLead) || !taskScopeGroup) return;
    taskScopeGroup.hidden = false;
    if (taskAssigneeFilterWrap) taskAssigneeFilterWrap.hidden = false;

    const setScope = (mode) => {
      taskScopeMode = mode;
      taskScopeMineBtn?.classList.toggle("is-active", mode === "mine");
      taskScopeAllBtn?.classList.toggle("is-active", mode === "all");
      updateTasksPanelTitle();
      renderPage();
    };

    taskScopeMineBtn?.addEventListener("click", () => setScope("mine"));
    taskScopeAllBtn?.addEventListener("click", () => setScope("all"));
    setScope(taskScopeMode);
  }

  function setupTaskKindControls() {
    if (!taskKindAllBtn) return;
    const setKind = (mode) => {
      taskKindMode = mode;
      taskKindAllBtn.classList.toggle("is-active", mode === "all");
      taskKindCaseBtn?.classList.toggle("is-active", mode === "case");
      taskKindGeneralBtn?.classList.toggle("is-active", mode === "general");
      renderPage();
    };
    taskKindAllBtn.addEventListener("click", () => setKind("all"));
    taskKindCaseBtn?.addEventListener("click", () => setKind("case"));
    taskKindGeneralBtn?.addEventListener("click", () => setKind("general"));
  }

  function canCreateGeneralTask() {
    return dashboardUser?.role === "admin" || isSectionManager;
  }

  async function loadGeneralAssignees() {
    if (generalAssignees) return generalAssignees;
    if (dashboardUser?.role === "admin") {
      const data = await Portal.request("/admin/users");
      generalAssignees = (data.users || []).filter((user) => user.status === "active");
    } else {
      generalAssignees = assignees.filter((user) => user.role === "lawyer");
    }
    return generalAssignees;
  }

  async function applyAddTaskKind(kind) {
    addTaskKind = kind === "general" ? "general" : "case";
    const general = addTaskKind === "general";
    const caseBtn = document.getElementById("addTaskKindCaseBtn");
    const generalBtn = document.getElementById("addTaskKindGeneralBtn");
    const hint = document.getElementById("addTaskKindHint");
    const caseField = document.getElementById("taskCaseField");
    const attachWrap = document.getElementById("taskCaseAttachmentsWrap");
    caseBtn?.classList.toggle("is-active", !general);
    generalBtn?.classList.toggle("is-active", general);
    if (hint) hint.hidden = !general;
    if (caseField) caseField.hidden = general;
    if (taskCaseSelect) {
      if (general) taskCaseSelect.removeAttribute("required");
      else taskCaseSelect.setAttribute("required", "");
    }
    if (attachWrap) {
      if (general) attachWrap.hidden = true;
      else await renderTaskCaseAttachmentPicks(taskCaseSelect?.value);
    }
    const label = document.getElementById("taskAssigneeLabel");
    if (label) {
      label.textContent = general
        ? dashboardUser?.role === "admin"
          ? "تعيين إلى"
          : "تعيين للمحامي"
        : (isSectionManager && !isAdminUser) || isSubsectionLead
          ? "تعيين للمحامي"
          : "تعيين إلى مدير القسم";
    }
    const showAssignee = general || (canAssignTaskToOthers && pageType !== "calendar");
    if (taskAssigneeField) taskAssigneeField.hidden = !showAssignee;
    if (taskAssigneeSelect) {
      taskAssigneeSelect.disabled = !showAssignee;
      if (showAssignee) taskAssigneeSelect.setAttribute("required", "");
      else taskAssigneeSelect.removeAttribute("required");
    }
    if (general) {
      await loadGeneralAssignees();
      fillTaskAssigneeSelect(taskAssigneeSelect, null, null, {
        source: generalAssignees,
        includeSelf: dashboardUser?.role === "admin",
      });
      return;
    }
    if (canAssignTaskToOthers) fillTaskAssigneeSelect(taskAssigneeSelect);
    if (pageType !== "calendar") syncTaskAssigneeFromCase(taskCaseSelect?.value);
  }

  async function openAddTaskDialog(preset = {}) {
    if (!canCreateTasks || !addTaskDialog || !addTaskForm) return;
    Portal.hideAlert(addTaskAlert);
    addTaskForm.reset();
    const isCalendarEvent = pageType === "calendar";
    const kindField = document.getElementById("taskKindField");
    if (kindField) {
      kindField.hidden = isCalendarEvent || !canCreateGeneralTask();
      if (!kindField.dataset.bound) {
        kindField.dataset.bound = "1";
        document.getElementById("addTaskKindCaseBtn")?.addEventListener("click", () => applyAddTaskKind("case"));
        document.getElementById("addTaskKindGeneralBtn")?.addEventListener("click", () => applyAddTaskKind("general"));
      }
    }
    addTaskForm.dataset.dueAt = preset.dueAt || "";
    const hideAssignee = isCalendarEvent || !canAssignTaskToOthers;
    if (canAssignTaskToOthers && !isCalendarEvent) fillTaskAssigneeSelect(taskAssigneeSelect);
    if (taskAssigneeField) taskAssigneeField.hidden = hideAssignee;
    if (taskAssigneeSelect) {
      taskAssigneeSelect.disabled = hideAssignee;
      if (!hideAssignee) taskAssigneeSelect.setAttribute("required", "");
      else taskAssigneeSelect.removeAttribute("required");
    }
    const dueDateField = document.getElementById("taskDueDateField");
    const dueTimeField = document.getElementById("taskDueTimeField");
    if (dueDateField) dueDateField.hidden = isCalendarEvent;
    if (dueTimeField) dueTimeField.hidden = false;
    fillCaseSelect();
    await renderTaskCaseAttachmentPicks(taskCaseSelect?.value);
    await applyAddTaskKind("case");
    if (!isCalendarEvent && addTaskKind !== "general") syncTaskAssigneeFromCase(taskCaseSelect?.value);
    const dueInput = addTaskForm.querySelector('[name="due_at"]');
    if (dueInput && preset.dueAt) dueInput.value = preset.dueAt;
    const heading = addTaskForm.querySelector("h2");
    if (heading) heading.textContent = isCalendarEvent ? "إضافة حدث" : "إضافة مهمة";
    const submitBtn = addTaskForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.textContent = isCalendarEvent ? "إضافة الحدث" : "إنشاء المهمة";
    addTaskDialog.showModal();
  }

  function setupTaskControls() {
    if (addTaskBtn) addTaskBtn.hidden = !canCreateTasks;
    if (taskAssigneeField) {
      taskAssigneeField.hidden = !canAssignTaskToOthers;
    }
    if (taskAssigneeSelect) {
      taskAssigneeSelect.disabled = !canAssignTaskToOthers;
      if (canAssignTaskToOthers) taskAssigneeSelect.setAttribute("required", "");
      else taskAssigneeSelect.removeAttribute("required");
    }

    addTaskBtn?.addEventListener("click", async () => {
      if (!canCreateTasks) return;
      const dueAt =
        pageType === "calendar" && typeof window.CalendarPage?.getSelectedDate === "function"
          ? window.CalendarPage.getSelectedDate()
          : "";
      await openAddTaskDialog({ dueAt });
    });

    taskCaseSelect?.addEventListener("change", () => {
      renderTaskCaseAttachmentPicks(taskCaseSelect.value);
      syncTaskAssigneeFromCase(taskCaseSelect.value);
    });

    document.getElementById("cancelTaskBtn")?.addEventListener("click", () => addTaskDialog?.close());

    addTaskForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      Portal.hideAlert(addTaskAlert);
      const fd = new FormData(addTaskForm);
      const general = addTaskKind === "general" && canCreateGeneralTask() && pageType !== "calendar";
      if (!general && !fd.get("case_id")) {
        Portal.showAlert(addTaskAlert, "أنشئ قضية أولاً قبل إضافة مهمة.");
        return;
      }
      const isCalendarEvent = pageType === "calendar";
      const title = String(fd.get("title") || "").trim();
      if (!title) {
        Portal.showAlert(addTaskAlert, "عنوان المهمة مطلوب.");
        return;
      }
      const dueDate = isCalendarEvent
        ? addTaskForm.dataset.dueAt ||
          (typeof window.CalendarPage?.getSelectedDate === "function" ? window.CalendarPage.getSelectedDate() : "")
        : fd.get("due_at");
      const dueTime = fd.get("due_time");
      const body = general
        ? {
            kind: "general",
            title,
            due_at: Portal.buildDueAt(dueDate, dueTime),
            assigned_to: fd.get("assigned_to") || "",
          }
        : {
            case_id: fd.get("case_id"),
            title,
            due_at: Portal.buildDueAt(dueDate, dueTime),
            attachments: [...addTaskForm.querySelectorAll('input[name="task_attachment_ids"]:checked')].map(
              (el) => el.value
            ),
            assigned_to: dashboardUser?.id || "",
          };
      if (!general && canAssignTaskToOthers && !isCalendarEvent && fd.get("assigned_to")) {
        body.assigned_to = fd.get("assigned_to");
      }
      if (!body.assigned_to) {
        Portal.showAlert(addTaskAlert, "تعذر تحديد الحساب المعيّن. حدّث الصفحة وحاول مرة أخرى.");
        return;
      }
      if (dueTime && !body.due_at) {
        Portal.showAlert(addTaskAlert, "موعد المهمة غير صالح. تحقق من التاريخ والوقت.");
        return;
      }
      const submitBtn = addTaskForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      try {
        const endpoint = general || !isAdminUser ? "/dashboard/tasks" : "/admin/tasks";
        await Portal.request(endpoint, { method: "POST", body: JSON.stringify(body) });
        addTaskDialog.close();
        Portal.showToast(isCalendarEvent ? "تم إضافة الحدث." : "تم إنشاء المهمة.", "success");
        await refresh();
      } catch (error) {
        Portal.showAlert(addTaskAlert, error.message);
        Portal.showToast(error.message, "error");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  let editCaseControlsBound = false;

  function setupEditCaseControls() {
    if ((!isAdminUser && !isSectionManager) || editCaseControlsBound) return;
    editCaseControlsBound = true;

    document.body.addEventListener("click", (event) => {
      if (event.target.closest("#cancelEditCaseBtn")) {
        setEditCaseDialogMode(false);
        document.getElementById("editCaseDialog")?.close();
      }
    });

    const editForm = document.getElementById("editCaseForm");
    const scheduleEditCaseSave = (immediate) => {
      if (!editForm || editForm.dataset.live !== "1") return;
      window.clearTimeout(editCaseSaveTimer);
      const run = () => {
        if (editForm.dataset.saving === "1") {
          editForm.dataset.pending = "1";
          return;
        }
        editForm.dataset.autosave = "1";
        editForm.requestSubmit();
      };
      if (immediate) run();
      else editCaseSaveTimer = window.setTimeout(run, 700);
    };
    editForm?.addEventListener("input", (event) => {
      if (event.target.matches("input, textarea")) scheduleEditCaseSave(false);
    });
    editForm?.addEventListener("change", (event) => {
      if (event.target.matches("select")) scheduleEditCaseSave(true);
    });

    document.body.addEventListener("submit", async (event) => {
      const form = event.target;
      if (form?.id !== "editCaseForm") return;
      event.preventDefault();

      const alertEl = document.getElementById("editCaseAlert");
      const dialog = document.getElementById("editCaseDialog");
      const autosave = form.dataset.autosave === "1";
      form.dataset.autosave = "0";
      Portal.hideAlert(alertEl);

      const fd = new FormData(form);
      const caseId = fd.get("case_id");
      const opponentName = String(fd.get("opponent_name") || "").trim();
      const caseNumber = String(fd.get("case_number") || "").trim();
      const clientId = String(fd.get("client_id") || "");
      const assignedTo = String(fd.get("assigned_to") || "");
      const sectionId = String(fd.get("section_id") || "");
      const subsectionId = String(fd.get("subsection_id") || "");
      const status = String(fd.get("status") || "active");
      const caseSectionId = form.dataset.sectionId || sectionId;
      if (!caseId) return;
      const assignSectionOnly = form.dataset.assignSection === "1" && !isAdminOnly;
      const validSectionIds = new Set(knownSections().map((item) => item.id));
      if (assignSectionOnly) {
        if (!validSectionIds.has(sectionId)) {
          Portal.showAlert(alertEl, "يجب اختيار القسم.");
          return;
        }
      } else if (isAdminUser && (!opponentName || !caseNumber)) {
        if (!autosave) Portal.showAlert(alertEl, "اسم الخصم ورقم القضية مطلوبان.");
        return;
      }
      if (!assignSectionOnly && isAdminUser && !isAdminOnly && !clientId) {
        Portal.showAlert(alertEl, "يجب اختيار موكل.");
        return;
      }
      if (!assignSectionOnly && isSectionManager && !isAdminUser && subsectionsForSection(caseSectionId).length && !subsectionId) {
        Portal.showAlert(alertEl, "يجب اختيار القسم الفرعي.");
        return;
      }

      const selectedAssignee = assignees.find((user) => user.id === assignedTo);
      const assignLawyer = isSectionManager && !isAdminUser && selectedAssignee?.role === "lawyer";
      const body = assignSectionOnly
        ? { section_id: sectionId }
        : isSectionManager && !isAdminUser
          ? {
              status,
              ...(assignLawyer ? { assigned_to: assignedTo } : {}),
              ...(subsectionsForSection(caseSectionId).length ? { subsection_id: subsectionId } : {}),
            }
          : {
              opponent_name: opponentName,
              case_number: caseNumber,
              ...(clientId ? { client_id: clientId } : {}),
              section_id: sectionId,
              status,
            };

      window.clearTimeout(caseNotesTimer);
      const notesCaseId = document.getElementById("caseNotesInput")
        ? caseDetailRoot()?.querySelector("[data-case-id]")?.dataset.caseId
        : "";
      if (notesCaseId) await queueCaseSave(notesCaseId);

      form.dataset.saving = "1";
      try {
        await Portal.request(`/dashboard/cases/${caseId}`, { method: "PATCH", body: JSON.stringify(body) });
        if (assignSectionOnly) {
          setEditCaseDialogMode(false);
          dialog?.close();
          Portal.showToast("تم الحفظ.", "success");
        }
        await refresh();
        if (pageType !== "case") await openCaseDetail(caseId);
      } catch (error) {
        Portal.showAlert(alertEl, error.message);
      } finally {
        form.dataset.saving = "0";
        if (form.dataset.pending === "1" && form.dataset.live === "1") {
          form.dataset.pending = "0";
          form.dataset.autosave = "1";
          form.requestSubmit();
        }
      }
    });
  }

  let editTaskControlsBound = false;

  async function saveEditTaskForm(form) {
    const alertEl = document.getElementById("editTaskAlert");
    const dialog = document.getElementById("editTaskDialog");
    const submitBtn = form.querySelector("#saveEditTaskBtn");
    Portal.hideAlert(alertEl);

    const fd = new FormData(form);
    const taskId = fd.get("task_id");
    const title = String(fd.get("title") || "").trim();
    const assignedTo = String(fd.get("assigned_to") || "");
    if (!taskId) {
      Portal.showAlert(alertEl, "تعذر تحديد المهمة.");
      return;
    }
    if (!title) {
      Portal.showAlert(alertEl, "عنوان المهمة مطلوب.");
      return;
    }
    if (!assignedTo) {
      Portal.showAlert(alertEl, isSubsectionLead || (isSectionManager && !isAdminUser) ? "يجب اختيار محامٍ من القسم." : "يجب اختيار مدير القسم.");
      return;
    }

    const body = {
      title,
      assigned_to: assignedTo,
      due_at: Portal.buildDueAt(fd.get("due_at"), fd.get("due_time")),
      attachments: [...form.querySelectorAll('input[name="edit_task_attachment_ids"]:checked')].map((el) => el.value),
    };

    if (submitBtn) submitBtn.disabled = true;
    try {
      await Portal.request(`/dashboard/tasks/${taskId}`, { method: "PATCH", body: JSON.stringify(body) });
      dialog?.close();
      Portal.showToast("تم الحفظ");
      await refresh();
      await openTaskDetail(taskId);
    } catch (error) {
      Portal.showAlert(alertEl, error.message);
      Portal.showToast(error.message, "error");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  function setupEditTaskControls() {
    if ((!isAdminUser && !isSectionManager && !isSubsectionLead) || editTaskControlsBound) return;
    editTaskControlsBound = true;

    document.body.addEventListener("click", (event) => {
      if (event.target.closest("#cancelEditTaskBtn")) {
        document.getElementById("editTaskDialog")?.close();
      }
    });

    document.body.addEventListener("submit", async (event) => {
      const form = event.target;
      if (form?.id !== "editTaskForm") return;
      event.preventDefault();
      await saveEditTaskForm(form);
    });
  }

  function setupSearchControls() {
    [clientsSearch, casesSearch, tasksSearch, taskStatusFilter, taskAssigneeFilter].forEach((el) => {
      el?.addEventListener("input", renderPage);
      el?.addEventListener("change", renderPage);
    });

    if (!taskDateInput) return;

    taskDateInput.value = selectedTaskDate;

    taskDateToday?.addEventListener("click", () => {
      taskDateMode = "today";
      selectedTaskDate = Portal.formatDateInput(new Date());
      taskDateInput.value = selectedTaskDate;
      taskDateToday.classList.add("is-active");
      taskShowAllBtn?.classList.remove("is-active");
      renderPage();
    });

    taskShowAllBtn?.addEventListener("click", () => {
      taskDateMode = "all";
      taskShowAllBtn.classList.add("is-active");
      taskDateToday?.classList.remove("is-active");
      renderPage();
    });

    taskDateInput?.addEventListener("change", () => {
      taskDateMode = "today";
      selectedTaskDate = taskDateInput.value;
      taskDateToday?.classList.add("is-active");
      taskShowAllBtn?.classList.remove("is-active");
      renderPage();
    });

    taskDatePrev?.addEventListener("click", () => {
      const d = new Date(selectedTaskDate);
      d.setDate(d.getDate() - 1);
      selectedTaskDate = Portal.formatDateInput(d);
      taskDateInput.value = selectedTaskDate;
      taskDateMode = "today";
      renderPage();
    });

    taskDateNext?.addEventListener("click", () => {
      const d = new Date(selectedTaskDate);
      d.setDate(d.getDate() + 1);
      selectedTaskDate = Portal.formatDateInput(d);
      taskDateInput.value = selectedTaskDate;
      taskDateMode = "today";
      renderPage();
    });

    taskDateToday?.classList.add("is-active");
  }

  function setupListActions() {
    document.body.addEventListener("change", (event) => {
      const fileInput = event.target.closest(".portal-attachment-file-input");
      if (!fileInput?.files?.[0]) return;
      if (fileInput.closest(".portal-attachment-row--saved")) return;

      const row = fileInput.closest(".portal-attachment-row");
      const nameEl = row?.querySelector(".portal-attachment-file-name");
      const labelInput = row?.querySelector(".portal-attachment-label");
      const file = fileInput.files[0];
      if (nameEl) nameEl.textContent = file.name;
      if (labelInput && !labelInput.value.trim()) {
        labelInput.value = file.name;
      }
      row?.querySelector(".portal-attachment-download")?.remove();
      row?.removeAttribute("data-attachment-id");
      row?.removeAttribute("data-filename");
      row?.removeAttribute("data-url");
    });

    document.body.addEventListener("focusout", (event) => {
      const input = event.target.closest?.(".portal-attachment-row--saved .portal-attachment-name-input");
      if (input) saveCaseAttachmentName(input);
    });

    document.body.addEventListener("keydown", (event) => {
      const input = event.target.closest?.(".portal-attachment-row--saved .portal-attachment-name-input");
      if (input) {
        if (event.key === "Enter") {
          event.preventDefault();
          input.blur();
        } else if (event.key === "Escape") {
          event.preventDefault();
          input.value = input.dataset.saved || "";
          input.blur();
        }
        return;
      }
      if (event.key === "Escape") closeFileMenus();
    });

    function folderUploadKind(file) {
      const name = String(file?.name || file?.webkitRelativePath || "").toLowerCase();
      if (
        Portal.isBlockedUploadFile?.(file) ||
        name.endsWith(".zip") ||
        name.endsWith(".zipx") ||
        name.includes(".zip.")
      ) {
        return "zip";
      }
      return "ok";
    }

    async function uploadCaseFolder(fileList, { requireFolder = true } = {}) {
      const files = [...fileList];
      if (!files.length) return;
      const folderName = requireFolder
        ? String(files[0].webkitRelativePath || "")
            .split(/[/\\]/)[0]
            .trim()
        : "";
      if (requireFolder && !folderName) {
        Portal.showToast("اختر مجلداً.", "error");
        return;
      }
      const accepted = [];
      let zips = 0;
      for (const file of files) {
        if (folderUploadKind(file) === "zip") zips += 1;
        else accepted.push(file);
      }
      if (!accepted.length) {
        Portal.showToast(
          zips ? Portal.ZIP_REJECT_MESSAGE || "لا يمكن رفع ملفات ZIP." : "لم يتم اختيار ملفات.",
          "error"
        );
        return;
      }
      const caseId = caseDetailRoot()?.querySelector("[data-case-id]")?.dataset.caseId;
      if (!caseId) return;
      const addBtn = document.getElementById("addAttachmentBtn");
      if (addBtn) addBtn.disabled = true;
      openCaseFilesPanel();
      const uploaded = [];
      try {
        for (const file of accepted) {
          const fd = new FormData();
          fd.append("label", file.name);
          fd.append("file", file);
          const data = await Portal.upload(`/dashboard/cases/${caseId}/attachments`, fd);
          if (data?.attachment) {
            uploaded.push({
              ...data.attachment,
              folder: folderName,
              label: data.attachment.label || file.name,
            });
          }
        }
      } catch (error) {
        Portal.showToast(error.message, "error");
      } finally {
        if (addBtn) addBtn.disabled = false;
      }
      if (!uploaded.length) return;
      const list = document.getElementById("caseAttachmentsList");
      if (!list) return;
      list.querySelector(".portal-detail-empty")?.remove();
      if (!folderName) {
        list.insertAdjacentHTML(
          "beforeend",
          uploaded.map((item) => savedAttachmentRow(item, isAdminOnly, isAdminOnly)).join("")
        );
        refreshCaseAttachmentCount();
        const saved = await saveCaseDetail(caseId, { quiet: true, skipAttachmentRender: true });
        if (!saved) return;
        const notes = [];
        if (zips) notes.push("تم تجاهل ملفات ZIP");
        Portal.showToast(notes.length ? `تم رفع الملفات. ${notes.join(". ")}.` : "تم رفع الملفات.", "success");
        return;
      }
      let block = [...list.querySelectorAll(".portal-attachment-folder")].find((el) => el.dataset.folder === folderName);
      if (!block) {
        const holder = document.createElement("div");
        holder.innerHTML = caseAttachmentListHtml(uploaded, isAdminOnly, isAdminOnly);
        block = holder.firstElementChild;
        list.prepend(block);
      } else {
        const filesEl = block.querySelector(".portal-attachment-folder__files");
        filesEl?.insertAdjacentHTML(
          "beforeend",
          uploaded.map((item) => savedAttachmentRow(item, isAdminOnly, isAdminOnly)).join("")
        );
        const count = block.querySelector(".portal-attachment-folder__toggle span[dir='ltr']");
        if (count) count.textContent = String(block.querySelectorAll(".portal-attachment-row").length);
      }
      const toggle = block?.querySelector(".portal-attachment-folder__toggle");
      const panel = block?.querySelector(".portal-attachment-folder__files");
      if (toggle) toggle.setAttribute("aria-expanded", "true");
      if (panel) panel.hidden = false;
      refreshCaseAttachmentCount();
      const saved = await saveCaseDetail(caseId, { quiet: true, skipAttachmentRender: true });
      if (!saved) return;
      const notes = [];
      if (zips) notes.push("تم تجاهل ملفات ZIP");
      Portal.showToast(notes.length ? `تم رفع المجلد. ${notes.join(". ")}.` : "تم رفع المجلد.", "success");
    }

    function bindCaseFileInput(input, requireFolder) {
      if (!input || input.dataset.bound) return;
      input.dataset.bound = "1";
      input.addEventListener("change", () => {
        const picked = [...(input.files || [])];
        input.value = "";
        if (picked.length) uploadCaseFolder(picked, { requireFolder });
      });
    }

    bindCaseFileInput(document.getElementById("caseFolderInput"), true);
    bindCaseFileInput(document.getElementById("caseFilesInput"), false);

    document.body.addEventListener("click", async (event) => {
      const fileMenuBtn = event.target.closest(".portal-file-menu-btn");
      if (fileMenuBtn) {
        const menu = fileMenuBtn.parentElement?.querySelector(".portal-file-menu");
        const willOpen = Boolean(menu?.hidden);
        closeFileMenus();
        if (menu && willOpen) {
          menu.hidden = false;
          fileMenuBtn.setAttribute("aria-expanded", "true");
        }
        return;
      }
      if (event.target.closest(".portal-file-menu")) {
        queueMicrotask(() => closeFileMenus());
      } else {
        closeFileMenus();
      }

      const renameBtn = event.target.closest("[data-action='rename-attachment']");
      if (renameBtn) {
        event.preventDefault();
        beginCaseAttachmentRename(renameBtn.closest(".portal-attachment-row"));
        return;
      }

      const filesToggle = event.target.closest("#caseFilesToggle");
      if (filesToggle) {
        const panel = document.getElementById("caseFilesPanel");
        const open = filesToggle.getAttribute("aria-expanded") !== "true";
        filesToggle.setAttribute("aria-expanded", open ? "true" : "false");
        if (panel) panel.hidden = !open;
        return;
      }

      if (event.target.closest("#closeDetailBtn")) {
        if (pageType === "case") {
          document.getElementById("caseBackLink")?.click();
          return;
        }
        closeDetailDialog();
        return;
      }

      if (event.target.closest("#closeAttachmentPreviewBtn")) {
        attachmentPreviewDialog?.close();
        return;
      }

      if (event.target.closest("#saveCaseBtn")) {
        const caseId = caseDetailRoot()?.querySelector("[data-case-id]")?.dataset.caseId;
        if (caseId) saveCaseDetail(caseId);
        return;
      }

      const folderToggle = event.target.closest(".portal-attachment-folder__toggle");
      if (folderToggle) {
        const panel = folderToggle.parentElement?.querySelector(".portal-attachment-folder__files");
        const open = folderToggle.getAttribute("aria-expanded") !== "true";
        folderToggle.setAttribute("aria-expanded", open ? "true" : "false");
        if (panel) panel.hidden = !open;
        return;
      }

      if (event.target.closest("#addAttachmentFilesBtn")) {
        event.preventDefault();
        openCaseFilesPanel();
        document.getElementById("caseFilesInput")?.click();
        return;
      }

      if (event.target.closest("#addAttachmentFolderBtn")) {
        event.preventDefault();
        openCaseFilesPanel();
        document.getElementById("caseFolderInput")?.click();
        return;
      }

      if (event.target.closest("#addAttachmentBtn")) {
        event.preventDefault();
        const menu = document.getElementById("addAttachmentMenu");
        const willOpen = Boolean(menu?.hidden);
        closeFileMenus();
        if (menu && willOpen) {
          menu.hidden = false;
          document.getElementById("addAttachmentBtn")?.setAttribute("aria-expanded", "true");
        }
        return;
      }

      const attachmentRemove = event.target.closest(".portal-attachment-remove");
      if (attachmentRemove) {
        const row = attachmentRemove.closest(".portal-attachment-row");
        const isSaved = row?.classList.contains("portal-attachment-row--saved");
        if (isSaved && !isAdminOnly) return;
        const folder = row?.closest(".portal-attachment-folder");
        row?.remove();
        if (folder && !folder.querySelector(".portal-attachment-row")) folder.remove();
        refreshCaseAttachmentCount();
        if (isSaved) {
          const caseId = caseDetailRoot()?.querySelector("[data-case-id]")?.dataset.caseId;
          if (caseId) await saveCaseDetail(caseId, { quiet: true });
        }
        return;
      }

      const statusBtn = event.target.closest(".portal-status-btn");
      if (statusBtn) {
        const taskId = detailDialogBody.querySelector("[data-task-id]")?.dataset.taskId;
        if (!taskId) return;
        if (statusBtn.dataset.status === "open") askIncompleteReason(taskId);
        else updateTaskStatus(taskId, statusBtn.dataset.status);
        return;
      }

      if (event.target.closest("a[href]")) return;

      const btn = event.target.closest("[data-action]");
      if (!btn) return;

      const action = btn.dataset.action;
      const id = btn.dataset.id;

      if (action === "view-attachment") {
        event.preventDefault();
        event.stopPropagation();
        await openAttachmentPreview(
          btn.dataset.viewUrl,
          btn.dataset.mimeType || "",
          btn.dataset.label || "",
          btn.dataset.originalName || "",
          btn.dataset.filename || ""
        );
        return;
      }

      if (action === "archive-case") {
        event.preventDefault();
        event.stopPropagation();
        await archiveCaseEntity(id);
        return;
      }

      if (action === "edit-case" || action === "assign-case-section") {
        event.preventDefault();
        event.stopPropagation();
        if (action === "edit-case" && !isAdminOnly && !isSectionManager) return;
        closeDetailDialog();
        await openEditCaseDialog(id, { assignSection: action === "assign-case-section" });
        return;
      }

      if (action === "edit-client") {
        event.preventDefault();
        event.stopPropagation();
        if (!isAdminOnly) return;
        closeDetailDialog();
        await openEditClientDialog(id);
        return;
      }

      if (action === "edit-task") {
        event.preventDefault();
        event.stopPropagation();
        closeDetailDialog();
        await openEditTaskDialog(id);
        return;
      }

      if (action === "delete-client" || action === "delete-task") {
        event.preventDefault();
        event.stopPropagation();
        if (isAdminUser && !isAdminOnly) return;
        const type = action.replace("delete-", "");
        await deleteEntity(type, id);
        return;
      }

      if (action === "task-done") {
        event.preventDefault();
        await updateTaskStatus(id, "done", "", { openDetail: false });
        return;
      }
      if (action === "task-incomplete") {
        event.preventDefault();
        askIncompleteReason(id, { openDetail: false });
        return;
      }

      if (action === "show-client") openClientDetail(id);
      if (action === "show-case") {
        window.location.href = `case.html?id=${encodeURIComponent(id)}`;
        return;
      }
      if (action === "show-task") openTaskDetail(id);
    });
  }

  async function refresh() {
    if (pageType === "case") {
      const id = new URLSearchParams(window.location.search).get("id");
      if (id) await openCaseDetail(id);
      return;
    }
    if (pageType === "archived") {
      const data = await Portal.request("/dashboard/archived");
      archivedCases = data.cases || [];
      dashboardData = {
        cases: archivedCases,
        tasks: [],
        clients: [],
        stats: {},
      };
      renderPage();
      return;
    }
    dashboardData = await Portal.request("/dashboard/summary");
    if (isAdminUser) {
      syncClientsFromDashboard();
    }
    renderPage();
  }

  function updateCasesPanelTitle() {
    const el = document.getElementById("casesPanelTitle");
    if (!el) return;
    if (isAdminUser && caseInboxMode === "inbox") {
      el.textContent = "صندوق الوارد";
      return;
    }
    el.textContent = isAdminUser
      ? Portal.t("portal.dashboard.officeCases", "قضايا المكتب")
      : isSectionManager
        ? "قضايا القسم"
        : Portal.t("portal.dashboard.cases", "قضاياي");
  }

  function setupCaseInboxFilter() {
    const group = document.getElementById("casesInboxGroup");
    if (!isAdminUser || pageType !== "cases" || !group) return;
    group.hidden = false;
    const setMode = (mode) => {
      caseInboxMode = mode === "inbox" ? "inbox" : "all";
      group.querySelectorAll("[data-inbox]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.inbox === caseInboxMode);
      });
      const url = new URL(window.location.href);
      if (caseInboxMode === "inbox") url.searchParams.set("inbox", "1");
      else url.searchParams.delete("inbox");
      history.replaceState({}, "", url.pathname + url.search);
      updateCasesPanelTitle();
      renderPage();
    };
    group.querySelectorAll("[data-inbox]").forEach((btn) => {
      btn.addEventListener("click", () => setMode(btn.dataset.inbox));
    });
    setMode(caseInboxMode);
  }

  function renderHome() {
    if (!dashboardUser || !dashboardData) return;
    renderWelcome(dashboardUser);
    renderStats(dashboardData.stats);

    const homeCasesTitle = document.getElementById("homeCasesTitle");
    if (homeCasesTitle) {
      homeCasesTitle.textContent = isAdminUser ? "أحدث القضايا" : isSectionManager ? "أحدث قضايا القسم" : "أحدث قضاياي";
    }

    const homeClientsPanel = document.getElementById("homeClientsPanel");
    if (isAdminUser && homeClientsPanel) {
      homeClientsPanel.hidden = false;
      renderClients(dashboardData.clients.slice(0, PREVIEW_LIMIT), document.getElementById("homeClientsList"));
    }

    renderCases(dashboardData.cases.slice(0, PREVIEW_LIMIT), document.getElementById("homeCasesList"));
    renderTasks(dashboardData.tasks.slice(0, PREVIEW_LIMIT), document.getElementById("homeTasksList"));

    const inboxPanel = document.getElementById("homeInboxPanel");
    const inboxText = document.getElementById("homeInboxText");
    const inboxLink = document.getElementById("homeInboxLink");
    const inboxTitle = inboxPanel?.querySelector("h2");
    const inbox = dashboardData.inbox;
    if (inboxPanel) {
      const showAdminInbox = Boolean(isAdminUser && inbox?.kind === "admin");
      const showSectionInbox = Boolean(isSectionManager && inbox?.section_id);
      inboxPanel.hidden = !showAdminInbox && !showSectionInbox;
      if (showAdminInbox) {
        const inboxCases = (dashboardData.cases || []).filter((item) => isStaffInboxCase(item));
        const count = Number(inbox.count || inboxCases.length || 0);
        if (inboxTitle) inboxTitle.textContent = "صندوق الوارد";
        if (inboxText) {
          inboxText.textContent = count
            ? `${Portal.formatNumber(count)} قضية بانتظار التوزيع.`
            : "لا قضايا جديدة.";
        }
        if (inboxLink) inboxLink.href = "cases.html?inbox=1";
        const inboxList = document.getElementById("homeInboxList");
        if (inboxList) {
          inboxList.hidden = !inboxCases.length;
          if (inboxCases.length) renderCases(inboxCases.slice(0, PREVIEW_LIMIT), inboxList);
          else inboxList.innerHTML = "";
        }
      } else if (showSectionInbox) {
        const inboxList = document.getElementById("homeInboxList");
        if (inboxList) {
          inboxList.hidden = true;
          inboxList.innerHTML = "";
        }
        const count = Number(inbox.count || 0);
        if (inboxTitle) inboxTitle.textContent = "صندوق القضايا الجديدة";
        if (inboxText) {
          inboxText.textContent = count
            ? `${Portal.formatNumber(count)} قضية جديدة.`
            : "لا قضايا جديدة.";
        }
        if (inboxLink) {
          inboxLink.href = `/portal/section?id=${encodeURIComponent(inbox.section_id)}&ss=uncategorized`;
        }
      }
    }
  }

  function renderPage() {
    if (!dashboardUser) return;

    if (pageType === "archived") {
      const titleEl = document.getElementById("casesPanelTitle");
      if (titleEl) {
        titleEl.textContent = isAdminUser ? "القضايا المؤرشفة" : "قضاياي المؤرشفة";
      }
      renderCases(archivedCases);
      return;
    }

    if (!dashboardData) return;

    if (pageType === "home") {
      renderHome();
      return;
    }

    if (welcomeText) {
      renderWelcome(dashboardUser);
    }

    if (pageType === "clients" && isAdminUser) {
      clients = dashboardData.clients || [];
      renderClients(clients);
      return;
    }

    if (pageType === "cases") {
      updateCasesPanelTitle();
      renderCases(dashboardData.cases);
      return;
    }

    if (pageType === "tasks") {
      updateTasksPanelTitle();
      renderTasks(dashboardData.tasks);
      return;
    }

    if (pageType === "calendar") {
      window.CalendarPage?.sync?.(dashboardData);
    }
  }

  function bindDialogRefs() {
    addCaseDialog = document.getElementById("addCaseDialog");
    addTaskDialog = document.getElementById("addTaskDialog");
    editTaskDialog = document.getElementById("editTaskDialog");
    editCaseDialog = document.getElementById("editCaseDialog");
    addClientDialog = document.getElementById("addClientDialog");
    detailDialog = document.getElementById("detailDialog");
    detailDialogBody = document.getElementById("detailDialogBody");
    confirmDeleteDialog = document.getElementById("confirmDeleteDialog");
    confirmDeleteMessage = document.getElementById("confirmDeleteMessage");
    confirmDeleteCancel = document.getElementById("confirmDeleteCancel");
    confirmDeleteOk = document.getElementById("confirmDeleteOk");
    attachmentPreviewDialog = document.getElementById("attachmentPreviewDialog");
    attachmentPreviewBody = document.getElementById("attachmentPreviewBody");
    attachmentPreviewTitle = document.getElementById("attachmentPreviewTitle");
    addCaseForm = document.getElementById("addCaseForm");
    addTaskForm = document.getElementById("addTaskForm");
    editTaskForm = document.getElementById("editTaskForm");
    editCaseForm = document.getElementById("editCaseForm");
    addClientForm = document.getElementById("addClientForm");
    addCaseAlert = document.getElementById("addCaseAlert");
    addTaskAlert = document.getElementById("addTaskAlert");
    editTaskAlert = document.getElementById("editTaskAlert");
    editCaseAlert = document.getElementById("editCaseAlert");
    addClientAlert = document.getElementById("addClientAlert");
    caseAssigneeSelect = document.getElementById("caseAssigneeSelect");
    caseSectionSelect = document.getElementById("caseSectionSelect");
    caseClientSelect = document.getElementById("caseClientSelect");
    taskAssigneeSelect = document.getElementById("taskAssigneeSelect");
    editTaskAssigneeSelect = document.getElementById("editTaskAssigneeSelect");
    taskAssigneeField = document.getElementById("taskAssigneeField");
    taskCaseSelect = document.getElementById("taskCaseSelect");
    setupIncompleteReasonDialog();
  }

  async function ensureDialogs() {
    if (document.getElementById("detailDialog")) {
      bindDialogRefs();
      return;
    }
    try {
      const res = await fetch("dialogs.fragment.html?v=38");
      if (res.ok) {
        document.body.insertAdjacentHTML("beforeend", await res.text());
        bindDialogRefs();
      }
    } catch {
      /* ignore */
    }
  }

  async function ensurePortalPush() {
    if (window.PortalPush) return;
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "portal-push.js?v=2";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Failed to load push module"));
      document.head.appendChild(script);
    });
  }

  async function openPendingTaskFromUrl() {
    const taskId = new URLSearchParams(window.location.search).get("task");
    if (!taskId) return;
    await openTaskDetail(taskId);
    history.replaceState({}, "", window.location.pathname);
  }

  function setupPushNavigation() {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.addEventListener("message", (event) => {
      if (event.data?.type !== "portal-open-url") return;
      const url = new URL(event.data.url, window.location.origin);
      const taskId = url.searchParams.get("task");
      if (taskId) {
        openTaskDetail(taskId);
        return;
      }
      window.location.href = url.pathname + url.search;
    });
  }

  async function boot(page = "home") {
    pageType = page;
    await ensureDialogs();
    if (typeof PortalNav !== "undefined" && PortalNav.initChangePasswordDialog) {
      PortalNav.initChangePasswordDialog();
    }

    const user = await Portal.requireAuth();
    if (!user) return;

    dashboardUser = user;
    isAdminUser = user.role === "admin" || user.role === "assistant";
    isAdminOnly = user.role === "admin";
    isSectionManager = user.role === "section_manager";
    isSubsectionLead = user.role === "lawyer" && Array.isArray(user.led_subsections) && user.led_subsections.length > 0;
    canCreateTasks = isAdminUser || isSectionManager || user.role === "lawyer";
    canAssignTaskToOthers = isSectionManager || isSubsectionLead;

    if (pageType === "clients" && !isAdminUser) {
      window.location.href = "home.html";
      return;
    }

    if (pageType === "archived" && !isAdminUser) {
      window.location.href = "home.html";
      return;
    }

    PortalNav.init(user);

    if (pageType === "case") {
      const caseId = new URLSearchParams(window.location.search).get("id");
      if (!caseId) {
        window.location.href = "cases.html";
        return;
      }
      const back = document.getElementById("caseBackLink");
      if (back && document.referrer) {
        try {
          const ref = new URL(document.referrer);
          if (ref.origin === window.location.origin && !ref.pathname.endsWith("/case.html")) {
            back.addEventListener("click", (event) => {
              event.preventDefault();
              history.back();
            });
          }
        } catch {
          /* keep the cases link */
        }
      }
    }

    if (isAdminUser || isSectionManager) setupLibraryPicker();

    if (isAdminUser) {
      if (adminNavLinks) adminNavLinks.hidden = false;
      await loadAssignees();

      if (pageType === "clients") setupClientControls();
      if (pageType === "cases") {
        setupCaseControls();
        setupCaseInboxFilter();
      }
    } else if (isSectionManager) {
      await loadAssignees();
    } else if (isSubsectionLead) {
      await loadAssignees();
    } else if (user.role === "lawyer") {
      assigneeNames = { [user.id]: user.name };
    }

    if (pageType === "tasks" || pageType === "calendar") setupTaskControls();
    if (pageType === "tasks" && (isAdminUser || isSectionManager || isSubsectionLead)) setupTaskScopeControls();
    if (pageType === "tasks") setupTaskKindControls();
    if (isAdminUser || isSectionManager) {
      setupEditCaseControls();
    }
    if (isAdminUser || isSectionManager || isSubsectionLead) {
      setupEditTaskControls();
    }
    if (pageType === "tasks") setupSearchControls();
    if (pageType === "cases" || pageType === "archived") setupSearchControls();
    if (pageType === "clients") setupSearchControls();

    setupListActions();
    setupAttachmentPreview();
    setupPushNavigation();

    await refresh();
    await openPendingTaskFromUrl();

    try {
      await ensurePortalPush();
      PortalPush.ensureManifest();
      PortalPush.registerServiceWorker();
      if (document.getElementById("pushNotifyPanel")) {
        await PortalPush.initUi("pushNotifyPanel", { role: user.role });
      }
    } catch {
      /* push optional */
    }

    return dashboardUser;
  }

  window.addEventListener("gz:languagechange", renderPage);

  return {
    boot,
    refresh,
    renderPage,
    getState: () => ({ user: dashboardUser, data: dashboardData }),
  };
})();
