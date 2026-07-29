# BUSINESS WORKFLOW (LUỒNG NGHIỆP VỤ CHI TIẾT)

Hệ thống phải được xây dựng theo đúng quy trình nghiệp vụ của một trường đại học đào tạo theo hệ thống tín chỉ. Mỗi bước phải có giao diện, API, xử lý nghiệp vụ (Business Logic), kiểm tra dữ liệu và cập nhật cơ sở dữ liệu.

---

# Giai đoạn 1. Khởi tạo dữ liệu hệ thống

## 1. Admin khởi tạo hệ thống

Admin thực hiện:

* Tạo tài khoản cho Phòng đào tạo
* Tạo tài khoản Trưởng khoa
* Tạo tài khoản Giảng viên
* Tạo tài khoản Sinh viên
* Quản lý quyền (Role)
* Khóa/Mở khóa tài khoản
* Reset mật khẩu
* Quản lý danh mục quyền

Sau khi tạo tài khoản, hệ thống tự động gửi thông tin đăng nhập cho người dùng.

---

# Giai đoạn 2. Thiết lập cấu trúc đào tạo

## 2. Phòng đào tạo tạo năm học

Ví dụ

2026-2027

Sau khi tạo:

* trạng thái
* ngày bắt đầu
* ngày kết thúc

Chỉ một năm học được Active.

---

## 3. Phòng đào tạo tạo học kỳ

Ví dụ

Học kỳ 1

Học kỳ 2

Học kỳ hè

Mỗi học kỳ gồm

* tên
* năm học
* ngày bắt đầu
* ngày kết thúc
* thời gian đăng ký học phần
* thời gian nhập điểm
* trạng thái

---

## 4. Phòng đào tạo quản lý khoa

Ví dụ

* CNTT
* Kinh tế
* Điện
* Cơ khí

---

## 5. Phòng đào tạo quản lý ngành

Ví dụ

CNTT

↓

Kỹ thuật phần mềm

↓

Khoa học máy tính

↓

Mạng máy tính

↓

AI

Mỗi ngành thuộc một khoa.

---

## 6. Trưởng khoa xây dựng chương trình đào tạo

Bao gồm

* danh sách môn học
* số tín chỉ
* học kỳ khuyến nghị
* môn tiên quyết
* môn song hành
* điều kiện tốt nghiệp

---

# Giai đoạn 3. Quản lý môn học

## 7. Phòng đào tạo tạo môn học

Thông tin

* mã môn
* tên môn
* số tín chỉ
* số tiết lý thuyết
* số tiết thực hành
* khoa phụ trách
* ngành áp dụng
* môn tiên quyết
* môn song hành

---

## 8. Trưởng khoa duyệt môn học

Sau khi tạo

↓

Trưởng khoa

↓

Kiểm tra

↓

Phê duyệt

↓

Môn học được phép mở.

---

# Giai đoạn 4. Mở lớp học phần

## 9. Phòng đào tạo mở lớp học phần

Mỗi lớp học phần gồm

* môn học
* học kỳ
* giảng viên
* sĩ số tối đa
* sĩ số tối thiểu
* phòng học
* lịch học
* trạng thái

---

## 10. Trưởng khoa phân công giảng viên

Trưởng khoa lựa chọn

↓

Lớp học phần

↓

Giảng viên

↓

Lưu

↓

Thông báo tới giảng viên.

---

## 11. Phòng đào tạo xếp lịch học

Bao gồm

* phòng học
* thứ
* ca học
* tiết học
* ngày bắt đầu
* ngày kết thúc

Hệ thống kiểm tra

* trùng phòng
* trùng giảng viên
* trùng lớp
* trùng lịch

Nếu trùng

↓

Không cho lưu.

---

## 12. Phòng đào tạo mở đăng ký học phần

Thiết lập

* thời gian bắt đầu
* thời gian kết thúc
* trạng thái mở

Sau khi mở

↓

Sinh viên được phép đăng ký.

---

# Giai đoạn 5. Sinh viên đăng ký học phần

## 13. Sinh viên đăng nhập

↓

Dashboard

↓

Đăng ký học phần

↓

Danh sách lớp học phần.

---

## 14. Sinh viên chọn lớp học phần

Khi chọn

Hệ thống phải kiểm tra

✓ Môn tiên quyết

✓ Môn song hành

✓ GPA tối thiểu

✓ Không nợ học phí

✓ Không vượt số tín chỉ tối đa

✓ Không dưới số tín chỉ tối thiểu

✓ Không trùng lịch học

✓ Không trùng lịch thi

✓ Lớp còn chỗ

✓ Chưa đăng ký trước đó

Nếu bất kỳ điều kiện nào không đạt

↓

Hiển thị lý do cụ thể.

---

## 15. Đăng ký thành công

Sau khi hợp lệ

↓

Tạo Enrollment

↓

Giảm số lượng chỗ còn lại

↓

Cập nhật Dashboard

↓

Gửi Notification.

---

## 16. Sinh viên hủy đăng ký

