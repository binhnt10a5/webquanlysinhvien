package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.Course;
import com.edusms.repository.*;
import com.edusms.service.TuitionService;
import org.springframework.data.domain.*;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/courses")
public class CourseController {
    private final CourseRepository courseRepo;
    private final ClassSectionRepository classSectionRepo;
    private final TuitionService tuitionService;

    public CourseController(CourseRepository c, ClassSectionRepository cs, TuitionService tuitionService) {
        courseRepo=c;
        classSectionRepo=cs;
        this.tuitionService=tuitionService;
    }

    @GetMapping
    public ResponseEntity<?> list(@RequestParam(required=false) String search,
                                   @RequestParam(required=false) Long facultyId,
                                   @RequestParam(defaultValue="0") int page,
                                   @RequestParam(defaultValue="200") int size) {
        if (facultyId != null) {
            return ResponseEntity.ok(ApiResponse.ok(Map.of("content", courseRepo.findByFaculty_Id(facultyId))));
        }
        String s = (search != null && search.isBlank()) ? null : search;
        Page<Course> result = courseRepo.search(s, PageRequest.of(page, size, Sort.by("maMH")));
        Map<String,Object> data = new HashMap<>();
        data.put("content", result.getContent()); data.put("totalElements", result.getTotalElements());
        data.put("totalPages", result.getTotalPages()); data.put("page", page);
        return ResponseEntity.ok(ApiResponse.ok(data));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable String id) {
        return courseRepo.findById(id).map(c -> ResponseEntity.ok(ApiResponse.ok(c)))
            .orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy học phần")));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Course course) {
        if (courseRepo.existsById(course.getMaMH()))
            return ResponseEntity.status(409).body(ApiResponse.error("Mã học phần đã tồn tại"));
        return ResponseEntity.ok(ApiResponse.ok("Tạo học phần thành công", courseRepo.save(course)));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> update(@PathVariable String id, @RequestBody Course body) {
        return courseRepo.findById(id).map(c -> {
            if (body.getTenMH() != null) c.setTenMH(body.getTenMH());
            if (body.getSoTinChi() != null) c.setSoTinChi(body.getSoTinChi());
            if (body.getSoTiet() != null) c.setSoTiet(body.getSoTiet());
            if (body.getFaculty() != null) c.setFaculty(body.getFaculty());
            if (body.getHocPhanTienQuyet() != null) c.setHocPhanTienQuyet(body.getHocPhanTienQuyet());
            if (body.getLoaiMon() != null) c.setLoaiMon(body.getLoaiMon());
            if (body.getHocPhi() != null) c.setHocPhi(body.getHocPhi());
            if (body.getPhiThucHanh() != null) c.setPhiThucHanh(body.getPhiThucHanh());
            Course saved = courseRepo.save(c);
            courseRepo.flush();
            tuitionService.synchronizeCourse(id);
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", saved));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy học phần")));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable String id) {
        if (!courseRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy học phần"));

        // Kiểm tra lớp học phần tham chiếu đến môn học này
        List<com.edusms.entity.ClassSection> sections = classSectionRepo.findByMaMH(id);
        if (!sections.isEmpty()) {
            return ResponseEntity.status(409).body(ApiResponse.error(
                String.format("Không thể xóa môn học vì có %d lớp học phần đang tham chiếu. Vui lòng xóa các lớp học phần trước.", 
                    sections.size())
            ));
        }

        courseRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa môn học thành công", null));
    }
}
