# BÀI LÀM – ĐÁNH GIÁ NĂNG LỰC FRONTEND (K24)

- **Mã đề:** 03
- **Họ tên:** Hoàng Trung Dũng
- **Lớp:** CNTT3
- **Link repository:** https://github.com/DungHueng/K24-CNTT3-_Fronend_DanhGiaNangLuc
- **Hệ điều hành (Windows/macOS):** Windows
- **Mã commit P2 đã nộp trước phút 90 (gõ `git log --oneline -1`):**
- **Phiên bản Node.js (gõ `node -v`):** v26.13.1

## 4.1. Giao diện danh sách sản phẩm

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục techzone_admin. Đánh dấu `[x]` vào các mục đã làm để tự kiểm tra.

- [X] 4.1.1. Bố cục trang
- [X] 4.1.2. Bảng sản phẩm
- [X] 4.1.3. Định dạng dữ liệu
- [ ] 4.1.4. Hiển thị trên điện thoại

## 4.2. Thêm, sửa, xoá sản phẩm qua API

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục techzone_admin.

- [ ] 4.2.1. Tải danh sách
- [ ] 4.2.2. Form thêm sản phẩm
- [ ] 4.2.3. Gửi form
- [ ] 4.2.4. Sửa sản phẩm
- [ ] 4.2.5. Xoá sản phẩm

## 4.3. Tìm kiếm, lọc và phân trang

> Pha 2 – mức AI-2 (được dùng AI, ghi nhật ký ở Mục 4.3.5).

> Mục 4.3.1 đến 4.3.3 và ý c của Mục 4.3.4 chấm trực tiếp trên mã nguồn.

- [X] 4.3.1. Tìm kiếm và lọc
- [X] 4.3.2. Phân trang
- [X] 4.3.3. Đồng bộ URL

### 4.3.4. Phản biện mã do AI sinh

#### a) Thao tác làm danh sách hiển thị sai

Các bước thao tác:

```text
1. Chạy `npm.cmd run api:cham` trong thư mục `techzone_admin`.
2. Tạm đổi import hook của trang trong `src/App.jsx` từ `./hooks/useProductSearch.js` sang `./ai/useProductSearch_ai.js`.
3. Mở `/products?q=dien&page=1`, nhập `laptop` vào ô tìm kiếm và chờ kết quả hiện ra; thao tác được chạy bằng test giao diện `npm.cmd exec vitest -- run tu_kiem_tra/ai_hook_reproduction.test.jsx --reporter=dot` với API mock thật tại `localhost:3001`.
4. Khôi phục import hook đã sửa sau khi tái hiện.
```

Kết quả hiển thị:

```text
Khi URL và ô tìm kiếm đã là `q=laptop`, danh sách laptop hiện ra trước. Khoảng 2,6 giây sau, phản hồi cũ cho `q=dien` đến muộn và thay danh sách bằng các sản phẩm “Điện thoại”, trong khi URL và ô tìm kiếm vẫn là `laptop`. Test tái hiện chạy đạt 1/1.
```

Kết quả đúng:

```text
Khi từ khóa hiện tại là `laptop`, danh sách phải chỉ gồm các sản phẩm khớp tên hoặc SKU với `laptop`; phản hồi của từ khóa cũ không được thay kết quả hiện tại.
```

#### b) Vì sao hook hiển thị sai

Mỗi lần tham số đổi, hook cũ vẫn để request trước chạy và cả request cũ lẫn mới đều gọi `setData` khi nhận phản hồi. API chế độ chậm trả `q=laptop` sau khoảng 100 ms nhưng `q=dien` mất 2.500 ms, nên kết quả mới hiện trước rồi bị kết quả cũ ghi đè; hook cũng không kiểm tra hủy request.

#### c) Hook đã sửa

> Đã chuyển trang danh sách sang `src/hooks/useProductSearch.js`. Hook tạo `AbortController` cho mỗi lần tải, hủy request khi tham số đổi và chỉ cập nhật trạng thái từ request còn hiệu lực; lỗi do hủy không hiển thị như lỗi tải.

### 4.3.5. Nhật ký dùng AI (giữ – sửa – loại bỏ)

> Ghi ít nhất 2 lần dùng AI có ảnh hưởng đến mã nộp. Không dùng AI trong Pha 2 thì xoá bảng và ghi "Không sử dụng AI trong Pha 2".

