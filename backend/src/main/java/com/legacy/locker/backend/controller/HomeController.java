package com.legacy.locker.backend.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class HomeController {

    @GetMapping
    public String home() {
        return "Welcome to Legacy Locker API! This is purely a Java backend built with Spring Boot.";
    }
}
