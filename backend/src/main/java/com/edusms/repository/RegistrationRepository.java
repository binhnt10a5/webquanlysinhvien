package com.edusms.repository;
import com.edusms.entity.Registration;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface RegistrationRepository extends JpaRepository<Registration, Long> {
    List<Registration> findByMaSV(String maSV);
    List<Registration> findByMaLHP(String maLHP);
    List<Registration> findByMaSVAndMaHK(String maSV, String maHK);
    Optional<Registration> findByMaSVAndMaLHP(String maSV, String maLHP);
    boolean existsByMaSVAndMaLHP(String maSV, String maLHP);
    long countByMaLHP(String maLHP);
    void deleteByMaSV(String maSV);
    void deleteByMaLHP(String maLHP);
}
