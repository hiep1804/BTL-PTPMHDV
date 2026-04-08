# Payment Service (Hiệp)

Dịch vụ thanh toán (Payment Service) cho hệ thống Movie Booking. Dịch vụ này xử lý các giao dịch thanh toán và tham gia vào quy trình **Saga Pattern** để đảm bảo tính nhất quán dữ liệu giữa việc đặt vé và trừ tiền.

## Overview

- **Domain**: Thanh toán (Payment)
- **Role**: Cung cấp khả năng thanh toán giả lập và phản hồi kết quả về Booking Service qua RabbitMQ.
- **Saga Pattern**: Phản hồi sự kiện `order.created` từ RabbitMQ để xác nhận hoặc hủy giao dịch.

## Tech Stack

| Component  | Choice             |
|------------|--------------------|
| Language   | Java 21            |
| Framework  | Spring Boot 3      |
| Messaging  | RabbitMQ           |

## API Endpoints

| Method | Endpoint            | Description                      |
|--------|---------------------|----------------------------------|
| GET    | `/health`           | Kiểm tra trạng thái dịch vụ     |
| POST   | `/webhook/payment`  | Giả lập tín hiệu từ cổng thanh toán |

> Tài liệu API chi tiết: [`docs/api-specs/payment-service.yaml`](../../docs/api-specs/payment-service.yaml)

## Message Events (RabbitMQ)

- **Lắng nghe (Subscribe)**: `order.created` (Exchange: `movie.booking.exchange`, Queue: `order.created.queue`)
- **Phát hành (Publish)**: `payment.result` (Routing Key: `payment.result`)

## Running

Dịch vụ được tích hợp trong Docker Compose của dự án:

```bash
# Từ thư mục gốc dự án
docker compose up payment-service --build
```

## Saga Flow Implementation

1. Khi nhận được tin nhắn `OrderCreatedMessage`, dịch vụ sẽ gọi `PaymentService.processPayment`.
2. Dựa trên kết quả (thành công 80%), dịch vụ sẽ gửi lại `PaymentResultMessage` về RabbitMQ.
3. Nếu thanh toán thất bại, `Booking Service` sẽ nhận được tin nhắn và thực hiện thao tác hoàn tác (giải phóng ghế).