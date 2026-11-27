package com.edusms.service;

import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import java.util.concurrent.*;
import java.util.*;

@Component
public class SupportChatEvents {
    private final ConcurrentMap<Long,CopyOnWriteArrayList<SseEmitter>> clients=new ConcurrentHashMap<>();
    public record Change(String kind,Long peerId,Long messageId) {}
    public SseEmitter subscribe(Long userId) {
        // Short-lived streams reauthenticate regularly; no JWT in URL.
        SseEmitter emitter=new SseEmitter(25000L);
        var list=clients.compute(userId,(k,v)->{if(v==null)v=new CopyOnWriteArrayList<>();v.add(emitter);return v;});
        Runnable remove=()->clients.computeIfPresent(userId,(k,v)->{v.remove(emitter);return v.isEmpty()?null:v;});
        emitter.onCompletion(remove); emitter.onError(e->remove.run());
        emitter.onTimeout(()->{remove.run();emitter.complete();});
        while(list.size()>6) { try { var old=list.get(0); list.remove(old); old.complete(); } catch(IndexOutOfBoundsException ignored){break;} }
        send(emitter,new Change("ready",null,null));
        return emitter;
    }
    public void publish(Long userId,Change change) {
        var list=clients.get(userId);
        if(list!=null) for(var emitter:list) send(emitter,change);
    }
    private void send(SseEmitter emitter,Change change) {
        try { emitter.send(SseEmitter.event().name("chat").data(change)); }
        catch(Exception e){try{emitter.complete();}catch(Exception ignored){}}
    }
}
