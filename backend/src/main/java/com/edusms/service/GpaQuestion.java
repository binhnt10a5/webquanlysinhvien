package com.edusms.service;

import java.text.Normalizer;
import java.util.*;
import java.util.regex.*;

/** Extract explicit hypothetical GPA inputs before the intent classifier. */
public final class GpaQuestion {
    private GpaQuestion() {}
    public enum Kind { CURRENT, ADD, OTHER }
    public record Inputs(Integer credits, Double mark, Integer scale) {}
    private static String text(String q) {
        if(q==null)return "";
        return Normalizer.normalize(q.toLowerCase(Locale.ROOT).replace('đ','d'),Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
    }
    private static boolean match(String q,String pattern){return Pattern.compile(pattern).matcher(q).find();}
    public static boolean gpa(String q){return match(text(q),"\\b(gpa|diem\\s+(trung\\s+binh|tb|tich\\s+luy)|dtb)\\b");}
    public static Kind kind(String question){
        String q=text(question);
        boolean extra=match(q,"\\b(hoc\\s+them|them\\s+(?:mot|[0-9]+|mon|tin|tc)|hoc\\s+moi|mon\\s+moi|bo\\s+sung\\s+them)\\b");
        if(extra&&(gpa(q)||match(q,"\\b(dat|duoc|diem)\\s+[0-9]")))return Kind.ADD;
        if(gpa(q)&&!match(q,"\\b(neu|if|thi|du\\s+bao|du\\s+doan|uoc\\s+tinh|kich\\s+ban|keo|nang|tang|cai\\s+thien|muc\\s+tieu|cuoi\\s+(?:hoc\\s+)?ky|hoc\\s+lai|tin\\s+chi|tc|tot\\s+nghiep|tien\\s+do|cong\\s+thuc|cach\\s+tinh|he\\s+so)\\b"))return Kind.CURRENT;
        return Kind.OTHER;
    }
    private static Integer integer(String q,String regex){var m=Pattern.compile(regex).matcher(q);if(!m.find())return null;try{return Integer.valueOf(m.group(1));}catch(NumberFormatException e){return null;}}
    private static Double decimal(String q,String regex){var m=Pattern.compile(regex).matcher(q);if(!m.find())return null;try{return Double.valueOf(m.group(1).replace(',','.'));}catch(NumberFormatException e){return null;}}
    public static Inputs parse(String question){
        String q=text(question);
        Integer credits=integer(q,"(?<![0-9.,-])([0-9]+)\\s*(?:tin\\s*chi|tin|tc)\\b");
        Double mark=decimal(q,"\\b(?:dat|duoc|diem(?:\\s+tong\\s+ket)?|dtk)\\s*(?:la\\s*)?(-?[0-9]+(?:[.,][0-9]+)?)\\b");
        if(mark==null)mark=decimal(q,"(?<![0-9.,-])(-?[0-9]+(?:[.,][0-9]+)?)\\s*(?:diem|/\\s*(?:4|10))\\b");
        Integer scale=integer(q,"(?:\\b(?:he|thang)(?:\\s+diem)?\\s*|/\\s*)(4|10)(?:[.,]0)?\\b");
        // Do not treat 'GPA đạt 3.2' as a new course's mark when no explicit course score precedes it.
        if(mark!=null&&match(q,"\\bgpa\\s+(?:dat|duoc|diem)\\s*[0-9]" )&&!match(q,"\\b(?:tin\\s*chi|tin|tc|mon)\\s+(?:toi\\s+)?(?:dat|duoc|diem)\\s*[0-9]"))mark=null;
        return new Inputs(credits,mark,scale);
    }
    public static boolean simpleFollowup(String q){return match(text(q),"^\\s*(?:(?:the|con|neu|if|vay|doi sang|y toi la)\\s+)?(?:he\\s+(?:4|10)|thang(?:\\s+diem)?\\s+(?:4|10)|(?:dat|duoc|diem)\\s+-?[0-9]+(?:[.,][0-9]+)?(?:\\s*(?:/\\s*(?:4|10)|he\\s+(?:4|10)|diem))?|[0-9]+\\s*(?:tin\\s*chi|tin|tc))(?:\\s+(?:thi\\s+sao|nhe|a))?[?!.\\s]*$");}
    public static Inputs merge(Inputs prior,Inputs newer){return new Inputs(newer.credits()!=null?newer.credits():prior.credits(),newer.mark()!=null?newer.mark():prior.mark(),newer.scale()!=null?newer.scale():prior.scale());}
    public static boolean unsupportedExtra(String q){return match(text(q),"\\b(hoc lai|cai thien|thay the|(?:hai|ba|bon|nam|[2-9][0-9]*)\\s+mon|nhieu mon|moi mon)\\b");}
}
