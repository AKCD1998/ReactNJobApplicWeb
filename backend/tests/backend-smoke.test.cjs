const assert = require("node:assert/strict");
const { createHash, createHmac, randomUUID, scryptSync } = require("node:crypto");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const { once } = require("node:events");
const express = require("express");
const { createJobs005 } = require("../jobs005");
const { readConfig } = require("../jobs005/config");
const { createPool } = require("../jobs005/store");
const { makeChannels, SHEET_HEADERS } = require("../jobs005/channels");
const { POSITIONS } = require("../jobs005/validation");
const { scryptOptions } = require("../jobs005/manager");
const { applicationSheet } = require("../jobs005/manager-forms");
const sharp = require("sharp");

const prefix = "/api/reactnjob/005";
const base = "http://127.0.0.1:3003";
const root = new URL("/ReactNJobApplicWeb/", base).href;
const userId = "U" + "a".repeat(32);
const groupId = "C" + "b".repeat(32);
const unknownId = "U" + "c".repeat(32);
const operator = "staging-hr";
const key = "testing-only-key-for-staging-admin";
const stagingKey = "testing-only-key-for-staging-forms";
const stagingHeaders = { "X-Jobs005-Staging-Key": stagingKey };
const managerPassword = "local-manager-fixture-password-005";
const fixtureAccount = (name, canViewCv, salt) => ({
  name, canViewCv, passwordHash: salt + ":" +
    scryptSync(managerPassword, Buffer.from(salt, "hex"), 64, scryptOptions).toString("hex"),
});
const admin = { Authorization: `Bearer ${operator}.${key}` };
const candidate = {
  branch: "005", email: "candidate@example.invalid", fullName: "ผู้สมัครสมมติ 005", sex: "หญิง",
  age: "28", phone: "000-000-0000", educationLevel: "ปริญญาตรี", instituteName: "มหาวิทยาลัยสมมติ",
  heightCm: "160", weightKg: "70",
  major: "การจัดการ", positionApplied: POSITIONS.sales, salesBranchPreference: "005",
  availableStartDateSales: "2027-01-15", referralSourceSales: "Facebook page",
  salesQualificationConsent: "รับทราบและยินยอม",
};
const experience = "2017–2019  7-Eleven\n2020–2023  CJ More";
const pdf = (() => {
  const parts = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R >>",
    "<< /Length 2 >>\nstream\nq\nendstream",
  ];
  let out = "%PDF-1.4\n";
  const offsets = parts.map((part, i) => {
    const start = out.length;
    out += `${i + 1} 0 obj\n${part}\nendobj\n`;
    return String(start).padStart(10, "0") + " 00000 n \n";
  });
  const index = out.length;
  return Buffer.from(out + `xref\n0 5\n0000000000 65535 f \n${offsets.join("")}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${index}\n%%EOF\n`);
})();

function setupMocks(config) {
  const state = {
    rows: new Map([["'Inbox 005'!A1:F1", SHEET_HEADERS]]), acceptedKeys: new Set(),
    line: [], lineAttempts: [], gmail: [], sheetWrites: 0,
    loseLine: false, loseSheet: false, loseGmail: false, gmailDown: false,
  };
  const mockFetch = async (url, options) => {
    const u = new URL(url);
    if (u.hostname === "api.line.me") {
      assert.equal(u.pathname, "/v2/bot/message/push");
      const retryKey = options.headers["X-Line-Retry-Key"];
      state.lineAttempts.push(retryKey);
      if (state.acceptedKeys.has(retryKey)) {
        return new Response(null, { status: 409, headers: { "x-line-accepted-request-id": "line-original" } });
      }
      state.acceptedKeys.add(retryKey);
      state.line.push(JSON.parse(options.body));
      if (state.loseLine) {
        state.loseLine = false;
        throw new Error("Mock lost LINE response after acceptance");
      }
      return new Response(null, { status: 200, headers: { "x-line-request-id": "line-new" } });
    }
    if (u.hostname === "oauth2.googleapis.com") {
      if (state.gmailDown) return Response.json({}, { status: 503 });
      assert.equal(options.body.get("grant_type"), "refresh_token");
      return Response.json({ access_token: "offline-fake-gmail" });
    }
    if (u.hostname === "gmail.googleapis.com") {
      assert.equal(u.pathname, "/gmail/v1/users/me/messages/send");
      state.gmail.push(Buffer.from(JSON.parse(options.body).raw, "base64url").toString("utf8"));
      if (state.loseGmail) {
        state.loseGmail = false;
        return Response.json({}, { status: 503 });
      }
      return Response.json({ id: "mock-gmail-id" });
    }
    if (u.hostname === "sheets.googleapis.com") {
      const range = decodeURIComponent(u.pathname.split("/values/")[1]);
      if (options.method === "PUT") {
        assert.equal(u.searchParams.get("valueInputOption"), "RAW");
        state.sheetWrites += 1;
        state.rows.set(range, JSON.parse(options.body).values[0]);
        if (state.loseSheet) {
          state.loseSheet = false;
          throw new Error("Mock lost Sheets response after update");
        }
        return Response.json({});
      }
      if (range === "'Inbox 005'!A2:A") {
        const ids = [];
        for (const [key, row] of state.rows) {
          const match = /!A(\d+):F\d+$/.exec(key);
          if (match && Number(match[1]) >= 2) ids[Number(match[1]) - 2] = [row[0]];
        }
        return Response.json({ values: Array.from(ids, (id) => id ?? []) });
      }
      const row = state.rows.get(range);
      return Response.json(row ? { values: [row] } : {});
    }
    assert.fail("Unknown mock destination");
  };
  return { state, channels: makeChannels(config, mockFetch, async () => "offline-fake-sheets") };
}

