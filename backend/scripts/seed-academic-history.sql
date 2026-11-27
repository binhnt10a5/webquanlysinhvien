-- Idempotent academic history seed. Historical records are synthetic; wallet data is untouched.
SET XACT_ABORT ON;

BEGIN TRY
    BEGIN TRANSACTION;

    UPDATE dbo.semesters
    SET name = REPLACE(name, N' · DEMO', N'')
    WHERE name LIKE N'% · DEMO';

    UPDATE dbo.assignments
    SET tieu_de = REPLACE(tieu_de, N'DEMO | ', N''),
        mo_ta = REPLACE(
            REPLACE(mo_ta, N'Bài tập mô phỏng', N'Bài tập thực hành'),
            N'. Dữ liệu chỉ dùng để trình diễn.',
            N'. Hoàn thành yêu cầu và nộp kết quả theo hướng dẫn của giảng viên.')
    WHERE tieu_de LIKE N'DEMO |%' OR mo_ta LIKE N'%mô phỏng%';

    UPDATE dbo.documents
    SET ten_file = REPLACE(ten_file, N'Tài liệu demo - ', N'Tài liệu - '),
        duong_dan = REPLACE(duong_dan, N'/demo-materials/', N'/course-materials/'),
        mo_ta = REPLACE(
            mo_ta,
            N'Tài liệu tham khảo mô phỏng; không thay thế giáo trình chính thức.',
            N'Tài liệu tham khảo của học phần.')
    WHERE ten_file LIKE N'%demo%' OR duong_dan LIKE N'%demo-materials%' OR mo_ta LIKE N'%mô phỏng%';

    UPDATE dbo.submissions
    SET file_url = REPLACE(
            REPLACE(file_url, N'/demo-materials/', N'/course-materials/'),
            N'DEMO-SUBMISSION.txt', N'SUBMISSION-REFERENCE.txt'),
        nhan_xet_cuasv = CASE WHEN nhan_xet_cuasv LIKE N'%demo%' THEN N'Em đã hoàn thành và nộp bài theo yêu cầu.' ELSE nhan_xet_cuasv END,
        nhan_xet_cuagv = CASE WHEN nhan_xet_cuagv LIKE N'%demo%' THEN N'Bài đã được giảng viên chấm.' ELSE nhan_xet_cuagv END
    WHERE file_url LIKE N'%demo-materials%' OR file_url LIKE N'%DEMO-SUBMISSION%'
       OR nhan_xet_cuasv LIKE N'%demo%' OR nhan_xet_cuagv LIKE N'%demo%';

    IF NOT EXISTS (SELECT 1 FROM dbo.majors WHERE ma_nganh = 'MMT')
    BEGIN
        INSERT INTO dbo.majors (ma_nganh, ten_nganh, faculty_id, active, mo_ta)
        VALUES ('MMT', N'Mạng máy tính', 9, 1, N'Ngành học sử dụng các học phần đại cương hiện có trong danh mục.');
    END;

    ;WITH StudentMajorMap AS (
        SELECT s.masv,
            CASE
                WHEN s.nganh LIKE N'%Công nghệ thông tin%' OR s.ma_lop LIKE N'CNTT%' THEN 'CNTT'
                WHEN s.nganh LIKE N'%Kỹ thuật phần mềm%' THEN 'KTPM'
                WHEN s.nganh LIKE N'%Mạng máy tính%' OR s.ma_lop LIKE N'MMT%' THEN 'MMT'
                WHEN s.nganh LIKE N'%Khoa học máy tính%' OR s.ma_lop LIKE N'KHMT%' THEN 'KHMT'
                WHEN s.nganh LIKE N'%Điện tử%viễn thông%' OR s.ma_lop LIKE N'DTVT%' THEN 'DT-VT'
                WHEN s.nganh LIKE N'%Cơ điện tử%' THEN 'CDT'
                WHEN s.nganh LIKE N'%Quản lý logistics%' THEN 'LGST'
                WHEN s.nganh LIKE N'%Quản trị kinh doanh%' THEN 'QTKD'
                WHEN s.nganh LIKE N'%Tài chính số%' THEN 'TCS'
                WHEN s.nganh LIKE N'%Ngôn ngữ Anh%' THEN 'NNA'
                WHEN s.nganh LIKE N'%Ngôn ngữ Trung Quốc%' THEN 'NNT'
                ELSE NULL
            END AS ma_nganh
        FROM dbo.students s
    )
    UPDATE s
    SET s.major_id = COALESCE(s.major_id, m.id),
        s.faculty_id = COALESCE(s.faculty_id, m.faculty_id),
        s.khoa_hoc = COALESCE(s.khoa_hoc,
            CASE WHEN s.ma_lop LIKE N'CNTT K22%' THEN 2022 ELSE NULL END)
    FROM dbo.students s
    LEFT JOIN StudentMajorMap mm ON mm.masv = s.masv
    LEFT JOIN dbo.majors m ON m.ma_nganh = mm.ma_nganh;

    IF EXISTS (
        SELECT 1 FROM dbo.students
        WHERE faculty_id IS NULL OR major_id IS NULL OR khoa_hoc IS NULL
    )
        THROW 51000, 'Some student profiles could not be mapped; no data was committed.', 1;

    DELETE cu
    FROM dbo.curriculum cu
    LEFT JOIN dbo.courses c ON c.mamh = cu.mamh
    WHERE c.mamh IS NULL;

    UPDATE r
    SET r.ma_hk = cs.mahk,
        r.ma_mh = COALESCE(r.ma_mh, cs.mamh)
    FROM dbo.registrations r
    INNER JOIN dbo.class_sections cs ON cs.malhp = r.ma_lhp
    WHERE r.ma_hk IS NULL;

    UPDATE c
    SET c.hoc_phan_tien_quyet = NULL
    FROM dbo.courses c
    WHERE c.hoc_phan_tien_quyet IS NOT NULL
      AND EXISTS (
          SELECT 1
          FROM STRING_SPLIT(c.hoc_phan_tien_quyet, ',') prereq
          WHERE LTRIM(RTRIM(prereq.value)) <> ''
            AND NOT EXISTS (
                SELECT 1 FROM dbo.courses existing
                WHERE existing.mamh = LTRIM(RTRIM(prereq.value))
            )
      );

    CREATE TABLE #TermNumbers (
        khoa_hoc int NOT NULL,
        term_no int NOT NULL,
        PRIMARY KEY (khoa_hoc, term_no)
    );

    INSERT INTO #TermNumbers (khoa_hoc, term_no)
    VALUES
        (2022,1),(2022,2),(2022,3),(2022,4),(2022,5),
        (2023,1),(2023,2),(2023,3),(2023,4),(2023,5),
        (2024,1),(2024,2),(2024,3),(2024,4);

    CREATE TABLE #TermSeed (
        khoa_hoc int NOT NULL,
        term_no int NOT NULL,
        code nvarchar(20) NOT NULL,
        academic_year nvarchar(20) NOT NULL,
        start_date date NOT NULL,
        end_date date NOT NULL,
        PRIMARY KEY (khoa_hoc, term_no)
    );

    INSERT INTO #TermSeed (khoa_hoc, term_no, code, academic_year, start_date, end_date)
    SELECT n.khoa_hoc,
        n.term_no,
        CONCAT('DEMO', RIGHT(CONVERT(varchar(4), n.khoa_hoc), 2), 'T', n.term_no),
        CONCAT(
            CASE WHEN MONTH(dates.start_date) >= 9 THEN YEAR(dates.start_date) ELSE YEAR(dates.start_date) - 1 END,
            '-',
            CASE WHEN MONTH(dates.start_date) >= 9 THEN YEAR(dates.start_date) + 1 ELSE YEAR(dates.start_date) END
        ),
        dates.start_date,
        dates.end_date
    FROM #TermNumbers n
    CROSS APPLY (
        SELECT
            CASE WHEN n.term_no % 2 = 1
                THEN DATEFROMPARTS(n.khoa_hoc + (n.term_no - 1) / 2, 9, 1)
                ELSE DATEFROMPARTS(n.khoa_hoc + n.term_no / 2, 2, 1)
            END AS start_date,
            CASE WHEN n.term_no % 2 = 1
                THEN DATEFROMPARTS(n.khoa_hoc + (n.term_no - 1) / 2 + 1, 1, 15)
                ELSE DATEFROMPARTS(n.khoa_hoc + n.term_no / 2, 6, 30)
            END AS end_date
    ) dates;

    INSERT INTO dbo.semesters (
        code, name, academic_year, start_date, end_date,
        registration_start, registration_end, khoa_hoc, status,
        is_current, registration_locked
    )
    SELECT t.code,
        CONCAT(N'Học kỳ ', t.term_no),
        t.academic_year,
        CONVERT(varchar(10), t.start_date, 23),
        CONVERT(varchar(10), t.end_date, 23),
        CONVERT(varchar(10), DATEADD(day, -30, t.start_date), 23),
        CONVERT(varchar(10), DATEADD(day, -1, t.start_date), 23),
        t.khoa_hoc,
        'completed',
        0,
        1
    FROM #TermSeed t
    WHERE NOT EXISTS (SELECT 1 FROM dbo.semesters s WHERE s.code = t.code);

    CREATE TABLE #CoursePlan (
        mamh nvarchar(20) NOT NULL PRIMARY KEY,
        term_no int NOT NULL,
        slot_no int NOT NULL,
        is_specialty bit NOT NULL
    );

    INSERT INTO #CoursePlan (mamh, term_no, slot_no, is_specialty)
    VALUES
        ('CS001',1,1,0),('CS002',1,2,0),('CS003',1,3,0),('CS004',1,4,0),('MA101',1,5,0),
        ('IT001',2,1,1),('IT102',2,2,1),
        ('IT201',3,1,1),('IT202',3,2,1),('IT204',3,3,1),('IT203',3,4,1),
        ('IT301',4,1,1),('IT302',4,2,1),('IT303',4,3,1),
        ('IT305',5,1,1),('IT401',5,2,1);

    IF EXISTS (
        SELECT 1 FROM #CoursePlan p
        LEFT JOIN dbo.courses c ON c.mamh = p.mamh
        WHERE c.mamh IS NULL
    )
        THROW 51001, 'The planned course list no longer matches the course catalog.', 1;

    CREATE TABLE #TeacherPool (
        faculty_id int NOT NULL,
        teacher_no int NOT NULL,
        teacher_count int NOT NULL,
        magv nvarchar(20) NOT NULL,
        ho_ten nvarchar(100) NULL,
        PRIMARY KEY (faculty_id, teacher_no)
    );

    INSERT INTO #TeacherPool (faculty_id, teacher_no, teacher_count, magv, ho_ten)
    SELECT faculty_id,
        ROW_NUMBER() OVER (PARTITION BY faculty_id ORDER BY magv),
        COUNT(*) OVER (PARTITION BY faculty_id),
        magv,
        ho_ten
    FROM dbo.teachers
    WHERE faculty_id IN (9,10,11,13);

    CREATE TABLE #StudentCourse (
        masv nvarchar(20) NOT NULL,
        khoa_hoc int NOT NULL,
        term_no int NOT NULL,
        semester_code nvarchar(20) NOT NULL,
        mamh nvarchar(20) NOT NULL,
        faculty_id int NOT NULL,
        slot_no int NOT NULL,
        is_specialty bit NOT NULL,
        start_date date NOT NULL,
        end_date date NOT NULL
    );

    INSERT INTO #StudentCourse (
        masv, khoa_hoc, term_no, semester_code, mamh, faculty_id,
        slot_no, is_specialty, start_date, end_date
    )
    SELECT DISTINCT s.masv, s.khoa_hoc, t.term_no, t.code, p.mamh,
        s.faculty_id, p.slot_no, p.is_specialty, t.start_date, t.end_date
    FROM dbo.students s
    INNER JOIN dbo.majors m ON m.id = s.major_id
    INNER JOIN #TermSeed t ON t.khoa_hoc = s.khoa_hoc
    INNER JOIN #CoursePlan p ON p.term_no = t.term_no
    WHERE p.is_specialty = 0
       OR EXISTS (
            SELECT 1 FROM dbo.curriculum cu
            WHERE cu.ma_nganh = m.ma_nganh AND cu.mamh = p.mamh
       )
       OR (p.mamh = 'IT203' AND m.ma_nganh IN ('ANM','CNTT','KHMT','KTPM','KTMT','TTNT'));

    CREATE TABLE #SectionSeed (
        malhp nvarchar(20) NOT NULL PRIMARY KEY,
        mamh nvarchar(20) NOT NULL,
        semester_code nvarchar(20) NOT NULL,
        khoa_hoc int NOT NULL,
        term_no int NOT NULL,
        faculty_id int NOT NULL,
        magv nvarchar(20) NOT NULL,
        teacher_name nvarchar(100) NULL,
        room nvarchar(20) NOT NULL,
        day_index int NOT NULL,
        slot_no int NOT NULL,
        start_date date NOT NULL,
        end_date date NOT NULL
    );

    INSERT INTO #SectionSeed (
        malhp, mamh, semester_code, khoa_hoc, term_no, faculty_id, magv,
        teacher_name, room, day_index, slot_no, start_date, end_date
    )
    SELECT DISTINCT
        CONCAT('D', RIGHT(CONVERT(varchar(4), sc.khoa_hoc), 2), 'T',
            sc.term_no, sc.mamh, 'F', sc.faculty_id),
        sc.mamh,
        sc.semester_code,
        sc.khoa_hoc,
        sc.term_no,
        sc.faculty_id,
        tp.magv,
        tp.ho_ten,
        CASE
            WHEN sc.is_specialty = 1 AND sc.khoa_hoc = 2022 THEN 'C101'
            WHEN sc.is_specialty = 1 AND sc.khoa_hoc = 2023 THEN 'C301'
            WHEN sc.is_specialty = 1 THEN 'HT-LON'
            WHEN sc.faculty_id = 9 AND sc.khoa_hoc = 2022 THEN 'A101'
            WHEN sc.faculty_id = 9 AND sc.khoa_hoc = 2023 THEN 'A102'
            WHEN sc.faculty_id = 9 THEN 'A103'
            WHEN sc.faculty_id = 10 AND sc.khoa_hoc = 2022 THEN 'A201'
            WHEN sc.faculty_id = 10 AND sc.khoa_hoc = 2023 THEN 'A202'
            WHEN sc.faculty_id = 10 THEN 'A301'
            WHEN sc.faculty_id = 11 AND sc.khoa_hoc = 2022 THEN 'B101'
            WHEN sc.faculty_id = 11 AND sc.khoa_hoc = 2023 THEN 'B102'
            WHEN sc.faculty_id = 11 THEN 'B201'
            WHEN sc.khoa_hoc = 2022 THEN 'B202'
            WHEN sc.khoa_hoc = 2023 THEN 'C102'
            ELSE 'C302'
        END,
        ((sc.slot_no + sc.khoa_hoc - 1) % 5) + 2,
        sc.slot_no,
        sc.start_date,
        sc.end_date
    FROM #StudentCourse sc
    INNER JOIN #TeacherPool tp
        ON tp.faculty_id = sc.faculty_id
       AND tp.teacher_no = ((sc.slot_no + sc.khoa_hoc - 1) % tp.teacher_count) + 1;

    IF EXISTS (
        SELECT 1
        FROM #SectionSeed ss
        INNER JOIN #StudentCourse sc
            ON sc.khoa_hoc = ss.khoa_hoc
           AND sc.term_no = ss.term_no
           AND sc.mamh = ss.mamh
           AND sc.faculty_id = ss.faculty_id
        GROUP BY ss.malhp
        HAVING COUNT(DISTINCT sc.masv) > 40
    )
        THROW 51002, 'A generated section exceeds its 40-student capacity.', 1;

    INSERT INTO dbo.class_sections (
        malhp, mamh, magv, mahk, phong_hoc, thu, tiet_hoc,
        ma_nganh, faculty_id, khoa_hoc, si_so_toi_da, is_retake, grades_locked
    )
    SELECT ss.malhp, ss.mamh, ss.magv, ss.semester_code, ss.room,
        CONVERT(varchar(10), ss.day_index), '1-3', '*', ss.faculty_id,
        ss.khoa_hoc, 40, 0, 1
    FROM #SectionSeed ss
    WHERE NOT EXISTS (SELECT 1 FROM dbo.class_sections cs WHERE cs.malhp = ss.malhp);

    INSERT INTO dbo.schedule_sessions (
        malhp, course, course_code, class_group, day_index, day_of_week,
        period, room, teacher, semester, teacher_id, weeks, start_time, end_time
    )
    SELECT ss.malhp, c.tenmh, ss.mamh, ss.malhp, ss.day_index,
        CONCAT(N'Thứ ', ss.day_index), '1-3', ss.room,
        COALESCE(ss.teacher_name, ss.magv), ss.semester_code, ss.magv,
        '1-15', '07:00', '09:30'
    FROM #SectionSeed ss
    INNER JOIN dbo.courses c ON c.mamh = ss.mamh
    WHERE NOT EXISTS (SELECT 1 FROM dbo.schedule_sessions s WHERE s.malhp = ss.malhp);

    CREATE TABLE #DemoRegistration (
        masv nvarchar(20) NOT NULL,
        malhp nvarchar(20) NOT NULL,
        mamh nvarchar(20) NOT NULL,
        semester_code nvarchar(20) NOT NULL,
        registration_date date NOT NULL,
        end_date date NOT NULL,
        PRIMARY KEY (masv, malhp)
    );

    INSERT INTO #DemoRegistration (masv, malhp, mamh, semester_code, registration_date, end_date)
    SELECT sc.masv, ss.malhp, sc.mamh, sc.semester_code,
        DATEADD(day, -20, sc.start_date), sc.end_date
    FROM #StudentCourse sc
    INNER JOIN #SectionSeed ss
        ON ss.khoa_hoc = sc.khoa_hoc
       AND ss.semester_code = sc.semester_code
       AND ss.mamh = sc.mamh
       AND ss.faculty_id = sc.faculty_id;

    INSERT INTO dbo.registrations (ma_sv, ma_lhp, ma_mh, ma_hk, ngay_dang_ky, so_tien_da_tru)
    SELECT dr.masv, dr.malhp, dr.mamh, dr.semester_code,
        CONVERT(varchar(10), dr.registration_date, 23), 0
    FROM #DemoRegistration dr
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.registrations r
        WHERE r.ma_sv = dr.masv AND r.ma_lhp = dr.malhp
    );

    INSERT INTO dbo.grades (ma_sv, ma_lhp, diemqt, diem_thi, diem_tong_ket, xep_loai, updated_at)
    SELECT dr.masv, dr.malhp, scores.diemqt, scores.diem_thi, scores.diem_tong_ket,
        CASE
            WHEN scores.diem_tong_ket >= 8.0 THEN 'A'
            WHEN scores.diem_tong_ket >= 7.0 THEN 'B+'
            WHEN scores.diem_tong_ket >= 6.5 THEN 'B'
            WHEN scores.diem_tong_ket >= 5.5 THEN 'C+'
            WHEN scores.diem_tong_ket >= 5.0 THEN 'C'
            WHEN scores.diem_tong_ket >= 3.5 THEN 'D'
            ELSE 'F'
        END,
        CONVERT(varchar(10), dr.end_date, 23)
    FROM #DemoRegistration dr
    CROSS APPLY (
        SELECT
            CAST(6.0 + ABS(CONVERT(bigint, CHECKSUM(CONCAT(dr.masv, dr.mamh, 'QT')))) % 30 / 10.0 AS decimal(4,1)) AS diemqt,
            CAST(6.0 + ABS(CONVERT(bigint, CHECKSUM(CONCAT(dr.masv, dr.mamh, 'THI')))) % 30 / 10.0 AS decimal(4,1)) AS diem_thi
    ) raw_scores
    CROSS APPLY (
        SELECT raw_scores.diemqt,
            raw_scores.diem_thi,
            CAST(ROUND(raw_scores.diemqt * 0.4 + raw_scores.diem_thi * 0.6, 1) AS decimal(4,1)) AS diem_tong_ket
    ) scores
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.grades g
        WHERE g.ma_sv = dr.masv AND g.ma_lhp = dr.malhp
    );

    INSERT INTO dbo.assignments (
        malhp, tieu_de, mo_ta, deadline, created_at, magv,
        diem_toi_da, file_url, trang_thai
    )
    SELECT ss.malhp,
        CONCAT(N'Bài tập: ', c.tenmh),
        CONCAT(N'Bài tập thực hành cho học phần ', c.tenmh, N'. Hoàn thành yêu cầu và nộp kết quả theo hướng dẫn của giảng viên.'),
        DATEADD(day, -7, CAST(ss.end_date AS datetime2)),
        DATEADD(day, 14, CAST(ss.start_date AS datetime2)),
        ss.magv,
        10,
        CONCAT('/course-materials/', ss.mamh, '.txt'),
        'closed'
    FROM #SectionSeed ss
    INNER JOIN dbo.courses c ON c.mamh = ss.mamh
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.assignments a
        WHERE a.malhp = ss.malhp AND a.tieu_de = CONCAT(N'Bài tập: ', c.tenmh)
    );

    INSERT INTO dbo.documents (
        malhp, ten_file, duong_dan, loai_file, kich_thuoc,
        uploaded_by, uploader_name, uploaded_at, mo_ta, visible
    )
    SELECT ss.malhp,
        CONCAT(N'Tài liệu - ', c.tenmh, N'.txt'),
        CONCAT('/course-materials/', ss.mamh, '.txt'),
        'TXT',
        NULL,
        ss.magv,
        ss.teacher_name,
        DATEADD(day, 1, CAST(ss.start_date AS datetime2)),
        N'Tài liệu tham khảo của học phần.',
        1
    FROM #SectionSeed ss
    INNER JOIN dbo.courses c ON c.mamh = ss.mamh
    WHERE NOT EXISTS (SELECT 1 FROM dbo.documents d WHERE d.malhp = ss.malhp);

    INSERT INTO dbo.submissions (
        assignment_id, masv, student_name, file_url, nhan_xet_cuasv,
        nop_luc, muon, diem, nhan_xet_cuagv, cham_luc, trang_thai
    )
    SELECT a.id, dr.masv, st.ho_ten, '/course-materials/SUBMISSION-REFERENCE.txt',
        N'Em đã hoàn thành và nộp bài theo yêu cầu.',
        DATEADD(day, -3, a.deadline),
        0,
        g.diem_tong_ket,
        N'Bài đã được giảng viên chấm.',
        DATEADD(day, -2, a.deadline),
        'graded'
    FROM #DemoRegistration dr
    INNER JOIN dbo.students st ON st.masv = dr.masv
    INNER JOIN dbo.assignments a
        ON a.malhp = dr.malhp
       AND a.tieu_de LIKE N'Bài tập:%'
    INNER JOIN dbo.grades g ON g.ma_sv = dr.masv AND g.ma_lhp = dr.malhp
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.submissions s
        WHERE s.assignment_id = a.id AND s.masv = dr.masv
    );

    COMMIT TRANSACTION;

    SELECT
        (SELECT COUNT(*) FROM dbo.students) AS student_count,
        (SELECT COUNT(*) FROM dbo.students WHERE faculty_id IS NOT NULL AND major_id IS NOT NULL AND khoa_hoc IS NOT NULL) AS mapped_student_count,
        (SELECT COUNT(*) FROM dbo.curriculum) AS curriculum_rows_after_orphan_cleanup,
        (SELECT COUNT(*) FROM dbo.semesters WHERE code LIKE 'DEMO%') AS history_semesters,
        (SELECT COUNT(*) FROM dbo.class_sections WHERE malhp LIKE 'D2%') AS history_sections,
        (SELECT COUNT(*) FROM dbo.registrations WHERE ma_hk LIKE 'DEMO%') AS history_registrations,
        (SELECT COUNT(*) FROM dbo.grades g INNER JOIN dbo.class_sections cs ON cs.malhp = g.ma_lhp WHERE cs.mahk LIKE 'DEMO%') AS history_grades,
        (SELECT COUNT(*) FROM dbo.assignments WHERE tieu_de LIKE N'Bài tập:%') AS history_assignments,
        (SELECT COUNT(*) FROM dbo.submissions s INNER JOIN dbo.assignments a ON a.id = s.assignment_id WHERE a.tieu_de LIKE N'Bài tập:%') AS history_submissions,
        (SELECT COUNT(*) FROM dbo.documents WHERE ten_file LIKE N'Tài liệu -%') AS history_documents,
        (SELECT COUNT(*) FROM dbo.wallet_transactions) AS wallet_transactions_unchanged;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
