# BÀI TẬP 01 – CLIENT-SERVER FORM-VALIDATION SPLIT LAYOUT

## 1. Thông tin chung

| Mục | Thông tin |
|---|---|
| Trường | Học viện Công nghệ Bưu chính Viễn thông – Phân viện Thành phố Hồ Chí Minh |
| Khoa | Công nghệ Thông tin 2 |
| Học phần | INT1405 – Hệ thống Phân tán (Nhóm 2) |
| Giảng viên hướng dẫn | Lê Hà Thanh |
| Họ và tên | Trần Ngọc Tiến |
| Mã sinh viên | N23DCCN062 |
| Lớp | D23CQCNPM01-N |
| Email trường | n23dccn062@student.ptithcm.edu.vn |

**[Bài trả lời 4 câu hỏi cuối Lecture 01 (PDF)](Cau_hoi_Lecture01.pdf)**

## 2. Mô tả bài tập

### Đề bài gốc

> Lecture 01 – Overview, trang 21, *Architecting Latency Hiding*
>
> Lab Assignment Title: Client-Server Form-Validation Split Layout
>
> Architecture & Core Technical Task:
> Design a client-server split architecture offloading input validation to the client to hide WAN latency.
>
> Key Deliverables:
> - Architecture diagram.
> - Latency-hiding rationale.
> - Client/server interface split.
>
> 1. Để máy chủ kiểm tra biểu mẫu và quan sát thời gian chờ một lượt đi về khi nhập sai.
> 2. Dùng JavaScript để kiểm tra định dạng ngay tại client trước khi truyền dữ liệu.
> 3. Đo và so sánh kết quả, chỉ ra giả định sai nào trong tám giả định của Peter Deutsch được giảm ảnh hưởng nhờ kiểm tra cục bộ.

### Diễn giải và mục tiêu

Ứng dụng cho người dùng nhập họ tên và email trên một biểu mẫu duy nhất (*The Illusion of One*), đồng thời cung cấp hai chế độ để đối chiếu trực tiếp: chỉ kiểm tra ở máy chủ và kiểm tra kết hợp tại trình duyệt trước khi gửi. Cả hai phía dùng chung bộ quy tắc kiểm tra họ tên và định dạng email để thông báo lỗi hiển thị nhất quán tại cùng một vị trí.

1. **Chế độ chỉ máy chủ:** Mọi lần bấm gửi đều tạo một yêu cầu `POST /api/register`, chịu đầy đủ thời gian trễ mô phỏng dù dữ liệu sai định dạng.
2. **Chế độ kết hợp:** Trình duyệt chạy hàm `validate` trong JavaScript trước khi gọi `fetch`; nếu phát hiện sai định dạng thì báo lỗi ngay và không gửi yêu cầu qua mạng.
3. **Đo chênh lệch:** Thực hiện 5 cặp đo ở mỗi mức trễ (`0`, `100`, `600`, `1000`, `2000` ms), đếm số POST thực tế và đánh giá ảnh hưởng lên các giả định sai lầm của Peter Deutsch.

## 3. Cơ sở lý thuyết

| Khái niệm | Ý nghĩa trong bài |
|---|---|
| Client-Server Architecture | Trình duyệt hiển thị giao diện và gọi API qua HTTP; máy chủ Python xử lý yêu cầu và lưu danh sách email đã đăng ký. |
| WAN Latency & RTT | Độ trễ khứ hồi qua mạng diện rộng; máy chủ dùng `time.sleep(delay_ms / 1000)` để mô phỏng thời gian chờ một lượt đi về. |
| Latency Hiding | Che giấu độ trễ bằng cách đẩy bước kiểm tra cú pháp độc lập về phía client để phản hồi tức thì khi nhập sai. |
| The Illusion of One | Giữ giao diện, thông báo lỗi và quy tắc đồng bộ để người dùng cảm nhận như đang thao tác trên một hệ thống thống nhất. |
| Authoritative Server Validation | Máy chủ luôn kiểm tra lại toàn bộ dữ liệu và trùng lặp email để ngăn người dùng bỏ qua biểu mẫu hoặc gửi API trực tiếp. |

### Liên hệ với tám giả định sai lầm của Peter Deutsch

