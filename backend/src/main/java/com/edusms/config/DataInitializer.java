package com.edusms.config;
import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.List;
@Configuration
@ConditionalOnProperty(name = "app.seed.default-enabled", havingValue = "true", matchIfMissing = true)
public class DataInitializer {
    @Bean
    CommandLineRunner init(UserRepository userRepo, FacultyRepository facultyRepo,
                           StudentRepository studentRepo, TeacherRepository teacherRepo,
                           CourseRepository courseRepo, SemesterRepository semesterRepo,
                           ClassSectionRepository classSectionRepo, RegistrationRepository regRepo,
                           GradeRepository gradeRepo, ScheduleSessionRepository scheduleRepo,
                           ExamScheduleRepository examRepo, NotificationRepository notifRepo,
                           AcademicYearRepository academicYearRepo, MajorRepository majorRepo,
                           TuitionRepository tuitionRepo, RoomRepository roomRepo,
                           PasswordEncoder encoder) {
        return args -> {
            String pw = encoder.encode("123456");
            // Always ensure special accounts exist (idempotent)
            if (!userRepo.existsByUsername("training"))
                userRepo.save(User.builder().username("training").password(pw).role(User.Role.TRAINING).refId("PDT001").firstLogin(false).build());
            if (!userRepo.existsByUsername("head"))
                userRepo.save(User.builder().username("head").password(pw).role(User.Role.HEAD).refId("GV001").firstLogin(false).build());
            if (!userRepo.existsByUsername("ADMIN001"))
                userRepo.save(User.builder().username("ADMIN001").password(pw).role(User.Role.ADMIN).refId("ADMIN001").firstLogin(false).build());
            List<Semester> allSems = semesterRepo.findAll();
            ensureCurrentSemester(allSems, semesterRepo);
            if (roomRepo.count()==0) { roomRepo.save(Room.builder().maPhong("A101").tenPhong("A101").loaiPhong("lecture").sucChua(40).toa("A").tang("1").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("A102").tenPhong("A102").loaiPhong("lecture").sucChua(35).toa("A").tang("1").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("A103").tenPhong("A103").loaiPhong("lecture").sucChua(40).toa("A").tang("1").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("A201").tenPhong("A201").loaiPhong("lecture").sucChua(40).toa("A").tang("2").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("A202").tenPhong("A202").loaiPhong("lecture").sucChua(35).toa("A").tang("2").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("A301").tenPhong("A301").loaiPhong("lecture").sucChua(40).toa("A").tang("3").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("B101").tenPhong("B101").loaiPhong("lecture").sucChua(45).toa("B").tang("1").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("B102").tenPhong("B102").loaiPhong("lecture").sucChua(45).toa("B").tang("1").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("B201").tenPhong("B201").loaiPhong("lecture").sucChua(40).toa("B").tang("2").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("C101").tenPhong("C101").loaiPhong("lecture").sucChua(50).toa("C").tang("1").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("C102").tenPhong("C102").loaiPhong("lecture").sucChua(50).toa("C").tang("1").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("C301").tenPhong("C301").loaiPhong("lecture").sucChua(50).toa("C").tang("3").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("LAB-01").tenPhong("LAB-01").loaiPhong("lab").sucChua(30).toa("A").tang("1").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("LAB-02").tenPhong("LAB-02").loaiPhong("lab").sucChua(30).toa("A").tang("2").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("LAB-03").tenPhong("LAB-03").loaiPhong("lab").sucChua(30).toa("B").tang("1").trangThai(true).build()); roomRepo.save(Room.builder().maPhong("HT-LON").tenPhong("HT-LON").loaiPhong("seminar").sucChua(120).toa("HT").tang("1").trangThai(true).build()); }
            ensureDemoRegistrationData(semesterRepo, classSectionRepo, courseRepo, teacherRepo);
            if (userRepo.count() > 3) {
                ensureDemoTuitionData(userRepo, studentRepo, semesterRepo, tuitionRepo);
                return;
            }
            // Academic Years
            academicYearRepo.save(com.edusms.entity.AcademicYear.builder().code("2024-2025").name("Năm học 2024-2025").startDate(java.time.LocalDate.of(2024,9,1)).endDate(java.time.LocalDate.of(2025,8,31)).active(false).status("closed").build());
            academicYearRepo.save(com.edusms.entity.AcademicYear.builder().code("2025-2026").name("Năm học 2025-2026").startDate(java.time.LocalDate.of(2025,9,1)).endDate(java.time.LocalDate.of(2026,8,31)).active(true).status("active").build());
            // Faculties
            Faculty f1 = facultyRepo.save(Faculty.builder().name("Công nghệ thông tin").headTeacherId("GV001").headTeacherName("TS. Nguyễn Văn An").build());
            Faculty f2 = facultyRepo.save(Faculty.builder().name("Kinh tế").headTeacherId("GV003").headTeacherName("PGS. Trần Thị Bình").build());
            Faculty f3 = facultyRepo.save(Faculty.builder().name("Kỹ thuật điện tử").headTeacherId("GV005").headTeacherName("TS. Lê Minh Cường").build());
            // Majors (ngành học)
            majorRepo.save(com.edusms.entity.Major.builder().maNganh("KTPM").tenNganh("Kỹ thuật phần mềm").faculty(f1).soTinChiTotNghiep(130).build());
            majorRepo.save(com.edusms.entity.Major.builder().maNganh("KHMT").tenNganh("Khoa học máy tính").faculty(f1).soTinChiTotNghiep(130).build());
            majorRepo.save(com.edusms.entity.Major.builder().maNganh("MMT").tenNganh("Mạng máy tính").faculty(f1).soTinChiTotNghiep(130).build());
            majorRepo.save(com.edusms.entity.Major.builder().maNganh("KTVT").tenNganh("Kinh tế vi mô & vĩ mô").faculty(f2).soTinChiTotNghiep(128).build());
            majorRepo.save(com.edusms.entity.Major.builder().maNganh("DTVT").tenNganh("Điện tử viễn thông").faculty(f3).soTinChiTotNghiep(132).build());
            // Special accounts already created above (idempotent guard)
            // Teachers
            Teacher t1 = teacherRepo.save(Teacher.builder().maGV("GV001").hoTen("Nguyễn Văn An").hocVi("Tiến sĩ").email("an.nv@edu.vn").sdt("0901234567").chuyenNganh("Khoa học máy tính").trangThai("active").faculty(f1).build());
            Teacher t2 = teacherRepo.save(Teacher.builder().maGV("GV002").hoTen("Phạm Thị Lan").hocVi("Thạc sĩ").email("lan.pt@edu.vn").sdt("0901234568").chuyenNganh("Lập trình web").trangThai("active").faculty(f1).build());
            Teacher t3 = teacherRepo.save(Teacher.builder().maGV("GV003").hoTen("Trần Thị Bình").hocVi("Phó giáo sư").email("binh.tt@edu.vn").sdt("0901234569").chuyenNganh("Kinh tế vi mô").trangThai("active").faculty(f2).build());
            Teacher t4 = teacherRepo.save(Teacher.builder().maGV("GV004").hoTen("Hoàng Văn Đức").hocVi("Thạc sĩ").email("duc.hv@edu.vn").sdt("0901234570").chuyenNganh("Toán ứng dụng").trangThai("active").faculty(f2).build());
            Teacher t5 = teacherRepo.save(Teacher.builder().maGV("GV005").hoTen("Lê Minh Cường").hocVi("Tiến sĩ").email("cuong.lm@edu.vn").sdt("0901234571").chuyenNganh("Điện tử số").trangThai("active").faculty(f3).build());
            userRepo.save(User.builder().username("GV001").password(pw).role(User.Role.TEACHER).refId("GV001").firstLogin(false).build());
            userRepo.save(User.builder().username("GV002").password(pw).role(User.Role.TEACHER).refId("GV002").firstLogin(false).build());
            userRepo.save(User.builder().username("GV003").password(pw).role(User.Role.TEACHER).refId("GV003").firstLogin(false).build());
            userRepo.save(User.builder().username("GV004").password(pw).role(User.Role.TEACHER).refId("GV004").firstLogin(false).build());
            userRepo.save(User.builder().username("GV005").password(pw).role(User.Role.TEACHER).refId("GV005").firstLogin(false).build());
            // Students
            Student sv1 = studentRepo.save(Student.builder().maSV("SV001").hoTen("Nguyễn Thị Hoa").ngaySinh("2003-05-15").gioiTinh("Nữ").email("hoa.nt@student.edu.vn").sdt("0911234567").maLop("CNTT01").nganh("Công nghệ thông tin").khoaHoc(2022).trangThai("active").trangThaiHocPhi("paid").diemTBTichLuy(8.2).tinChiTichLuy(45).faculty(f1).build());
            Student sv2 = studentRepo.save(Student.builder().maSV("SV002").hoTen("Trần Văn Minh").ngaySinh("2003-08-22").gioiTinh("Nam").email("minh.tv@student.edu.vn").sdt("0911234568").maLop("CNTT01").nganh("Công nghệ thông tin").khoaHoc(2022).trangThai("active").trangThaiHocPhi("paid").diemTBTichLuy(7.5).tinChiTichLuy(42).faculty(f1).build());
            Student sv3 = studentRepo.save(Student.builder().maSV("SV003").hoTen("Lê Thị Mai").ngaySinh("2003-02-10").gioiTinh("Nữ").email("mai.lt@student.edu.vn").sdt("0911234569").maLop("CNTT01").nganh("Công nghệ thông tin").khoaHoc(2022).trangThai("active").trangThaiHocPhi("unpaid").diemTBTichLuy(6.8).tinChiTichLuy(39).faculty(f1).build());
            studentRepo.save(Student.builder().maSV("SV004").hoTen("Phạm Văn Hùng").ngaySinh("2002-11-30").gioiTinh("Nam").email("hung.pv@student.edu.vn").sdt("0911234570").maLop("CNTT02").nganh("Công nghệ thông tin").khoaHoc(2022).trangThai("active").trangThaiHocPhi("paid").diemTBTichLuy(7.9).tinChiTichLuy(48).faculty(f1).build());
            studentRepo.save(Student.builder().maSV("SV005").hoTen("Hoàng Thị Yến").ngaySinh("2003-07-18").gioiTinh("Nữ").email("yen.ht@student.edu.vn").sdt("0911234571").maLop("CNTT02").nganh("Công nghệ thông tin").khoaHoc(2022).trangThai("active").trangThaiHocPhi("paid").diemTBTichLuy(8.5).tinChiTichLuy(51).faculty(f1).build());
            studentRepo.save(Student.builder().maSV("SV006").hoTen("Vũ Văn Long").ngaySinh("2003-03-25").gioiTinh("Nam").email("long.vv@student.edu.vn").sdt("0911234572").maLop("KT01").nganh("Kinh tế").khoaHoc(2022).trangThai("active").trangThaiHocPhi("paid").diemTBTichLuy(7.1).tinChiTichLuy(36).faculty(f2).build());
            studentRepo.save(Student.builder().maSV("SV007").hoTen("Đỗ Thị Thu").ngaySinh("2003-09-12").gioiTinh("Nữ").email("thu.dt@student.edu.vn").sdt("0911234573").maLop("KT01").nganh("Kinh tế").khoaHoc(2022).trangThai("active").trangThaiHocPhi("unpaid").diemTBTichLuy(5.9).tinChiTichLuy(30).faculty(f2).build());
            studentRepo.save(Student.builder().maSV("SV008").hoTen("Bùi Văn Nam").ngaySinh("2002-12-05").gioiTinh("Nam").email("nam.bv@student.edu.vn").sdt("0911234574").maLop("KT01").nganh("Kinh tế").khoaHoc(2022).trangThai("inactive").trangThaiHocPhi("paid").diemTBTichLuy(4.2).tinChiTichLuy(24).faculty(f2).build());
            studentRepo.save(Student.builder().maSV("SV009").hoTen("Nguyễn Văn Tú").ngaySinh("2003-04-08").gioiTinh("Nam").email("tu.nv@student.edu.vn").sdt("0911234575").maLop("DT01").nganh("Kỹ thuật điện tử").khoaHoc(2022).trangThai("active").trangThaiHocPhi("paid").diemTBTichLuy(7.6).tinChiTichLuy(42).faculty(f3).build());
            studentRepo.save(Student.builder().maSV("SV010").hoTen("Trần Thị Hằng").ngaySinh("2003-06-20").gioiTinh("Nữ").email("hang.tt@student.edu.vn").sdt("0911234576").maLop("DT01").nganh("Kỹ thuật điện tử").khoaHoc(2022).trangThai("active").trangThaiHocPhi("paid").diemTBTichLuy(8.0).tinChiTichLuy(45).faculty(f3).build());
            userRepo.save(User.builder().username("SV001").password(pw).role(User.Role.STUDENT).refId("SV001").firstLogin(false).build());
            userRepo.save(User.builder().username("SV002").password(pw).role(User.Role.STUDENT).refId("SV002").firstLogin(false).build());
            userRepo.save(User.builder().username("SV003").password(pw).role(User.Role.STUDENT).refId("SV003").firstLogin(false).build());
            // Courses
            courseRepo.save(Course.builder().maMH("CS101").tenMH("Lập trình cơ bản").soTinChi(3).soTiet(45).hocPhi(1500000.0).build());
            courseRepo.save(Course.builder().maMH("CS102").tenMH("Cấu trúc dữ liệu và giải thuật").soTinChi(3).soTiet(45).hocPhanTienQuyet("CS101").hocPhi(1500000.0).build());
            courseRepo.save(Course.builder().maMH("CS103").tenMH("Cơ sở dữ liệu").soTinChi(3).soTiet(45).hocPhanTienQuyet("CS101").hocPhi(1500000.0).build());
            courseRepo.save(Course.builder().maMH("CS104").tenMH("Lập trình Web").soTinChi(3).soTiet(30).hocPhanTienQuyet("CS101").hocPhi(1800000.0).phiThucHanh(500000.0).build());
            courseRepo.save(Course.builder().maMH("CS105").tenMH("Mạng máy tính").soTinChi(2).soTiet(30).hocPhi(1200000.0).build());
            courseRepo.save(Course.builder().maMH("EC101").tenMH("Kinh tế vi mô").soTinChi(3).soTiet(45).hocPhi(1500000.0).build());
            courseRepo.save(Course.builder().maMH("MA101").tenMH("Toán cao cấp").soTinChi(4).soTiet(60).hocPhi(1800000.0).build());
            courseRepo.save(Course.builder().maMH("PH101").tenMH("Vật lý đại cương").soTinChi(3).soTiet(45).hocPhi(1500000.0).phiThucHanh(300000.0).build());
            // Semester
            Semester hk = semesterRepo.save(Semester.builder().code("HK1-2425").name("Học kỳ 1 năm học 2024-2025").academicYear("2024-2025").startDate("2024-09-02").endDate("2025-01-10").registrationStart("2024-08-01").registrationEnd("2024-08-31").status("active").current(true).build());
            // Class sections
            ClassSection lhp1 = classSectionRepo.save(ClassSection.builder().maLHP("LHP001").maMH("CS101").maGV("GV001").maHK("HK1-2425").phongHoc("A101").thu("Thứ 2").tietHoc("1-3").siSoToiDa(40).gradesLocked(false).build());
            ClassSection lhp2 = classSectionRepo.save(ClassSection.builder().maLHP("LHP002").maMH("CS102").maGV("GV002").maHK("HK1-2425").phongHoc("A102").thu("Thứ 4").tietHoc("4-6").siSoToiDa(35).gradesLocked(false).build());
            classSectionRepo.save(ClassSection.builder().maLHP("LHP003").maMH("CS103").maGV("GV001").maHK("HK1-2425").phongHoc("B201").thu("Thứ 3").tietHoc("7-9").siSoToiDa(40).gradesLocked(false).build());
            classSectionRepo.save(ClassSection.builder().maLHP("LHP004").maMH("EC101").maGV("GV003").maHK("HK1-2425").phongHoc("C301").thu("Thứ 5").tietHoc("1-3").siSoToiDa(50).gradesLocked(false).build());
            classSectionRepo.save(ClassSection.builder().maLHP("LHP005").maMH("MA101").maGV("GV004").maHK("HK1-2425").phongHoc("C302").thu("Thứ 6").tietHoc("4-6").siSoToiDa(45).gradesLocked(false).build());
            // Registrations
            regRepo.save(Registration.builder().maSV("SV001").maLHP("LHP001").ngayDangKy("2024-08-15").build());
            regRepo.save(Registration.builder().maSV("SV001").maLHP("LHP002").ngayDangKy("2024-08-15").build());
            regRepo.save(Registration.builder().maSV("SV002").maLHP("LHP001").ngayDangKy("2024-08-16").build());
            regRepo.save(Registration.builder().maSV("SV002").maLHP("LHP002").ngayDangKy("2024-08-16").build());
            regRepo.save(Registration.builder().maSV("SV003").maLHP("LHP001").ngayDangKy("2024-08-17").build());
            // Grades
            gradeRepo.save(Grade.builder().maSV("SV001").maLHP("LHP001").diemQT(8.5).diemThi(9.0).diemTongKet(8.8).xepLoai("A").updatedAt("2025-01-05").build());
            gradeRepo.save(Grade.builder().maSV("SV001").maLHP("LHP002").diemQT(7.0).diemThi(8.0).diemTongKet(7.6).xepLoai("B+").updatedAt("2025-01-06").build());
            gradeRepo.save(Grade.builder().maSV("SV002").maLHP("LHP001").diemQT(6.5).diemThi(7.5).diemTongKet(7.1).xepLoai("B").updatedAt("2025-01-05").build());
            gradeRepo.save(Grade.builder().maSV("SV003").maLHP("LHP001").diemQT(5.0).diemThi(6.0).diemTongKet(5.6).xepLoai("C+").updatedAt("2025-01-05").build());
            // Schedule sessions
            // dayIndex: 2=Thứ2(Mon), 3=Thứ3(Tue), 4=Thứ4(Wed), 5=Thứ5(Thu), 6=Thứ6(Fri), 7=Thứ7(Sat)
            scheduleRepo.save(ScheduleSession.builder().maLHP("LHP001").course("Lập trình cơ bản").courseCode("CS101").classGroup("CNTT01").dayOfWeek("Thứ 2").dayIndex(2).period("1-3").room("A101").teacher("Nguyễn Văn An").weeks("1-15").startTime("07:00").endTime("09:30").semester("HK1-2425").teacherId("GV001").build());
            scheduleRepo.save(ScheduleSession.builder().maLHP("LHP002").course("Cấu trúc dữ liệu").courseCode("CS102").classGroup("CNTT01").dayOfWeek("Thứ 4").dayIndex(4).period("4-6").room("A102").teacher("Phạm Thị Lan").weeks("1-15").startTime("09:45").endTime("12:15").semester("HK1-2425").teacherId("GV002").build());
            scheduleRepo.save(ScheduleSession.builder().maLHP("LHP003").course("Cơ sở dữ liệu").courseCode("CS103").classGroup("CNTT01").dayOfWeek("Thứ 3").dayIndex(3).period("7-9").room("B201").teacher("Nguyễn Văn An").weeks("1-15").startTime("13:00").endTime("15:30").semester("HK1-2425").teacherId("GV001").build());
            scheduleRepo.save(ScheduleSession.builder().maLHP("LHP004").course("Kinh tế vi mô").courseCode("EC101").classGroup("KT01").dayOfWeek("Thứ 5").dayIndex(5).period("1-3").room("C301").teacher("Trần Thị Bình").weeks("1-15").startTime("07:00").endTime("09:30").semester("HK1-2425").teacherId("GV003").build());
            scheduleRepo.save(ScheduleSession.builder().maLHP("LHP005").course("Toán cao cấp").courseCode("MA101").classGroup("KT01").dayOfWeek("Thứ 6").dayIndex(6).period("4-6").room("C302").teacher("Hoàng Văn Đức").weeks("1-15").startTime("09:45").endTime("12:15").semester("HK1-2425").teacherId("GV004").build());
            // Exam schedules
            examRepo.save(ExamSchedule.builder().maLHP("LHP001").course("Lập trình cơ bản").courseCode("CS101").classGroup("CNTT01").date("2025-01-08").time("07:30").endTime("09:30").room("A101").duration("120").type("Viết").supervisor("Nguyễn Văn An").semester("HK1-2425").build());
            examRepo.save(ExamSchedule.builder().maLHP("LHP002").course("Cấu trúc dữ liệu").courseCode("CS102").classGroup("CNTT01").date("2025-01-09").time("07:30").endTime("09:30").room("A102").duration("120").type("Viết").supervisor("Phạm Thị Lan").semester("HK1-2425").build());
            examRepo.save(ExamSchedule.builder().maLHP("LHP004").course("Kinh tế vi mô").courseCode("EC101").classGroup("KT01").date("2025-01-10").time("13:30").endTime("15:30").room("C301").duration("120").type("Viết").supervisor("Trần Thị Bình").semester("HK1-2425").build());
            // Tuition records
            tuitionRepo.save(com.edusms.entity.Tuition.builder().maSV("SV001").maHK("HK1-2425").soTinChi(9).hocPhiMotTC(new java.math.BigDecimal("800000")).tongHocPhi(new java.math.BigDecimal("7200000")).giamTru(java.math.BigDecimal.ZERO).soTienPhaiDong(new java.math.BigDecimal("7200000")).soTienDaDong(new java.math.BigDecimal("7200000")).trangThai("paid").hanDong(java.time.LocalDate.of(2024,9,30)).thoiGianCapNhat(java.time.LocalDateTime.now()).build());
            tuitionRepo.save(com.edusms.entity.Tuition.builder().maSV("SV001").maHK("HK2-2425").soTinChi(12).hocPhiMotTC(new java.math.BigDecimal("800000")).tongHocPhi(new java.math.BigDecimal("9600000")).giamTru(new java.math.BigDecimal("960000")).soTienPhaiDong(new java.math.BigDecimal("8640000")).soTienDaDong(new java.math.BigDecimal("5000000")).trangThai("partial").hanDong(java.time.LocalDate.of(2025,3,15)).thoiGianCapNhat(java.time.LocalDateTime.now()).ghiChu("Đã đóng một phần").build());
            ensureDemoTuitionData(userRepo, studentRepo, semesterRepo, tuitionRepo);
            // Notifications
            notifRepo.save(Notification.builder().title("Thông báo đăng ký học phần").content("Hệ thống đăng ký học phần học kỳ 1 năm 2024-2025 sẽ mở từ ngày 01/08/2024 đến 31/08/2024. Sinh viên vui lòng đăng ký đúng hạn.").type("info").category("academic").read(false).createdAt("2024-07-25").build());
            notifRepo.save(Notification.builder().title("Lịch thi học kỳ 1").content("Lịch thi học kỳ 1 năm học 2024-2025 đã được cập nhật. Sinh viên xem lịch thi chi tiết trong mục lịch thi.").type("warning").category("exam").read(false).createdAt("2024-12-20").build());
            notifRepo.save(Notification.builder().title("Thông báo học phí").content("Hạn nộp học phí học kỳ 1 là ngày 30/09/2024. Sinh viên chưa nộp vui lòng hoàn thành trước hạn để tránh bị khóa tài khoản.").type("warning").category("finance").read(false).createdAt("2024-09-15").build());
        };
    }

