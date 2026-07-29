// ─── Types ───────────────────────────────────────────────────────────────────

export type UserRole = "admin" | "training" | "head" | "teacher" | "student";
export type SemesterStatus = "upcoming" | "registration" | "ongoing" | "exam" | "grading" | "closed";
export type GradeStatus = "pending" | "submitted" | "locked";
export type StudentStatus = "active" | "warned" | "suspended" | "graduated" | "dropped";

export interface User { id: string; username: string; password: string; role: UserRole; name: string; refId: string }
export interface Department { id: string; code: string; name: string; headId: string }
export interface Program { id: string; code: string; name: string; deptId: string; totalCredits: number; years: number }
export interface Course { id: string; code: string; name: string; credits: number; deptId: string; type: "required" | "elective" | "general"; prerequisiteIds: string[]; parallelIds: string[] }
export interface Semester { id: string; code: string; name: string; academicYear: string; startDate: string; endDate: string; regStart: string; regEnd: string; status: SemesterStatus }
export interface Room { id: string; code: string; name: string; building: string; capacity: number; type: "lecture" | "lab" }
export interface Teacher { id: string; code: string; name: string; degree: string; deptId: string; email: string; phone: string; status: "active" | "inactive" }
export interface Student { id: string; code: string; name: string; dob: string; gender: "male" | "female"; programId: string; classCode: string; cohort: number; email: string; phone: string; status: StudentStatus; gpa: number; creditsEarned: number }
export interface TimeSlot { day: number; startPeriod: number; numPeriods: number }
export interface ClassSection { id: string; code: string; courseId: string; semesterId: string; teacherId: string; roomId: string; schedule: TimeSlot[]; maxStudents: number; currentStudents: number; status: "open" | "closed" | "cancelled" }
export interface Registration { id: string; studentId: string; sectionId: string; semesterId: string; status: "registered" | "cancelled"; registeredAt: string }
export interface Grade { id: string; studentId: string; sectionId: string; semesterId: string; courseId: string; credits: number; diemQT: number | null; diemThi: number | null; diemTK: number | null; xepLoai: string | null; status: GradeStatus }
export interface Attendance { id: string; sectionId: string; studentId: string; date: string; status: "present" | "absent" | "late" | "excused" }
export interface ExamSchedule { id: string; sectionId: string; date: string; startTime: string; endTime: string; roomId: string; proctorId: string; status: "scheduled" | "completed" }
export interface Notification { id: string; title: string; content: string; date: string; targetRoles: UserRole[]; important: boolean }

// ─── Initial Data ─────────────────────────────────────────────────────────────

export const USERS: User[] = [
  { id: "u1", username: "admin",    password: "123456", role: "admin",    name: "Nguyễn Quản Trị",        refId: "ADMIN001" },
  { id: "u2", username: "training", password: "123456", role: "training", name: "Phòng Đào Tạo",          refId: "PDT001" },
  { id: "u3", username: "head",     password: "123456", role: "head",     name: "PGS.TS. Trần Thị Hoa",   refId: "GV001" },
  { id: "u4", username: "teacher",  password: "123456", role: "teacher",  name: "TS. Nguyễn Văn Khoa",    refId: "GV002" },
  { id: "u5", username: "student",  password: "123456", role: "student",  name: "Nguyễn Văn An",          refId: "SV2021001" },
];

export const DEPARTMENTS: Department[] = [
  { id: "d1", code: "CNTT", name: "Công nghệ Thông tin", headId: "GV001" },
  { id: "d2", code: "QTKD", name: "Quản trị Kinh doanh", headId: "GV005" },
  { id: "d3", code: "KT",   name: "Kế toán",             headId: "GV006" },
];

export const PROGRAMS: Program[] = [
  { id: "p1", code: "CNTT-K63", name: "Kỹ thuật Phần mềm",   deptId: "d1", totalCredits: 130, years: 4 },
  { id: "p2", code: "CNTT-K63B",name: "Mạng máy tính & TT",  deptId: "d1", totalCredits: 128, years: 4 },
  { id: "p3", code: "QTKD-K63", name: "Quản trị Kinh doanh", deptId: "d2", totalCredits: 125, years: 4 },
];