| Giả định | Liên hệ với thí nghiệm |
|---|---|
| **Latency is zero** | **Vấn đề chính.** Ở mức trễ 600 ms, kiểm tra cục bộ giúp nhận lỗi sớm hơn trung bình 606,66 ms nhờ tránh một lượt đi về khi nhập sai. |
| **Bandwidth is infinite** | Chặn được 25 lần gửi sai trong phép đo 5 mức trễ đồng nghĩa tránh truyền 25 thân yêu cầu JSON cùng phần đầu HTTP và phản hồi. |
| **Transport cost is zero** | Ngay cả khi đặt trễ 0 ms, chế độ chỉ máy chủ vẫn mất trung bình 7,28 ms cho việc đóng gói JSON, giao tiếp HTTP, xử lý và đọc phản hồi. |
| The network is reliable | Nếu máy chủ tắt hoặc quá thời gian chờ `AbortSignal.timeout(8000)`, client bắt lỗi và hiển thị thông báo thay vì treo giao diện. |
| The network is secure | Không thể tin dữ liệu từ client; mọi yêu cầu trực tiếp qua `curl` vẫn phải qua bước kiểm tra của máy chủ. |
| Topology doesn't change / One administrator / Homogeneous | Mô phỏng chạy trên `127.0.0.1` với mức trễ cố định nên chưa phản ánh biến động tuyến đường và phần cứng mạng thực tế. |

## 4. Thiết kế kiến trúc hệ thống

### Sơ đồ kiến trúc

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

### Trình tự hai chế độ

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant C as Trình duyệt (app.js)
    participant S as Máy chủ (app.py)
    U->>C: Nhập demo@ và bấm Gửi
    alt Chế độ Chỉ máy chủ
        C->>S: POST /api/register
        S->>S: Chờ delay_ms và kiểm tra định dạng
        S-->>C: HTTP 422 (Email sai định dạng)
        C-->>U: Hiển thị lỗi sau hơn 600 ms
    else Chế độ Kết hợp
        C->>C: validate(data) phát hiện sai định dạng
        C-->>U: Hiển thị lỗi ngay (0 POST, khoảng 0,02 ms)
    end
