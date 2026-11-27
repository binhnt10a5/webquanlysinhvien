package com.edusms.service;
import com.edusms.entity.Semester;
import java.util.*;
public final class CurrentSemesterRules {
    private CurrentSemesterRules() {}
    public static boolean active(Semester s) { return s != null && Boolean.TRUE.equals(s.getCurrent()) && !Set.of("closed","completed","finished").contains(Objects.toString(s.getStatus(), "").toLowerCase(Locale.ROOT)); }
    public static Set<String> codes(List<Semester> semesters) { Set<String> out=new HashSet<>(); semesters.stream().filter(CurrentSemesterRules::active).map(Semester::getCode).filter(Objects::nonNull).forEach(out::add); return out; }
}
