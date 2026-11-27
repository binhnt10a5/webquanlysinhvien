package com.edusms.service;

import com.edusms.entity.*;
import com.edusms.repository.*;
import java.lang.reflect.Proxy;
import java.util.*;
import java.util.function.BiFunction;

/** Standalone check without a database; run its main method with the project classpath. */
public class CurrentLearningSmokeCheck {
    @SuppressWarnings("unchecked")
    static <T> T repo(Class<T> type, BiFunction<String,Object[],Object> handler) {
        return (T) Proxy.newProxyInstance(type.getClassLoader(), new Class<?>[]{type},
                (p,m,a) -> handler.apply(m.getName(), a));
    }
    static void check(boolean value, String label) {
        if (!value) throw new AssertionError(label);
        System.out.println("PASS: " + label);
    }
    public static void main(String[] args) {
        var own = Semester.builder().code("HK22").khoaHoc(2022).current(true).build();
        var other = Semester.builder().code("HK23").khoaHoc(2023).current(true).build();
        var global = Semester.builder().code("GLOBAL").current(true).build();
        var old = Semester.builder().code("OLD").khoaHoc(2022).current(false).build();
        var terms = new ArrayList<>(List.of(other, global, old, own));
        check(CurrentLearningService.applicableSemesters(terms, 2022).equals(List.of(own)), "correct cohort despite another cohort first");
        check(CurrentLearningService.applicableSemesters(terms, 2024).equals(List.of(global)), "shared semester fallback");
        check(CurrentLearningService.applicableSemesters(List.of(other,old),2022).isEmpty(), "never borrow another cohort");
        var dup = Semester.builder().code("DUP").khoaHoc(2022).current(true).build();
        check(CurrentLearningService.applicableSemesters(List.of(own,dup),2022).size()==2, "ambiguous config identified");
        var regs = new ArrayList<>(List.of(Registration.builder().maLHP("NOW").maHK("OLD").build(), Registration.builder().maLHP("PREV").maHK("HK22").build(), Registration.builder().maLHP("RETAKE").build()));
        var classes = List.of(ClassSection.builder().maLHP("NOW").maMH("A").maHK("HK22").build(),ClassSection.builder().maLHP("PREV").maMH("B").maHK("OLD").build(),ClassSection.builder().maLHP("RETAKE").maMH("C").maHK("HK22").isRetake(true).build(),ClassSection.builder().maLHP("UNREGISTERED").maMH("D").maHK("HK22").build());
        var service = new CurrentLearningService(
            repo(StudentRepository.class,(m,a)->Optional.of(Student.builder().maSV("SV").khoaHoc(2022).build())),
            repo(SemesterRepository.class,(m,a)->terms),
            repo(RegistrationRepository.class,(m,a)->regs),
            repo(ClassSectionRepository.class,(m,a)->classes.stream().filter(c->((List<?>)a[0]).contains(c.getMaLHP())).toList()),
            repo(CourseRepository.class,(m,a)->Optional.of(Course.builder().maMH((String)a[0]).tenMH("Course "+a[0]).build())));
        var data=service.currentFor("SV");
        check(data.classes().stream().map(CurrentLearningService.LearningClass::maLHP).toList().equals(List.of("NOW","RETAKE")), "only registered current sections, including retake, using section semester");
        check(data.classes().get(0).tenMH().equals("Course A"), "course name resolved");
        check(service.canSubmit("SV","RETAKE") && !service.canSubmit("SV","PREV") && !service.canSubmit("SV","UNREGISTERED"), "submission allowed only in registered current sections");
        regs.remove(0);
        check(!service.canSubmit("SV","NOW"), "cancelled registration excluded");
        terms.add(dup);
        check(service.currentFor("SV").classes().isEmpty() && service.currentFor("SV").warning()!=null, "ambiguous term returns warning instead of incorrect classes");
    }
}
