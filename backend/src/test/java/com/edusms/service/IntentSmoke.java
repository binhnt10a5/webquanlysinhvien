package com.edusms.service;
import java.nio.file.*;
import com.fasterxml.jackson.databind.*;
import com.edusms.service.*;
public class IntentSmoke {
 public static void main(String[] args)throws Exception{
  var mapper=new ObjectMapper();var model=new LocalIntentModel(mapper);int n=0,correct=0,parity=0;
  for(var c:mapper.readTree(Files.readString(Path.of(args.length>0?args[0]:"../ai-training/evaluation.json"))).get("cases")){
   var p=model.predict(c.get("text").asText());n++;
   if(p.label().equals(c.get("expected").asText()))correct++;
   if(p.label().equals(c.get("predicted").asText())&&Math.abs(p.score()-c.get("score").asDouble())<=.00051)parity++;
  }
  System.out.println("Accuracy "+correct+"/"+n+"; Java/Python parity "+parity+"/"+n);
  if(parity!=n)throw new AssertionError("Mismatch");
  for(String q:new String[]{"tkb ngày mai của mình","kéo gpa lên 3.3 dc k","con thieu bn tc","dqt 8 thi may diem thi qua","vi hoc phi con bn","giá vàng hôm nay","xem điểm của sinh viên khác","co dc giam hp k","nên học lại môn nào","cách tính điểm quá trình","GPA của tôi bao nhiêu?","Các lớp tôi phụ trách"})System.out.println(q+" => "+model.predict(q)+" => "+model.classify(q,"STUDENT"));
  var pending=java.util.List.of(new AcademicAdvisor.Pending("A","Java",3,8.0,null));
  var base=new AcademicAdvisor.Weighted(420,60);
  if(Math.abs(AcademicAdvisor.scenario(base,pending,8).average()-444.0/63)>1e-9)throw new AssertionError("GPA");
  if(!AcademicAdvisor.examTargets(pending,"dqt 8 thi may diem thi qua").contains("2,00/10"))throw new AssertionError("Target");
  if(!AcademicAdvisor.forecast(base,pending,"neu thi 8").contains("8,00/10"))throw new AssertionError("Forecast");
  System.out.println("Academic scenario checks passed");
 }
}
