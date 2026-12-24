"""Exercise actual browser DOM, language selection, navigation and galleries locally."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
import re
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BOOTSTRAP = Path(os.environ["BROWSER_DEPS"]) / "node_modules/bootstrap/dist"
DEPENDENCIES = {
    "https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css": (BOOTSTRAP / "css/bootstrap.min.css", "text/css"),
    "https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js": (BOOTSTRAP / "js/bootstrap.bundle.min.js", "application/javascript"),
}


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def run():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT))) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        origin = f"http://127.0.0.1:{server.server_port}"

        def route_request(route):
            url = route.request.url
            if url.startswith(origin + "/"):
                route.continue_()
            elif url in DEPENDENCIES:
                asset, content_type = DEPENDENCIES[url]
                route.fulfill(path=str(asset), content_type=content_type)
            else:
                route.abort()

        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(headless=True)
                for size in [{"width": 1440, "height": 900}, {"width": 390, "height": 844}]:
                    context = browser.new_context(viewport=size, reduced_motion="reduce")
                    # Serve the exact existing Bootstrap version locally; block every other external request.
                    context.route("**/*", route_request)
                    page = context.new_page()
                    errors = []
                    page.on("pageerror", lambda error: errors.append(getattr(error, "stack", None) or str(error)))
                    page.goto(origin + "/", wait_until="domcontentloaded")
                    expect(page.locator("html")).to_have_attribute("lang", "en")
                    page.keyboard.press("Tab")
                    expect(page.get_by_role("link", name="Skip to main content")).to_be_focused()
                    page.keyboard.press("Enter")
                    expect(page.get_by_role("main")).to_be_focused()
                    expect(page.get_by_role("navigation", name="Primary navigation")).to_have_count(1)

                    expect(page.locator("#hero .lang-video")).to_have_count(1)
                    expect(page.locator("#hero-video")).to_have_attribute("poster", "assets/bg.jpeg")
                    assert page.locator("#hero-video").get_attribute("src") is None
                    assert page.locator("video").evaluate_all("(videos) => videos.every(v => v.paused)")
                    expect(page.locator("#handwriting-animation")).to_be_visible()
                    assert page.locator("#handwriting-animation").evaluate("(h) => h.offsetWidth > 0")
                    page.emulate_media(reduced_motion="no-preference")
                    expect(page.locator("#hero-video")).to_have_attribute("src", "assets/bg-home-en.mp4")
                    page.emulate_media(reduced_motion="reduce")
                    expect(page.locator("#hero-video")).not_to_have_attribute("src", re.compile(".+"))

                    if size["width"] == 390:
                        toggler = page.locator(".navbar-toggler")
                        toggler.click()
                        expect(page.locator("#navbarNav")).to_have_class(re.compile(r"\bshow\b"))
                        expect(toggler).to_have_attribute("aria-expanded", "true")
                        page.keyboard.press("Escape")
                        expect(page.locator("#navbarNav")).not_to_have_class(re.compile(r"\b(?:show|collapsing)\b"))
                        expect(toggler).to_have_attribute("aria-expanded", "false")
                        expect(toggler).to_be_focused()
                        toggler.click()
                        expect(page.locator("#navbarNav")).to_have_class(re.compile(r"\bshow\b"))

                        page.locator('.navbar-nav a[href="#services"]').click()
                        expect(page.locator("#navbarNav")).not_to_have_class(re.compile(r"\b(?:show|collapsing)\b"))
                        toggler.click()
                    for locale in ["ar", "es", "zh", "en"]:
                        # Mobile menu closes when a language is selected.
                        if size["width"] == 390 and not page.locator("#languageDropdown").is_visible():
                            toggler.click()
                        page.locator("#languageDropdown").click()
                        page.locator(f'.lang-select[data-lang="{locale}"]').click()
                        expect(page.locator("html")).to_have_attribute("lang", locale)
                        skip_names = {"ar": "انتقل إلى المحتوى الرئيسي", "es": "Ir al contenido principal", "zh": "跳转到主要内容", "en": "Skip to main content"}
                        nav_names = {"ar": "التنقل الرئيسي", "es": "Navegación principal", "zh": "主导航", "en": "Primary navigation"}
                        expect(page.get_by_role("link", name=skip_names[locale])).to_have_count(1)
                        expect(page.get_by_role("navigation", name=nav_names[locale])).to_have_count(1)

                        expect(page.locator("html")).to_have_attribute("dir", "rtl" if locale == "ar" else "ltr")
                        assert page.locator("#hero-video").get_attribute("src") is None
                        page.emulate_media(reduced_motion="no-preference")
                        expect(page.locator("#hero-video")).to_have_attribute("src", "assets/bg-home-ar.mp4" if locale == "ar" else "assets/bg-home-en.mp4")
                        page.emulate_media(reduced_motion="reduce")
                        expect(page.locator("#hero-video")).not_to_have_attribute("src", re.compile(".+"))
                        expect(page.locator("#hero .lang-video")).to_have_count(1)

                    assert "lang=en" in page.url
                    page.go_back()
                    expect(page.locator("html")).to_have_attribute("lang", "zh")
                    page.go_forward()
                    expect(page.locator("html")).to_have_attribute("lang", "en")
                    page.goto(origin + "/?lang=ar#services", wait_until="domcontentloaded")
                    expect(page.locator("html")).to_have_attribute("lang", "ar")
                    expect(page.locator('.lang-select[data-lang="en"]')).to_have_attribute("href", origin + "/?lang=en#services")
                    page.goto(origin + "/?lang=en#services", wait_until="domcontentloaded")
                    expect(page.locator("html")).to_have_attribute("lang", "en")
                    assert page.locator("body").evaluate("(body) => body.style.fontFamily") == ""
                    expect(page.locator("#services")).to_have_count(1)
                    expect(page.locator("#services .service-overview-card")).to_have_count(3)
                    # Dispatch to the moving orbit thumbnail to test its browser handler without a timing-sensitive pointer.
                    opener = page.locator('.orbit-project:has(img[data-project="water"])')
                    opener.press("Enter")
                    expect(page.locator("#magnified-gallery")).to_be_visible()
                    expect(page.locator("#magnified-project-title")).to_contain_text("Water and sewage")
                    expect(page.locator("#magnified-image")).to_have_attribute("src", re.compile(r"Water and sewage networks works/"))
                    expect(page.locator("#magnified-project-title")).to_be_focused()
                    expect(opener).to_have_attribute("aria-expanded", "true")
                    page.keyboard.press("Escape")
                    expect(opener).to_be_focused()
                    expect(opener).to_have_attribute("aria-expanded", "false")
                    expect(page.locator("#magnified-gallery")).to_be_hidden()

                    picker = page.get_by_label("Browse project photos")
                    expect(picker.locator("option")).to_have_count(6)
                    picker.select_option("jeddah")
                    gallery_button = page.get_by_role("button", name="View photos")
                    gallery_button.click()
                    expect(page.locator("#gallery-photo-status")).to_have_text("Image 1 of 1")
                    expect(page.locator(".prev-btn")).to_be_disabled()
                    expect(page.locator(".next-btn")).to_be_disabled()
                    page.keyboard.press("Escape")
                    expect(gallery_button).to_be_focused()
                    picker.select_option("water")
                    gallery_button.click()
                    expect(page.locator("#gallery-photo-status")).to_contain_text("Image 1 of ")
                    page.locator(".next-btn").click()
                    expect(page.locator("#gallery-photo-status")).to_contain_text("Image 2 of ")
                    page.keyboard.press("Escape")
                    expect(page.locator("#magnified-gallery")).to_be_hidden()
                    expect(gallery_button).to_be_focused()
                    service_link = page.get_by_role("link", name="Water and sewage network photos")
                    service_link.click()
                    expect(service_link).to_have_attribute("aria-expanded", "true")
                    expect(page.locator("#magnified-project-title")).to_contain_text("Water and sewage")
                    expect(page.locator("#magnified-image")).to_have_attribute("src", re.compile(r"Water and sewage networks works/"))
                    page.keyboard.press("Escape")
                    expect(service_link).to_be_focused()
                    expect(service_link).to_have_attribute("aria-expanded", "false")
                    project_videos = page.locator("#projects video[data-project-src]")
                    expect(project_videos).to_have_count(5)
                    assert project_videos.evaluate_all("(videos) => videos.every(v => !v.hasAttribute('src') && v.paused)")
                    page.emulate_media(reduced_motion="no-preference")
                    page.locator("#projects").scroll_into_view_if_needed()
                    expect(page.locator("#projects video[src]")).to_have_count(1)
                    active = page.locator(".project-slide.active video")
                    expect(active).to_have_attribute("src", re.compile(r"assets/bg-new.*\.mp4"))
                    first = active.get_attribute("src")
                    page.locator(".project-next").click()
                    expect(page.locator("#projects video[src]")).to_have_count(1)
                    expect(active).not_to_have_attribute("src", first)
                    page.locator("#hero").scroll_into_view_if_needed()
                    expect(page.locator("#projects video[src]")).to_have_count(0)
                    page.emulate_media(reduced_motion="reduce")
                    assert not page.locator("form.form").evaluate("(form) => form.checkValidity()")
                    context.grant_permissions(["clipboard-read", "clipboard-write"], origin=origin)
                    page.locator("#contact-name").fill("Sample visitor")
                    page.locator("#contact-email").fill("sample@example.test")
                    page.locator("#contact-message").fill("Synthetic inquiry — no delivery")
                    page.get_by_role("button", name="Copy enquiry draft").click()
                    expect(page.locator("#contact-draft-status")).to_have_text("Draft copied. No message was sent.")
                    assert "Synthetic inquiry" in page.evaluate("navigator.clipboard.readText()")

                    assert not errors, f"{size}: unexpected JS errors: {errors}"
                    page.goto(origin + "/landing-page.html", wait_until="domcontentloaded")
                    expect(page.locator('a[download][href="assets/Afkar_Al_Tatweer_Profile.pdf"]')).to_have_count(1)
                    context.close()
                    print(f"ALTC browser smoke passed at {size['width']}px")
                # Bootstrap is an external dependency; make the links usable when its CDN fails.
                fallback = browser.new_context(viewport={"width": 320, "height": 844}, reduced_motion="reduce")
                fallback.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") else route.abort())
                fallback_page = fallback.new_page()
                fallback_page.goto(origin + "/?lang=en", wait_until="domcontentloaded")
                expect(fallback_page.locator(".navbar-toggler")).to_be_hidden()
                expect(fallback_page.get_by_role("navigation", name="Primary navigation").get_by_role("link", name="Services")).to_be_visible()
                expect(fallback_page.locator('.lang-select[data-lang="ar"]')).to_be_visible()
                fallback_page.locator('.lang-select[data-lang="ar"]').click()
                expect(fallback_page.locator("html")).to_have_attribute("lang", "ar")
                expect(fallback_page.locator("html")).to_have_attribute("dir", "rtl")
                fallback.close()
                # With all scripting disabled, English content and direct section links still work.
                no_js = browser.new_context(java_script_enabled=False, viewport={"width": 320, "height": 844}, reduced_motion="reduce")
                no_js.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") else route.abort())
                no_js_page = no_js.new_page()
                no_js_page.goto(origin + "/", wait_until="domcontentloaded")
                expect(no_js_page.get_by_role("navigation", name="Primary navigation").get_by_role("link", name="Services")).to_be_visible()
                expect(no_js_page.locator(".navbar-toggler")).to_be_hidden()
                no_js.close()
                browser.close()
        finally:
            server.shutdown()
            thread.join()


if __name__ == "__main__":
    run()
