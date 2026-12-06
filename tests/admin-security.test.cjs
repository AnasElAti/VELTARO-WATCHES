const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");

const root = path.join(__dirname, "..");
const admin = fs.readFileSync(path.join(root, "admin.html"), "utf8");

function inlineScripts(html, prefix) {
  return [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)]
    .filter(match => !/\\btype=["']application\\/ld\\+json["']/i.test(match[1]))
    .map(match => match[2])
    .filter(code => code.trim())
    .map((code, index) => ({ code, filename: prefix + "-inline-" + index + ".js" }));
}

test("admin page exposes a login form and validates the authenticated administrator identity", () => {
  assert.match(admin, /id=["']loginForm["']/);
  assert.match(admin, /id=["']email["']/);
  assert.match(admin, /id=["']password["']/);
  assert.match(admin, /id=["']loginBtn["']/);

  const sessionCheck = admin.indexOf("async function verifySession");
  const identityCheck = admin.indexOf("user.id!==ADMIN_UID", sessionCheck);
  const dashboardReveal = admin.indexOf("showDashboard(user)", sessionCheck);
  assert.ok(sessionCheck >= 0, "session verification must exist");
  assert.ok(identityCheck > sessionCheck, "administrator UID must be checked after fetching the user");
  assert.ok(dashboardReveal > identityCheck, "dashboard must only be revealed after administrator UID validation");
});

test("sign-out returns the admin interface to the login screen", () => {
  assert.match(admin, /onAuthStateChange\\(\\(event,session\\)=>\\{if\\(event===["']SIGNED_OUT["']\\)showLogin\\(\\);\\}\\)/);
  assert.match(admin, /function showLogin\\s*\\(/);
});

test("admin client contains no service-role or secret-key credential patterns", () => {
  assert.doesNotMatch(admin, /service_role|SUPABASE_SERVICE_ROLE_KEY|sb_secret_[A-Za-z0-9_-]+/i);
  assert.match(admin, /sb_publishable_[A-Za-z0-9_-]+/, "browser code should use only the publishable client key");
});

test("admin inline JavaScript remains syntactically valid", () => {
  const scripts = inlineScripts(admin, "admin");
  assert.ok(scripts.length > 0, "admin page must contain its application script");
  for (const script of scripts) {
    assert.doesNotThrow(
      () => new vm.Script(script.code, { filename: script.filename }),
      script.filename + " must parse"
    );
  }
});
