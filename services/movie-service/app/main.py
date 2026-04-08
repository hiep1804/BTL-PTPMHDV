import threading
from contextlib import asynccontextmanager

import uvicorn
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app import redis_cache
from app.config import GRPC_PORT, HTTP_PORT
from app.database import Base, SessionLocal, engine, get_db
from app.grpc_servicer import serve_grpc
from app.models import Movie
from app.schemas import MovieOut
from app.seed import seed_if_empty


def _movie_to_dict(m: Movie) -> dict:
    return {
        "id": m.id,
        "title": m.title,
        "duration_minutes": m.duration_minutes,
        "rating": m.rating,
        "synopsis": m.synopsis if m.synopsis is not None else "",
    }


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_if_empty(db)
    finally:
        db.close()
    threading.Thread(target=serve_grpc, args=(GRPC_PORT,), daemon=True).start()
    yield


app = FastAPI(title="Movie Service", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/v1/movies", response_model=list[MovieOut])
def list_movies(q: str | None = None, db: Session = Depends(get_db)):
    key = redis_cache.cache_key_movie_list((q or "").strip().lower())
    cached = redis_cache.get_json(key)
    if cached is not None:
        return cached
    query = db.query(Movie).order_by(Movie.id)
    if q:
        query = query.filter(Movie.title.ilike(f"%{q}%"))
    rows = query.limit(100).all()
    payload = [_movie_to_dict(m) for m in rows]
    redis_cache.set_json(key, payload)
    return payload


@app.get("/api/v1/movies/{movie_id}", response_model=MovieOut)
def get_movie(movie_id: int, db: Session = Depends(get_db)):
    key = redis_cache.cache_key_movie(movie_id)
    cached = redis_cache.get_json(key)
    if cached is not None:
        return cached
    m = db.get(Movie, movie_id)
    if m is None:
        raise HTTPException(status_code=404, detail="Movie not found")
    payload = _movie_to_dict(m)
    redis_cache.set_json(key, payload)
    return payload


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=HTTP_PORT)
