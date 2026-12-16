/**
 * ==============================================================================
 * CỔNG DỊCH VỤ NỘI BỘ VPĐK CHI NHÁNH 23 - "FAMILY CN23"
 * Module Controller: HRM - Sơ Đồ Cơ Cấu Tổ Chức & Tra Cứu Nhân Sự (QĐ 2637 & Sheet TaiKhoan)
 * File: js/hrm.js
 * ==============================================================================
 */

(function () {
  "use strict";

  const DEFAULT_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbyKs6gr2Ee_upTnHcsgJXZe2-acIcSjdrQGwpWrD5pBgS5lK_hqylzoVbPa4ZXlb0nE/exec";

  function getScriptUrl() {
    try {
      const saved =
        localStorage.getItem("vpdk_script_url") ||
        localStorage.getItem("CN23_SCRIPT_URL");
      if (saved && saved.startsWith("https://script.google.com/macros/s/")) {
        return saved.trim();
      }
    } catch (e) {}
    return DEFAULT_SCRIPT_URL;
  }

  const SCRIPT_URL = getScriptUrl();

  // Danh sách từ khóa trường nhạy cảm tuyệt đối không lưu và không hiển thị
  const SENSITIVE_FIELD_PATTERN = /cccd|can_cuoc|căn cước|cmnd|password|mat_khau|mật khẩu|^pass$/i;
  const BIRTH_FIELD_PATTERN = /ngày sinh|ngay_sinh|ngaysinh|sinh nhật|năm sinh|birthday|birth_?date|^dob$/i;
  const AVATAR_FIELD_PATTERN = /hình ảnh|hinh_anh|ảnh thẻ|anh_the|avatar|photo/i;

  const STAFF_AVATAR_BASE_PATH = "assets/images/staff/";
  const STAFF_AVATAR_MANIFEST_URL = `${STAFF_AVATAR_BASE_PATH}manifest.json`;

  // State bất biến từ server & mảng hiển thị
  let rawServerUsers = [];
  let filteredUsers = [];
  let staffAvatarMap = {};
  let avatarManifestPromise = null;
  let currentViewMode = "grid"; // "grid" | "table"
  let isLoading = false;

  // DOM Cache
  const DOM = {};

  function cacheDOM() {
    DOM.toastContainer = document.getElementById("toastContainer");

    // Tab chuyển đổi chính (Sơ đồ tổ chức vs Tra cứu nhân sự)
    DOM.tabBtnOrgChart = document.getElementById("tabBtnOrgChart");
    DOM.tabBtnStaffDirectory = document.getElementById("tabBtnStaffDirectory");
    DOM.panelOrgChart = document.getElementById("panelOrgChart");
    DOM.panelStaffDirectory = document.getElementById("panelStaffDirectory");

    // Sơ đồ tổ chức & các góc nhìn (Subviews)
    DOM.orgSubnavBar = document.querySelector(".org-subnav-bar");
    DOM.orgSubsearchInput = document.getElementById("orgSubsearchInput");
    DOM.subviewTree = document.getElementById("subviewTree");
    DOM.subviewDepartments = document.getElementById("subviewDepartments");
    DOM.subviewTasks = document.getElementById("subviewTasks");
    DOM.subviewWards = document.getElementById("subviewWards");
    DOM.subviewGovernance = document.getElementById("subviewGovernance");
    DOM.orgTasksTableBody = document.getElementById("orgTasksTableBody");

    // Slide-over Modal chi tiết đơn vị / tổ (Org Node)
    DOM.modalOrgNodeDetail = document.getElementById("modalOrgNodeDetail");
    DOM.orgModalIconBox = document.getElementById("orgModalIconBox");
    DOM.orgModalTitle = document.getElementById("orgModalTitle");
    DOM.orgModalSubtitle = document.getElementById("orgModalSubtitle");
    DOM.orgModalBody = document.getElementById("orgModalBody");
    DOM.orgModalFooterRef = document.getElementById("orgModalFooterRef");
    DOM.btnCloseOrgModal = document.getElementById("btnCloseOrgModal");
    DOM.btnOrgModalCloseFooter = document.getElementById("btnOrgModalCloseFooter");

    // Danh bạ nhân sự (KPI, tìm kiếm, lọc)
    DOM.statTotalUsers = document.getElementById("statTotalUsers");
    DOM.statActiveUsers = document.getElementById("statActiveUsers");
    DOM.statActiveSub = document.getElementById("statActiveSub");
    DOM.statDeptCount = document.getElementById("statDeptCount");
    DOM.statFilteredUsers = document.getElementById("statFilteredUsers");
    DOM.statLastSync = document.getElementById("statLastSync");

    DOM.searchInput = document.getElementById("searchUserInput");
    DOM.btnClearSearch = document.getElementById("btnClearSearch");
    DOM.hrmFilterControls = document.getElementById("hrmFilterControls");
    DOM.filterDeptSelect = document.getElementById("filterDeptSelect");
    DOM.filterStatusField = document.getElementById("filterStatusField");
    DOM.filterStatusSelect = document.getElementById("filterStatusSelect");
    DOM.sortUserSelect = document.getElementById("sortUserSelect");
    DOM.deptPillsContainer = document.getElementById("deptPillsContainer");

    DOM.btnViewGrid = document.getElementById("btnViewGrid");
    DOM.btnViewTable = document.getElementById("btnViewTable");
    DOM.btnRefreshUsers = document.getElementById("btnRefreshUsers");
    DOM.refreshUsersIcon = document.getElementById("refreshUsersIcon");
    DOM.btnExportUsersCsv = document.getElementById("btnExportUsersCsv");
    DOM.btnPrintUsers = document.getElementById("btnPrintUsers");
    DOM.btnRetryFetch = document.getElementById("btnRetryFetch");
    DOM.btnResetFilters = document.getElementById("btnResetFilters");

    DOM.hrmContentArea = document.getElementById("hrmContentArea");
    DOM.hrmLoadingState = document.getElementById("hrmLoadingState");
    DOM.hrmErrorState = document.getElementById("hrmErrorState");
    DOM.hrmErrorMessage = document.getElementById("hrmErrorMessage");
    DOM.hrmEmptyState = document.getElementById("hrmEmptyState");
    DOM.staffCardGrid = document.getElementById("staffCardGrid");
    DOM.staffTableWrapper = document.getElementById("staffTableWrapper");
    DOM.staffTableBody = document.getElementById("staffTableBody");

    // Modal chi tiết cán bộ
    DOM.modalStaffDetail = document.getElementById("modalStaffDetail");
    DOM.modalStaffAvatar = document.getElementById("modalStaffAvatar");
    DOM.modalStaffName = document.getElementById("modalStaffName");
    DOM.modalStaffPosition = document.getElementById("modalStaffPosition");
    DOM.modalStaffBody = document.getElementById("modalStaffBody");
    DOM.btnCloseDetailModal = document.getElementById("btnCloseDetailModal");
    DOM.btnModalCloseFooter = document.getElementById("btnModalCloseFooter");
  }

  // ==================== DỮ LIỆU ĐẶC TẢ CƠ CẤU TỔ CHỨC (QĐ 2637) ====================
  const ORG_NODE_DETAILS = {
    so_nnmt: {
      title: "SỞ TÀI NGUYÊN VÀ MÔI TRƯỜNG TP. HỒ CHÍ MINH",
      subtitle: "Cơ quan chuyên môn thuộc UBND TP.HCM • Cấp quản lý 01",
      iconClass: "bg-amber-600",
      iconFa: "fa-solid fa-building-columns",
      footerRef: "Căn cứ Quyết định thành lập & phân cấp chức năng của UBND TP.HCM",
      html: `
        <div class="hrm-detail-grid">
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-landmark"></i><span>Vị trí &amp; Chức năng</span></div>
            <div class="hrm-detail-value">Là cơ quan chuyên môn trực thuộc Ủy ban nhân dân TP. Hồ Chí Minh; thực hiện chức năng tham mưu, giúp UBND Thành phố quản lý nhà nước về: đất đai; tài nguyên nước; tài nguyên khoáng sản, địa chất; môi trường; đo đạc và bản đồ; biến đổi khí hậu trên địa bàn Thành phố.</div>
          </div>
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-scale-balanced"></i><span>Vai trò đối với Hệ thống Đăng ký đất đai</span></div>
            <div class="hrm-detail-value">Cơ quan chủ quản cấp trên trực tiếp ban hành <strong>Quyết định số 2637/QĐ-SNNMT-VP ngày 31/12/2024</strong> quy định chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của Chi nhánh Văn phòng Đăng ký đất đai Số 23.</div>
          </div>
          <div class="hrm-detail-tile">
            <div class="hrm-detail-label"><i class="fa-solid fa-shield-halved"></i><span>Cấp quản lý</span></div>
            <div class="hrm-detail-value">Cơ quan hành chính nhà nước cấp Thành phố</div>
          </div>
          <div class="hrm-detail-tile">
            <div class="hrm-detail-label"><i class="fa-solid fa-sitemap"></i><span>Đơn vị trực thuộc</span></div>
            <div class="hrm-detail-value">Văn phòng Đăng ký đất đai TP.HCM &amp; các Chi nhánh</div>
          </div>
        </div>
      `
    },
    vpdkdd_tp: {
      title: "VĂN PHÒNG ĐĂNG KÝ ĐẤT ĐAI TP. HỒ CHÍ MINH",
      subtitle: "Đơn vị sự nghiệp công lập trực thuộc Sở TN&MT • Cấp quản lý 02",
      iconClass: "bg-indigo-600",
      iconFa: "fa-solid fa-landmark",
      footerRef: "Căn cứ Quyết định số 2637/QĐ-SNNMT-VP & Quy chế tổ chức của VPĐKĐĐ TP",
      html: `
        <div class="hrm-detail-grid">
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-landmark"></i><span>Vị trí pháp lý</span></div>
            <div class="hrm-detail-value">Là đơn vị sự nghiệp công lập trực thuộc Sở Tài nguyên và Môi trường TP.HCM; có tư cách pháp nhân, con dấu riêng và được mở tài khoản tại Kho bạc Nhà nước và Ngân hàng theo quy định.</div>
          </div>
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-briefcase"></i><span>Trách nhiệm chỉ đạo chuyên môn</span></div>
            <div class="hrm-detail-value">Chỉ đạo, điều hành thống nhất toàn bộ hệ thống các Chi nhánh trực thuộc; hướng dẫn nghiệp vụ đăng ký đất đai, cấp Giấy chứng nhận, xây dựng và quản trị vận hành CSDL đất đai thống nhất.</div>
          </div>
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-calendar-check"></i><span>Thẩm quyền giải quyết chế độ nghỉ phép (Điều 8)</span></div>
            <div class="hrm-detail-value">Phê duyệt việc nghỉ phép từ <strong>03 ngày làm việc trở lên</strong> đối với viên chức, người lao động thuộc các Chi nhánh; phê duyệt việc nghỉ phép, đi công tác ngoại tỉnh đối với Giám đốc và Phó Giám đốc Chi nhánh.</div>
          </div>
        </div>
      `
    },
    chi_nhanh_23: {
      title: "CHI NHÁNH VĂN PHÒNG ĐĂNG KÝ ĐẤT ĐAI SỐ 23",
      subtitle: "Đơn vị trực thuộc VPĐKĐĐ TP.HCM • Cơ cấu Điều 3 & 4 QĐ 2637",
      iconClass: "bg-blue-800",
      iconFa: "fa-solid fa-sitemap",
      footerRef: "Điều 3, Điều 4 & Điều 7 Quyết định số 2637/QĐ-SNNMT-VP",
      html: `
        <div class="hrm-detail-grid">
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-building-flag"></i><span>Vị trí &amp; Trụ sở</span></div>
            <div class="hrm-detail-value">Đơn vị sự nghiệp trực thuộc Văn phòng Đăng ký đất đai TP.HCM. Trụ sở chính đặt tại Phường Thủ Dầu Một; có con dấu riêng và tài khoản hoạt động phụ thuộc theo quy định.</div>
          </div>
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-user-tie"></i><span>Cơ cấu Ban Giám đốc (Điều 3)</span></div>
            <div class="hrm-detail-value">Gồm có <strong>01 Giám đốc</strong> và không quá <strong>02 Phó Giám đốc</strong>. Làm việc theo <strong>chế độ thủ trưởng (Điều 7)</strong>. Giám đốc là người đứng đầu, chịu trách nhiệm trước Giám đốc VPĐKĐĐ TP và pháp luật về toàn bộ hoạt động của Chi nhánh.</div>
          </div>
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-layer-group"></i><span>03 Tổ Chuyên môn (Điều 4)</span></div>
            <div class="hrm-detail-value">1. Tổ Hành chính - Tổng hợp<br>2. Tổ Đăng ký và Cấp giấy chứng nhận<br>3. Tổ Kỹ thuật địa chính và Lưu trữ<br><em>Mỗi tổ có 01 Tổ trưởng và không quá 03 Tổ phó.</em></div>
          </div>
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-map-location-dot"></i><span>Địa bàn phụ trách (05 Phường)</span></div>
            <div class="hrm-detail-value">Phường Thủ Dầu Một, Phường Chánh Hiệp, Phường Phú Lợi, Phường Phú An, Phường Bình Dương.</div>
          </div>
        </div>
      `
    },
    to_hcth: {
      title: "TỔ HÀNH CHÍNH - TỔNG HỢP",
      subtitle: "Tổ chuyên môn 01 • Căn cứ Điều 4 Khoản 1 QĐ số 2637/QĐ-SNNMT-VP",
      iconClass: "bg-emerald-600",
      iconFa: "fa-solid fa-folder-open",
      footerRef: "Điều 4 Khoản 1 Quyết định số 2637/QĐ-SNNMT-VP",
      html: `
        <div class="hrm-detail-grid">
          <div class="hrm-detail-tile">
            <div class="hrm-detail-label"><i class="fa-solid fa-users-gear"></i><span>Định biên lãnh đạo</span></div>
            <div class="hrm-detail-value">01 Tổ trưởng + tối đa 03 Tổ phó</div>
          </div>
          <div class="hrm-detail-tile">
            <div class="hrm-detail-label"><i class="fa-solid fa-laptop-code"></i><span>Bộ phận phụ trách</span></div>
            <div class="hrm-detail-value">Văn thư, Kế toán, Một cửa, CNTT</div>
          </div>
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-list-check"></i><span>Nhiệm vụ trọng tâm</span></div>
            <div class="hrm-detail-value">
              <ul style="margin:0; padding-left:18px; display:flex; flex-direction:column; gap:6px;">
                <li>Công tác văn thư lưu trữ hành chính, tiếp nhận, chuyển giao và quản lý con dấu theo Nghị định 30/2020/NĐ-CP.</li>
                <li>Công tác tài chính kế toán, lập dự toán, thu phí lệ phí và giá dịch vụ, phát hành hóa đơn điện tử.</li>
                <li>Kiểm soát quy trình Một cửa, tiếp nhận hồ sơ TTHC, số hóa đầu vào, đôn đốc tiến độ giải quyết và trả kết quả.</li>
                <li>Quản trị hạ tầng mạng, máy chủ NAS, đảm bảo an toàn thông tin mạng và ứng dụng CNTT phục vụ chuyên môn.</li>
                <li>Công tác tổ chức cán bộ, thi đua khen thưởng, bảo vệ nội bộ và hậu cần hành chính.</li>
              </ul>
            </div>
          </div>
        </div>
      `
    },
    to_dangky: {
      title: "TỔ ĐĂNG KÝ VÀ CẤP GIẤY CHỨNG NHẬN",
      subtitle: "Tổ chuyên môn 02 • Căn cứ Điều 4 Khoản 2 QĐ số 2637/QĐ-SNNMT-VP",
      iconClass: "bg-rose-600",
      iconFa: "fa-solid fa-stamp",
      footerRef: "Điều 4 Khoản 2 Quyết định số 2637/QĐ-SNNMT-VP",
      html: `
        <div class="hrm-detail-grid">
          <div class="hrm-detail-tile">
            <div class="hrm-detail-label"><i class="fa-solid fa-users-gear"></i><span>Định biên lãnh đạo</span></div>
            <div class="hrm-detail-value">01 Tổ trưởng + tối đa 03 Tổ phó</div>
          </div>
          <div class="hrm-detail-tile">
            <div class="hrm-detail-label"><i class="fa-solid fa-desktop"></i><span>Hệ thống phần mềm</span></div>
            <div class="hrm-detail-value">VBDLIS • Cổng Dịch vụ công</div>
          </div>
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-list-check"></i><span>Nhiệm vụ trọng tâm</span></div>
            <div class="hrm-detail-value">
              <ul style="margin:0; padding-left:18px; display:flex; flex-direction:column; gap:6px;">
                <li>Thẩm định hồ sơ đăng ký đất đai, nhà ở và tài sản gắn liền với đất cho hộ gia đình, cá nhân.</li>
                <li>Kiểm tra tính pháp lý, lập tờ trình đề nghị cấp mới, cấp đổi, cấp lại Giấy chứng nhận quyền sử dụng đất.</li>
                <li>Thực hiện đăng ký biến động đất đai: chuyển nhượng, tặng cho, thừa kế, chuyển mục đích sử dụng đất.</li>
                <li>Đăng ký và xóa đăng ký biện pháp thế chấp, giao dịch bảo đảm tại ngân hàng và tổ chức tín dụng.</li>
                <li>Rà soát sai sót thông tin, lập thủ tục đính chính Giấy chứng nhận hoặc đề xuất thu hồi GCN theo thẩm quyền.</li>
                <li>Phối hợp liên thông cơ quan Thuế xác định nghĩa vụ tài chính đất đai.</li>
              </ul>
            </div>
          </div>
        </div>
      `
    },
    to_kythuat: {
      title: "TỔ KỸ THUẬT ĐỊA CHÍNH VÀ LƯU TRỮ",
      subtitle: "Tổ chuyên môn 03 • Căn cứ Điều 4 Khoản 3 QĐ số 2637/QĐ-SNNMT-VP",
      iconClass: "bg-purple-600",
      iconFa: "fa-solid fa-compass-drafting",
      footerRef: "Điều 4 Khoản 3 Quyết định số 2637/QĐ-SNNMT-VP",
      html: `
        <div class="hrm-detail-grid">
          <div class="hrm-detail-tile">
            <div class="hrm-detail-label"><i class="fa-solid fa-users-gear"></i><span>Định biên lãnh đạo</span></div>
            <div class="hrm-detail-value">01 Tổ trưởng + tối đa 03 Tổ phó</div>
          </div>
          <div class="hrm-detail-tile">
            <div class="hrm-detail-label"><i class="fa-solid fa-database"></i><span>Cơ sở dữ liệu</span></div>
            <div class="hrm-detail-value">CSDL VBDLIS • CSDL Quốc gia</div>
          </div>
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label"><i class="fa-solid fa-list-check"></i><span>Nhiệm vụ trọng tâm</span></div>
            <div class="hrm-detail-value">
              <ul style="margin:0; padding-left:18px; display:flex; flex-direction:column; gap:6px;">
                <li>Trích lục bản đồ địa chính, trích đo địa chính thửa đất, kiểm tra bản vẽ hiện trạng nhà đất.</li>
                <li>Chỉnh lý, cập nhật biến động không gian thửa đất và thuộc tính vào Hệ thống phần mềm VBDLIS.</li>
                <li>Quản lý, thu nhận, sắp xếp và bảo quản an toàn kho hồ sơ địa chính gốc của Chi nhánh.</li>
                <li>Thực hiện số hóa hồ sơ địa chính, đồng bộ dữ liệu vào CSDL đất đai Quốc gia.</li>
                <li>Cung cấp thông tin, dữ liệu, bản đồ địa chính cho cơ quan nhà nước, tổ chức và người dân.</li>
                <li>Kiểm tra, xác minh thực địa ranh giới thửa đất khi có biến động hoặc tranh chấp, khiếu nại.</li>
              </ul>
            </div>
          </div>
        </div>
      `
    }
  };

  // ==================== ĐIỀU HƯỚNG TAB & SUBVIEWS ====================
  function switchHrmTab(tabName) {
    const isOrg = tabName === "orgchart";
    if (DOM.tabBtnOrgChart) {
      DOM.tabBtnOrgChart.classList.toggle("active", isOrg);
      DOM.tabBtnOrgChart.setAttribute("aria-selected", isOrg ? "true" : "false");
    }
    if (DOM.tabBtnStaffDirectory) {
      DOM.tabBtnStaffDirectory.classList.toggle("active", !isOrg);
      DOM.tabBtnStaffDirectory.setAttribute("aria-selected", !isOrg ? "true" : "false");
    }
    if (DOM.panelOrgChart) {
      DOM.panelOrgChart.classList.toggle("hidden", !isOrg);
    }
    if (DOM.panelStaffDirectory) {
      DOM.panelStaffDirectory.classList.toggle("hidden", isOrg);
    }
  }

  function switchOrgSubView(subviewName) {
    const validViews = ["tree", "departments", "tasks", "wards", "governance"];
    const activeView = validViews.includes(subviewName) ? subviewName : "tree";

    if (DOM.orgSubnavBar) {
      const buttons = DOM.orgSubnavBar.querySelectorAll("[data-subview]");
      buttons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.subview === activeView);
      });
    }

    const viewPanels = {
      tree: DOM.subviewTree,
      departments: DOM.subviewDepartments,
      tasks: DOM.subviewTasks,
      wards: DOM.subviewWards,
      governance: DOM.subviewGovernance
    };

    Object.keys(viewPanels).forEach((key) => {
      const el = viewPanels[key];
      if (el) {
        el.classList.toggle("hidden", key !== activeView);
      }
    });
  }

  function openOrgNodeDetail(nodeKey) {
    const info = ORG_NODE_DETAILS[nodeKey];
    if (!info || !DOM.modalOrgNodeDetail) return;

    if (DOM.orgModalTitle) DOM.orgModalTitle.textContent = info.title;
    if (DOM.orgModalSubtitle) DOM.orgModalSubtitle.textContent = info.subtitle;
    if (DOM.orgModalIconBox) {
      DOM.orgModalIconBox.className = `org-modal-icon-box ${info.iconClass}`;
      DOM.orgModalIconBox.innerHTML = `<i class="${info.iconFa}"></i>`;
    }
    if (DOM.orgModalBody) {
      DOM.orgModalBody.innerHTML = info.html;
    }
    if (DOM.orgModalFooterRef) {
      DOM.orgModalFooterRef.innerHTML = `<i class="fa-solid fa-scale-balanced mr-1"></i> ${escapeHtml(info.footerRef)}`;
    }

    DOM.modalOrgNodeDetail.classList.remove("hidden");
  }

  function closeOrgNodeDetail() {
    if (DOM.modalOrgNodeDetail) {
      DOM.modalOrgNodeDetail.classList.add("hidden");
    }
  }

  function filterOrgTasks(deptFilter) {
    const activeFilter = deptFilter || "ALL";
    const pillButtons = document.querySelectorAll("[data-task-filter]");
    pillButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.taskFilter === activeFilter);
    });

    if (!DOM.orgTasksTableBody) return;
    const rows = DOM.orgTasksTableBody.querySelectorAll("tr");
    rows.forEach((row) => {
      const rowDept = row.dataset.deptCode || "";
      if (activeFilter === "ALL" || rowDept === activeFilter) {
        row.style.display = "";
      } else {
        row.style.display = "none";
      }
    });
  }

  function filterOrgSearch(query) {
    const norm = removeVietnameseTones(query || "").trim();
    if (!norm) {
      if (DOM.orgTasksTableBody) {
        DOM.orgTasksTableBody.querySelectorAll("tr").forEach((r) => (r.style.display = ""));
      }
      return;
    }

    if (DOM.orgTasksTableBody) {
      const rows = DOM.orgTasksTableBody.querySelectorAll("tr");
      rows.forEach((row) => {
        const text = removeVietnameseTones(row.textContent || "");
        row.style.display = text.includes(norm) ? "" : "none";
      });
    }
  }

  // ==================== TIỆN ÍCH AN TOÀN & CHUẨN HÓA ====================
  function escapeHtml(str) {
    if (typeof FamilyAuth !== "undefined" && typeof FamilyAuth.escapeHtml === "function") {
      return FamilyAuth.escapeHtml(str);
    }
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function removeVietnameseTones(str) {
    if (!str) return "";
    return String(str)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .toLowerCase()
      .trim();
  }

  function debounce(fn, delay = 300) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function showToast(message, type = "info") {
    if (!DOM.toastContainer) return;
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    const icon = type === "success" ? "✓" : type === "error" ? "✗" : "ℹ";
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-message">${escapeHtml(message)}</span>`;
    DOM.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("hidden");
      setTimeout(() => toast.remove(), 200);
    }, 3200);
  }

  function getInitials(fullname) {
    const clean = (fullname || "").trim();
    if (!clean) return "CB";
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function generateUsernameFromFullname(fullname) {
    const clean = removeVietnameseTones(fullname || "");
    if (!clean) return "";
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "";
    if (parts.length === 1) return parts[0];
    const lastName = parts[parts.length - 1];
    const initials = parts.slice(0, -1).map((p) => p.charAt(0)).join("");
    return lastName + initials;
  }

  function isSafeAvatarUrl(url) {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed) return false;
    return (
      trimmed.startsWith("https://") ||
      trimmed.startsWith("http://") ||
      trimmed.startsWith("assets/") ||
      trimmed.startsWith("./assets/")
    );
  }

  function parseAvatarManifestObject(data) {
    const nextMap = {};
    if (data && typeof data === "object") {
      Object.keys(data).forEach((key) => {
        const normKey = String(key || "").trim().toLowerCase();
        const fileName = String(data[key] || "").trim();
        if (normKey && fileName && /^[a-z0-9_.-]+$/i.test(fileName)) {
          nextMap[normKey] = `${STAFF_AVATAR_BASE_PATH}${fileName}`;
        }
      });
    }
    return nextMap;
  }

  function loadAvatarManifest() {
    // Ưu tiên nạp đồng bộ từ assets/images/staff/manifest.js (hoạt động cả file:// lẫn http://)
    if (typeof window.STAFF_AVATAR_MANIFEST === "object" && window.STAFF_AVATAR_MANIFEST !== null) {
      staffAvatarMap = parseAvatarManifestObject(window.STAFF_AVATAR_MANIFEST);
      avatarManifestPromise = Promise.resolve(staffAvatarMap);
      return avatarManifestPromise;
    }

    if (avatarManifestPromise) return avatarManifestPromise;

    // Dự phòng nạp JSON qua fetch nếu chạy trên HTTP/HTTPS
    if (window.location && window.location.protocol === "file:") {
      avatarManifestPromise = Promise.resolve(staffAvatarMap);
      return avatarManifestPromise;
    }

    avatarManifestPromise = fetch(STAFF_AVATAR_MANIFEST_URL)
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => {
        staffAvatarMap = parseAvatarManifestObject(data);
        return staffAvatarMap;
      })
      .catch(() => {
        return staffAvatarMap;
      });
    return avatarManifestPromise;
  }

  function getStaffAvatarUrl(user) {
    if (!user || typeof user !== "object") return "";
    if (isSafeAvatarUrl(user.avatarUrl)) {
      return user.avatarUrl.trim();
    }
    const uname = String(user.username || "").trim().toLowerCase();
    if (uname && staffAvatarMap[uname]) {
      return staffAvatarMap[uname];
    }
    const derived = generateUsernameFromFullname(user.fullname || "");
    if (derived && staffAvatarMap[derived]) {
      return staffAvatarMap[derived];
    }
    return "";
  }

  function buildAvatarInnerHtml(user) {
    const initials = escapeHtml(getInitials(user && user.fullname));
    const avatarUrl = getStaffAvatarUrl(user);
    if (!avatarUrl) {
      return `<span class="hrm-avatar-fallback">${initials}</span>`;
    }
    return `
      <img
        class="hrm-avatar-img"
        src="${escapeHtml(avatarUrl)}"
        alt="Ảnh thẻ ${escapeHtml((user && user.fullname) || "cán bộ")}"
        loading="lazy"
        decoding="async"
      >
      <span class="hrm-avatar-fallback hidden">${initials}</span>
    `;
  }

  function handleAvatarImageError(event) {
    const target = event.target;
    if (!target || target.tagName !== "IMG" || !target.classList.contains("hrm-avatar-img")) {
      return;
    }
    target.classList.add("hidden");
    const parent = target.parentElement;
    if (parent) {
      const fallback = parent.querySelector(".hrm-avatar-fallback");
      if (fallback) {
        fallback.classList.remove("hidden");
      }
    }
  }

  function isInactiveStatus(statusText) {
    const st = removeVietnameseTones(statusText);
    return st.includes("da nghi") || st.includes("nghi viec") || st.includes("thoi viec");
  }

  function getSessionUser() {
    try {
      if (typeof FamilyAuth !== "undefined" && typeof FamilyAuth.getUser === "function") {
        return FamilyAuth.getUser();
      }
      const raw = sessionStorage.getItem("family_user");
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  /**
   * Toàn bộ cán bộ đã đăng nhập đều được xem đầy đủ danh bạ và tất cả trạng thái (gồm cả Đã nghỉ).
   * Dữ liệu nhạy cảm (CCCD, mật khẩu) vẫn tuyệt đối bị loại bỏ ở mọi tầng.
   */
  function canViewInactiveStaff() {
    return true;
  }

  function updateStatusFilterVisibility() {
    if (DOM.filterStatusField) {
      DOM.filterStatusField.classList.remove("hidden");
    }
    if (DOM.hrmFilterControls) {
      DOM.hrmFilterControls.classList.remove("no-status-filter");
    }
    if (DOM.filterStatusSelect && !DOM.filterStatusSelect.value) {
      DOM.filterStatusSelect.value = "ALL";
    }
    return true;
  }

  function getPositionPriority(positionText) {
    const p = removeVietnameseTones(positionText);
    if (p.includes("giam doc") && !p.includes("pho")) return 1;
    if (p.includes("pho giam doc")) return 2;
    if (p.includes("to truong") || p.includes("truong phong")) return 3;
    if (p.includes("to pho") || p.includes("pho phong")) return 4;
    return 5;
  }

  /**
   * Làm sạch từng bản ghi từ API getUsers:
   * Tuyệt đối loại bỏ mọi trường liên quan đến CCCD, CMND, mật khẩu.
   */
  function sanitizeUserRecord(raw, idx) {
    if (!raw || typeof raw !== "object") return null;

    let extraBirthDate = "";
    let extraAvatarUrl = "";
    const cleanExtraFields = [];

    if (Array.isArray(raw.extraFields)) {
      raw.extraFields.forEach((field) => {
        if (!field || !field.label) return;
        const labelStr = String(field.label).trim();
        const valStr = String(field.value || "").trim();
        if (!labelStr || !valStr) return;
        if (SENSITIVE_FIELD_PATTERN.test(labelStr)) return;
        if (BIRTH_FIELD_PATTERN.test(labelStr)) {
          if (!extraBirthDate) extraBirthDate = valStr;
          return;
        }
        if (AVATAR_FIELD_PATTERN.test(labelStr)) {
          if (!extraAvatarUrl && isSafeAvatarUrl(valStr)) extraAvatarUrl = valStr;
          return;
        }
        cleanExtraFields.push({ label: labelStr, value: valStr });
      });
    }

    // Thu thập thêm các thuộc tính mở rộng an toàn nếu backend trả trực tiếp
    const reservedKeys = new Set([
      "fullname",
      "name",
      "ho_ten",
      "username",
      "position",
      "chuc_vu",
      "phone",
      "so_dien_thoai",
      "department",
      "dept",
      "don_vi",
      "status",
      "role",
      "createddate",
      "birthdate",
      "birth_date",
      "ngaysinh",
      "ngay_sinh",
      "birthday",
      "dob",
      "avatar",
      "avatarurl",
      "photo",
      "hinhanh",
      "hinh_anh",
      "email",
      "extrafields"
    ]);
    Object.keys(raw).forEach((key) => {
      if (SENSITIVE_FIELD_PATTERN.test(key)) return;
      if (reservedKeys.has(key.toLowerCase())) return;
      const val = raw[key];
      if (val !== null && val !== undefined && typeof val !== "object") {
        const strVal = String(val).trim();
        if (!strVal) return;
        if (BIRTH_FIELD_PATTERN.test(key)) {
          if (!extraBirthDate) extraBirthDate = strVal;
          return;
        }
        if (AVATAR_FIELD_PATTERN.test(key)) {
          if (!extraAvatarUrl && isSafeAvatarUrl(strVal)) extraAvatarUrl = strVal;
          return;
        }
        cleanExtraFields.push({ label: key, value: strVal });
      }
    });

    const fullname = String(raw.fullname || raw.name || raw.ho_ten || "").trim();
    const username = String(raw.username || "").trim();
    const phone = String(raw.phone || raw.so_dien_thoai || "").replace(/^'+/, "").trim();
    if (!fullname && !username && !phone) return null;

    const position = String(raw.position || raw.chuc_vu || "Cán bộ").trim() || "Cán bộ";
    const department = String(raw.department || raw.dept || raw.don_vi || "Chi nhánh số 23").trim() || "Chi nhánh số 23";
    const status = String(raw.status || "Đang làm việc").trim() || "Đang làm việc";
    const roleRaw = String(raw.role || "user").trim().toLowerCase();
    const role = roleRaw.includes("admin") ? "admin" : "user";
    const birthDate = String(
      raw.birthDate ||
        raw.birth_date ||
        raw.ngaySinh ||
        raw.ngay_sinh ||
        raw.birthday ||
        raw.dob ||
        extraBirthDate ||
        raw.createdDate ||
        ""
    ).trim();
    const rawAvatar = String(
      raw.avatarUrl || raw.avatar || raw.photo || raw.hinhAnh || raw.hinh_anh || extraAvatarUrl || ""
    ).trim();
    const avatarUrl = isSafeAvatarUrl(rawAvatar) ? rawAvatar : "";
    const email = String(raw.email || "").trim();

    return {
      uid: `USR_${idx}`,
      fullname: fullname || username || "Cán bộ",
      username: username,
      position: position,
      department: department,
      phone: phone,
      status: status,
      role: role,
      birthDate: birthDate,
      avatarUrl: avatarUrl,
      email: email,
      extraFields: cleanExtraFields,
      _searchText: removeVietnameseTones(`${fullname} ${username} ${position} ${department}`)
    };
  }

  // ==================== TẢI DỮ LIỆU TỪ SHEET TAIKHOAN ====================
  async function loadUsers(isManualRefresh = false) {
    if (isLoading) return;
    isLoading = true;
    setViewState("loading");
    if (DOM.refreshUsersIcon) {
      DOM.refreshUsersIcon.classList.add("fa-spin");
    }

    try {
      updateStatusFilterVisibility();
      const [res] = await Promise.all([
        fetch(`${SCRIPT_URL}?action=getUsers&t=${Date.now()}`),
        loadAvatarManifest()
      ]);
      if (!res.ok) {
        throw new Error(`Máy chủ phản hồi mã lỗi ${res.status}`);
      }
      const payload = await res.json();
      if (!payload || !payload.success || !Array.isArray(payload.data)) {
        throw new Error((payload && payload.message) || "Dữ liệu Sheet TaiKhoan không hợp lệ.");
      }

      const sanitized = payload.data
        .map((item, idx) => sanitizeUserRecord(item, idx))
        .filter(Boolean);

      rawServerUsers = sanitized;
      buildDepartmentControls(rawServerUsers);
      applyFilters();

      if (DOM.statLastSync) {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, "0");
        const mm = String(now.getMinutes()).padStart(2, "0");
        DOM.statLastSync.textContent = `Cập nhật lúc ${hh}:${mm}`;
      }

      if (isManualRefresh) {
        showToast(`Đã đồng bộ ${rawServerUsers.length} cán bộ từ Sheet TaiKhoan.`, "success");
      }
    } catch (err) {
      console.error("Lỗi tải danh sách nhân sự:", err);
      if (DOM.hrmErrorMessage) {
        DOM.hrmErrorMessage.textContent =
          err && err.message
            ? `Chi tiết: ${err.message}`
            : "Không thể kết nối đến Google Sheets. Vui lòng thử lại.";
      }
      setViewState("error");
    } finally {
      isLoading = false;
      if (DOM.refreshUsersIcon) {
        DOM.refreshUsersIcon.classList.remove("fa-spin");
      }
    }
  }

  // ==================== XÂY DỰNG BỘ LỌC PHÒNG BAN ĐỘNG ====================
  function buildDepartmentControls(users) {
    const deptCounts = new Map();
    users.forEach((u) => {
      const dept = u.department || "Chi nhánh số 23";
      deptCounts.set(dept, (deptCounts.get(dept) || 0) + 1);
    });

    const sortedDepts = Array.from(deptCounts.keys()).sort((a, b) =>
      a.localeCompare(b, "vi")
    );

    // 1. Cập nhật Select Dropdown Phòng ban
    if (DOM.filterDeptSelect) {
      const prevVal = DOM.filterDeptSelect.value || "ALL";
      let optionsHtml = `<option value="ALL">-- Tất cả phòng ban (${users.length}) --</option>`;
      sortedDepts.forEach((dept) => {
        const count = deptCounts.get(dept) || 0;
        optionsHtml += `<option value="${escapeHtml(dept)}">${escapeHtml(dept)} (${count})</option>`;
      });
      DOM.filterDeptSelect.innerHTML = optionsHtml;
      if (prevVal === "ALL" || deptCounts.has(prevVal)) {
        DOM.filterDeptSelect.value = prevVal;
      } else {
        DOM.filterDeptSelect.value = "ALL";
      }
    }

    // 2. Cập nhật Quick Pills Phòng ban
    if (DOM.deptPillsContainer) {
      const activeDept = DOM.filterDeptSelect ? DOM.filterDeptSelect.value : "ALL";
      let pillsHtml = `
        <span class="hrm-dept-pills-label">
          <i class="fa-solid fa-filter"></i> Lọc nhanh phòng ban:
        </span>
        <button type="button" class="hrm-dept-pill ${activeDept === "ALL" ? "active" : ""}" data-dept="ALL">
          <span>Tất cả</span>
          <span class="hrm-dept-pill-count">${users.length}</span>
        </button>
      `;
      sortedDepts.forEach((dept) => {
        const count = deptCounts.get(dept) || 0;
        const isActive = activeDept === dept ? "active" : "";
        pillsHtml += `
          <button type="button" class="hrm-dept-pill ${isActive}" data-dept="${escapeHtml(dept)}">
            <span>${escapeHtml(dept)}</span>
            <span class="hrm-dept-pill-count">${count}</span>
          </button>
        `;
      });
      DOM.deptPillsContainer.innerHTML = pillsHtml;
    }

    // Cập nhật KPI tổng quan
    const activeCount = users.filter((u) => !isInactiveStatus(u.status)).length;
    const inactiveCount = users.length - activeCount;
    if (DOM.statTotalUsers) DOM.statTotalUsers.textContent = String(users.length);
    if (DOM.statActiveUsers) DOM.statActiveUsers.textContent = String(activeCount);
    if (DOM.statActiveSub) {
      DOM.statActiveSub.textContent =
        inactiveCount > 0
          ? `Đang công tác • Đã nghỉ: ${inactiveCount}`
          : "Cán bộ đang công tác";
    }
    if (DOM.statDeptCount) DOM.statDeptCount.textContent = String(sortedDepts.length);
  }

  function syncActiveDeptPill(selectedDept) {
    if (!DOM.deptPillsContainer) return;
    const pills = DOM.deptPillsContainer.querySelectorAll("[data-dept]");
    pills.forEach((pill) => {
      if (pill.dataset.dept === selectedDept) {
        pill.classList.add("active");
      } else {
        pill.classList.remove("active");
      }
    });
  }

  // ==================== LỌC, SẮP XẾP & HIỂN THỊ ====================
  function applyFilters() {
    const queryRaw = DOM.searchInput ? DOM.searchInput.value.trim() : "";
    const queryNorm = removeVietnameseTones(queryRaw);
    const deptVal = DOM.filterDeptSelect ? DOM.filterDeptSelect.value : "ALL";
    const statusVal = DOM.filterStatusSelect ? DOM.filterStatusSelect.value : "ALL";
    const sortVal = DOM.sortUserSelect ? DOM.sortUserSelect.value : "SMART";

    if (DOM.btnClearSearch) {
      if (queryRaw.length > 0) {
        DOM.btnClearSearch.classList.remove("hidden");
      } else {
        DOM.btnClearSearch.classList.add("hidden");
      }
    }

    syncActiveDeptPill(deptVal);

    // Lọc trên bản sao, bảo toàn mảng rawServerUsers
    const nextList = rawServerUsers.filter((u) => {
      if (deptVal !== "ALL" && u.department !== deptVal) {
        return false;
      }

      const inactive = isInactiveStatus(u.status);
      if (statusVal === "ACTIVE" && inactive) return false;
      if (statusVal === "INACTIVE" && !inactive) return false;

      if (queryNorm) {
        const nameNorm = removeVietnameseTones(u.fullname);
        const userNorm = removeVietnameseTones(u.username);
        const deptNorm = removeVietnameseTones(u.department);
        const posNorm = removeVietnameseTones(u.position);
        const matched =
          nameNorm.includes(queryNorm) ||
          userNorm.includes(queryNorm) ||
          deptNorm.includes(queryNorm) ||
          posNorm.includes(queryNorm);
        if (!matched) return false;
      }

      return true;
    });

    // Sắp xếp danh sách hiển thị
    nextList.sort((a, b) => {
      if (sortVal === "NAME_ASC") {
        return a.fullname.localeCompare(b.fullname, "vi");
      }
      if (sortVal === "NAME_DESC") {
        return b.fullname.localeCompare(a.fullname, "vi");
      }
      if (sortVal === "DEPT_ASC") {
        const dCmp = a.department.localeCompare(b.department, "vi");
        return dCmp !== 0 ? dCmp : a.fullname.localeCompare(b.fullname, "vi");
      }

      // SMART: Đang làm việc trước -> Cấp lãnh đạo trước -> Phòng ban -> Tên A-Z
      const aInactive = isInactiveStatus(a.status) ? 1 : 0;
      const bInactive = isInactiveStatus(b.status) ? 1 : 0;
      if (aInactive !== bInactive) return aInactive - bInactive;

      const aPrio = getPositionPriority(a.position);
      const bPrio = getPositionPriority(b.position);
      if (aPrio !== bPrio) return aPrio - bPrio;

      const deptCmp = a.department.localeCompare(b.department, "vi");
      if (deptCmp !== 0) return deptCmp;

      return a.fullname.localeCompare(b.fullname, "vi");
    });

    filteredUsers = nextList;
    if (DOM.statFilteredUsers) {
      DOM.statFilteredUsers.textContent = String(filteredUsers.length);
    }

    renderCurrentView();
  }

  function setViewState(state) {
    if (!DOM.hrmLoadingState || !DOM.hrmErrorState || !DOM.hrmEmptyState) return;
    DOM.hrmLoadingState.classList.add("hidden");
    DOM.hrmErrorState.classList.add("hidden");
    DOM.hrmEmptyState.classList.add("hidden");
    if (DOM.staffCardGrid) DOM.staffCardGrid.classList.add("hidden");
    if (DOM.staffTableWrapper) DOM.staffTableWrapper.classList.add("hidden");

    if (state === "loading") {
      DOM.hrmLoadingState.classList.remove("hidden");
    } else if (state === "error") {
      DOM.hrmErrorState.classList.remove("hidden");
    } else if (state === "empty") {
      DOM.hrmEmptyState.classList.remove("hidden");
    } else if (state === "ready") {
      if (currentViewMode === "table") {
        if (DOM.staffTableWrapper) DOM.staffTableWrapper.classList.remove("hidden");
      } else {
        if (DOM.staffCardGrid) DOM.staffCardGrid.classList.remove("hidden");
      }
    }
  }

  function renderCurrentView() {
    if (filteredUsers.length === 0) {
      setViewState("empty");
      return;
    }

    setViewState("ready");
    if (currentViewMode === "table") {
      renderTableView(filteredUsers);
    } else {
      renderCardGridView(filteredUsers);
    }
  }

  function renderCardGridView(users) {
    if (!DOM.staffCardGrid) return;

    const html = users
      .map((u) => {
        const inactive = isInactiveStatus(u.status);
        const isLeader = getPositionPriority(u.position) <= 4;
        const avatarInnerHtml = buildAvatarInnerHtml(u);
        const statusBadgeClass = inactive ? "badge-danger" : "badge-success";
        const roleLabel = u.role === "admin" ? "Quản trị viên" : "Cán bộ";
        const roleBadgeClass = u.role === "admin" ? "badge-warning" : "badge-info";

        const phoneHtml = u.phone
          ? `<a href="tel:${escapeHtml(u.phone)}" class="hrm-phone-link">${escapeHtml(u.phone)}</a>`
          : `<span class="text-slate-400">Chưa cập nhật</span>`;

        const emailRowHtml = u.email
          ? `<div class="hrm-card-meta-item">
               <div class="hrm-card-meta-left">
                 <i class="fa-solid fa-envelope"></i>
                 <span class="hrm-card-meta-text" title="${escapeHtml(u.email)}">${escapeHtml(u.email)}</span>
               </div>
             </div>`
          : "";

        const birthRowHtml = u.birthDate
          ? `<div class="hrm-card-meta-item">
               <div class="hrm-card-meta-left">
                 <i class="fa-solid fa-cake-candles"></i>
                 <span class="hrm-card-meta-text">Ngày sinh: ${escapeHtml(u.birthDate)}</span>
               </div>
             </div>`
          : "";

        return `
          <article
            class="hrm-staff-card ${isLeader ? "is-leader" : ""} ${inactive ? "is-inactive" : ""}"
            data-action="view-detail"
            data-uid="${escapeHtml(u.uid)}"
            role="button"
            tabindex="0"
            aria-label="Xem hồ sơ chi tiết ${escapeHtml(u.fullname)}"
          >
            <div class="hrm-badge-photo-col">
              <div class="hrm-avatar">
                <div class="hrm-avatar-frame">
                  ${avatarInnerHtml}
                </div>
                <span class="hrm-avatar-status-dot ${inactive ? "dot-inactive" : ""}" title="${escapeHtml(u.status)}"></span>
              </div>
            </div>

            <div class="hrm-badge-info-col">
              <div class="hrm-card-identity">
                <h3 class="hrm-staff-name" title="${escapeHtml(u.fullname)}">${escapeHtml(u.fullname)}</h3>
                <div class="hrm-card-subrow">
                  ${u.username ? `<span class="hrm-username-pill">@${escapeHtml(u.username)}</span>` : ""}
                  <span class="hrm-position-tag">
                    ${isLeader ? '<i class="fa-solid fa-award"></i>' : '<i class="fa-solid fa-id-badge"></i>'}
                    <span>${escapeHtml(u.position)}</span>
                  </span>
                </div>
              </div>

              <div class="hrm-card-meta-list">
                <div class="hrm-card-meta-item">
                  <div class="hrm-card-meta-left">
                    <i class="fa-solid fa-building-user"></i>
                    <span class="hrm-card-meta-text" title="${escapeHtml(u.department)}">${escapeHtml(u.department)}</span>
                  </div>
                </div>

                <div class="hrm-card-meta-item">
                  <div class="hrm-card-meta-left">
                    <i class="fa-solid fa-phone"></i>
                    ${phoneHtml}
                  </div>
                </div>

                ${emailRowHtml}
                ${birthRowHtml}
              </div>

              <div class="hrm-card-footer">
                <div class="hrm-card-badges">
                  <span class="badge ${statusBadgeClass}">${escapeHtml(u.status)}</span>
                  <span class="badge ${roleBadgeClass}">${escapeHtml(roleLabel)}</span>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    DOM.staffCardGrid.innerHTML = html;
  }

  function renderTableView(users) {
    if (!DOM.staffTableBody) return;

    const html = users
      .map((u, idx) => {
        const inactive = isInactiveStatus(u.status);
        const isLeader = getPositionPriority(u.position) <= 4;
        const avatarInnerHtml = buildAvatarInnerHtml(u);
        const statusBadgeClass = inactive ? "badge-danger" : "badge-success";
        const roleLabel = u.role === "admin" ? "Quản trị viên" : "Cán bộ";
        const roleBadgeClass = u.role === "admin" ? "badge-warning" : "badge-info";

        const phoneCellHtml = u.phone
          ? `<a href="tel:${escapeHtml(u.phone)}" class="hrm-phone-link">${escapeHtml(u.phone)}</a>`
          : `<span class="text-slate-400">Chưa cập nhật</span>`;

        return `
          <tr class="hrm-table-row-clickable" data-action="view-detail" data-uid="${escapeHtml(u.uid)}">
            <td>${idx + 1}</td>
            <td>
              <div class="hrm-table-name-cell">
                <div class="hrm-table-avatar ${isLeader ? "is-leader" : ""}">
                  ${avatarInnerHtml}
                </div>
                <div>
                  <div class="hrm-table-fullname">${escapeHtml(u.fullname)}</div>
                  ${u.username ? `<div class="hrm-table-username">@${escapeHtml(u.username)}</div>` : ""}
                </div>
              </div>
            </td>
            <td><strong>${escapeHtml(u.position)}</strong></td>
            <td>${escapeHtml(u.department)}</td>
            <td>${phoneCellHtml}</td>
            <td><span class="badge ${roleBadgeClass}">${escapeHtml(roleLabel)}</span></td>
            <td><span class="badge ${statusBadgeClass}">${escapeHtml(u.status)}</span></td>
            <td>${u.birthDate ? escapeHtml(u.birthDate) : "-"}</td>
            <td class="no-print">
              <button type="button" class="hrm-detail-btn" data-action="view-detail" data-uid="${escapeHtml(u.uid)}">
                <i class="fa-solid fa-eye"></i>
                <span>Xem</span>
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    DOM.staffTableBody.innerHTML = html;
  }

  function switchViewMode(mode) {
    currentViewMode = mode === "table" ? "table" : "grid";
    if (DOM.btnViewGrid && DOM.btnViewTable) {
      DOM.btnViewGrid.classList.toggle("active", currentViewMode === "grid");
      DOM.btnViewTable.classList.toggle("active", currentViewMode === "table");
    }
    if (rawServerUsers.length > 0) {
      renderCurrentView();
    }
  }

  // ==================== MODAL HỒ SƠ CHI TIẾT CÁN BỘ ====================
  function openStaffDetail(uid) {
    const user = rawServerUsers.find((u) => u.uid === uid);
    if (!user || !DOM.modalStaffDetail) return;

    if (DOM.modalStaffAvatar) DOM.modalStaffAvatar.innerHTML = buildAvatarInnerHtml(user);
    if (DOM.modalStaffName) DOM.modalStaffName.textContent = user.fullname;
    if (DOM.modalStaffPosition) {
      DOM.modalStaffPosition.textContent = `${user.position} • ${user.department}`;
    }

    const inactive = isInactiveStatus(user.status);
    const statusBadgeClass = inactive ? "badge-danger" : "badge-success";
    const roleLabel = user.role === "admin" ? "Quản trị viên hệ thống" : "Cán bộ chuyên môn";

    const phoneTileContent = user.phone
      ? `<a href="tel:${escapeHtml(user.phone)}" class="hrm-phone-link">${escapeHtml(user.phone)}</a>`
      : `<span class="text-slate-400">Chưa cập nhật</span>`;

    const extraTilesHtml = (user.extraFields || [])
      .map(
        (field) => `
          <div class="hrm-detail-tile">
            <div class="hrm-detail-label">
              <i class="fa-solid fa-circle-info"></i>
              <span>${escapeHtml(field.label)}</span>
            </div>
            <div class="hrm-detail-value">${escapeHtml(field.value)}</div>
          </div>
        `
      )
      .join("");

    const emailTileHtml = user.email
      ? `<div class="hrm-detail-tile is-full">
           <div class="hrm-detail-label">
             <i class="fa-solid fa-envelope"></i>
             <span>Email liên hệ</span>
           </div>
           <div class="hrm-detail-value">${escapeHtml(user.email)}</div>
         </div>`
      : "";

    if (DOM.modalStaffBody) {
      DOM.modalStaffBody.innerHTML = `
        <div class="hrm-detail-grid">
          <div class="hrm-detail-tile is-full">
            <div class="hrm-detail-label">
              <i class="fa-solid fa-building-user"></i>
              <span>Đơn vị / Phòng ban công tác</span>
            </div>
            <div class="hrm-detail-value">${escapeHtml(user.department)}</div>
          </div>

          <div class="hrm-detail-tile">
            <div class="hrm-detail-label">
              <i class="fa-solid fa-id-badge"></i>
              <span>Chức danh / Chức vụ</span>
            </div>
            <div class="hrm-detail-value">${escapeHtml(user.position)}</div>
          </div>

          <div class="hrm-detail-tile">
            <div class="hrm-detail-label">
              <i class="fa-solid fa-at"></i>
              <span>Tên đăng nhập (Username)</span>
            </div>
            <div class="hrm-detail-value">
              <span class="hrm-username-pill">${user.username ? "@" + escapeHtml(user.username) : "Chưa có"}</span>
            </div>
          </div>

          <div class="hrm-detail-tile">
            <div class="hrm-detail-label">
              <i class="fa-solid fa-phone"></i>
              <span>Số điện thoại liên hệ</span>
            </div>
            <div class="hrm-detail-value">${phoneTileContent}</div>
          </div>

          <div class="hrm-detail-tile">
            <div class="hrm-detail-label">
              <i class="fa-solid fa-circle-dot"></i>
              <span>Trạng thái công tác</span>
            </div>
            <div class="hrm-detail-value">
              <span class="badge ${statusBadgeClass}">${escapeHtml(user.status)}</span>
            </div>
          </div>

          <div class="hrm-detail-tile">
            <div class="hrm-detail-label">
              <i class="fa-solid fa-user-shield"></i>
              <span>Vai trò trên cổng</span>
            </div>
            <div class="hrm-detail-value">${escapeHtml(roleLabel)}</div>
          </div>

          <div class="hrm-detail-tile">
            <div class="hrm-detail-label">
              <i class="fa-solid fa-cake-candles"></i>
              <span>Ngày sinh</span>
            </div>
            <div class="hrm-detail-value">${user.birthDate ? escapeHtml(user.birthDate) : "Chưa cập nhật"}</div>
          </div>

          ${emailTileHtml}
          ${extraTilesHtml}
        </div>

        <div class="hrm-privacy-note">
          <i class="fa-solid fa-shield-halved"></i>
          <span>Dữ liệu đồng bộ từ Sheet TaiKhoan. Thông tin định danh cá nhân nhạy cảm được bảo vệ và không hiển thị công khai.</span>
        </div>
      `;
    }

    DOM.modalStaffDetail.classList.remove("hidden");
  }

  function closeStaffDetail() {
    if (DOM.modalStaffDetail) {
      DOM.modalStaffDetail.classList.add("hidden");
    }
  }

  // ==================== XUẤT EXCEL (CSV) ====================
  function sanitizeCsvCell(val) {
    let str = val === null || val === undefined ? "" : String(val);
    if (/^[=+\-@]/.test(str)) {
      str = "'" + str;
    }
    return `"${str.replace(/"/g, '""')}"`;
  }

  function exportFilteredUsersCsv() {
    if (!filteredUsers.length) {
      showToast("Không có dữ liệu để xuất Excel!", "error");
      return;
    }

    const headers = [
      "STT",
      "Họ và tên",
      "Username",
      "Chức danh / Chức vụ",
      "Đơn vị / Bộ phận",
      "Số điện thoại",
      "Vai trò",
      "Trạng thái",
      "Ngày sinh"
    ];

    const rows = filteredUsers.map((u, idx) => [
      idx + 1,
      u.fullname,
      u.username,
      u.position,
      u.department,
      u.phone,
      u.role === "admin" ? "Quản trị viên" : "Cán bộ",
      u.status,
      u.birthDate
    ]);

    const csvLines = [
      headers.map(sanitizeCsvCell).join(","),
      ...rows.map((r) => r.map(sanitizeCsvCell).join(","))
    ];

    const csvContent = "\uFEFF" + csvLines.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;

    link.href = url;
    link.download = `Danh_Ba_Nhan_Su_CN23_${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Đã xuất ${filteredUsers.length} hồ sơ cán bộ ra file CSV.`, "success");
  }

  function resetAllFilters() {
    if (DOM.searchInput) DOM.searchInput.value = "";
    if (DOM.filterDeptSelect) DOM.filterDeptSelect.value = "ALL";
    if (DOM.filterStatusSelect) {
      DOM.filterStatusSelect.value = "ALL";
    }
    if (DOM.sortUserSelect) DOM.sortUserSelect.value = "SMART";
    applyFilters();
  }

  // ==================== GÁN SỰ KIỆN (EVENT DELEGATION) ====================
  function bindEvents() {
    // 1. Chuyển đổi tab chính: Sơ đồ tổ chức vs Tra cứu nhân sự
    if (DOM.tabBtnOrgChart) {
      DOM.tabBtnOrgChart.addEventListener("click", () => switchHrmTab("orgchart"));
    }
    if (DOM.tabBtnStaffDirectory) {
      DOM.tabBtnStaffDirectory.addEventListener("click", () => switchHrmTab("staff"));
    }

    // 2. Chuyển đổi các góc nhìn trong Sơ Đồ Tổ Chức
    if (DOM.orgSubnavBar) {
      DOM.orgSubnavBar.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-subview]");
        if (!btn) return;
        switchOrgSubView(btn.dataset.subview);
      });
    }

    // 3. Tìm kiếm trong sơ đồ tổ chức
    if (DOM.orgSubsearchInput) {
      DOM.orgSubsearchInput.addEventListener(
        "input",
        debounce(() => filterOrgSearch(DOM.orgSubsearchInput.value), 250)
      );
    }

    // 4. Lọc 17 nhiệm vụ theo Tổ chuyên môn
    const taskFilterGroup = document.querySelector(".org-task-filter-pills");
    if (taskFilterGroup) {
      taskFilterGroup.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-task-filter]");
        if (!btn) return;
        filterOrgTasks(btn.dataset.taskFilter);
      });
    }

    // 5. Mở slide-over modal khi click thẻ node trong sơ đồ hình cây
    if (DOM.subviewTree) {
      DOM.subviewTree.addEventListener("click", (e) => {
        const nodeCard = e.target.closest("[data-node-key]");
        if (!nodeCard) return;
        openOrgNodeDetail(nodeCard.dataset.nodeKey);
      });
      DOM.subviewTree.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          const nodeCard = e.target.closest("[data-node-key]");
          if (nodeCard) {
            e.preventDefault();
            openOrgNodeDetail(nodeCard.dataset.nodeKey);
          }
        }
      });
    }

    // 6. Đóng slide-over modal Org Node
    if (DOM.btnCloseOrgModal) {
      DOM.btnCloseOrgModal.addEventListener("click", closeOrgNodeDetail);
    }
    if (DOM.btnOrgModalCloseFooter) {
      DOM.btnOrgModalCloseFooter.addEventListener("click", closeOrgNodeDetail);
    }
    if (DOM.modalOrgNodeDetail) {
      DOM.modalOrgNodeDetail.addEventListener("click", (e) => {
        if (e.target === DOM.modalOrgNodeDetail) {
          closeOrgNodeDetail();
        }
      });
    }

    // 7. Tra cứu danh bạ nhân sự (Input tìm kiếm & Bộ lọc)
    if (DOM.searchInput) {
      DOM.searchInput.addEventListener(
        "input",
        debounce(() => applyFilters(), 300)
      );
    }

    if (DOM.btnClearSearch) {
      DOM.btnClearSearch.addEventListener("click", () => {
        if (DOM.searchInput) {
          DOM.searchInput.value = "";
          DOM.searchInput.focus();
        }
        applyFilters();
      });
    }

    if (DOM.filterDeptSelect) {
      DOM.filterDeptSelect.addEventListener("change", applyFilters);
    }
    if (DOM.filterStatusSelect) {
      DOM.filterStatusSelect.addEventListener("change", applyFilters);
    }
    if (DOM.sortUserSelect) {
      DOM.sortUserSelect.addEventListener("change", applyFilters);
    }

    if (DOM.deptPillsContainer) {
      DOM.deptPillsContainer.addEventListener("click", (e) => {
        const pill = e.target.closest("[data-dept]");
        if (!pill) return;
        const selectedDept = pill.dataset.dept || "ALL";
        if (DOM.filterDeptSelect) {
          DOM.filterDeptSelect.value = selectedDept;
        }
        applyFilters();
      });
    }

    if (DOM.btnViewGrid) {
      DOM.btnViewGrid.addEventListener("click", () => switchViewMode("grid"));
    }
    if (DOM.btnViewTable) {
      DOM.btnViewTable.addEventListener("click", () => switchViewMode("table"));
    }

    if (DOM.btnRefreshUsers) {
      DOM.btnRefreshUsers.addEventListener("click", () => loadUsers(true));
    }
    if (DOM.btnRetryFetch) {
      DOM.btnRetryFetch.addEventListener("click", () => loadUsers(true));
    }
    if (DOM.btnResetFilters) {
      DOM.btnResetFilters.addEventListener("click", resetAllFilters);
    }
    if (DOM.btnExportUsersCsv) {
      DOM.btnExportUsersCsv.addEventListener("click", exportFilteredUsersCsv);
    }
    if (DOM.btnPrintUsers) {
      DOM.btnPrintUsers.addEventListener("click", () => window.print());
    }

    // Event Delegation trên danh sách thẻ & bảng nhân sự
    if (DOM.hrmContentArea) {
      DOM.hrmContentArea.addEventListener("click", (e) => {
        if (e.target.closest("a")) return;
        const actionEl = e.target.closest("[data-action]");
        if (!actionEl) return;
        if (actionEl.dataset.action === "view-detail") {
          openStaffDetail(actionEl.dataset.uid);
        }
      });
      DOM.hrmContentArea.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          const card = e.target.closest(".hrm-staff-card[data-action='view-detail']");
          if (card) {
            e.preventDefault();
            openStaffDetail(card.dataset.uid);
          }
        }
      });
      // Xử lý fallback khi ảnh thẻ không tải được (Capture phase - không dùng inline onerror)
      DOM.hrmContentArea.addEventListener("error", handleAvatarImageError, true);
    }

    // Event Delegation trong Modal chi tiết cán bộ
    if (DOM.modalStaffDetail) {
      DOM.modalStaffDetail.addEventListener("click", (e) => {
        if (e.target === DOM.modalStaffDetail) {
          closeStaffDetail();
        }
      });
      DOM.modalStaffDetail.addEventListener("error", handleAvatarImageError, true);
    }

    if (DOM.btnCloseDetailModal) {
      DOM.btnCloseDetailModal.addEventListener("click", closeStaffDetail);
    }
    if (DOM.btnModalCloseFooter) {
      DOM.btnModalCloseFooter.addEventListener("click", closeStaffDetail);
    }

    // Xử lý phím Escape đóng các modal
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (DOM.modalOrgNodeDetail && !DOM.modalOrgNodeDetail.classList.contains("hidden")) {
          closeOrgNodeDetail();
          return;
        }
        if (DOM.modalStaffDetail && !DOM.modalStaffDetail.classList.contains("hidden")) {
          closeStaffDetail();
        }
      }
    });
  }

  // ==================== KHỞI CHẠY MODULE ====================
  document.addEventListener("DOMContentLoaded", () => {
    cacheDOM();
    updateStatusFilterVisibility();
    bindEvents();
    loadAvatarManifest();
    loadUsers(false);
  });

  // API công khai cho kiểm thử & tích hợp
  window.FamilyHRM = {
    loadUsers: loadUsers,
    loadAvatarManifest: loadAvatarManifest,
    getStaffAvatarUrl: getStaffAvatarUrl,
    applyFilters: applyFilters,
    switchViewMode: switchViewMode,
    switchHrmTab: switchHrmTab,
    switchOrgSubView: switchOrgSubView,
    openOrgNodeDetail: openOrgNodeDetail,
    closeOrgNodeDetail: closeOrgNodeDetail,
    filterOrgTasks: filterOrgTasks,
    filterOrgSearch: filterOrgSearch,
    openStaffDetail: openStaffDetail,
    closeStaffDetail: closeStaffDetail,
    sanitizeUserRecord: sanitizeUserRecord,
    canViewInactiveStaff: canViewInactiveStaff,
    setUsersForTest: function (list) {
      updateStatusFilterVisibility();
      rawServerUsers = (Array.isArray(list) ? list : [])
        .map((item, idx) => sanitizeUserRecord(item, idx))
        .filter(Boolean);
      buildDepartmentControls(rawServerUsers);
      applyFilters();
    },
    getFilteredUsers: function () {
      return [...filteredUsers];
    },
    getRawUsers: function () {
      return [...rawServerUsers];
    }
  };
})();
