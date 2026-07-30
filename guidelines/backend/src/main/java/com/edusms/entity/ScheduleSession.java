package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "schedule_sessions")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ScheduleSession {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String maLHP;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String course;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String courseCode;
    @Column(length = 100, columnDefinition = "NVARCHAR(100)") private String classGroup;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String dayOfWeek;
    private Integer dayIndex;
    @Column(length = 30, columnDefinition = "NVARCHAR(30)")  private String period;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String room;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String teacher;
    @Column(length = 50, columnDefinition = "NVARCHAR(50)")  private String weeks;
    @Column(length = 10, columnDefinition = "NVARCHAR(10)")  private String startTime;
    @Column(length = 10, columnDefinition = "NVARCHAR(10)")  private String endTime;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String semester;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String teacherId;
}
