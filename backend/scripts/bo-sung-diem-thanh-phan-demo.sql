-- SQL Server 2019+, chỉ dùng cho CSDL thử nghiệm. Không phải phục hồi điểm thật.
-- Xem trước: @APPLY=0. Sau khi sao lưu, đổi thành 1 để ghi.
USE [edusms];
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
DECLARE @APPLY bit = 0;
DECLARE @today date = CONVERT(date, SYSDATETIMEOFFSET() AT TIME ZONE 'SE Asia Standard Time');
IF DB_NAME() <> N'edusms' THROW 51000, N'Sai cơ sở dữ liệu.', 1;
IF COL_LENGTH('dbo.grades','diem_chuyen_can') IS NULL OR COL_LENGTH('dbo.grades','diem_kiem_tra') IS NULL
    THROW 51001, N'Cần chạy backend bản quản lý điểm trước để tạo cột điểm thành phần.', 1;
DROP TABLE IF EXISTS #Generated;
DROP TABLE IF EXISTS #Candidates;
BEGIN TRY
    BEGIN TRAN;
    -- Chỉ các điểm lịch sử đã có ĐQT, ĐThi, ĐTK và chưa có bất kỳ điểm thành phần nào.
    -- Không điền các học phần hiện hành hoặc các dòng đã nhập một phần điểm.
    SELECT g.id, g.ma_sv, g.ma_lhp, c.tenmh, c.so_tin_chi AS tc,
           g.diemqt AS old_qt, g.diem_thi AS old_thi, g.diem_tong_ket AS old_tk,
           CONVERT(int, ROUND(g.diemqt*10,0)) AS q
    INTO #Candidates
    FROM dbo.grades g WITH (UPDLOCK,HOLDLOCK)
    JOIN dbo.class_sections l ON l.malhp=g.ma_lhp
    JOIN dbo.courses c ON c.mamh=l.mamh
    JOIN dbo.semesters s ON s.code=l.mahk
    WHERE ISNULL(s.is_current,0)=0
      AND (LOWER(s.status) IN ('completed','closed','finished') OR TRY_CONVERT(date,s.end_date,23)<@today)
      AND g.diem_chuyen_can IS NULL AND (g.diem_kiem_tra IS NULL OR LTRIM(RTRIM(g.diem_kiem_tra))='')
      AND g.diemqt BETWEEN 0 AND 10 AND g.diem_thi BETWEEN 0 AND 10 AND g.diem_tong_ket BETWEEN 0 AND 10
      AND ABS(g.diemqt - ROUND(g.diemqt,1)) < 0.000001
      AND c.so_tin_chi BETWEEN 1 AND 100;
    -- Điểm theo đơn vị 0.1: CC=q+4d, trung bình KT=q-d.
    -- 20%*(q+4d)+80%*(q-d)=q. Các cặp KT thay đổi +/- 0.3 để có độ đa dạng,
    -- nhưng tổng không đổi; sát biên 0 hoặc 10 thì giảm biên độ tự động.
    ;WITH Digits(n) AS (SELECT n FROM (VALUES(0),(1),(2),(3),(4),(5),(6),(7),(8),(9)) x(n)),
    Numbers(n) AS (SELECT 1+a.n+10*b.n FROM Digits a CROSS JOIN Digits b),
    Base AS (
        SELECT *, CASE WHEN q BETWEEN 4 AND 96 THEN CASE WHEN id%2=0 THEN 1 ELSE -1 END ELSE 0 END AS d
        FROM #Candidates
    ), Components AS (
        SELECT b.id,b.tc,b.q,b.q+4*b.d AS cc,b.q-b.d AS kt_base,n.n,
            CASE WHEN n.n <= b.tc-(b.tc%2) AND b.q-b.d BETWEEN 3 AND 97
                 THEN CASE WHEN n.n%2=1 THEN 3 ELSE -3 END ELSE 0 END AS delta
        FROM Base b CROSS JOIN Numbers n WHERE n.n<=b.tc
    )
    SELECT id, MAX(tc) AS tc, MAX(q) AS q,
           CAST(MAX(cc)/10.0 AS decimal(4,1)) AS cc,
           STRING_AGG(CONVERT(nvarchar(max),CAST((kt_base+delta)/10.0 AS decimal(4,1))),N',') WITHIN GROUP (ORDER BY n) AS kt,
           CAST((MAX(cc)*0.2 + AVG(CAST(kt_base+delta AS decimal(12,4)))*0.8)/10.0 AS decimal(4,1)) AS check_qt,
           COUNT(*) AS test_count
    INTO #Generated FROM Components GROUP BY id;
    IF EXISTS (SELECT 1 FROM #Generated WHERE test_count<>tc OR ABS(check_qt-q/10.0)>0.000001 OR cc<0 OR cc>10)
        THROW 51002, N'Kiểm tra công thức điểm không đạt. Không ghi dữ liệu.', 1;
    SELECT COUNT(*) AS so_ban_ghi_du_kien FROM #Generated;
    SELECT TOP (100) c.ma_sv,c.ma_lhp,c.tenmh,c.tc,g.cc AS chuyen_can_mau,g.kt AS kiem_tra_mau,
           c.old_qt AS diem_qua_trinh_giu_nguyen,c.old_thi AS diem_thi_giu_nguyen,c.old_tk AS diem_tong_ket_giu_nguyen
    FROM #Generated g JOIN #Candidates c ON c.id=g.id ORDER BY c.ma_sv,c.ma_lhp;
    IF @APPLY=1
    BEGIN
        UPDATE dst SET diem_chuyen_can=src.cc, diem_kiem_tra=src.kt
        FROM dbo.grades dst JOIN #Generated src ON dst.id=src.id;
        DECLARE @changed int=@@ROWCOUNT;
        IF EXISTS (SELECT 1 FROM dbo.grades g JOIN #Candidates c ON c.id=g.id WHERE g.diemqt<>c.old_qt OR g.diem_thi<>c.old_thi OR g.diem_tong_ket<>c.old_tk)
           THROW 51003, N'Điểm gốc bị thay đổi, hủy cập nhật.',1;
        COMMIT;
        SELECT @changed AS so_dong_da_bo_sung, N'Đã bổ sung điểm thành phần GIẢ LẬP; giữ nguyên điểm gốc.' AS ket_qua;
    END
    ELSE
    BEGIN
        ROLLBACK;
        SELECT N'CHỈ XEM TRƯỚC - chưa ghi dữ liệu. Đổi @APPLY = 1 sau khi sao lưu và xác nhận dữ liệu thử nghiệm.' AS ket_qua;
    END;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