| Lần | Câu lệnh chính gửi cho AI | Đoạn mã hoặc ý AI đưa ra (file) | Quyết định (giữ/sửa/loại bỏ) | Lý do | Bằng chứng kiểm chứng (chạy thử gì, kết quả) |
|---|---|---|---|---|---|
| 1 | “Viết custom hook tải danh sách sản phẩm theo từ khoá, danh mục, trạng thái và trang.” (ghi trong mã nguồn) | Hook gọi `GET /products`, giữ `data/total/loading/error` (`techzone_admin/src/ai/useProductSearch_ai.js`) | Loại bỏ khỏi luồng danh sách; giữ nguyên file mẫu theo yêu cầu | Khi trang dùng hook, mỗi thay đổi tham số tạo request nhưng hook không hủy/loại phản hồi cũ; kiểm tra API chậm tái hiện dữ liệu cũ ghi đè. Debounce và tải danh mục được xử lý ở trang riêng. | `npm.cmd run api:cham` và test giao diện thật `npm.cmd exec vitest -- run tu_kiem_tra/ai_hook_reproduction.test.jsx --reporter=dot`: test tái hiện đạt 1/1; danh sách laptop bị thay bằng điện thoại từ request `dien` cũ. |
| 2 | “Hãy kiểm tra cấu trúc dự án và triển khai yêu cầu 4.3.1 ‘Tìm kiếm và lọc’ dưới đây.” | Nối API, URL và trạng thái tải/lỗi/rỗng trong `techzone_admin/src/App.jsx`; dùng bảng sản phẩm `techzone_admin/src/components/ProductTable.jsx`; thêm kiểm tra `techzone_admin/tu_kiem_tra/tim_kiem_loc.test.jsx` | Sửa và giữ | Mã ban đầu hiển thị dữ liệu mẫu tĩnh; dùng `axiosClient`/API có sẵn và bổ sung debounce, lọc, chuẩn hóa phân trang. Điều chỉnh sau khi chạy thử để tránh request trùng khi chuẩn hóa URL. | Lần kiểm tra lúc đó, `npm.cmd run tu-kiem-tra -- --reporter=dot`: 8/8 test đạt; test mục 4.3.1 bao gồm gõ nhanh (0 request ở 299 ms, đúng 1 request tại 300 ms), tìm SKU, lọc ở trang 3 về trang 1, từ khóa trắng, `page=-3`, `page=999`, loading/lỗi/rỗng. `npm.cmd exec vite build`: thành công. API mock 120 sản phẩm: `q=dien` có 24, `q=PHON-001` có 1, `category=laptop&status=inactive` có 4; `page=999` API trả 0 dòng/total 120 và trang khi đó chuyển thành 12 (bản lúc đó dùng 10 sản phẩm/trang). API `--data empty` trả 0 dòng/total 0; `--mode loi` trả HTTP 500. |
| 3 | “Tiếp tục triển khai các yêu cầu 4.3.2–4.3.5 trong dự án. Trước khi sửa, hãy kiểm tra cấu trúc hiện có, API, trang danh sách sản phẩm, hook liên quan và nội dung `bai_lam.md`.” | Đổi phân trang/URL và nối hook hủy request (`techzone_admin/src/App.jsx`, `techzone_admin/src/hooks/useProductSearch.js`); thêm test phân trang và race condition (`techzone_admin/tu_kiem_tra/tim_kiem_loc.test.jsx`, `techzone_admin/tu_kiem_tra/use_product_search.test.jsx`) | Sửa và giữ | Phản hồi cũ phải bị hủy và không được cập nhật dữ liệu/trạng thái sau khi tham số đổi; dùng total API để tính trang, giữ nguyên bộ lọc khi điều hướng. Không sửa hook AI gốc. | Tạm dùng hook AI trên trang và chạy `npm.cmd run api:cham`; test giao diện với API thật tái hiện: laptop hiện trước rồi bị danh sách điện thoại cũ của trang đầu ghi đè (tổng truy vấn `dien` là 24). Chạy test đối chứng với hook mới/API thật: laptop vẫn là kết quả sau 2,7 giây, không có lỗi giả. `npm.cmd run tu-kiem-tra -- --reporter=dot`: 12 test sau cùng đạt; `npm.cmd exec vite build`: thành công. API thật trả 12 sản phẩm ở cả trang 1 và 10, total 120, trang 11 rỗng. |

## Ghi chú (không tính điểm)

- Từ khoá được `trim`; chỉ có khoảng trắng được xem là rỗng, bỏ tham số `q` khỏi request và URL.
- Phân trang dùng 12 sản phẩm/trang; số trang tính từ `total` của API. Với 120 sản phẩm có 10 trang; `page=999` được thay bằng trang 10. `page` không phải số nguyên dương (ví dụ `page=-3`) được chuẩn hóa thành trang 1; nếu tổng rỗng thì trang hợp lệ là trang 1.
- Trong mã ban đầu, `App.jsx` còn hiển thị 8 sản phẩm mẫu và chưa có luồng tải API/trạng thái của mục 4.2.1. Bản này dùng `axiosClient` và giữ riêng các trạng thái tải, lỗi, rỗng khi triển khai danh sách API.
