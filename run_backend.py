#!/usr/bin/env python
"""Run the FastAPI backend server"""
import subprocess
import sys

if __name__ == "__main__":
    try:
        subprocess.run(
            [sys.executable, "-m", "uvicorn", "backend.main:app", "--reload"],
            cwd=".",
        )
    except KeyboardInterrupt:
        print("\nShutting down...")
        sys.exit(0)