    static void ensureCurrentSemester(List<Semester> semesters, SemesterRepository semesterRepo) {
        if (semesters.isEmpty() || !semesterRepo.findAllByCurrentTrue().isEmpty()) return;
        Semester latest = semesters.stream()
                .max((a, b) -> Long.compare(a.getId() != null ? a.getId() : 0,
                        b.getId() != null ? b.getId() : 0))
                .orElseThrow();
        latest.setCurrent(true);
        semesterRepo.save(latest);
    }

    static void ensureDemoTuitionData(UserRepository userRepo, StudentRepository studentRepo,
                                      SemesterRepository semesterRepo, TuitionRepository tuitionRepo) {
        String semesterCode = "HK1-2425";
        if (!semesterRepo.existsByCode(semesterCode)) return;
        saveDemoTuition(userRepo, studentRepo, tuitionRepo, "SV001", semesterCode,
                9, "7200000", "5200000", "partial");
        saveDemoTuition(userRepo, studentRepo, tuitionRepo, "SV002", semesterCode,
                6, "4800000", "0", "unpaid");
        saveDemoTuition(userRepo, studentRepo, tuitionRepo, "SV003", semesterCode,
                3, "2400000", "1200000", "partial");
    }

    static void ensureDemoRegistrationData(SemesterRepository semesterRepo,
                                           ClassSectionRepository classSectionRepo,
                                           CourseRepository courseRepo,
                                           TeacherRepository teacherRepo) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        LocalDate registrationEnd = today.plusDays(30);
        LocalDate semesterStart = today.plusDays(40);
        int academicStartYear = semesterStart.getMonthValue() >= 8
                ? semesterStart.getYear() : semesterStart.getYear() - 1;
        String academicYear = academicStartYear + "-" + (academicStartYear + 1);
        Semester semester = semesterRepo.findByCode("hk1").orElseGet(() -> Semester.builder()
                .code("hk1")
                .build());
        if (!hasValidDemoSemesterDates(semester)) {
            semester.setName("Học kỳ 1 năm học " + academicYear);
            semester.setAcademicYear(academicYear);
            semester.setStartDate(semesterStart.toString());
            semester.setEndDate(semesterStart.plusMonths(5).toString());
            semester.setRegistrationStart(today.toString());
            semester.setRegistrationEnd(registrationEnd.toString());
            semester.setKhoaHoc(2022);
            semester.setStatus("active");
            semester.setCurrent(true);
            semester.setRegistrationLocked(false);
            semesterRepo.save(semester);
        }

