package com.edusms.service;
import com.edusms.controller.GradeController;
import com.edusms.entity.*;
import com.edusms.repository.*;
import java.lang.reflect.*;
import java.util.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
public class GradeWorkflowSmokeCheck {
    static int checks=0;
    static void check(boolean ok,String label){if(!ok)throw new AssertionError(label);checks++;System.out.println("PASS: "+label);}
    @SuppressWarnings("unchecked") static <T>T repo(Class<T> type,InvocationHandler f){return (T)Proxy.newProxyInstance(type.getClassLoader(),new Class<?>[]{type},f);}
    static void as(String role,String ref){var a=new UsernamePasswordAuthenticationToken(ref,null,List.of(new SimpleGrantedAuthority("ROLE_"+role)));a.setDetails(ref);SecurityContextHolder.getContext().setAuthentication(a);}
    public static void main(String[] args){
        check(GradeRules.process(9.0,List.of(7.0,8.0,9.0),3)==8.2,"3 credits: process 8.2");
        check(GradeRules.process(8.0,List.of(6.0,7.0,8.0,9.0),4)==7.6,"4 credits: process 7.6");
        check(GradeRules.process(0.0,Arrays.asList(0.0,0.0,0.0),3)==0.0,"Zero is a real score");
        check(GradeRules.process(8.0,Arrays.asList(7.0,null,9.0),3)==null,"Incomplete process stays null");
        check(GradeRules.finalScore(8.2,7.0)==7.6,"Final 50/50");
        check(GradeRules.finalScore(8.2,null)==null,"No final without exam");
        try{GradeRules.process(8.0,List.of(8.0,9.0),3);throw new AssertionError("Wrong count accepted");}catch(IllegalArgumentException ex){check(true,"Reject wrong test count");}
        try{GradeRules.score(11.0);throw new AssertionError("Invalid score accepted");}catch(IllegalArgumentException ex){check(true,"Reject invalid score");}
        var semester=Semester.builder().code("HK1").current(true).status("ongoing").build();
        var other=Semester.builder().code("HK2").current(true).status("grading").build();
        var closed=Semester.builder().code("OLD").current(true).status("closed").build();
        check(CurrentSemesterRules.codes(List.of(semester,other,closed)).equals(Set.of("HK1","HK2")),"Multiple current cohorts, closed excluded");
        var section=ClassSection.builder().maLHP("L1").maMH("C1").maGV("T1").maHK("HK1").gradesLocked(false).build();
        var course=Course.builder().maMH("C1").soTinChi(3).build();
        var registration=Registration.builder().maSV("S1").maLHP("L1").build();
        Map<String,Grade> stored=new HashMap<>();
        var gr=repo(GradeRepository.class,(p,m,a)->switch(m.getName()){case "findByMaSVAndMaLHP"->Optional.ofNullable(stored.get(a[0]));case "findByMaLHP","findByMaSV"->new ArrayList<>(stored.values());case "save"->{Grade g=(Grade)a[0];stored.put(g.getMaSV(),g);yield g;}default->throw new UnsupportedOperationException(m.getName());});
        var cs=repo(ClassSectionRepository.class,(p,m,a)->switch(m.getName()){case "findById","findForGradeUpdate"->Optional.of(section);case "save"->section;default->throw new UnsupportedOperationException(m.getName());});
        var reg=repo(RegistrationRepository.class,(p,m,a)->switch(m.getName()){case "existsByMaSVAndMaLHP"->"S1".equals(a[0]);case "findByMaLHP"->List.of(registration);default->throw new UnsupportedOperationException(m.getName());});
        var co=repo(CourseRepository.class,(p,m,a)->Optional.of(course));
        var se=repo(SemesterRepository.class,(p,m,a)->Optional.of(semester));
        var te=repo(TeacherRepository.class,(p,m,a)->Optional.empty());
        var ctl=new GradeController(gr,cs,reg,co,se,te);
        var pb=new GradeController.ProcessBatch("L1",List.of(new GradeController.ProcessRow("S1",9.0,List.of(7.0,8.0,9.0))));
        var eb=new GradeController.ExamBatch("L1",List.of(new GradeController.ExamRow("S1",7.0)));
        as("TEACHER","T2");check(ctl.process(pb).getStatusCode().value()==403,"Other teacher denied");
        as("TEACHER","T1");check(ctl.exam(eb).getStatusCode().value()==403,"Teacher cannot enter exam");
        var partial=new GradeController.ProcessBatch("L1",List.of(new GradeController.ProcessRow("S1",9.0,Arrays.asList(7.0,null,9.0))));
        check(ctl.process(partial).getStatusCode().is2xxSuccessful()&&stored.get("S1").getDiemQT()==null&&stored.get("S1").getDiemKiemTra().get(1)==null,"Partial components saved without final");
        check(ctl.lock("L1").getStatusCode().value()==400,"Incomplete process cannot be locked");
        check(ctl.process(pb).getStatusCode().is2xxSuccessful()&&stored.get("S1").getDiemQT()==8.2&&stored.get("S1").getDiemTongKet()==null,"Teacher saves process, no final yet");
        check(stored.get("S1").getDiemKiemTra().equals(List.of(7.0,8.0,9.0)),"Persisted test values round trip");
        check(ctl.lock("L1").getStatusCode().is2xxSuccessful(),"Lock complete process");
        check(ctl.process(pb).getStatusCode().value()==400,"Locked process cannot be changed");
        as("TRAINING","DT");check(ctl.process(pb).getStatusCode().value()==403,"Training cannot enter process");
        check(ctl.exam(eb).getStatusCode().is2xxSuccessful()&&stored.get("S1").getDiemTongKet()==7.6,"Training exam allowed after process lock");
        check(stored.get("S1").getDiemChuyenCan()==9.0&&stored.get("S1").getDiemKiemTra().equals(List.of(7.0,8.0,9.0)),"Exam write preserves process components");
        as("STUDENT","S1");check(ctl.getMy().getStatusCode().is2xxSuccessful(),"Student sees own grade");
        try { var mapper=new com.fasterxml.jackson.databind.ObjectMapper();String json=mapper.writeValueAsString(stored.get("S1"));check(json.contains("\"diemKiemTra\":[7.0,8.0,9.0]")&&!json.contains("diemKiemTraRaw"),"JSON exposes scores but not internal storage"); } catch(Exception ex){throw new RuntimeException(ex);}
        check(ctl.getByStudent("S2").getStatusCode().value()==403,"Student cannot see another student's grade");
        check(ctl.exam(eb).getStatusCode().value()==403,"Student cannot write exam");
        check(ctl.oldSave().getStatusCode().value()==400,"Old unscoped write disabled");
        as("TRAINING","DT");semester.setStatus("closed");check(ctl.exam(eb).getStatusCode().value()==400,"Closed semester cannot be changed");
        SecurityContextHolder.clearContext();System.out.println("TOTAL: "+checks+" passed");
    }
}
