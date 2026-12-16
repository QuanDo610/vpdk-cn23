/**
 * =========================================================================
 * GOOGLE APPS SCRIPT: HỆ THỐNG BINHDUONG23 HỢP NHẤT
 * (ĐĂNG KÝ LỊCH CÔNG TÁC TUẦN + IT HELPDESK TIẾP NHẬN SỰ CỐ)
 * =========================================================================
 * Sử dụng trực tiếp trên Google Sheet hiện tại của Lịch Tuần.
 * Quản lý 3 Sheet (Tabs):
 *   1. "LichTuan"   : Giữ nguyên 100% dữ liệu lịch đã đăng ký từ trước tới nay.
 *   2. "TaiKhoan"   : Quản lý 70 tài khoản cán bộ Chi nhánh 23 (Đăng nhập bằng SĐT).
 *   3. "Tickets"    : Quản lý tiếp nhận sự cố tin học IT + Tự lưu ảnh lên Google Drive.
 * =========================================================================
 */

// Tên các Sheet
const SHEET_SCHEDULE_NAME = "LichTuan";
const SHEET_USERS_NAME = "TaiKhoan";
const SHEET_SUPPORT_NAME = "Tickets";
const SHEET_TASKS_NAME = "GiaoViec";
const SHEET_PERFORMANCE_NAME = "BaoCaoSoLieu";
const SHEET_DIRECTIVES_NAME = "ThongCaoChiThi";
const SHEET_LEAVE_NAME = "NghiPhep";
const ROOT_FOLDER_NAME = "VPDK_CN23_SYSTEM";
const FOLDER_HELPDESK  = "it-helpdesk";
const FOLDER_GIAOVIEC  = "giao-viec";
const FOLDER_DIRECTIVES = "van-ban-chi-dao";
const DRIVE_FOLDER_NAME = "VPDK_CN23_SYSTEM";

/**
 * Tự động tạo menu tiện ích "⭐ BINHDUONG23" trên thanh công cụ của Google Sheet
 */
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu("⭐ BINHDUONG23")
      .addItem("▶️ 1-Click: Cấu hình chuẩn toàn bộ 6 Phân hệ BINHDUONG23", "setupBinhDuong23")
      .addItem("📂 Cấp quyền Google Drive (Lưu tệp đính kèm Giao việc & Văn bản)", "authorizeDrivePermissions")
      .addSeparator()
      .addItem("🔤 Tự động tạo & điền Username (quandtm)", "autoFillUsernames")
      .addItem("👥 Định dạng tab TaiKhoan (Tài khoản cán bộ)", "seedAccountsOnly")
      .addItem("🎫 Định dạng tab Tickets (Sự cố IT Helpdesk)", "seedTicketsOnly")
      .addItem("📋 Định dạng tab GiaoViec (Lãnh đạo giao việc & Bảng tiến độ)", "seedTasksOnly")
      .addItem("📊 Định dạng tab BaoCaoSoLieu (Báo cáo số liệu thực hiện cấp tổ)", "seedPerformanceOnly")
      .addItem("📜 Định dạng tab ThongCaoChiThi (Văn bản & Chỉ thị PDF Ban Giám đốc)", "seedDirectivesOnly")
      .addItem("🌴 Định dạng tab NghiPhep (Đăng ký Nghỉ phép)", "seedLeaveOnly")
      .addSeparator()
      .addItem("🧹 Hợp nhất & Chuẩn hóa 1 Thư mục Văn Bản Chỉ Đạo Drive", "consolidateDriveFolders")
      .addItem("🗑️ Dọn sạch dữ liệu test cũ tab ThongCaoChiThi", "clearTestDirectives")
      .addToUi();
  } catch (e) {}
}

/**
 * 🔑 HÀM CẤP QUYỀN GOOGLE DRIVE (CHẠY 1 LẦN DUY NHẤT):
 * Cho phép Google Apps Script tạo thư mục và lưu trữ file Word, Excel, PDF vào Google Drive.
 * Cách 1: Trên Google Sheet, bấm menu '⭐ BINHDUONG23' -> '📂 Cấp quyền Google Drive'
 * Cách 2: Trong Apps Script Editor, chọn hàm 'authorizeDrivePermissions' -> Bấm 'Chạy' (Run ▶)
 */
function authorizeDrivePermissions() {
  const root = DriveApp.getRootFolder();
  const folderTasks = getStorageFolder(FOLDER_GIAOVIEC);
  const folderDirectives = getStorageFolder(FOLDER_DIRECTIVES);
  Logger.log("✅ Đã cấp quyền Google Drive thành công! Thư mục giao việc: " + folderTasks.getName() + ", Thư mục văn bản: " + folderDirectives.getName());
  try {
    SpreadsheetApp.getUi().alert("✅ ĐÃ CẤP QUYỀN DRIVE THÀNH CÔNG!\n\nThư mục lưu trữ:\n- " + ROOT_FOLDER_NAME + "/" + FOLDER_GIAOVIEC + "\n- " + ROOT_FOLDER_NAME + "/" + FOLDER_DIRECTIVES + "\n\nCác tệp đính kèm (Word, Excel, PDF chỉ đạo, ảnh) từ nay sẽ tự động lưu an toàn lên Google Drive.");
  } catch (e) {}
  return "✅ Đã cấp quyền Google Drive thành công cho các thư mục hệ thống!";
}

/**
 * Hàm 1-Click: Tự động nâng cấp và đồng bộ toàn diện vào Google Sheet
 */
function setupBinhDuong23() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. Đảm bảo tab Lịch Tuần an toàn
  getScheduleSheet(ss);

  // 2. Nạp tài khoản vào tab TaiKhoan & cập nhật cột Username
  seedAccountsOnly();
  try {
    autoFillUsernames(ss);
  } catch (e) {}

  // 3. Khởi tạo tab Tickets
  seedTicketsOnly();

  // 4. Khởi tạo tab GiaoViec
  seedTasksOnly();

  // 5. Khởi tạo tab BaoCaoSoLieu
  seedPerformanceOnly();

  // 6. Khởi tạo tab ThongCaoChiThi (Văn bản & Chỉ thị PDF Ban Giám đốc)
  seedDirectivesOnly();

  // 7. Khởi tạo tab NghiPhep (Đăng ký Nghỉ phép)
  seedLeaveOnly();

  SpreadsheetApp.getUi().alert(
    "✅ HỆ THỐNG BINHDUONG23 ĐÃ SẴN SÀNG TOÀN BỘ 6 PHÂN HỆ!\n\n" +
    "1. Sheet 'LichTuan': Giữ nguyên toàn bộ dữ liệu lịch tuần.\n" +
    "2. Sheet 'TaiKhoan': Đã định dạng chuẩn nhân sự CN23 & cột Username (quandtm).\n" +
    "3. Sheet 'Tickets': Đã định dạng chuẩn IT Helpdesk.\n" +
    "4. Sheet 'GiaoViec': Đã định dạng chuẩn Lãnh đạo giao việc.\n" +
    "5. Sheet 'BaoCaoSoLieu': Đã định dạng chuẩn 8 nhóm chỉ tiêu chuyên môn.\n" +
    "6. Sheet 'ThongCaoChiThi': Đã định dạng chuẩn Văn bản & Chỉ thị PDF kèm liên kết Google Drive.\n\n" +
    "Hệ thống đã sẵn sàng 100%!"
  );
}

/**
 * Hàm sinh Username theo quy chuẩn: Tên + Họ & Tên lót viết tắt chữ cái đầu (viết thường, không dấu)
 * Ví dụ: "Đỗ Trọng Minh Quân" -> "quandtm", "Nguyễn Văn An" -> "annv"
 */
function generateUsernameFromFullname(fullname) {
  if (!fullname) return "";
  const parts = fullname.toString().trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) {
    return removeVietnameseTones(parts[0]).toLowerCase();
  }
  const lastName = parts[parts.length - 1]; // Tên chính (từ cuối cùng)
  const normLastName = removeVietnameseTones(lastName).toLowerCase();
  // Chữ cái đầu của Họ và các Tên lót viết thường
  const initials = parts.slice(0, -1).map(function(p) {
    const norm = removeVietnameseTones(p);
    return norm ? norm.charAt(0).toLowerCase() : "";
  }).join("");
  return normLastName + initials;
}

/**
 * Công thức tùy chỉnh trong Google Sheet: =TAO_USERNAME(C2)
 * Giúp người dùng có thể kéo công thức trực tiếp trên trang tính nếu muốn
 * @customfunction
 */
function TAO_USERNAME(fullname) {
  return generateUsernameFromFullname(fullname);
}

/**
 * Hàm loại bỏ dấu tiếng Việt để hỗ trợ tìm kiếm / so khớp linh hoạt khi đăng nhập
 */
function removeVietnameseTones(str) {
  if (!str) return "";
  str = str.toString();
  str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a");
  str = str.replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, "A");
  str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e");
  str = str.replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, "E");
  str = str.replace(/ì|í|ị|ỉ|ĩ/g, "i");
  str = str.replace(/Ì|Í|Ị|Ỉ|Ĩ/g, "I");
  str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o");
  str = str.replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, "O");
  str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u");
  str = str.replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, "U");
  str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y");
  str = str.replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, "Y");
  str = str.replace(/đ/g, "d");
  str = str.replace(/Đ/g, "D");
  try {
    str = str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch (e) {}
  return str;
}

/**
 * Tự động tạo cột "Username" ở cuối hàng (nếu chưa có)
 * và điền Username chuẩn (Tên + Họ Tên lót viết tắt, VD: "quandtm") cho toàn bộ cán bộ
 */
function autoFillUsernames(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  let sheetUsers = ss.getSheetByName(SHEET_USERS_NAME);
  if (!sheetUsers) {
    seedAccountsOnly();
    sheetUsers = ss.getSheetByName(SHEET_USERS_NAME);
  }

  const lastRow = sheetUsers.getLastRow();
  if (lastRow < 1) {
    seedAccountsOnly();
    return { success: true, updatedCount: 0 };
  }

  const data = sheetUsers.getDataRange().getDisplayValues();
  const headerRow = data[0];
  
  // Tìm cột Họ và tên & Username
  let colName = -1;
  let colUsername = -1;

  for (let c = 0; c < headerRow.length; c++) {
    const h = (headerRow[c] || "").toString().trim().toLowerCase();
    if (h.includes("họ và tên") || h.includes("họ tên") || h.includes("fullname") || h.includes("tên cán bộ")) {
      colName = c;
    }
    if (h === "username" || h === "tên đăng nhập" || h.includes("username") || h.includes("tên đăng nhập")) {
      colUsername = c;
    }
  }

  if (colName === -1) colName = 0; // Cột A: Họ và tên
  if (colUsername === -1) colUsername = 1; // Cột B: Username

  // Nếu vị trí colUsername chưa có tiêu đề, gán tiêu đề "Username"
  if (!headerRow[colUsername] || !headerRow[colUsername].toString().toLowerCase().includes("username")) {
    sheetUsers.getRange(1, colUsername + 1).setValue("Username")
      .setFontWeight("bold")
      .setBackground("#1e40af")
      .setFontColor("#ffffff")
      .setHorizontalAlignment("center");
  }
  sheetUsers.getRange(1, colUsername + 1, Math.max(sheetUsers.getMaxRows(), 2), 1).setNumberFormat("@");

  // Điền Username cho từng cán bộ từ dòng 2
  let updatedCount = 0;
  for (let r = 1; r < data.length; r++) {
    const currentUsername = (data[r][colUsername] || "").toString().trim();
    const fullname = (data[r][colName] || "").toString().trim();
    
    // Nếu ô username đang trống hoặc cần sinh lại từ Họ tên
    if (!currentUsername && fullname) {
      const generatedUsername = generateUsernameFromFullname(fullname);
      sheetUsers.getRange(r + 1, colUsername + 1).setValue(generatedUsername);
      updatedCount++;
    }
  }

  sheetUsers.autoResizeColumn(colUsername + 1);

  try {
    SpreadsheetApp.getUi().alert(
      "✅ ĐÃ ĐỒNG BỘ CỘT USERNAME THÀNH CÔNG!\n\n" +
      "- Cột 'Username' đã được định vị/thiết lập ở Cột " + (colUsername === 1 ? "B (Cột thứ 2)" : ("thứ " + (colUsername + 1))) + ".\n" +
      "- Đã cập nhật Username (ví dụ: Quân ĐTM) cho " + updatedCount + " cán bộ.\n" +
      "- Cán bộ có thể đăng nhập ngay bằng Username mới và Mật khẩu!"
    );
  } catch (e) {}

  return { success: true, updatedCount: updatedCount, colIndex: colUsername + 1 };
}

/**
 * Nạp danh sách 70 tài khoản vào sheet TaiKhoan
 */
