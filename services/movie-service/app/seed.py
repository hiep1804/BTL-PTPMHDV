from sqlalchemy.orm import Session

from app.models import Movie


SAMPLE = [
    Movie(
        title="Dune: Part Two",
        duration_minutes=166,
        rating="PG-13",
        synopsis="Epic continuation of Frank Herbert's saga.",
    ),
    Movie(
        title="Poor Things",
        duration_minutes=141,
        rating="R",
        synopsis="Black comedy fantasy from Yorgos Lanthimos.",
    ),
    Movie(
        title="The Holdovers",
        duration_minutes=133,
        rating="R",
        synopsis="A curmudgeonly instructor stuck with a student over break.",
    ),
    Movie(
        title="Oppenheimer",
        duration_minutes=180,
        rating="R",
        synopsis="Biographical thriller about J. Robert Oppenheimer.",
    ),
]


def seed_if_empty(db: Session) -> None:
    if db.query(Movie).first() is not None:
        return
    for row in SAMPLE:
        db.add(row)
    db.commit()