export const COURSES: Course[] = [
  { id: "c01", code: "CS101",   name: "Nhập môn Lập trình",       credits: 3, deptId: "d1", type: "required",  prerequisiteIds: [],      parallelIds: [] },
  { id: "c02", code: "CS102",   name: "Lập trình Hướng đối tượng",credits: 3, deptId: "d1", type: "required",  prerequisiteIds: ["c01"], parallelIds: [] },
  { id: "c03", code: "CS201",   name: "Cấu trúc Dữ liệu",         credits: 4, deptId: "d1", type: "required",  prerequisiteIds: ["c01"], parallelIds: [] },
  { id: "c04", code: "CS202",   name: "Cơ sở Dữ liệu",            credits: 3, deptId: "d1", type: "required",  prerequisiteIds: ["c01"], parallelIds: [] },
  { id: "c05", code: "CS301",   name: "Thiết kế Giải thuật",       credits: 4, deptId: "d1", type: "required",  prerequisiteIds: ["c03"], parallelIds: [] },
  { id: "c06", code: "CS302",   name: "Lập trình Web",             credits: 3, deptId: "d1", type: "required",  prerequisiteIds: ["c02","c04"], parallelIds: [] },
  { id: "c07", code: "CS401",   name: "Mạng Máy tính",             credits: 3, deptId: "d1", type: "required",  prerequisiteIds: [],      parallelIds: [] },
  { id: "c08", code: "CS402",   name: "Hệ điều hành",              credits: 3, deptId: "d1", type: "required",  prerequisiteIds: ["c01"], parallelIds: [] },
  { id: "c09", code: "CS501",   name: "Học máy",                   credits: 3, deptId: "d1", type: "elective",  prerequisiteIds: ["c05"], parallelIds: [] },
  { id: "c10", code: "MATH101", name: "Giải tích 1",               credits: 3, deptId: "d1", type: "general",   prerequisiteIds: [],      parallelIds: [] },
  { id: "c11", code: "MATH102", name: "Đại số Tuyến tính",         credits: 3, deptId: "d1", type: "general",   prerequisiteIds: [],      parallelIds: [] },
  { id: "c12", code: "EN101",   name: "Tiếng Anh 1",               credits: 3, deptId: "d1", type: "general",   prerequisiteIds: [],      parallelIds: [] },
  { id: "c13", code: "EN102",   name: "Tiếng Anh 2",               credits: 3, deptId: "d1", type: "general",   prerequisiteIds: ["c12"], parallelIds: [] },
  { id: "c14", code: "PHYS101", name: "Vật lý Đại cương",          credits: 3, deptId: "d1", type: "general",   prerequisiteIds: [],      parallelIds: [] },
  { id: "c15", code: "PE101",   name: "Giáo dục Thể chất",         credits: 2, deptId: "d1", type: "general",   prerequisiteIds: [],      parallelIds: [] },
];

export const SEMESTERS: Semester[] = [
  { id: "s1", code: "HK2-2223", name: "Học kỳ 2 (2022-2023)", academicYear: "2022-2023", startDate: "2023-01-09", endDate: "2023-05-26", regStart: "2022-12-15", regEnd: "2022-12-30", status: "closed" },
  { id: "s2", code: "HK1-2324", name: "Học kỳ 1 (2023-2024)", academicYear: "2023-2024", startDate: "2023-09-04", endDate: "2024-01-19", regStart: "2023-08-10", regEnd: "2023-08-25", status: "closed" },
  { id: "s3", code: "HK2-2324", name: "Học kỳ 2 (2023-2024)", academicYear: "2023-2024", startDate: "2024-02-05", endDate: "2024-06-21", regStart: "2024-01-10", regEnd: "2024-01-25", status: "closed" },
  { id: "s4", code: "HK1-2425", name: "Học kỳ 1 (2024-2025)", academicYear: "2024-2025", startDate: "2024-09-02", endDate: "2025-01-18", regStart: "2024-08-05", regEnd: "2024-08-20", status: "ongoing" },
  { id: "s5", code: "HK2-2425", name: "Học kỳ 2 (2024-2025)", academicYear: "2024-2025", startDate: "2025-02-03", endDate: "2025-06-20", regStart: "2025-01-06", regEnd: "2025-01-20", status: "upcoming" },
];

export const ROOMS: Room[] = [
  { id: "r1", code: "P101", name: "Phòng 101", building: "Nhà A", capacity: 50, type: "lecture" },
  { id: "r2", code: "P102", name: "Phòng 102", building: "Nhà A", capacity: 45, type: "lecture" },
  { id: "r3", code: "P103", name: "Phòng 103", building: "Nhà A", capacity: 45, type: "lecture" },
  { id: "r4", code: "P201", name: "Phòng 201", building: "Nhà B", capacity: 60, type: "lecture" },
  { id: "r5", code: "TH01", name: "Thực hành 01", building: "Nhà C", capacity: 30, type: "lab" },
  { id: "r6", code: "TH02", name: "Thực hành 02", building: "Nhà C", capacity: 30, type: "lab" },
];

