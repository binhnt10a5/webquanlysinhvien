package com.edusms.service;
import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.service.*;
import java.lang.reflect.*;
import java.util.*;
import java.util.function.*;
class ScheduleNotificationServiceTest {
 static <T>T repo(Class<T> type, BiFunction<String,Object[],Object> fn) { return type.cast(Proxy.newProxyInstance(type.getClassLoader(), new Class[]{type}, (p,m,a)->fn.apply(m.getName(),a))); }
 static void check(boolean ok,String msg){if(!ok) throw new AssertionError(msg); System.out.println("PASS: "+msg);}
 @org.junit.jupiter.api.Test
 void targetedNotifications(){
  Faculty f=Faculty.builder().id(1L).headTeacherId("HEAD1").build();
  ClassSection c=ClassSection.builder().maLHP("L1").maHK("HK1").maMH("C1").maGV("GV1").facultyId(1).thu("2").tietHoc("1-3").phongHoc("A101").build();
  Teacher t=Teacher.builder().maGV("GV1").hoTen("Giảng viên 1").faculty(f).build();
  Teacher u=Teacher.builder().maGV("GV2").hoTen("Giảng viên 2").faculty(f).build();
  Teacher v=Teacher.builder().maGV("GV3").hoTen("Giảng viên 3").faculty(f).build();
  Map<String,Teacher> ts=Map.of("GV1",t,"GV2",u,"GV3",v);
  List<Notification> notices=new ArrayList<>();
  var service=new ScheduleNotificationService(repo(ClassSectionRepository.class,(m,a)->Optional.ofNullable("L1".equals(a[0])?c:null)),
    repo(RegistrationRepository.class,(m,a)->List.of(Registration.builder().maSV("SV1").maHK("HK1").build(),Registration.builder().maSV("SV1").maHK("HK1").build(),Registration.builder().maSV("SV2").maHK("HK1").build(),Registration.builder().maSV("OTHER").maHK("HK2").build())),
    repo(CourseRepository.class,(m,a)->Optional.of(Course.builder().maMH("C1").tenMH("Java").faculty(f).build())),
    repo(TeacherRepository.class,(m,a)->m.equals("findAll")?List.of(t,u,v):Optional.ofNullable(ts.get(a[0]))),
    repo(FacultyRepository.class,(m,a)->Optional.of(f)),repo(SemesterRepository.class,(m,a)->Optional.of(Semester.builder().code("HK1").name("Học kỳ 1").academicYear("2026-2027").build())),
    repo(NotificationRepository.class,(m,a)->{ for(Object n:(Iterable<?>)a[0]) notices.add((Notification)n); return a[0]; }));
  var old=service.capture(c); c.setPhongHoc("B302"); var updated=service.capture(c); service.publish(old,updated);
  check(notices.size()==4,"room change: one per two students, teacher and head");
  check(notices.stream().noneMatch(n->n.getTargetUserId().equals("OTHER")),"no other semester");
  check(notices.stream().allMatch(n->n.getContent().contains("A101")&&n.getContent().contains("B302")&&n.getContent().contains("2026-2027")&&!n.getRead()),"old/new room and semester, unread");
  notices.clear(); service.publish(updated,updated); check(notices.isEmpty(),"unchanged save creates no notices");
  c.setMaGV("GV2"); service.publish(updated,service.capture(c)); check(notices.size()==5,"old and new teacher both notified");
  check(notices.stream().anyMatch(n->n.getTargetUserId().equals("GV1")&&n.getContent().contains("không còn")),"former teacher not assigned new schedule");
  notices.clear(); ExamSchedule e=ExamSchedule.builder().maLHP("L1").semester("HK1").date("2026-12-15").room("A101").supervisor("GV2").build();
  var ex=service.capture(e); service.publish(null,ex); check(notices.size()==4,"teacher also supervisor: deduplicated");
  notices.clear(); e.setSupervisor("Giảng viên 3"); service.publish(ex,service.capture(e)); check(notices.size()==5&&notices.stream().anyMatch(n->n.getTargetUserId().equals("GV3")),"legacy unique supervisor name resolved");
  notices.clear(); service.publish(service.capture(e),null); check(notices.size()==5&&notices.stream().allMatch(n->n.getTitle().equals("Hủy lịch thi")),"exam cancellation targeted");
 }
}
