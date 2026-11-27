package com.edusms.service;
import java.math.*;
import java.util.*;
public final class GradeRules {
    private GradeRules() {}
    public static int tests(Integer credits) { if (credits == null || credits < 1 || credits > 100) throw new IllegalArgumentException("Môn học chưa có số tín chỉ hợp lệ"); return credits; }
    public static Double score(Double value) { if (value != null && (!Double.isFinite(value) || value < 0 || value > 10)) throw new IllegalArgumentException("Điểm phải nằm trong khoảng 0–10"); return value; }
    private static double round(double value) { return BigDecimal.valueOf(value).setScale(1,RoundingMode.HALF_UP).doubleValue(); }
    public static Double process(Double attendance, List<Double> tests, int count) {
        score(attendance);
        if (tests == null || tests.size() != count) throw new IllegalArgumentException("Số điểm kiểm tra phải bằng số tín chỉ");
        tests.forEach(GradeRules::score);
        if (attendance == null || tests.stream().anyMatch(Objects::isNull)) return null;
        BigDecimal sum=tests.stream().map(BigDecimal::valueOf).reduce(BigDecimal.ZERO,BigDecimal::add);
        return BigDecimal.valueOf(attendance).multiply(new BigDecimal("0.2")).multiply(BigDecimal.valueOf(count)).add(sum.multiply(new BigDecimal("0.8"))).divide(BigDecimal.valueOf(count),1,RoundingMode.HALF_UP).doubleValue();
    }
    public static Double finalScore(Double process, Double exam) { score(process); score(exam); return process == null || exam == null ? null : BigDecimal.valueOf(process).add(BigDecimal.valueOf(exam)).divide(BigDecimal.valueOf(2),1,RoundingMode.HALF_UP).doubleValue(); }
    public static String letter(Double d) { if(d==null)return null; if(d>=8)return "A"; if(d>=7)return "B+"; if(d>=6.5)return "B"; if(d>=5.5)return "C+"; if(d>=5)return "C"; if(d>=3.5)return "D"; return "F"; }
}