export const TEACHERS: Teacher[] = [
  { id: "GV001", code: "GV001", name: "PGS.TS. Trần Thị Hoa",   degree: "PGS.TS", deptId: "d1", email: "hoa.tran@edu.vn",   phone: "0901001001", status: "active" },
  { id: "GV002", code: "GV002", name: "TS. Nguyễn Văn Khoa",    degree: "TS",     deptId: "d1", email: "khoa.nv@edu.vn",    phone: "0901001002", status: "active" },
  { id: "GV003", code: "GV003", name: "ThS. Lê Hoàng Nam",      degree: "ThS",    deptId: "d1", email: "nam.lh@edu.vn",     phone: "0901001003", status: "active" },
  { id: "GV004", code: "GV004", name: "ThS. Phạm Thị Lan",      degree: "ThS",    deptId: "d1", email: "lan.pt@edu.vn",     phone: "0901001004", status: "active" },
  { id: "GV005", code: "GV005", name: "PGS.TS. Đỗ Minh Tuấn",  degree: "PGS.TS", deptId: "d2", email: "tuan.dm@edu.vn",    phone: "0901001005", status: "active" },
  { id: "GV006", code: "GV006", name: "TS. Nguyễn Thu Hương",   degree: "TS",     deptId: "d3", email: "huong.nt@edu.vn",   phone: "0901001006", status: "active" },
];

export const STUDENTS: Student[] = [
  { id: "SV2021001", code: "SV2021001", name: "Nguyễn Văn An",    dob: "2003-05-12", gender: "male",   programId: "p1", classCode: "CNTT01", cohort: 2021, email: "an.nv@student.edu.vn",    phone: "0912001001", status: "active",  gpa: 3.4, creditsEarned: 62 },
  { id: "SV2021002", code: "SV2021002", name: "Trần Thị Bình",    dob: "2003-07-20", gender: "female", programId: "p1", classCode: "CNTT01", cohort: 2021, email: "binh.tt@student.edu.vn",  phone: "0912001002", status: "active",  gpa: 3.6, creditsEarned: 65 },
  { id: "SV2021003", code: "SV2021003", name: "Lê Hoàng Cường",   dob: "2003-02-14", gender: "male",   programId: "p1", classCode: "CNTT01", cohort: 2021, email: "cuong.lh@student.edu.vn", phone: "0912001003", status: "warned",  gpa: 1.9, creditsEarned: 48 },
  { id: "SV2021004", code: "SV2021004", name: "Đỗ Quang Hùng",    dob: "2003-11-08", gender: "male",   programId: "p1", classCode: "CNTT01", cohort: 2021, email: "hung.dq@student.edu.vn",  phone: "0912001004", status: "active",  gpa: 3.7, creditsEarned: 67 },
  { id: "SV2021005", code: "SV2021005", name: "Phạm Thị Dung",    dob: "2003-09-25", gender: "female", programId: "p1", classCode: "CNTT01", cohort: 2021, email: "dung.pt@student.edu.vn",  phone: "0912001005", status: "active",  gpa: 3.2, creditsEarned: 60 },
  { id: "SV2022001", code: "SV2022001", name: "Vũ Thị Mai",       dob: "2004-03-18", gender: "female", programId: "p1", classCode: "CNTT02", cohort: 2022, email: "mai.vt@student.edu.vn",   phone: "0912002001", status: "active",  gpa: 3.5, creditsEarned: 38 },
  { id: "SV2022002", code: "SV2022002", name: "Hoàng Minh Quân",  dob: "2004-06-10", gender: "male",   programId: "p1", classCode: "CNTT02", cohort: 2022, email: "quan.hm@student.edu.vn",  phone: "0912002002", status: "active",  gpa: 3.3, creditsEarned: 35 },
  { id: "SV2022003", code: "SV2022003", name: "Ngô Thị Hằng",     dob: "2004-12-05", gender: "female", programId: "p1", classCode: "CNTT02", cohort: 2022, email: "hang.nt@student.edu.vn",  phone: "0912002003", status: "active",  gpa: 3.8, creditsEarned: 42 },
  { id: "SV2023001", code: "SV2023001", name: "Bùi Văn Toàn",     dob: "2005-04-22", gender: "male",   programId: "p1", classCode: "CNTT03", cohort: 2023, email: "toan.bv@student.edu.vn",  phone: "0912003001", status: "active",  gpa: 3.1, creditsEarned: 18 },
  { id: "SV2023002", code: "SV2023002", name: "Đinh Thị Nga",     dob: "2005-08-15", gender: "female", programId: "p1", classCode: "CNTT03", cohort: 2023, email: "nga.dt@student.edu.vn",   phone: "0912003002", status: "active",  gpa: 3.4, creditsEarned: 21 },
];