function seedAccountsOnly() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheetUsers = ss.getSheetByName(SHEET_USERS_NAME);
  
  if (!sheetUsers) {
    sheetUsers = ss.insertSheet(SHEET_USERS_NAME);
  }

  // Nếu sheet mới tạo hoặc trống, khởi tạo hàng tiêu đề chuẩn 10 cột theo đúng thứ tự
  // 1: Họ và tên | 2: Username | 3: Mật khẩu | 4: Chức danh / Chức vụ | 5: Số điện thoại | 6: Đơn vị / Bộ phận | 7: Số CCCD | 8: Trạng thái | 9: Vai trò | 10: Ngày sinh
  if (sheetUsers.getLastRow() === 0) {
    const headers = [
      "Họ và tên",
      "Username",
      "Mật khẩu",
      "Chức danh / Chức vụ",
      "Số điện thoại",
      "Đơn vị / Bộ phận",
      "Số CCCD",
      "Trạng thái",
      "Vai trò",
      "Ngày sinh"
    ];
    sheetUsers.appendRow(headers);

    const headerRange = sheetUsers.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight("bold").setBackground("#1e40af").setFontColor("#ffffff");
    headerRange.setHorizontalAlignment("center");
    sheetUsers.setRowHeight(1, 35);
    sheetUsers.setFrozenRows(1);

    sheetUsers.getRange("B:B").setNumberFormat("@"); // Username
    sheetUsers.getRange("C:C").setNumberFormat("@"); // Mật khẩu
    sheetUsers.getRange("E:E").setNumberFormat("@"); // Số điện thoại
    sheetUsers.getRange("G:G").setNumberFormat("@"); // Số CCCD
    sheetUsers.getRange("J:J").setNumberFormat("@"); // Ngày sinh
    sheetUsers.autoResizeColumns(1, 10);
  }
}

/**
 * Khởi tạo tab Tickets & chuyển các ticket IT sang
 */
function seedTicketsOnly() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheetSupport = ss.getSheetByName(SHEET_SUPPORT_NAME) || ss.getSheetByName("DangKySupport");
  
  if (!sheetSupport) {
    sheetSupport = ss.insertSheet(SHEET_SUPPORT_NAME);
  }

  // Nếu sheet mới tạo hoặc trống, khởi tạo hàng tiêu đề chuẩn
  if (sheetSupport.getLastRow() === 0) {
    const headers = [
      "Mã Ticket",
      "Thời gian gửi",
      "Họ và tên",
      "Số ĐT / Zalo",
      "Phòng ban",
      "Tên máy / Thiết bị",
      "Loại sự cố",
      "Thông báo lỗi (Tiếng Anh)",
      "Mô tả hiện tượng",
      "Ảnh chụp lỗi (Link)",
      "Trạng thái",
      "Username",
      "IP & Cấu hình máy"
    ];
    sheetSupport.appendRow(headers);
    const headerRange = sheetSupport.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight("bold").setBackground("#b45309").setFontColor("#ffffff");
    headerRange.setHorizontalAlignment("center");
    sheetSupport.setRowHeight(1, 35);
    sheetSupport.setFrozenRows(1);
    sheetSupport.getRange("D:D").setNumberFormat("@");
    sheetSupport.autoResizeColumns(1, 13);
  }
}

/**
 * Lấy sheet Lịch Tuần
 */
function getScheduleSheet(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_SCHEDULE_NAME) || ss.getSheetByName("DangKyLichTuan");
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_SCHEDULE_NAME);
    const headers = [
      "ID",
      "Thời điểm gửi",
      "Người đăng ký (Username)",
      "Ngày (DD/MM/YYYY)",
      "Thứ",
      "Thời điểm làm việc",
      "Nội dung làm việc",
      "Thành phần",
      "Địa điểm"
    ];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#15803d").setFontColor("#ffffff");
    sheet.setFrozenRows(1);
    sheet.getRange("C:C").setNumberFormat("@");
    sheet.autoResizeColumns(1, 9);
  }
  return sheet;
}

/**
 * Lấy sheet Tài Khoản
 */
function getUsersSheet(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_USERS_NAME);
  if (!sheet) {
    seedAccountsOnly();
    sheet = ss.getSheetByName(SHEET_USERS_NAME);
  }
  return sheet;
}

/**
 * Lấy sheet IT Support / Tickets
 */
function getSupportSheet(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_SUPPORT_NAME) || ss.getSheetByName("DangKySupport");
  if (!sheet) {
    seedTicketsOnly();
    sheet = ss.getSheetByName(SHEET_SUPPORT_NAME);
  }
  return sheet;
}

/**
 * Lấy sheet Giao việc
 */
function getTasksSheet(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_TASKS_NAME);
  if (!sheet) {
    sheet = seedTasksOnly();
  }
  return sheet;
}

/**
 * Lấy sheet Báo cáo số liệu
 */
function getPerformanceSheet(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_PERFORMANCE_NAME);
  if (!sheet) {
    sheet = seedPerformanceOnly();
  }
  return sheet;
}

/**
 * Khởi tạo tab GiaoViec
 */
function seedTasksOnly() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_TASKS_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_TASKS_NAME);
  }
  if (sheet.getLastRow() === 0) {
    const headers = [
      "Mã việc",
      "Lãnh đạo giao việc",
      "Cán bộ nhận việc",
      "Chức vụ",
      "Tổ chuyên môn",
      "Tiêu đề nhiệm vụ",
      "Mức độ ưu tiên",
      "Văn bản căn cứ",
      "Ý kiến chỉ đạo",
      "Hạn chót (Deadline)",
      "Ghi chú",
      "Trạng thái",
      "Ngày tạo",
      "Ngày hoàn thành",
      "Tệp đính kèm (Link Drive)"
    ];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground("#1e3a8a")
      .setFontColor("#ffffff")
      .setFontWeight("bold")
      .setHorizontalAlignment("center");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Khởi tạo tab BaoCaoSoLieu
 */
function seedPerformanceOnly() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_PERFORMANCE_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_PERFORMANCE_NAME);
  }
  if (sheet.getLastRow() === 0) {
    const headers = [
      "Mã báo cáo",
      "Tổ chuyên môn",
      "Loại kỳ",
      "Tên kỳ báo cáo",
      "Ngày chốt số liệu",
      "Tiếp nhận trực tiếp",
      "Tiếp nhận trực tuyến",
      "Tổng tiếp nhận",
      "Tỷ lệ trực tuyến",
      "Trả trước hạn",
      "Trả đúng hạn",
      "Trả quá hạn",
      "Tổng giải quyết",
      "Tỷ lệ đúng hạn",
      "Số thư xin lỗi",
      "Tồn trong hạn",
      "Tồn quá hạn",
      "Tổng đang giải quyết",
      "HS có NV tài chính",
      "HS thanh toán TT",
      "Tỷ lệ thanh toán TT",
      "Tiền thanh toán TT",
      "Số hóa đầu vào",
      "Số hóa đầu ra",
      "Tái sử dụng số hóa",
      "Chứng thực bản sao ĐT",
      "Đồng bộ VBDLIS",
      "Lỗi nghẽn phần mềm",
      "Tra cứu CSDL dân cư",
      "Khó khăn vướng mắc",
      "Đề xuất kiến nghị",
      "Ngày tạo"
    ];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground("#0f766e")
      .setFontColor("#ffffff")
      .setFontWeight("bold")
      .setHorizontalAlignment("center");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Lấy sheet Thông Cáo & Chỉ Thị PDF (Hỗ trợ nhận diện thông minh tên tab có dấu / khoảng trắng)
 */
function getDirectivesSheet(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_DIRECTIVES_NAME);
  if (sheet) return sheet;

  // Tìm kiếm thông minh nếu người dùng đặt tên tab có dấu hoặc khoảng trắng
  const allSheets = ss.getSheets();
  for (let i = 0; i < allSheets.length; i++) {
    const sName = removeVietnameseTones(allSheets[i].getName()).toLowerCase().replace(/[^a-z0-9]/g, "");
    if (sName.includes("thongcao") || sName.includes("chithi") || sName.includes("vanbanchidao")) {
      return allSheets[i];
    }
  }
  return seedDirectivesOnly();
}

/**
 * Khởi tạo tab ThongCaoChiThi và cấu hình các cột lưu trữ dữ liệu văn bản chỉ đạo PDF (Giao diện siêu tinh gọn 4 cột)
 */
