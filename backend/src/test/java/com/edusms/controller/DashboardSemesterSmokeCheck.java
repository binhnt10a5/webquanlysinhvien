package com.edusms.controller;

import com.edusms.entity.Semester;
import com.edusms.entity.Tuition;
import java.math.BigDecimal;
import java.util.List;

public class DashboardSemesterSmokeCheck {
    static Semester sem(String code, Integer cohort, boolean current) {
        return Semester.builder().code(code).khoaHoc(cohort).current(current).build();
    }
    static void check(boolean ok, String label) {
        if (!ok) throw new AssertionError(label);
        System.out.println("PASS " + label);
    }
    public static void main(String[] args) {
        Semester a = sem("D22HK1", 2022, true), b = sem("D23HK1", 2023, true);
        Semester shared = sem("HK1", null, true), old = sem("D22HK0", 2022, false);
        check(DashboardController.applicableCurrentSemesters(List.of(a,b,shared,old),2022).equals(List.of(a)), "cohort 2022");
        check(DashboardController.applicableCurrentSemesters(List.of(a,b,shared,old),2023).equals(List.of(b)), "cohort 2023");
        check(DashboardController.applicableCurrentSemesters(List.of(a,b,shared),2024).equals(List.of(shared)), "shared semester fallback");
        check(DashboardController.applicableCurrentSemesters(List.of(a,b),2024).isEmpty(), "no unrelated semester");
        check(DashboardController.applicableCurrentSemesters(List.of(a,b,shared),null).equals(List.of(shared)), "unknown cohort shared only");
        check(DashboardController.applicableCurrentSemesters(List.of(a,sem("D22HK2",2022,true)),2022).size()==2, "ambiguous same-cohort semester surfaced");
        check(DashboardController.applicableCurrentSemesters(List.of(old),2022).isEmpty(), "ignore old semester");
        check(DashboardController.remainingDebt(Tuition.builder().soTienPhaiDong(new BigDecimal("4044000")).soTienDaDong(new BigDecimal("3522000")).build()).compareTo(new BigDecimal("522000"))==0,"debt");
        check(DashboardController.remainingDebt(Tuition.builder().soTienPhaiDong(new BigDecimal("100")).soTienDaDong(new BigDecimal("120")).build()).signum()==0,"no negative debt");
    }
}