// ─── Class Sections ───────────────────────────────────────────────────────────
// Day: 2=T2, 3=T3, 4=T4, 5=T5, 6=T6 | startPeriod: 1-10 | numPeriods: count

let _sections: ClassSection[] = [
  // Previous closed semester (s3 = HK2 2023-2024)
  { id: "sec_cs201_s3", code: "CS201.01", courseId: "c03", semesterId: "s3", teacherId: "GV002", roomId: "r1", schedule: [{ day: 2, startPeriod: 1, numPeriods: 3 }, { day: 4, startPeriod: 1, numPeriods: 3 }], maxStudents: 40, currentStudents: 38, status: "closed" },
  { id: "sec_cs102_s3", code: "CS102.01", courseId: "c02", semesterId: "s3", teacherId: "GV002", roomId: "r2", schedule: [{ day: 3, startPeriod: 4, numPeriods: 3 }, { day: 5, startPeriod: 4, numPeriods: 3 }], maxStudents: 40, currentStudents: 35, status: "closed" },
  { id: "sec_cs202_s3", code: "CS202.01", courseId: "c04", semesterId: "s3", teacherId: "GV003", roomId: "r1", schedule: [{ day: 3, startPeriod: 1, numPeriods: 3 }, { day: 5, startPeriod: 1, numPeriods: 3 }], maxStudents: 40, currentStudents: 36, status: "closed" },
  { id: "sec_en101_s3", code: "EN101.01", courseId: "c12", semesterId: "s3", teacherId: "GV004", roomId: "r3", schedule: [{ day: 4, startPeriod: 4, numPeriods: 3 }, { day: 6, startPeriod: 4, numPeriods: 3 }], maxStudents: 45, currentStudents: 43, status: "closed" },
  { id: "sec_math101_s3", code: "MATH101.01", courseId: "c10", semesterId: "s3", teacherId: "GV004", roomId: "r4", schedule: [{ day: 2, startPeriod: 7, numPeriods: 3 }, { day: 4, startPeriod: 7, numPeriods: 3 }], maxStudents: 50, currentStudents: 45, status: "closed" },

  // Current semester (s4 = HK1 2024-2025)
  { id: "sec_cs301_s4", code: "CS301.01", courseId: "c05", semesterId: "s4", teacherId: "GV002", roomId: "r1", schedule: [{ day: 2, startPeriod: 1, numPeriods: 3 }, { day: 4, startPeriod: 1, numPeriods: 3 }], maxStudents: 35, currentStudents: 28, status: "open" },
  { id: "sec_cs302_s4", code: "CS302.01", courseId: "c06", semesterId: "s4", teacherId: "GV003", roomId: "r5", schedule: [{ day: 3, startPeriod: 4, numPeriods: 3 }, { day: 5, startPeriod: 4, numPeriods: 3 }], maxStudents: 30, currentStudents: 25, status: "open" },
  { id: "sec_cs401_s4", code: "CS401.01", courseId: "c07", semesterId: "s4", teacherId: "GV003", roomId: "r2", schedule: [{ day: 2, startPeriod: 1, numPeriods: 3 }, { day: 6, startPeriod: 1, numPeriods: 3 }], maxStudents: 40, currentStudents: 30, status: "open" }, // conflicts with CS301 on T2
  { id: "sec_cs402_s4", code: "CS402.01", courseId: "c08", semesterId: "s4", teacherId: "GV003", roomId: "r3", schedule: [{ day: 3, startPeriod: 1, numPeriods: 3 }, { day: 5, startPeriod: 1, numPeriods: 3 }], maxStudents: 35, currentStudents: 20, status: "open" },
  { id: "sec_en102_s4", code: "EN102.01", courseId: "c13", semesterId: "s4", teacherId: "GV004", roomId: "r1", schedule: [{ day: 4, startPeriod: 4, numPeriods: 3 }, { day: 6, startPeriod: 4, numPeriods: 3 }], maxStudents: 45, currentStudents: 40, status: "open" },
  { id: "sec_cs201_s4", code: "CS201.02", courseId: "c03", semesterId: "s4", teacherId: "GV002", roomId: "r4", schedule: [{ day: 3, startPeriod: 7, numPeriods: 3 }, { day: 5, startPeriod: 7, numPeriods: 3 }], maxStudents: 40, currentStudents: 35, status: "open" },
];

