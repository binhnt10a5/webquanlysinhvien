Admin	Nghiệp vụ của Admin
Mục tiêu
Admin chịu trách nhiệm quản trị hệ thống, đảm bảo hệ thống hoạt động ổn định, quản lý tài khoản và phân quyền cho người dùng.
________________________________________
1. Đăng nhập hệ thống
•	Nhập tài khoản và mật khẩu. 
•	Hệ thống xác thực thông tin. 
•	Đăng nhập thành công vào trang quản trị. 
________________________________________
2. Quản lý tài khoản
Admin có thể:
•	Tạo tài khoản. 
•	Cập nhật thông tin tài khoản. 
•	Khóa/Mở khóa tài khoản. 
•	Đặt lại mật khẩu. 
•	Xóa tài khoản (nếu chưa phát sinh dữ liệu hoặc theo quy định của hệ thống). 
Các loại tài khoản gồm:
•	Phòng đào tạo 
•	Trưởng khoa 
•	Giảng viên 
•	Sinh viên (nếu trường cho phép Admin tạo trực tiếp) 
________________________________________
3. Phân quyền
Admin gán quyền cho từng tài khoản.
Ví dụ:
Nguyễn Văn A
↓

Role

✓ Phòng đào tạo
hoặc
Trần Văn B

↓

Role

✓ Giảng viên
________________________________________
4. Quản lý vai trò (Role)
Admin quản lý các nhóm quyền như:
•	Admin 
•	Phòng đào tạo 
•	Trưởng khoa 
•	Giảng viên 
•	Sinh viên 
Có thể thêm quyền mới nếu hệ thống hỗ trợ.
________________________________________
5. Quản lý thông tin hệ thống
Ví dụ:
•	Tên trường. 
•	Logo. 
•	Email hệ thống. 
•	Năm học hiện hành. 
•	Học kỳ mặc định. 
•	Quy định đăng nhập. 
________________________________________
6. Theo dõi nhật ký hệ thống (Audit Log)
Admin xem:
•	Ai đăng nhập. 
•	Ai tạo dữ liệu. 
•	Ai sửa dữ liệu. 
•	Ai xóa dữ liệu. 
•	Thời gian thao tác. 
Ví dụ:
10:20

Phòng đào tạo

↓

Tạo sinh viên
________________________________________
7. Sao lưu và phục hồi dữ liệu
Admin có thể:
•	Backup cơ sở dữ liệu. 
•	Khôi phục dữ liệu từ bản sao lưu. 
•	Lập lịch sao lưu định kỳ (nếu hệ thống hỗ trợ). 
________________________________________
8. Thống kê hoạt động hệ thống
Ví dụ:
•	Tổng số tài khoản. 
•	Số tài khoản đang hoạt động. 
•	Số lượt đăng nhập. 
•	Nhật ký lỗi. 	Admin
│
├── Đăng nhập
├── Quản lý tài khoản
│      ├── Tạo tài khoản
│      ├── Cập nhật tài khoản
│      ├── Khóa/Mở khóa
│      └── Đặt lại mật khẩu
│
├── Phân quyền người dùng
├── Quản lý vai trò
├── Quản lý cấu hình hệ thống
├── Xem nhật ký hoạt động
├── Sao lưu dữ liệu
└── Khôi phục dữ liệu
Phòng đào tạo 	Nghiệp vụ của Phòng đào tạo
Mục tiêu
Phòng đào tạo chịu trách nhiệm quản lý toàn bộ dữ liệu và quy trình đào tạo của nhà trường, từ tổ chức chương trình đào tạo, quản lý sinh viên đến mở lớp học phần và theo dõi kết quả học tập.
________________________________________
1. Đăng nhập
•	Đăng nhập vào hệ thống. 
•	Truy cập các chức năng theo quyền được cấp. 
________________________________________
2. Quản lý khoa
Chức năng
•	Thêm khoa. 
•	Cập nhật thông tin khoa. 
•	Xóa khoa (nếu chưa phát sinh dữ liệu liên quan). 
•	Xem danh sách khoa. 
•	Chỉ định hoặc thay đổi trưởng khoa. 
Luồng:
Tạo khoa
      ↓
