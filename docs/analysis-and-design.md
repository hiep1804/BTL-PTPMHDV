# Phân tích và Thiết kế — Giải pháp Tự động hóa Quy trình nghiệp vụ

> **Mục tiêu**: Phân tích một quy trình nghiệp vụ cụ thể và thiết kế giải pháp tự động hóa hướng dịch vụ (SOA/Microservices).
> Phạm vi: Bài tập trong 4–6 tuần — tập trung vào **một quy trình nghiệp vụ**, không phải toàn bộ hệ thống.

**Tài liệu tham khảo:**
1. *Service-Oriented Architecture: Analysis and Design for Services and Microservices* — Thomas Erl (2nd Edition)
2. *Microservices Patterns: With Examples in Java* — Chris Richardson
3. *Bài tập — Phát triển phần mềm hướng dịch vụ* — Hung Dang

---

## Phần 1 — Chuẩn bị phân tích

### 1.1 Định nghĩa Quy trình nghiệp vụ

Mô tả hoặc sơ đồ hóa quy trình nghiệp vụ cấp cao cần được tự động hóa.

- **Lĩnh vực**: Đặt vé xem phim trực tuyến (Online Movie Ticketing)
- **Quy trình nghiệp vụ**: Quy trình đặt vé và thanh toán (Ticket Booking and Payment Process)
- **Các bên tham gia**: Khách hàng (Customer)
- **Phạm vi**: Hệ thống quản lý đặt vé, thanh toán, thông tin phim và lịch chiếu.

**Sơ đồ quy trình (Process Diagram):**

```mermaid
graph TD
    A[Bắt đầu: Chọn Phim & Suất chiếu] --> B[Chọn ghế trống trên sơ đồ]
    B --> C[Gửi yêu cầu đặt vé]
    C --> D{Ghế còn trống?}
    D -- Không --> E[Thông báo lỗi: Ghế đã có người đặt]
    D -- Có --> F[Khóa ghế & Tạo đơn hàng chờ thanh toán]
    F --> G[Xử lý thanh toán qua cổng trung gian]
    G --> H{Thanh toán thành công?}
    H -- Có --> I[Xác nhận đơn hàng & Xuất vé điện tử]
    H -- Không --> J[Hủy đơn hàng & Giải phóng ghế]
    I --> K[Kết thúc: Xem thông tin vé]
    J --> L[Kết thúc: Thông báo lỗi thanh toán]
```

### 1.2 Các hệ thống tự động hóa hiện có

Liệt kê các hệ thống, cơ sở dữ liệu hoặc logic cũ liên quan đến quy trình này.

| Tên hệ thống | Loại | Vai trò hiện tại | Phương thức tương tác |
|-------------|------|--------------|-------------------|
| Cổng thanh toán bên thứ ba | Mock API | Giả lập việc xử lý giao dịch ngân hàng | Webhook Callback / REST |
| Movie Catalog | Database | Kho lưu trữ thông tin phim cũ | SQL |

> Nếu không có, ghi: *"Không có — quy trình hiện đang được thực hiện thủ công."*

### 1.3 Yêu cầu phi chức năng

Yêu cầu phi chức năng là đầu vào để xác định các ứng viên Dịch vụ tiện ích (Utility Service) và Microservice ở bước 2.7.

| Yêu cầu       | Mô tả |
|----------------|-------------|
| Hiệu năng (Performance) | Khóa ghế nhanh chóng (độ trễ thấp) để tránh đặt trùng ghế. |
| Bảo mật (Security) | Xác thực người dùng qua JWT; bảo vệ các webhook thanh toán. |
| Tính sẵn sàng (Availability) | Hệ thống phải hoạt động ngay cả khi một dịch vụ (ví dụ: Thanh toán) bị chậm. |

---

## Phần 2 — Mô hình hóa REST/Microservices

### 2.1 Phân tách quy trình & 2.2 Lọc các hành động không phù hợp

Phân rã quy trình từ mục 1.1 thành các hành động chi tiết. Đánh dấu các hành động không phù hợp để đóng gói thành dịch vụ.

