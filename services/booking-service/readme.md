# Booking Service

This orchestrates the booking flow and distributed transactions for the `congviec.MD` requirements.

## Stack
- Java 17 & Spring Boot 3
- PostgreSQL (Persistence)
- Redis (Distributed Locking for Concurrency)
- RabbitMQ (Event-driven Architecture for Payment Saga)

## Usage
Currently exposes standard HTTP REST controllers for initiating bookings.
When a booking is made:
1. Seats are locked inside Redis (`lock:showtime:{id}:seats:{ids}`).
2. Booking saved to PostgreSQL as `PENDING`.
3. An `OrderCreatedMessage` is dispatched to RabbitMQ (`movie.booking.exchange`).
4. (Async) Payment Service handles the message and returns `PaymentResultMessage`.
5. Booking is either `CONFIRMED` or `CANCELLED`. If cancelled, the Redis lock is released.

*(Note: gRPC to `movie-service` and `cinema-service` is scoped for later integration).*

## Quickstart
`docker compose up -d booking-db booking-service rabbitmq redis`