Nếu còn trong thời gian cho phép

↓

Xóa Enrollment

↓

Tăng số lượng chỗ.

---

# Giai đoạn 6. Quản lý giảng dạy

## 17. Giảng viên xem lớp

Hiển thị

* danh sách sinh viên
* lịch học
* sĩ số
* tài liệu

---

## 18. Điểm danh

Giảng viên

↓

Chọn buổi học

↓

Điểm danh

Có trạng thái

* Có mặt
* Muộn
* Nghỉ có phép
* Nghỉ không phép

Sau khi lưu

↓

Cập nhật Attendance.

---

## 19. Upload tài liệu

Giảng viên

↓

Upload

↓

Hệ thống lưu

↓

Sinh viên xem được.

---

## 20. Giao bài tập

Giảng viên tạo

* tiêu đề
* mô tả
* deadline
* file đính kèm

↓

Thông báo cho sinh viên.

---

## 21. Sinh viên nộp bài

Sinh viên

↓

Upload bài

↓

Hệ thống kiểm tra deadline

↓

Lưu Submission.

---

## 22. Chấm bài

Giảng viên

↓

Xem bài

↓

Cho điểm

↓

Nhận xét

↓

Lưu.

---

# Giai đoạn 7. Nhập điểm

## 23. Giảng viên nhập điểm

Bao gồm

* chuyên cần
* giữa kỳ
* cuối kỳ
* bài tập
* điểm tổng kết

Hệ thống

↓

Tự tính điểm cuối.

---

## 24. Khóa điểm

Sau khi hoàn thành

↓

Giảng viên gửi

↓

Phòng đào tạo duyệt

↓

Khóa điểm.

---

## 25. Sinh viên xem điểm

Có thể xem

* điểm từng môn
* GPA học kỳ
* GPA tích lũy
* số tín chỉ đạt
* số tín chỉ còn thiếu

---

# Giai đoạn 8. Lịch thi

## 26. Phòng đào tạo tạo lịch thi

Bao gồm

* môn
* phòng
* thời gian
* giám thị

Kiểm tra

* trùng phòng
* trùng giảng viên
* trùng sinh viên

---

## 27. Sinh viên xem lịch thi

Có thể xem

* ngày
* giờ
* phòng
* hình thức thi

---

# Giai đoạn 9. Học phí

## 28. Hệ thống tính học phí

Dựa trên

* số tín chỉ
* học phí/tín chỉ
* miễn giảm
* học bổng

↓

Sinh hóa đơn.

---

## 29. Sinh viên thanh toán

Có thể

* VNPay
* MoMo
* Chuyển khoản

Thanh toán thành công

↓

Cập nhật trạng thái

↓

Cho phép đăng ký học phần.

---

# Giai đoạn 10. AI Assistant

AI có thể

* Trả lời câu hỏi về chương trình đào tạo
* Giải thích điểm
* Giải thích GPA
* Tư vấn chọn môn học
* Gợi ý lộ trình học
* Nhắc lịch học
* Nhắc lịch thi
* Nhắc deadline
* Phân tích học lực
* Phân tích điểm yếu
* Gợi ý tài liệu
* Đề xuất môn nên học học kỳ tiếp theo

---

# Giai đoạn 11. Dashboard

Dashboard theo từng vai trò

Admin

* Tổng số người dùng
* Tổng số sinh viên
* Tổng số giảng viên
* Nhật ký hệ thống

Phòng đào tạo

* Số lớp đang mở
* Tiến độ đăng ký
* Học phí
* Lịch thi

Trưởng khoa

* Giảng viên
* Sinh viên
* GPA trung bình
* Tỷ lệ tốt nghiệp
* Cảnh báo học tập

Giảng viên

* Lớp đang dạy
* Lịch dạy
* Bài tập
* Điểm chưa nhập

Sinh viên

* Lịch học
* Lịch thi
* GPA
* Học phí
* Thông báo
* AI Assistant

---

# Nhật ký hệ thống

Mọi thao tác quan trọng phải được ghi lại.

Ví dụ

* Đăng nhập
* Đăng xuất
* Tạo dữ liệu
* Chỉnh sửa
* Xóa
* Duyệt
* Đăng ký học phần
* Hủy học phần
* Nhập điểm
* Điểm danh
* Thanh toán

Mỗi log lưu

* Người thực hiện
* Vai trò
* Thời gian
* IP
* Thiết bị
* Chức năng
* Dữ liệu trước
* Dữ liệu sau

---

# Quy tắc chung

Mỗi chức năng bắt buộc phải có:

* Giao diện (UI)
* Route
* API
* Entity
* DTO
* Mapper
* Repository
* Service
* Business Logic
* Validation
* Exception Handling
* Phân quyền theo Role
* Ghi nhật ký hệ thống
* Thông báo khi thành công hoặc thất bại

Không được tạo giao diện mà không có API. Không được tạo API mà không có giao diện sử dụng. Toàn bộ Frontend và Backend phải đồng bộ tuyệt đối.
