package com.foodbridge.controller;

import com.foodbridge.dto.AdminDashboardDto;
import com.foodbridge.dto.AdminUserDto;
import com.foodbridge.dto.NgoResponse;
import com.foodbridge.dto.NgoVerifyDto;
import com.foodbridge.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardDto> getDashboard() {
        return ResponseEntity.ok(adminService.getDashboard());
    }

    @GetMapping("/users")
    public ResponseEntity<List<AdminUserDto>> getUsers() {
        return ResponseEntity.ok(adminService.getAllUsers());
    }

    @PutMapping("/users/{id}/status")
    public ResponseEntity<AdminUserDto> updateUserStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body
    ) {
        boolean enabled = body.getOrDefault("enabled", true);
        return ResponseEntity.ok(adminService.updateUserStatus(id, enabled));
    }

    @GetMapping("/ngos")
    public ResponseEntity<List<NgoResponse>> getAllNgos() {
        return ResponseEntity.ok(adminService.getAllNgos());
    }

    @PutMapping("/ngos/{id}/verify")
    public ResponseEntity<NgoResponse> verifyNgo(
            @PathVariable Long id,
            @RequestBody(required = false) NgoVerifyDto dto
    ) {
        return ResponseEntity.ok(adminService.verifyNgo(id, dto));
    }
}
