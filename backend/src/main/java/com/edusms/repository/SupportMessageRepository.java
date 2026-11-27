package com.edusms.repository;

import com.edusms.entity.SupportMessage;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Pageable;
import java.time.Instant;
import java.util.List;

public interface SupportMessageRepository extends JpaRepository<SupportMessage,Long> {
    @Query("select m from SupportMessage m where (m.senderId=:me or m.recipientId=:me) and m.id=(select max(n.id) from SupportMessage n where (n.senderId=m.senderId and n.recipientId=m.recipientId) or (n.senderId=m.recipientId and n.recipientId=m.senderId)) order by m.id desc")
    List<SupportMessage> latest(@Param("me") Long me);
    @Query("select m from SupportMessage m where ((m.senderId=:me and m.recipientId=:peer) or (m.senderId=:peer and m.recipientId=:me)) and (:before is null or m.id < :before) order by m.id desc")
    List<SupportMessage> conversation(@Param("me") Long me,@Param("peer") Long peer,@Param("before") Long before,Pageable page);
    long countByRecipientIdAndReadAtIsNull(Long recipientId);
    long countBySenderIdAndRecipientIdAndReadAtIsNull(Long senderId,Long recipientId);
    boolean existsBySenderIdAndRecipientId(Long senderId,Long recipientId);
    @Modifying(clearAutomatically=true,flushAutomatically=true)
    @Query("update SupportMessage m set m.readAt=:now where m.recipientId=:me and m.senderId=:peer and m.readAt is null and m.id<=:through")
    int markRead(@Param("me") Long me,@Param("peer") Long peer,@Param("through") Long through,@Param("now") Instant now);
}