// ─── Registrations ─────────────────────────────────────────────────────────────
let _regs: Registration[] = [
  // Previous semester registrations (completed)
  { id: "reg001", studentId: "SV2021001", sectionId: "sec_cs201_s3", semesterId: "s3", status: "registered", registeredAt: "2024-01-15" },
  { id: "reg002", studentId: "SV2021001", sectionId: "sec_cs102_s3", semesterId: "s3", status: "registered", registeredAt: "2024-01-15" },
  { id: "reg003", studentId: "SV2021001", sectionId: "sec_cs202_s3", semesterId: "s3", status: "registered", registeredAt: "2024-01-15" },
  { id: "reg004", studentId: "SV2021001", sectionId: "sec_en101_s3", semesterId: "s3", status: "registered", registeredAt: "2024-01-15" },
  { id: "reg005", studentId: "SV2021001", sectionId: "sec_math101_s3", semesterId: "s3", status: "registered", registeredAt: "2024-01-15" },
  // Other students in cs201 current
  { id: "reg010", studentId: "SV2021002", sectionId: "sec_cs201_s4", semesterId: "s4", status: "registered", registeredAt: "2024-08-10" },
  { id: "reg011", studentId: "SV2021003", sectionId: "sec_cs201_s4", semesterId: "s4", status: "registered", registeredAt: "2024-08-10" },
  { id: "reg012", studentId: "SV2021004", sectionId: "sec_cs201_s4", semesterId: "s4", status: "registered", registeredAt: "2024-08-10" },
  { id: "reg013", studentId: "SV2021005", sectionId: "sec_cs201_s4", semesterId: "s4", status: "registered", registeredAt: "2024-08-10" },
  // Current registrations for demo student
  { id: "reg020", studentId: "SV2021001", sectionId: "sec_cs301_s4", semesterId: "s4", status: "registered", registeredAt: "2024-08-12" },
  { id: "reg021", studentId: "SV2021001", sectionId: "sec_cs302_s4", semesterId: "s4", status: "registered", registeredAt: "2024-08-12" },
  { id: "reg022", studentId: "SV2021001", sectionId: "sec_en102_s4", semesterId: "s4", status: "registered", registeredAt: "2024-08-12" },
];

// ─── Grades ───────────────────────────────────────────────────────────────────
function tk(qt: number, thi: number) { return Math.round((qt * 0.4 + thi * 0.6) * 10) / 10; }
function xl(dtk: number) { if (dtk >= 8.5) return "A"; if (dtk >= 7.0) return "B+"; if (dtk >= 6.5) return "B"; if (dtk >= 5.5) return "C+"; if (dtk >= 5.0) return "C"; if (dtk >= 3.5) return "D"; return "F"; }

