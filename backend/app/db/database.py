from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

# PostgreSQL's default driver changed in SQLAlchemy 2.1. The application ships
# psycopg2-binary, so select it explicitly for existing postgresql:// URLs.
database_url = make_url(settings.DATABASE_URL)
if database_url.drivername == "postgresql":
    database_url = database_url.set(drivername="postgresql+psycopg2")

engine = create_engine(
    database_url,
    connect_args=connect_args,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    """Abre una sesión de SQLAlchemy para una petición y la cierra al terminar.
    Devuelve la sesión al endpoint que la pide con Depends.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