Chưa có trưởng khoa
      ↓
Sau khi có giảng viên
      ↓
Chọn trưởng khoa
________________________________________
3. Quản lý giảng viên
Chức năng
•	Thêm hồ sơ giảng viên. 
•	Cập nhật thông tin. 
•	Chuyển giảng viên sang khoa khác (nếu cần). 
•	Xem danh sách. 
•	Ngừng công tác hoặc khóa hồ sơ. 
Khi tạo:
Nhập thông tin

↓

Chọn khoa

↓

Lưu
________________________________________
4. Quản lý ngành
Ví dụ
Khoa CNTT

↓

Kỹ thuật phần mềm

↓

Khoa học máy tính

↓

Hệ thống thông tin
Chức năng
•	Thêm ngành. 
•	Sửa ngành. 
•	Xóa ngành. 
•	Xem danh sách. 
________________________________________
5. Quản lý học phần
Ví dụ
Java

3 tín chỉ

↓

Tiên quyết:

Lập trình C
Chức năng
•	Thêm học phần. 
•	Cập nhật học phần. 
•	Khai báo số tín chỉ. 
•	Khai báo học phần tiên quyết. 
•	Xóa học phần. 
________________________________________
6. Quản lý chương trình đào tạo
Đây là nghiệp vụ quan trọng.
Ví dụ
Ngành:

Kỹ thuật phần mềm

↓

Khóa

2024

↓

Thêm học phần

↓

Lưu CTĐT
Chức năng
•	Tạo chương trình đào tạo. 
•	Chọn ngành áp dụng. 
•	Chọn khóa áp dụng. 
•	Thêm hoặc xóa học phần trong chương trình. 
•	Cập nhật chương trình. 
________________________________________
7. Quản lý sinh viên
Chức năng
•	Thêm sinh viên. 
•	Cập nhật hồ sơ. 
•	Chuyển lớp. 
•	Thôi học. 
•	Tốt nghiệp. 
Khi tạo
Thông tin

↓

Chọn ngành

↓

Chọn khóa

↓

Hệ thống tự gán CTĐT
________________________________________
8. Quản lý học kỳ
Ví dụ
2026

↓

Học kỳ 1

↓

Mở đăng ký
Chức năng
•	Tạo học kỳ. 
•	Khóa/Mở học kỳ. 
•	Thiết lập thời gian đăng ký học phần. 
________________________________________
9. Mở lớp học phần
Ví dụ
Java

↓

HK1

↓

Giảng viên A

↓

60 sinh viên
Chức năng
•	Chọn học phần. 
•	Chọn học kỳ. 
•	Phân công giảng viên. 
•	Khai báo sĩ số. 
•	Khai báo lịch học, phòng học. 
•	Mở hoặc hủy lớp học phần. 
________________________________________
10. Quản lý đăng ký học phần
Chức năng
•	Xem danh sách sinh viên đăng ký. 
•	Duyệt hoặc hủy đăng ký (nếu quy trình có bước duyệt). 
•	Điều chỉnh đăng ký khi cần. 
•	Kiểm tra điều kiện học phần (tiên quyết, số tín chỉ...). 
________________________________________
11. Quản lý kết quả học tập
Chức năng
•	Xem điểm do giảng viên nhập. 
•	Khóa điểm sau khi hoàn tất. 
•	Xuất bảng điểm. 
•	Theo dõi kết quả học tập. 
________________________________________
12. Thống kê - Báo cáo
Ví dụ
•	Danh sách sinh viên. 
•	Danh sách giảng viên. 
•	Số lượng sinh viên theo khoa. 
•	Số lượng lớp học phần. 
•	Thống kê kết quả học tập. 
•	Thống kê tỷ lệ tốt nghiệp.	

