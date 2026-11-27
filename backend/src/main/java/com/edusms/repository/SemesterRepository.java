package com.edusms.repository;
import com.edusms.entity.Semester;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface SemesterRepository extends JpaRepository<Semester, Long> {
    Optional<Semester> findByCurrentTrue();
    Optional<Semester> findByCode(String code);
    List<Semester> findAllByCurrentTrue();
    boolean existsByCode(String code);
    List<Semester> findByKhoaHoc(Integer khoaHoc);
    List<Semester> findByKhoaHocAndCurrentTrue(Integer khoaHoc);
    @Query("select s from Semester s where (s.registrationLocked = false or s.registrationLocked is null) and s.registrationEnd is not null")
    List<Semester> findUnlockedWithDeadline();

    @Modifying
    @Query("update Semester s set s.registrationLocked = true where s.id = :id and s.registrationEnd = :deadline and (s.registrationLocked = false or s.registrationLocked is null)")
    int lockIfDeadlineUnchanged(@Param("id") Long id, @Param("deadline") String deadline);
}
