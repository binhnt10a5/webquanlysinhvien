package com.edusms.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name="support_messages", indexes={
    @Index(name="ix_support_sender_recipient", columnList="sender_id,recipient_id,id"),
    @Index(name="ix_support_recipient_read", columnList="recipient_id,read_at,id")
})
public class SupportMessage {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
    @Column(name="sender_id",nullable=false) public Long senderId;
    @Column(name="recipient_id",nullable=false) public Long recipientId;
    @Column(name="sender_name",nullable=false,columnDefinition="NVARCHAR(160)") public String senderName;
    @Column(name="recipient_name",nullable=false,columnDefinition="NVARCHAR(160)") public String recipientName;
    @Column(nullable=false,columnDefinition="NVARCHAR(2000)") public String content;
    @Column(name="sent_at",nullable=false) public Instant sentAt;
    @Column(name="read_at") public Instant readAt;
}
