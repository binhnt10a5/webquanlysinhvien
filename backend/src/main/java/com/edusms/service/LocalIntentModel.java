package com.edusms.service;

import com.fasterxml.jackson.databind.*;
import org.springframework.stereotype.Service;
import java.io.*;
import java.util.*;
import static com.edusms.service.AssistantIntent.Topic;

/** Trained TF-IDF + multinomial logistic regression, evaluated entirely inside JVM. */
@Service
public class LocalIntentModel {
    private final String[] labels;
    private final double[] intercept;
    private final double[][] coef;
    private final List<Block> blocks;
    private record Block(String name, Map<String,Integer> vocab,double[] idf,int offset) {}
    public record Prediction(String label,double score) {}
    public record Result(List<Topic> topics,boolean used) {}
    public LocalIntentModel(ObjectMapper mapper) throws IOException {
        try(InputStream in=getClass().getResourceAsStream("/edulms-intent.json")) {
            if(in==null)throw new IOException("Missing trained EduLMS intent model");
            JsonNode root=mapper.readTree(in);
            labels=mapper.treeToValue(root.get("labels"),String[].class);
            intercept=mapper.treeToValue(root.get("intercept"),double[].class);
            coef=mapper.treeToValue(root.get("coef"),double[][].class);
            List<Block> result=new ArrayList<>();
            for(JsonNode b:root.get("blocks")){
                Map<String,Integer> vocab=new HashMap<>();b.get("vocab").fields().forEachRemaining(e->vocab.put(e.getKey(),e.getValue().asInt()));
                result.add(new Block(b.get("name").asText(),Map.copyOf(vocab),mapper.treeToValue(b.get("idf"),double[].class),b.get("offset").asInt()));
            } blocks=List.copyOf(result);
        }
    }
    public Prediction predict(String text){
        String q=AssistantIntent.normalize(text); double[] z=intercept.clone();
        if(q.isBlank())return new Prediction("out_of_scope",1);
        String[] words=q.split(" ");
        for(Block b:blocks){
            Map<Integer,Integer> counts=new HashMap<>();
            java.util.function.Consumer<String> add=s->{Integer i=b.vocab().get(s);if(i!=null)counts.merge(i,1,Integer::sum);};
            if(b.name().equals("char"))for(String w:words){String s=" "+w+" ";for(int n=2;n<=5;n++){if(s.length()<n){if(n==2)add.accept(s);break;}for(int i=0;i+n<=s.length();i++)add.accept(s.substring(i,i+n));}}
            else for(int i=0;i<words.length;i++){add.accept(words[i]);if(i+1<words.length)add.accept(words[i]+" "+words[i+1]);}
            Map<Integer,Double> weights=new HashMap<>();double norm=0;
            for(var e:counts.entrySet()){double v=(b.name().equals("char")?1+Math.log(e.getValue()):e.getValue())*b.idf()[e.getKey()];weights.put(e.getKey(),v);norm+=v*v;}
            if(norm==0)continue;norm=Math.sqrt(norm);
            for(var e:weights.entrySet())for(int k=0;k<z.length;k++)z[k]+=coef[k][b.offset()+e.getKey()]*e.getValue()/norm;
        }
        int best=0;for(int k=1;k<z.length;k++)if(z[k]>z[best])best=k;
        double sum=0;for(double v:z)sum+=Math.exp(v-z[best]);return new Prediction(labels[best],1/sum);
    }
    public Result classify(String question,String role){
        if(AssistantIntent.blocked(question))return new Result(List.of(),false);
        String q=AssistantIntent.normalize(question);
        if(GpaQuestion.gpa(question)&&AssistantIntent.has(q,"neu","if","du bao","du doan","uoc tinh","gpa cuoi ky","gpa cuoi hoc ky")&&AssistantIntent.has(q,"thi","diem thi","du bao","du doan","uoc tinh","gpa cuoi ky","gpa cuoi hoc ky"))return new Result(List.of(Topic.FORECAST),false);
        var p=predict(question);var rules=AssistantIntent.classify(question,role);
        if(p.label().equals("out_of_scope")&&p.score()>=.45)return new Result(List.of(),true);
        if(!rules.isEmpty() && (rules.contains(Topic.FORMULA)||rules.contains(Topic.GREETING)||rules.contains(Topic.NOTIFICATIONS)||rules.contains(Topic.STATS)||rules.contains(Topic.CLASSES)))return new Result(rules,false);
        if(p.score()<.45)return new Result(rules,false);
        Topic t=switch(p.label()){
            case "schedule" -> Topic.SCHEDULE; case "exam_schedule" -> Topic.EXAMS;
            case "gpa","credits","graduation" -> Topic.PROGRESS;
            case "gpa_forecast" -> Topic.FORECAST; case "study_advice","retake" -> Topic.ADVICE;
            case "exam_target" -> Topic.EXAM_TARGET; case "tuition" -> AssistantIntent.has(AssistantIntent.normalize(question),"vi","so du")?Topic.WALLET:Topic.TUITION;
            case "subsidy" -> Topic.SUBSIDY; case "assignments" -> Topic.ASSIGNMENTS;
            case "registration" -> Topic.SEMESTER; case "grades" -> Topic.GRADES; case "documents" -> Topic.DOCUMENTS;
            default -> null;
        };return new Result(t==null?List.of():List.of(t),true);
    }
}
