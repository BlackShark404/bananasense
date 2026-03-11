from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .model_loader import load_model
from .routes import router as api_router
from .websocket_handler import router as ws_router
from .iot_routes import router as iot_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the AI model on startup."""
    print("🍌 BananaSense Backend Starting...")
    load_model()
    print("🍌 Model ready. Server is live!")
    yield
    print("🍌 BananaSense Backend Shutting Down...")


app = FastAPI(
    title="BananaSense API",
    description="Real-time banana ripeness detection using YOLOv26n",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routes
app.include_router(api_router)
app.include_router(ws_router)
app.include_router(iot_router)