function submission(payload, { quick = false, file = pdf, photo, id = randomUUID(), target = base } = {}) {
  const data = new FormData();
  if (quick) data.append("branch", payload.branch);
  else data.append("payload", JSON.stringify(payload));
  if (file) data.append(quick ? "cv" : "resume", new Blob([file], { type: "application/pdf" }), "candidate.pdf");
  if (photo) data.append("photo", new Blob([photo], { type: "image/png" }), "candidate.png");
  return fetch(target + prefix + (quick ? "/apply/cv" : "/submit-application"),
    { method: "POST", body: data, headers: { ...stagingHeaders, "Idempotency-Key": id } });
}

const signed = (body, secret) => createHmac("sha256", secret).update(body).digest("base64");
const webhook = (body, signature) => fetch(base + prefix + "/line/webhook", {
  method: "POST", body, headers: { "Content-Type": "application/json", "x-line-signature": signature },
});

test("BMI highlights the adult thresholds and does not expose measurements to an unauthorized reviewer", () => {
  const detail = (weightKg, age = "28", authorized = true) => applicationSheet({
    source: "form", position: "sales", has_photo: true,
    form: { ...candidate, heightCm: "200", weightKg, age },
  }, authorized);
  assert.deepEqual(detail("91.8").bmi, { value: "22.95", category: "", elevated: false });
  assert.deepEqual(detail("92").bmi, { value: "23.00", category: "ช่วงน้ำหนักเกินตามเกณฑ์ BMI", elevated: true });
  assert.deepEqual(detail("100").bmi, { value: "25.00", category: "ช่วงอ้วนตามเกณฑ์ BMI", elevated: true });
  assert.deepEqual(detail("100", "19").bmi, { value: "25.00", category: "", elevated: false });
  assert.equal(detail("").bmi, null);
  const reviewer = detail("100", "28", false);
  assert.equal(reviewer.bmi, null);
  assert.equal(reviewer.hasPhoto, false);
  assert.ok(!reviewer.sections.some(({ title }) => title === "ส่วนสูงและน้ำหนัก"));
});

test("admin audit identifies the authenticated operator and keeps network sources separate", async (t) => {
  const messages = [];
  t.mock.method(console, "info", (event) => messages.push(JSON.parse(event)));
  t.mock.method(console, "warn", (event) => messages.push(JSON.parse(event)));
  const config = { origins: [], operators: { [operator]: key }, mode: "staging", lineTargets: [] };
  const pool = { on() {}, async query() { return { rows: [] }; } };
  const app = express();
  app.use("/direct", createJobs005({ config, pool, channels: {} }).router);
  app.use("/render", createJobs005({ config: { ...config, renderWebService: true }, pool, channels: {} }).router);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const host = `http://127.0.0.1:${server.address().port}`;
  const forwarded = {
    "CF-Ray": "1234abc-IAD", "CF-Connecting-IP": "192.0.2.123",
    "X-Forwarded-For": "198.51.100.81", "Rndr-Id": "test-request-005",
  };

  assert.equal((await fetch(host + "/direct/admin/line-targets", { headers: { ...admin, ...forwarded } })).status, 200);
  const [direct] = messages;
  assert.equal(direct.operator, operator);
  assert.equal(direct.peerIp, "127.0.0.1");
  assert.equal(direct.edgeReportedIp, null);
  assert.equal(direct.renderRequestId, null);

  assert.equal((await fetch(host + "/render/admin/line-targets", { headers: { ...admin, ...forwarded } })).status, 200);
  const [, proxied] = messages;
  assert.equal(proxied.peerIp, "127.0.0.1");
  assert.equal(proxied.edgeReportedIp, "192.0.2.123");
  assert.equal(proxied.renderRequestId, "test-request-005");
  assert.equal(proxied.action, "list_line_targets");
  assert.ok(Date.parse(proxied.time));
  assert.match(proxied.requestId, /^[a-f0-9-]{36}$/);

  const invalid = "fixture-denied-secret";
  assert.equal((await fetch(host + "/render/admin/line-targets", {
    headers: { ...forwarded, "CF-Connecting-IP": "not-an-ip", Authorization: `Bearer ${operator}.${invalid}` },
  })).status, 401);
  assert.equal(messages[2].action, "authorization_denied");
  assert.equal(messages[2].operator, null);
  assert.equal(messages[2].edgeReportedIp, null);
  assert.equal(messages[2].status, 401);
  assert.ok(!JSON.stringify(messages).includes(key) && !JSON.stringify(messages).includes(invalid));
});

