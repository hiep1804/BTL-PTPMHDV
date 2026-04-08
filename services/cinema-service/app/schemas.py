from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, field_serializer


class CinemaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    address: str
    city: str


class ShowtimeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    movie_id: int
    screen_id: int
    cinema_id: int
    starts_at: datetime
    base_price: Decimal

    @field_serializer("base_price")
    def serialize_price(self, v: Decimal) -> float:
        return float(v)


class SeatOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    screen_id: int
    row_label: str
    seat_number: int
    seat_type: str
