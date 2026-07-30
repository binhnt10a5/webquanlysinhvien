package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.Room;
import com.edusms.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/rooms")
public class RoomController {
    private final RoomRepository roomRepo;
    private final ClassSectionRepository classSectionRepo;

    public RoomController(RoomRepository roomRepo, ClassSectionRepository cs) { 
        this.roomRepo = roomRepo; this.classSectionRepo = cs;
    }

    @GetMapping
    public ResponseEntity<?> list(@RequestParam(required=false) String loaiPhong,
                                   @RequestParam(required=false) Boolean trangThai) {
        if (loaiPhong != null && !loaiPhong.isBlank())
            return ResponseEntity.ok(ApiResponse.ok(roomRepo.findByLoaiPhong(loaiPhong)));
        if (trangThai != null)
            return ResponseEntity.ok(ApiResponse.ok(roomRepo.findByTrangThai(trangThai)));
        return ResponseEntity.ok(ApiResponse.ok(roomRepo.findAll()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable Long id) {
        return roomRepo.findById(id)
            .map(r -> ResponseEntity.ok(ApiResponse.ok(r)))
            .orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy phòng")));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Room body) {
        if (roomRepo.existsByMaPhong(body.getMaPhong()))
            return ResponseEntity.status(400).body(ApiResponse.error("Mã phòng đã tồn tại"));
        return ResponseEntity.ok(ApiResponse.ok("Tạo phòng thành công", roomRepo.save(body)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Room body) {
        return roomRepo.findById(id).map(r -> {
            if (body.getTenPhong() != null) r.setTenPhong(body.getTenPhong());
            if (body.getLoaiPhong() != null) r.setLoaiPhong(body.getLoaiPhong());
            if (body.getSucChua() != null) r.setSucChua(body.getSucChua());
            if (body.getToa() != null) r.setToa(body.getToa());
            if (body.getTang() != null) r.setTang(body.getTang());
            if (body.getTrangThai() != null) r.setTrangThai(body.getTrangThai());
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", roomRepo.save(r)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy phòng")));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!roomRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy phòng"));

        roomRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa phòng thành công", null));
    }
}
