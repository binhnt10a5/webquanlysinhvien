package com.edusms.service;

import java.util.*;
import java.util.function.Function;
import com.edusms.entity.*;

/** Read-only scenario model. The GPA convention matches AcademicProgress: every graded attempt, weighted by credits, scale 10. */
public final class AcademicAdvisor {
    private AcademicAdvisor() {}
    public record Weighted(double sum, int credits) {
        public Weighted plus(double mark,int tc){return new Weighted(sum+mark*tc,credits+tc);}
        public Double average(){return credits==0?null:sum/credits;}
    }
    public record Pending(String code,String name,int credits,Double process,Double exam) {}
    public static boolean valid(Double v){return v!=null&&Double.isFinite(v)&&v>=0&&v<=10;}
    public static Weighted history(List<Grade> gs, List<Registration> rs, Function<String,Optional<ClassSection>> sections, Function<String,Optional<Course>> courses){
        Map<String,String> fallback=new HashMap<>();for(Registration r:rs)if(r.getMaLHP()!=null&&r.getMaMH()!=null)fallback.put(r.getMaLHP(),r.getMaMH());
        Weighted result=new Weighted(0,0);
        for(Grade g:gs){if(!valid(g.getDiemTongKet())||g.getMaLHP()==null)continue;
            String code=sections.apply(g.getMaLHP()).map(ClassSection::getMaMH).orElse(fallback.get(g.getMaLHP()));
            if(code==null)continue;Integer tc=courses.apply(code).map(Course::getSoTinChi).orElse(null);
            if(tc!=null&&tc>0)result=result.plus(g.getDiemTongKet(),tc);
        }return result;
    }
    /** Illustrative conversion only; not an official institution GPA scale. */
    public static double illustrativeFour(double score){
        return switch(GradeRules.letter(score)){case "A"->4.0;case "B+"->3.5;case "B"->3.0;case "C+"->2.5;case "C"->2.0;case "D"->1.0;default->0.0;};
    }
    public static Weighted historyFour(List<Grade> gs,List<Registration> rs,Function<String,Optional<ClassSection>> sections,Function<String,Optional<Course>> courses){
        Map<String,String> fallback=new HashMap<>();for(Registration r:rs)if(r.getMaLHP()!=null&&r.getMaMH()!=null)fallback.put(r.getMaLHP(),r.getMaMH());
        Weighted out=new Weighted(0,0);
        for(Grade g:gs){if(!valid(g.getDiemTongKet())||g.getMaLHP()==null)continue;
            String code=sections.apply(g.getMaLHP()).map(ClassSection::getMaMH).orElse(fallback.get(g.getMaLHP()));
            if(code==null)continue;Integer tc=courses.apply(code).map(Course::getSoTinChi).orElse(null);
            if(tc!=null&&tc>0)out=out.plus(illustrativeFour(g.getDiemTongKet()),tc);
        }return out;
    }
    private static final String SCALE_NOTE="Hệ 4 chỉ là ước tính theo quy đổi minh họa A=4, B+=3,5, B=3, C+=2,5, C=2, D=1, F=0 (điểm chữ theo GradeRules hiện tại); chưa phải quy chế chính thức của trường.";
    public static String currentGpa(Weighted ten,Weighted four,GpaQuestion.Inputs input){
        if(ten.credits()==0)return "Chưa có kết quả đủ dữ liệu để tính GPA.";
        if(Objects.equals(input.scale(),4))return "**GPA tích lũy hệ 4 (tham khảo)**\n"+fmt(four.average())+"/4 trên "+four.credits()+" tín chỉ tính GPA.\n"+SCALE_NOTE;
        return "**Điểm trung bình tích lũy hiện tại**\nGPA hệ 10: "+fmt(ten.average())+"/10.\nSố tín chỉ dùng để tính GPA: "+ten.credits()+".\n"+(input.scale()==null?"GPA hệ 4 tham khảo: "+fmt(four.average())+"/4.\n"+SCALE_NOTE:"GPA tính theo trọng số tín chỉ của các lần có điểm tổng kết, như Dashboard.");
    }
    public static String additionalGpa(Weighted ten,Weighted four,GpaQuestion.Inputs input){
        if(input.credits()==null||input.mark()==null)return "Bạn muốn giả định thêm một môn bao nhiêu tín chỉ và đạt điểm tổng kết bao nhiêu, theo hệ 4 hay hệ 10? Ví dụ: thêm 3 tín chỉ, đạt 4,0/4.";
        int tc=input.credits();double mark=input.mark();Integer scale=input.scale();
        if(tc<1||tc>100)return "Số tín chỉ giả định phải là số nguyên từ 1 đến 100.";
        if(!valid(mark)||(Objects.equals(scale,4)&&mark>4))return "Điểm giả định phải nằm trong thang điểm đã chọn (0–4 hoặc 0–10).";
        if(ten.credits()==0)return "Chưa có kết quả đủ dữ liệu để dự báo GPA tích lũy. Điểm môn mới không phải GPA chính thức.";
        StringBuilder b=new StringBuilder("**GPA dự kiến khi học thêm một môn mới**\nGiả định: "+tc+" tín chỉ, điểm tổng kết "+fmt(mark)+", không thay thế điểm môn cũ.\n");
        if(!Objects.equals(scale,4))b.append("• Nếu điểm là hệ 10: ").append(fmt(ten.average())).append(" → **").append(fmt(ten.plus(mark,tc).average())).append("/10**.\n");
        if(!Objects.equals(scale,10)&&mark<=4)b.append("• Nếu điểm là hệ 4: ").append(fmt(four.average())).append(" → **").append(fmt(four.plus(mark,tc).average())).append("/4** (tham khảo).\n");
        if(scale==null&&mark<=4)b.append("Bạn đang nói đến hệ 4 hay hệ 10? Hai thang điểm cho kết quả khác nhau.\n");
        if(!Objects.equals(scale,10)&&mark<=4)b.append(SCALE_NOTE).append("\n");
        return b.append("Tính theo tổng điểm nhân tín chỉ chia tổng tín chỉ; dùng ").append(ten.credits()).append(" tín chỉ có điểm hợp lệ hiện có. Đây là mô phỏng, không sửa điểm hoặc tín chỉ chính thức.").toString();
    }
    public static double predicted(Pending p,double assumed){return GradeRules.finalScore(valid(p.process())?p.process():assumed,valid(p.exam())?p.exam():assumed);}
    public static Weighted scenario(Weighted base,List<Pending> pending,double assumed){
        Weighted out=base;for(Pending p:pending)out=out.plus(predicted(p,assumed),p.credits());return out;
    }
    private static String fmt(Double x){return x==null?"Chưa có":String.format(Locale.ROOT,"%.2f",x).replace('.',',');}
    public static String forecast(Weighted base,List<Pending> pending,String question){
        if(pending.isEmpty())return "**Dự báo GPA hệ 10**\nGPA hiện tại: "+fmt(base.average())+". Không có học phần hiện hành chưa có điểm tổng kết để mô phỏng.";
        StringBuilder b=new StringBuilder("**Dự báo GPA tích lũy cuối học kỳ (hệ 10)**\nGPA hiện tại: "+fmt(base.average())+"; số tín chỉ dùng làm trọng số GPA: "+base.credits()+".\nCó "+pending.size()+" học phần chưa có điểm tổng kết ("+pending.stream().mapToInt(Pending::credits).sum()+" tín chỉ).\n");
        Double requested=numberAfter(question,"(?:thi|diem thi)\\s+(?:duoc\\s+|dat\\s+)?");
        if(requested!=null&&valid(requested))b.append("• Với điểm còn thiếu giả định ").append(fmt(requested)).append("/10: GPA dự kiến ").append(fmt(scenario(base,pending,requested).average())).append("/10.\n");
        if(AssistantIntent.has(AssistantIntent.normalize(question),"he 4") || numberAfter(question,"(?:keo|nang|tang)\\s+(?:gpa\\s+)?len\\s+")!=null)b.append("Nếu mục tiêu của bạn là GPA hệ 4, EduLMS chưa thống nhất quy đổi, nên chỉ mô phỏng hệ 10.\n");
        for(double assumed:new double[]{5,7,9}) b.append("• Nếu các điểm còn thiếu đạt ").append((int)assumed).append("/10: GPA dự kiến ").append(fmt(scenario(base,pending,assumed).average())).append("/10.\n");
        b.append("\n**Điểm tổng kết dự kiến nếu điểm còn thiếu bằng 7/10:**\n");
        pending.stream().limit(20).forEach(p->b.append("• ").append(p.name()).append(" (").append(p.credits()).append(" TC): ").append(fmt(predicted(p,7))).append("/10.").append(valid(p.process())?" Quá trình hiện có: "+fmt(p.process())+".":" Chưa đủ điểm quá trình; đang giả định 7.").append("\n"));
        return b.append("Đây là kịch bản giả định, không phải điểm chính thức hay xác suất dự báo đã được kiểm chứng. Dùng điểm quá trình và điểm thi 50/50, giữ nguyên điểm tổng kết đã có. GPA tính tất cả lần có điểm như Dashboard; tín chỉ tích lũy không cộng trùng khi học lại. Chưa quy đổi GPA hệ 4 vì quy chế đó chưa thống nhất.").toString();
    }

