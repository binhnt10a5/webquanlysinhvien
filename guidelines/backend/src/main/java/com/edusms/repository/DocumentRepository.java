package com.edusms.repository;
import com.edusms.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DocumentRepository extends JpaRepository<Document, Long> {
    List<Document> findByMaLHPAndVisibleTrue(String maLHP);
    List<Document> findByMaLHP(String maLHP);
    List<Document> findByUploadedBy(String uploadedBy);
}