test("staging: browser, PostgreSQL and simulated provider APIs", {
  skip: !process.env.JOBS005_STAGING_TEST_DATABASE_URL, timeout: 90000,
}, async (t) => {
  const dbUrl = new URL(process.env.JOBS005_STAGING_TEST_DATABASE_URL);
  assert.ok(["localhost", "127.0.0.1"].includes(dbUrl.hostname) && dbUrl.pathname === "/jobs005_staging");
  const config = readConfig({
    JOBS005_MODE: "staging", JOBS005_ACCEPTING: "true", JOBS005_QUICK_CV: "true",
    JOBS005_POSITIONS: "sales,pharm-part", JOBS005_ORIGINS: base, JOBS005_DATABASE_URL: dbUrl.href,
    JOBS005_LINE_CHANNEL_SECRET: "offline-test-secret", JOBS005_LINE_CHANNEL_ACCESS_TOKEN: "offline-no-token",
    JOBS005_LINE_TARGETS: groupId, JOBS005_GMAIL_CLIENT_ID: "offline-id",
    JOBS005_GMAIL_CLIENT_SECRET: "offline-secret", JOBS005_GMAIL_REFRESH_TOKEN: "offline-token",
    JOBS005_GMAIL_FROM: "sender@example.invalid", JOBS005_GMAIL_TO: "hr@example.invalid",
    JOBS005_SHEETS_ID: "offline-sheet", JOBS005_SHEETS_TAB: "Inbox 005",
    JOBS005_SHEETS_CREDENTIALS_FILE: "no-real-credentials",
    JOBS005_ADMIN_KEYS_JSON: JSON.stringify({ [operator]: key }),
    JOBS005_STAGING_ACCESS_KEY: stagingKey,
    JOBS005_MANAGER_ORIGIN: base,
    JOBS005_MANAGER_LINE_CHANNEL_ID: "1234567890",
    JOBS005_MANAGER_LINE_CHANNEL_SECRET: "f".repeat(32),
    JOBS005_MANAGER_LINE_USERS: "manager,reviewer",
    JOBS005_MANAGER_ACCOUNTS_JSON: JSON.stringify({
      manager: { ...fixtureAccount("ผู้จัดการทดสอบ", true, "1".repeat(32)), canManageHiring: true },
      reviewer: fixtureAccount("ผู้ตรวจรายการทดสอบ", false, "2".repeat(32)),
    }),
  });

  const pool = createPool(config);
  t.after(() => pool.end());
  await pool.query(readFileSync(path.join(__dirname, "../jobs005/schema.sql"), "utf8"));
  const { rows: [initial] } = await pool.query("SELECT count(*)::int AS count FROM jobs005.applications");
  assert.equal(initial.count, 0, "Use a fresh local staging database");
  const { channels, state } = setupMocks(config);
  const lineRequests = new Map();
  const lineLoginFetch = async (url, options) => {
    const input = options.body;
    assert.equal(input.get("client_id"), config.managerLineChannelId);
    if (url === "https://api.line.me/oauth2/v2.1/token") {
      const code = input.get("code");
      const request = lineRequests.get(code);
      assert.equal(input.get("client_secret"), config.managerLineChannelSecret);
      assert.equal(input.get("redirect_uri"), base + prefix + "/manager/line/callback");
      assert.ok(request);
      assert.equal(createHash("sha256").update(input.get("code_verifier")).digest("base64url"), request.challenge);
      return Response.json({ id_token: code });
    }
    assert.equal(url, "https://api.line.me/oauth2/v2.1/verify");
    const request = lineRequests.get(input.get("id_token"));
    assert.equal(input.get("nonce"), request.nonce);
    return Response.json({
      iss: "https://access.line.me", aud: config.managerLineChannelId, exp: Date.now() / 1000 + 3600,
      sub: request.subject, nonce: request.nonce,
    });
  };
  const jobs = createJobs005({ config, pool, channels, lineLoginFetch });
  const app = express();
  app.use(prefix, jobs.router);
  app.use("/ReactNJobApplicWeb/", express.static(path.resolve(__dirname, "../../sc-pharm-form/dist")));
  app.use(express.json()); // The shared Render app mounts the router before its global JSON parser.
  const server = app.listen(3003, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");

  const anonymousConfig = await (await fetch(base + prefix + "/config")).json();
  assert.equal(anonymousConfig.accepting, false);
  assert.deepEqual(anonymousConfig.positions, []);
  assert.equal((await fetch(base + prefix + "/submit-application", { method: "POST" })).status, 403);

  await t.test("Verify with exact raw bytes, invalid signature rejected, redeliveries deduplicated", async () => {
    const verify = '{ "events": [] }';
    assert.equal((await webhook(verify, "invalid")).status, 401);
    assert.equal((await webhook(verify, signed(verify, config.lineSecret))).status, 200);
    const stamp = Date.now();
    const events = JSON.stringify({ events: [
      { type: "follow", source: { type: "user", userId }, timestamp: stamp, webhookEventId: "staging-follow" },
      { type: "join", source: { type: "group", groupId }, timestamp: stamp, webhookEventId: "staging-join" },
      { type: "follow", source: { type: "user", userId: unknownId }, timestamp: stamp, webhookEventId: "staging-unknown" },
    ] });
    const signature = signed(events, config.lineSecret);
    assert.equal((await webhook(events, signature)).status, 200);
    assert.equal((await webhook(events, signature)).status, 200);
    assert.equal((await pool.query("SELECT count(*)::int AS n FROM jobs005.line_events")).rows[0].n, 3);
    const contacts = await (await fetch(base + prefix + "/admin/line-targets", { headers: admin })).json();
    assert.deepEqual(contacts.filter((item) => item.approved).map((item) => item.id), [groupId]);
    assert.ok(contacts.some((item) => item.id === groupId && item.active));
    assert.ok(contacts.some((item) => item.id === userId && item.active && !item.approved));
  });

  let applicationId;
  await t.test("Chromium full form with PDF, optional photo and history, and a safe retry", async () => {
    const { chromium, devices } = require("../../sc-pharm-form/node_modules/playwright");
    const testPortrait = await sharp({ create: { width: 120, height: 160, channels: 3, background: "#3079c0" } })
      .withExif({ IFD0: { Artist: "Local Test Fixture" } }).png().toBuffer();
    const browser = await chromium.launch(process.env.JOBS005_TEST_BROWSER_CHANNEL
      ? { channel: process.env.JOBS005_TEST_BROWSER_CHANNEL } : {});
    try {
      const page = await browser.newPage({ ...devices["Pixel 7"], extraHTTPHeaders: stagingHeaders });
      page.setDefaultTimeout(10000);
      const faults = [];
      page.on("pageerror", (error) => faults.push(error.message));
      await page.goto(root);
      await page.getByText("หมายเหตุ* เลือกสมัครเพียง 1 วิธี", { exact: true }).waitFor();
      await page.getByText("หรือ", { exact: true }).waitFor();
      await page.getByRole("button", { name: "กรอกข้อมูล" }).click();
      for (const field of ["email", "fullName", "age", "phone", "instituteName", "major"]) {
        await page.locator(`#${field}`).fill(candidate[field]);
      }
      await page.locator("#workExperience").fill(experience);
      const measurements = page.locator(".question-block").filter({ has: page.locator("#heightCm") });
      assert.deepEqual((await measurements.innerText()).split("\n").map(text => text.trim()).filter(Boolean),
        ["ส่วนสูงและน้ำหนัก", "ส่วนสูง (ซม.)", "น้ำหนัก (กก.)"]);
      await page.locator('input[name="sex"][value="หญิง"]').check();
      await page.locator("#educationLevel").selectOption(candidate.educationLevel);
      await page.locator(`input[name="positionAppliedMerged"][value="${POSITIONS.sales}"]`).check();
      const reference = page.locator(".reference-card");
      await reference.getByRole("heading", { name: "พนักงานขายประจำร้านยา", exact: true }).waitFor();
      for (const text of ["รายวัน 400++ บาท", "รายได้รวม 11,500–15,000 บาท (หลังผ่านทดลองงาน)",
        "โบนัสประจำเดือน", "ประกันอุบัติเหตุ", "ลาพักร้อน 6 วันต่อปี ใช้ได้ตั้งแต่ปีแรกที่ทำงาน"]) {
        await reference.getByText(text, { exact: true }).waitFor();
      }
      const qualifications = page.locator(".sales-qualification-list li");
      assert.deepEqual(await qualifications.allTextContents(), [
        "เพศหญิง อายุ 18–30 ปี", "วุฒิ ม.3 ขึ้นไป", "สามารถทำงานเป็นกะได้",
        "ยินดีรับผู้จบใหม่", "ไม่จำเป็นต้องมีประสบการณ์",
      ]);
      assert.deepEqual(await reference.locator(".ref-section").filter({ hasText: "คุณสมบัติ" })
        .getByRole("listitem").allTextContents(), await qualifications.allTextContents());
      assert.equal(await reference.getByRole("link", { name: "088-560-1056" }).getAttribute("href"), "tel:0885601056");
      assert.deepEqual(await page.locator('input[name="salesBranchPreference"]').evaluateAll((nodes) =>
        nodes.map((node) => node.value)), ["005"]);
      await page.locator('input[name="salesBranchPreference"][value="005"]').check();
      await page.locator("#availableStartDateSales").fill(candidate.availableStartDateSales);
      await page.locator('input[name="referralSourceSales"][value="Facebook page"]').check();
      await page.locator('input[name="salesQualificationConsent"]').check();
      const submit = page.getByRole("button", { name: "ส่งใบสมัคร" });
      assert.equal(await submit.getAttribute("aria-disabled"), "true");
      await page.locator("#weightKg").fill("70");
      assert.equal(await submit.getAttribute("aria-disabled"), "true");
      await page.locator("#heightCm").fill("160");
      await page.locator("#weightKg").clear();
      assert.equal(await submit.getAttribute("aria-disabled"), "true");
      await page.locator("#weightKg").fill("70");
      assert.equal(await submit.getAttribute("aria-disabled"), null);
      await page.locator("#resume").setInputFiles({ name: "not-a-cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("not PDF") });
      await page.getByRole("button", { name: "ส่งใบสมัคร" }).click();
      await page.getByRole("alert").getByText("กรุณาเลือกไฟล์ PDF เท่านั้น").waitFor();
      await page.locator("#resume").setInputFiles({ name: "candidate.pdf", mimeType: "application/pdf", buffer: pdf });
      const photoFile = { name: "fixture.png", mimeType: "image/png", buffer: testPortrait };
      await page.locator("#photoLibrary").setInputFiles(photoFile);
      await page.getByRole("img", { name: "ตัวอย่างรูปถ่ายที่เลือก" }).waitFor();
      await page.getByRole("button", { name: "นำรูปออก" }).click();
      await page.getByRole("img", { name: "ตัวอย่างรูปถ่ายที่เลือก" }).waitFor({ state: "hidden" });
      assert.equal(await page.locator("#photoCamera").getAttribute("capture"), "user");
      await page.locator("#photoCamera").setInputFiles(photoFile);
      await page.getByRole("img", { name: "ตัวอย่างรูปถ่ายที่เลือก" }).waitFor();

      const route = "**/submit-application";
      await page.route(route, async (intercept) => {
        const response = await intercept.fetch();
        assert.equal(response.status(), 201);
        applicationId = (await response.json()).applicationId;
        await intercept.abort();
      }, { times: 1 });
      await page.getByRole("button", { name: "ส่งใบสมัคร" }).click();
      await page.getByRole("dialog").getByText("ปิด", { exact: true }).click();
      const retryResponse = page.waitForResponse((res) => res.url().endsWith("/submit-application"));
      await page.getByRole("button", { name: "ส่งใบสมัคร" }).click();
      const response = await retryResponse;
      assert.equal(response.status(), 200);
      assert.deepEqual(await response.json(), { ok: true, applicationId, duplicate: true });
      const dialog = page.getByRole("dialog");
      await dialog.getByText("ส่งใบสมัครเรียบร้อยแล้ว", { exact: true }).waitFor();
      assert.ok(!(await dialog.innerText()).includes(applicationId));
      await dialog.getByRole("button", { name: "ปิด" }).click();
      await page.reload();
      await page.getByRole("heading", { name: "เบราว์เซอร์นี้เคยส่งใบสมัครแล้ว" }).waitFor();
      await page.getByRole("button", { name: "เริ่มใบสมัครใหม่" }).click();
      await page.getByRole("button", { name: "กรอกข้อมูล" }).waitFor();
      assert.deepEqual(faults, []);
    } finally {
      await browser.close();
    }
    const { rows } = await pool.query("SELECT id, branch, cv, photo, form FROM jobs005.applications");
    assert.equal(rows.length, 1);
    const [{ id, branch, cv, photo, form }] = rows;
    assert.deepEqual({ id, branch, cv }, { id: applicationId, branch: "005", cv: pdf });
    const storedPhoto = await sharp(photo).metadata();
    assert.equal(storedPhoto.format, "jpeg");
    assert.equal(storedPhoto.exif, undefined);
    assert.equal(form.workExperience, experience);
    assert.equal(form.heightCm, "160");
    assert.equal(form.weightKg, "70");
    const cvUrl = `${base}${prefix}/admin/applications/${applicationId}/cv`;
    assert.equal((await fetch(cvUrl)).status, 401);
    const response = await fetch(cvUrl, { headers: admin });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-disposition"), /^attachment/);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), pdf);
  });

  if (!applicationId) return;

  await t.test("manager links open the correct form, flag BMI, and audit private photo and CV access", async () => {
    const portal = base + prefix + "/manager/";
    const applicationUrl = portal + `api/applications/${applicationId}`;
    assert.equal((await fetch(applicationUrl + "/cv/download")).status, 401);
    assert.equal((await fetch(applicationUrl + "/photo")).status, 401);
    const crossOrigin = await fetch(portal + "api/login", {
      method: "POST", headers: { "Content-Type": "application/json", Origin: "https://example.invalid" },
      body: JSON.stringify({ user: "manager", password: managerPassword }),
    });
    assert.equal(crossOrigin.status, 403);
    const { chromium } = require("../../sc-pharm-form/node_modules/playwright");
    const browser = await chromium.launch(process.env.JOBS005_TEST_BROWSER_CHANNEL
      ? { channel: process.env.JOBS005_TEST_BROWSER_CHANNEL } : {});
    try {
      const manager = await browser.newContext({ acceptDownloads: true });
      const viewer = await browser.newContext();
      const page = await manager.newPage();
      const other = await viewer.newPage();
      const signIn = async (tab, user, url) => {
        await tab.goto(url);
        await tab.getByRole("heading", { name: "เข้าสู่ระบบผู้จัดการ" }).waitFor();
        assert.equal(await tab.locator("#paper").isVisible(), false);
        await tab.getByLabel("บัญชีผู้ใช้").fill(user);
        await tab.getByLabel("รหัสผ่าน").fill(managerPassword);
        await tab.getByRole("button", { name: "เข้าสู่ระบบ", exact: true }).click();
        await tab.getByRole("button", { name: "ออกจากระบบ" }).waitFor();
      };
      const directLink = portal + "#/application/" + applicationId;
      await signIn(page, "manager", directLink);
      await page.getByRole("heading", { name: "ใบสมัครงาน", exact: true }).waitFor();
      await page.locator("article").getByText(candidate.email, { exact: true }).waitFor();
      await page.locator("article").getByText("วันที่เริ่มงานได้", { exact: true }).waitFor();
      await page.getByRole("heading", { name: "ประสบการณ์ทำงาน" }).waitFor();
      assert.equal(await page.locator("dd").filter({ hasText: "7-Eleven" }).textContent(), experience);
      await page.locator("#bmiSummary.is-elevated").getByText("BMI 27.34", { exact: true }).waitFor();
      await page.waitForFunction(() => document.querySelector("#photoImage").naturalWidth > 0);
      assert.equal(await page.locator("#paperId").textContent(), applicationId);
      await page.getByRole("button", { name: "เปิด CV", exact: true }).click();
      await page.locator("canvas").waitFor({ state: "visible", timeout: 15000 });
      await page.getByRole("button", { name: "ปิด", exact: true }).click();
      const downloadCompleted = page.waitForEvent("download");
      await page.getByRole("button", { name: "ดาวน์โหลด PDF" }).click();
      const download = await downloadCompleted;
      assert.deepEqual(readFileSync(await download.path()), pdf);
      await signIn(other, "reviewer", portal);
      await other.getByRole("button", { name: new RegExp(candidate.fullName) }).click();
      assert.equal(other.url(), directLink);
      await other.getByText("บัญชีนี้ยังไม่มีสิทธิ์เปิดไฟล์").waitFor();
      assert.equal((await viewer.request.get(applicationUrl + "/cv/open")).status(), 403);
      assert.equal((await viewer.request.get(applicationUrl + "/photo")).status(), 403);
      assert.equal(await other.locator("#bmiSummary").isVisible(), false);
      assert.equal(await other.locator("#applicantPhoto").isVisible(), false);
      const hiringApi = portal + "api/hiring-settings";
      const setHiring = (context, data, origin = base) => context.request.put(hiringApi, { headers: { Origin: origin }, data });
      await other.goto(portal + "#/hiring");
      assert.equal(await other.locator("#hiring").isVisible(), false);
      assert.equal(await other.getByRole("button", { name: "ตั้งค่ารับสมัคร" }).count(), 0);
      assert.equal((await viewer.request.get(hiringApi)).status(), 403);
      assert.equal((await setHiring(viewer, { positions: [], revision: 0 })).status(), 403);
      assert.equal((await setHiring(manager, { positions: [], revision: 0 }, "https://example.invalid")).status(), 403);
      assert.equal((await setHiring(manager, { positions: ["marketing"], revision: 0 })).status(), 400);
      await page.getByRole("button", { name: "ตั้งค่ารับสมัคร" }).click();
      await page.getByRole("checkbox", { name: POSITIONS.sales }).uncheck();
      await page.getByRole("checkbox", { name: POSITIONS["pharm-full"] }).check();
      await page.getByRole("checkbox", { name: POSITIONS["pharm-part"] }).uncheck();
      await page.getByRole("button", { name: "บันทึกตำแหน่ง" }).click();
      await page.getByText("บันทึกตำแหน่งแล้ว", { exact: true }).waitFor();
      const publicConfig = () => fetch(base + prefix + "/config", { headers: stagingHeaders }).then(res => res.json());
      assert.deepEqual((await publicConfig()).positions, ["pharm-full"]);
      assert.equal((await submission(candidate)).status, 409);
      assert.equal((await setHiring(manager, { positions: [], revision: 0 })).status(), 409);
      const reset = await setHiring(manager, { positions: ["sales", "pharm-part"], revision: 1 });
      assert.equal(reset.status(), 200);
      assert.deepEqual((await publicConfig()).positions, ["sales", "pharm-part"]);
      await page.getByRole("button", { name: "ปิด", exact: true }).click();
      await page.getByRole("button", { name: "ออกจากระบบ" }).click();
      await page.getByRole("heading", { name: "เข้าสู่ระบบผู้จัดการ" }).waitFor();
      assert.equal((await manager.request.get(applicationUrl)).status(), 401);
    } finally {
      await browser.close();
    }
    const { rows } = await pool.query(
      `SELECT operator,action FROM jobs005.admin_audit
       WHERE reference=$1 AND action LIKE 'manager_%' ORDER BY occurred_at`, [applicationId]);
    assert.deepEqual(rows, [
      { operator: "manager", action: "manager_read_application" },
      { operator: "manager", action: "manager_open_photo" },
      { operator: "manager", action: "manager_open_cv" },
      { operator: "manager", action: "manager_download_cv" },
      { operator: "reviewer", action: "manager_read_application" },
    ]);
    const { rows: changes } = await pool.query(`SELECT operator, evidence FROM jobs005.admin_audit
      WHERE reference='005' AND action='manager_update_hiring' ORDER BY occurred_at`);
    assert.deepEqual(changes.map(row => [row.operator, JSON.parse(row.evidence).positions]),
      [["manager", ["pharm-full"]], ["manager", ["sales", "pharm-part"]]]);
  });

  await t.test("Branch tampering, malformed form, and fake PDF rejected by server", async () => {
    assert.equal((await submission({ ...candidate, branch: "003" })).status, 400);
    assert.equal((await submission({ ...candidate, salesBranchPreference: "004" })).status, 400);
    assert.equal((await submission({ ...candidate, branch: "003" }, { quick: true })).status, 400);
    assert.equal((await submission({ ...candidate, sex: "ชาย" })).status, 400);
    assert.equal((await submission({ ...candidate, email: "" })).status, 400);
    assert.equal((await submission(candidate, { file: Buffer.from("fake"), quick: true })).status, 400);
    assert.equal((await submission(candidate, { file: Buffer.alloc(10485761), quick: true })).status, 413);
    assert.equal((await submission(candidate, { photo: Buffer.from("not a photo") })).status, 400);
    assert.equal((await submission(candidate, { photo: Buffer.alloc(5242881) })).status, 413);
    assert.equal((await submission({ ...candidate, heightCm: undefined })).status, 400);
    assert.equal((await submission({ ...candidate, weightKg: "" })).status, 400);
    assert.equal((await submission({ ...candidate, heightCm: "0" })).status, 400);
    assert.equal((await submission({ ...candidate, workExperience: "a".repeat(1201) })).status, 400);
    assert.equal((await pool.query("SELECT count(*)::int AS n FROM jobs005.applications")).rows[0].n, 1);
  });

  await t.test("LINE Login links an authorized manager and opens the same application without the web password", async () => {
    const portal = base + prefix + "/manager/";
    const direct = portal + "#/application/" + applicationId;
    const { chromium } = require("../../sc-pharm-form/node_modules/playwright");
    const browser = await chromium.launch(process.env.JOBS005_TEST_BROWSER_CHANNEL
      ? { channel: process.env.JOBS005_TEST_BROWSER_CHANNEL } : {});
    const mockLine = async (page, subject) => {
      await page.route(/^https:\/\/access\.line\.me\/oauth2\/v2\.1\/authorize\?/, async route => {
        const url = new URL(route.request().url());
        assert.equal(url.searchParams.get("scope"), "openid");
        assert.equal(url.searchParams.get("code_challenge_method"), "S256");
        const code = randomUUID();
        lineRequests.set(code, { subject, nonce: url.searchParams.get("nonce"), challenge: url.searchParams.get("code_challenge") });
        const callback = new URL(url.searchParams.get("redirect_uri"));
        callback.search = new URLSearchParams({ code, state: url.searchParams.get("state") });
        await route.fulfill({ status: 302, headers: { Location: callback.href } });
      });
    };
    try {
      const manager = await browser.newPage();
      manager.setDefaultTimeout(12000);
      await mockLine(manager, userId);
      await manager.goto(direct);
      assert.equal((await manager.request.get(portal + "api/applications/" + applicationId)).status(), 401);
      await manager.getByLabel("บัญชีผู้ใช้").fill("manager");
      await manager.getByLabel("รหัสผ่าน").fill(managerPassword);
      await manager.getByRole("button", { name: "เข้าสู่ระบบ", exact: true }).click();
      await manager.getByRole("button", { name: "ผูกบัญชี LINE", exact: true }).click();
      await manager.getByText("ผูกบัญชี LINE แล้ว", { exact: true }).waitFor();
      await manager.getByRole("button", { name: "ออกจากระบบ" }).click();
      await manager.close();

      const returning = await browser.newPage();
      returning.setDefaultTimeout(12000);
      await mockLine(returning, userId);
      await returning.goto(portal + "?line=auto#/application/" + applicationId);
      await returning.locator("#paper").waitFor();
      assert.equal(await returning.locator("#paperId").textContent(), applicationId);
      assert.equal((await (await returning.request.get(portal + "api/session")).json()).user, "manager");
      await returning.getByRole("button", { name: "ออกจากระบบ" }).click();
      await returning.getByRole("heading", { name: "เข้าสู่ระบบผู้จัดการ" }).waitFor();
      await returning.goto(portal + "?line=auto#/hiring");
      const hiring = returning.getByRole("dialog", { name: "ตั้งค่ารับสมัคร" });
      await hiring.getByRole("checkbox", { name: POSITIONS.sales }).waitFor();
      assert.equal(returning.url(), portal + "#/hiring");
      await hiring.getByRole("button", { name: "ปิด", exact: true }).click();
      await returning.waitForURL(portal);
      await returning.getByRole("button", { name: "ออกจากระบบ" }).click();
      await returning.getByRole("heading", { name: "เข้าสู่ระบบผู้จัดการ" }).waitFor();
      await returning.goto(portal + "?line=auto");
      await returning.getByRole("button", { name: "ออกจากระบบ" }).waitFor();
      assert.equal(await returning.locator("#hiring").isVisible(), false);

      const other = await browser.newPage();
      other.setDefaultTimeout(12000);
      await mockLine(other, unknownId);
      await other.goto(direct);
      await other.getByRole("button", { name: "เข้าสู่ระบบด้วย LINE" }).click();
      await other.getByText(/บัญชี LINE นี้ยังไม่ได้ผูกกับแดชบอร์ด/).waitFor();
      assert.equal((await other.request.get(portal + "api/applications/" + applicationId)).status(), 401);
      const { rows: audit } = await pool.query(
        `SELECT operator, action FROM jobs005.admin_audit
         WHERE action IN ('manager_line_link','manager_line_login') ORDER BY occurred_at`);
      assert.deepEqual(audit, [{ operator: "manager", action: "manager_line_link" },
        ...Array.from({ length: 3 }, () => ({ operator: "manager", action: "manager_line_login" }))]);
    } finally {
      await browser.close();
    }
  });

  const deliveries = async (id) => (await pool.query(
    "SELECT channel,status FROM jobs005.deliveries WHERE application_id=$1 ORDER BY channel", [id])).rows;
  const due = async () => pool.query("UPDATE jobs005.deliveries SET next_at=now() WHERE status='retry'");
  await t.test("Channel outage and ambiguous result recover without duplicate row or push", async () => {
    state.loseLine = state.loseSheet = state.gmailDown = true;
    await jobs.worker.tick();
    assert.ok((await deliveries(applicationId)).every((job) => job.status === "retry"));
    assert.equal(state.line.length, 1);
    assert.equal(state.sheetWrites, 1);
    assert.equal(state.gmail.length, 0);
    assert.equal((await pool.query("SELECT id FROM jobs005.applications WHERE id=$1", [applicationId])).rowCount, 1);
    const originalRow = "'Inbox 005'!A2:F2";
    state.rows.set("'Inbox 005'!A6:F6", state.rows.get(originalRow));
    state.rows.delete(originalRow);
    await due();
    state.gmailDown = false;
    await jobs.worker.tick();
    assert.ok((await deliveries(applicationId)).every((job) => job.status === "sent"));
    assert.equal(state.sheetWrites, 1);
    assert.equal(state.rows.size, 2); // Header + exactly one application row.
    const row = [...state.rows.values()][1];
    assert.equal(row[0], applicationId);
    assert.deepEqual(row.slice(2), ["005", "form", POSITIONS.sales, "yes"]);
    assert.equal(state.line.length, 1);
    assert.equal(state.line[0].to, groupId);
    const [message] = state.line[0].messages;
    assert.equal(message.type, "flex");
    assert.equal(message.altText, "[STAGING] ใบสมัครใหม่ · สาขา 005 · พนักงานขายประจำร้านยา");
    const { header, body, footer } = message.contents;
    assert.deepEqual(header.contents.map(({ text }) => text), ["ศิริชัยเภสัช", "ทดสอบ · 005"]);
    assert.deepEqual(body.contents.map(({ text }) => text), ["ใบสมัครใหม่", "พนักงานขายประจำร้านยา"]);
    assert.doesNotMatch(JSON.stringify(message), /example\.invalid|000-000-0000|\.pdf/i);
    assert.deepEqual(footer.contents[0].action, {
      type: "uri", label: "ดูใบสมัคร", uri: `${base}${prefix}/manager/?line=auto#/application/${applicationId}`,
    });
    assert.deepEqual(state.lineAttempts, [state.lineAttempts[0], state.lineAttempts[0]]);
    assert.equal(state.gmail.length, 1);
    assert.match(state.gmail[0], /To: hr@example\.invalid/);
    assert.match(state.gmail[0], /filename=CV\.pdf/i);
  });

  await t.test("Quick CV concurrent repeat, Gmail uncertainty and closure", async () => {
    const receiptKey = randomUUID();
    const opts = { quick: true, id: receiptKey };
    const responses = await Promise.all([submission(candidate, opts), submission(candidate, opts)]);
    assert.deepEqual(responses.map((response) => response.status).sort(), [200, 201]);
    const receipts = await Promise.all(responses.map((response) => response.json()));
    const quickId = receipts[0].applicationId;
    assert.equal(quickId, receipts[1].applicationId);
    assert.notEqual(quickId, applicationId);
    state.gmailDown = false;
    state.loseGmail = true;
    await jobs.worker.tick();
    assert.equal((await deliveries(quickId)).find((job) => job.channel === "gmail").status, "needs_review");
    const before = state.gmail.length;
    await due();
    await jobs.worker.tick();
    assert.equal(state.gmail.length, before);
    assert.equal((await pool.query("SELECT count(*)::int AS n FROM jobs005.applications")).rows[0].n, 2);
    config.accepting = false;
    assert.equal((await submission(candidate, { quick: true })).status, 409);
    assert.equal((await submission(candidate, opts)).status, 200);
    assert.equal((await fetch(`${base}${prefix}/admin/applications/${quickId}/cv`, { headers: admin })).status, 200);
  });

  await t.test("Sales-only release saves applications and processes only the configured LINE queue", async (lineTest) => {
    const env = {
      JOBS005_MODE: "production", JOBS005_ACCEPTING: "true", JOBS005_WORKER_ENABLED: "true",
      JOBS005_DELIVERY_CHANNELS: "line", JOBS005_POSITIONS: "sales", JOBS005_ORIGINS: base,
      JOBS005_DATABASE_URL: dbUrl.href, JOBS005_LINE_CHANNEL_SECRET: "offline-test-secret",
      JOBS005_LINE_CHANNEL_ACCESS_TOKEN: "offline-no-token", JOBS005_LINE_TARGETS: groupId,
      JOBS005_ADMIN_KEYS_JSON: JSON.stringify({ [operator]: key }),
    };
    const lineOnly = readConfig(env);
    assert.throws(() => readConfig({ ...env, JOBS005_LINE_CHANNEL_ACCESS_TOKEN: "" }), /integration configuration/);
    assert.throws(() => readConfig({ ...env, JOBS005_DELIVERY_CHANNELS: "other" }), /DELIVERY_CHANNELS/);
    await pool.query("UPDATE jobs005.hiring_settings SET positions=ARRAY['sales'] WHERE singleton");
    await pool.query(`UPDATE jobs005.deliveries SET status='pending',next_at=now()
      WHERE application_id=$1 AND channel IN ('gmail','sheets')`, [applicationId]);
    const mocked = setupMocks(lineOnly);
    const lineApi = createJobs005({ config: lineOnly, pool, channels: mocked.channels });
    const lineServer = express().use(prefix, lineApi.router).listen(0, "127.0.0.1");
    lineTest.after(() => lineServer.close());
    await once(lineServer, "listening");
    const target = `http://127.0.0.1:${lineServer.address().port}`;
    const availability = await (await fetch(target + prefix + "/config")).json();
    assert.deepEqual(availability, { branch: "005", mode: "production", accepting: true, positions: ["sales"], quickCv: false });
    assert.equal((await submission(candidate, { target, quick: true })).status, 409);
    const response = await submission(candidate, { target, file: null });
    assert.equal(response.status, 201);
    const { applicationId: newId } = await response.json();
    assert.deepEqual(await deliveries(newId), [{ channel: "line", status: "pending" }]);
    await lineApi.worker.tick();
    assert.deepEqual(await deliveries(newId), [{ channel: "line", status: "sent" }]);
    assert.deepEqual((await deliveries(applicationId)).filter(job => job.channel !== "line"),
      [{ channel: "gmail", status: "pending" }, { channel: "sheets", status: "pending" }]);
    assert.equal(mocked.state.line.length, 1);
    assert.equal(mocked.state.line[0].to, groupId);
    assert.equal(mocked.state.gmail.length, 0);
    assert.equal(mocked.state.sheetWrites, 0);
  });
});

test("production and staging are opt-in and no legacy credentials are used", () => {
  assert.equal(readConfig({
    DATABASE_URL: "legacy", LINE_CHANNEL_SECRET: "legacy", HR_EMAIL: "legacy",
  }), null);
  assert.throws(() => readConfig({ JOBS005_MODE: "production" }), /JOBS005/);
});
