"""Test the WebKit engine against checked-in assets and pinned Bootstrap."""
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import expect, sync_playwright
from browser_smoke import ROOT, QuietHandler, DEPENDENCIES
import re


def within_viewport(locator, width):
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    assert box is not None
    assert box["x"] >= -2 and box["x"] + box["width"] <= width + 2, f"Control clipped at {width}px: {box}"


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
                browser = playwright.webkit.launch(headless=True)
                for width in (320, 768, 1440):
                    context = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce")
                    context.route("**/*", route_request)
                    page = context.new_page()
                    errors = []
                    page.on("pageerror", lambda error: errors.append(str(error)))
                    page.goto(origin + "/?lang=ar#services", wait_until="domcontentloaded")
                    expect(page.locator("html")).to_have_attribute("lang", "ar")
                    expect(page.locator("html")).to_have_attribute("dir", "rtl")
                    expect(page.locator("#hero-video")).not_to_have_attribute("src", re.compile(".+"))
                    if width < 992:
                        toggler = page.locator(".navbar-toggler")
                        within_viewport(toggler, width)
                        toggler.click()
                        expect(toggler).to_have_attribute("aria-expanded", "true")
                    page.locator("#languageDropdown").click()
                    page.locator('.lang-select[data-lang="en"]').click()
                    expect(page.locator("html")).to_have_attribute("dir", "ltr")
                    assert "lang=en" in page.url
                    evidence = page.get_by_role("link", name="Water and sewage network photos")
                    within_viewport(evidence, width)
                    evidence.click()
                    expect(page.locator("#magnified-project-title")).to_contain_text("Water and sewage")
                    expect(page.locator("#magnified-image")).to_have_attribute("src", re.compile(r"Water and sewage networks works/"))
                    expect(page.locator("#gallery-photo-status")).to_contain_text("Image 1 of ")
                    page.locator("#close-magnified").click()
                    expect(page.locator("#magnified-gallery")).to_be_hidden()
                    expect(evidence).to_be_focused()
                    picker = page.get_by_label("Browse project photos")
                    within_viewport(picker, width)
                    picker.select_option("jeddah")
                    gallery_button = page.get_by_role("button", name="View photos")
                    within_viewport(gallery_button, width)
                    gallery_button.click()
                    expect(page.locator("#gallery-photo-status")).to_have_text("Image 1 of 1")
                    expect(page.locator(".next-btn")).to_be_disabled()
                    page.locator("#close-magnified").click()
                    assert not page.locator("form.form").evaluate("(form) => form.checkValidity()")
                    expect(page.locator("#contact-draft-note")).to_contain_text("does not send")
                    expect(page.locator('form.form button[type="submit"]')).to_have_count(0)
                    assert not errors, f"Unexpected WebKit errors at {width}px: {errors}"
                    context.close()
                    print(f"ALTC WebKit smoke passed at {width}px")
                browser.close()
        finally:
            server.shutdown()
            thread.join()


if __name__ == "__main__":
    run()
