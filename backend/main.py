"""
App entrypoint.

NOTE for merge with Squad A: this currently only registers Squad B's routers
(ai_review, collaboration). When merging, add:
    from modules.auth.router import router as auth_router
    from modules.debs.router import router as debs_router
    app.include_router(auth_router)
    app.include_router(debs_router)
"""
from fastapi import FastAPI

from modules.ai_review.router import router as ai_review_router
from modules.collaboration.router import router as collaboration_router

app = FastAPI(title="NexDB AI", version="0.1.0")

app.include_router(ai_review_router)
app.include_router(collaboration_router)


@app.get("/health")
async def health():
    return {"status": "ok"}
