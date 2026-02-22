"""
BananaSense P4 — Run Script
Starts both the backend (FastAPI) and frontend (Vite React) servers.

Usage:
    python run.py
"""

import subprocess
import sys
import os
import signal
import time

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
FRONTEND_DIR = os.path.join(ROOT_DIR, "frontend")
VENV_PYTHON = os.path.join(BACKEND_DIR, "venv", "bin", "python")


def main():
    processes = []

    print("🍌 BananaSense P4 — Starting...")
    print("=" * 50)

    # --- Start Backend ---
    print("🚀 Starting backend (FastAPI on :8000)...")
    backend = subprocess.Popen(
        [VENV_PYTHON, "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"],
        cwd=BACKEND_DIR,
        stdout=sys.stdout,
        stderr=sys.stderr,
    )
    processes.append(backend)

    # Give the backend a moment to load the model
    time.sleep(2)

    # --- Start Frontend ---
    print("🚀 Starting frontend (Vite on :5173)...")
    frontend = subprocess.Popen(
        ["npm", "run", "dev"],
        cwd=FRONTEND_DIR,
        stdout=sys.stdout,
        stderr=sys.stderr,
    )
    processes.append(frontend)

    print("=" * 50)
    print("🍌 BananaSense is running!")
    print("   Backend:  http://localhost:8000")
    print("   Frontend: http://localhost:5173")
    print("   Press Ctrl+C to stop all servers.")
    print("=" * 50)

    # --- Wait & handle shutdown ---
    def shutdown(signum=None, frame=None):
        print("\n🍌 Shutting down...")
        for p in processes:
            try:
                p.terminate()
            except Exception:
                pass
        for p in processes:
            try:
                p.wait(timeout=5)
            except Exception:
                p.kill()
        print("🍌 All servers stopped. Goodbye!")
        sys.exit(0)

    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)

    # Keep alive
    try:
        for p in processes:
            p.wait()
    except KeyboardInterrupt:
        shutdown()


if __name__ == "__main__":
    main()