| # | Hành động | Bên tham gia | Mô tả | Phù hợp? |
|---|--------|-------|-------------|-----------|
| 1 | Duyệt phim | Khách hàng | Tìm kiếm và xem thông tin chi tiết phim | ✅ |
| 2 | Chọn suất chiếu | Khách hàng | Kiểm tra lịch chiếu tại rạp/giờ cụ thể | ✅ |
| 3 | Chọn ghế | Khách hàng | Chọn vị trí ghế trực quan trên sơ đồ | ✅ |
| 4 | Kiểm tra danh tính | Hệ thống | Xác thực đăng nhập qua JWT | ✅ |
| 5 | Khóa ghế | Hệ thống | Giữ chỗ nguyên tử trong cơ sở dữ liệu | ✅ |
| 6 | Thực hiện thanh toán | Khách hàng | Khách hàng thao tác trên giao diện cổng thanh toán | ❌ |
| 7 | Xử lý giao dịch | Hệ thống | Logic nội bộ giao tiếp với ngân hàng | ✅ |
| 8 | Gửi thông báo | Hệ thống | Gửi email hoặc thông báo xác nhận thành công | ✅ |

> Các hành động đánh dấu ❌: thực hiện thủ công, yêu cầu sự phán đoán của con người hoặc không thể đóng gói thành logic dịch vụ.

### 2.3 Các ứng viên Dịch vụ thực thể (Entity Service Candidates)

Xác định các thực thể kinh doanh và nhóm các hành động tái sử dụng (agnostic) vào các Dịch vụ thực thể.

| Thực thể | Dịch vụ ứng viên | Hành động tái sử dụng (Agnostic) |
|--------|-------------------|------------------|
| Phim (Movie) | Movie Service | XemChiTietPhim, DanhSachPhim, TimKiemPhim |
| Rạp (Cinema) | Cinema Service | DanhSachRap, XemSuatChieu, XemSoDoGhe |
| Người dùng (User) | User Service | DangKy, DangNhap, DatVe |

### 2.4 Các ứng viên Dịch vụ tác vụ (Task Service Candidate)

Nhóm các hành động dành riêng cho quy trình (non-agnostic) vào Dịch vụ tác vụ.

| Hành động đặc thù (Non-agnostic) | Dịch vụ tác vụ ứng viên |
|---------------------|------------------------|
| TaoBooking, XacNhanBooking | Booking Service |
| XuLyThanhToan | Payment Service |

### 2.5 Xác định tài nguyên (Identify Resources)

Ánh xạ các thực thể/quy trình sang các tài nguyên REST URI.

| Thực thể / Quy trình | Resource URI |
|------------------|--------------|
| Danh mục phim | `/api/v1/movies` |
| Rạp / Suất chiếu | `/api/v1/cinemas`, `/api/v1/showtimes` |
| Hồ sơ người dùng | `/api/users` |
| Đặt vé | `/api/bookings` |
| Trạng thái thanh toán | `/api/payments` |

### 2.6 Gán khả năng với Tài nguyên và Phương thức

| Dịch vụ ứng viên | Khả năng (Capability) | Tài nguyên | Phương thức HTTP |
|-------------------|------------|----------|-------------|
| Movie Service | Tìm phim | `/api/v1/movies/{id}` | GET |
| Cinema Service | Lấy sơ đồ ghế | `/api/v1/showtimes/{id}/seats` | GET |
| Booking Service | Đặt vé mới | `/api/bookings` | POST |
| Payment Service | Xử lý thanh toán | `/api/payments/process` | POST |

### 2.7 Dịch vụ tiện ích & Microservice ứng viên

Dựa trên yêu cầu phi chức năng (1.3) và yêu cầu xử lý, xác định các logic tiện ích xuyên suốt hoặc logic đòi hỏi tính tự chủ/hiệu năng cao.

| Ứng viên | Loại (Utility / Microservice) | Lý do lựa chọn |
|-----------|-------------------------------|---------------|
| API Gateway | Utility | Điều phối request, Rate limiting, CORS. |
| RabbitMQ | Utility | Giao tiếp bất đồng bộ để đảm bảo tính nhất quán (Saga). |
| Redis | Utility | Khóa phân tán (distributed lock) cho việc khóa ghế hiệu năng cao. |

### 2.8 Các ứng viên kết hợp dịch vụ (Service Composition)

Sơ đồ tương tác thể hiện cách các dịch vụ ứng viên cộng tác để hoàn thiện quy trình nghiệp vụ (Saga Pattern).

