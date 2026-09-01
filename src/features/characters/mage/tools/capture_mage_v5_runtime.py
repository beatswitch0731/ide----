"""Small Playwright harness for reproducible Xuanshi VFX runtime evidence."""

from __future__ import annotations

import argparse
import json
import time
from pathlib import Path

from playwright.sync_api import Page, sync_playwright


CHROME_PATH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


def describe_page(page: Page) -> dict[str, object]:
    return {
        "url": page.url,
        "title": page.title(),
        "body_text": page.locator("body").inner_text()[:6000],
        "buttons": page.get_by_role("button").all_inner_texts(),
        "links": page.get_by_role("link").all_inner_texts(),
        "canvas_count": page.locator("canvas").count(),
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:5173/")
    parser.add_argument("--output-dir", required=True)
    parser.add_argument("--wait-ms", type=int, default=1800)
    parser.add_argument(
        "--scenario",
        choices=(
            "inspect",
            "mage-basic",
            "mage-s1",
            "mage-s2",
            "mage-s3",
            "mage-s3-rapid",
            "mage-s4",
        ),
        default="inspect",
    )
    parser.add_argument("--reduced-motion", action="store_true")
    args = parser.parse_args()

    output_dir = Path(args.output_dir).resolve()
    output_dir.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=CHROME_PATH,
            headless=True,
            args=["--disable-gpu-sandbox"],
        )
        # Runtime QA must measure the current Vite module graph. Blocking the
        # optional media service worker prevents a previously controlled local
        # tab from surviving with stale dynamic-import resources.
        context = browser.new_context(
            viewport={"width": 1440, "height": 900},
            service_workers="block",
        )
        page = context.new_page()
        if args.reduced_motion:
            page.emulate_media(reduced_motion="reduce")
        # The expanded VFX bundle can take longer than the old 20 s budget on
        # a cold local cache; wait for the real canvas instead of treating the
        # loading transition as a failed scenario.
        page.set_default_timeout(60000)
        console_errors: list[str] = []
        page_errors: list[str] = []
        requested_vfx_assets: list[str] = []
        page.on(
            "console",
            lambda message: console_errors.append(message.text)
            if message.type == "error"
            else None,
        )
        page.on(
            "response",
            lambda response: requested_vfx_assets.append(response.url)
            if "/xuanshi-v" in response.url
            else None,
        )
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        page.goto(args.url, wait_until="domcontentloaded")
        page.wait_for_timeout(args.wait_ms)

        if args.scenario.startswith("mage-"):
            page.get_by_text("玄 门", exact=True).click(force=True)
            page.get_by_text("练", exact=True).evaluate(
                "element => element.parentElement.parentElement.click()"
            )
            page.locator("canvas").first.wait_for(state="visible")
            page.get_by_text("跳过教程", exact=True).click()
            level_button = page.get_by_role("button", name="升级 (+Level)", exact=True)
            level_count = {
                "mage-basic": 1,
                "mage-s1": 1,
                "mage-s2": 3,
                "mage-s3": 5,
                "mage-s3-rapid": 5,
                "mage-s4": 7,
            }[args.scenario]
            for _ in range(level_count):
                level_button.click()
                page.wait_for_timeout(80)
            page.wait_for_timeout(1200)
            if args.scenario in ("mage-basic", "mage-s1", "mage-s3-rapid", "mage-s4"):
                page.get_by_role(
                    "button",
                    name="投放演武人偶 (Spawn Dummy)",
                    exact=True,
                ).click()
                page.wait_for_timeout(360)
            if args.scenario == "mage-s3-rapid":
                page.get_by_role("button", name="无冷却 (No CD)", exact=True).click()
            page.get_by_text("SANDBOX TOOLS", exact=True).evaluate(
                "element => element.closest('.absolute').style.display = 'none'"
            )
            if args.scenario == "mage-basic":
                page.mouse.move(900, 410)
                page.mouse.click(900, 410)
                for index in range(1, 11):
                    page.wait_for_timeout(120)
                    page.screenshot(
                        path=output_dir / f"basic-contact-{index:02d}.png",
                        full_page=True,
                    )
            elif args.scenario == "mage-s3-rapid":
                formation_points = (
                    (760, 350),
                    (960, 370),
                    (1010, 510),
                    (870, 610),
                    (720, 520),
                )
                for index, (x, y) in enumerate(formation_points, start=1):
                    page.mouse.move(x, y)
                    page.keyboard.press("Digit3")
                    if index == 1:
                        page.wait_for_timeout(60)
                        page.screenshot(
                            path=output_dir / "s3-landing-060ms.png",
                            full_page=True,
                        )
                        page.wait_for_timeout(100)
                        page.screenshot(
                            path=output_dir / "s3-landing-160ms.png",
                            full_page=True,
                        )
                        page.wait_for_timeout(80)
                    else:
                        page.wait_for_timeout(240)
                    page.screenshot(
                        path=output_dir / f"s3-formation-{index}.png",
                        full_page=True,
                    )
                for cycle in range(1, 6):
                    page.wait_for_timeout(1200)
                    page.screenshot(
                        path=output_dir / f"s3-field-cycle-{cycle}.png",
                        full_page=True,
                    )
                page.mouse.move(820, 300)
                page.keyboard.press("Digit3")
                page.wait_for_timeout(260)
                page.screenshot(
                    path=output_dir / "s3-formation-replace-oldest.png",
                    full_page=True,
                )
            elif args.scenario == "mage-s3":
                page.mouse.move(720, 420)
                page.keyboard.press("Digit3")
                for name, delay_ms in (
                    ("open-contact", 260),
                    ("open-chain", 360),
                    ("suppress", 520),
                ):
                    page.wait_for_timeout(delay_ms)
                    page.screenshot(path=output_dir / f"s3-{name}.png", full_page=True)
            elif args.scenario == "mage-s1":
                page.mouse.move(900, 410)
                page.keyboard.down("Digit1")
                page.wait_for_timeout(520)
                page.screenshot(path=output_dir / "s1-volley.png", full_page=True)
                page.keyboard.up("Digit1")
                for name, delay_ms in (
                    ("impact-open", 90),
                    ("impact-rise", 150),
                    ("impact-settle", 260),
                ):
                    page.wait_for_timeout(delay_ms)
                    page.screenshot(path=output_dir / f"s1-{name}.png", full_page=True)
            else:
                skill_key = {
                    "mage-s2": "Digit2",
                    "mage-s4": "Digit4",
                }[args.scenario]
                frame_plan = {
                    "mage-s2": (
                        ("open", 100),
                        ("gather", 500),
                        ("sustain", 1300),
                        ("repel", 2050),
                    ),
                    "mage-s4": (
                        ("ignite", 220),
                        ("catch", 360),
                        ("lift", 520),
                        ("orbit", 1350),
                        ("burn", 1500),
                    ),
                }[args.scenario]
                page.mouse.move(720, 420)
                page.keyboard.press(skill_key)
                capture_started_at = time.monotonic()
                for name, delay_ms in frame_plan:
                    if args.scenario == "mage-s2":
                        elapsed_ms = (time.monotonic() - capture_started_at) * 1000
                        page.wait_for_timeout(max(0, delay_ms - elapsed_ms))
                    else:
                        page.wait_for_timeout(delay_ms)
                    page.screenshot(
                        path=output_dir / f"{args.scenario[5:]}-{name}.png",
                        full_page=True,
                    )
        else:
            page.screenshot(path=output_dir / "page.png", full_page=True)

        state = describe_page(page)
        state["reduced_motion"] = args.reduced_motion
        state["console_errors"] = console_errors
        state["page_errors"] = page_errors
        state["requested_vfx_assets"] = sorted(set(requested_vfx_assets))
        (output_dir / "page-state.json").write_text(
            json.dumps(state, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        print(json.dumps(state, ensure_ascii=True, indent=2), flush=True)
        browser.close()


if __name__ == "__main__":
    main()
