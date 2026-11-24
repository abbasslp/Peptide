/**
 * Google Apps Script — paste into a new Apps Script project bound to your Sheet
 * (or standalone), then Deploy → New deployment → Web app:
 *   Execute as: Me
 *   Who has access: Anyone
 * Copy the Web app URL into GOOGLE_SHEETS_WEBHOOK_URL in .env.local
 *
 * Sheet columns (row 1 headers):
 *   Timestamp | Email | Source | Page | UserAgent
 */

var SHEET_NAME = "Leads";

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var email = String(data.email || "")
      .trim()
      .toLowerCase();
    if (!email || email.indexOf("@") < 1) {
      return json_({ ok: false, error: "invalid email" }, 400);
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(["Timestamp", "Email", "Source", "Page", "UserAgent"]);
    }

    sheet.appendRow([
      data.receivedAt || new Date().toISOString(),
      email,
      data.source || "",
      data.page || "",
      data.userAgent || "",
    ]);

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) }, 500);
  }
}

function doGet() {
  return json_({ ok: true, service: "drs-leads" });
}

function json_(obj, status) {
  var out = ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
  // Apps Script web apps don't set HTTP status easily on older runtimes;
  // status arg kept for clarity when reading logs.
  return out;
}