    private static Double numberAfter(String question,String regex){
        String q=java.text.Normalizer.normalize(question.toLowerCase(Locale.ROOT).replace('đ','d'),java.text.Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
        var m=java.util.regex.Pattern.compile("\\b"+regex+"([0-9]+(?:[.,][0-9]+)?)\\b").matcher(q);
        if(!m.find())return null;try{return Double.parseDouble(m.group(1).replace(',','.'));}catch(NumberFormatException e){return null;}
    }
    public static String examTargets(List<Pending> pending,String question){
        Double target=numberAfter(question,"(?:tong ket|dtk)\\s+(?:dat\\s+)?");
        if(target==null)target=AssistantIntent.has(AssistantIntent.normalize(question),"diem a")?8.0:AssistantIntent.has(AssistantIntent.normalize(question),"diem b")?6.5:5.0;
        if(!valid(target))return "Mục tiêu điểm tổng kết phải từ 0 đến 10.";
        final double goal=target;
        StringBuilder b=new StringBuilder("**Điểm thi cần đạt (mục tiêu tổng kết "+fmt(goal)+"/10)**\n");
        Double process=numberAfter(question,"(?:dqt|diem qua trinh)\\s+");
        if(process!=null){if(!valid(process))return "Điểm quá trình phải từ 0 đến 10.";return b.append(examLine("Theo điểm quá trình bạn nhập",process,goal)).append("\nĐây là phép tính 50/50, chưa xét làm tròn.").toString();}
        if(pending.isEmpty())return b.append("Không có học phần hiện hành chưa có tổng kết.").toString();
        for(Pending p:pending){if(valid(p.exam()))continue;b.append("• ").append(valid(p.process())?examLine(p.name(),p.process(),goal):p.name()+": Chưa đủ điểm quá trình.").append("\n");}
        return b.append("Tính theo tỷ lệ 50/50, chưa xét làm tròn. Ngưỡng đạt hiện tại của trang tiến độ là 5/10.").toString();
    }
    private static String examLine(String name,double process,double goal){double need=Math.max(0,2*goal-process);return name+" (quá trình "+fmt(process)+"): "+(need>10?"Không thể đạt mục tiêu chỉ bằng điểm thi.":"cần thi ít nhất "+fmt(need)+"/10.");}
    public static String advice(AcademicProgress.Summary progress,List<Pending> pending,List<String> urgent){
        StringBuilder b=new StringBuilder("**Gợi ý kế hoạch học tập cá nhân**\n");
        var failed=progress.courseResults().stream().filter(r->!r.passed()).sorted(Comparator.comparingDouble(AcademicProgress.CourseResult::diemTongKet)).toList();
        if(!failed.isEmpty()){b.append("1. Ưu tiên các môn chưa đạt (đối chiếu quy chế trước khi đăng ký học lại):\n");failed.stream().limit(8).forEach(r->b.append("• ").append(r.tenMH()).append(": ").append(fmt(r.diemTongKet())).append("/10, ").append(r.soTinChi()).append(" tín chỉ.\n"));}
        else b.append("1. Chưa ghi nhận môn có điểm tổng kết không đạt trong dữ liệu đối chiếu.\n");
        b.append("\n2. Các môn hiện hành cần chú ý:\n");
        if(pending.isEmpty())b.append("Chưa có môn chưa hoàn tất điểm tổng kết trong kỳ hiện hành.\n");
        pending.stream().sorted(Comparator.comparingDouble(p->valid(p.process())?p.process():11)).limit(10).forEach(p->{
            b.append("• ").append(p.name()).append(": ");
            if(valid(p.process())&& !valid(p.exam())){double target=Math.max(0,14-p.process());b.append("điểm quá trình ").append(fmt(p.process())).append("; ");if(target<=10)b.append("để tổng kết đạt khoảng 7,0 cần thi ít nhất ").append(fmt(target)).append("/10 (chưa xét làm tròn).");else b.append("mục tiêu 7,0 không thể đạt chỉ bằng điểm thi; tập trung ôn tập và trao đổi giảng viên.");}
            else if(!valid(p.process()))b.append("chưa đủ điểm quá trình; kiểm tra chuyên cần và các bài kiểm tra trong Kết quả học tập.");else b.append("đã có điểm thành phần; kiểm tra thời điểm công bố tổng kết.");b.append("\n");});
        b.append("\n3. Bài tập chưa nộp, ưu tiên theo hạn gần nhất:\n");if(urgent.isEmpty())b.append("Không tìm thấy bài tập chưa nộp có hạn được lưu trong các môn hiện hành.\n");else urgent.stream().limit(6).forEach(x->b.append("• ").append(x).append("\n"));
        return b.append("\nGợi ý: chia thời gian ôn theo lịch thi thực tế, hoàn thành bài tập còn thiếu và liên hệ giảng viên qua Hộp thư khi cần. Đây là tư vấn tham khảo, không phải quyết định học vụ.").toString();
    }
}
