"""Run after npm run build with Python Playwright and Chromium installed."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Static, directory="out"))
Thread(target=server.serve_forever, daemon=True).start()
origin = f"http://127.0.0.1:{server.server_port}"


def local_page(width):
    page = browser.new_page(viewport={"width": width, "height": 780}, reduced_motion="reduce")
    page.set_default_timeout(6000)
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
    page.on("pageerror", lambda e: errors.append(str(e)))
    return page


def visit(path):
    page.goto(origin + path, wait_until="domcontentloaded")
    page.locator("main").wait_for()
    fits()


def fits():
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), page.url


def click(name):
    page.get_by_role("button", name=name, exact=True).click()
    fits()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    errors = []
    for width in [360, 390, 430, 1440]:
        page = local_page(width)
        visit("/")
        page.get_by_text("Try without a wallet", exact=True).first.click()
        click("Try a deposit")
        page.get_by_role("spinbutton").fill("1545.51")
        click("Review deposit")
        page.get_by_text("$0.01 over", exact=False).wait_for()
        page.keyboard.press("Escape")
        assert not page.locator("dialog").is_visible()
        for name in ["Try a deposit", "Use maximum", "Review deposit", "Add the $500 bill"]:
            click(name)
        assert "1,045.50" in page.locator("dialog").inner_text()
        click("Review deposit")
        click("Confirm deposit")
        page.get_by_text("View testnet evidence").wait_for()
        assert "7,275.00" in page.locator(".practice").inner_text()
        click("Pay $5,775 in sample bills")
        page.get_by_text("The studio paid every bill.").wait_for()
        assert "$1,500.00" in page.locator(".practice-intro").inner_text()
        page.get_by_text("Start over").click()
        page.get_by_text("Try a deposit", exact=True).wait_for()
        assert "1,545.50" in page.locator(".practice").inner_text()
        for route in ["overview", "savings", "payments", "wallet", "settings",
                      "activity", "simulator", "escrow", "guide"]:
            visit("/" + route + "/")
        print("Exercise, reset and layout passed", width, flush=True)
        page.close()

    page = local_page(360)
    visit("/payments/")
    click("Add payment")
    page.get_by_label("Description").fill("Studio invoice")
    page.get_by_label("Amount (USDC)").fill("30")
    click("Schedule payment")
    page.get_by_text("Studio invoice", exact=False).first.click()
    click("Confirm demo payment")
    visit("/activity/")
    page.locator("#history").get_by_text("Studio invoice", exact=False).wait_for()
    visit("/savings/")
    click("Withdraw")
    page.get_by_label("Amount (USDC)").fill("5")
    click("Review withdrawal")
    click("Confirm withdrawal")
    visit("/activity/")
    page.locator("#history").get_by_text("Withdraw", exact=False).wait_for()
    page.evaluate("localStorage.setItem('floatline3-demo','broken')")
    visit("/overview/")
    page.get_by_text("Workspace unavailable").wait_for()
    assert page.evaluate("localStorage.getItem('floatline3-demo')") == "broken"
    page.close()

    page = local_page(360)
    page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})")
    visit("/overview/")
    page.get_by_text("Workspace unavailable").wait_for()
    visit("/try/")
    click("Try a deposit")
    page.close()

    # Synthetic account, all external requests blocked. Never sign or submit.
    page = local_page(360)
    visit("/wallet/")
    page.evaluate("localStorage.setItem('floatAddress','G'+'A'.repeat(55))")
    visit("/wallet/")
    page.get_by_text("Before you deposit").wait_for()
    page.get_by_text("Could not load Stellar balances", exact=False).first.wait_for()
    fits()
    visit("/settings/")
    page.get_by_text("Your saved reserve could not be verified.", exact=False).wait_for()
    assert page.get_by_role("spinbutton").count() == 0
    page.close()

    # Replace only the dynamic network module. A different browser has saved
    # a larger total. An unchecked warning must never reach transaction prep.
    page = local_page(360)
    page.route("**/workspace/stellar-*.js", lambda r: r.fulfill(
        content_type="application/javascript",
        body="""
          export async function checkExtension(){return 'account'}
          export async function balances(){return {cash:100000,xlm:1,apy:0,util:0}}
          export async function readDepositPlan(){
            return {cash:'10000000000',reserve:'2000000000',due:'5500000000'}
          }
          export async function transact(){throw Error('Stopped at synthetic signer')}
        """))
    visit("/wallet/")
    page.evaluate("localStorage.setItem('floatAddress','G'+'A'.repeat(55))")
    visit("/wallet/")
    page.get_by_text("Switch to this account").wait_for()
    click("Review bill total")
    click("Lower total to $0.00")
    page.get_by_text("Check all unpaid bills", exact=False).wait_for()
    page.get_by_role("checkbox").check()
    click("Lower total to $0.00")
    page.get_by_text("Stopped at synthetic signer").wait_for()
    assert not errors, errors
    print("Demo payments, withdrawal, storage and offline recovery passed")
    browser.close()
server.shutdown()