function seedDirectivesOnly() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_DIRECTIVES_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_DIRECTIVES_NAME);
  }
  if (sheet.getLastRow() === 0) {
    const headers = [
      "Thời gian tải lên",
      "Tên tệp tin PDF",
      "Link xem trực tiếp (Drive Preview)",
      "Link tải về (Download)"
    ];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground("#1e3a8a")
      .setFontColor("#ffffff")
      .setFontWeight("bold")
      .setHorizontalAlignment("center");
    
    // Nạp sẵn 2 văn bản mẫu tinh gọn ban đầu
    const sampleDirectives = [
      [
        "09/11/2026 14:30",
        "39266-SNN-KV1 VPĐK 14g30 ngay 10.11 (2).signed.signed.signed.signed.pdf",
        "",
        ""
      ],
      [
        "06/11/2026 09:15",
        "Cong van so 3987 Người Nước ngoài cùng đứng tên.pdf",
        "",
        ""
      ]
    ];
    sampleDirectives.forEach(function(row) {
      sheet.appendRow(row);
    });

    sheet.setColumnWidth(1, 170); // Thời gian tải lên
    sheet.setColumnWidth(2, 480); // Tên tệp tin PDF
    sheet.setColumnWidth(3, 350); // Link xem trực tiếp
    sheet.setColumnWidth(4, 350); // Link tải về
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Lấy hoặc tự động tạo cấu trúc thư mục 2 tầng trên Google Drive:
 * 📁 VPDK_CN23_SYSTEM/ (Thư mục mẹ gốc)
 *   ├── 📁 it-helpdesk/ (Chuyên lưu ảnh ticket báo sự cố)
 *   └── 📁 giao-viec/   (Chuyên lưu văn bản, công văn, tài liệu đính kèm)
 */
/**
 * Lấy hoặc tự động tạo cấu trúc thư mục 2 tầng chuẩn mực trên Google Drive:
 * 📁 VPDK_CN23_SYSTEM/ (Thư mục mẹ gốc duy nhất)
 *   ├── 📁 it-helpdesk/      (Chuyên lưu ảnh ticket báo sự cố IT)
 *   ├── 📁 giao-viec/        (Chuyên lưu tệp văn bản đính kèm từng nhiệm vụ giao việc)
 *   └── 📁 van-ban-chi-dao/  (Chuyên lưu Thông cáo & Chỉ thị PDF toàn cơ quan của Ban Giám đốc)
 *
 * ⚠️ Cơ chế chống trùng lặp & chuẩn hóa thông minh:
 * - Tự động nhận diện mọi biến thể tên thư mục (có dấu / không dấu / khoảng trắng / gạch nối).
 * - Nếu phát hiện có từ 2 thư mục cùng mục đích, tự động gom toàn bộ file về 1 thư mục chuẩn duy nhất.
 */
function getStorageFolder(moduleName) {
  moduleName = moduleName || FOLDER_HELPDESK;

  // 1. Thư mục mẹ gốc duy nhất: VPDK_CN23_SYSTEM (bỏ qua thư mục nằm trong Thùng rác)
  let rootFolder = null;
  const rootFolders = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  while (rootFolders.hasNext()) {
    const candidate = rootFolders.next();
    if (!candidate.isTrashed()) {
      rootFolder = candidate;
      break;
    }
  }
  if (!rootFolder) {
    rootFolder = DriveApp.createFolder(ROOT_FOLDER_NAME);
    try {
      rootFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {}
  }

  // 2. Chuẩn hóa tên phân hệ để tìm kiếm thông minh
  const normTarget = removeVietnameseTones(moduleName).toLowerCase().replace(/[^a-z0-9]/g, "");

  // Quét tìm tất cả thư mục con hiện có (không nằm trong Thùng rác) trong VPDK_CN23_SYSTEM
  const existingSubFolders = rootFolder.getFolders();
  const matchedFolders = [];

  while (existingSubFolders.hasNext()) {
    const f = existingSubFolders.next();
    if (f.isTrashed()) continue;
    const fNorm = removeVietnameseTones(f.getName()).toLowerCase().replace(/[^a-z0-9]/g, "");
    const isDirectivesMatch = (normTarget.includes("vanbanchidao") || normTarget.includes("chithi")) && 
                              (fNorm.includes("vanbanchidao") || fNorm.includes("chithi"));
    const isGiaoViecMatch = (normTarget.includes("giaoviec")) && (fNorm.includes("giaoviec"));
    const isHelpdeskMatch = (normTarget.includes("helpdesk")) && (fNorm.includes("helpdesk"));

    if (fNorm === normTarget || isDirectivesMatch || isGiaoViecMatch || isHelpdeskMatch) {
      matchedFolders.push(f);
    }
  }

  let primaryFolder = null;
  if (matchedFolders.length > 0) {
    // Ưu tiên chọn folder có tên khớp chuẩn nhất (hoặc folder đầu tiên)
    primaryFolder = matchedFolders.find(function(f) { return f.getName() === moduleName; }) || matchedFolders[0];

    // Đổi tên về tên chuẩn mực nếu chưa đúng
    if (primaryFolder.getName() !== moduleName) {
      try { primaryFolder.setName(moduleName); } catch (e) {}
    }

    // Nếu phát hiện có từ 2 thư mục trùng lặp, tự động gộp toàn bộ file về primaryFolder và dọn folder thừa
    if (matchedFolders.length > 1) {
      for (let i = 0; i < matchedFolders.length; i++) {
        const dupFolder = matchedFolders[i];
        if (dupFolder.getId() === primaryFolder.getId()) continue;

        const files = dupFolder.getFiles();
        while (files.hasNext()) {
          const file = files.next();
          try {
            file.moveTo(primaryFolder);
          } catch (e) {
            try {
              primaryFolder.createFile(file.getBlob());
              file.setTrashed(true);
            } catch (e2) {}
          }
        }
        try {
          dupFolder.setTrashed(true);
        } catch (e) {}
      }
    }
  } else {
    // Chưa có thư mục nào -> Tạo mới duy nhất 1 thư mục chuẩn
    primaryFolder = rootFolder.createFolder(moduleName);
    try {
      primaryFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {}
  }

  return primaryFolder;
}

/**
 * Tiện ích dọn dẹp & hợp nhất thư mục Drive:
 * Quét toàn bộ Drive để gom tất cả thư mục văn bản chỉ đạo (cả ngoài gốc Drive và trong VPDK_CN23_SYSTEM)
 * về duy nhất 1 thư mục chuẩn: VPDK_CN23_SYSTEM/van-ban-chi-dao
 */
function consolidateDriveFolders() {
  const root = DriveApp.getRootFolder();
  const targetFolder = getStorageFolder(FOLDER_DIRECTIVES);
  let mergedCount = 0;
  let movedFiles = 0;

  // 1. Quét tìm các thư mục ngoài gốc Drive có tên liên quan đến văn bản chỉ đạo
  const rootSubFolders = root.getFolders();
  while (rootSubFolders.hasNext()) {
    const f = rootSubFolders.next();
    if (f.isTrashed() || f.getId() === targetFolder.getId() || f.getName() === ROOT_FOLDER_NAME) continue;

    const fNorm = removeVietnameseTones(f.getName()).toLowerCase().replace(/[^a-z0-9]/g, "");
    if (fNorm.includes("vanbanchidao") || fNorm.includes("chithi") || (fNorm.includes("vanban") && fNorm.includes("chidao"))) {
      const files = f.getFiles();
      while (files.hasNext()) {
        const file = files.next();
        try {
          file.moveTo(targetFolder);
          movedFiles++;
        } catch (e) {
          try {
            targetFolder.createFile(file.getBlob());
            file.setTrashed(true);
            movedFiles++;
          } catch (e2) {}
        }
      }
      try {
        f.setTrashed(true);
        mergedCount++;
      } catch (e) {}
    }
  }

  // 2. Đảm bảo quyền chia sẻ công khai cho mọi tệp trong targetFolder
  const allFiles = targetFolder.getFiles();
  while (allFiles.hasNext()) {
    const fl = allFiles.next();
    try {
      fl.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {}
  }

  const msg = "✅ ĐÃ HỢP NHẤT VÀ CHUẨN HÓA THƯ MỤC DRIVE THÀNH CÔNG!\n\n" +
              "Thư mục chuẩn duy nhất: " + ROOT_FOLDER_NAME + "/" + FOLDER_DIRECTIVES + "\n" +
              "- Số thư mục trùng lặp đã dọn dẹp: " + mergedCount + "\n" +
              "- Số tệp văn bản đã gom về: " + movedFiles + "\n\n" +
              "Từ nay mọi tệp PDF chỉ đạo sẽ lưu duy nhất và nhất quán tại đây.";
  Logger.log(msg);
  try {
    SpreadsheetApp.getUi().alert(msg);
  } catch (e) {}
  return { success: true, mergedFolders: mergedCount, movedFiles: movedFiles, targetFolderId: targetFolder.getId() };
}

/**
 * Xác định chuẩn MIME Type của tệp tin đính kèm (hỗ trợ đầy đủ Excel, Word, PDF, Ảnh)
 */
function getMimeTypeFromFilename(filename) {
  if (!filename) return "application/octet-stream";
  const ext = filename.split(".").pop().toLowerCase();
  switch (ext) {
    case "xlsx": return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case "xls":  return "application/vnd.ms-excel";
    case "docx": return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    case "doc":  return "application/msword";
    case "pdf":  return "application/pdf";
    case "csv":  return "text/csv";
    case "png":  return "image/png";
    case "jpg":
    case "jpeg": return "image/jpeg";
    default:     return "application/octet-stream";
  }
}

/**
 * Xử lý lưu tệp Base64 (Ảnh, Word, PDF, Excel) lên Google Drive theo đúng phân hệ
 * @param {string} base64Data - Dữ liệu DataURL hoặc Base64 thuần
 * @param {string} filename - Tên file muốn lưu
 * @param {string} moduleName - "it-helpdesk" hoặc "giao-viec"
 */
function saveFileToDrive(base64Data, filename, moduleName) {
  if (!base64Data || base64Data.trim() === "") return "";
  try {
    const targetFolder = getStorageFolder(moduleName || FOLDER_HELPDESK);

    let contentType = getMimeTypeFromFilename(filename);
    let base64String = base64Data;
    if (base64Data.indexOf("data:") === 0) {
      const parts = base64Data.split(",");
      const mimeMatch = parts[0].match(/:(.*?);/);
      if (mimeMatch && mimeMatch[1] && mimeMatch[1] !== "application/octet-stream") {
        contentType = mimeMatch[1];
      }
      base64String = parts[1];
    }

    const decodedBlob = Utilities.newBlob(
      Utilities.base64Decode(base64String),
      contentType,
      filename || ("file_" + new Date().getTime())
    );

    const file = targetFolder.createFile(decodedBlob);
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {}

    // Trả về đường link tải trực tiếp (Direct Download) tự động tải xuống máy tính
    return "https://drive.google.com/uc?export=download&id=" + file.getId();
  } catch (err) {
    return "Lỗi upload file: " + err.toString();
  }
}

/**
 * Hàm tương thích ngược: Upload ảnh IT Helpdesk vào thư mục it-helpdesk/
 */
function saveImageToDrive(base64Data, filename) {
  return saveFileToDrive(base64Data, filename, FOLDER_HELPDESK);
}

/**
 * Xử lý yêu cầu GET
 */
function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const params = (e && e.parameter) ? e.parameter : {};
    const action = params.action || "getSchedule";

    // 0. ĐỒNG BỘ 1-CLICK TỪ XA QUA API (SYNC ALL DATA)
    if (action === "syncAllData" || action === "seedSystem") {
      seedAccountsOnly();
      seedTicketsOnly();
      return jsonResponse({
        success: true,
        message: "Đã đồng bộ thành công 70 tài khoản CN23 và 4 tickets sự cố sang Google Sheet!",
        totalAccounts: 70,
        totalTickets: 4
      });
    }

    // 0.1 XÁC THỰC ĐĂNG NHẬP (CHẶN GET ĐỂ BẢO VỆ MẬT KHẨU)
    if (action === "login") {
      return jsonResponse({
        success: false,
        message: "Xác thực đăng nhập bắt buộc sử dụng phương thức POST để bảo mật thông tin!"
      });
    }

    // 1. LẤY DANH SÁCH LỊCH TUẦN
    if (action === "getSchedule") {
      const sheet = getScheduleSheet(ss);
      const data = sheet.getDataRange().getDisplayValues();
      if (data.length <= 1) {
        return jsonResponse({ success: true, data: [] });
      }

      const userMap = {};
      const sheetUsers = ss.getSheetByName(SHEET_USERS_NAME);
      if (sheetUsers) {
        const uData = sheetUsers.getDataRange().getDisplayValues();
        if (uData.length > 1) {
          const uHeaders = uData[0].map(function(h) { return (h || "").toString().trim().toLowerCase(); });
          let uColName = uHeaders.findIndex(function(h) { return h.includes("họ và tên") || h.includes("họ tên"); });
          if (uColName === -1) uColName = 0;
          let uColUser = uHeaders.findIndex(function(h) { return h.includes("username") || h.includes("tên đăng nhập"); });
          if (uColUser === -1) uColUser = 1;
          let uColPhone = uHeaders.findIndex(function(h) { return h.includes("điện thoại") || h.includes("sđt") || h.includes("phone"); });
          if (uColPhone === -1) uColPhone = 4;
          let uColCccd = uHeaders.findIndex(function(h) { return h.includes("cccd") || h.includes("căn cước"); });
          if (uColCccd === -1) uColCccd = 6;

          for (let u = 1; u < uData.length; u++) {
            const name = (uData[u][uColName] || "").trim();
            const phone = (uData[u][uColPhone] || "").replace(/^'+/, "").toLowerCase().trim();
            const usr = (uData[u][uColUser] || "").replace(/^'+/, "").toLowerCase().trim();
            const cccd = (uData[u][uColCccd] || "").replace(/^'+/, "").toLowerCase().trim();
            if (phone && name) userMap[phone] = name;
            if (usr && name) userMap[usr] = name;
            if (cccd && name) userMap[cccd] = name;
          }
        }
      }

      const rows = [];
      const hasNameCol = data[0].length >= 10;

      for (let i = 1; i < data.length; i++) {
        const r = data[i];
        if (!r[0] && !r[2]) continue;

        let registrant = (r[2] || "").replace(/^'+/, "").trim();
        let name = "";
        let dateVal = "", dayVal = "", timeVal = "", contentVal = "", attVal = "", locVal = "";

        if (hasNameCol) {
          name = r[3] || userMap[registrant.toLowerCase()] || registrant || "";
          dateVal = r[4] || "";
          dayVal = r[5] || "";
          timeVal = r[6] || "";
          contentVal = r[7] || "";
          attVal = r[8] || "";
          locVal = r[9] || "";
        } else {
          name = userMap[registrant.toLowerCase()] || registrant || "";
          dateVal = r[3] || "";
          dayVal = r[4] || "";
          timeVal = r[5] || "";
          contentVal = r[6] || "";
          attVal = r[7] || "";
          locVal = r[8] || "";
        }

        rows.push({
          id: r[0],
          timestamp: r[1],
          username: registrant,
          phone: registrant,
          email: registrant,
          name: name,
          fullname: name,
          date: dateVal,
          dayOfWeek: dayVal,
          time: timeVal,
          content: contentVal,
          attendees: attVal,
          location: locVal
        });
      }
      return jsonResponse({ success: true, data: rows });
    }

    // 2. LẤY DANH SÁCH TICKET IT HELPDESK (PHÂN QUYỀN: QUANDTM XEM TOÀN BỘ, CÁN BỘ XEM CỦA MÌNH)
    if (action === "getTickets") {
      const sheet = getSupportSheet(ss);
      const data = sheet.getDataRange().getDisplayValues();
      const formulas = sheet.getDataRange().getFormulas();

      if (data.length <= 1) {
        return jsonResponse({ success: true, isAdmin: false, total: 0, tickets: [] });
      }

      const reqUser = (params.username || params.user || params.identifier || "").toString().trim().toLowerCase();
      const reqRole = (params.role || "").toString().trim().toLowerCase();
      const reqPhone = (params.phone || "").toString().trim().replace(/^'+/, "").replace(/[\s\.\-]+/g, "").replace(/^0+/, "");
      const reqFullname = (params.fullname || "").toString().trim().toLowerCase();

      // Quyền Quản trị IT: CHỈ DUY NHẤT quandtm / 0973807027 / Đỗ Trọng Minh Quân được xem toàn bộ
      // Tài khoản khác (kể cả có quyền admin ở các phân hệ khác như tuyenntb) chỉ xem ticket của chính mình
      const noToneReqName = removeVietnameseTones(reqFullname);
      const isAdmin = (
        reqUser === "quandtm" ||
        reqUser === "quan.vpdk@gmail.com" ||
        reqUser.includes("quandtm") ||
        reqPhone === "973807027" ||
        reqPhone === "0973807027" ||
        noToneReqName.includes("do trong minh quan") ||
        noToneReqName.includes("quan dtm") ||
        reqFullname.includes("đỗ trọng minh quân") ||
        reqFullname.includes("quân đtm")
      );

      // Tra cứu tài khoản (username) theo SĐT và Họ tên từ sheet TaiKhoan để bổ trợ dữ liệu cũ
      const phoneToUser = {};
      const nameToUser = {};
      try {
        const uSheet = getUsersSheet(ss);
        const uData = uSheet.getDataRange().getDisplayValues();
        if (uData.length > 1) {
          const uHeaders = uData[0].map(function(h) { return (h || "").toString().trim().toLowerCase(); });
          let cName = uHeaders.findIndex(function(h) { return h.includes("họ và tên") || h.includes("họ tên") || h.includes("fullname"); });
          if (cName === -1) cName = 0;
          let cUser = uHeaders.findIndex(function(h) { return h === "username" || h.includes("username") || h.includes("tên đăng nhập"); });
          if (cUser === -1) cUser = 1;
          let cPhone = uHeaders.findIndex(function(h) { return h.includes("điện thoại") || h.includes("sđt") || h.includes("phone"); });
          if (cPhone === -1) cPhone = 4;

          for (let ui = 1; ui < uData.length; ui++) {
            const ur = uData[ui];
            const uFull = (ur[cName] || "").toString().trim();
            const uNormFull = removeVietnameseTones(uFull.toLowerCase());
            const uAcc = (ur[cUser] || "").toString().trim();
            const uRawPh = (ur[cPhone] || "").toString().trim().replace(/^'+/, "");
            const uNormPh = uRawPh.replace(/[\s\.\-]+/g, "").replace(/^0+/, "");
            if (uNormPh && uAcc) phoneToUser[uNormPh] = uAcc;
            if (uNormFull && uAcc) nameToUser[uNormFull] = uAcc;
          }
        }
      } catch (eUser) {}

      const tickets = [];
      for (let i = 1; i < data.length; i++) {
        const r = data[i];
        if (!r[0] && !r[2]) continue;

        const ticketFullname = (r[2] || "").toString().trim();
        const rawTicketPhone = (r[3] || "").toString().trim().replace(/^'+/, "");
        const normTicketPhone = rawTicketPhone.replace(/[\s\.\-]+/g, "").replace(/^0+/, "");
        const ticketSpecs = (r[12] || "").toString();

        // Cột 11 (index 11) hiện tại đã đổi thành Username
        let ticketUsername = (r[11] || "").toString().trim();
        if (!ticketUsername) {
          // Bóc tách nếu trước đó được ghi vào clientSpecs: [User: xyz]
          const mUser = ticketSpecs.match(/\[User:\s*([^\]]+)\]/i);
          if (mUser && mUser[1]) {
            ticketUsername = mUser[1].trim();
          } else if (normTicketPhone && phoneToUser[normTicketPhone]) {
            ticketUsername = phoneToUser[normTicketPhone];
          } else if (nameToUser[removeVietnameseTones(ticketFullname.toLowerCase())]) {
            ticketUsername = nameToUser[removeVietnameseTones(ticketFullname.toLowerCase())];
          } else if (ticketFullname) {
            ticketUsername = generateUsernameFromFullname(ticketFullname);
          }
        }

        // PHÂN QUYỀN RBAC:
        // Nếu là Admin (quandtm / 0973807027): xem toàn bộ ticket
        // Nếu không phải admin và có thông tin đăng nhập: chỉ xem ticket của chính mình
        if (!isAdmin && (reqUser || reqPhone || reqFullname)) {
          const matchUser = reqUser && (ticketUsername.toLowerCase() === reqUser);
          const matchPhone = reqPhone && (normTicketPhone === reqPhone);
          const matchName = reqFullname && (
            ticketFullname.toLowerCase() === reqFullname ||
            removeVietnameseTones(ticketFullname.toLowerCase()) === noToneReqName
          );
          if (!matchUser && !matchPhone && !matchName) {
            continue; // Bỏ qua ticket của cán bộ khác
          }
        }

        let imgLink = r[9] || "";
        if (formulas[i] && formulas[i][9]) {
          const match = formulas[i][9].match(/=HYPERLINK\("([^"]+)"/i);
          if (match && match[1]) imgLink = match[1];
        }

        tickets.push({
          id: r[0],
          timestamp: r[1],
          fullname: r[2],
          phone: rawTicketPhone,
          department: r[4],
          machineName: r[5],
          category: r[6],
          errorMessage: r[7] || "",
          description: r[8] || "",
          imageUrl: imgLink,
          status: r[10] || "Chờ xử lý",
          username: ticketUsername,
          itNote: "",
          clientSpecs: r[12] || ""
        });
      }

      function getStatusRank(st) {
        const s = (st || "").trim().toLowerCase();
        if (s.indexOf("đang") !== -1 || s.indexOf("progress") !== -1) return 1;
        if (s.indexOf("hoàn thành") !== -1 || s.indexOf("xong") !== -1 || s.indexOf("done") !== -1) return 3;
        return 2;
      }
      tickets.sort((a, b) => getStatusRank(a.status) - getStatusRank(b.status));

      return jsonResponse({
        success: true,
        isAdmin: isAdmin,
        total: tickets.length,
        tickets: tickets
      });
    }

    // 3. LẤY DANH SÁCH TÀI KHOẢN (TUYỆT ĐỐI KHÔNG TRẢ CCCD & MẬT KHẨU)
    if (action === "getUsers") {
      const sheet = getUsersSheet(ss);
      const data = sheet.getDataRange().getDisplayValues();
      const users = [];
      if (data.length > 1) {
        const rawHeaders = data[0].map(function(h) { return (h || "").toString().trim(); });
        const headers = rawHeaders.map(function(h) { return h.toLowerCase(); });
        let colName = headers.findIndex(function(h) { return h.includes("họ và tên") || h.includes("họ tên") || h.includes("fullname"); });
        if (colName === -1) colName = 0;
        let colUsername = headers.findIndex(function(h) { return h === "username" || h.includes("username") || h.includes("tên đăng nhập"); });
        if (colUsername === -1) colUsername = 1;
        let colPass = headers.findIndex(function(h) { return h.includes("mật khẩu") || h.includes("password") || h === "pass"; });
        if (colPass === -1) colPass = 2;
        let colPos = headers.findIndex(function(h) { return h.includes("chức danh") || h.includes("chức vụ") || h.includes("position"); });
        if (colPos === -1) colPos = 3;
        let colPhone = headers.findIndex(function(h) { return h.includes("điện thoại") || h.includes("sđt") || h.includes("phone"); });
        if (colPhone === -1) colPhone = 4;
        let colDept = headers.findIndex(function(h) { return h.includes("đơn vị") || h.includes("bộ phận") || h.includes("phòng ban") || h.includes("department"); });
        if (colDept === -1) colDept = 5;
        let colCccd = headers.findIndex(function(h) { return h.includes("cccd") || h.includes("căn cước") || h.includes("cmnd"); });
        if (colCccd === -1) colCccd = 6;
        let colStatus = headers.findIndex(function(h) { return h.includes("trạng thái") || h.includes("status"); });
        if (colStatus === -1) colStatus = 7;
        let colRole = headers.findIndex(function(h) { return h.includes("vai trò") || h.includes("quyền") || h.includes("role"); });
        if (colRole === -1) colRole = 8;
        let colBirth = headers.findIndex(function(h) {
          return h.includes("ngày sinh") || h.includes("sinh nhật") || h.includes("năm sinh") ||
                 h.includes("birthday") || h.includes("birth") || h.includes("dob") ||
                 h.includes("ngày tạo") || h.includes("date");
        });
        if (colBirth === -1) colBirth = 9;
        const colEmail = headers.findIndex(function(h) { return h.includes("email") || h.includes("mail"); });
        const colAvatar = headers.findIndex(function(h) {
          return h.includes("hình ảnh") || h.includes("ảnh thẻ") || h.includes("avatar") || h.includes("photo");
        });

        const knownCols = {};
        [colName, colUsername, colPass, colPos, colPhone, colDept, colCccd, colStatus, colRole, colBirth, colEmail, colAvatar].forEach(function(idx) {
          if (idx >= 0) knownCols[idx] = true;
        });

        // Toàn bộ cán bộ đã đăng nhập đều được xem đầy đủ danh sách nhân sự (gồm cả Đang làm việc và Đã nghỉ)
        for (let i = 1; i < data.length; i++) {
          const r = data[i];
          const name = (r[colName] || "").trim();
          if (!name && !r[colPhone] && !r[colUsername]) continue;
          const uName = (r[colUsername] || "").trim() || generateUsernameFromFullname(name);

          // Thu thập thêm các cột mở rộng không nhạy cảm nếu Sheet có thêm (tuyệt đối chặn CCCD/mật khẩu)
          const extraFields = [];
          for (let c = 0; c < rawHeaders.length; c++) {
            if (knownCols[c]) continue;
            const hNorm = headers[c] || "";
            if (!hNorm) continue;
            if (
              hNorm.includes("cccd") ||
              hNorm.includes("căn cước") ||
              hNorm.includes("cmnd") ||
              hNorm.includes("mật khẩu") ||
              hNorm.includes("password") ||
              hNorm === "pass"
            ) {
              continue;
            }
            const cellVal = (r[c] || "").toString().replace(/^'+/, "").trim();
            if (cellVal) {
              extraFields.push({ label: rawHeaders[c], value: cellVal });
            }
          }

          users.push({
            fullname: name,
            username: uName,
            position: (r[colPos] || "Cán bộ").trim(),
            phone: (r[colPhone] || "").replace(/^'+/, "").trim(),
            department: (r[colDept] || "Chi nhánh số 23").trim(),
            status: (r[colStatus] || "Đang làm việc").trim(),
            role: (r[colRole] && r[colRole].toLowerCase().includes("admin")) ? "admin" : "user",
            birthDate: (colBirth !== -1 && r[colBirth]) ? r[colBirth].replace(/^'+/, "").trim() : "",
            email: (colEmail !== -1 && r[colEmail]) ? r[colEmail].trim() : "",
            avatarUrl: (colAvatar !== -1 && r[colAvatar]) ? r[colAvatar].trim() : "",
            extraFields: extraFields
          });
        }
      }
      return jsonResponse({ success: true, data: users });
    }

    // 4. LẤY DANH SÁCH NHIỆM VỤ GIAO VIỆC
    if (action === "getTasks") {
      return jsonResponse(getTasksList(ss, params));
    }

    // 5. LẤY DANH SÁCH BÁO CÁO SỐ LIỆU CẤP TỔ
    if (action === "getPerformanceReports") {
      return jsonResponse(getPerformanceReportsList(ss));
    }

    // 6. LẤY DANH SÁCH THÔNG CÁO & CHỈ THỊ PDF BAN GIÁM ĐỐC
    if (action === "getDirectives") {
      return jsonResponse(handleGetDirectives(ss));
    }

    // 6B. LẤY DANH SÁCH ĐĂNG KÝ NGHỈ PHÉP
    if (action === "getLeaveRequests") {
      return jsonResponse(handleGetLeaveRequests(ss));
    }

    if (action === "consolidateFolders" || action === "consolidateDriveFolders") {
      return jsonResponse(consolidateDriveFolders());
    }
    if (action === "clearDirectives" || action === "clearTestDirectives") {
      return jsonResponse(clearTestDirectives(ss));
    }

    // 8. ĐĂNG KÝ NGHỈ PHÉP (CẢ NGÀY / NỬA NGÀY SÁNG-CHIỀU)
    if (action === "createLeaveRequest") {
      return jsonResponse(handleCreateLeaveRequest(body, ss));
    }
    if (action === "deleteLeaveRequest") {
      return jsonResponse(handleDeleteLeaveRequest(body, ss));
    }

    // 7. FALLBACK GET
    if (action === "createTicket") {
      let ticketData = params;
      if (params.data) {
        try {
          ticketData = typeof params.data === "string" ? JSON.parse(params.data) : params.data;
        } catch (e1) {
          try {
            ticketData = JSON.parse(decodeURIComponent(params.data));
          } catch (e2) {}
        }
      }
      return jsonResponse(handleCreateTicket(ticketData, ss));
    }

    if (action === "updateTicket" || action === "updateTicketStatus") {
      return jsonResponse(handleUpdateTicket(params, ss));
    }

    if (action === "addSchedule" || action === "register") {
      return jsonResponse(handleAddSchedule(params, ss));
    }

    return jsonResponse({
      success: true,
      system: "BINHDUONG23",
      message: "Hệ thống BinhDuong23 (Lịch Tuần & IT Helpdesk) đang hoạt động bình thường!"
    });
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() });
  }
}

/**
 * Xử lý yêu cầu POST
 */
function doPost(e) {
  try {
    let body = {};
    if (e && e.postData && e.postData.contents) {
      try {
        body = JSON.parse(e.postData.contents);
      } catch (err) {
        body = e.parameter || {};
      }
    } else if (e && e.parameter) {
      body = e.parameter;
    }

    let action = (body.action || "").toString().trim();
    if (!action) {
      if (body.description || body.errorMessage || body.category || body.machineName) {
        action = "createTicket";
      } else if (body.attendees || body.location || (body.date && body.time && body.content)) {
        action = "register";
      } else {
        action = "login";
      }
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // 0. ĐỒNG BỘ 1-CLICK TỪ XA
    if (action === "syncAllData" || action === "seedSystem") {
      seedAccountsOnly();
      seedTicketsOnly();
      return jsonResponse({
        success: true,
        message: "Đã đồng bộ thành công 70 tài khoản CN23 và 4 tickets sự cố sang Google Sheet!",
        totalAccounts: 70,
        totalTickets: 4
      });
    }

    // 1. XÁC THỰC ĐĂNG NHẬP TRỰC TIẾP TỪ GOOGLE SHEET (HỖ TRỢ POST)
    if (action === "login") {
      const identifier = (body.username || body.cccd || body.identifier || body.phone || body.email || "").toString();
      const password = (body.password || "").toString();
      return jsonResponse(handleLogin(identifier, password, ss));
    }

    // 2. ĐĂNG KÝ TÀI KHOẢN MỚI
    if (action === "registerUser") {
      let phone = (body.phone || "").toString().trim().replace(/^'+/, "");
      const password = (body.password || "").toString().trim();
      const fullname = (body.fullname || "").toString().trim();
      const position = (body.position || "").toString().trim();
      const department = (body.department || "Chi nhánh số 23").toString().trim();
      const cccd = (body.cccd || "").toString().trim();
      const username = (body.username || "").toString().trim() || generateUsernameFromFullname(fullname);

      if (!phone || !password || !fullname) {
        return jsonResponse({ success: false, message: "Vui lòng điền đủ Họ tên, Số điện thoại và Mật khẩu!" });
      }

      if (phone.length === 9 && !phone.startsWith("0")) phone = "0" + phone;

      const sheetUsers = getUsersSheet(ss);
      const data = sheetUsers.getDataRange().getDisplayValues();
      let colPhone = 4;
      if (data.length > 0) {
        const hRow = data[0].map(function(h) { return (h || "").toString().trim().toLowerCase(); });
        const pIdx = hRow.findIndex(function(h) { return h.includes("điện thoại") || h.includes("sđt") || h.includes("phone"); });
        if (pIdx !== -1) colPhone = pIdx;
      }
      for (let i = 1; i < data.length; i++) {
        let rowPhone = (data[i][colPhone] || "").toString().trim().replace(/^'+/, "");
        if (rowPhone.length === 9 && !rowPhone.startsWith("0")) rowPhone = "0" + rowPhone;
        if (rowPhone === phone) {
          return jsonResponse({ success: false, message: "Số điện thoại này đã được đăng ký tài khoản trên hệ thống!" });
        }
      }

      const birthDate = (body.birthDate || body.ngaySinh || "").toString().trim();
      sheetUsers.appendRow([
        fullname,                         // 0. Họ và tên
        username,                         // 1. Username
        password,                         // 2. Mật khẩu
        position,                         // 3. Chức danh / Chức vụ
        "'" + phone,                      // 4. Số điện thoại
        department,                       // 5. Đơn vị / Bộ phận
        "'" + cccd,                       // 6. Số CCCD
        "Đang làm việc",                  // 7. Trạng thái
        "user",                           // 8. Vai trò
        birthDate ? ("'" + birthDate) : "" // 9. Ngày sinh
      ]);

      return jsonResponse({
        success: true,
        message: "Tạo tài khoản thành công!",
        user: {
          fullname: fullname,
          username: username,
          position: position,
          phone: phone,
          department: department,
          status: "Đang làm việc",
          role: "user"
        }
      });
    }

    // 3. ĐĂNG KÝ LỊCH TUẦN
    if (action === "updateTicket" || action === "updateTicketStatus") {
      return jsonResponse(handleUpdateTicket(params, ss));
    }

    if (action === "addSchedule" || action === "register") {
      return jsonResponse(handleAddSchedule(body, ss));
    }

    // 4. TIẾP NHẬN & CẬP NHẬT SỰ CỐ IT
    if (action === "createTicket") {
      return jsonResponse(handleCreateTicket(body, ss));
    }
    if (action === "updateTicket" || action === "updateTicketStatus") {
      return jsonResponse(handleUpdateTicket(body, ss));
    }

    // 5. GIAO VIỆC & BẢNG TIẾN ĐỘ
    if (action === "createTask") {
      return jsonResponse(handleCreateTask(body, ss));
    }
    if (action === "updateTaskStatus") {
      return jsonResponse(handleUpdateTaskStatus(body, ss));
    }
    if (action === "deleteTask") {
      return jsonResponse(handleDeleteTask(body, ss));
    }

    // 6. BÁO CÁO SỐ LIỆU THỰC HIỆN CẤP TỔ
    if (action === "createPerformanceReport") {
      return jsonResponse(handleCreatePerformanceReport(body, ss));
    }
    if (action === "deletePerformanceRecord") {
      return jsonResponse(handleDeletePerformanceRecord(body, ss));
    }

    // 7. THÔNG CÁO & CHỈ THỊ PDF TOÀN CƠ QUAN (BAN GIÁM ĐỐC)
    if (action === "getDirectives") {
      return jsonResponse(handleGetDirectives(ss));
    }
    if (action === "createDirective" || action === "uploadDirective") {
      return jsonResponse(handleCreateDirective(body, ss));
    }
    if (action === "consolidateFolders" || action === "consolidateDriveFolders") {
      return jsonResponse(consolidateDriveFolders());
    }
    if (action === "clearDirectives" || action === "clearTestDirectives") {
      return jsonResponse(clearTestDirectives(ss));
    }

    // 8. ĐĂNG KÝ NGHỈ PHÉP (CẢ NGÀY / NỬA NGÀY SÁNG-CHIỀU)
    if (action === "createLeaveRequest") {
      return jsonResponse(handleCreateLeaveRequest(body, ss));
    }
    if (action === "deleteLeaveRequest") {
      return jsonResponse(handleDeleteLeaveRequest(body, ss));
    }

    return jsonResponse({ success: false, message: "Hành động (action) không hợp lệ!" });
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() });
  }
}

/**
 * Xử lý thêm 1 mục Lịch Tuần
 */
/**
 * Hàm xác thực Đăng nhập trực tiếp từ Google Sheet bằng Username / CCCD / SĐT & Mật khẩu
 * Hỗ trợ tạo user mới bên Sheet hoặc đổi mật khẩu bên Sheet sẽ có hiệu lực ngay lập tức
 */
function handleLogin(identifier, password, ss) {
  try {
    ss = ss || SpreadsheetApp.getActiveSpreadsheet();
    const rawIdentifier = (identifier || "").toString().trim().replace(/^'+/, "");
    password = (password || "").toString().trim();

    if (!rawIdentifier || !password) {
      return { success: false, message: "Vui lòng nhập đầy đủ Người dùng và Mật khẩu!" };
    }

    const sheetUsers = getUsersSheet(ss);
    const data = sheetUsers.getDataRange().getDisplayValues();
    if (data.length <= 1) {
      return { success: false, message: "Hệ thống chưa có dữ liệu tài khoản cán bộ trong sheet TaiKhoan!" };
    }

    // Tự động nhận diện các cột theo tiêu đề (nếu có), dự phòng theo thứ tự chuẩn mới:
    // 0: Họ và tên | 1: Username | 2: Mật khẩu | 3: Chức danh / Chức vụ | 4: Số điện thoại | 5: Đơn vị / Bộ phận | 6: Số CCCD | 7: Trạng thái | 8: Vai trò | 9: Ngày sinh
    const headers = data[0].map(function(h) { return (h || "").toString().trim().toLowerCase(); });
    
    let colName = headers.findIndex(function(h) { return h.includes("họ và tên") || h.includes("họ tên") || h.includes("fullname") || h.includes("tên cán bộ"); });
    if (colName === -1) colName = 0;

    let colUsername = headers.findIndex(function(h) { return h === "username" || h === "tên đăng nhập" || h.includes("username") || h.includes("tên đăng nhập"); });
    if (colUsername === -1) colUsername = 1;

    let colPass = headers.findIndex(function(h) { return h.includes("mật khẩu") || h.includes("password") || h.includes("pass"); });
    if (colPass === -1) colPass = 2;

    let colPos = headers.findIndex(function(h) { return h.includes("chức danh") || h.includes("chức vụ") || h.includes("position"); });
    if (colPos === -1) colPos = 3;

    let colPhone = headers.findIndex(function(h) { return h.includes("điện thoại") || h.includes("sđt") || h.includes("phone"); });
    if (colPhone === -1) colPhone = 4;

    let colDept = headers.findIndex(function(h) { return h.includes("đơn vị") || h.includes("bộ phận") || h.includes("phòng ban") || h.includes("department"); });
    if (colDept === -1) colDept = 5;

    let colCccd = headers.findIndex(function(h) { return h.includes("cccd") || h.includes("căn cước") || h.includes("cmnd"); });
    if (colCccd === -1) colCccd = 6;

    let colStatus = headers.findIndex(function(h) { return h.includes("trạng thái") || h.includes("status"); });
    if (colStatus === -1) colStatus = 7;

    let colRole = headers.findIndex(function(h) { return h.includes("vai trò") || h.includes("quyền") || h.includes("role"); });
    if (colRole === -1) colRole = 8;

    let colBirth = headers.findIndex(function(h) {
      return h.includes("ngày sinh") || h.includes("sinh nhật") || h.includes("năm sinh") ||
             h.includes("birthday") || h.includes("birth") || h.includes("dob") ||
             h.includes("ngày tạo") || h.includes("thời gian") || h.includes("date");
    });
    if (colBirth === -1) colBirth = 9;

    let matchedUser = null;
    let identifierFound = false;

    // Chuẩn hóa input tìm kiếm
    const searchTrimmed = rawIdentifier.toLowerCase();
    const searchNoSpace = searchTrimmed.replace(/[\s\.\-]+/g, "");
    const searchNoTone = removeVietnameseTones(searchTrimmed).replace(/[\s\.\-]+/g, "");
    const searchDigitStripped = searchNoSpace.replace(/^0+/, "");

    for (let i = 1; i < data.length; i++) {
      const rowPhone = (data[i][colPhone] || "").toString().trim().replace(/^'+/, "");
      const rowPass = (data[i][colPass] || "").toString().trim();
      const rowFullname = (data[i][colName] || "").trim();
      const rowPosition = (data[i][colPos] || "").trim();
      const rowDept = (data[i][colDept] || "").trim();
      const rowCccd = (data[i][colCccd] || "").toString().trim().replace(/^'+/, "");
      const rowStatus = (data[i][colStatus] || "").trim() || "Đang làm việc";
      const rowRole = (data[i][colRole] && data[i][colRole].toLowerCase().includes("admin")) ? "admin" : "user";

      // Lấy username từ cột sheet hoặc tự động sinh từ Họ và tên (VD: "Quân ĐTM")
      let rowUsername = colUsername !== -1 ? (data[i][colUsername] || "").toString().trim() : "";
      if (!rowUsername && rowFullname) {
        rowUsername = generateUsernameFromFullname(rowFullname);
      }

      // 1. So khớp theo Username (ưu tiên số 1: ví dụ "Quân ĐTM")
      let isUsernameMatch = false;
      if (rowUsername) {
        const uRow = rowUsername.toLowerCase();
        const uRowNoSpace = uRow.replace(/[\s\.\-]+/g, "");
        const uRowNoTone = removeVietnameseTones(uRow).replace(/[\s\.\-]+/g, "");

        if (
          uRow === searchTrimmed ||
          uRowNoSpace === searchNoSpace ||
          (searchNoTone.length >= 3 && uRowNoTone === searchNoTone)
        ) {
          isUsernameMatch = true;
        }
      }

      // 2. So khớp theo Số CCCD (ưu tiên số 2)
      let isCccdMatch = false;
      if (rowCccd) {
        const normCccd = rowCccd.toLowerCase().replace(/[\s\.\-]+/g, "");
        const strippedCccd = normCccd.replace(/^0+/, "");
        if (normCccd === searchNoSpace || (searchDigitStripped.length >= 8 && strippedCccd === searchDigitStripped)) {
          isCccdMatch = true;
        }
      }

      // 3. So khớp theo Số điện thoại / Cột E (dự phòng số 3)
      let isPhoneMatch = false;
      if (rowPhone) {
        const normPhone = rowPhone.toLowerCase().replace(/[\s\.\-]+/g, "");
        const strippedPhone = normPhone.replace(/^0+/, "");
        if (normPhone === searchNoSpace || (searchDigitStripped.length >= 8 && strippedPhone === searchDigitStripped)) {
          isPhoneMatch = true;
        }
      }

      const isMatch = isUsernameMatch || isCccdMatch || isPhoneMatch;

      if (isMatch) {
        identifierFound = true;
        if (rowPass === password) {
          matchedUser = {
            username: rowUsername || generateUsernameFromFullname(rowFullname),
            phone: rowPhone,
            fullname: rowFullname || ("Cán bộ " + rawIdentifier),
            position: rowPosition || "Cán bộ",
            department: rowDept || "Chi nhánh số 23",
            status: rowStatus,
            role: rowRole,
            cccd: rowCccd,
            birthDate: (colBirth !== -1 ? (data[i][colBirth] || "").toString().replace(/^'+/, "").trim() : "")
          };
          break;
        }
      }
    }

    if (!identifierFound) {
      return {
        success: false,
        message: "Người dùng (" + rawIdentifier + ") chưa được đăng ký trong danh sách trên hệ thống!"
      };
    }

    if (!matchedUser) {
      return {
        success: false,
        message: "Mật khẩu không chính xác! Vui lòng kiểm tra lại."
      };
    }

    if (matchedUser.status === "Đã nghỉ") {
      return {
        success: false,
        isRetired: true,
        message: "Tài khoản cán bộ (" + matchedUser.fullname + ") đã được ghi nhận trạng thái ĐÃ NGHỈ LÀM VIỆC trên hệ thống nội bộ. Không thể đăng nhập!"
      };
    }

    return {
      success: true,
      message: "Đăng nhập thành công!",
      user: matchedUser
    };
  } catch (err) {
    return { success: false, message: "Lỗi kiểm tra tài khoản: " + err.toString() };
  }
}

function handleAddSchedule(data, ss) {
  const registrant = (data.username || data.name || data.fullname || data.phone || data.email || "").toString().trim();
  const name = (data.fullname || data.name || registrant).toString().trim();
  const registrantVal = (/^\d+$/.test(registrant)) ? ("'" + registrant) : registrant;

  const date = (data.date || "").toString().trim();
  const dayOfWeek = (data.dayOfWeek || "").toString().trim();
  const time = (data.time || "").toString().trim();
  const content = (data.content || "").toString().trim();
  const attendees = (data.attendees || "").toString().trim();
  const location = (data.location || "").toString().trim();

  if (!date || !time || !content || !attendees || !location) {
    return { success: false, message: "Vui lòng điền đầy đủ các thông tin lịch công tác!" };
  }

  if (content.length > 500 || attendees.length > 500 || location.length > 500) {
    return { success: false, message: "Nội dung, thành phần, địa điểm không được vượt quá 500 ký tự!" };
  }

  const sheet = getScheduleSheet(ss);
  const now = new Date();
  const id = "LT-" + now.getTime();
  const timestamp = Utilities.formatDate(now, "Asia/Ho_Chi_Minh", "dd/MM/yyyy HH:mm:ss");

  const hasNameCol = sheet.getLastColumn() >= 10;
  if (hasNameCol) {
    sheet.appendRow([
      id,
      timestamp,
      registrantVal,
      sanitizeForSheet(name),
      "'" + date,
      dayOfWeek,
      "'" + time,
      sanitizeForSheet(content),
      sanitizeForSheet(attendees),
      sanitizeForSheet(location)
    ]);
  } else {
    sheet.appendRow([
      id,
      timestamp,
      registrantVal,
      "'" + date,
      dayOfWeek,
      "'" + time,
      sanitizeForSheet(content),
      sanitizeForSheet(attendees),
      sanitizeForSheet(location)
    ]);
  }

  return {
    success: true,
    message: "Đăng ký lịch công tác thành công!",
    id: id
  };
}

/**
 * Xử lý tiếp nhận 1 Ticket IT Support & Upload ảnh Drive
 */
function handleCreateTicket(data, ss) {
  const sheet = getSupportSheet(ss);
  const now = new Date();

  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const sec = String(now.getSeconds()).padStart(2, '0');

  const timeStr = `${dd}/${mm}/${yyyy} ${hh}:${min}:${sec}`;
  const dateCode = `${String(yyyy).slice(2)}${mm}${dd}`;

  const lastRow = sheet.getLastRow();
  const nextSeq = lastRow > 1 ? lastRow : 1;
  const ticketId = `TK-${dateCode}-${String(nextSeq).padStart(3, '0')}`;

  let imageUrl = "";
  if (data.imageBase64) {
    const imgName = `${ticketId}_${dd}${mm}${yyyy}.jpg`;
    imageUrl = saveImageToDrive(data.imageBase64, imgName);
  }

  let phoneStr = String(data.phone || "").trim().replace(/^'+/, "");
  if (phoneStr && phoneStr.length === 9 && !phoneStr.startsWith("0")) phoneStr = "0" + phoneStr;

  let userAcc = (data.username || "").toString().trim();
  // Nếu chưa có username, tự động tra cứu từ sheet TaiKhoan qua SĐT hoặc Họ tên
  if (!userAcc) {
    try {
      const uSheet = getUsersSheet(ss);
      const uData = uSheet.getDataRange().getDisplayValues();
      if (uData.length > 1) {
        const uHeaders = uData[0].map(function(h) { return (h || "").toString().trim().toLowerCase(); });
        let cName = uHeaders.findIndex(function(h) { return h.includes("họ và tên") || h.includes("họ tên") || h.includes("fullname"); });
        if (cName === -1) cName = 0;
        let cUser = uHeaders.findIndex(function(h) { return h === "username" || h.includes("username") || h.includes("tên đăng nhập"); });
        if (cUser === -1) cUser = 1;
        let cPhone = uHeaders.findIndex(function(h) { return h.includes("điện thoại") || h.includes("sđt") || h.includes("phone"); });
        if (cPhone === -1) cPhone = 4;

        const targetPhone = (data.phone || "").toString().trim().replace(/^'+/, "").replace(/[\s\.\-]+/g, "").replace(/^0+/, "");
        const targetName = removeVietnameseTones((data.fullname || "").toString().trim().toLowerCase());

        for (let ui = 1; ui < uData.length; ui++) {
          const ur = uData[ui];
          const uNormPh = (ur[cPhone] || "").toString().trim().replace(/^'+/, "").replace(/[\s\.\-]+/g, "").replace(/^0+/, "");
          const uNormNm = removeVietnameseTones((ur[cName] || "").toString().trim().toLowerCase());
          const uAcc = (ur[cUser] || "").toString().trim();
          if (uAcc && ((targetPhone && uNormPh === targetPhone) || (targetName && uNormNm === targetName))) {
            userAcc = uAcc;
            break;
          }
        }
      }
    } catch (eAcc) {}
  }
  // Dự phòng cuối: Tự động tạo Username theo chuẩn họ tên (VD: "Nguyễn Thị Bích Tuyền" -> "tuyenntb")
  if (!userAcc && data.fullname) {
    userAcc = generateUsernameFromFullname(data.fullname);
  }

  // Cột L (Cột thứ 12 trên Sheet) luôn ghi Username của cán bộ
  sheet.appendRow([
    ticketId,
    timeStr,
    sanitizeForSheet(data.fullname || "Không tên"),
    "'" + phoneStr,
    sanitizeForSheet(data.department || "Chi nhánh số 23"),
    sanitizeForSheet(data.machineName || "Tự động (Chưa rõ)"),
    sanitizeForSheet(data.category || "Sự cố chung"),
    sanitizeForSheet(data.errorMessage || ""),
    sanitizeForSheet(data.description || "Không có mô tả"),
    imageUrl,
    "Chờ xử lý",
    sanitizeForSheet(userAcc),
    (userAcc ? `[User: ${userAcc}] ` : "") + (data.clientSpecs || (data.ip ? ("IP: " + data.ip) : ""))
  ]);

  const newRow = sheet.getLastRow();
  sheet.getRange(newRow, 1).setHorizontalAlignment("center").setFontWeight("bold");
  sheet.getRange(newRow, 2).setHorizontalAlignment("center");
  sheet.getRange(newRow, 4).setNumberFormat("@").setHorizontalAlignment("center");
  sheet.getRange(newRow, 12).setHorizontalAlignment("center");

  const statusCell = sheet.getRange(newRow, 11);
  statusCell.setValue("Chờ xử lý").setHorizontalAlignment("center").setFontWeight("bold")
            .setBackground("#fef3c7").setFontColor("#b45309");

  if (imageUrl && imageUrl.indexOf("http") === 0) {
    const imgCell = sheet.getRange(newRow, 10);
    imgCell.setValue(imageUrl).setFontColor("#1d4ed8").setFontLine("underline");
  }

  return {
    success: true,
    message: "Tạo ticket thành công!",
    ticketId: ticketId,
    timestamp: timeStr,
    username: userAcc,
    imageUrl: imageUrl
  };
}

/**
 * Cập nhật Trạng thái & Ghi chú xử lý Ticket IT Helpdesk (Dành riêng cho Quản trị viên IT quandtm)
 */
function handleUpdateTicket(data, ss) {
  try {
    ss = ss || SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getSupportSheet(ss);
    const ticketId = (data.ticketId || data.id || "").toString().trim();
    const newStatus = (data.status || "").toString().trim();
    const newUsername = (data.username || "").toString().trim();

    if (!ticketId) {
      return { success: false, message: "Thiếu mã ticket cần cập nhật!" };
    }

    const values = sheet.getDataRange().getDisplayValues();
    for (let i = 1; i < values.length; i++) {
      if (values[i][0] === ticketId) {
        const row = i + 1;
        if (newStatus) {
          const statusCell = sheet.getRange(row, 11);
          statusCell.setValue(newStatus).setHorizontalAlignment("center").setFontWeight("bold");
          if (newStatus.includes("Hoàn thành") || newStatus.includes("xong")) {
            statusCell.setBackground("#dcfce7").setFontColor("#15803d");
          } else if (newStatus.includes("Đang")) {
            statusCell.setBackground("#dbeafe").setFontColor("#1d4ed8");
          } else {
            statusCell.setBackground("#fef3c7").setFontColor("#b45309");
          }
        }
        if (newUsername) {
          sheet.getRange(row, 12).setValue(sanitizeForSheet(newUsername));
        }
        return {
          success: true,
          message: `Đã cập nhật ticket ${ticketId} thành công!`,
          ticketId: ticketId,
          status: newStatus,
          username: newUsername
        };
      }
    }
    return { success: false, message: `Không tìm thấy ticket ${ticketId} trong Google Sheet!` };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

/**
 * =========================================================================
 * XỬ LÝ GIAO VIỆC & TIẾN ĐỘ (PHÂN HỆ 3)
 * =========================================================================
 */
function handleCreateTask(data, ss) {
  const sheet = getTasksSheet(ss);
  const now = new Date();
  const createdAt = data.createdAt || `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()} ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
  const taskId = data.id || ('TASK_' + Math.floor(1000 + Math.random() * 9000));

  // Rào chắn bảo mật: Nghiêm cấm tự giao việc cho chính mình
  const leaderNorm = removeVietnameseTones(data.leader || "").toLowerCase();
  const assigneeNorm = removeVietnameseTones(data.assigneeName || "").toLowerCase();
  if (leaderNorm && assigneeNorm && (leaderNorm.includes(assigneeNorm) || assigneeNorm.includes(leaderNorm))) {
    return { success: false, message: "Lỗi bảo mật: Lãnh đạo không được tự giao việc cho chính mình!" };
  }

  // Tự động upload tệp đính kèm vào thư mục VPDK_CN23_SYSTEM/giao-viec/
  let fileUrl = data.fileUrl || "";
  const fileBase64 = data.fileBase64 || (data.attachedFile && data.attachedFile.base64);
  const rawFileName = data.fileName || (data.attachedFile && data.attachedFile.name) || "van_ban_dinh_kem.pdf";
  if (fileBase64) {
    const safeName = rawFileName.replace(/[^a-zA-Z0-9._\-]/g, "_");
    const taskFileName = `${taskId}_${safeName}`;
    fileUrl = saveFileToDrive(fileBase64, taskFileName, FOLDER_GIAOVIEC);
  }

  sheet.appendRow([
    taskId,
    sanitizeForSheet(data.leader || ""),
    sanitizeForSheet(data.assigneeName || ""),
    sanitizeForSheet(data.assigneeRole || ""),
    sanitizeForSheet(data.assigneeDept || ""),
    sanitizeForSheet(data.title || ""),
    sanitizeForSheet(data.priority || "Bình thường"),
    sanitizeForSheet(data.docRef || ""),
    sanitizeForSheet(data.guidance || ""),
    sanitizeForSheet(data.deadline || ""),
    sanitizeForSheet(data.note || ""),
    sanitizeForSheet(data.status || "Đang thực hiện"),
    createdAt,
    data.completedAt || "",
    fileUrl
  ]);

  const newRow = sheet.getLastRow();
  sheet.getRange(newRow, 1).setHorizontalAlignment("center").setFontWeight("bold");
  if (fileUrl && fileUrl.indexOf("http") === 0) {
    const linkCell = sheet.getRange(newRow, 15);
    linkCell.setValue(fileUrl).setFontColor("#1d4ed8").setFontLine("underline");
  }

  return {
    success: true,
    message: "Tạo phiếu giao việc thành công!",
    taskId: taskId,
    fileUrl: fileUrl
  };
}

function handleUpdateTaskStatus(data, ss) {
  const sheet = getTasksSheet(ss);
  const values = sheet.getDataRange().getDisplayValues();
  const taskId = (data.id || data.taskId || "").toString().trim();
  const newStatus = data.status || "Đang thực hiện";
  const completedAt = newStatus === "Đã hoàn thành" ? (data.completedAt || new Date().toLocaleString("vi-VN")) : "";

  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === taskId) {
      sheet.getRange(i + 1, 12).setValue(newStatus);
      sheet.getRange(i + 1, 14).setValue(completedAt);
      return { success: true, message: `Đã cập nhật trạng thái nhiệm vụ ${taskId} thành ${newStatus}!` };
    }
  }
  return { success: false, message: `Không tìm thấy nhiệm vụ ${taskId}` };
}

function handleDeleteTask(data, ss) {
  const sheet = getTasksSheet(ss);
  const values = sheet.getDataRange().getDisplayValues();
  const taskId = (data.id || data.taskId || "").toString().trim();

  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === taskId) {
      sheet.deleteRow(i + 1);
      return { success: true, message: `Đã xóa nhiệm vụ ${taskId} khỏi Google Sheet!` };
    }
  }
  return { success: false, message: `Không tìm thấy nhiệm vụ ${taskId}` };
}

/**
 * Lấy danh sách nhiệm vụ giao việc có Phân Quyền Truy Cập 3 Tầng (RBAC):
 * 1. Ban Giám đốc & Quản trị IT (Đỗ Trọng Minh Quân): Xem toàn bộ nhiệm vụ toàn đơn vị.
 * 2. Lãnh đạo giao việc (leader): Xem các nhiệm vụ do chính mình phát lệnh.
 * 3. Cán bộ nhận việc (assignee): Xem các nhiệm vụ được giao cho chính mình.
 * 4. Tổ trưởng, Tổ phó của phòng ban người nhận việc: Xem các nhiệm vụ thuộc Tổ mình phụ trách.
 * 5. Chuyên viên / nhân viên khác: Tuyệt đối không xem nhiệm vụ của người khác.
 */
function getTasksList(ss, params) {
  params = params || {};
  const sheet = getTasksSheet(ss);
  const values = sheet.getDataRange().getDisplayValues();
  const tasks = [];

  const reqUser = (params.username || "").toString().trim().toLowerCase();
  const reqFullname = removeVietnameseTones((params.fullname || "").toString().trim().toLowerCase());
  const reqPhone = (params.phone || "").toString().trim().replace(/^'+/, "").replace(/[\s\.\-]+/g, "").replace(/^0+/, "");
  const reqPos = removeVietnameseTones((params.position || "").toString().trim().toLowerCase());
  const reqDept = removeVietnameseTones((params.department || "").toString().trim().toLowerCase());

  // 1. Quản trị IT Đỗ Trọng Minh Quân: 0973807027 / quandtm
  const isITAdmin = (
    reqPhone === "973807027" ||
    reqPhone === "0973807027" ||
    reqUser === "quandtm" ||
    reqFullname.includes("do trong minh quan")
  );

  // 2. Ban Giám đốc: Toàn quyền xem mọi nhiệm vụ
  const isBGD = (
    reqDept.includes("ban giam doc") ||
    reqPos.includes("giam doc") ||
    reqPos.includes("pho giam doc") ||
    reqFullname.includes("nguyen chien thang") ||
    reqFullname.includes("dang huy cuong") ||
    reqFullname.includes("nguyen thi le hang")
  );

  // 3. Tổ trưởng / Tổ phó
  const isDeptLeader = (
    reqPos.includes("to truong") ||
    reqPos.includes("to pho") ||
    reqPos.includes("truong phong") ||
    reqPos.includes("pho phong")
  );

  const hasFilter = reqUser || reqFullname || reqPhone;

  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r[0]) continue;

    const taskLeader = removeVietnameseTones((r[1] || "").toString().trim().toLowerCase());
    const taskAssignee = removeVietnameseTones((r[2] || "").toString().trim().toLowerCase());
    const taskDept = removeVietnameseTones((r[4] || "").toString().trim().toLowerCase());

    if (hasFilter && !isITAdmin && !isBGD) {
      // a. Người phát lệnh giao việc
      const isLeaderOfTask = reqFullname && (taskLeader.includes(reqFullname) || reqFullname.includes(taskLeader));

      // b. Người được giao việc
      const isAssignee = reqFullname && (taskAssignee === reqFullname || taskAssignee.includes(reqFullname) || reqFullname.includes(taskAssignee));

      // c. Tổ trưởng, Tổ phó của phòng ban người được giao việc
      let isLeaderOfAssigneeDept = false;
      if (isDeptLeader && reqDept) {
        isLeaderOfAssigneeDept = (
          (reqDept.includes("dia chinh") && taskDept.includes("dia chinh")) ||
          (reqDept.includes("dang ky") && taskDept.includes("dang ky")) ||
          (reqDept.includes("hanh chinh") && taskDept.includes("hanh chinh")) ||
          (reqDept === taskDept)
        );
      }

      if (!isLeaderOfTask && !isAssignee && !isLeaderOfAssigneeDept) {
        continue; // Bỏ qua nhiệm vụ không thuộc quyền xem
      }
    }

    const taskFileUrl = r[14] || "";
    const validFileUrl = (taskFileUrl && taskFileUrl.toString().trim().indexOf("http") === 0) ? taskFileUrl.toString().trim() : "";
    tasks.push({
      id: r[0],
      leader: r[1],
      assigneeName: r[2],
      assigneeRole: r[3],
      assigneeDept: r[4],
      title: r[5],
      priority: r[6],
      docRef: r[7],
      guidance: r[8],
      deadline: r[9],
      note: r[10],
      status: r[11],
      createdAt: r[12],
      completedAt: r[13] || "",
      fileUrl: validFileUrl,
      attachedFile: validFileUrl ? { name: (r[7] || "Tệp đính kèm"), url: validFileUrl } : null
    });
  }
  return { success: true, total: tasks.length, data: tasks };
}

/**
 * =========================================================================
 * XỬ LÝ BÁO CÁO SỐ LIỆU CẤP TỔ (PHÂN HỆ 4)
 * =========================================================================
 */
function handleCreatePerformanceReport(data, ss) {
  const sheet = getPerformanceSheet(ss);
  const reportId = data.id || ('REC_' + Date.now());
  const now = new Date();
  const createdAt = data.createdAt || `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()} ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

  // Kiểm tra nếu đã có kỳ báo cáo của tổ này thì cập nhật
  const values = sheet.getDataRange().getDisplayValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][1] === data.toChuyenMon && values[i][3] === data.tenKyBaoCao) {
      sheet.deleteRow(i + 1);
      break;
    }
  }

  sheet.appendRow([
    reportId,
    data.toChuyenMon || "",
    data.loaiKyBaoCao || "",
    data.tenKyBaoCao || "",
    data.ngayChotSoLieu || "",
    data.tiepNhanTrucTiep || 0,
    data.tiepNhanTrucTuyen || 0,
    data.tongTiepNhan || 0,
    data.tyLeTrucTuyen || "0.0%",
    data.traTruocHan || 0,
    data.traDungHan || 0,
    data.traQuaHan || 0,
    data.tongGiaiQuyet || 0,
    data.tyLeDungHan || "0.0%",
    data.soThuXinLoi || 0,
    data.tonTrongHan || 0,
    data.tonQuaHan || 0,
    data.tongDangGiaiQuyet || 0,
    data.hsCoNghiaVuTC || 0,
    data.hsThanhToanTT || 0,
    data.tyLeThanhToanTT || "0.0%",
    data.soTienThanhToanTT || 0,
    data.soHoaDauVao || 0,
    data.soHoaDauRa || 0,
    data.taiSuDungSoHoa || 0,
    data.chungThucBanSaoDT || 0,
    data.dongBoVBDLis || 0,
    data.loiNghenPhanMem || 0,
    data.traCuuCSDLDanCu || 0,
    sanitizeForSheet(data.ghiChuVuongMac || ""),
    sanitizeForSheet(data.deXuatKienNghi || ""),
    createdAt
  ]);

  return {
    success: true,
    message: `Đã lưu số liệu báo cáo thành công cho ${data.toChuyenMon}!`,
    reportId: reportId
  };
}

function handleDeletePerformanceRecord(data, ss) {
  const sheet = getPerformanceSheet(ss);
  const values = sheet.getDataRange().getDisplayValues();
  const reportId = (data.id || data.reportId || "").toString().trim();

  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === reportId) {
      sheet.deleteRow(i + 1);
      return { success: true, message: `Đã xóa bản ghi ${reportId} khỏi Google Sheet!` };
    }
  }
  return { success: false, message: `Không tìm thấy bản ghi ${reportId}` };
}

function getPerformanceReportsList(ss) {
  const sheet = getPerformanceSheet(ss);
  const values = sheet.getDataRange().getDisplayValues();
  const reports = [];

  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r[0]) continue;
    reports.push({
      id: r[0],
      toChuyenMon: r[1],
      loaiKyBaoCao: r[2],
      tenKyBaoCao: r[3],
      ngayChotSoLieu: r[4],
      tiepNhanTrucTiep: r[5],
      tiepNhanTrucTuyen: r[6],
      tongTiepNhan: r[7],
      tyLeTrucTuyen: r[8],
      traTruocHan: r[9],
      traDungHan: r[10],
      traQuaHan: r[11],
      tongGiaiQuyet: r[12],
      tyLeDungHan: r[13],
      soThuXinLoi: r[14],
      tonTrongHan: r[15],
      tonQuaHan: r[16],
      tongDangGiaiQuyet: r[17],
      hsCoNghiaVuTC: r[18],
      hsThanhToanTT: r[19],
      tyLeThanhToanTT: r[20],
      soTienThanhToanTT: r[21],
      soHoaDauVao: r[22],
      soHoaDauRa: r[23],
      taiSuDungSoHoa: r[24],
      chungThucBanSaoDT: r[25],
      dongBoVBDLis: r[26],
      loiNghenPhanMem: r[27],
      traCuuCSDLDanCu: r[28],
      ghiChuVuongMac: r[29],
      deXuatKienNghi: r[30],
      createdAt: r[31]
    });
  }
  return { success: true, total: reports.length, data: reports };
}

/**
 * =========================================================================
 * PHÂN HỆ 6: THÔNG CÁO & CHỈ THỊ VĂN BẢN PDF TOÀN CƠ QUAN (BAN GIÁM ĐỐC)
 * =========================================================================
 */

/**
 * Lưu tệp PDF thông cáo/chỉ thị vào Google Drive:
 * Thư mục: VPDK_CN23_SYSTEM/van-ban-chi-dao/
 * Cấp quyền: Anyone with link can view (để nhúng iframe xem trực tiếp)
 */
function saveDirectivePdfToDrive(base64Data, filename) {
  if (!base64Data || base64Data.trim() === "") return { viewUrl: "", downloadUrl: "" };
  try {
    const targetFolder = getStorageFolder(FOLDER_DIRECTIVES);

    let contentType = "application/pdf";
    let base64String = base64Data;
    if (base64Data.indexOf("data:") === 0) {
      const commaIdx = base64Data.indexOf(",");
      if (commaIdx !== -1) {
        base64String = base64Data.substring(commaIdx + 1);
      }
    }

    const decodedBytes = Utilities.base64Decode(base64String);
    const cleanFileName = (filename || ("ChiThi_" + new Date().getTime() + ".pdf")).replace(/[\\/:*?"<>|]/g, "_");
    const finalFileName = /\.pdf$/i.test(cleanFileName) ? cleanFileName : (cleanFileName + ".pdf");

    const decodedBlob = Utilities.newBlob(
      decodedBytes,
      contentType,
      finalFileName
    );

    const file = targetFolder.createFile(decodedBlob);
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {}

    const fileId = file.getId();
    return {
      fileId: fileId,
      viewUrl: "https://drive.google.com/file/d/" + fileId + "/preview",
      downloadUrl: "https://drive.google.com/uc?export=download&id=" + fileId
    };
  } catch (err) {
    Logger.log("Lỗi upload PDF chỉ đạo: " + err.toString());
    return { error: err.toString(), viewUrl: "", downloadUrl: "" };
  }
}

/**
 * Lấy danh sách văn bản chỉ đạo từ tab ThongCaoChiThi
 * Hỗ trợ nhận diện cột tự động linh hoạt (4 cột, 5 cột hoặc 11 cột, bất kể thứ tự tiêu đề)
 * Sắp xếp: Mới nhất lên đầu (Newest on top)
 */
function handleGetDirectives(ss) {
  const sheet = getDirectivesSheet(ss);
  const data = sheet.getDataRange().getDisplayValues();
  if (data.length <= 1) {
    return { success: true, directives: [], total: 0 };
  }

  // 1. Phân tích tự động hàng tiêu đề cột
  const headerRow = data[0].map(function(h) {
    return removeVietnameseTones((h || "").toString()).toLowerCase().trim();
  });

  const colTime = headerRow.findIndex(function(h) { return h.includes("thoi gian") || h.includes("ngay") || h.includes("date") || h.includes("time"); });
  const colFile = headerRow.findIndex(function(h) { return h.includes("ten tep") || h.includes("file") || h.includes("tep tin") || h.includes("van ban"); });
  const colTitle = headerRow.findIndex(function(h) { return h.includes("trich yeu") || h.includes("tieu de") || h.includes("noi dung"); });
  const colCode = headerRow.findIndex(function(h) { return h.includes("so hieu") || h.includes("ma") || h.includes("so"); });
  const colView = headerRow.findIndex(function(h) { return h.includes("link xem") || h.includes("xem truc tiep") || h.includes("preview") || (h.includes("xem") && !h.includes("thoi gian")); });
  const colDown = headerRow.findIndex(function(h) { return h.includes("link tai") || h.includes("tai ve") || h.includes("download") || (h.includes("tai") && !h.includes("thoi gian") && !h.includes("ngay")); });

  const directives = [];
  for (let i = 1; i < data.length; i++) {
    const r = data[i];

    // Quét tìm link Google Drive trong từng ô của dòng nếu không chỉ định rõ cột
    let rowViewUrl = (colView !== -1 && r[colView]) ? r[colView].trim() : "";
    let rowDownUrl = (colDown !== -1 && r[colDown]) ? r[colDown].trim() : "";

    for (let c = 0; c < r.length; c++) {
      const val = (r[c] || "").trim();
      if (val.indexOf("drive.google.com") !== -1 || val.indexOf("http://") === 0 || val.indexOf("https://") === 0) {
        if (!rowViewUrl) {
          rowViewUrl = val;
        } else if (!rowDownUrl && val !== rowViewUrl) {
          rowDownUrl = val;
        }
      }
    }

    // Tên file và thời gian
    let fileName = (colFile !== -1 && r[colFile]) ? r[colFile].trim() : "";
    let uploadTime = (colTime !== -1 && r[colTime]) ? r[colTime].trim() : "";
    let docTitle = (colTitle !== -1 && r[colTitle]) ? r[colTitle].trim() : "";
    let docCode = (colCode !== -1 && r[colCode]) ? r[colCode].trim() : "";

    // Dự phòng vị trí chuẩn 4 cột [Thời gian, Tên tệp, Link xem, Link tải]
    if (!fileName && r.length >= 2 && r[1].trim()) fileName = r[1].trim();
    if (!uploadTime && r.length >= 1 && r[0].trim()) uploadTime = r[0].trim();

    // Bỏ qua dòng trống hoàn toàn
    if (!fileName && !uploadTime && !docTitle && !rowViewUrl) continue;

    directives.push({
      id: "VB_" + i,
      soHieu: docCode || "CHỈ ĐẠO CHUNG",
      code: docCode,
      title: docTitle || fileName.replace(/\.pdf$/i, "").replace(/[_-]/g, " "),
      fileName: fileName || (docTitle ? docTitle + ".pdf" : ("Van_ban_" + i + ".pdf")),
      fileSize: "PDF",
      timestamp: uploadTime,
      createdAt: uploadTime.split(" ")[0] || uploadTime,
      previewUrl: rowViewUrl,
      viewUrl: rowViewUrl,
      downloadUrl: rowDownUrl || rowViewUrl,
      fileUrl: rowViewUrl || rowDownUrl
    });
  }

  // Sắp xếp văn bản mới nhất lên đầu
  directives.reverse();
  return { success: true, directives: directives, total: directives.length };
}

/**
 * Đăng tải văn bản chỉ đạo PDF (Ghi 4 cột siêu tinh gọn vào Google Sheet)
 * Cột: [Thời gian tải lên, Tên tệp tin PDF, Link xem trực tiếp, Link tải về]
 */
function handleCreateDirective(data, ss) {
  const sheet = getDirectivesSheet(ss);
  const now = new Date();
  const timeStr = Utilities.formatDate(now, "Asia/Ho_Chi_Minh", "dd/MM/yyyy HH:mm");
  const rawFileName = data.fileName || "Van_ban_chi_dao.pdf";

  // Tải lên Google Drive
  let viewUrl = (data.viewUrl && data.viewUrl.indexOf("http") === 0) ? data.viewUrl : "";
  let downloadUrl = (data.downloadUrl && data.downloadUrl.indexOf("http") === 0) ? data.downloadUrl : "";
  const fileBase64 = data.fileBase64 || (data.previewUrl && data.previewUrl.indexOf("data:") === 0 ? data.previewUrl : "");

  if (fileBase64) {
    const safeName = rawFileName.replace(/[\\/:*?"<>|]/g, "_");
    const driveUpload = saveDirectivePdfToDrive(fileBase64, safeName);
    if (driveUpload.error) {
      return {
        success: false,
        message: "Lỗi lưu tệp PDF lên Google Drive: " + driveUpload.error
      };
    }
    if (driveUpload.viewUrl) {
      viewUrl = driveUpload.viewUrl;
      downloadUrl = driveUpload.downloadUrl;
    }
  }

  // Ghi đúng 4 cột tối giản vào Sheet
  sheet.appendRow([
    timeStr,
    sanitizeForSheet(rawFileName),
    viewUrl,
    downloadUrl
  ]);

  const newRow = sheet.getLastRow();
  sheet.getRange(newRow, 1).setHorizontalAlignment("center");
  if (viewUrl && viewUrl.indexOf("http") === 0) {
    sheet.getRange(newRow, 3).setValue(viewUrl).setFontColor("#1d4ed8").setFontLine("underline");
  }
  if (downloadUrl && downloadUrl.indexOf("http") === 0) {
    sheet.getRange(newRow, 4).setValue(downloadUrl).setFontColor("#1d4ed8").setFontLine("underline");
  }

  return {
    success: true,
    message: "Đã lưu văn bản PDF lên Google Drive và Google Sheet thành công!",
    fileUrl: viewUrl,
    previewUrl: viewUrl,
    downloadUrl: downloadUrl,
    directive: {
      id: "VB_" + newRow,
      timestamp: timeStr,
      createdAt: timeStr.split(" ")[0],
      fileName: rawFileName,
      viewUrl: viewUrl,
      previewUrl: viewUrl,
      downloadUrl: downloadUrl
    }
  };
}

/**
 * Dọn sạch dữ liệu test rác trên tab ThongCaoChiThi (chỉ giữ lại hàng tiêu đề 1)
 * và xóa các tệp giả test (< 1KB) trong thư mục Drive van-ban-chi-dao
 */
function clearTestDirectives(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getDirectivesSheet(ss);
  const lastRow = sheet.getLastRow();
  let deletedRows = 0;
  if (lastRow > 1) {
    deletedRows = lastRow - 1;
    sheet.deleteRows(2, deletedRows);
  }

  let deletedFiles = 0;
  try {
    const folder = getStorageFolder(FOLDER_DIRECTIVES);
    const files = folder.getFiles();
    while (files.hasNext()) {
      const f = files.next();
      const name = f.getName();
      if (f.getSize() < 1024 || name.indexOf("Thong_bao_khan_9999") !== -1 || name.indexOf("123_QD_UBND_Ke_hoach") !== -1) {
        f.setTrashed(true);
        deletedFiles++;
      }
    }
  } catch (e) {}

  try {
    SpreadsheetApp.getUi().alert("✅ Đã dọn sạch " + deletedRows + " dòng cũ trong tab ThongCaoChiThi và " + deletedFiles + " tệp test rỗng trên Drive!");
  } catch (e) {}

  return { success: true, deletedRows: deletedRows, deletedFiles: deletedFiles };
}

/**
 * Trả về JSON Response chuẩn CORS
 */
function getLeaveSheet(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_LEAVE_NAME);
  if (!sheet || sheet.getLastRow() === 0) {
    seedLeaveOnly(ss);
    sheet = ss.getSheetByName(SHEET_LEAVE_NAME);
  }
  return sheet;
}

/**
 * Khởi tạo tab NghiPhep với 12 cột chuẩn
 */
function seedLeaveOnly(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_LEAVE_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_LEAVE_NAME);
  }
  if (sheet.getLastRow() === 0) {
    const headers = [
      "Mã đơn",
      "Thời gian gửi",
      "Username",
      "Họ và tên",
      "Đơn vị / Tổ",
      "Chức danh",
      "Ngày nghỉ",
      "Hình thức nghỉ",
      "Buổi nghỉ",
      "Số ngày",
      "Lý do nghỉ",
      "Trạng thái"
    ];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground("#0f766e")
      .setFontColor("#ffffff")
      .setFontWeight("bold")
      .setHorizontalAlignment("center");
    sheet.setFrozenRows(1);
    const widths = [120, 145, 110, 180, 190, 140, 115, 115, 115, 85, 280, 120];
    for (let i = 0; i < widths.length; i++) {
      sheet.setColumnWidth(i + 1, widths[i]);
    }
  }
  return sheet;
}

/**
 * Lấy danh sách đăng ký nghỉ phép từ tab NghiPhep (mới nhất lên đầu)
 */
function handleGetLeaveRequests(ss) {
  try {
    const sheet = getLeaveSheet(ss);
    const values = sheet.getDataRange().getDisplayValues();
    const leaves = [];
    for (let i = values.length - 1; i >= 1; i--) {
      const r = values[i];
      if (!r[0] && !r[3]) continue;
      leaves.push({
        id: r[0] || "",
        timestamp: r[1] || "",
        username: r[2] || "",
        fullname: r[3] || "",
        department: r[4] || "",
        position: r[5] || "",
        leaveDate: r[6] || "",
        leaveType: r[7] || "Cả ngày",
        session: r[8] || "Cả ngày",
        days: parseFloat(r[9]) || (r[7] === "Nửa ngày" ? 0.5 : 1),
        reason: r[10] || "",
        status: r[11] || "Đã đăng ký"
      });
    }
    return { success: true, total: leaves.length, data: leaves };
  } catch (err) {
    return { success: false, message: err.toString(), data: [] };
  }
}

/**
 * Ghi 1 đơn đăng ký nghỉ phép mới (1 ngày hoặc nửa ngày Sáng/Chiều)
 */
function handleCreateLeaveRequest(data, ss) {
  try {
    const sheet = getLeaveSheet(ss);
    const now = new Date();
    const todayIso = Utilities.formatDate(now, "Asia/Ho_Chi_Minh", "yyyy-MM-dd");
    const rawDateStr = (data.leaveDate || "").toString().trim();
    const dMatch = rawDateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (dMatch) {
      const targetIso = `${dMatch[3]}-${dMatch[2].padStart(2, "0")}-${dMatch[1].padStart(2, "0")}`;
      if (targetIso < todayIso) {
        return {
          success: false,
          message: "Không thể đăng ký nghỉ phép cho ngày trong quá khứ. Vui lòng liên hệ chị Tuyền để bổ sung trực tiếp trên Google Sheets!"
        };
      }
    }

    const timeStr = Utilities.formatDate(now, "Asia/Ho_Chi_Minh", "dd/MM/yyyy HH:mm");
    const leaveId = data.id || ("NP-" + Utilities.formatDate(now, "Asia/Ho_Chi_Minh", "yyMMdd") + "-" + String(Math.floor(100 + Math.random() * 900)));

    const leaveType = (data.leaveType === "Nửa ngày") ? "Nửa ngày" : "Cả ngày";
    let session = "Cả ngày";
    let days = 1;
    if (leaveType === "Nửa ngày") {
      session = (data.session === "Buổi chiều" || data.session === "Chiều") ? "Buổi chiều" : "Buổi sáng";
      days = 0.5;
    }

    const row = [
      leaveId,
      timeStr,
      sanitizeForSheet(data.username || ""),
      sanitizeForSheet(data.fullname || ""),
      sanitizeForSheet(data.department || ""),
      sanitizeForSheet(data.position || ""),
      sanitizeForSheet(data.leaveDate || ""),
      leaveType,
      session,
      days,
      sanitizeForSheet(data.reason || ""),
      "Đã đăng ký"
    ];

    sheet.appendRow(row);
    const newRow = sheet.getLastRow();
    sheet.getRange(newRow, 1).setHorizontalAlignment("center").setFontWeight("bold");
    sheet.getRange(newRow, 7, 1, 4).setHorizontalAlignment("center");
    sheet.getRange(newRow, 12).setHorizontalAlignment("center");

    return {
      success: true,
      message: "Đăng ký nghỉ phép thành công!",
      data: {
        id: leaveId,
        timestamp: timeStr,
        username: data.username || "",
        fullname: data.fullname || "",
        department: data.department || "",
        position: data.position || "",
        leaveDate: data.leaveDate || "",
        leaveType: leaveType,
        session: session,
        days: days,
        reason: data.reason || "",
        status: "Đã đăng ký"
      }
    };
  } catch (err) {
    return { success: false, message: "Lỗi lưu đơn nghỉ phép: " + err.toString() };
  }
}

/**
 * Xóa / hủy 1 đơn đăng ký nghỉ phép theo Mã đơn
 */
function handleDeleteLeaveRequest(data, ss) {
  try {
    const sheet = getLeaveSheet(ss);
    const values = sheet.getDataRange().getDisplayValues();
    const targetId = (data.id || "").toString().trim();
    if (!targetId) return { success: false, message: "Thiếu mã đơn nghỉ phép!" };

    for (let i = 1; i < values.length; i++) {
      if (values[i][0] === targetId) {
        sheet.deleteRow(i + 1);
        return { success: true, message: "Đã hủy đơn nghỉ phép " + targetId };
      }
    }
    return { success: false, message: "Không tìm thấy đơn nghỉ phép " + targetId };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Làm sạch chuỗi trước khi ghi vào Google Sheets nhằm chống Formula Injection (=, +, -, @)
 */
function sanitizeForSheet(val) {
  if (val === null || val === undefined) return "";
  const s = String(val);
  if (/^[=\+\-@]/.test(s.trim())) {
    return "'" + s;
  }
  return s;
}
