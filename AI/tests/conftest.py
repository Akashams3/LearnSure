import os
import sys

# Ensure backend/app/ai is importable when running AI/tests from any working directory
_AI_IMPL_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..", "backend", "app", "ai")
)
if _AI_IMPL_DIR not in sys.path:
    sys.path.insert(0, _AI_IMPL_DIR)
