# Lab 01 · Client-Server Form-Validation Split Layout

| Thông tin | Nội dung |
|---|---|
| Trường | Học viện Công nghệ Bưu chính Viễn thông - Phân viện Thành phố Hồ Chí Minh |
| Khoa | Công nghệ Thông tin 2 |
| Học phần | INT1405 Hệ thống Phân tán · Nhóm 2 |
| Sinh viên | Trần Ngọc Tiến · N23DCCN062 · D23CQCNPM01-N |
| Email | n23dccn062@student.ptithcm.edu.vn |
| Giảng viên | Lê Hà Thanh |

**[Bài trả lời 4 câu hỏi cuối Lecture 01 (PDF)](Cau_hoi_Lecture01.pdf)**

## 1. Đề bài chương 1

Lecture 01 – Overview, trang 21, *Architecting Latency Hiding*. Thiết kế và cài đặt biểu mẫu đăng ký theo kiến trúc client–server. Chuyển bước kiểm tra định dạng xuống trình duyệt để che giấu độ trễ WAN và cho người dùng thao tác trên một giao diện thống nhất (*The Illusion of One*).

1. Để máy chủ kiểm tra biểu mẫu và quan sát thời gian chờ một lượt đi về khi nhập sai.
2. Dùng JavaScript để kiểm tra định dạng ngay tại client trước khi truyền dữ liệu.
3. Đo và so sánh kết quả, chỉ ra giả định sai nào trong tám giả định của Peter Deutsch được giảm ảnh hưởng nhờ kiểm tra cục bộ.

Bài gồm sơ đồ kiến trúc, cách phân chia công việc giữa hai phía và kết quả đo giải thích vì sao có thể giảm thời gian chờ.

## 2. Cài đặt và chạy

