package com.edusms.service;

import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;
import java.lang.reflect.Proxy;
import java.util.*;
import java.util.function.BiFunction;

/** Standalone smoke check: fake repositories; no actual database or web server. */
public class SupportChatSmokeCheck {
    @SuppressWarnings("unchecked") static <T>T fake(Class<T> type,BiFunction<String,Object[],Object> f){return (T)Proxy.newProxyInstance(type.getClassLoader(),new Class[]{type},(o,m,a)->f.apply(m.getName(),a==null?new Object[0]:a));}
    static User user(long id,String ref,User.Role role){User u=new User();u.setId(id);u.setUsername(ref);u.setRefId(ref);u.setRole(role);u.setEnabled(true);return u;}
    static void check(boolean b,String label){if(!b)throw new AssertionError(label);System.out.println("PASS: "+label);}
    static boolean forbidden(Runnable r){try{r.run();return false;}catch(ResponseStatusException e){return e.getStatusCode().value()==403;}}
    public static void main(String[] args){
        var student=user(1,"SV1",User.Role.STUDENT);var teacher=user(2,"GV1",User.Role.TEACHER);var unrelated=user(3,"GV2",User.Role.TEACHER);var training=user(4,"training",User.Role.TRAINING);var another=user(5,"SV2",User.Role.STUDENT);var admin=user(6,"admin",User.Role.ADMIN);var disabled=user(7,"disabled",User.Role.TEACHER);disabled.setEnabled(false);
        var us=List.of(student,teacher,unrelated,training,another,admin,disabled);List<SupportMessage> saved=new ArrayList<>();List<String> events=new ArrayList<>();
        var users=fake(UserRepository.class,(m,a)->switch(m){case "findById"->us.stream().filter(u->u.getId().equals(a[0])).findFirst();case "findByUsername"->us.stream().filter(u->u.getUsername().equals(a[0])).findFirst();case "findAll"->us;default->throw new AssertionError(m);});
        var students=fake(StudentRepository.class,(m,a)->Optional.empty());var teachers=fake(TeacherRepository.class,(m,a)->Optional.empty());var courses=fake(CourseRepository.class,(m,a)->Optional.empty());
        var reg=new Registration();reg.setMaLHP("L1");reg.setMaSV("SV1");var registrations=fake(RegistrationRepository.class,(m,a)->"SV1".equals(a[0])?List.of(reg):List.of());
        var section=new ClassSection();section.setMaLHP("L1");section.setMaGV("GV1");section.setMaMH("MH1");var sections=fake(ClassSectionRepository.class,(m,a)->m.equals("findById")?Optional.of(section):"GV1".equals(a[0])?List.of(section):List.of());
        var repo=fake(SupportMessageRepository.class,(m,a)->switch(m){case "existsBySenderIdAndRecipientId"->saved.stream().anyMatch(x->x.senderId.equals(a[0])&&x.recipientId.equals(a[1]));case "saveAndFlush"->{var msg=(SupportMessage)a[0];msg.id=(long)saved.size()+1;saved.add(msg);yield msg;}case "conversation"->saved.stream().filter(x->(x.senderId.equals(a[0])&&x.recipientId.equals(a[1]))||(x.senderId.equals(a[1])&&x.recipientId.equals(a[0]))).sorted(Comparator.comparing((SupportMessage x)->x.id).reversed()).toList();case "markRead"->{int n=0;for(var x:saved)if(x.recipientId.equals(a[0])&&x.senderId.equals(a[1])&&x.id<=(Long)a[2]&&x.readAt==null){x.readAt=(java.time.Instant)a[3];n++;}yield n;}default->throw new AssertionError(m);});
        var live=new SupportChatEvents(){@Override public void publish(Long id,Change c){events.add(id+":"+c.kind());}};
        var service=new SupportChatService(repo,users,students,teachers,registrations,sections,courses,live);
        check(service.contacts(student).stream().map(SupportChatService.Contact::id).sorted().toList().equals(List.of(2L,4L)),"contacts restricted to related teacher and training");
        check(forbidden(()->service.actor("admin"))&&forbidden(()->service.actor("disabled")),"role and disabled account checks");
        check(forbidden(()->service.send(student,3L,"test"))&&forbidden(()->service.send(student,5L,"test"))&&forbidden(()->service.send(training,1L,"test")),"unrelated and unsolicited sends denied");
        TransactionSynchronizationManager.initSynchronization();try{
            service.send(student,2L,"Xin chào");check(events.isEmpty(),"no event before commit");TransactionSynchronizationManager.getSynchronizations().forEach(x->x.afterCommit());check(events.equals(List.of("2:message","1:sent")),"event sent only to participants after commit");
        }finally{TransactionSynchronizationManager.clearSynchronization();}
        check(service.history(teacher,1L,null).messages().size()==1&&forbidden(()->service.history(another,2L,null)),"conversation scoped to participants");
        TransactionSynchronizationManager.initSynchronization();try{service.read(teacher,1L,1L);TransactionSynchronizationManager.getSynchronizations().forEach(x->x.afterCommit());check(saved.get(0).readAt!=null&&events.contains("1:read"),"read receipt sent to sender");}finally{TransactionSynchronizationManager.clearSynchronization();}
        TransactionSynchronizationManager.initSynchronization();try{service.send(student,4L,"Học phí");service.send(training,1L,"Đã nhận");check(saved.size()==3,"training can reply to existing conversation");}finally{TransactionSynchronizationManager.clearSynchronization();}
    }
}
