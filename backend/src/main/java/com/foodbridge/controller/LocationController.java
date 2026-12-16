package com.foodbridge.controller;

import com.foodbridge.dto.DonationResponse;
import com.foodbridge.dto.LocationUpdateDto;
import com.foodbridge.dto.NearbyDonorDto;
import com.foodbridge.dto.RouteResponseDto;
import com.foodbridge.service.LocationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/location")
public class LocationController {

    private final LocationService locationService;

    public LocationController(LocationService locationService) {
        this.locationService = locationService;
    }

    @PutMapping("/donor")
    public ResponseEntity<Map<String, Object>> updateDonorLocation(
            Authentication authentication,
            @Valid @RequestBody LocationUpdateDto dto
    ) {
        return ResponseEntity.ok(locationService.updateDonorLocation(authentication.getName(), dto));
    }

    @PutMapping("/ngo")
    public ResponseEntity<Map<String, Object>> updateNgoLocation(
            Authentication authentication,
            @Valid @RequestBody LocationUpdateDto dto
    ) {
        return ResponseEntity.ok(locationService.updateNgoLocation(authentication.getName(), dto));
    }

    @GetMapping("/maps-config")
    public ResponseEntity<Map<String, Object>> getMapsConfig() {
        return ResponseEntity.ok(locationService.getMapsConfig());
    }

    @GetMapping("/nearby-donations")
    public ResponseEntity<List<DonationResponse>> getNearbyDonations(
            Authentication authentication,
            @RequestParam(value = "lat", required = false) Double lat,
            @RequestParam(value = "lng", required = false) Double lng,
            @RequestParam(value = "radiusKm", required = false, defaultValue = "50") Double radiusKm,
            @RequestParam(value = "category", required = false) String category,
            @RequestParam(value = "search", required = false) String search
    ) {
        String email = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(locationService.getNearbyDonations(lat, lng, radiusKm, category, search, email));
    }

    @GetMapping("/nearby-donors")
    public ResponseEntity<List<NearbyDonorDto>> getNearbyDonors(
            Authentication authentication,
            @RequestParam(value = "lat", required = false) Double lat,
            @RequestParam(value = "lng", required = false) Double lng,
            @RequestParam(value = "radiusKm", required = false, defaultValue = "50") Double radiusKm
    ) {
        String email = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(locationService.getNearbyDonors(lat, lng, radiusKm, email));
    }

    @GetMapping("/route")
    public ResponseEntity<RouteResponseDto> getRoute(
            Authentication authentication,
            @RequestParam(value = "originLat", required = false) Double originLat,
            @RequestParam(value = "originLng", required = false) Double originLng,
            @RequestParam(value = "destLat", required = false) Double destLat,
            @RequestParam(value = "destLng", required = false) Double destLng,
            @RequestParam(value = "donationId", required = false) Long donationId
    ) {
        String email = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(locationService.getRoute(originLat, originLng, destLat, destLng, donationId, email));
    }
}