Trưởng khoa 	Nghiệp vụ của Trưởng khoa
Mục tiêu
Trưởng khoa chịu trách nhiệm quản lý hoạt động chuyên môn của khoa, giám sát giảng viên và phối hợp với Phòng đào tạo trong việc tổ chức giảng dạy.
________________________________________
1. Đăng nhập
•	Đăng nhập vào hệ thống. 
•	Truy cập các chức năng theo quyền. 
________________________________________
2. Quản lý thông tin cá nhân
Chức năng
•	Xem thông tin cá nhân. 
•	Cập nhật số điện thoại, email, địa chỉ... 
•	Đổi mật khẩu. 
________________________________________
3. Quản lý giảng viên trong khoa
Chức năng
•	Xem danh sách giảng viên thuộc khoa. 
•	Xem thông tin chi tiết của từng giảng viên. 
•	Theo dõi khối lượng giảng dạy. 
Trưởng khoa chỉ có quyền xem và quản lý trong phạm vi khoa mình.
________________________________________
4. Quản lý phân công giảng dạy
Chức năng
•	Xem danh sách lớp học phần đã được phân công. 
•	Đề xuất hoặc xác nhận phân công giảng viên (tùy quy trình của hệ thống). 
•	Theo dõi khối lượng giảng dạy của từng giảng viên. 
Ví dụ:
Lớp HP: Lập trình Java

↓

Giảng viên: Nguyễn Văn A

↓

Trưởng khoa xác nhận
________________________________________
5. Xem chương trình đào tạo của khoa
Chức năng
•	Xem các chương trình đào tạo thuộc khoa. 
•	Xem danh sách học phần trong từng chương trình. 
•	Góp ý hoặc đề xuất điều chỉnh chương trình đào tạo (nếu quy trình cho phép). 
Quyền tạo hoặc chỉnh sửa chính thức vẫn thuộc Phòng đào tạo.
________________________________________
6. Theo dõi tình hình học tập
Chức năng
•	Xem danh sách sinh viên của khoa. 
•	Theo dõi kết quả học tập theo lớp hoặc theo ngành. 
•	Xem thống kê tỷ lệ đạt, rớt, tốt nghiệp. 
________________________________________
7. Xem báo cáo
Chức năng
•	Thống kê số lượng giảng viên trong khoa. 
•	Thống kê số lượng sinh viên. 
•	Thống kê lớp học phần đang mở. 
•	Thống kê khối lượng giảng dạy.
	Trưởng khoa
│
├── Đăng nhập
├── Quản lý thông tin cá nhân
├── Xem giảng viên thuộc khoa
├── Quản lý/Xác nhận phân công giảng dạy
├── Xem chương trình đào tạo
├── Theo dõi tình hình học tập
└── Xem báo cáo thống kê
Giảng viên 	Nghiệp vụ của Giảng viên (hoàn chỉnh)
Mục tiêu
Giảng viên chịu trách nhiệm thực hiện hoạt động giảng dạy đối với các lớp học phần được phân công, cung cấp tài liệu học tập, tạo các bài tập/bài kiểm tra, đánh giá kết quả học tập của sinh viên và cập nhật các điểm thành phần cần thiết vào hệ thống.
________________________________________
1. Đăng nhập hệ thống
Mô tả:
Giảng viên sử dụng tài khoản được cấp để truy cập hệ thống.
Quy trình:
Giảng viên nhập tài khoản + mật khẩu
            ↓
Hệ thống xác thực
            ↓
Đăng nhập thành công
            ↓
Hiển thị chức năng theo quyền Giảng viên
________________________________________
2. Quản lý thông tin cá nhân
Chức năng:
Giảng viên có thể:
•	Xem thông tin cá nhân. 
•	Cập nhật thông tin liên hệ: 
o	Email. 
o	Số điện thoại. 
o	Địa chỉ. 
•	Thay đổi mật khẩu. 
Lưu ý:
Các thông tin nghiệp vụ như:
•	Khoa. 
•	Mã giảng viên. 
•	Chức danh. 
do Phòng đào tạo quản lý, giảng viên không tự sửa.
________________________________________
3. Xem thông tin phân công giảng dạy
Mô tả:
Giảng viên xem các lớp học phần được Phòng đào tạo phân công.
Thông tin hiển thị:
•	Tên học phần. 
•	Mã học phần. 
•	Lớp học phần. 
•	Học kỳ. 
•	Năm học. 
•	Lịch học. 
•	Phòng học. 
•	Số lượng sinh viên. 
Quy trình:
Phòng đào tạo phân công giảng dạy

