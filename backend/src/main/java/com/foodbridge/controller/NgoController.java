package com.foodbridge.controller;

import com.foodbridge.dto.NgoProfileUpdateDto;
import com.foodbridge.dto.NgoResponse;
import com.foodbridge.service.NgoService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ngos")
public class NgoController {

    private final NgoService ngoService;

    public NgoController(NgoService ngoService) {
        this.ngoService = ngoService;
    }

    @GetMapping
    public ResponseEntity<List<NgoResponse>> getAllNgos(
            @RequestParam(value = "verifiedOnly", defaultValue = "false") boolean verifiedOnly
    ) {
        return ResponseEntity.ok(ngoService.getAllNgos(verifiedOnly));
    }

    @GetMapping("/profile")
    public ResponseEntity<NgoResponse> getProfile(Authentication authentication) {
        return ResponseEntity.ok(ngoService.getMyProfile(authentication.getName()));
    }

    @PutMapping("/profile")
    public ResponseEntity<NgoResponse> updateProfile(
            Authentication authentication,
            @Valid @RequestBody NgoProfileUpdateDto dto
    ) {
        return ResponseEntity.ok(ngoService.updateMyProfile(authentication.getName(), dto));
    }
}
