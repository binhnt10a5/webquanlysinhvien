package com.edusms.service;

import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.*;

@Service
public class SupportChatService {
    private final SupportMessageRepository messages;
    private final UserRepository users;
    private final StudentRepository students;
    private final TeacherRepository teachers;
    private final RegistrationRepository registrations;
    private final ClassSectionRepository sections;
    private final CourseRepository courses;
    private final SupportChatEvents events;
    public SupportChatService(SupportMessageRepository messages, UserRepository users, StudentRepository students, TeacherRepository teachers, RegistrationRepository registrations, ClassSectionRepository sections, CourseRepository courses, SupportChatEvents events){this.messages=messages;this.users=users;this.students=students;this.teachers=teachers;this.registrations=registrations;this.sections=sections;this.courses=courses;this.events=events;}
    public record Contact(Long id,String name,String role,String detail){}
    public record InboxItem(Long peerId,String name,String role,String preview,Instant sentAt,long unread,boolean mine){}
    public record Snapshot(Long me,long unread,List<InboxItem> conversations){}
    public record History(List<SupportMessage> messages,boolean hasMore){}
    public User actor(String username){
        User u=users.findByUsername(username).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if(!Boolean.TRUE.equals(u.getEnabled()) || !Set.of(User.Role.STUDENT,User.Role.TEACHER,User.Role.TRAINING).contains(u.getRole())) throw denied();
        return u;
    }
    private ResponseStatusException denied(){return new ResponseStatusException(HttpStatus.FORBIDDEN,"Bạn không có quyền truy cập cuộc trò chuyện này");}
    private String name(User u){
        if(u.getRefId()!=null && u.getRole()==User.Role.STUDENT) return students.findById(u.getRefId()).map(Student::getHoTen).orElse(u.getUsername());
        if(u.getRefId()!=null && u.getRole()==User.Role.TEACHER) return teachers.findById(u.getRefId()).map(Teacher::getHoTen).orElse(u.getUsername());
        if(u.getRole()==User.Role.TRAINING)return "Phòng Đào tạo ("+u.getUsername()+")";
        return u.getUsername();
    }
    private boolean related(User student,User teacher){
        if(student.getRefId()==null||teacher.getRefId()==null)return false;
        Set<String> assigned=new HashSet<>();
        for(var s:sections.findByMaGV(teacher.getRefId()))assigned.add(s.getMaLHP());
        return registrations.findByMaSV(student.getRefId()).stream().anyMatch(r->assigned.contains(r.getMaLHP()));
    }
    private boolean allowed(User a,User b){
        if(a.getId().equals(b.getId())||!Boolean.TRUE.equals(b.getEnabled()))return false;
        User student=a.getRole()==User.Role.STUDENT?a:b.getRole()==User.Role.STUDENT?b:null;
        if(student==null)return false;
        User staff=student==a?b:a;
        if(staff.getRole()==User.Role.TRAINING)return a.getRole()==User.Role.STUDENT || messages.existsBySenderIdAndRecipientId(student.getId(),staff.getId());
        if(staff.getRole()==User.Role.TEACHER)return related(student,staff);
        return false;
    }
    private boolean hasHistory(Long a,Long b){return messages.existsBySenderIdAndRecipientId(a,b)||messages.existsBySenderIdAndRecipientId(b,a);}
    public List<Contact> contacts(User me){
        List<Contact> result=new ArrayList<>();
        if(me.getRole()!=User.Role.STUDENT)return result; // staff reply in existing conversations
        if(me.getRefId()==null)return result;
        Map<String,Set<String>> taught=new HashMap<>();
        for(var r:registrations.findByMaSV(me.getRefId())) sections.findById(r.getMaLHP()).ifPresent(s->{
            if(s.getMaGV()!=null) taught.computeIfAbsent(s.getMaGV(),k->new TreeSet<>()).add(courses.findById(s.getMaMH()).map(Course::getTenMH).orElse(s.getMaMH()));
        });
        for(var u:users.findAll()){
            if(!Boolean.TRUE.equals(u.getEnabled()))continue;
            if(u.getRole()==User.Role.TRAINING)result.add(new Contact(u.getId(),name(u),"training","Học vụ, học phí, đăng ký học phần"));
            if(u.getRole()==User.Role.TEACHER && taught.containsKey(u.getRefId())) result.add(new Contact(u.getId(),name(u),"teacher",String.join(", ",taught.get(u.getRefId()))));
        }
        result.sort(Comparator.comparing(Contact::role).thenComparing(Contact::name));return result;
    }
    public long unread(User me){return messages.countByRecipientIdAndReadAtIsNull(me.getId());}
    public Snapshot snapshot(User me){
        List<InboxItem> result=new ArrayList<>();
        for(var m:messages.latest(me.getId())){
            boolean mine=me.getId().equals(m.senderId); Long peer=mine?m.recipientId:m.senderId;
            String role=users.findById(peer).map(u->u.getRole().name().toLowerCase(Locale.ROOT)).orElse("");
            result.add(new InboxItem(peer,mine?m.recipientName:m.senderName,role,m.content,m.sentAt,messages.countBySenderIdAndRecipientIdAndReadAtIsNull(peer,me.getId()),mine));
        }
        return new Snapshot(me.getId(),messages.countByRecipientIdAndReadAtIsNull(me.getId()),result);
    }
    public History history(User me,Long peer,Long before){
        if(me.getId().equals(peer))throw denied();
        if(!hasHistory(me.getId(),peer)){
            User target=users.findById(peer).orElseThrow(this::denied);
            if(!allowed(me,target))throw denied();
        }
        var list=new ArrayList<>(messages.conversation(me.getId(),peer,before,PageRequest.of(0,101)));
        boolean more=list.size()>100;if(more)list.remove(100);Collections.reverse(list);return new History(list,more);
    }
    @Transactional
    public SupportMessage send(User me,Long peer,String text){
        User target=users.findById(peer).orElseThrow(this::denied);
        if(!allowed(me,target))throw denied();
        if(text==null||text.strip().isEmpty()||text.strip().length()>2000)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Tin nhắn phải từ 1 đến 2000 ký tự");
        SupportMessage m=new SupportMessage();m.senderId=me.getId();m.recipientId=peer;m.senderName=name(me);m.recipientName=name(target);m.content=text.strip();m.sentAt=Instant.now();m=messages.saveAndFlush(m);
        Long id=m.id;Long sender=me.getId();
        afterCommit(()->{events.publish(peer,new SupportChatEvents.Change("message",sender,id));events.publish(sender,new SupportChatEvents.Change("sent",peer,id));});return m;
    }
    @Transactional
    public void read(User me,Long peer,Long through){
        if(through==null||through<1)return;
        if(messages.markRead(me.getId(),peer,through,Instant.now())>0)afterCommit(()->{events.publish(peer,new SupportChatEvents.Change("read",me.getId(),through));events.publish(me.getId(),new SupportChatEvents.Change("read",peer,through));});
    }
    private void afterCommit(Runnable action){TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization(){@Override public void afterCommit(){action.run();}});}
}