Cài [Python 3](https://www.python.org/downloads/) phiên bản 3.10 trở lên. Em dùng thư viện chuẩn của Python nên có thể chạy trực tiếp sau khi tải mã nguồn. Nếu tải bằng **Code → Download ZIP**, giải nén và mở Terminal trong thư mục chứa `app.py`. Nếu dùng Git, chạy hai lệnh sau.

```sh
git clone https://github.com/n23dccn062-ngoctien/INT1405-Lab01.git
cd INT1405-Lab01
```

| Thao tác | macOS / Linux | Windows |
|---|---|---|
| Khởi động | `python3 app.py` | `py app.py` |
| Chạy kiểm thử API | `python3 -m unittest -v` | `py -m unittest -v` |

Mở [http://127.0.0.1:3000](http://127.0.0.1:3000) trên trình duyệt. Giữ cửa sổ Terminal mở trong khi thử. Nhấn Ctrl+C để dừng. Các email đã đăng ký chỉ lưu trong bộ nhớ của tiến trình, khởi động lại sẽ xóa danh sách này.

## 3. Cách em chia phần xử lý

```mermaid
flowchart TD
    A[Nhập họ tên và email] --> B{Chế độ}
    B -->|Chỉ máy chủ| D[POST /api/register]
    B -->|Kết hợp| C{Đúng định dạng?}
    C -->|Sai| E[Hiện lỗi ngay trên biểu mẫu]
    C -->|Đúng| D
    D --> F[Python đọc JSON và kiểm tra mức trễ]
    F -->|Yêu cầu hợp lệ| G[Chờ một lượt trễ mô phỏng]
    F -->|Yêu cầu hỏng| H[Trả lỗi HTTP]
    G --> I{Tên và email hợp lệ?}
    I -->|Sai| J[422]
    I -->|Đúng| K{Email đã đăng ký?}
    K -->|Có| L[409]
    K -->|Chưa| M[Lưu email và trả 201]
```

Em dùng chung một form cho hai chế độ. Thuộc tính `novalidate` cho phép thử gửi `demo@` đến máy chủ ngay cả khi trình duyệt nhận ra email sai. Ở chế độ kết hợp, [app.js](public/app.js) kiểm tra trước khi gọi `fetch`. Nếu phát hiện lỗi, trình duyệt báo ngay dưới nút gửi.

[Máy chủ Python](app.py) luôn kiểm tra lại dữ liệu vì người gửi có thể gọi API trực tiếp. Một email đúng định dạng vẫn có thể bị trùng. Máy chủ chuyển email về chữ thường và dùng khóa khi kiểm tra và lưu để tránh hai yêu cầu đồng thời cùng đăng ký thành công.

### Giao tiếp HTTP

`POST /api/register` nhận `application/json`. Ví dụ dữ liệu gửi đi và phản hồi lần đầu với HTTP 201

```json
{"name":"Demo Student","email":"demo@example.org","delay_ms":600}
```

```json
{"message":"Đăng ký thành công."}
```

Hai trường `name` và `email` đều bắt buộc và có kiểu chuỗi. Hai phía đếm theo điểm mã Unicode, nên một chữ có dấu viết bằng nhiều điểm mã có thể chiếm nhiều vị trí. Họ tên dài 2–80 sau khi bỏ khoảng trắng hai đầu theo quy tắc `str.strip()` của Python. Email dài tối đa 254, không chứa khoảng trắng, có đúng một dấu @ và phần miền có ít nhất một dấu chấm. Các phần phân cách bằng dấu chấm phải khác rỗng. Đây là kiểm tra sơ bộ. Địa chỉ có thể qua bước này dù hộp thư không tồn tại hoặc tên miền sai quy tắc DNS.

Máy chủ nhận một đối tượng JSON UTF-8 tối đa 8192 byte. Phản hồi JSON luôn có trường `message`. Mức trễ nhận các số nguyên 0, 100, 600, 1000 hoặc 2000 ms. Khi thiếu trường này, máy chủ dùng 600 ms.

## 4. Các bước thử trên biểu mẫu

Khởi động máy chủ mới, nhập **Demo Student**, giữ mức trễ 600 ms và thực hiện lần lượt.

| Bước | Thao tác | Kết quả đo trên Edge |
|---|---|---|
| [1](screenshots/server.png) | Chỉ tại máy chủ, nhập `demo@` | 1 POST, HTTP 422 sau 606,80 ms |
| [2](screenshots/local.png) | Giữ nguyên email, chuyển sang kết hợp | 0 POST, báo lỗi sau 0,20 ms |
| [3](screenshots/valid.png) | Sửa thành `demo@example.org` | 1 POST, HTTP 201 sau 606,90 ms |
| [4](screenshots/browser.png) | Gửi lại với `DEMO@example.org` | 1 POST, HTTP 409 sau 607,10 ms |

![Nhật ký bốn lần đăng ký](screenshots/browser.png)

Ở bước 2, em nhận được cùng thông báo lỗi sớm hơn **606,60 ms**. Đến bước 4, trình duyệt vẫn gửi yêu cầu vì chỉ máy chủ có danh sách email đã đăng ký.

## 5. Đo chênh lệch theo độ trễ

Bấm **Đo cả 5 mức trễ** và chờ khoảng 20 giây. Em dùng cố định tên `Demo Student` và email sai `demo@`. Tại mỗi mức trễ, chương trình lặp 5 cặp thử, mỗi cặp thử máy chủ trước rồi đến chế độ kết hợp. Tổng cộng có 50 lần kiểm tra. Bộ đếm tăng tại chỗ gọi `fetch` với phương thức POST. Số liệu này tách riêng với nhật ký gửi thủ công.

Em dùng `performance.now()` trên Edge để đo từ lúc bắt đầu kiểm tra đến khi có lỗi cục bộ hoặc đọc xong JSON. Thời gian trung bình bằng tổng 5 lần đo chia 5. Số trong ngoặc là nhỏ nhất – lớn nhất. Cột giảm được lấy trung bình máy chủ trừ trung bình kết hợp trước khi làm tròn. Đơn vị thời gian là ms.

| Trễ thêm | Máy chủ | Kết hợp | Giảm được | POST máy chủ / kết hợp |
|---:|---:|---:|---:|---:|
| 0 | 7,28 (5,10–10,80) | 0,06 (0,00–0,20) | 7,22 | 5 / 0 |
| 100 | 110,50 (106,70–115,80) | 0,02 (0,00–0,10) | 110,48 | 5 / 0 |
| 600 | 606,68 (606,00–607,70) | 0,02 (0,00–0,10) | 606,66 | 5 / 0 |
| 1000 | 1006,00 (1004,80–1007,10) | 0,02 (0,00–0,10) | 1005,98 | 5 / 0 |
| 2000 | 2006,08 (2005,00–2008,10) | 0,02 (0,00–0,10) | 2006,06 | 5 / 0 |

![Kết quả 50 lượt kiểm tra](screenshots/comparison.png)

Trong lần chạy này, em đối chiếu số POST với các yêu cầu mà trình duyệt thực sự gửi. Tổng cộng có **25 POST ở chế độ máy chủ và 0 ở chế độ kết hợp**. Một số lần đo tại client hiện 0,00 ms do giới hạn độ phân giải của đồng hồ trình duyệt.

### Liên hệ với các giả định sai của Peter Deutsch

- **Latency is zero.** Ở mức trễ 600 ms, em nhận lỗi sớm hơn trung bình 606,66 ms vì tránh được một lượt đi về. Kiểm tra cục bộ giảm số lượt phải chờ. Độ trễ vật lý của mạng vẫn như cũ.
- **Bandwidth is infinite.** Chặn 25 lần gửi sai cũng tránh truyền 25 thân yêu cầu JSON cùng phần đầu HTTP và các phản hồi. Thí nghiệm đếm yêu cầu, chưa đo số byte hay thông lượng.
- **Transport cost is zero.** Ngay cả khi đặt trễ bằng 0, cách chỉ dùng máy chủ vẫn mất trung bình 7,28 ms, gồm tạo JSON, giao tiếp HTTP, xử lý và đọc phản hồi. Phép đo gộp các bước này nên chưa tách riêng chi phí mạng.

Đây là mô phỏng trên localhost. Máy chủ dùng `time.sleep` một lần để cộng thời gian chờ cho cả lượt đi về. Số đo còn phụ thuộc vào trình duyệt và lịch chạy của hệ điều hành. Khi email đúng định dạng, cả hai chế độ đều phải gửi yêu cầu để máy chủ kiểm tra trùng.

## 6. Kiểm tra khi bỏ qua biểu mẫu

Trên macOS, mở thêm một Terminal khi máy chủ đang chạy và gửi email sai trực tiếp bằng lệnh sau.

```sh
curl -i http://127.0.0.1:3000/api/register -H 'Content-Type: application/json' -d '{"name":"Demo","email":"bad","delay_ms":0}'
```

Máy chủ trả HTTP 422 và `{"message":"Email sai định dạng."}`. Trong [test_lab.py](test_lab.py), em kiểm tra thêm các tình huống sau bằng HTTP trên một cổng riêng.

| Đầu vào | Kết quả |
|---|---|
| Tên toàn khoảng trắng, email sai kiểu hoặc tên miền có hai dấu chấm liên tiếp | 422 |
| JSON hỏng, dữ liệu dạng mảng, mức trễ âm hoặc boolean | 400 |
| Thân yêu cầu vượt 8 KiB | 413 |
| Gửi dạng text/plain | 415 |
| Đăng ký hợp lệ rồi gửi lại với chữ hoa | 201 rồi 409 |
| Thiếu họ tên hoặc email, tên quá 80 hoặc email quá 254 điểm mã | 422 |
| Hai yêu cầu HTTP đồng thời cùng email | Một 201 và một 409 |

Em dùng `Barrier` để hai luồng cùng bắt đầu gửi qua hai kết nối HTTP riêng. Sau khi cả hai trả về, bài kiểm thử sắp xếp mã phản hồi rồi so với `[201, 409]`. Khóa bảo vệ thao tác kiểm tra và lưu trong một tiến trình máy chủ.

[Log 9 bài kiểm thử trên Python 3.12.7](results/unit_tests.txt) · [Cấu hình kiểm thử macOS](.github/workflows/macos.yml)
