/**
 * =========================================================================
 * MODULE ĐĂNG KÝ & THEO DÕI NGHỈ PHÉP - CHI NHÁNH 23
 * =========================================================================
 */

const LEAVE_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbyKs6gr2Ee_upTnHcsgJXZe2-acIcSjdrQGwpWrD5pBgS5lK_hqylzoVbPa4ZXlb0nE/exec";

const LOCAL_LEAVE_CACHE_KEY = "VPDK_CN23_LEAVE_LIST";
let allLeaves = [];
let currentFilteredLeaves = [];
let currentLeaveUser = null;

function getLoggedUser() {
  try {
    const raw =
      sessionStorage.getItem("family_user") ||
      sessionStorage.getItem("currentUser") ||
      sessionStorage.getItem("binhduong_user") ||
      sessionStorage.getItem("vpdk_current_user");
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function showLeaveToast(message, type = "success") {
  const el = document.getElementById("leaveToast");
  if (!el) return;
  el.className =
    "fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl text-xs sm:text-sm font-bold text-white flex items-center gap-2 transition-all " +
    (type === "error" ? "bg-rose-600" : "bg-emerald-600");
  el.innerHTML = `<i class="fa-solid ${type === "error" ? "fa-circle-exclamation" : "fa-circle-check"}"></i><span>${escapeHtml(message)}</span>`;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 4000);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInputDateToVN(isoDate) {
  if (!isoDate || !isoDate.includes("-")) return isoDate || "";
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
}

function parseLeaveDateObj(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, d] = s.slice(0, 10).split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  }
  return null;
}

