# 🏗️ Kiến trúc Hệ thống (System Architecture)

## 1. Tổng quan (Overview)

Hệ thống Đặt vé xem phim trực tuyến (Movie Booking App) được thiết kế theo kiến trúc Microservices nhằm giải quyết các bài toán về đặt vé đồng thời, tính nhất quán trong thanh toán (và khả năng mở rộng linh hoạt.)

- **Mục tiêu**: Xây dựng hệ thống đặt vé xem phim trực tuyến với các tính năng cơ bản như đặt vé, thanh toán, quản lý phim và rạp chiếu.
- **Đối tượng người dùng**: Khách hàng (Đặt vé, xem lịch chiếu).
- **Thuộc tính chất lượng**: 
    - **Khả năng mở rộng (Scalability)**: Các dịch vụ có thể mở rộng độc lập.
    - **Độ tin cậy (Reliability)**: Sử dụng Saga Pattern để đảm bảo tính nhất quán dữ liệu.
    - **Hiệu năng (Performance)**: Sử dụng Redis để khóa ghế nhanh chóng.

## 2. Phong cách Kiến trúc (Architecture Style)

Hệ thống áp dụng các mẫu thiết kế hiện đại:

- [x] **Microservices**: Chia nhỏ hệ thống thành các dịch vụ độc lập theo nghiệp vụ.
- [x] **API Gateway Pattern**: Gateway duy nhất (8888) làm đầu mối điều phối request.
- [x] **Event-driven (RabbitMQ)**: Giao tiếp bất đồng bộ cho quy trình Saga.
- [x] **Database per Service**: Mỗi dịch vụ sở hữu cơ sở dữ liệu riêng (PostgreSQL, MongoDB).
- [x] **Saga Pattern (Choreography)**: Phối hợp các giao dịch phân tán giữa Booking và Payment.

## 3. Các thành phần hệ thống (System Components)

| Thành phần           | Trình độ / Công nghệ                   | Vai trò                          | Cổng (Docker) |
|---------------------|-----------------------------------------|----------------------------------|---------------|
| **Frontend**        | React /Vite / Tailwind CSS              | Giao diện người dùng             | 3000          |
| **API Gateway**     | Node.js / Express                       | Định tuyến, Xác thực (JWT)       | 8888 (->8080) |
| **User Service**    | Node.js / Express / MongoDB             | Quản lý người dùng & Identity    | 5005          |
| **Booking Service** | Java / Spring Boot / PostgreSQL         | Quản lý đơn hàng & Khóa ghế      | 5006          |
| **Payment Service** | Java / Spring Boot / PostgreSQL         | Xử lý thanh toán & Saga Result   | 5001          |
| **Movie Service**   | Python / FastAPI / PostgreSQL / Redis   | Quản lý danh mục phim & gRPC     | 5003          |
| **Cinema Service**  | Python / FastAPI / PostgreSQL / Redis   | Quản lý lịch chiếu & Sơ đồ ghế  | 5004          |
| **RabbitMQ**        | Message Broker                          | Truyền tin giữa các microservices| 5672          |
| **Redis**           | In-memory Cache                         | Distributed Locking cho ghế      | 6379          |

## 4. Mô hình giao tiếp (Communication Patterns)

- **Đồng bộ (Synchronous)**: Sử dụng REST API (JSON) thông qua Gateway. Python services sử dụng gRPC nội bộ để truy vấn chéo dữ liệu phim/rạp.
- **Bất đồng bộ (Asynchronous)**: Sử dụng RabbitMQ cho các sự kiện của Saga (`order.created`, `payment.result`).
- **Service Discovery**: Sử dụng cơ chế DNS nội bộ của Docker Compose.

### Ma trận giao tiếp nội bộ (Inter-service Communication Matrix)

| Từ → Đến      | User | Booking | Payment | Movie/Cinema | Gateway |
|---------------|-----------|-----------|---------|--------------|---------|
| **Frontend**  | -         | -         | -       | -            | REST    |
| **Gateway**   | REST      | REST      | REST    | REST         | -       |
| **Booking**   | -         | -         | Rabbit  | -            | -       |
| **Payment**   | -         | Rabbit    | -       | -            | -       |
| **Movie**     | -         | -         | -       | gRPC         | -       |

## 5. Luồng dữ liệu (Data Flow)

Quy trình điển hình (Happy Path):
1. **User** yêu cầu đặt vé tại **Frontend**.
2. **Gateway** xác thực JWT và chuyển hướng tới **Booking Service**.
3. **Booking Service** khóa ghế trong **Redis**, tạo bản ghi PENDING và bắn event sang **RabbitMQ**.
4. **Payment Service** nhận event, xử lý giao dịch và bắn trả kết quả về **RabbitMQ**.
5. **Booking Service** xác nhận (CONFIRM) vé nếu thanh toán thành công.

## 6. Sơ đồ kiến trúc (Architecture Diagram)

```mermaid
graph TD
    User((Khách hàng)) --> FE[React Frontend]
    FE --> GW[API Gateway]
    
    subgraph "Dịch vụ Nghiệp vụ"
        GW --> USR[User Service]
        GW --> BK[Booking Service]
        GW --> PM[Payment Service]
        GW --> MV[Movie Service]
        GW --> CIN[Cinema Service]
    end

    subgraph "Hạ tầng & Lưu trữ"
        BK <--> RMQ{RabbitMQ}
        PM <--> RMQ
        BK --- Redis[(Redis Lock)]
        MV <--> CIN
        USR --- MGO[(MongoDB)]
        BK --- PSQL1[(Postgres)]
        PM --- PSQL2[(Postgres)]
    end
```

## 7. Triển khai (Deployment)

- Tất cả các thành phần được container hóa bằng **Docker**.
- Điều phối toàn bộ hệ thống bằng **Docker Compose**.
- Lệnh triển khai nhanh: `docker compose up -d --build`.

## 8. Khả năng mở rộng & Chịu lỗi (Scalability & Fault Tolerance)

- **Mở rộng độc lập**: Có thể tăng số lượng container cho `movie-service` hoặc `cinema-service` khi lượng truy cập tìm kiếm tăng cao mà không ảnh hưởng đến thanh toán.
- **Tính nhất quán**: Sử dụng **Saga Choreography** giúp hệ thống không bị treo nếu một dịch vụ mất kết nối; các tiến trình sẽ được hoàn tác (Compensating transactions) khi có lỗi.
- **Phục hồi**: Các service Java/Spring Boot sử dụng cơ chế retry cho kết nối DB và RabbitMQ.