let _grades: Grade[] = [
  // Previous semester (s3) - locked for demo student
  { id: "gr001", studentId: "SV2021001", sectionId: "sec_cs201_s3", semesterId: "s3", courseId: "c03", credits: 4, diemQT: 8.5, diemThi: 8.0, diemTK: tk(8.5,8.0), xepLoai: xl(tk(8.5,8.0)), status: "locked" },
  { id: "gr002", studentId: "SV2021001", sectionId: "sec_cs102_s3", semesterId: "s3", courseId: "c02", credits: 3, diemQT: 9.0, diemThi: 8.5, diemTK: tk(9.0,8.5), xepLoai: xl(tk(9.0,8.5)), status: "locked" },
  { id: "gr003", studentId: "SV2021001", sectionId: "sec_cs202_s3", semesterId: "s3", courseId: "c04", credits: 3, diemQT: 7.0, diemThi: 6.5, diemTK: tk(7.0,6.5), xepLoai: xl(tk(7.0,6.5)), status: "locked" },
  { id: "gr004", studentId: "SV2021001", sectionId: "sec_en101_s3", semesterId: "s3", courseId: "c12", credits: 3, diemQT: 8.0, diemThi: 7.5, diemTK: tk(8.0,7.5), xepLoai: xl(tk(8.0,7.5)), status: "locked" },
  { id: "gr005", studentId: "SV2021001", sectionId: "sec_math101_s3", semesterId: "s3", courseId: "c10", credits: 3, diemQT: 7.5, diemThi: 7.0, diemTK: tk(7.5,7.0), xepLoai: xl(tk(7.5,7.0)), status: "locked" },
  // Other students prev semester
  { id: "gr010", studentId: "SV2021002", sectionId: "sec_cs201_s3", semesterId: "s3", courseId: "c03", credits: 4, diemQT: 9.0, diemThi: 9.0, diemTK: tk(9.0,9.0), xepLoai: xl(tk(9.0,9.0)), status: "locked" },
  { id: "gr011", studentId: "SV2021003", sectionId: "sec_cs201_s3", semesterId: "s3", courseId: "c03", credits: 4, diemQT: 5.0, diemThi: 4.0, diemTK: tk(5.0,4.0), xepLoai: xl(tk(5.0,4.0)), status: "locked" },
  { id: "gr012", studentId: "SV2021004", sectionId: "sec_cs201_s3", semesterId: "s3", courseId: "c03", credits: 4, diemQT: 9.5, diemThi: 9.0, diemTK: tk(9.5,9.0), xepLoai: xl(tk(9.5,9.0)), status: "locked" },
  { id: "gr013", studentId: "SV2021005", sectionId: "sec_cs201_s3", semesterId: "s3", courseId: "c03", credits: 4, diemQT: 7.5, diemThi: 7.0, diemTK: tk(7.5,7.0), xepLoai: xl(tk(7.5,7.0)), status: "locked" },
  // Current semester (s4) - pending for demo student
  { id: "gr020", studentId: "SV2021001", sectionId: "sec_cs301_s4", semesterId: "s4", courseId: "c05", credits: 4, diemQT: 8.0, diemThi: null, diemTK: null, xepLoai: null, status: "pending" },
  { id: "gr021", studentId: "SV2021001", sectionId: "sec_cs302_s4", semesterId: "s4", courseId: "c06", credits: 3, diemQT: 7.5, diemThi: null, diemTK: null, xepLoai: null, status: "pending" },
  { id: "gr022", studentId: "SV2021001", sectionId: "sec_en102_s4", semesterId: "s4", courseId: "c13", credits: 3, diemQT: 8.5, diemThi: null, diemTK: null, xepLoai: null, status: "pending" },
  // Section cs201 s4 grades for teacher view
  { id: "gr030", studentId: "SV2021002", sectionId: "sec_cs201_s4", semesterId: "s4", courseId: "c03", credits: 4, diemQT: 9.0, diemThi: null, diemTK: null, xepLoai: null, status: "pending" },
  { id: "gr031", studentId: "SV2021003", sectionId: "sec_cs201_s4", semesterId: "s4", courseId: "c03", credits: 4, diemQT: 5.5, diemThi: null, diemTK: null, xepLoai: null, status: "pending" },
  { id: "gr032", studentId: "SV2021004", sectionId: "sec_cs201_s4", semesterId: "s4", courseId: "c03", credits: 4, diemQT: 9.5, diemThi: null, diemTK: null, xepLoai: null, status: "pending" },
  { id: "gr033", studentId: "SV2021005", sectionId: "sec_cs201_s4", semesterId: "s4", courseId: "c03", credits: 4, diemQT: 7.0, diemThi: null, diemTK: null, xepLoai: null, status: "pending" },
];

let _attendances: Attendance[] = [
  { id: "att001", sectionId: "sec_cs301_s4", studentId: "SV2021001", date: "2024-09-02", status: "present" },
  { id: "att002", sectionId: "sec_cs301_s4", studentId: "SV2021001", date: "2024-09-04", status: "present" },
  { id: "att003", sectionId: "sec_cs301_s4", studentId: "SV2021001", date: "2024-09-09", status: "absent" },
  { id: "att004", sectionId: "sec_cs301_s4", studentId: "SV2021001", date: "2024-09-11", status: "present" },
  { id: "att005", sectionId: "sec_cs301_s4", studentId: "SV2021001", date: "2024-09-16", status: "late" },
  { id: "att006", sectionId: "sec_cs301_s4", studentId: "SV2021001", date: "2024-09-18", status: "present" },
];

let _exams: ExamSchedule[] = [
  { id: "ex001", sectionId: "sec_cs301_s4", date: "2025-01-06", startTime: "07:30", endTime: "09:30", roomId: "r1", proctorId: "GV001", status: "scheduled" },
  { id: "ex002", sectionId: "sec_cs302_s4", date: "2025-01-08", startTime: "07:30", endTime: "09:30", roomId: "r5", proctorId: "GV002", status: "scheduled" },
  { id: "ex003", sectionId: "sec_en102_s4", date: "2025-01-10", startTime: "13:30", endTime: "15:30", roomId: "r4", proctorId: "GV004", status: "scheduled" },
  { id: "ex004", sectionId: "sec_cs402_s4", date: "2025-01-13", startTime: "07:30", endTime: "09:30", roomId: "r2", proctorId: "GV001", status: "scheduled" },
];