↓

Giảng viên đăng nhập

↓

Xem danh sách lớp được phân công
________________________________________
4. Quản lý lớp học phần
Mô tả:
Giảng viên quản lý thông tin của các lớp học phần mình phụ trách.
Chức năng:
•	Xem danh sách sinh viên trong lớp. 
•	Xem thông tin sinh viên. 
•	Theo dõi tình trạng học tập. 
•	Gửi thông báo cho lớp. 
Ví dụ:
Lớp:
Lập trình Java - CNTT01

Sinh viên:
Nguyễn Văn A
Trần Văn B
...
________________________________________
5. Quản lý tài liệu học tập
Mô tả:
Giảng viên cung cấp tài liệu phục vụ quá trình học tập.
Chức năng:
•	Tạo tài liệu. 
•	Upload tài liệu. 
•	Cập nhật tài liệu. 
•	Xóa tài liệu. 
•	Xem danh sách tài liệu đã đăng tải. 
Thông tin tài liệu:
Thuộc tính	Mô tả
Tên tài liệu	Tên file/tài liệu
Mô tả	Nội dung tài liệu
Loại tài liệu	Giáo trình, bài giảng, tham khảo...
File đính kèm	File PDF, Word,...
Học phần	Học phần áp dụng
Lớp học phần	Lớp được xem tài liệu
Ngày đăng	Thời gian tạo
Quy trình:
Giảng viên chọn lớp học phần

↓

Tạo tài liệu

↓

Upload file

↓

Sinh viên có thể xem/tải tài liệu
________________________________________
6. Tạo bài tập / bài kiểm tra
Mô tả:
Giảng viên tạo các hoạt động đánh giá trong quá trình học.
Thông tin bài kiểm tra:
•	Tên bài kiểm tra. 
•	Nội dung/mô tả. 
•	Học phần. 
•	Lớp học phần. 
•	Thời gian bắt đầu. 
•	Thời gian kết thúc. 
•	Thời gian làm bài. 
•	Điểm tối đa. 
•	File đính kèm. 
•	Loại bài kiểm tra. 
________________________________________
Phân loại bài kiểm tra
Khi tạo bài kiểm tra, giảng viên lựa chọn loại đánh giá:
________________________________________
6.1. Bài kiểm tra thường xuyên
Mục đích:
Đánh giá quá trình học tập thường xuyên của sinh viên.
Ví dụ:
•	Bài tập chương. 
•	Bài kiểm tra nhỏ. 
•	Bài tập tuần. 
Điểm được hệ thống đưa vào:
Điểm thường xuyên (30%)
________________________________________
6.2. Kiểm tra trắc nghiệm
Mục đích:
Đánh giá kiến thức thông qua câu hỏi trắc nghiệm.
Ví dụ:
•	Quiz online. 
•	Kiểm tra giữa chương. 
Điểm được hệ thống đưa vào:
Điểm kiểm tra trắc nghiệm (15%)
________________________________________
6.3. Đánh giá ý thức
Mục đích:
Đánh giá thái độ và mức độ tham gia học tập.
Ví dụ:
•	Tham gia thảo luận. 
•	Hoàn thành nhiệm vụ. 
•	Ý thức trong giờ học. 
Điểm được lưu để đánh giá quá trình học tập.
________________________________________
7. Chấm điểm bài tập / bài kiểm tra
Mô tả:
Sau khi sinh viên hoàn thành bài kiểm tra, giảng viên thực hiện chấm điểm.
Chức năng:
•	Xem danh sách bài làm. 
•	Nhập điểm. 
•	Nhận xét. 
•	Cập nhật điểm. 
Quy trình:
Sinh viên nộp bài

