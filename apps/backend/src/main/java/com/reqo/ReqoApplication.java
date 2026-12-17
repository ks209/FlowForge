package com.reqo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class ReqoApplication {

    public static void main(String[] args) {
        SpringApplication.run(ReqoApplication.class, args);
    }
}
