/**
 * =========================================================================
 * MODULE ĐĂNG KÝ & THEO DÕI NGHỈ PHÉP - CHI NHÁNH 23
 * =========================================================================
 */

const LEAVE_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbyKs6gr2Ee_upTnHcsgJXZe2-acIcSjdrQGwpWrD5pBgS5lK_hqylzoVbPa4ZXlb0nE/exec";

const LOCAL_LEAVE_CACHE_KEY = "VPDK_CN23_LEAVE_LIST";
let allLeaves = [];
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
  setTimeout(() => el.classList.add("hidden"), 3500);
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

function getTodayVN() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function getTodayISO() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${yyyy}-${mm}-${dd}`;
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
  if (!box) return;
  if (checkedType === "Nửa ngày") {
    box.classList.remove("hidden");
  } else {
    box.classList.add("hidden");
  }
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
    const res = await fetch(`${LEAVE_SCRIPT_URL}?action=getLeaveRequests&_t=${Date.now()}`);
    const json = await res.json();
    if (json && json.success && Array.isArray(json.data)) {
      allLeaves = json.data;
      localStorage.setItem(LOCAL_LEAVE_CACHE_KEY, JSON.stringify(allLeaves));
      populateDeptFilter();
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
  populateDeptFilter();
  renderLeaveTable();
}

function populateDeptFilter() {
  const sel = document.getElementById("filterLeaveDept");
  if (!sel) return;
  const currentVal = sel.value;
  const depts = Array.from(new Set(allLeaves.map((x) => (x.department || "").trim()).filter(Boolean))).sort();
  sel.innerHTML =
    `<option value="">Tất cả Đơn vị / Tổ</option>` +
    depts.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join("");
  if (depts.includes(currentVal)) sel.value = currentVal;
}

function renderLeaveTable() {
  const tbody = document.getElementById("leaveTableBody");
  const badge = document.getElementById("leaveBadgeCount");
  const statToday = document.getElementById("statLeaveToday");
  const statTotal = document.getElementById("statLeaveTotal");
  const statDays = document.getElementById("statLeaveDays");

  const todayVN = getTodayVN();
  const todayCount = allLeaves.filter((x) => x.leaveDate === todayVN).length;
  const totalDays = allLeaves.reduce((sum, x) => sum + (parseFloat(x.days) || (x.leaveType === "Nửa ngày" ? 0.5 : 1)), 0);

  if (badge) badge.textContent = allLeaves.length;
  if (statToday) statToday.textContent = todayCount;
  if (statTotal) statTotal.textContent = allLeaves.length;
  if (statDays) statDays.textContent = Number.isInteger(totalDays) ? totalDays : totalDays.toFixed(1);

  const keyword = (document.getElementById("filterLeaveSearch")?.value || "").trim().toLowerCase();
  const deptFilter = document.getElementById("filterLeaveDept")?.value || "";
  const typeFilter = document.getElementById("filterLeaveType")?.value || "";

  const filtered = allLeaves.filter((item) => {
    if (deptFilter && item.department !== deptFilter) return false;
    if (typeFilter && item.leaveType !== typeFilter) return false;
    if (keyword) {
      const hay = `${item.fullname} ${item.department} ${item.reason} ${item.leaveDate}`.toLowerCase();
      if (!hay.includes(keyword)) return false;
    }
    return true;
  });

  if (!tbody) return;
  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="px-4 py-10 text-center text-slate-400">
          Chưa có dữ liệu đăng ký nghỉ phép phù hợp.
        </td>
      </tr>`;
    return;
  }

  const myUser = (currentLeaveUser?.username || "").toLowerCase();
  const isAdmin = myUser === "quandtm";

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

      const canDelete = isAdmin || (myUser && (item.username || "").toLowerCase() === myUser);
      const actionHtml = canDelete
        ? `<button type="button" data-delete-leave="${escapeHtml(item.id)}" title="Hủy đơn nghỉ phép này"
             class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 text-xs font-bold transition">
             <i class="fa-solid fa-trash-can"></i> Hủy
           </button>`
        : `<span class="text-slate-300 text-xs">—</span>`;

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
          <td class="px-4 py-3 text-center whitespace-nowrap">${actionHtml}</td>
        </tr>`;
    })
    .join("");
}

async function handleSubmitLeave(e) {
  e.preventDefault();
  const btn = document.getElementById("btnSubmitLeave");
  const isoDate = document.getElementById("leaveDate")?.value || "";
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
      populateDeptFilter();
      renderLeaveTable();
      showLeaveToast("Đăng ký nghỉ phép thành công!", "success");
      switchLeaveTab("list");
    } else {
      throw new Error(json?.message || "Máy chủ chưa cập nhật API NghiPhep");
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

async function handleDeleteLeave(leaveId) {
  if (!leaveId || !confirm(`Bạn có chắc muốn hủy đơn nghỉ phép ${leaveId}?`)) return;
  try {
    const res = await fetch(LEAVE_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({ action: "deleteLeaveRequest", id: leaveId })
    });
    const json = await res.json();
    if (json && json.success) {
      allLeaves = allLeaves.filter((x) => x.id !== leaveId);
      localStorage.setItem(LOCAL_LEAVE_CACHE_KEY, JSON.stringify(allLeaves));
      renderLeaveTable();
      showLeaveToast(`Đã hủy đơn ${leaveId}`, "success");
    } else {
      showLeaveToast(json?.message || "Không thể hủy đơn!", "error");
    }
  } catch (err) {
    showLeaveToast("Lỗi kết nối khi hủy đơn!", "error");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  populateUserForm();

  const dateInput = document.getElementById("leaveDate");
  if (dateInput && !dateInput.value) dateInput.value = getTodayISO();

  document.querySelectorAll('input[name="leaveType"]').forEach((radio) => {
    radio.addEventListener("change", toggleHalfDaySession);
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
  document.getElementById("filterLeaveDept")?.addEventListener("change", renderLeaveTable);
  document.getElementById("filterLeaveType")?.addEventListener("change", renderLeaveTable);

  document.getElementById("leaveTableBody")?.addEventListener("click", (e) => {
    const delBtn = e.target.closest("[data-delete-leave]");
    if (delBtn) handleDeleteLeave(delBtn.dataset.deleteLeave);
  });

  fetchLeaveRequests();
});
