from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models import Cinema, Screen, Seat, Showtime


def seed_if_empty(db: Session) -> None:
    if db.query(Cinema).first() is not None:
        return

    cinema = Cinema(name="Grand Plaza Multiplex", address="1 Le Loi", city="Hanoi")
    db.add(cinema)
    db.flush()

    hall1 = Screen(cinema_id=cinema.id, name="Hall 1 — Laser IMAX")
    hall2 = Screen(cinema_id=cinema.id, name="Hall 2 — Standard")
    db.add_all([hall1, hall2])
    db.flush()

    def add_seats(screen: Screen, row_count: int, col_count: int) -> None:
        for r in range(row_count):
            row_label = chr(ord("A") + r)
            for c in range(1, col_count + 1):
                seat_type = "vip" if r >= row_count - 1 else "standard"
                db.add(
                    Seat(
                        screen_id=screen.id,
                        row_label=row_label,
                        seat_number=c,
                        seat_type=seat_type,
                    )
                )

    add_seats(hall1, 5, 12)
    add_seats(hall2, 4, 10)
    db.flush()

    now = datetime.now(timezone.utc)
    showtimes = [
        Showtime(
            screen_id=hall1.id,
            movie_id=1,
            starts_at=now + timedelta(hours=3),
            base_price=Decimal("15.00"),
        ),
        Showtime(
            screen_id=hall1.id,
            movie_id=2,
            starts_at=now + timedelta(hours=7),
            base_price=Decimal("14.50"),
        ),
        Showtime(
            screen_id=hall2.id,
            movie_id=1,
            starts_at=now + timedelta(days=1, hours=2),
            base_price=Decimal("12.00"),
        ),
        Showtime(
            screen_id=hall2.id,
            movie_id=3,
            starts_at=now + timedelta(days=1, hours=5),
            base_price=Decimal("11.00"),
        ),
        Showtime(
            screen_id=hall2.id,
            movie_id=4,
            starts_at=now + timedelta(days=2, hours=3),
            base_price=Decimal("13.50"),
        ),
    ]
    db.add_all(showtimes)
    db.commit()
