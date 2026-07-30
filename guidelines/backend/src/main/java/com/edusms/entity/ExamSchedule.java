package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "exam_schedules")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ExamSchedule {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String maLHP;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String course;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String courseCode;
    @Column(length = 100, columnDefinition = "NVARCHAR(100)") private String classGroup;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String date;
    @Column(length = 10, columnDefinition = "NVARCHAR(10)")  private String time;
    @Column(length = 10, columnDefinition = "NVARCHAR(10)")  private String endTime;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String room;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String duration;
    @Column(length = 50, columnDefinition = "NVARCHAR(50)")  private String type;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String supervisor;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String semester;
}