↓

Giảng viên xem bài làm

↓

Giảng viên chấm điểm

↓

Lưu điểm

↓

Hệ thống tự động cập nhật bảng điểm
________________________________________
8. Quản lý điểm chuyên cần
Mô tả:
Giảng viên nhập điểm chuyên cần dựa trên quá trình tham gia học tập của sinh viên.
Thông tin:
•	Số buổi tham gia. 
•	Số buổi vắng. 
•	Điểm chuyên cần. 
Điểm này chiếm:
5% điểm tổng kết
Quy trình:
Giảng viên chọn lớp

↓

Nhập điểm chuyên cần

↓

Lưu

↓

Hệ thống cập nhật bảng điểm
________________________________________
9. Nhập điểm thi cuối kỳ
Mô tả:
Giảng viên nhập điểm thi cuối kỳ sau khi kết thúc môn học.
Thông tin:
•	Sinh viên. 
•	Điểm thi. 
Điểm này chiếm:
50% điểm tổng kết
Quy trình:
Giảng viên chọn lớp học phần

↓

Nhập điểm thi cuối kỳ

↓

Lưu điểm

↓

Hệ thống tính điểm tổng kết
________________________________________
10. Tự động tổng hợp điểm
Giảng viên không nhập điểm tổng kết.
Hệ thống tự tính:
Điểm tổng kết =
(Điểm thường xuyên × 30%)
+
(Điểm chuyên cần × 5%)
+
(Điểm trắc nghiệm × 15%)
+
(Điểm thi cuối kỳ × 50%)
Nguồn dữ liệu:
Thành phần	Lấy từ
Điểm thường xuyên	Các bài kiểm tra loại "Bài kiểm tra thường xuyên"
Điểm chuyên cần	Giảng viên nhập
Điểm trắc nghiệm	Các bài kiểm tra loại "Kiểm tra trắc nghiệm"
Điểm thi cuối kỳ	Giảng viên nhập
________________________________________
11. Xem kết quả học tập của lớp
Chức năng:
Giảng viên xem:
•	Điểm từng bài kiểm tra. 
•	Điểm chuyên cần. 
•	Điểm thi cuối kỳ. 
•	Điểm tổng kết. 
•	Danh sách sinh viên đạt/chưa đạt. 
________________________________________
12. Xem báo cáo giảng dạy cá nhân
Chức năng:
•	Số lớp đang phụ trách. 
•	Số lượng sinh viên. 
•	Danh sách học phần giảng dạy. 
•	Kết quả học tập của lớp.
	GIẢNG VIÊN

├── Đăng nhập
│
├── Quản lý thông tin cá nhân
│
├── Xem phân công giảng dạy
│
├── Quản lý lớp học phần
│
├── Quản lý tài liệu học tập
│       ├── Tạo tài liệu
│       ├── Upload tài liệu
│       └── Cập nhật tài liệu
│
├── Tạo bài tập / bài kiểm tra
│       ├── Bài kiểm tra thường xuyên
│       ├── Kiểm tra trắc nghiệm
│       └── Đánh giá ý thức
│
├── Chấm điểm bài kiểm tra
│
├── Nhập điểm chuyên cần
│
├── Nhập điểm thi cuối kỳ
│
├── Xem bảng điểm tổng hợp
│
└── Xem báo cáo giảng dạy




Sinh viên	Nghiệp vụ của Sinh viên (hoàn chỉnh)
Mục tiêu
Sinh viên sử dụng hệ thống để theo dõi quá trình học tập, đăng ký học phần, tiếp nhận tài liệu, thực hiện bài tập/bài kiểm tra, xem kết quả học tập và quản lý thông tin cá nhân trong suốt quá trình đào tạo.
________________________________________
1. Đăng nhập hệ thống
Mô tả:
Sinh viên sử dụng tài khoản được cấp để truy cập hệ thống.
Quy trình:
Sinh viên nhập tài khoản + mật khẩu

