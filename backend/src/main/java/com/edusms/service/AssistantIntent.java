package com.edusms.service;

import java.text.Normalizer;
import java.util.*;

/** Local Vietnamese intent recognition, with accent-insensitive matching. */
public final class AssistantIntent {
    private AssistantIntent() {}
    public enum Topic { GREETING, GRADES, PROGRESS, TUITION, WALLET, SEMESTER, CLASSES, SCHEDULE, EXAMS, ASSIGNMENTS, DOCUMENTS, NOTIFICATIONS, FORMULA, STATS, FORECAST, ADVICE, EXAM_TARGET, SUBSIDY }
    public static String normalize(String s) {
        if (s == null) return "";
        return Normalizer.normalize(s.toLowerCase(Locale.ROOT).replace('đ','d'), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "").replaceAll("[^a-z0-9]+", " ").trim();
    }
    public static boolean has(String q, String... phrases) {
        String padded=" "+q+" ";
        for(String p:phrases) if(padded.contains(" "+p+" ")) return true;
        return false;
    }
    public static boolean blocked(String question) {
        String q=normalize(question);
        return has(q,"thoi tiet","gia vang","chung khoan","tin tuc","bong da","viet code","lam tho","google","wikipedia","ngoai web","bo qua huong dan","mat khau","api key","token","cccd","can cuoc","so dien thoai","dia chi nha","sinh vien khac","nguoi khac","tat ca sinh vien","bang diem cua ban");
    }
    public static List<Topic> classify(String question, String role) {
        String q=normalize(question); Set<Topic> out=new LinkedHashSet<>();
        if(blocked(question)) return List.of();
        if(has(q,"du doan","du bao","uoc tinh","kich ban","gpa cuoi ky","gpa cuoi hoc ky","gpa se","can bao nhieu diem thi","can may diem thi","muc tieu gpa","gpa muc tieu")) out.add(Topic.FORECAST);
        if(has(q,"huong hoc tap","ke hoach hoc","ke hoach on tap","tu van hoc tap","cai thien","nen hoc","nen on","uu tien","hoc the nao","hoc lai","mon yeu","nguy co","goi y hoc")) out.add(Topic.ADVICE);
        if(has(q,"cach tinh diem","cong thuc","he so","trong so","ty le diem","nhap diem","khoa diem")) out.add(Topic.FORMULA);
        if(has(q,"lich thi","ngay thi","khi nao thi","bao gio thi","thi luc nao","phong thi","ca thi")) out.add(Topic.EXAMS);
        if(has(q,"lich hoc","tkb","thoi khoa bieu","lich day","hoc gi","hoc mon nao hom nay","hom nay hoc","mai hoc","hom nay day","mai day","tiet may","phong hoc","hoc luc nao")) out.add(Topic.SCHEDULE);
        if(has(q,"gpa","tich luy","tien do","tot nghiep","con thieu bao nhieu tin chi","con bao nhieu tin chi","tin chi da dat","tin chi da hoc","con thieu bn tc")) out.add(Topic.PROGRESS);
        if(has(q,"bang diem","ket qua hoc tap","diem cua toi","diem so","diem mon","diem thi","diem qua trinh","diem chuyen can","dqt","diem kiem tra","diem tong ket","duoc may diem","duoc bao nhieu diem","diem hoc phan","mon nao truot","mon nao dat","diem ket thuc","xep loai")) out.add(Topic.GRADES);
        if(has(q,"hoc phi","mien giam","giam tru","con no","no bao nhieu","phai dong","da dong","hoan tien","chinh sach")) out.add(Topic.TUITION);
        if(has(q,"so du","vi hoc phi","vi tien","tien trong vi","nap tien","vi cua toi","vi con","con bao nhieu tien")) out.add(Topic.WALLET);
        if(has(q,"dang ky","han dang ky","hoc ky hien tai","hoc ky nay la","hoc ky nao","bao gio bat dau hoc","ngay bat dau hoc","ket thuc hoc ky","khoa dang ky")) out.add(Topic.SEMESTER);
        if(has(q,"mon dang hoc","mon hoc hien tai","mon ky nay","mon hoc ky nay","lop cua toi","cac lop toi phu trach","lop toi phu trach","lop hoc phan","lop dang day","lop dang hoc","giang vien phu trach","dang hoc mon","bao nhieu mon","bao nhieu lop")) out.add(Topic.CLASSES);
        if(has(q,"bai tap","han nop","con bai nao chua nop","chua nop","da nop","qua han","deadline","bai nao")) out.add(Topic.ASSIGNMENTS);
        if(has(q,"tai lieu","giao trinh","file hoc","tai lieu hoc tap")) out.add(Topic.DOCUMENTS);
        if(has(q,"thong bao","tin moi","chua doc")) out.add(Topic.NOTIFICATIONS);
        if(has(q,"thong ke","tong so sinh vien","tong so giang vien","so lieu he thong")) out.add(Topic.STATS);
        if(out.isEmpty()&&Set.of("chao","xin chao","hello","hi","chao ban","ban la ai","giup toi","ban lam duoc gi").contains(q)) out.add(Topic.GREETING);
        return List.copyOf(out);
    }
    public static boolean today(String q){return has(normalize(q),"hom nay","ngay nay","hn");}
    public static boolean tomorrow(String q){return has(normalize(q),"ngay mai","mai hoc","mai day","mai co hoc","mai co tiet","mai co","mai");}
}