function toISODate(dateObj) {
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
  const dd = String(dateObj.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getTodayVN() {
  return formatInputDateToVN(getTodayISO());
}

function getTodayISO() {
  return toISODate(new Date());
}

function switchLeaveTab(tab) {
  const formSec = document.getElementById("leaveFormSection");
  const listSec = document.getElementById("leaveListSection");
  const btnForm = document.getElementById("tabBtnLeaveForm");
  const btnList = document.getElementById("tabBtnLeaveList");

  if (tab === "list") {
    formSec?.classList.add("hidden");
    listSec?.classList.remove("hidden");
    btnList?.classList.add("bg-rose-600", "text-white", "shadow-sm");
    btnList?.classList.remove("text-slate-600");
    btnForm?.classList.remove("bg-rose-600", "text-white", "shadow-sm");
    btnForm?.classList.add("text-slate-600");
  } else {
    listSec?.classList.add("hidden");
    formSec?.classList.remove("hidden");
    btnForm?.classList.add("bg-rose-600", "text-white", "shadow-sm");
    btnForm?.classList.remove("text-slate-600");
    btnList?.classList.remove("bg-rose-600", "text-white", "shadow-sm");
    btnList?.classList.add("text-slate-600");
  }
}

function toggleHalfDaySession() {
  const checkedType = document.querySelector('input[name="leaveType"]:checked')?.value || "Cả ngày";
  const box = document.getElementById("halfDaySessionBox");

  document.querySelectorAll("[data-leave-type-card]").forEach((card) => {
    card.classList.remove("is-selected-rose", "is-selected-amber");
    if (card.dataset.leaveTypeCard === checkedType) {
      card.classList.add(checkedType === "Nửa ngày" ? "is-selected-amber" : "is-selected-rose");
    }
  });

  if (!box) return;
  if (checkedType === "Nửa ngày") {
    box.classList.remove("hidden");
  } else {
    box.classList.add("hidden");
  }
}

function syncLeaveSessionCards() {
  const checkedSession = document.querySelector('input[name="leaveSession"]:checked')?.value || "Buổi sáng";
  document.querySelectorAll("[data-leave-session-card]").forEach((card) => {
    card.classList.remove("is-selected-morning", "is-selected-afternoon");
    if (card.dataset.leaveSessionCard === checkedSession) {
      card.classList.add(checkedSession === "Buổi chiều" ? "is-selected-afternoon" : "is-selected-morning");
    }
  });
}

function populateUserForm() {
  currentLeaveUser = getLoggedUser();
  if (!currentLeaveUser) return;
  const fullname = currentLeaveUser.fullname || currentLeaveUser.name || currentLeaveUser.username || "";
  const dept = currentLeaveUser.department || currentLeaveUser.dept || "Chi nhánh 23";
  const pos = currentLeaveUser.position || currentLeaveUser.role || "Cán bộ";

  const elName = document.getElementById("leaveFullname");
  const elDept = document.getElementById("leaveDept");
  const elPos = document.getElementById("leavePosition");
  if (elName) elName.value = fullname;
  if (elDept) elDept.value = dept;
  if (elPos) elPos.value = pos;
}

async function fetchLeaveRequests() {
  try {
    const res = await fetch(`${LEAVE_SCRIPT_URL}?action=getLeaveRequests&_t=${Date.now()}`, { cache: "no-store" });
    const json = await res.json();
    if (json && json.success && Array.isArray(json.data)) {
      allLeaves = json.data;
      localStorage.setItem(LOCAL_LEAVE_CACHE_KEY, JSON.stringify(allLeaves));
      renderLeaveTable();
      return;
    }
  } catch (err) {
    console.warn("Không thể tải danh sách nghỉ phép từ cloud, dùng cache cục bộ:", err);
  }

  try {
    const cached = localStorage.getItem(LOCAL_LEAVE_CACHE_KEY);
    if (cached) {
      allLeaves = JSON.parse(cached) || [];
    }
  } catch (e) {}
  renderLeaveTable();
}

function applyQuickPeriod(period) {
  const fromEl = document.getElementById("filterLeaveFromDate");
  const toEl = document.getElementById("filterLeaveToDate");
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  document.querySelectorAll("[data-leave-period]").forEach((btn) => {
    const isActive = btn.dataset.leavePeriod === period;
    btn.className = isActive
      ? "px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white transition"
      : "px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition";
  });

  if (!fromEl || !toEl) return;
  if (period === "today") {
    const iso = toISODate(today);
    fromEl.value = iso;
    toEl.value = iso;
  } else if (period === "week") {
    const day = today.getDay(); // 0=CN, 1=T2..6=T7
    const diffToMon = day === 0 ? -6 : 1 - day;
    const mon = new Date(today);
    mon.setDate(today.getDate() + diffToMon);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    fromEl.value = toISODate(mon);
    toEl.value = toISODate(sun);
  } else if (period === "month") {
    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    fromEl.value = toISODate(first);
    toEl.value = toISODate(last);
  } else {
    fromEl.value = "";
    toEl.value = "";
  }
  renderLeaveTable();
}

function renderLeaveTable() {
  const tbody = document.getElementById("leaveTableBody");
  const badge = document.getElementById("leaveBadgeCount");
  const statToday = document.getElementById("statLeaveToday");
  const statTotal = document.getElementById("statLeaveTotal");
  const statDays = document.getElementById("statLeaveDays");

  const todayVN = getTodayVN();
  const todayCount = allLeaves.filter((x) => {
    const dObj = parseLeaveDateObj(x.leaveDate);
    return dObj ? formatInputDateToVN(toISODate(dObj)) === todayVN : x.leaveDate === todayVN;
  }).length;

  const keyword = (document.getElementById("filterLeaveSearch")?.value || "").trim().toLowerCase();
  const fromISO = document.getElementById("filterLeaveFromDate")?.value || "";
  const toISO = document.getElementById("filterLeaveToDate")?.value || "";
  const sortOrder = document.getElementById("sortLeaveOrder")?.value || "desc";

  const fromDate = fromISO ? parseLeaveDateObj(fromISO) : null;
  const toDate = toISO ? parseLeaveDateObj(toISO) : null;

  const filtered = allLeaves.filter((item) => {
    const dObj = parseLeaveDateObj(item.leaveDate);
    if (fromDate && (!dObj || dObj < fromDate)) return false;
    if (toDate && (!dObj || dObj > toDate)) return false;
    if (keyword) {
      const hay = `${item.fullname} ${item.department} ${item.leaveType} ${item.session} ${item.reason} ${item.leaveDate}`.toLowerCase();
      if (!hay.includes(keyword)) return false;
    }
    return true;
  });

  // Sắp xếp theo Ngày nghỉ
  filtered.sort((a, b) => {
    const da = parseLeaveDateObj(a.leaveDate)?.getTime() || 0;
    const db = parseLeaveDateObj(b.leaveDate)?.getTime() || 0;
    return sortOrder === "asc" ? da - db : db - da;
  });

  currentFilteredLeaves = filtered;
  const filteredDays = filtered.reduce((sum, x) => sum + (parseFloat(x.days) || (x.leaveType === "Nửa ngày" ? 0.5 : 1)), 0);
  if (badge) badge.textContent = allLeaves.length;
  if (statToday) statToday.textContent = todayCount;
  if (statTotal) statTotal.textContent = filtered.length;
  if (statDays) statDays.textContent = Number.isInteger(filteredDays) ? filteredDays : filteredDays.toFixed(1);

  if (!tbody) return;
  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="px-4 py-10 text-center text-slate-400">
          Chưa có dữ liệu đăng ký nghỉ phép phù hợp trong khoảng thời gian đã chọn.
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((item) => {
      const isHalf = item.leaveType === "Nửa ngày";
      const badgeHtml = isHalf
        ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
             <i class="fa-solid fa-circle-half-stroke"></i> ${escapeHtml(item.session || "Nửa ngày")} (0.5đ)
           </span>`
        : `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">
             <i class="fa-solid fa-sun"></i> Cả ngày (1đ)
           </span>`;

      return `
        <tr class="hover:bg-slate-50/80 transition">
          <td class="px-4 py-3 font-extrabold text-slate-800 whitespace-nowrap">${escapeHtml(item.leaveDate)}</td>
          <td class="px-4 py-3">
            <div class="font-bold text-slate-900">${escapeHtml(item.fullname)}</div>
            <div class="text-[11px] text-slate-400">${escapeHtml(item.position || "")}</div>
          </td>
          <td class="px-4 py-3 text-slate-600">${escapeHtml(item.department)}</td>
          <td class="px-4 py-3 whitespace-nowrap">${badgeHtml}</td>
          <td class="px-4 py-3 text-slate-700 max-w-xs">${escapeHtml(item.reason)}</td>
        </tr>`;
    })
    .join("");
}

async function handleSubmitLeave(e) {
  e.preventDefault();
  const btn = document.getElementById("btnSubmitLeave");
  const isoDate = document.getElementById("leaveDate")?.value || "";
  const todayISO = getTodayISO();
  const leaveType = document.querySelector('input[name="leaveType"]:checked')?.value || "Cả ngày";
  const session =
    leaveType === "Nửa ngày"
      ? document.querySelector('input[name="leaveSession"]:checked')?.value || "Buổi sáng"
      : "Cả ngày";
  const reason = (document.getElementById("leaveReason")?.value || "").trim();

  if (!isoDate || !reason) {
    showLeaveToast("Vui lòng chọn ngày nghỉ và nhập lý do!", "error");
    return;
  }

  if (isoDate < todayISO) {
    showLeaveToast(
      "Không thể đăng ký nghỉ phép cho ngày trong quá khứ. Vui lòng liên hệ chị Tuyền để bổ sung trực tiếp trên Google Sheets!",
      "error"
    );
    return;
  }

  const payload = {
    action: "createLeaveRequest",
    username: currentLeaveUser?.username || "",
    fullname: document.getElementById("leaveFullname")?.value || "",
    department: document.getElementById("leaveDept")?.value || "",
    position: document.getElementById("leavePosition")?.value || "",
    leaveDate: formatInputDateToVN(isoDate),
    leaveType: leaveType,
    session: session,
    reason: reason
  };

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Đang gửi...</span>`;
  }

  try {
    const res = await fetch(LEAVE_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (json && json.success && json.data) {
      allLeaves.unshift(json.data);
      localStorage.setItem(LOCAL_LEAVE_CACHE_KEY, JSON.stringify(allLeaves));
      document.getElementById("leaveReason").value = "";
      renderLeaveTable();
      showLeaveToast("Đăng ký nghỉ phép thành công!", "success");
      switchLeaveTab("list");
    } else {
      throw new Error(json?.message || "Không thể gửi đăng ký nghỉ phép");
    }
  } catch (err) {
    showLeaveToast(err.message || "Không thể gửi đăng ký nghỉ phép!", "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-paper-plane"></i><span>Gửi Đăng Ký Nghỉ Phép</span>`;
    }
  }
}

function exportLeavesToExcel() {
  if (!currentFilteredLeaves || currentFilteredLeaves.length === 0) {
    showLeaveToast("Không có dữ liệu nghỉ phép để xuất Excel!", "error");
    return;
  }

  const fromISO = document.getElementById("filterLeaveFromDate")?.value || "";
  const toISO = document.getElementById("filterLeaveToDate")?.value || "";
  let rangeLabel = "Tất cả thời gian";
  if (fromISO && toISO) rangeLabel = `Từ ${formatInputDateToVN(fromISO)} đến ${formatInputDateToVN(toISO)}`;
  else if (fromISO) rangeLabel = `Từ ngày ${formatInputDateToVN(fromISO)}`;
  else if (toISO) rangeLabel = `Đến ngày ${formatInputDateToVN(toISO)}`;

  const totalDays = currentFilteredLeaves.reduce(
    (sum, x) => sum + (parseFloat(x.days) || (x.leaveType === "Nửa ngày" ? 0.5 : 1)),
    0
  );

  const rowsHtml = currentFilteredLeaves
    .map((item, idx) => {
      const daysVal = parseFloat(item.days) || (item.leaveType === "Nửa ngày" ? 0.5 : 1);
      return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td style="text-align:center;">${escapeHtml(item.leaveDate)}</td>
          <td>${escapeHtml(item.fullname)}</td>
          <td>${escapeHtml(item.department)}</td>
          <td>${escapeHtml(item.position || "")}</td>
          <td style="text-align:center;">${escapeHtml(item.leaveType)}</td>
          <td style="text-align:center;">${escapeHtml(item.session || "Cả ngày")}</td>
          <td style="text-align:center;">${daysVal}</td>
          <td>${escapeHtml(item.reason)}</td>
        </tr>`;
    })
    .join("");

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="UTF-8"></head>
    <body>
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse; font-family:Arial, sans-serif; font-size:11pt;">
        <tr>
          <td colspan="9" style="font-size:14pt; font-weight:bold; text-align:center; background:#fff1f2; color:#881337;">
            DANH SÁCH ĐĂNG KÝ NGHỈ PHÉP - CHI NHÁNH SỐ 23
          </td>
        </tr>
        <tr>
          <td colspan="9" style="text-align:center; font-style:italic;">
            Phạm vi lọc: ${escapeHtml(rangeLabel)} | Tổng lượt: ${currentFilteredLeaves.length} | Tổng số ngày nghỉ: ${Number.isInteger(totalDays) ? totalDays : totalDays.toFixed(1)} ngày
          </td>
        </tr>
        <tr style="background:#1e3a8a; color:#ffffff; font-weight:bold; text-align:center;">
          <th>STT</th>
          <th>Ngày nghỉ</th>
          <th>Họ và tên</th>
          <th>Đơn vị / Tổ</th>
          <th>Chức danh</th>
          <th>Hình thức</th>
          <th>Buổi nghỉ</th>
          <th>Số ngày</th>
          <th>Lý do nghỉ phép</th>
        </tr>
        ${rowsHtml}
      </table>
    </body>
    </html>`;

  const blob = new Blob(["\uFEFF" + html], { type: "application/vnd.ms-excel;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Danh_sach_nghi_phep_CN23_${getTodayISO().replace(/-/g, "")}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showLeaveToast(`Đã xuất ${currentFilteredLeaves.length} dòng ra file Excel!`, "success");
}

document.addEventListener("DOMContentLoaded", () => {
  populateUserForm();
  toggleHalfDaySession();
  syncLeaveSessionCards();

  const dateInput = document.getElementById("leaveDate");
  const todayISO = getTodayISO();
  if (dateInput) {
    dateInput.min = todayISO;
    if (!dateInput.value || dateInput.value < todayISO) {
      dateInput.value = todayISO;
    }
  }

  document.querySelectorAll('input[name="leaveType"]').forEach((radio) => {
    radio.addEventListener("change", toggleHalfDaySession);
  });
  document.querySelectorAll('input[name="leaveSession"]').forEach((radio) => {
    radio.addEventListener("change", syncLeaveSessionCards);
  });

  document.querySelectorAll("[data-quick-reason]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const reasonEl = document.getElementById("leaveReason");
      if (reasonEl) reasonEl.value = btn.dataset.quickReason;
    });
  });

  document.getElementById("tabBtnLeaveForm")?.addEventListener("click", () => switchLeaveTab("form"));
  document.getElementById("tabBtnLeaveList")?.addEventListener("click", () => switchLeaveTab("list"));
  document.getElementById("btnRefreshLeaves")?.addEventListener("click", fetchLeaveRequests);
  document.getElementById("leaveForm")?.addEventListener("submit", handleSubmitLeave);

  document.getElementById("filterLeaveSearch")?.addEventListener("input", renderLeaveTable);
  document.getElementById("sortLeaveOrder")?.addEventListener("change", renderLeaveTable);

  document.querySelectorAll("[data-leave-period]").forEach((btn) => {
    btn.addEventListener("click", () => applyQuickPeriod(btn.dataset.leavePeriod));
  });

  ["filterLeaveFromDate", "filterLeaveToDate"].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", () => {
      document.querySelectorAll("[data-leave-period]").forEach((btn) => {
        btn.className = "px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition";
      });
      renderLeaveTable();
    });
  });

  document.getElementById("btnClearLeaveDateRange")?.addEventListener("click", () => applyQuickPeriod("all"));
  document.getElementById("btnExportLeaveExcel")?.addEventListener("click", exportLeavesToExcel);

  fetchLeaveRequests();
});
