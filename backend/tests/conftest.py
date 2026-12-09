import pytest
from app.db.database import Base, engine
import app.models.models  # noqa: F401 - ensure all SQLAlchemy models are registered


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    """Ensure SQLite tables exist before running API tests."""
    Base.metadata.create_all(bind=engine)
    yield
