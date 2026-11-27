package com.edusms;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class EduSmsApplication {
    public static void main(String[] args) {
        SpringApplication.run(EduSmsApplication.class, args);
    }
}
