"""Exercise the shipped panel and sample using the locally installed Chrome or Edge."""
import json
import mimetypes
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import threading
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = r"""
(async () => {
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const element = selector => document.querySelector(selector);
  async function until(test, label, timeout = 10000) {
    const end = Date.now() + timeout;
    while (!test()) {
      if (Date.now() > end) throw Error(label + " / " + element("#message").textContent);
      await pause(35);
    }
  }
  await until(() => element("#artboard").options.length, "loading sample");
  element("[data-mode=shapeKeys]").click();
  const selected = element("#sequence-source .on").dataset.source;
  if (selected !== "machine") throw Error("Wrong transition source: " + selected);
  const setting = element("#sequence-inputs select[aria-label=Active]");
  if (!setting) throw Error("Missing authored boolean input");
  element("#step-seconds").value = "0.7";
  element("#sequence-inputs button").click();
  for (const value of ["true", "false"]) {
    setting.value = value;
    setting.parentNode.querySelector("button").click();
  }
  const canvas = element("#preview");
  function colorAtThumb() {
    const ctx = canvas.getContext("2d"), rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let purple = 0, green = 0;
    for (let i = 0; i < rgba.length; i += 16) {
      if (rgba[i+3] < 240) continue;
      if (rgba[i+2] > 230 && rgba[i] > 150 && rgba[i+1] < 205) purple++;
      if (rgba[i+1] > 230 && rgba[i] > 150 && rgba[i+2] < 170) green++;
    }
    return purple > 80 ? "Rest" : green > 80 ? "Active" : "";
  }
  for (const state of ["Rest", "Active", "Rest"]) await until(() => colorAtThumb() === state, state);
  return {artboard: element("#artboard").selectedOptions[0].text, source:selected, sequence:"Rest → Active → Rest"};
})().then(result => fetch("/result", {method:"POST", body:JSON.stringify(result)}),
          error => fetch("/result", {method:"POST", body:JSON.stringify({error:String(error)})}));
"""
result = {}
finished = threading.Event()


class Panel(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/signal.riv":
            target = ROOT / "examples/signal-switch.riv"
        else:
            target = (ROOT / "extension" / path.lstrip("/")).resolve()
            if ROOT / "extension" not in target.parents:
                self.send_error(404)
                return
        if not target.is_file():
            self.send_error(404)
            return
        data = target.read_bytes()
        if path == "/index.html":
            data = data.replace(b"</body>", b"<script>" + SCRIPT.encode() + b"</script></body>")
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(target.name)[0] or "application/octet-stream")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path != "/result":
            self.send_error(404)
            return
        result.update(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
        self.send_response(204)
        self.end_headers()
        finished.set()


@contextmanager
def browser_profile():
    path = tempfile.mkdtemp(prefix="rive2ae-preview-")
    try:
        yield path
    finally:
        shutil.rmtree(path, ignore_errors=True)


def main():
    candidates = [
        os.environ.get("CHROME_PATH"), shutil.which("google-chrome"), shutil.which("chromium"),
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ]
    for key in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"):
        base = os.environ.get(key)
        if base:
            candidates.extend(str(Path(base) / p) for p in (
                "Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe"))
    browser = next((path for path in candidates if path and Path(path).is_file()), None)
    if not browser:
        raise SystemExit("No Chrome or Edge installation found. Set CHROME_PATH.")
    with ThreadingHTTPServer(("127.0.0.1", 0), Panel) as server, browser_profile() as profile:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/index.html?locale=en&sample=/signal.riv"
        with subprocess.Popen([browser, "--headless", "--disable-gpu", "--disable-background-networking",
                               "--host-resolver-rules=MAP fonts.googleapis.com ~NOTFOUND",
                               "--no-first-run", "--user-data-dir=" + profile, url],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as process:
            try:
                if not finished.wait(45):
                    raise RuntimeError("Panel preview timed out")
                if "error" in result:
                    raise RuntimeError(result["error"])
                print(json.dumps(result, ensure_ascii=True))
            finally:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                server.shutdown()


if __name__ == "__main__":
    main()
