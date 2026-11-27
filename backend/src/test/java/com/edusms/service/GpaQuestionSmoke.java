package com.edusms.service;
import java.util.*;
import com.fasterxml.jackson.databind.ObjectMapper;
public class GpaQuestionSmoke {
    static int count=0;
    static void check(boolean ok,String name){if(!ok)throw new AssertionError(name);count++;System.out.println("PASS "+name);}
    public static void main(String[] args)throws Exception{
        String original="if tôi học thêm 1 môn 3 tín tôi đạt 4.0 thì gpa của tôi là bn";
        var in=GpaQuestion.parse(original);
        check(GpaQuestion.kind(original)==GpaQuestion.Kind.ADD,"Exact screenshot intent");
        check(in.credits()==3&&in.mark()==4.0&&in.scale()==null,"Exact screenshot parameters");
        check(GpaQuestion.kind("Điểm trung bình của tôi hiện tại là bao nhiêu?")==GpaQuestion.Kind.CURRENT,"Current average");
        check(GpaQuestion.kind("gpa cua t bn")==GpaQuestion.Kind.CURRENT,"Abbreviated GPA");
        check(GpaQuestion.kind("tôi còn thiếu bao nhiêu tín chỉ")==GpaQuestion.Kind.OTHER,"Credit progress separate");
        check(GpaQuestion.kind("học thêm 3 tc đạt 8,5 hệ 10 thì gpa bn")==GpaQuestion.Kind.ADD,"Unaccented and comma input");
        var x=GpaQuestion.parse("học thêm 3 tc đạt 8,5 hệ 10 thì gpa bn");
        check(x.credits()==3&&x.mark()==8.5&&x.scale()==10,"Decimal comma and scale");
        check(GpaQuestion.simpleFollowup("hệ 4")&&GpaQuestion.merge(in,GpaQuestion.parse("hệ 4")).scale()==4,"Scale clarification");
        check(GpaQuestion.simpleFollowup("thế đạt 3.5 thì sao")&&GpaQuestion.merge(in,GpaQuestion.parse("thế đạt 3.5 thì sao")).mark()==3.5,"Score followup");
        check(!GpaQuestion.simpleFollowup("học phí bao nhiêu"),"Unrelated topic does not inherit");
        var ten=new AcademicAdvisor.Weighted(371,49);var four=new AcademicAdvisor.Weighted(154,49);
        String out=AcademicAdvisor.additionalGpa(ten,four,in);
        check(out.contains("7,37/10")&&out.contains("3,19/4"),"Both possible scales and weighted GPA");
        check(out.contains("chưa phải quy chế chính thức"),"Scale disclosure");
        check(AcademicAdvisor.additionalGpa(ten,four,new GpaQuestion.Inputs(3,4.5,4)).contains("phải nằm"),"Reject invalid scale-4 score");
        check(AcademicAdvisor.additionalGpa(ten,four,new GpaQuestion.Inputs(0,4.0,4)).contains("số nguyên"),"Reject zero credits");
        check(AcademicAdvisor.additionalGpa(ten,four,new GpaQuestion.Inputs(null,4.0,4)).contains("bao nhiêu tín chỉ"),"Ask missing credits");
        check(GpaQuestion.unsupportedExtra("học thêm 2 môn"),"Do not assume multiple courses");
        check(GpaQuestion.unsupportedExtra("học thêm một môn học lại"),"Do not assume retake adds GPA weight");
        var m=new LocalIntentModel(new ObjectMapper());
        check(m.classify("gpa nếu thi 8", "STUDENT").topics().equals(List.of(AssistantIntent.Topic.FORECAST)),"Current-semester scenario precedence");
        check(m.classify("giá vàng hôm nay", "STUDENT").topics().isEmpty(),"Outside scope");
        System.out.println("Passed "+count+" checks");
    }
}
