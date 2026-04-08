import grpc
from concurrent import futures

import movie_catalog_pb2
import movie_catalog_pb2_grpc

from app import redis_cache
from app.database import SessionLocal
from app.models import Movie


def _row_to_proto(row: Movie) -> movie_catalog_pb2.Movie:
    return movie_catalog_pb2.Movie(
        id=row.id,
        title=row.title,
        duration_minutes=row.duration_minutes,
        rating=row.rating,
        synopsis=row.synopsis or "",
    )


def _row_to_cache_dict(row: Movie) -> dict:
    return {
        "id": row.id,
        "title": row.title,
        "duration_minutes": row.duration_minutes,
        "rating": row.rating,
        "synopsis": row.synopsis or "",
    }


class MovieCatalogServicer(movie_catalog_pb2_grpc.MovieCatalogServicer):
    def GetMovie(self, request, context):
        cache_key = redis_cache.cache_key_movie(int(request.id))
        cached = redis_cache.get_json(cache_key)
        if cached is not None:
            return movie_catalog_pb2.Movie(**cached)

        db = SessionLocal()
        try:
            row = db.get(Movie, int(request.id))
            if row is None:
                context.abort(grpc.StatusCode.NOT_FOUND, "Movie not found")
            redis_cache.set_json(cache_key, _row_to_cache_dict(row))
            return _row_to_proto(row)
        finally:
            db.close()

    def ListMovies(self, request, context):
        q = (request.title_query or "").strip().lower()
        cache_key = redis_cache.cache_key_movie_list(q)
        cached = redis_cache.get_json(cache_key)
        if cached is not None:
            return movie_catalog_pb2.ListMoviesResponse(
                movies=[movie_catalog_pb2.Movie(**item) for item in cached]
            )

        db = SessionLocal()
        try:
            query = db.query(Movie).order_by(Movie.id)
            if q:
                query = query.filter(Movie.title.ilike(f"%{q}%"))
            limit = request.page_size or 50
            if limit > 200:
                limit = 200
            rows = query.limit(limit).all()
            payload = [_row_to_cache_dict(r) for r in rows]
            redis_cache.set_json(cache_key, payload)
            return movie_catalog_pb2.ListMoviesResponse(
                movies=[movie_catalog_pb2.Movie(**item) for item in payload]
            )
        finally:
            db.close()


def serve_grpc(port: int) -> None:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=8))
    movie_catalog_pb2_grpc.add_MovieCatalogServicer_to_server(
        MovieCatalogServicer(), server
    )
    server.add_insecure_port(f"0.0.0.0:{port}")
    server.start()
    server.wait_for_termination()