let _notifications: Notification[] = [
  { id: "n1", title: "Thông báo lịch thi cuối kỳ HK1 2024-2025", content: "Phòng Đào tạo thông báo lịch thi cuối kỳ học kỳ 1 năm học 2024-2025. Sinh viên xem chi tiết trong mục Lịch thi.", date: "2024-11-20", targetRoles: ["student", "teacher"], important: true },
  { id: "n2", title: "Mở đăng ký học phần HK2 2024-2025", content: "Từ ngày 06/01/2025 đến 20/01/2025, sinh viên đăng nhập hệ thống để đăng ký học phần học kỳ 2 năm học 2024-2025.", date: "2024-12-01", targetRoles: ["student"], important: true },
  { id: "n3", title: "Nộp điểm quá trình trước 30/11/2024", content: "Các giảng viên vui lòng hoàn thành nhập điểm quá trình trước ngày 30/11/2024.", date: "2024-11-15", targetRoles: ["teacher"], important: false },
  { id: "n4", title: "Hội thảo khoa học khoa CNTT", content: "Khoa CNTT tổ chức Hội thảo khoa học vào ngày 15/12/2024 tại Hội trường A.", date: "2024-11-10", targetRoles: ["student", "teacher", "head"], important: false },
];

let _idCounter = 1000;

// ─── Helper ───────────────────────────────────────────────────────────────────

export function nextId() { return `id${_idCounter++}`; }
export function calcTK(qt: number, thi: number) { return tk(qt, thi); }
export function calcXL(dtk: number) { return xl(dtk); }

// ─── Getters ──────────────────────────────────────────────────────────────────

export const getSections = () => [..._sections];
export const getRegs = () => [..._regs];
export const getGrades = () => [..._grades];
export const getAttendances = () => [..._attendances];
export const getExams = () => [..._exams];
export const getNotifications = () => [..._notifications];

export function getActiveSemester() { return SEMESTERS.find(s => s.status === "ongoing") || SEMESTERS[SEMESTERS.length - 1]; }

export function getSectionsByStudent(studentId: string, semesterId: string): ClassSection[] {
  const myRegSectionIds = _regs.filter(r => r.studentId === studentId && r.semesterId === semesterId && r.status === "registered").map(r => r.sectionId);
  return _sections.filter(s => myRegSectionIds.includes(s.id));
}

export function getGradesByStudent(studentId: string): Grade[] {
  return _grades.filter(g => g.studentId === studentId);
}

export function getGradesBySectionForTeacher(sectionId: string): Grade[] {
  return _grades.filter(g => g.sectionId === sectionId);
}

export function getExamsByStudent(studentId: string): ExamSchedule[] {
  const activeSem = getActiveSemester();
  const myRegs = _regs.filter(r => r.studentId === studentId && r.semesterId === activeSem.id && r.status === "registered");
  return _exams.filter(e => myRegs.some(r => r.sectionId === e.sectionId));
}

export function getSectionsByTeacher(teacherId: string, semesterId: string): ClassSection[] {
  return _sections.filter(s => s.teacherId === teacherId && s.semesterId === semesterId);
}

export function getStudentsInSection(sectionId: string): Student[] {
  const studentIds = _regs.filter(r => r.sectionId === sectionId && r.status === "registered").map(r => r.studentId);
  return STUDENTS.filter(s => studentIds.includes(s.id));
}

// ─── Registration logic ────────────────────────────────────────────────────────

export interface RegCheck { ok: boolean; reason?: string }

export function checkRegistration(studentId: string, sectionId: string): RegCheck {
  const student = STUDENTS.find(s => s.id === studentId);
  const section = _sections.find(s => s.id === sectionId);
  if (!student || !section) return { ok: false, reason: "Không tìm thấy thông tin" };

  // Already registered?
  if (_regs.some(r => r.studentId === studentId && r.sectionId === sectionId && r.status === "registered"))
    return { ok: false, reason: "Đã đăng ký học phần này rồi" };

  // Section closed?
  if (section.status !== "open") return { ok: false, reason: "Lớp học phần đã đóng" };

  // Capacity
  if (section.currentStudents >= section.maxStudents) return { ok: false, reason: "Lớp đã đủ sĩ số" };

  const course = COURSES.find(c => c.id === section.courseId)!;

  // Prerequisites
  const passed = _grades.filter(g => g.studentId === studentId && g.status === "locked" && g.diemTK !== null && g.diemTK >= 5.0).map(g => g.courseId);
  for (const preId of course.prerequisiteIds) {
    if (!passed.includes(preId)) {
      const pre = COURSES.find(c => c.id === preId)!;
      return { ok: false, reason: `Chưa hoàn thành môn tiên quyết: ${pre?.code} - ${pre?.name}` };
    }
  }

  // Credit limit (max 24 per semester)
  const semId = section.semesterId;
  const myCurrentSections = getSectionsByStudent(studentId, semId);
  const totalCredits = myCurrentSections.reduce((sum, s) => { const c = COURSES.find(cc => cc.id === s.courseId); return sum + (c?.credits || 0); }, 0);
  const newCourse = COURSES.find(c => c.id === section.courseId)!;
  if (totalCredits + (newCourse?.credits || 0) > 24) return { ok: false, reason: "Vượt quá giới hạn 24 tín chỉ/học kỳ" };

  // Schedule conflict
  const mySlots = myCurrentSections.flatMap(s => s.schedule);
  for (const newSlot of section.schedule) {
    for (const mySlot of mySlots) {
      if (mySlot.day === newSlot.day) {
        const myEnd = mySlot.startPeriod + mySlot.numPeriods;
        const newEnd = newSlot.startPeriod + newSlot.numPeriods;
        if (newSlot.startPeriod < myEnd && mySlot.startPeriod < newEnd) {
          const conflict = myCurrentSections.find(s => s.schedule.includes(mySlot));
          return { ok: false, reason: `Trùng lịch với lớp ${conflict?.code}` };
        }
      }
    }
  }

  return { ok: true };
}

