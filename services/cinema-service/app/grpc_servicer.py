import grpc
from concurrent import futures

import cinema_booking_pb2
import cinema_booking_pb2_grpc

from app import redis_cache
from app.database import SessionLocal
from app.models import Cinema, Screen, Seat, Showtime


def _showtime_to_proto(st: Showtime, cinema_id: int) -> cinema_booking_pb2.Showtime:
    return cinema_booking_pb2.Showtime(
        id=st.id,
        movie_id=st.movie_id,
        screen_id=st.screen_id,
        cinema_id=cinema_id,
        starts_at_iso=st.starts_at.isoformat(),
        base_price=float(st.base_price),
    )


def _showtime_bucket(st: Showtime, cinema_id: int) -> dict:
    iso = st.starts_at.isoformat()
    return {
        "id": st.id,
        "movie_id": st.movie_id,
        "screen_id": st.screen_id,
        "cinema_id": cinema_id,
        "starts_at": iso,
        "starts_at_iso": iso,
        "base_price": float(st.base_price),
    }


def _seat_to_proto(seat: Seat) -> cinema_booking_pb2.Seat:
    return cinema_booking_pb2.Seat(
        id=seat.id,
        row_label=seat.row_label,
        seat_number=seat.seat_number,
        seat_type=seat.seat_type,
        screen_id=seat.screen_id,
    )


def _seat_to_dict(seat: Seat) -> dict:
    return {
        "id": seat.id,
        "row_label": seat.row_label,
        "seat_number": seat.seat_number,
        "seat_type": seat.seat_type,
        "screen_id": seat.screen_id,
    }


class CinemaBookingServicer(cinema_booking_pb2_grpc.CinemaBookingServicer):
    def GetShowtime(self, request, context):
        db = SessionLocal()
        try:
            st = (
                db.query(Showtime)
                .join(Screen)
                .join(Cinema)
                .filter(Showtime.id == int(request.id))
                .first()
            )
            if st is None:
                context.abort(grpc.StatusCode.NOT_FOUND, "Showtime not found")
            cinema_id = st.screen.cinema_id
            return _showtime_to_proto(st, cinema_id)
        finally:
            db.close()

    def ListShowtimes(self, request, context):
        movie_id = request.movie_id if request.HasField("movie_id") else None
        cinema_id = request.cinema_id if request.HasField("cinema_id") else None

        cache_key = redis_cache.cache_key_showtimes(movie_id, cinema_id)
        cached = redis_cache.get_json(cache_key)
        if cached is not None:
            return cinema_booking_pb2.ListShowtimesResponse(
                showtimes=[
                    cinema_booking_pb2.Showtime(
                        id=item["id"],
                        movie_id=item["movie_id"],
                        screen_id=item["screen_id"],
                        cinema_id=item["cinema_id"],
                        starts_at_iso=item["starts_at_iso"],
                        base_price=item["base_price"],
                    )
                    for item in cached
                ]
            )

        db = SessionLocal()
        try:
            q = db.query(Showtime).join(Screen).join(Cinema)
            if movie_id is not None:
                q = q.filter(Showtime.movie_id == movie_id)
            if cinema_id is not None:
                q = q.filter(Cinema.id == cinema_id)
            rows = q.order_by(Showtime.starts_at).all()
            payload = [_showtime_bucket(r, r.screen.cinema_id) for r in rows]
            redis_cache.set_json(cache_key, payload)
            return cinema_booking_pb2.ListShowtimesResponse(
                showtimes=[
                    cinema_booking_pb2.Showtime(
                        id=item["id"],
                        movie_id=item["movie_id"],
                        screen_id=item["screen_id"],
                        cinema_id=item["cinema_id"],
                        starts_at_iso=item["starts_at_iso"],
                        base_price=item["base_price"],
                    )
                    for item in payload
                ]
            )
        finally:
            db.close()

    def GetSeatMap(self, request, context):
        sid = int(request.showtime_id)
        cache_key = redis_cache.cache_key_seatmap(sid)
        cached = redis_cache.get_json(cache_key)
        if cached is not None:
            seats = cached["seats"]
            return cinema_booking_pb2.GetSeatMapResponse(
                showtime_id=cached["showtime_id"],
                screen_id=cached["screen_id"],
                seats=[cinema_booking_pb2.Seat(**s) for s in seats],
            )

        db = SessionLocal()
        try:
            st = db.get(Showtime, sid)
            if st is None:
                context.abort(grpc.StatusCode.NOT_FOUND, "Showtime not found")
            seats_q = (
                db.query(Seat)
                .filter(Seat.screen_id == st.screen_id)
                .order_by(Seat.row_label, Seat.seat_number)
            )
            seats = seats_q.all()
            seat_payload = [_seat_to_dict(s) for s in seats]
            body = {
                "showtime_id": st.id,
                "screen_id": st.screen_id,
                "seats": seat_payload,
            }
            redis_cache.set_json(cache_key, body)
            return cinema_booking_pb2.GetSeatMapResponse(
                showtime_id=st.id,
                screen_id=st.screen_id,
                seats=[cinema_booking_pb2.Seat(**item) for item in seat_payload],
            )
        finally:
            db.close()


def serve_grpc(port: int) -> None:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=8))
    cinema_booking_pb2_grpc.add_CinemaBookingServicer_to_server(
        CinemaBookingServicer(), server
    )
    server.add_insecure_port(f"0.0.0.0:{port}")
    server.start()
    server.wait_for_termination()
