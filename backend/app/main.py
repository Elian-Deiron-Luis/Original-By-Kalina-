from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import EXTRA_ORIGINS, IS_PRODUCTION
from .database import Base, SessionLocal, engine
from .routes_customer import router as customer_router
from .routes_owner import router as owner_router
from .routes_public import router as public_router
from .seed import seed_if_empty


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    # Production tables come from Alembic, and production never gets demo data.
    if not IS_PRODUCTION:
        Base.metadata.create_all(bind=engine)
        with SessionLocal() as db:
            seed_if_empty(db)
    yield


app = FastAPI(title="Original By Kalina API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=EXTRA_ORIGINS,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+|https://([a-z0-9-]+\.)*vercel\.app",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(public_router, prefix="/api")
app.include_router(customer_router, prefix="/api/customer")
app.include_router(owner_router, prefix="/api/owner")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