```mermaid
sequenceDiagram
    participant C as Khách hàng
    participant GW as API Gateway
    participant BK as Booking Service
    participant RMQ as RabbitMQ
    participant PM as Payment Service

    C->>GW: POST /api/bookings
    GW->>BK: Yêu cầu đặt vé (userId, showtimeId, seats)
    BK->>BK: Khóa ghế (Redis Lock)
    BK->>BK: Tạo đơn hàng (Trạng thái: PENDING)
    BK->>RMQ: Gửi sự kiện (order.created)
    BK-->>C: Trả về 201 Created (Đang xử lý)

    RMQ->>PM: Nhận sự kiện (order.created)
    PM->>PM: Xử lý giao dịch thanh toán
    PM->>RMQ: Gửi kết quả (payment.result)

    RMQ->>BK: Nhận kết quả thanh toán
    alt Thành công
        BK->>BK: Cập nhật trạng thái (CONFIRMED)
    else Thất bại
        BK->>BK: Cập nhật (CANCELLED) & Giải phóng ghế
    end
```

---

## Phần 3 — Thiết kế hướng dịch vụ

### 3.1 Thiết kế hợp đồng đồng nhất (Uniform Contract Design)

Định nghĩa hợp đồng dịch vụ cho từng dịch vụ. Xem tài liệu OpenAPI chi tiết tại:
- [`docs/api-specs/booking-service.yaml`](api-specs/booking-service.yaml)
- [`docs/api-specs/payment-service.yaml`](api-specs/payment-service.yaml)
- [`docs/api-specs/movie-service.yaml`](api-specs/movie-service.yaml)
- [`docs/api-specs/cinema-service.yaml`](api-specs/cinema-service.yaml)
- [`docs/api-specs/user-service.yaml`](api-specs/user-service.yaml)

**Booking Service:**

| Endpoint | Phương thức | Media Type | Mã phản hồi |
|----------|--------|------------|----------------|
| `/api/bookings` | POST | `application/json` | 201, 400 |
| `/api/bookings/user/{id}` | GET | `application/json` | 200, 404 |

**Payment Service:**

| Endpoint | Phương thức | Media Type | Mã phản hồi |
|----------|--------|------------|----------------|
| `/api/payments/process` | POST | `application/json` | 200 |
| `/webhook/payment` | POST | `application/json` | 200 |
| `/health` | GET | `application/json` | 200 |

**Movie Service:**

| Endpoint | Phương thức | Media Type | Mã phản hồi |
|----------|--------|------------|----------------|
| `/api/v1/movies` | GET | `application/json` | 200 |
| `/api/v1/movies/{id}` | GET | `application/json` | 200, 404 |

**Cinema Service:**

| Endpoint | Phương thức | Media Type | Mã phản hồi |
|----------|--------|------------|----------------|
| `/api/v1/cinemas` | GET | `application/json` | 200 |
| `/api/v1/showtimes` | GET | `application/json` | 200 |
| `/api/v1/showtimes/{id}/seats` | GET | `application/json` | 200, 404 |

**User Service:**

| Endpoint | Phương thức | Media Type | Mã phản hồi |
|----------|--------|------------|----------------|
| `/api/users/register` | POST | `application/json` | 201, 400 |
| `/api/users/login` | POST | `application/json` | 200, 401 |
| `/api/users` | GET | `application/json` | 200 |
| `/api/users/{id}` | GET | `application/json` | 200, 404 |

### 3.2 Thiết kế logic dịch vụ

Luồng xử lý nội bộ của từng dịch vụ.

**Booking Service:**

```mermaid
flowchart TD
    A[Nhận yêu cầu] --> B{Suất chiếu hợp lệ?}
    B -->|Có| C{Ghế còn trống?}
    C -->|Có| D[Tạo bản ghi DB & Khóa ghế]
    C -->|Không| E[Trả về lỗi 400]
    B -->|Không| E
    D --> F[Phát sự kiện order.created]
    F --> G[Trả về phản hồi 201]
```

**Payment Service:**

```mermaid
flowchart TD
    A[Nhận sự kiện order.created] --> B[Kiểm tra số tiền]
    B --> C[Gửi yêu cầu tới Cổng thanh toán]
    C --> D{Kết quả Webhook?}
    D -->|Thành công| E[Phát sự kiện payment.success]
    D -->|Thất bại| F[Phát sự kiện payment.failed]
```