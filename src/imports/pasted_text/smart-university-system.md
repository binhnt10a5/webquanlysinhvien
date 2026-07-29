Bạn là một Senior Full Stack Developer có hơn 15 năm kinh nghiệm.

Hãy xây dựng hoàn chỉnh một hệ thống Smart University Management System.

Yêu cầu:

- Phải xây dựng cả Frontend và Backend.
- Frontend và Backend phải đồng bộ tuyệt đối.
- Không được làm giao diện trước rồi mới làm API.
- Mỗi màn hình phải có API tương ứng.
- Mỗi API phải có Entity, DTO, Service, Repository, Controller đầy đủ.
- Phải có Validation.
- Phải xử lý Exception.
- Phải sử dụng JWT Authentication.
- Phải phân quyền theo Role.

==========================
TECH STACK
==========================

Frontend

- React
- TypeScript
- Vite
- TailwindCSS
- React Router
- Axios
- React Query
- React Hook Form
- Zod
- Lucide Icons

Backend

- Spring Boot 3
- Java 21
- Spring Security
- JWT
- Spring Data JPA
- Hibernate
- SQL Server
- MapStruct
- Lombok
- Maven

==========================
ROLE
==========================

Hệ thống có 5 vai trò

1. ADMIN
2. STUDENT
3. TEACHER
4. HEAD_OF_DEPARTMENT (Trưởng khoa)
5. TRAINING_DEPARTMENT (Phòng đào tạo)

==========================
ADMIN
==========================

Admin có quyền:

- Quản lý User
- Quản lý Role
- Reset Password
- Khóa tài khoản
- Mở khóa tài khoản
- Dashboard
- Quản lý thông báo
- Nhật ký hệ thống

==========================
STUDENT
==========================

Sinh viên có thể:

- Đăng nhập
- Xem Dashboard
- Xem hồ sơ
- Cập nhật thông tin
- Đổi mật khẩu
- Đăng ký học phần
- Hủy đăng ký
- Xem lịch học
- Xem lịch thi
- Xem điểm
- Xem GPA
- Xem học phí
- Xem thông báo
- Chat AI

==========================
TEACHER
==========================

Giảng viên có thể

- Xem lớp giảng dạy
- Xem lịch dạy
- Điểm danh
- Nhập điểm
- Chỉnh sửa điểm
- Upload tài liệu
- Tạo bài tập
- Chấm bài
- Xem Dashboard
- Chat AI

==========================
HEAD OF DEPARTMENT
==========================

Trưởng khoa có quyền:

- Quản lý giảng viên
- Phân công giảng viên
- Duyệt mở lớp học phần
- Theo dõi số lượng sinh viên
- Xem thống kê khoa
- Xem tỷ lệ tốt nghiệp
- Xem GPA trung bình
- Theo dõi cảnh báo học tập
- Quản lý chương trình đào tạo của khoa
- Xem Dashboard

==========================
TRAINING DEPARTMENT
==========================

Phòng đào tạo có quyền:

- Quản lý học kỳ
- Quản lý năm học
- Quản lý môn học
- Quản lý lớp học phần
- Quản lý lịch học
- Quản lý lịch thi
- Phân phòng học
- Phân phòng thi
- Mở đăng ký học phần
- Đóng đăng ký học phần
- Quản lý học phí
- Xuất báo cáo
- Dashboard

==========================
MODULE
==========================

Authentication

User

Role

Student

Teacher

Faculty

Department

Major

Curriculum

Semester

Academic Year

Course

Course Section

Registration

Schedule

Exam Schedule

Attendance

Grade

Transcript

Notification

Document

Assignment

Submission

Tuition

Payment

AI Assistant

Learning Analytics

Dashboard

Profile

Audit Log

==========================
DATABASE
==========================

Thiết kế đầy đủ quan hệ.

Bao gồm:

User

Student

Teacher

Faculty

Department

Major

Semester

AcademicYear

Course

CourseSection

Enrollment

Attendance

Grade

Exam

Notification

Payment

Tuition

Assignment

Submission

Document

Mỗi bảng phải có

created_at

updated_at

created_by

updated_by

deleted

==========================
BACKEND STRUCTURE
==========================

Controller

↓

DTO

↓

Mapper

↓

Service Interface

↓

Service Impl

↓

Repository

↓

Entity

Tất cả API phải theo RESTful.

==========================
FRONTEND STRUCTURE
==========================

pages

components

layouts

hooks

services

types

contexts

routes

utils

constants

==========================
YÊU CẦU FRONTEND
==========================

- Responsive
- Sidebar
- Header
- Breadcrumb
- Pagination
- Search
- Filter
- Export Excel
- Import Excel
- Modal
- Toast
- Loading
- Skeleton
- Dark Mode

==========================
YÊU CẦU BACKEND
==========================

JWT

Refresh Token

Global Exception

Validation

Pagination

Sorting

Searching

Specification

Swagger

==========================
LUỒNG NGHIỆP VỤ
==========================

1. Phòng đào tạo tạo năm học

↓

2. Tạo học kỳ

↓

3. Tạo môn học

↓

4. Tạo lớp học phần

↓

5. Trưởng khoa phân công giảng viên

↓

6. Phòng đào tạo xếp lịch học

↓

7. Phòng đào tạo mở đăng ký

↓

8. Sinh viên đăng ký học phần

↓

9. Hệ thống kiểm tra

- Điều kiện tiên quyết
- Học phần song hành
- Trùng lịch
- Giới hạn tín chỉ
- Số lượng tối đa
- Nợ học phí
- GPA tối thiểu

↓

10. Đăng ký thành công

↓

11. Giảng viên điểm danh

↓

12. Giảng viên nhập điểm

↓

13. Hệ thống tính GPA

↓

14. Sinh viên xem kết quả

==========================
AI
==========================

Xây dựng AI Assistant.

AI có thể

- Trả lời câu hỏi sinh viên
- Giải thích điểm
- Gợi ý môn học
- Phân tích học lực
- Nhắc lịch học
- Nhắc lịch thi
- Gợi ý kế hoạch học tập
- Phân tích Learning Analytics

==========================
YÊU CẦU CUỐI
==========================

Không được sinh code thiếu.

Mỗi module phải gồm:

- Database
- Entity
- DTO
- Mapper
- Repository
- Service
- Controller
- API
- Frontend Page
- Form
- Table
- Validation
- API Service
- Routing
- Menu Sidebar

Sau khi hoàn thành một module, hãy tiếp tục module tiếp theo cho đến khi toàn bộ hệ thống hoàn chỉnh.

Không bỏ sót bất kỳ API hoặc giao diện nào. Đảm bảo mọi chức năng trên giao diện đều có API tương ứng và mọi API đều được sử dụng trên giao diện.