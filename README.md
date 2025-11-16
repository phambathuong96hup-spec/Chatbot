# Trợ lý Y tế AI với Kiến trúc RAG và Vector Embeddings

Đây là một ứng dụng chatbot thông minh được xây dựng bằng React, TypeScript, và Google Gemini API. Ứng dụng này đã được nâng cấp để sử dụng kiến trúc **Retrieval-Augmented Generation (RAG)**, một kỹ thuật AI tiên tiến để cung cấp câu trả lời cực kỳ chính xác dựa trên một cơ sở kiến thức tùy chỉnh.

## 🔑 Quản lý API Key An toàn

Ứng dụng này được thiết kế để **không lưu trữ API key của bạn trong mã nguồn**, giúp bạn chia sẻ dự án này lên GitHub một cách an toàn.

**Cách hoạt động:**
1.  Lần đầu tiên bạn chạy ứng dụng, một hộp thoại sẽ hiện ra yêu cầu bạn nhập Google Gemini API Key.
2.  Key này sẽ được lưu vào **bộ nhớ cục bộ (localStorage)** của trình duyệt của bạn.
3.  Trong những lần truy cập tiếp theo, ứng dụng sẽ tự động sử dụng key đã lưu mà không hỏi lại.
4.  Mã nguồn trên GitHub của bạn vẫn hoàn toàn "sạch", không chứa bất kỳ thông tin nhạy cảm nào.

## ✨ Kiến trúc hoạt động như thế nào?

Thay vì gửi toàn bộ tài liệu cho AI mỗi khi có câu hỏi, ứng dụng này thông minh hơn:

1.  **Nạp và Phân mảnh:** Khi khởi động, ứng dụng sẽ đọc tất cả các tệp tài liệu bạn cung cấp (.txt, .pdf, .xlsx, .docx).
2.  **Vector hóa (Embedding):** Mỗi đoạn thông tin sau đó được chuyển đổi thành một "vector" ngữ nghĩa (một chuỗi các con số) bằng mô hình `text-embedding-004` của Google. Các vector này đại diện cho ý nghĩa của văn bản.
3.  **Lưu trữ Vector:** Tất cả các vector được lưu trữ trong một cơ sở dữ liệu vector tạm thời ngay trên trình duyệt.
4.  **Tìm kiếm tương đồng:** Khi người dùng đặt câu hỏi, câu hỏi đó cũng được chuyển thành vector. Ứng dụng sẽ tìm kiếm trong cơ sở dữ liệu để tìm ra các đoạn văn bản có vector gần nhất (liên quan nhất) với vector của câu hỏi.
5.  **Tạo sinh Tăng cường (Augmented Generation):** Chỉ những đoạn văn bản liên quan nhất được gửi đến mô hình `gemini-2.5-flash` làm ngữ cảnh. Dựa trên thông tin chắt lọc và chính xác này, AI sẽ tạo ra câu trả lời.

**Lợi ích:**
- **Độ chính xác cao:** AI trả lời dựa trên thông tin liên quan nhất, giảm thiểu việc bịa đặt.
- **Hiệu quả:** Tối ưu hóa việc sử dụng API và tăng tốc độ phản hồi.
- **Thông minh:** Hiểu được ý nghĩa của câu hỏi thay vì chỉ khớp từ khóa.

## 🛠️ Cách Tùy chỉnh Cơ sở Kiến thức

Để thay đổi hoặc mở rộng kiến thức cho chatbot, hãy làm theo các bước sau:

1.  **Thêm Tệp Dữ liệu:**
    -   Tải các tệp tài liệu của bạn (.pdf, .docx, .txt, .xlsx...) lên thư mục gốc của dự án.

2.  **Cập nhật Danh sách Tệp trong Mã nguồn:**
    -   Mở tệp `App.tsx`.
    -   Tìm hằng số `KNOWLEDGE_FILES` ở gần đầu tệp.
    -   Chỉnh sửa mảng này để trỏ đến các tệp tài liệu của bạn.

    ```javascript
    // Ví dụ trong App.tsx

    const KNOWLEDGE_FILES = [
        '/benh-tieu-duong.pdf',
        '/huong-dan-dinh-duong.docx',
        '/danh-sach-thuoc.xlsx',
        '/paracetamol.txt'
    ];
    ```

3.  Lưu tệp `App.tsx`. Ứng dụng bây giờ sẽ tự động nạp và vector hóa kiến thức từ các tệp bạn vừa chỉ định khi nó được tải lại.

## 🚀 Hướng dẫn Triển khai và Nhúng vào Google Sites

Vì ứng dụng giờ đây yêu cầu người dùng nhập API key, bạn có thể tự tin đăng tải nó lên bất kỳ dịch vụ lưu trữ web tĩnh nào.

### Bước 1: Đăng tải lên GitHub Pages

1.  Đẩy mã nguồn của bạn lên một repository GitHub công khai.
2.  Trong trang repository, đi tới "Settings" > "Pages".
3.  Trong phần "Build and deployment", chọn "Deploy from a branch", sử dụng nhánh `main` và thư mục `/ (root)`.
4.  Lưu lại và đợi vài phút để GitHub triển khai trang web của bạn. Bạn sẽ nhận được một URL công khai.

### Bước 2: Nhúng vào Google Sites

1.  Mở trang Google Site của bạn.
2.  Sử dụng công cụ **Nhúng** (Embed) và chọn **Theo URL** (By URL).
3.  Dán URL GitHub Pages của bạn vào.
4.  Chèn và điều chỉnh kích thước khung nhúng.
5.  **Xuất bản** (Publish) trang Google Site của bạn.

Bây giờ chatbot với cơ sở kiến thức do chính bạn tạo ra đã được tích hợp và hoạt động ngay trên trang Google Site!