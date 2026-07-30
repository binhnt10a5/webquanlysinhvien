package com.edusms.repository;
import com.edusms.entity.Submission;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    List<Submission> findByAssignmentId(Long assignmentId);
    Optional<Submission> findByAssignmentIdAndMaSV(Long assignmentId, String maSV);
    List<Submission> findByMaSV(String maSV);
}