↓

Hệ thống xác thực

↓

Đăng nhập thành công

↓

Hiển thị chức năng của Sinh viên
________________________________________
2. Quản lý thông tin cá nhân
Chức năng:
Sinh viên có thể:
•	Xem thông tin cá nhân. 
•	Cập nhật thông tin liên hệ: 
o	Email. 
o	Số điện thoại. 
o	Địa chỉ. 
•	Đổi mật khẩu. 
Các thông tin không được tự sửa:
•	Mã sinh viên. 
•	Khoa. 
•	Ngành. 
•	Khóa học. 
•	Chương trình đào tạo. 
Các thông tin này do Phòng đào tạo quản lý.
________________________________________
3. Xem thông tin đào tạo cá nhân
Mô tả:
Sinh viên xem các thông tin liên quan đến chương trình học của mình.
Thông tin hiển thị:
•	Mã sinh viên. 
•	Họ tên. 
•	Khoa. 
•	Ngành. 
•	Khóa học. 
•	Chương trình đào tạo. 
•	Số tín chỉ đã hoàn thành. 
•	Số tín chỉ còn thiếu. 
Ví dụ:
Sinh viên:
Nguyễn Văn A

Ngành:
Kỹ thuật phần mềm

Khóa:
2026

CTĐT:
KTPM 2026
________________________________________
4. Xem chương trình đào tạo
Mô tả:
Sinh viên xem danh sách các học phần cần hoàn thành trong toàn khóa học.
Chức năng:
•	Xem danh sách học phần. 
•	Xem số tín chỉ. 
•	Xem học phần bắt buộc/tự chọn. 
•	Xem học phần tiên quyết. 
•	Theo dõi tiến độ hoàn thành. 
Ví dụ:
Năm 1:

✓ Lập trình C
✓ Toán rời rạc
✓ Cơ sở dữ liệu

Năm 2:

✓ Java
✓ Mạng máy tính
________________________________________
5. Xem danh sách học phần được mở
Mô tả:
Sinh viên xem các lớp học phần đang được mở trong học kỳ hiện tại.
Thông tin hiển thị:
•	Tên học phần. 
•	Mã học phần. 
•	Số tín chỉ. 
•	Giảng viên. 
•	Lịch học. 
•	Phòng học. 
•	Số lượng còn lại. 
Ví dụ:
Lập trình Java

GV:
Nguyễn Văn A

Lịch:
Thứ 2 - Tiết 1,2,3

Sĩ số:
45/60
________________________________________
6. Đăng ký học phần
Mô tả:
Sinh viên đăng ký các học phần muốn học trong học kỳ.
Quy trình:
Sinh viên chọn học phần

↓

Hệ thống kiểm tra điều kiện

↓

Kiểm tra:
- Đã học học phần tiên quyết chưa
- Trùng lịch không
- Còn chỗ không
- Đủ điều kiện đăng ký không

↓

Đăng ký thành công
________________________________________
Các trường hợp hệ thống kiểm tra
1. Học phần tiên quyết
Ví dụ:
Cơ sở dữ liệu nâng cao

Yêu cầu:

Đã học Cơ sở dữ liệu
________________________________________
2. Trùng lịch
Ví dụ:
Java

Thứ 2 tiết 1-3

↓

Không cho đăng ký

nếu đã có môn trùng giờ
________________________________________
3. Sĩ số lớp học phần
Ví dụ:
Sĩ số tối đa: 60

Đã đủ 60 sinh viên

↓

Không cho đăng ký
________________________________________
7. Hủy đăng ký học phần
Mô tả:
Sinh viên có thể hủy học phần trong thời gian cho phép.
Quy trình:
Sinh viên chọn học phần đã đăng ký

↓

Yêu cầu hủy

↓

Hệ thống kiểm tra thời hạn

↓

