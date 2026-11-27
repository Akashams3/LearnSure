"""CLI script to initialize the MySQL database and create the single administrator on first run.

Usage:
    python backend/init_db.py            # Initialize database, tables, curriculum, and 1 admin
    python backend/init_db.py --reset    # Reset database so only the 1 admin remains
"""

import sys
import os

# Add backend directory to sys.path
backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.database.init_db import ensure_database_exists, initialize_database
from app.database.connection import SessionLocal

if __name__ == "__main__":
    is_reset = "--reset" in sys.argv
    print("=" * 60)
    print("LearnMate AI - Database & Administrator Bootstrapper")
    if is_reset:
        print("Mode: Resetting to clean database with 1 admin only")
    print("=" * 60)
    ensure_database_exists()
    session = SessionLocal()
    try:
        initialize_database(session, reset=is_reset)
        print("=" * 60)
        print("Initialization complete! Ready to start application.")
        print("Admin Login: admin@learnmate.ai / admin123")
        print("=" * 60)
    finally:
        session.close()
