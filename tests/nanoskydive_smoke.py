"""Exercise the public FigureAtlas demo through NanoSkydive's isolated browser.

Use the reviewed demo/playground.py from TianyuCodings/NanoSkydive commit
2b945f06a3acd4b567d4beb5f7590cbd526807ac. No user profile or model API required.
"""

import argparse
import hashlib
import importlib.util
import json
import tempfile
import time
import xml.etree.ElementTree as ET
from pathlib import Path

DRIVER_SHA256 = "8fd342a9b7edb0bb7d20a0e00d0b083a8b8a0a21f50e0369f1f18a675de225d3"
INDEX = Path(__file__).resolve().parents[1] / "index.html"
LABEL = "证据检索"


def wait(check, message):
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        result = check()
        if result:
            return result
        time.sleep(0.05)
    raise AssertionError(message)


def open_demo(driver: Path, page: Path, output: Path):
    contents = driver.read_bytes()
    if hashlib.sha256(contents).hexdigest() != DRIVER_SHA256:
        raise ValueError("Expected the reviewed NanoSkydive driver, see the commit in this file.")
    with tempfile.TemporaryDirectory(prefix="figureatlas-driver-") as folder:
        verified = Path(folder) / "playground.py"
        verified.write_bytes(contents)
        spec = importlib.util.spec_from_file_location("playground", verified)
        playground = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(playground)

    class Demo(playground.Playground):
        def load(self):
            try:
                self.chrome.call("Browser.setDownloadBehavior", behavior="allow",
                                 downloadPath=str(output))
                self.chrome.call("Page.navigate", url=page.resolve(strict=True).as_uri() + "#advanced")
                self.ready("document.querySelector('#qs-keep')?.disabled === false")
                self.fresh = True
            except Exception:
                self.close()
                raise

        def ready(self, condition):
            return wait(lambda: self.chrome.js(condition), condition)

        def click(self, selector):
            # Inspect geometry, then deliver actual mouse events through NanoSkydive.
            coords = self.ready(f"""(() => {{
                const el = document.querySelector({json.dumps(selector)});
                if (!el || el.disabled) return null;
                el.scrollIntoView({{block: 'nearest'}});
                const r = el.getBoundingClientRect();
                const x = Math.round(r.x+r.width/2), y = Math.round(r.y+r.height/2);
                return el.contains(document.elementFromPoint(x,y)) ? [x,y] : null;
            }})()""")
            self.act("click", coords)

        def drawing(self, view):
            self.click(f"[data-view={view}]")
            self.ready(f"document.querySelector('[data-view={view}]').ariaPressed === 'true'")
            return self.ready("document.querySelector('#drawing').naturalWidth && "
                              "decodeURIComponent(document.querySelector('#drawing').src.split(',')[1])")

    return Demo(width=1340, height=1050)


