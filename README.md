# Lab 01 · Giảm độ trễ khi kiểm tra biểu mẫu đăng ký

**Khoa Công nghệ Thông tin 2, Học viện Công nghệ Bưu chính Viễn thông - Phân viện Thành phố Hồ Chí Minh**  
Học phần INT1405 Hệ thống Phân tán · Nhóm 2 · Bài tập chuyên cần chương 1  
Sinh viên **Trần Ngọc Tiến** · **N23DCCN062** · n23dccn062@student.ptithcm.edu.vn

## Đề bài

Lecture 01, trang 21, *Practical Lab: Architecting Latency Hiding*. Thiết kế và hiện thực cách phân chia xử lý giữa trình duyệt và máy chủ để che giấu độ trễ WAN.

1. Xây dựng biểu mẫu đăng ký kiểm tra ở máy chủ. Quan sát thời gian chờ một vòng yêu cầu–phản hồi khi gửi dữ liệu sai.
2. Chuyển mã JavaScript kiểm tra định dạng xuống trình duyệt để báo lỗi trước khi truyền.
3. Đo chênh lệch hiệu năng giữa hai cách. Xác định giả định sai nào trong tám giả định của Peter Deutsch được giải pháp này giảm ảnh hưởng.

## Cài đặt và chạy

Trên MacBook, cài Node.js 22 hoặc 24 từ [trang tải Node.js](https://nodejs.org/en/download), rồi mở Terminal. Em dùng các lệnh sau để lấy mã nguồn và chạy máy chủ. Chương trình dùng thư viện chuẩn của Node.js.

```sh
node --version
git clone https://github.com/n23dccn062-ngoctien/INT1405-Lab01.git
cd INT1405-Lab01
node server.mjs
```

Mở http://127.0.0.1:3000 trong trình duyệt. Chương trình chỉ dùng thư viện chuẩn của Node.js. Dừng bằng Ctrl+C. Danh sách email nằm trong bộ nhớ và được xóa khi khởi động lại server.

## Kiến trúc và giao diện HTTP

```mermaid
flowchart TD
    A[Trình duyệt tải HTML và JavaScript] --> B{Chế độ kiểm tra}
    B -->|Chỉ tại máy chủ| D[POST /api/register]
    B -->|Kiểm tra cục bộ| C{Tên và email hợp lệ?}
    C -->|Sai| E[Hiển thị lỗi ngay]
    C -->|Đúng| D
    D --> F[Máy chủ mô phỏng độ trễ 600 ms]
    F --> G[Phân tích JSON và kiểm tra lại dữ liệu]
    G --> H{Hợp lệ và email mới?}
    H -->|Có| I[Lưu email và trả 201]
    H -->|Không| J[Trả lỗi cho trình duyệt]
```

Trình duyệt tải biểu mẫu qua `GET /`. Trong chế độ kiểm tra cục bộ, `public/app.mjs` gọi quy tắc chung trong `public/rules.mjs`. Tên sau khi bỏ khoảng trắng hai đầu phải dài 2–80 ký tự. Email tối đa 254 ký tự, có một dấu @, phần miền có dấu chấm và không chứa khoảng trắng. Đây là kiểm tra định dạng cơ bản.

Khi cần gửi, client gọi `POST /api/register` với `Content-Type: application/json` và đối tượng như `{"name":"Demo Student","email":"demo@example.org"}`. Máy chủ kiểm tra lại toàn bộ dữ liệu trước khi thay đổi trạng thái. Chỉ máy chủ biết email nào đã đăng ký. Email được so sánh sau khi chuyển về chữ thường. Phản hồi là JSON có trường `message`. Mã 201 báo thành công, 400 báo JSON sai cú pháp, 413 báo thân yêu cầu vượt 8 KiB, 415 báo sai loại nội dung, 422 báo dữ liệu không hợp lệ và 409 báo trùng email.

## Thực nghiệm

Khởi động server mới, nhập tên **Demo Student**, thực hiện bốn lần gửi theo thứ tự dưới đây. Nhật ký dùng `performance.now()` từ lúc bắt đầu kiểm tra đến khi có kết quả để hiển thị. Số POST chỉ tính yêu cầu đăng ký. Máy chủ thêm 600 ms cho mỗi lần gọi API để mô phỏng chi phí chờ WAN trên localhost.

| Chế độ | Email mẫu | Số POST | Kết quả | Thời gian đo |
|---|---|---:|---|---:|
| Chỉ tại máy chủ | demo@ | 1 | 422, sai định dạng | 614,1 ms |
| Trình duyệt + máy chủ | demo@ | 0 | Báo lỗi tại biểu mẫu | 0,1 ms |
| Trình duyệt + máy chủ | demo@example.org | 1 | 201, đăng ký thành công | 606,6 ms |
| Trình duyệt + máy chủ | DEMO@example.org | 1 | 409, trùng email | 606,7 ms |

![Nhật ký bốn lần gửi biểu mẫu trên Microsoft Edge](evidence/browser.png)

Em dùng lại cùng địa chỉ `demo@` để so sánh hai chế độ. Khi kiểm tra ngay trên trình duyệt, biểu mẫu trả lỗi sớm hơn **614,0 ms** trong lần đo này và bỏ được một vòng HTTP đồng bộ. Giả định sai được minh họa trực tiếp là **“Latency is zero”** (độ trễ bằng 0). Người dùng có thể sửa lỗi định dạng ngay khi gửi biểu mẫu. Dữ liệu hợp lệ vẫn cần một vòng HTTP để máy chủ xác nhận đăng ký. Thời gian trên là kết quả của cấu hình mô phỏng và có thể dao động giữa các lần chạy.

## Kiểm tra khi bỏ qua JavaScript của trình duyệt

Để kiểm tra phần xử lý của máy chủ, em gửi cùng loại dữ liệu sai thẳng vào API. Trên macOS, giữ Terminal chạy máy chủ và mở một Terminal thứ hai để thử.

```sh
curl -i http://127.0.0.1:3000/api/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Demo","email":"bad"}'
```

Máy chủ trả HTTP 422 cùng thông báo “Email sai định dạng.” Nếu gửi tên toàn khoảng trắng với email hợp lệ, máy chủ cũng trả 422. Nếu chỉ gửi ký tự `{`, máy chủ trả 400 vì chưa đọc được dữ liệu JSON. Các trường hợp này kiểm tra được cả khi người gửi bỏ qua hoàn toàn biểu mẫu.
