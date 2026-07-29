package com.edusms.repository;
import com.edusms.entity.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RoomRepository extends JpaRepository<Room, Long> {
    Optional<Room> findByMaPhong(String maPhong);
    boolean existsByMaPhong(String maPhong);
    List<Room> findByLoaiPhong(String loaiPhong);
    List<Room> findByTrangThai(Boolean trangThai);
}