export function registerSection(studentId: string, sectionId: string): RegCheck {
  const check = checkRegistration(studentId, sectionId);
  if (!check.ok) return check;
  const section = _sections.find(s => s.id === sectionId)!;
  const reg: Registration = { id: nextId(), studentId, sectionId, semesterId: section.semesterId, status: "registered", registeredAt: new Date().toLocaleDateString("vi-VN") };
  _regs.push(reg);
  section.currentStudents++;
  const course = COURSES.find(c => c.id === section.courseId)!;
  _grades.push({ id: nextId(), studentId, sectionId, semesterId: section.semesterId, courseId: section.courseId, credits: course.credits, diemQT: null, diemThi: null, diemTK: null, xepLoai: null, status: "pending" });
  return { ok: true };
}

export function cancelRegistration(studentId: string, sectionId: string) {
  const reg = _regs.find(r => r.studentId === studentId && r.sectionId === sectionId && r.status === "registered");
  if (reg) { reg.status = "cancelled"; const s = _sections.find(s => s.id === sectionId); if (s) s.currentStudents--; }
}

// ─── Grade mutations ──────────────────────────────────────────────────────────

export function saveGrade(gradeId: string, diemQT: number | null, diemThi: number | null) {
  const g = _grades.find(g => g.id === gradeId);
  if (!g || g.status === "locked") return;
  g.diemQT = diemQT;
  g.diemThi = diemThi;
  if (diemQT !== null && diemThi !== null) {
    g.diemTK = calcTK(diemQT, diemThi);
    g.xepLoai = calcXL(g.diemTK);
    g.status = "submitted";
  }
}

export function lockSectionGrades(sectionId: string) {
  _grades.filter(g => g.sectionId === sectionId && g.status === "submitted").forEach(g => { g.status = "locked"; });
}

// ─── Attendance mutations ─────────────────────────────────────────────────────

export function markAttendance(sectionId: string, studentId: string, date: string, status: Attendance["status"]) {
  const existing = _attendances.find(a => a.sectionId === sectionId && a.studentId === studentId && a.date === date);
  if (existing) { existing.status = status; }
  else { _attendances.push({ id: nextId(), sectionId, studentId, date, status }); }
}

// ─── Section management ────────────────────────────────────────────────────────

export function addSection(s: Omit<ClassSection, "id" | "currentStudents">) {
  const section: ClassSection = { ...s, id: nextId(), currentStudents: 0 };
  _sections.push(section);
  return section;
}

export function updateSectionStatus(id: string, status: ClassSection["status"]) {
  const s = _sections.find(s => s.id === id);
  if (s) s.status = status;
}

// ─── Course mutations ─────────────────────────────────────────────────────────

export function addCourse(c: Omit<Course, "id">): Course {
  const course: Course = { ...c, id: nextId() };
  COURSES.push(course);
  return course;
}

export function updateCourse(id: string, updates: Partial<Omit<Course, "id">>) {
  const idx = COURSES.findIndex(c => c.id === id);
  if (idx >= 0) Object.assign(COURSES[idx], updates);
}

// ─── Program mutations ────────────────────────────────────────────────────────

export function addProgram(p: Omit<Program, "id">): Program {
  const prog: Program = { ...p, id: nextId() };
  PROGRAMS.push(prog);
  return prog;
}

export function updateProgram(id: string, updates: Partial<Omit<Program, "id">>) {
  const idx = PROGRAMS.findIndex(p => p.id === id);
  if (idx >= 0) Object.assign(PROGRAMS[idx], updates);
}
