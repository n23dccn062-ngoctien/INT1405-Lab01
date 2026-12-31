# Lab 01 · Client-Server Form-Validation Split Layout

| Thông tin | Nội dung |
|---|---|
| Trường | Học viện Công nghệ Bưu chính Viễn thông - Phân viện Thành phố Hồ Chí Minh |
| Khoa | Công nghệ Thông tin 2 |
| Học phần | INT1405 Hệ thống Phân tán · Nhóm 2 |
| Sinh viên | Trần Ngọc Tiến · N23DCCN062 · D23CQCNPM01-N |
| Email | n23dccn062@student.ptithcm.edu.vn |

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

Tên dài 2–80 ký tự sau khi bỏ khoảng trắng hai đầu. Email tối đa 254 ký tự, có một dấu @, tên miền có ít nhất hai phần và không chứa khoảng trắng. Mức trễ nhận các số nguyên 0, 100, 600, 1000 hoặc 2000 ms. Khi thiếu trường này, máy chủ dùng 600 ms.

## 4. Các bước thử trên biểu mẫu

Khởi động máy chủ mới, nhập **Demo Student**, giữ mức trễ 600 ms và thực hiện lần lượt.

| Bước | Thao tác | Kết quả đo trên Edge |
|---|---|---|
| [1](screenshots/server.png) | Chỉ tại máy chủ, nhập `demo@` | 1 POST, HTTP 422 sau 608,50 ms |
| [2](screenshots/local.png) | Giữ nguyên email, chuyển sang kết hợp | 0 POST, báo lỗi sau 0,10 ms |
| [3](screenshots/valid.png) | Sửa thành `demo@example.org` | 1 POST, HTTP 201 sau 604,00 ms |
| [4](screenshots/browser.png) | Gửi lại với `DEMO@example.org` | 1 POST, HTTP 409 sau 605,40 ms |

![Nhật ký bốn lần đăng ký](screenshots/browser.png)

Ở bước 2, em nhận được cùng thông báo lỗi sớm hơn **608,40 ms**. Đến bước 4, trình duyệt vẫn gửi yêu cầu vì chỉ máy chủ có danh sách email đã đăng ký.

## 5. Đo chênh lệch theo độ trễ

Bấm **Đo cả 5 mức trễ**. Nút này dùng riêng mẫu `Demo Student` và `demo@`. Ở mỗi mức, chương trình đo một lần chỉ dùng máy chủ rồi một lần kết hợp. Em lấy hiệu hai lần đọc `performance.now()` từ lúc bắt đầu xử lý đến lúc có thông báo cục bộ hoặc đọc xong JSON. Cột cuối bằng thời gian máy chủ trừ thời gian kết hợp.

| Trễ thêm (ms) | Chỉ máy chủ (ms) | Kết hợp (ms) | Giảm được (ms) |
|---:|---:|---:|---:|
| 0 | 7,30 | 0,20 | 7,10 |
| 100 | 111,90 | 0,10 | 111,80 |
| 600 | 605,00 | 0,00 | 605,00 |
| 1000 | 1004,50 | 0,00 | 1004,50 |
| 2000 | 2004,30 | 0,00 | 2004,30 |

![Kết quả khi đo tự động trên localhost](screenshots/comparison.png)

Năm lần thử sai tạo 5 POST ở chế độ chỉ dùng máy chủ và 0 POST ở chế độ kết hợp. Khi đặt trễ bằng 0, em vẫn phải chờ 7,30 ms để gửi, xử lý và nhận phản hồi. Các số 0,00 ms ở cột kết hợp xuất hiện khi phép đo quá ngắn so với độ phân giải đồng hồ trình duyệt.

Giả định sai thể hiện rõ nhất là **Latency is zero**. Nếu em nhập sai ba lần rồi mới nhập đúng, cách thứ nhất cần bốn lượt trao đổi. Cách kết hợp chỉ cần gửi lần cuối nếu cả ba lỗi đều phát hiện được tại trình duyệt. RTT của đường truyền vẫn như cũ, số lượt phải chờ giảm đi. Thí nghiệm dùng `time.sleep` một lần trên localhost để mô phỏng tổng độ trễ đi về. Mỗi mức chỉ đo một cặp nên số liệu minh họa cho lần chạy này.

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
