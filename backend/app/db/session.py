from pathlib import Path
from sqlmodel import create_engine, Session
from app.core.config import settings

ROOT_DIR = Path(__file__).resolve().parents[3]
SQLITE_DB_PATH = ROOT_DIR / "musicapp.db"

db_url = settings.database_url
if db_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
    engine = create_engine(db_url, echo=False, connect_args=connect_args)
else:
    try:
        test_engine = create_engine(db_url, echo=False)
        with test_engine.connect() as conn:
            pass
        engine = test_engine
    except Exception as e:
        sqlite_url = f"sqlite:///{SQLITE_DB_PATH.as_posix()}"
        print(f"[Database] Postgres offline ({e}). Falling back to SQLite: {sqlite_url}")
        connect_args = {"check_same_thread": False}
        engine = create_engine(sqlite_url, echo=False, connect_args=connect_args)

def get_session():
    with Session(engine) as session:
        yield session
