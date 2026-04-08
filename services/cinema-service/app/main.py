import threading
from contextlib import asynccontextmanager

import uvicorn
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app import redis_cache
from app.config import GRPC_PORT, HTTP_PORT
from app.database import Base, SessionLocal, engine, get_db
from app.grpc_servicer import _showtime_bucket, serve_grpc
from app.models import Cinema, Screen, Seat, Showtime
from app.schemas import CinemaOut, SeatOut, ShowtimeOut
from app.seed import seed_if_empty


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


app = FastAPI(title="Cinema Service", lifespan=lifespan)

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


@app.get("/api/v1/cinemas", response_model=list[CinemaOut])
def list_cinemas(db: Session = Depends(get_db)):
    key = redis_cache.cache_key_cinemas()
    cached = redis_cache.get_json(key)
    if cached is not None:
        return cached
    rows = db.query(Cinema).order_by(Cinema.id).all()
    payload = [
        {"id": r.id, "name": r.name, "address": r.address, "city": r.city} for r in rows
    ]
    redis_cache.set_json(key, payload)
    return payload


@app.get("/api/v1/showtimes", response_model=list[ShowtimeOut])
def list_showtimes(
    movie_id: int | None = None,
    cinema_id: int | None = None,
    db: Session = Depends(get_db),
):
    key = redis_cache.cache_key_showtimes(movie_id, cinema_id)
    cached = redis_cache.get_json(key)
    if cached is not None:
        return cached
    q = db.query(Showtime).join(Screen).join(Cinema)
    if movie_id is not None:
        q = q.filter(Showtime.movie_id == movie_id)
    if cinema_id is not None:
        q = q.filter(Cinema.id == cinema_id)
    rows = q.order_by(Showtime.starts_at).all()
    payload = [_showtime_bucket(r, r.screen.cinema_id) for r in rows]
    redis_cache.set_json(key, payload)
    return payload


@app.get("/api/v1/showtimes/{showtime_id}", response_model=ShowtimeOut)
def get_showtime(showtime_id: int, db: Session = Depends(get_db)):
    st = (
        db.query(Showtime)
        .join(Screen)
        .filter(Showtime.id == showtime_id)
        .first()
    )
    if st is None:
        raise HTTPException(status_code=404, detail="Showtime not found")
    return _showtime_bucket(st, st.screen.cinema_id)


@app.get("/api/v1/showtimes/{showtime_id}/seats", response_model=list[SeatOut])
def list_seats_for_showtime(showtime_id: int, db: Session = Depends(get_db)):
    key = redis_cache.cache_key_seatmap(showtime_id)
    cached = redis_cache.get_json(key)
    if cached is not None:
        return cached["seats"]
    st = db.get(Showtime, showtime_id)
    if st is None:
        raise HTTPException(status_code=404, detail="Showtime not found")
    seats = (
        db.query(Seat)
        .filter(Seat.screen_id == st.screen_id)
        .order_by(Seat.row_label, Seat.seat_number)
        .all()
    )
    seat_payload = [
        {
            "id": s.id,
            "screen_id": s.screen_id,
            "row_label": s.row_label,
            "seat_number": s.seat_number,
            "seat_type": s.seat_type,
        }
        for s in seats
    ]
    redis_cache.set_json(
        key,
        {"showtime_id": st.id, "screen_id": st.screen_id, "seats": seat_payload},
    )
    return seat_payload


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=HTTP_PORT)
