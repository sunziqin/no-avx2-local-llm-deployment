import subprocess
import sys
import os
import time
import webbrowser
from pathlib import Path


ROOT = Path(__file__).resolve().parent
WAKE = ROOT / "wake_model_server.bat"
WEBUI = ROOT / "webui_proxy.py"


def run_bat(path, model_path=None):
    cmd = ["cmd", "/c", str(path)]
    if model_path:
        cmd.append(str(model_path))
    return subprocess.call(cmd)


def start_webui(port=7860, llama_port=8080):
    python = sys.executable
    return subprocess.Popen(
        [python, str(WEBUI), "--port", str(port), "--llama-port", str(llama_port)],
        cwd=str(ROOT),
        creationflags=0x08000000,
    )


def wait_health(port=7860, timeout=20):
    import urllib.request
    for _ in range(timeout):
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=2):
                return True
        except Exception:
            time.sleep(1)
    return False


def main():
    model = None
    if len(sys.argv) > 1:
        model = Path(sys.argv[1]).resolve()

    code = run_bat(WAKE, model)
    if code != 0:
        print("Failed to start model server.")
        input("Press Enter to exit...")
        return

    port = 7860
    proc = start_webui(port=port)
    if not wait_health(port=port, timeout=20):
        try:
            proc.terminate()
        except Exception:
            pass
        port = 7861
        proc = start_webui(port=port)
        if not wait_health(port=port, timeout=20):
            print("Failed to start Web UI.")
            input("Press Enter to exit...")
            return

    webbrowser.open(f"http://127.0.0.1:{port}")
    print("Web UI started.")
    print("Close this window to exit.")
    try:
        proc.wait()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

