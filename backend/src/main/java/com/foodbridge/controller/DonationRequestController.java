package com.foodbridge.controller;

import com.foodbridge.dto.DonationRequestCreateDto;
import com.foodbridge.dto.DonationRequestStatusDto;
import com.foodbridge.dto.DonationRequestViewDto;
import com.foodbridge.service.DonationRequestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/requests")
public class DonationRequestController {

    private final DonationRequestService requestService;

    public DonationRequestController(DonationRequestService requestService) {
        this.requestService = requestService;
    }

    @PostMapping
    public ResponseEntity<DonationRequestViewDto> createRequest(
            Authentication authentication,
            @Valid @RequestBody DonationRequestCreateDto dto
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(requestService.createRequest(authentication.getName(), dto));
    }

    @GetMapping
    public ResponseEntity<List<DonationRequestViewDto>> getRequests(Authentication authentication) {
        return ResponseEntity.ok(requestService.getRequestsForCurrentUser(authentication.getName()));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<DonationRequestViewDto> updateRequestStatus(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody DonationRequestStatusDto dto
    ) {
        return ResponseEntity.ok(requestService.updateRequestStatus(id, authentication.getName(), dto));
    }
}
