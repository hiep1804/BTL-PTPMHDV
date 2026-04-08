# Movie Booking Microservices

> Hệ thống đặt vé xem phim trực tuyến hiện đại dựa trên kiến trúc Microservices, tự động hóa quy trình từ chọn phim, giữ ghế đến thanh toán an toàn thông qua mô hình Saga.

> **Mới bắt đầu với repo này?** Xem [`HUONG_DAN_CHO_NHOM.md`](HUONG_DAN_CHO_NHOM.md) để biết hướng dẫn thiết lập và luồng công việc.

---

## Thành viên nhóm (Team Members)

| Họ và tên           | MSSV         | Vai trò      | Đóng góp chính                                                                        |
| ------------------- | ------------ | ------------ | ------------------------------------------------------------------------------------- |
| **Nguyễn Gia Hiệp** | _(Cập nhật)_ | Thành viên A | Phát triển `payment-service`, triển khai Saga Pattern & Choreography.                 |
| **Ngô Việt Hoàng**  | _(Cập nhật)_ | Thành viên B | Phát triển `booking-service`, `api-gateway`, `user-service`, `frontend` & Redis Lock. |
| **Bùi Minh Tú**     | _(Cập nhật)_ | Thành viên C | Phát triển `movie-service`, `cinema-service`, gRPC communication & Redis Cache.       |

---

## Quy trình nghiệp vụ (Business Process)

Hệ thống hỗ trợ quy trình đặt vé xem phim trực tuyến:

- **Lĩnh vực**: Giải trí / Đặt vé (Movie Ticketing).
- **Các bên tham gia**: Khách hàng (người mua vé), Hệ thống thanh toán (giả lập).
- **Phạm vi**: Từ khâu duyệt danh mục phim, chọn suất chiếu, khóa ghế thời gian thực (distributed lock) đến xử lý thanh toán và xác nhận đơn hàng thành công hoặc hoàn tác (compensating transaction) nếu có lỗi.

---

## Kiến trúc hệ thống (Architecture)

```mermaid
graph LR
    U[User] --> FE[Frontend :3000]
    FE --> GW[API Gateway :8888]
    GW --> US[User Service :5005]
    GW --> MS[Movie Service :5003]
    GW --> CS[Cinema Service :5004]
    GW --> BK[Booking Service :5006]
    GW --> PM[Payment Service :5001]
    BK --> Redis[(Redis Lock)]
    BK <--> RMQ{RabbitMQ}
    PM <--> RMQ
```

| Thành phần          | Trách nhiệm                  | Stack công nghệ    | Cổng (Host) |
| ------------------- | ---------------------------- | ------------------ | ----------- |
| **Frontend**        | Giao diện người dùng web     | React / Vite       | 3000        |
| **Gateway**         | Định tuyến request, xác thực | Node.js / Express  | 8888        |
| **User Service**    | Quản lý người dùng, JWT      | Node.js / MongoDB  | 5005        |
| **Movie Service**   | Danh mục phim                | Python / FastAPI   | 5003        |
| **Cinema Service**  | Lịch chiếu, sơ đồ ghế        | Python / FastAPI   | 5004        |
| **Booking Service** | Đặt vé, khóa ghế             | Java / Spring Boot | 5006        |
| **Payment Service** | Xử lý thanh toán, Saga       | Java / Spring Boot | 5001        |

> Tài liệu đầy đủ: [`docs/architecture.md`](docs/architecture.md) · [`docs/analysis-and-design.md`](docs/analysis-and-design.md)

---

## Bắt đầu (Getting Started)

```bash
# Clone và khởi tạo
git clone <your-repo-url>
cd <project-folder>
cp .env.example .env

# Build và chạy hệ thống
docker compose up --build
```

### Kiểm tra hệ thống (Verify)

```bash
curl http://localhost:8888/health   # API Gateway
curl http://localhost:5006/health   # Booking Service
curl http://localhost:5001/health   # Payment Service
curl http://localhost:5005/health   # User Service
curl http://localhost:5003/health   # Movie Service
curl http://localhost:5004/health   # Cinema Service
```

---

## Tài liệu API (API Documentation)

- [Booking Service — OpenAPI Spec](docs/api-specs/booking-service.yaml)
- [Payment Service — OpenAPI Spec](docs/api-specs/payment-service.yaml)
- [Movie Service — OpenAPI Spec](docs/api-specs/movie-service.yaml)
- [Cinema Service — OpenAPI Spec](docs/api-specs/cinema-service.yaml)
- [User Service — OpenAPI Spec](docs/api-specs/user-service.yaml)

---

## Giấy phép (License)

Dự án này sử dụng [MIT License](LICENSE).

> Template gợi ý bởi [Hung Dang](https://github.com/hungdn1701) · [Hướng dẫn mẫu](GETTING_STARTED.md)
