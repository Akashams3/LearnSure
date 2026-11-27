"""Database seeder entrypoint for LearnMate AI."""

from sqlalchemy.orm import Session
from app.database.connection import SessionLocal
from app.database.init_db import initialize_database, ensure_database_exists


def seed_initial_data(db: Session):
    """Seed initial database structure, topics, placement questions, and single admin."""
    initialize_database(db)


if __name__ == "__main__":
    ensure_database_exists()
    db = SessionLocal()
    try:
        seed_initial_data(db)
        print("Initial database tables and single admin created successfully.")
    finally:
        db.close()