```

| Thành phần | Mã nguồn | Trách nhiệm |
|---|---|---|
| Giao diện biểu mẫu | `public/index.html`, `public/style.css` | Một form dùng thuộc tính `novalidate` cho cả hai chế độ, bảng đo 5 mức trễ và nhật ký thao tác. |
| Client logic & đo | `public/app.js` | Hàm `validate` kiểm tra tên (2–80 ký tự) và email (tối đa 254, chuẩn Unicode), `measure` đếm POST và đo bằng `performance.now()`. |
| Máy chủ HTTP & kiểm tra | `app.py` (`RegistrationServer`, `Handler`) | Phục vụ tệp tĩnh, nhận `POST /api/register`, kiểm tra Content-Type/kích thước/JSON, giả lập độ trễ, kiểm tra dữ liệu và khóa `Lock` khi kiểm tra trùng email. |
| Bộ kiểm thử | `test_lab.py` | Kiểm thử tự động 9 tình huống HTTP từ sai định dạng, vượt giới hạn đến đăng ký đồng thời. |

## 5. Thiết kế giao tiếp HTTP

Endpoint `POST /api/register` nhận đối tượng JSON UTF-8 tối đa `8192` byte (`Content-Type: application/json`). Hai trường `name` và `email` bắt buộc có kiểu chuỗi; `delay_ms` là số nguyên thuộc `{0, 100, 600, 1000, 2000}` (mặc định `600` nếu thiếu). Phản hồi JSON luôn chứa trường `message`.

Ví dụ yêu cầu hợp lệ:

```json
{"name":"Demo Student","email":"demo@example.org","delay_ms":600}
```

Phản hồi thành công (HTTP `201`):

```json
{"message":"Đăng ký thành công."}
```

Phản hồi khi sai định dạng (HTTP `422`):

```json
{"message":"Email sai định dạng."}
```

Khi tên dài hơn 80 hoặc ngắn hơn 2 ký tự (sau `strip()`), email dài quá 254 ký tự hoặc có khoảng trắng/hai dấu chấm liên tiếp, máy chủ trả `422`. Nếu gửi trùng email (không phân biệt hoa thường), máy chủ trả `409`. Yêu cầu vượt `8192` byte trả `413`; sai `Content-Type` trả `415`; JSON hỏng hoặc `delay_ms` sai kiểu trả `400`.

## 6. Công nghệ sử dụng

- **HTML / CSS / JavaScript thuần:** Giao diện biểu mẫu, Fetch API, `AbortSignal.timeout(8000)` và `performance.now()`.
- **Python 3.10+ (thư viện chuẩn):** `http.server.ThreadingHTTPServer`, `json`, `re`, `threading.Lock`, `http.client`, `unittest`.
- **GitHub Actions:** Kiểm thử tự động trên macOS qua `.github/workflows/macos.yml`.

## 7. Cấu trúc thư mục

```text
INT1405-Lab01/
├── app.py                   # Máy chủ HTTP, kiểm tra dữ liệu và khóa đồng thời
├── test_lab.py              # 9 bài kiểm thử HTTP API
├── public/
│   ├── index.html           # Giao diện biểu mẫu và bảng đo 5 mức trễ
│   ├── style.css            # Định dạng giao diện
│   └── app.js               # Kiểm tra tại client, đếm POST và đo thời gian
├── results/
│   └── unit_tests.txt       # Nhật ký chạy 9 kiểm thử trên Python 3.12.7
├── screenshots/             # 5 ảnh chụp màn hình quá trình thực nghiệm
├── Cau_hoi_Lecture01.pdf    # Bài trả lời 4 câu hỏi cuối Lecture 01
├── .github/workflows/macos.yml
└── README.md
```

## 8. Hướng dẫn cài đặt

Cài đặt [Python 3.10 trở lên](https://www.python.org/downloads/). Chương trình chỉ dùng thư viện chuẩn nên không cần cài thêm thư viện ngoài hay tạo môi trường ảo.

```sh
git clone https://github.com/n23dccn062-ngoctien/INT1405-Lab01.git
cd INT1405-Lab01
```

## 9. Hướng dẫn chạy chương trình

| Thao tác | Windows | macOS và Linux |
|---|---|---|
| Khởi động máy chủ | `py app.py` | `python3 app.py` |
| Chạy kiểm thử API | `py -m unittest -v` | `python3 -m unittest -v` |

Mở trình duyệt tại [http://127.0.0.1:3000](http://127.0.0.1:3000) khi máy chủ đang chạy. Danh sách email lưu tạm trong bộ nhớ tiến trình và được xóa khi tắt bằng `Ctrl+C`.

1. Nhập **Demo Student**, giữ mức trễ `600 ms`, chọn **Chỉ tại máy chủ** và gửi email `demo@` để quan sát độ trễ một lượt đi về.
2. Giữ nguyên dữ liệu, chuyển sang **Trình duyệt và máy chủ** rồi gửi lại để thấy thông báo lỗi xuất hiện ngay mà không tốn POST.
3. Bấm **Đo cả 5 mức trễ** để chương trình tự động chạy 50 lượt kiểm tra (5 cặp cho mỗi mức `0, 100, 600, 1000, 2000` ms) và lập bảng so sánh.

## 10. Kết quả thực nghiệm

### Thử nghiệm 4 bước ở mức trễ 600 ms (trên Microsoft Edge)

| Bước | Thao tác | Kết quả quan sát |
|---|---|---|
| [Hình 1](screenshots/server.png) | Chỉ máy chủ, email `demo@` | 1 POST, HTTP `422` sau `606,80 ms` |
| [Hình 2](screenshots/local.png) | Kết hợp, giữ nguyên `demo@` | 0 POST, báo lỗi sau `0,20 ms` (sớm hơn `606,60 ms`) |
| [Hình 3](screenshots/valid.png) | Sửa thành `demo@example.org` | 1 POST, HTTP `201` sau `606,90 ms` |
| [Hình 4](screenshots/browser.png) | Gửi lại `DEMO@example.org` | 1 POST, HTTP `409` sau `607,10 ms` (chỉ máy chủ biết trùng) |

![Nhật ký bốn lần đăng ký](screenshots/browser.png)

### Đo chênh lệch trên 5 mức trễ (50 lượt kiểm tra)

| Trễ thêm (ms) | Máy chủ (ms) | Kết hợp (ms) | Giảm được (ms) | POST máy chủ / kết hợp |
|---:|---:|---:|---:|---:|
| 0 | 7,28 (5,10–10,80) | 0,06 (0,00–0,20) | 7,22 | 5 / 0 |
| 100 | 110,50 (106,70–115,80) | 0,02 (0,00–0,10) | 110,48 | 5 / 0 |
| 600 | 606,68 (606,00–607,70) | 0,02 (0,00–0,10) | 606,66 | 5 / 0 |
| 1000 | 1006,00 (1004,80–1007,10) | 0,02 (0,00–0,10) | 1005,98 | 5 / 0 |
| 2000 | 2006,08 (2005,00–2008,10) | 0,02 (0,00–0,10) | 2006,06 | 5 / 0 |

![Kết quả 50 lượt kiểm tra](screenshots/comparison.png)

Tổng số yêu cầu gửi đi là **25 POST ở chế độ máy chủ** và **0 POST ở chế độ kết hợp**. Một số lần đo tại client đạt `0,00 ms` do giới hạn độ phân giải đồng hồ `performance.now()` của trình duyệt.

## 11. Kiểm thử và xử lý ngoại lệ

Kiểm tra gửi trực tiếp bằng `curl` (bỏ qua giao diện form):

```sh
curl -i http://127.0.0.1:3000/api/register -H 'Content-Type: application/json' -d '{"name":"Demo","email":"bad","delay_ms":0}'
```

Máy chủ trả HTTP `422` kèm `{"message":"Email sai định dạng."}`. Bộ [9 unit tests](test_lab.py) kiểm tra toàn bộ các trường hợp biên ([log kiểm thử](results/unit_tests.txt) · [Workflow macOS](.github/workflows/macos.yml)):

| Mã | Nội dung kiểm thử | Mong đợi | Trạng thái |
|---|---|---|---|
| TC01 | Tên toàn khoảng trắng, email `demo@`, `None`, hai dấu chấm `..` | HTTP `422` | Đạt |
| TC02 | JSON hỏng, kiểu mảng, `delay_ms` âm/boolean, thân > 8 KiB, `text/plain` | HTTP `400`, `413`, `415` | Đạt |
| TC03 | Đăng ký hợp lệ rồi gửi lại bằng chữ hoa | HTTP `201` rồi `409` | Đạt |
| TC04 | Thiếu `name` hoặc `email`, sai kiểu dữ liệu | HTTP `422` | Đạt |
| TC05 | Biên độ dài tên (2–80 ký tự Unicode, ký tự khoảng trắng Unicode) | HTTP `422` hoặc `201` | Đạt |
| TC06 | Biên độ dài email (254 ký tự, tên miền/local-part tiếng Việt có dấu) | HTTP `422` hoặc `201` | Đạt |
| TC07 | Thân rỗng, UTF-8 hỏng, thân đúng 8192 byte | HTTP `400`, `201` | Đạt |
| TC08 | Kiểu và tập giá trị hợp lệ của `delay_ms` (mặc định `600`) | HTTP `400`, `201` | Đạt |
| TC09 | Hai luồng đồng thời (`Barrier`) gửi cùng một email qua 2 kết nối HTTP | Đúng một `201` và một `409` | Đạt |

*Lưu ý tương thích Windows:* Khi từ chối thân yêu cầu vượt 8192 byte (`413`) hoặc sai MIME (`415`), `app.py` đọc xả tối đa 65536 byte còn tồn trên socket trước khi đóng kết nối để tránh lỗi `ConnectionAbortedError (WinError 10053)` trên Windows.

## 12. Kết luận

Việc chuyển kiểm tra định dạng sang JavaScript tại client giúp loại bỏ hoàn toàn các lượt gửi thừa cho đầu vào sai cú pháp, giảm thời gian chờ từ hơn `600 ms` (hoặc `2006 ms`) xuống gần `0 ms` và duy trì trải nghiệm thống nhất trên một giao diện duy nhất. Đồng thời, máy chủ vẫn giữ vai trò quyết định cuối cùng bằng việc kiểm tra độc lập mọi request và đồng bộ hóa kiểm tra trùng lặp bằng `threading.Lock`, tránh rủi ro người dùng giả mạo hoặc bỏ qua form phía client.
