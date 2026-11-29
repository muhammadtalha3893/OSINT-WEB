import json, re, sys, time, urllib.request
from playwright.sync_api import sync_playwright

BASE = "https://p770xk.vercel.app"
RESULTS = []

def check(name, ok, detail=""):
    RESULTS.append((name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + name + (" | " + detail if detail else ""))

def api(path):
    with urllib.request.urlopen(BASE + path, timeout=30) as r:
        return json.loads(r.read().decode())

health = api("/api/health")
print("HEALTH:", json.dumps(health))
ADAPTERS = health["adapters"]

def sample_counters(page):
    return page.evaluate("""() => Array.from(document.querySelectorAll('[data-stat]')).map(e => ({
        stat: e.getAttribute('data-stat'), text: e.textContent.trim(),
        target: e.getAttribute('data-target'), locked: e.getAttribute('data-locked')
    }))""")

def validate_series(series, target, suffix, is_pct=False):
    for s in series:
        t = s["text"]
        if t == "—":
            continue
        if t.startswith("-"):
            return False, f"leading dash: {t}"
        num = t.rstrip("%s")
        try:
            v = float(num)
        except ValueError:
            return False, f"unparseable: {t}"
        if v < 0:
            return False, f"negative: {t}"
        if target is not None and v > target + 1e-9:
            return False, f"overshoot: {t} > {target}"
        if is_pct and v > 100:
            return False, f"uptime above 100: {t}"
    return True, ""

with sync_playwright() as pw:
    browser = pw.chromium.launch()

    # ---------- Desktop 1440 ----------
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    page.goto(BASE + "/", wait_until="domcontentloaded")
    page.wait_for_selector("[data-testid='hero-eyebrow']")
    # sample counters through the animation
    series = {k: [] for k in ["adapters", "scans", "avg", "uptime"]}
    t0 = time.time()
    while time.time() - t0 < 4.0:
        for s in sample_counters(page):
            series[s["stat"]].append(s)
        time.sleep(0.06)
    final = {s["stat"]: s for s in sample_counters(page)}

    ok, det = validate_series(series["adapters"], ADAPTERS, "")
    check("counters: adapters never overshoot API target, no leading '-'", ok, det or f"{len(series['adapters'])} samples, max target {ADAPTERS}")
    ok, det = validate_series(series["uptime"], 100, "%", is_pct=True)
    check("counters: uptime never renders above 100%, no leading '-'", ok, det or f"{len(series['uptime'])} samples")
    ok, det = validate_series(series["scans"], health["scans_today"], "")
    check("counters: scans clamp to target", ok, det)
    ok, det = validate_series(series["avg"], None, "s")
    check("counters: avg honest (— or clamped), no leading '-'", ok, det)

    exp_avg = "—" if health["avg_scan_ms"] is None else f"{health['avg_scan_ms']/1000:.1f}s"
    exp = {"adapters": str(ADAPTERS), "scans": str(health["scans_today"]), "avg": exp_avg, "uptime": f"{health['uptime_pct']:g}%"}
    def lock_ok(k):
        if k == "avg" and health["avg_scan_ms"] is None:
            return final[k]["text"] == "—"  # honest em-dash, static
        return final[k]["text"] == exp[k] and final[k]["locked"] == "true"
    locked_ok = all(lock_ok(k) for k in exp)
    check("counters lock on exact API values", locked_ok, json.dumps({k: final[k]["text"] for k in exp}) + " expected " + json.dumps(exp))
    time.sleep(2.2)
    again = {s["stat"]: s for s in sample_counters(page)}
    check("counters never restart after lock", all(lock_ok(k) and again[k]["text"] == final[k]["text"] for k in exp))

    eyebrow = page.text_content("[data-testid='hero-eyebrow']").strip()
    check("eyebrow matches real /api/health count", eyebrow == f"LIVE — {ADAPTERS} SITE ADAPTERS ONLINE", eyebrow)

    # Footer
    footer = page.locator("[data-testid='site-footer']")
    check("footer present & visible", footer.is_visible())
    ftext = footer.inner_text()
    for col in ["Product", "Trust", "Company"]:
        check(f"footer column: {col}", col in ftext)
    for label in ["Features", "Pricing", "Docs", "API", "Adapter Status", "Ethics & Responsible Use", "Privacy Policy", "Terms of Service", "Site Opt-Out Registry", "Contact", "Status Page", "Changelog"]:
        check(f"footer link: {label}", footer.get_by_role("link", name=label, exact=True).count() >= 1)
    bottom = page.text_content("[data-testid='footer-bottom']").strip()
    check("footer bottom bar exact", bottom == "© 2026 OSINT-WEB · Consent-gated OSINT · No credential attacks ever", bottom)
    hrefs = footer.locator("a").evaluate_all("els => els.map(e => e.getAttribute('href'))")
    need = ["/ethics", "/privacy", "/terms", "/opt-out", "/contact", "/changelog"]
    check("footer hrefs include required pages", all(h in hrefs for h in need), str([h for h in need if h in hrefs]))

    # How it works badges
    cards = page.locator("[data-step-card]")
    ncards = cards.count()
    badge_counts = [cards.nth(i).locator("[data-step-badge]").count() for i in range(ncards)]
    check("step badge rendered exactly once per step", ncards == 6 and all(c == 1 for c in badge_counts), f"cards={ncards} badges={badge_counts}")
    wm = page.evaluate("""() => Array.from(document.querySelectorAll('[data-step-watermark]')).map(e => ({
        hidden: e.getAttribute('aria-hidden'), opacity: parseFloat(getComputedStyle(e).opacity) * (parseFloat(getComputedStyle(e).color.split(',').pop()) || 1)
    }))""")
    wm_ok = len(wm) == 6 and all(w["hidden"] == "true" for w in wm)
    # color alpha check: text-bright/[0.04] => rgba alpha 0.04
    wm_alpha = page.evaluate("""() => Array.from(document.querySelectorAll('[data-step-watermark]')).map(e => {
        const c = getComputedStyle(e).color;
        let m = c.match(/rgba?\\(([^)]+)\\)/);
        if (m) { const p = m[1].split(','); return p.length === 4 ? parseFloat(p[3]) : 1; }
        m = c.match(/\\/\\s*([0-9.]+)\\s*\\)/);  // color(srgb ... / a) or oklab(... / a)
        if (m) return parseFloat(m[1]);
        return 1; })""")
    check("ghost numerals are low-opacity aria-hidden watermarks", wm_ok and all(a <= 0.1 for a in wm_alpha), f"alphas={wm_alpha}")

    # Trust strip separators
    seps = page.locator("[data-strip-sep]")
    sep_visible = all(seps.nth(i).is_visible() for i in range(seps.count()))
    check("trust-strip · separators visible", seps.count() == 3 and sep_visible, f"count={seps.count()}")

    overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check("no horizontal overflow @1440", overflow <= 1, f"delta={overflow}")

    # ---------- Real scan E2E (desktop) ----------
    page.goto(BASE + "/scan", wait_until="domcontentloaded")
    page.fill("input[placeholder*='torvalds']", "torvalds")
    page.get_by_role("button", name=re.compile("Continue to consent gate")).click()
    page.wait_for_selector("text=No consent, no scan.")
    launch_btn = page.get_by_role("button", name=re.compile("I consent — start live scan"))
    check("consent gate blocks launch until checked", launch_btn.is_disabled())
    page.locator("input[type='checkbox']").check()
    launch_btn.click()
    page.wait_for_selector("text=Live scan · SSE stream", timeout=20000)
    streaming_rows = 0
    t1 = time.time()
    while time.time() - t1 < 12:
        streaming_rows = page.locator("ul li.row-in").count()
        if streaming_rows > 0:
            break
        time.sleep(0.3)
    check("SSE results stream incrementally (partial before completion)", 0 < streaming_rows < 146, f"rows while streaming = {streaming_rows}")
    page.wait_for_selector("text=Scan complete", timeout=120000)
    page.wait_for_selector("[data-testid='map-panel'], .panel", timeout=10000)
    body = page.inner_text("body")
    check("report shows audit block (who/what/when/consent)", "audit trail" in body.lower() and "v1.2-2026-11" in body)
    check("report shows honest verdicts", ("EXISTS" in body) and ("UNKNOWN" in body))
    # GitHub verdict honesty
    gh = api("/api/scans?id=" + api("/api/scans")[0]["id"])
    run = gh["run"]; results = gh["results"]
    gh_row = next((r for r in results if r["site"] == "GitHub"), None)
    check("real probe result persisted (GitHub row exists)", gh_row is not None, json.dumps(gh_row) if gh_row else "missing")
    check("scan persisted with consent & counts", run["consent"] is True and run["status"] == "completed" and len(results) > 100, f"status={run['status']} results={len(results)} E/N/U={run['exists_count']}/{run['not_found_count']}/{run['unknown_count']}")
    verdicts = {r["verdict"] for r in results}
    check("verdicts only EXISTS/NOT_FOUND/UNKNOWN", verdicts <= {"EXISTS", "NOT_FOUND", "UNKNOWN"}, str(verdicts))
    # map tab + node click (desktop panel)
    page.get_by_role("button", name=re.compile("Identity map")).click()
    page.wait_for_selector("svg[aria-label='Identity pivot map']")
    page.locator("svg g.cursor-pointer").first.click()
    page.wait_for_selector("[data-testid='map-panel'] a, [data-testid='map-panel'] dl", timeout=5000)
    check("desktop map node opens detail panel", page.locator("[data-testid='map-panel']").is_visible())
    run_id = run["id"]
    ctx.close()

    # ---------- 1024 ----------
    ctx = browser.new_context(viewport={"width": 1024, "height": 768})
    page = ctx.new_page()
    page.goto(BASE + "/", wait_until="domcontentloaded")
    page.wait_for_selector("[data-testid='site-footer']")
    overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check("no horizontal overflow @1024", overflow <= 1, f"delta={overflow}")
    ctx.close()

    # ---------- 390 mobile ----------
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page = ctx.new_page()
    page.goto(BASE + "/", wait_until="domcontentloaded")
    page.wait_for_selector("[data-testid='stats']")
    time.sleep(2.5)
    overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check("no horizontal overflow @390", overflow <= 1, f"delta={overflow}")
    boxes = page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid="stats"] .panel')).map(e => { const r = e.getBoundingClientRect(); return {x: Math.round(r.x), y: Math.round(r.y)}; })""")
    xs = sorted({b["x"] for b in boxes}); ys = sorted({b["y"] for b in boxes})
    check("mobile stats render 2×2", len(boxes) == 4 and len(xs) == 2 and len(ys) == 2, f"boxes={boxes}")
    check("footer visible on mobile", page.locator("[data-testid='site-footer']").is_visible())
    eyebrow_m = page.text_content("[data-testid='hero-eyebrow']").strip()
    h2 = api("/api/health")
    check("mobile eyebrow matches health", eyebrow_m == f"LIVE — {h2['adapters']} SITE ADAPTERS ONLINE", eyebrow_m)
    # mobile bottom sheet on report map
    page.goto(BASE + "/scan/" + run_id, wait_until="domcontentloaded")
    page.wait_for_selector("text=Audit trail", timeout=30000)
    page.get_by_role("button", name=re.compile("Identity map")).click()
    page.wait_for_selector("svg[aria-label='Identity pivot map']")
    page.locator("svg g.cursor-pointer").first.click()
    page.wait_for_selector("[data-testid='map-sheet']", timeout=5000)
    time.sleep(0.6)  # let the slide-up tween finish before measuring
    sheet = page.locator("[data-testid='map-sheet']")
    sb = sheet.bounding_box()
    check("mobile map panel is a bottom sheet", sheet.is_visible() and sb is not None and abs((sb["y"] + sb["height"]) - 844) < 4, f"sheet box={sb}")
    overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check("no horizontal overflow on mobile report", overflow <= 1, f"delta={overflow}")
    ctx.close()

    # ---------- footer routes ----------
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    routes = {"/ethics": "Ethics & Responsible Use", "/privacy": "Privacy Policy", "/terms": "Terms of Service",
              "/opt-out": "Site Opt-Out Registry", "/contact": "Contact", "/changelog": "Changelog",
              "/docs": "Methods, verdicts & API", "/pricing": "Honest tooling, honest pricing",
              "/adapters": "Site adapter registry", "/status": "Platform status", "/audit": "Audit trail & watchlist"}
    for path, heading in routes.items():
        try:
            resp = page.goto(BASE + path, wait_until="domcontentloaded")
            page.wait_for_selector(f"h1:has-text('{heading}')", timeout=15000)
            check(f"route {path} renders", resp.status == 200)
        except Exception as e:
            check(f"route {path} renders", False, str(e)[:120])
    # adapters page categorization
    page.goto(BASE + "/adapters", wait_until="domcontentloaded")
    page.wait_for_selector("table")
    page.fill("input[placeholder*='Search sites']", "Uber")
    time.sleep(0.4)
    uber_row = page.locator("table tbody tr", has_text="Uber").first.inner_text()
    check("Uber categorized as Services on adapter page", "services" in uber_row.lower(), uber_row.replace("\n", " ")[:100])
    page.fill("input[placeholder*='Search sites']", "Duolingo")
    time.sleep(0.4)
    duo_row = page.locator("table tbody tr", has_text="Duolingo").first.inner_text()
    check("Duolingo categorized as Education on adapter page", "education" in duo_row.lower(), duo_row.replace("\n", " ")[:100])
    ctx.close()
    browser.close()

# ---------- post-scan health + counters reflect new reality ----------
h3 = api("/api/health")
check("health reflects real scan (scans_today>=1, avg numeric)", h3["scans_today"] >= 1 and isinstance(h3["avg_scan_ms"], (int, float)), json.dumps({k: h3[k] for k in ("scans_today", "avg_scan_ms", "uptime_pct")}))

print("\n==== SUMMARY ====")
fails = [r for r in RESULTS if not r[1]]
print(f"{len(RESULTS) - len(fails)}/{len(RESULTS)} checks passed")
for name, ok, detail in fails:
    print("FAILED:", name, detail)
sys.exit(1 if fails else 0)