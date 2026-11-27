-- Idempotently prepare one closed-registration semester and one open semester for cohort 2024.
-- The academic and wallet records added here are synthetic development data.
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

    IF NOT EXISTS (SELECT 1 FROM dbo.semesters WHERE code = 'HK104')
        THROW 51100, 'Required open semester HK104 was not found.', 1;
    IF NOT EXISTS (SELECT 1 FROM dbo.semesters WHERE code = 'HK2')
        THROW 51101, 'Required closed semester HK2 was not found.', 1;

    UPDATE dbo.semesters
    SET name = N'Học kỳ tăng cường năm học 2026-2027',
        academic_year = N'2026-2027',
        start_date = '2026-12-07',
        end_date = '2027-05-30',
        registration_start = '2026-11-01',
        registration_end = '2026-11-26',
        khoa_hoc = 2024,
        status = 'upcoming',
        is_current = 0,
        registration_locked = 1
    WHERE code = 'HK2';

    UPDATE dbo.semesters
    SET name = N'Học kỳ chính năm học 2026-2027',
        academic_year = N'2026-2027',
        start_date = '2027-01-05',
        end_date = '2027-05-30',
        registration_start = '2026-11-27',
        registration_end = '2026-12-27',
        khoa_hoc = 2024,
        status = 'upcoming',
        is_current = 1,
        registration_locked = 0
    WHERE code = 'HK104';

    UPDATE dbo.semesters
    SET status = 'completed',
        is_current = 0,
        registration_locked = 1
    WHERE code = 'HK1-2425';

    IF EXISTS (
        SELECT 1
        FROM dbo.semesters
        WHERE code IN ('HK2', 'HK104')
          AND TRY_CONVERT(date, start_date) <= TRY_CONVERT(date, registration_end)
    )
        THROW 51102, 'Class start date must be after the registration deadline.', 1;

    INSERT INTO dbo.tuition_config (faculty_id, ma_hk, gia_mot_tin_chi)
    SELECT existing.faculty_id, 'HK2', existing.gia_mot_tin_chi
    FROM dbo.tuition_config existing
    WHERE existing.ma_hk = 'HK104'
      AND NOT EXISTS (
          SELECT 1 FROM dbo.tuition_config target
          WHERE target.faculty_id = existing.faculty_id AND target.ma_hk = 'HK2'
      );

    IF (SELECT COUNT(DISTINCT mamh) FROM dbo.courses WHERE mamh IN ('IT305', 'IT401')) <> 2
        THROW 51103, 'The planned courses are missing from the course catalog.', 1;

    DECLARE @TeacherId nvarchar(20);
    DECLARE @TeacherName nvarchar(100);
    SELECT TOP (1) @TeacherId = magv, @TeacherName = ho_ten
    FROM dbo.teachers
    WHERE faculty_id = 9
    ORDER BY magv;

    IF @TeacherId IS NULL
        THROW 51104, 'No instructor is available for faculty 9.', 1;

    CREATE TABLE #SectionPlan (
        ma_lhp nvarchar(20) NOT NULL PRIMARY KEY,
        ma_mh nvarchar(20) NOT NULL,
        ma_nganh nvarchar(20) NOT NULL,
        day_index int NOT NULL,
        tiet_hoc nvarchar(50) NOT NULL,
        phong_hoc nvarchar(20) NOT NULL
    );

    INSERT INTO #SectionPlan (ma_lhp, ma_mh, ma_nganh, day_index, tiet_hoc, phong_hoc)
    VALUES
        ('HK2IT305CNTT', 'IT305', 'CNTT', 2, '1-3', 'A101'),
        ('HK2IT401CNTT', 'IT401', 'CNTT', 4, '4-6', 'A102'),
        ('HK2IT305KTPM', 'IT305', 'KTPM', 2, '1-3', 'A103'),
        ('HK2IT401KTPM', 'IT401', 'KTPM', 4, '4-6', 'A104'),
        ('HK2IT305KHMT', 'IT305', 'KHMT', 2, '1-3', 'A105'),
        ('HK2IT401KHMT', 'IT401', 'KHMT', 4, '4-6', 'A106');

    INSERT INTO dbo.class_sections (
        malhp, mamh, magv, mahk, phong_hoc, thu, tiet_hoc, ma_nganh,
        faculty_id, khoa_hoc, si_so_toi_da, is_retake, grades_locked
    )
    SELECT section_plan.ma_lhp, section_plan.ma_mh, @TeacherId, 'HK2',
        section_plan.phong_hoc, CONVERT(varchar(10), section_plan.day_index),
        section_plan.tiet_hoc, section_plan.ma_nganh, 9, 2024, 40, 0, 0
    FROM #SectionPlan section_plan
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.class_sections section
        WHERE section.malhp = section_plan.ma_lhp
    );

    UPDATE section
    SET section.mamh = section_plan.ma_mh,
        section.magv = @TeacherId,
        section.mahk = 'HK2',
        section.phong_hoc = section_plan.phong_hoc,
        section.thu = CONVERT(varchar(10), section_plan.day_index),
        section.tiet_hoc = section_plan.tiet_hoc,
        section.ma_nganh = section_plan.ma_nganh,
        section.faculty_id = 9,
        section.khoa_hoc = 2024,
        section.si_so_toi_da = 40,
        section.is_retake = 0,
        section.grades_locked = 0
    FROM dbo.class_sections section
    JOIN #SectionPlan section_plan ON section_plan.ma_lhp = section.malhp;

    INSERT INTO dbo.schedule_sessions (
        malhp, course, course_code, class_group, day_index, day_of_week,
        period, room, teacher, semester, teacher_id, weeks, start_time, end_time
    )
    SELECT cs.malhp, c.tenmh, cs.mamh, cs.malhp,
        CASE WHEN cs.mamh = 'IT305' THEN 2 ELSE 4 END,
        CASE WHEN cs.mamh = 'IT305' THEN N'Thứ 2' ELSE N'Thứ 4' END,
        cs.tiet_hoc, cs.phong_hoc, COALESCE(@TeacherName, @TeacherId),
        'HK2', @TeacherId, '1-15',
        CASE WHEN cs.mamh = 'IT305' THEN '07:00' ELSE '13:30' END,
        CASE WHEN cs.mamh = 'IT305' THEN '09:30' ELSE '16:00' END
    FROM dbo.class_sections cs
    JOIN dbo.courses c ON c.mamh = cs.mamh
    WHERE cs.mahk = 'HK2' AND cs.mamh IN ('IT305', 'IT401')
      AND NOT EXISTS (SELECT 1 FROM dbo.schedule_sessions s WHERE s.malhp = cs.malhp);

    INSERT INTO dbo.assignments (
        malhp, tieu_de, mo_ta, deadline, created_at, magv,
        diem_toi_da, file_url, trang_thai
    )
    SELECT cs.malhp,
        CONCAT(N'Bài tập: ', c.tenmh),
        CONCAT(N'Hoàn thành bài tập học phần ', c.tenmh, N' và nộp kết quả theo hướng dẫn của giảng viên.'),
        '2027-01-20T23:59:00',
        '2026-12-07T08:00:00',
        cs.magv, 10, CONCAT('/course-materials/', cs.mamh, '.txt'), 'open'
    FROM dbo.class_sections cs
    JOIN dbo.courses c ON c.mamh = cs.mamh
    WHERE cs.mahk = 'HK2' AND cs.mamh IN ('IT305', 'IT401')
      AND NOT EXISTS (
          SELECT 1 FROM dbo.assignments a
          WHERE a.malhp = cs.malhp AND a.tieu_de = CONCAT(N'Bài tập: ', c.tenmh)
      );

    INSERT INTO dbo.documents (
        malhp, ten_file, duong_dan, loai_file, kich_thuoc,
        uploaded_by, uploader_name, uploaded_at, mo_ta, visible
    )
    SELECT cs.malhp,
        CONCAT(N'Tài liệu - ', c.tenmh, N'.txt'),
        CONCAT('/course-materials/', cs.mamh, '.txt'),
        'TXT', NULL, cs.magv, @TeacherName, '2026-12-07T08:00:00',
        N'Tài liệu tham khảo của học phần.', 1
    FROM dbo.class_sections cs
    JOIN dbo.courses c ON c.mamh = cs.mamh
    WHERE cs.mahk = 'HK2' AND cs.mamh IN ('IT305', 'IT401')
      AND NOT EXISTS (SELECT 1 FROM dbo.documents d WHERE d.malhp = cs.malhp);

    INSERT INTO dbo.exam_schedules (
        malhp, course, course_code, class_group, date, time, end_time,
        room, duration, type, supervisor, semester
    )
    SELECT cs.malhp, c.tenmh, cs.mamh, cs.malhp, '2027-03-20',
        CASE WHEN cs.mamh = 'IT305' THEN '08:00' ELSE '13:30' END,
        CASE WHEN cs.mamh = 'IT305' THEN '10:00' ELSE '15:30' END,
        cs.phong_hoc, '120 phút', N'Cuối kỳ', @TeacherName, 'HK2'
    FROM dbo.class_sections cs
    JOIN dbo.courses c ON c.mamh = cs.mamh
    WHERE cs.mahk = 'HK2' AND cs.mamh IN ('IT305', 'IT401')
      AND NOT EXISTS (
          SELECT 1 FROM dbo.exam_schedules e
          WHERE e.malhp = cs.malhp AND e.semester = 'HK2'
      );

    CREATE TABLE #EligibleStudents (
        ma_sv nvarchar(20) NOT NULL PRIMARY KEY,
        faculty_id int NOT NULL,
        ma_nganh nvarchar(20) NOT NULL
    );

    INSERT INTO #EligibleStudents (ma_sv, faculty_id, ma_nganh)
    SELECT s.masv, s.faculty_id, m.ma_nganh
    FROM dbo.students s
    JOIN dbo.majors m ON m.id = s.major_id
    JOIN dbo.curriculum cu ON cu.ma_nganh = m.ma_nganh
    WHERE s.trang_thai = 'active'
      AND s.khoa_hoc = 2024
      AND s.faculty_id = 9
      AND cu.mamh IN ('IT305', 'IT401')
      AND NOT EXISTS (
          SELECT 1
          FROM dbo.grades g
          JOIN dbo.class_sections prior_section ON prior_section.malhp = g.ma_lhp
          WHERE g.ma_sv = s.masv
            AND prior_section.mamh = cu.mamh
            AND g.diem_tong_ket >= 5
      )
      AND NOT EXISTS (
          SELECT 1
          FROM dbo.courses dependent_course
          CROSS APPLY STRING_SPLIT(dependent_course.hoc_phan_tien_quyet, ',') prereq
          WHERE dependent_course.mamh = cu.mamh
            AND LTRIM(RTRIM(prereq.value)) <> ''
            AND NOT EXISTS (
                SELECT 1
                FROM dbo.grades prerequisite_grade
                JOIN dbo.class_sections prerequisite_section
                    ON prerequisite_section.malhp = prerequisite_grade.ma_lhp
                WHERE prerequisite_grade.ma_sv = s.masv
                  AND prerequisite_section.mamh = LTRIM(RTRIM(prereq.value))
                  AND prerequisite_grade.diem_tong_ket >= 5
            )
      )
    GROUP BY s.masv, s.faculty_id, m.ma_nganh
    HAVING COUNT(DISTINCT cu.mamh) = 2;

    IF NOT EXISTS (SELECT 1 FROM #EligibleStudents)
        THROW 51105, 'No eligible students were found for the planned classes.', 1;

    CREATE TABLE #ChargePlan (
        ma_sv nvarchar(20) NOT NULL,
        ma_lhp nvarchar(20) NOT NULL,
        ma_mh nvarchar(20) NOT NULL,
        credits int NOT NULL,
        gross_fee decimal(19,0) NOT NULL,
        discount_percent int NOT NULL,
        net_fee decimal(19,0) NOT NULL,
        policy_code nvarchar(50) NULL,
        PRIMARY KEY (ma_sv, ma_lhp)
    );

    INSERT INTO #ChargePlan (
        ma_sv, ma_lhp, ma_mh, credits, gross_fee, discount_percent, net_fee, policy_code
    )
    SELECT eligible.ma_sv, section.malhp, course.mamh, course.so_tin_chi,
        fees.gross_fee,
        discounts.discount_percent,
        CAST(ROUND(fees.gross_fee * (100 - discounts.discount_percent) / 100.0, 0) AS decimal(19,0)),
        discounts.policy_code
    FROM #EligibleStudents eligible
    JOIN dbo.class_sections section
      ON section.mahk = 'HK2'
     AND section.ma_nganh = eligible.ma_nganh
     AND section.mamh IN ('IT305', 'IT401')
    JOIN dbo.courses course ON course.mamh = section.mamh
    OUTER APPLY (
        SELECT TOP (1) application.dien_chinh_sach AS policy_code,
            policy.muc_giam
        FROM dbo.subsidy_applications application
        JOIN dbo.subsidy_policies policy
            ON policy.dien_chinh_sach = application.dien_chinh_sach
        WHERE application.ma_sv = eligible.ma_sv
          AND application.trang_thai = 'approved'
          AND (application.ma_hk IS NULL OR LTRIM(RTRIM(application.ma_hk)) = ''
               OR application.ma_hk = 'HK2')
        ORDER BY application.ngay_duyet DESC
    ) approved_subsidy
    CROSS APPLY (
        SELECT
            COALESCE(
                (SELECT TOP (1) config.gia_mot_tin_chi
                 FROM dbo.tuition_config config
                 WHERE config.ma_hk = 'HK2' AND config.faculty_id = course.faculty_id),
                (SELECT TOP (1) config.gia_mot_tin_chi
                 FROM dbo.tuition_config config
                 WHERE config.ma_hk = 'HK2' AND config.faculty_id = eligible.faculty_id),
                500000
            ) AS price_per_credit,
            CAST(ROUND(
                course.so_tin_chi * COALESCE(
                    (SELECT TOP (1) config.gia_mot_tin_chi
                     FROM dbo.tuition_config config
                     WHERE config.ma_hk = 'HK2' AND config.faculty_id = course.faculty_id),
                    (SELECT TOP (1) config.gia_mot_tin_chi
                     FROM dbo.tuition_config config
                     WHERE config.ma_hk = 'HK2' AND config.faculty_id = eligible.faculty_id),
                    500000
                ), 0) AS decimal(19,0)) AS gross_fee
    ) fees
    CROSS APPLY (
        SELECT CAST(
            CASE WHEN approved_subsidy.muc_giam IS NULL THEN 0
                 WHEN approved_subsidy.muc_giam < 0 THEN 0
                 WHEN approved_subsidy.muc_giam > 100 THEN 100
                 ELSE approved_subsidy.muc_giam END AS int
        ) AS discount_percent,
        approved_subsidy.policy_code
    ) discounts;

    IF EXISTS (
        SELECT 1 FROM #EligibleStudents eligible
        WHERE (SELECT COUNT(*) FROM #ChargePlan charge_row WHERE charge_row.ma_sv = eligible.ma_sv) <> 2
    )
        THROW 51106, 'An eligible student does not have exactly two priced classes.', 1;

    INSERT INTO dbo.student_wallets (ma_sv, balance, version)
    SELECT eligible.ma_sv, 0, 0
    FROM #EligibleStudents eligible
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.student_wallets wallet WHERE wallet.ma_sv = eligible.ma_sv
    );

    CREATE TABLE #Topups (
        ma_sv nvarchar(20) NOT NULL PRIMARY KEY,
        amount decimal(19,0) NOT NULL
    );

    INSERT INTO #Topups (ma_sv, amount)
    SELECT charge_row.ma_sv,
        SUM(charge_row.net_fee) + 200 - wallet.balance
    FROM #ChargePlan charge_row
    JOIN dbo.student_wallets wallet ON wallet.ma_sv = charge_row.ma_sv
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.wallet_transactions transaction_row
        WHERE transaction_row.ma_sv = charge_row.ma_sv
          AND transaction_row.type = 'VNPAY_TOPUP'
          AND transaction_row.reference_id = CONCAT('FLOW-HK2-TOPUP-', charge_row.ma_sv)
    )
    AND NOT EXISTS (
        SELECT 1 FROM dbo.wallet_transactions prior_charge
        WHERE prior_charge.ma_sv = charge_row.ma_sv
          AND prior_charge.ma_hk = 'HK2'
          AND prior_charge.type = 'COURSE_CHARGE'
    )
    GROUP BY charge_row.ma_sv, wallet.balance
    HAVING wallet.balance < SUM(charge_row.net_fee) + 200;

    UPDATE wallet
    SET wallet.balance = wallet.balance + topup.amount
    FROM dbo.student_wallets wallet
    JOIN #Topups topup ON topup.ma_sv = wallet.ma_sv;

    INSERT INTO dbo.wallet_transactions (
        ma_sv, type, amount, ma_hk, ma_lhp, reference_id, created_at
    )
    SELECT topup.ma_sv, 'VNPAY_TOPUP', topup.amount, 'HK2', NULL,
        CONCAT('FLOW-HK2-TOPUP-', topup.ma_sv), '2026-11-24T10:00:00'
    FROM #Topups topup;

    INSERT INTO dbo.registrations (
        ma_sv, ma_lhp, ma_mh, ma_hk, ngay_dang_ky, so_tien_da_tru
    )
    SELECT charge_row.ma_sv, charge_row.ma_lhp, charge_row.ma_mh, 'HK2', '2026-11-25', charge_row.net_fee
    FROM #ChargePlan charge_row
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.registrations registration
        WHERE registration.ma_sv = charge_row.ma_sv AND registration.ma_lhp = charge_row.ma_lhp
    );

    IF EXISTS (
        SELECT 1
        FROM dbo.registrations registration
        JOIN #ChargePlan charge_row
          ON charge_row.ma_sv = registration.ma_sv AND charge_row.ma_lhp = registration.ma_lhp
        WHERE registration.so_tien_da_tru <> charge_row.net_fee
    )
        THROW 51107, 'A seeded registration has a charge that differs from its course fee.', 1;

    CREATE TABLE #NewCharges (
        registration_id bigint NOT NULL PRIMARY KEY,
        ma_sv nvarchar(20) NOT NULL,
        ma_lhp nvarchar(20) NOT NULL,
        ma_hk nvarchar(20) NOT NULL,
        amount decimal(19,0) NOT NULL
    );

    INSERT INTO #NewCharges (registration_id, ma_sv, ma_lhp, ma_hk, amount)
    SELECT registration.id, registration.ma_sv, registration.ma_lhp, 'HK2', charge_row.net_fee
    FROM dbo.registrations registration
    JOIN #ChargePlan charge_row
      ON charge_row.ma_sv = registration.ma_sv AND charge_row.ma_lhp = registration.ma_lhp
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.wallet_transactions transaction_row
        WHERE transaction_row.type = 'COURSE_CHARGE'
          AND transaction_row.reference_id = CONCAT('REG-', registration.id)
    );

    IF EXISTS (
        SELECT 1
        FROM #NewCharges charges
        JOIN dbo.student_wallets wallet ON wallet.ma_sv = charges.ma_sv
        GROUP BY charges.ma_sv, wallet.balance
        HAVING wallet.balance < SUM(charges.amount)
    )
        THROW 51108, 'Wallet balance is insufficient for the planned course charges.', 1;

    UPDATE wallet
    SET wallet.balance = wallet.balance - charges.amount
    FROM dbo.student_wallets wallet
    JOIN (
        SELECT ma_sv, SUM(amount) AS amount
        FROM #NewCharges
        GROUP BY ma_sv
    ) charges ON charges.ma_sv = wallet.ma_sv;

    INSERT INTO dbo.wallet_transactions (
        ma_sv, type, amount, ma_hk, ma_lhp, reference_id, created_at
    )
    SELECT charges.ma_sv, 'COURSE_CHARGE', charges.amount, charges.ma_hk,
        charges.ma_lhp, CONCAT('REG-', charges.registration_id), '2026-11-25T10:00:00'
    FROM #NewCharges charges;

    ;WITH StudentTotals AS (
        SELECT charge_row.ma_sv,
            SUM(charge_row.credits) AS total_credits,
            SUM(charge_row.gross_fee) AS gross_fee,
            SUM(charge_row.gross_fee - charge_row.net_fee) AS discount,
            SUM(charge_row.net_fee) AS amount_due,
            SUM(charge_row.net_fee) AS wallet_paid,
            MAX(COALESCE(charge_row.policy_code, N'')) AS policy_code
        FROM #ChargePlan charge_row
        GROUP BY charge_row.ma_sv
    )
    INSERT INTO dbo.tuitions (
        masv, mahk, so_tin_chi, hoc_phi_mottc, tong_hoc_phi, giam_tru,
        so_tien_phai_dong, so_tien_da_dong, so_tien_da_dong_trong_vi,
        so_du, dien_chinh_sach, trang_thai, han_dong, thoi_gian_cap_nhat, ghi_chu
    )
    SELECT totals.ma_sv, 'HK2', totals.total_credits, 650000, totals.gross_fee,
        totals.discount, totals.amount_due, totals.amount_due, totals.wallet_paid,
        totals.wallet_paid - totals.amount_due, NULLIF(totals.policy_code, N''), 'paid',
        '2026-12-27', GETDATE(), N'Đã thanh toán qua ví khi đăng ký học phần.'
    FROM StudentTotals totals
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.tuitions tuition
        WHERE tuition.masv = totals.ma_sv AND tuition.mahk = 'HK2'
    );

    COMMIT TRANSACTION;

    SELECT
        (SELECT COUNT(*) FROM dbo.students WHERE khoa_hoc = 2024) AS cohort_students,
        (SELECT COUNT(*) FROM dbo.class_sections WHERE mahk = 'HK2') AS closed_term_sections,
        (SELECT COUNT(*) FROM dbo.registrations WHERE ma_hk = 'HK2') AS closed_term_registrations,
        (SELECT COUNT(*) FROM dbo.wallet_transactions WHERE ma_hk = 'HK2' AND type = 'COURSE_CHARGE') AS course_charge_transactions,
        (SELECT COUNT(*) FROM dbo.tuitions WHERE mahk = 'HK2' AND trang_thai = 'paid') AS paid_tuition_rows,
        (SELECT COUNT(*) FROM dbo.class_sections WHERE mahk = 'HK104') AS open_term_sections;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