def exercise(env, output, research):
    # Use only the generated practice cards in the driver's fresh browser profile.
    env.ready("document.querySelector('#qs-source').value === 'practice'")
    env.key("ArrowRight", 39)
    env.ready("document.querySelector('#qs-yes').textContent === '1'")
    env.key("z", 90)
    env.ready("document.querySelector('#qs-yes').textContent === '0'")
    for pos in range(50):
        env.ready(f"document.querySelector('#qs-index').textContent === '{pos + 1} / 50' && "
                  "!document.querySelector('#qs-keep').disabled")
        if pos % 3 == 0:
            env.key("ArrowRight", 39)
        else:
            env.key("ArrowLeft", 37)
    env.ready("document.querySelector('#qs-yes').textContent === '17' && "
              "document.querySelector('#qs-no').textContent === '33'")
    env.click("#qs-more")
    env.ready("document.querySelector('#qs-index').textContent === '1 / 10'")
    env.click("[data-tab=explore]")
    env.ready("document.querySelectorAll('#ex-drafts article').length === 3")
    env.click("[data-tab=shelf]")
    env.ready("document.querySelector('#vc-preview')?.naturalWidth > 0 && "
              "document.querySelector('#vc-id').textContent === 'fluent-bear'")
    env.click("[data-tab=desk]")
    env.ready("document.querySelector('#d-preview')?.naturalWidth > 0")
    env.click("#d-types button[value=nested]")
    env.ready("document.querySelector('#d-heading').textContent.includes('双层环形图')")
    env.click("#d-schemes button:nth-child(2)")
    env.ready("document.querySelector('#d-color-0').value === '#574490'")
    env.click("#d-undo")
    env.ready("document.querySelector('#d-color-0').value === '#164576'")
    env.click("#d-redo")
    env.ready("document.querySelector('#d-color-0').value === '#574490'")
    (output / "design.jpg").write_bytes(env.observe())
    env.click("[data-tab=studio]")
    env.ready("document.querySelector('#drawing')?.naturalWidth > 0")
    (output / "before.jpg").write_bytes(env.observe())
    env.click("#term")
    env.act("type", [LABEL])
    original = env.drawing("now")
    offer = env.drawing("offer")
    if LABEL not in original or offer == original:
        raise AssertionError("The proposal should differ from the renamed initial SVG")
    env.click("#accept")
    if env.drawing("now") != offer:
        raise AssertionError("Accept should apply the exact proposal")
    env.click("#undo")
    if env.drawing("now") != original or env.drawing("offer") != offer:
        raise AssertionError("Undo should restore the original and proposal")
    env.click("#lock-1")
    env.ready("document.querySelector('#lock-1').ariaPressed === 'true'")
    env.click("#figures button:nth-child(2)")
    method = env.drawing("offer")
    if "#184876" not in method or "#087966" not in method or LABEL not in method:
        raise AssertionError("The method figure lost the locked palette or manual name")
    env.click("#accept")
    if env.drawing("now") != method:
        raise AssertionError("The accepted method figure changed")
    (output / "after.jpg").write_bytes(env.observe())
    env.click("#svg")
    svg = wait(lambda: next(output.glob("*.svg"), None), "Missing SVG download")
    if svg.read_text(encoding="utf-8") != method:
        raise AssertionError("SVG download did not match the visible figure")
    root = ET.parse(svg).getroot()
    groups = root.findall(".//{*}g[@id]")
    if (root.find(".//{*}g[@id='lookup']") is None or
            LABEL not in [text.text for text in root.findall(".//{*}text")]):
        raise AssertionError("Missing editable module or text")
    env.click("[data-tab=gallery]")
    env.ready("document.querySelector('#ga-image')?.naturalWidth")
    env.click("[data-choice=keep]")
    env.ready("document.querySelector('#ga-badge').textContent === '手选'")
    env.click("#ga-use")
    env.ready("document.querySelector('#d-color-0').value === '#184876'")
    if research:
        env.click("[data-tab=research]")
        env.ready("document.querySelectorAll('#benchTable tbody tr').length === 5")
        previous = env.ready("document.querySelector('#case').textContent")
        env.click("#nextCase")
        env.ready("document.querySelector('#case').textContent !== " + json.dumps(previous))
    return {"driver": "NanoSkydive Playground", "rename": LABEL, "accept": True,
            "undo": True, "locked_palette": True, "export": svg.name,
            "named_groups": len(groups), "gallery": True, "research": research,
            "practice_votes": 50, "review_queue": 10, "variants": 3, "mascot": True,
            "nested_chart": True, "palette_transfer": True, "revision_redo": True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--driver", type=Path, required=True)
    parser.add_argument("--page", type=Path, default=INDEX)
    parser.add_argument("--output", type=Path, help="Empty directory for screenshots and SVG")
    parser.add_argument("--research", action="store_true", help="Also test the research view")
    args = parser.parse_args()
    output = (args.output or Path(tempfile.mkdtemp(prefix="figureatlas-"))).resolve()
    output.mkdir(parents=True, exist_ok=True)
    if any(output.iterdir()):
        parser.error("Choose a new or empty --output directory")
    print(f"Artifacts in {output}")
    env = open_demo(args.driver, args.page, output)
    try:
        report = exercise(env, output, args.research)
        summary = json.dumps(report, ensure_ascii=False, indent=2)
        (output / "report.json").write_text(summary + "\n", encoding="utf-8")
        print(summary)
    except Exception:
        try:
            (output / "failure.jpg").write_bytes(env.observe())
        except Exception:
            pass  # Preserve the original failure if Chrome has already exited.
        raise
    finally:
        env.close()


if __name__ == "__main__":
    main()