        String[][] sections = {
                {"D22HK1CS001", "CS001", "GV_TRUONG", "Thứ 2", "1-3", "A101"},
                {"D22HK1CS002", "CS002", "GV001", "Thứ 3", "1-3", "A102"},
                {"D22HK1CS003", "CS003", "GV002", "Thứ 4", "1-3", "B201"},
                {"D22HK1CS004", "CS004", "GV003", "Thứ 5", "1-3", "C301"}
        };
        for (String[] row : sections) {
            if (classSectionRepo.existsById(row[0])
                    || courseRepo.findById(row[1]).isEmpty()
                    || !teacherRepo.existsById(row[2])) continue;
            classSectionRepo.save(ClassSection.builder()
                    .maLHP(row[0])
                    .maMH(row[1])
                    .maGV(row[2])
                    .maHK(semester.getCode())
                    .thu(row[3])
                    .tietHoc(row[4])
                    .phongHoc(row[5])
                    .khoaHoc(2022)
                    .siSoToiDa(40)
                    .gradesLocked(false)
                    .build());
        }
    }

    private static boolean hasValidDemoSemesterDates(Semester semester) {
        if (semester.getRegistrationStart() == null || semester.getRegistrationStart().isBlank()
                || semester.getRegistrationEnd() == null || semester.getRegistrationEnd().isBlank()
                || semester.getStartDate() == null || semester.getStartDate().isBlank()
                || semester.getEndDate() == null || semester.getEndDate().isBlank()) return false;
        try {
            LocalDate registrationStart = LocalDate.parse(semester.getRegistrationStart());
            LocalDate registrationEnd = LocalDate.parse(semester.getRegistrationEnd());
            LocalDate semesterStart = LocalDate.parse(semester.getStartDate());
            LocalDate semesterEnd = LocalDate.parse(semester.getEndDate());
            return Integer.valueOf(2022).equals(semester.getKhoaHoc())
                    && !registrationEnd.isBefore(registrationStart)
                    && semesterStart.isAfter(registrationEnd)
                    && semesterEnd.isAfter(semesterStart);
        } catch (DateTimeParseException e) {
            return false;
        }
    }

    private static void saveDemoTuition(UserRepository userRepo, StudentRepository studentRepo,
                                        TuitionRepository tuitionRepo, String maSV, String maHK,
                                        int credits, String total, String paid, String status) {
        boolean isDemoStudent = userRepo.findByUsername(maSV)
                .filter(user -> user.getRole() == User.Role.STUDENT && maSV.equals(user.getRefId()))
                .isPresent();
        if (!isDemoStudent || !studentRepo.existsById(maSV)
                || tuitionRepo.findByMaSVAndMaHK(maSV, maHK).isPresent()) return;

        BigDecimal amountDue = new BigDecimal(total);
        tuitionRepo.save(Tuition.builder()
                .maSV(maSV)
                .maHK(maHK)
                .soTinChi(credits)
                .hocPhiMotTC(new BigDecimal("800000"))
                .tongHocPhi(amountDue)
                .giamTru(BigDecimal.ZERO)
                .soTienPhaiDong(amountDue)
                .soTienDaDong(new BigDecimal(paid))
                .trangThai(status)
                .hanDong(LocalDate.now().plusMonths(1))
                .thoiGianCapNhat(LocalDateTime.now())
                .ghiChu("Dữ liệu học phí demo")
                .build());
    }
}
