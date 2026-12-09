import os
import secrets
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from . import auth, routes
from .database import Base, SessionLocal, engine
from .seed import link_demo_accounts, load_sample_data

STATIC = Path(__file__).parents[1] / "static"


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        load_sample_data(db)
        link_demo_accounts(db)
    yield


app = FastAPI(title="MediCore API", lifespan=lifespan)
app.add_middleware(
    SessionMiddleware,
    secret_key=os.getenv("SECRET_KEY") or secrets.token_hex(),
    https_only=os.getenv("HTTPS_ONLY") == "1",
)


@app.exception_handler(RequestValidationError)
def validation_error(request: Request, exc: RequestValidationError):
    # one readable message instead of the full pydantic list
    error = exc.errors()[0]
    field = str(error["loc"][-1]).replace("_", " ")
    message = error["msg"].removeprefix("Value error, ")
    return JSONResponse(status_code=422, content={"detail": f"{field.capitalize()}: {message}"})


app.include_router(auth.router)
app.include_router(routes.router)

# the built frontend, when deployed as one service
if STATIC.exists():
    app.mount("/", StaticFiles(directory=STATIC, html=True), name="static")