Xóa đăng ký
________________________________________
8. Xem thời khóa biểu
Mô tả:
Sinh viên xem lịch học cá nhân.
Thông tin:
•	Tên học phần. 
•	Giảng viên. 
•	Phòng học. 
•	Thời gian học. 
Ví dụ:
Thứ 2

Tiết 1-3

Lập trình Java

Phòng A101
________________________________________
9. Nhận tài liệu học tập
Mô tả:
Sinh viên truy cập tài liệu do giảng viên cung cấp.
Chức năng:
•	Xem tài liệu. 
•	Tải tài liệu. 
•	Xem tài liệu theo từng học phần. 
Ví dụ:
Học phần:

Lập trình Java

Tài liệu:

- Slide chương 1
- Bài tập tuần 1
- Giáo trình
________________________________________
10. Làm bài tập / bài kiểm tra
Mô tả:
Sinh viên thực hiện các bài tập và bài kiểm tra được giảng viên tạo.
Chức năng:
•	Xem đề bài. 
•	Tải file bài tập. 
•	Làm bài trực tuyến (nếu có). 
•	Nộp bài. 
•	Xem trạng thái bài làm. 
Quy trình:
Giảng viên tạo bài kiểm tra

↓

Sinh viên nhận bài

↓

Sinh viên làm bài

↓

Nộp bài

↓

Giảng viên chấm

↓

Điểm tự động cập nhật
________________________________________
11. Xem điểm học tập
Mô tả:
Sinh viên xem toàn bộ điểm thành phần và điểm tổng kết.
Các loại điểm:
Thành phần	Tỷ lệ
Điểm thường xuyên	30%
Điểm chuyên cần	5%
Điểm trắc nghiệm	15%
Điểm thi cuối kỳ	50%
________________________________________
Điểm được lấy từ:
Loại điểm	Nguồn
Điểm thường xuyên	Bài kiểm tra thường xuyên
Điểm trắc nghiệm	Bài kiểm tra trắc nghiệm
Điểm chuyên cần	Giảng viên nhập
Điểm thi cuối kỳ	Giảng viên nhập
Hệ thống tự tính:
Điểm tổng kết =
(TX × 30%)
+
(CC × 5%)
+
(TN × 15%)
+
(Thi × 50%)
________________________________________
12. Xem kết quả học tập
Chức năng:
Sinh viên xem:
•	Điểm từng học phần. 
•	Điểm trung bình học kỳ. 
•	Điểm trung bình tích lũy. 
•	Số tín chỉ đạt/chưa đạt. 
•	Danh sách học phần chưa hoàn thành. 
________________________________________
13. Theo dõi tiến độ đào tạo
Chức năng:
Hệ thống hiển thị:
•	Số tín chỉ đã tích lũy. 
•	Số tín chỉ còn thiếu. 
•	Các học phần chưa đạt. 
•	Tiến độ hoàn thành chương trình. 
Ví dụ:
CTĐT yêu cầu:

130 tín chỉ

Đã hoàn thành:

90 tín chỉ

Còn lại:

40 tín chỉ
________________________________________
14. Xem thông báo
Chức năng:
Sinh viên nhận thông báo từ:
•	Phòng đào tạo. 
•	Khoa. 
•	Giảng viên. 
Ví dụ:
•	Thời gian đăng ký học phần. 
•	Lịch thi. 
•	Thông báo môn học.
	SINH VIÊN

├── Đăng nhập
│
├── Quản lý thông tin cá nhân
│
├── Xem thông tin đào tạo
│
├── Xem chương trình đào tạo
│
├── Xem học phần mở
│
├── Đăng ký học phần
│       ├── Kiểm tra tiên quyết
│       ├── Kiểm tra trùng lịch
│       └── Kiểm tra sĩ số
│
├── Hủy đăng ký học phần
│
├── Xem thời khóa biểu
│
├── Xem tài liệu học tập
│
├── Làm bài tập / bài kiểm tra
│
├── Xem điểm
│
├── Xem kết quả học tập
│
├── Theo dõi tiến độ đào tạo
│
└── Xem thông báo
		

