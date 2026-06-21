import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.routes import auth, contacts

app = FastAPI(
    title="Smart Contact CRM API",
    description="Production-grade REST API backend for the Smart Contact CRM application.",
    version="1.0.0"
)

# Setup CORS middleware with dynamic domain origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure upload directory is initialized
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

# Mount uploaded profile images to be served statically
app.mount(
    f"/{settings.UPLOAD_DIR}", 
    StaticFiles(directory=settings.UPLOAD_DIR), 
    name="uploads"
)

# Register routers
app.include_router(auth.router)
app.include_router(contacts.router)

@app.get("/")
def api_root():
    """Verify backend health status."""
    return {
        "status": "healthy",
        "service": "Smart Contact CRM API",
        "origins": settings.ALLOWED_ORIGINS
    }
