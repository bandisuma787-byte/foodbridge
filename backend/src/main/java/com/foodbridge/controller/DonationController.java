package com.foodbridge.controller;

import com.foodbridge.dto.DonationResponse;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.service.DonationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/donations")
public class DonationController {

    private final DonationService donationService;

    public DonationController(DonationService donationService) {
        this.donationService = donationService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DonationResponse> createDonation(
            Authentication authentication,
            @RequestParam("foodName") String foodName,
            @RequestParam("category") String category,
            @RequestParam("quantity") Integer quantity,
            @RequestParam(value = "unit", required = false, defaultValue = "meals") String unit,
            @RequestParam("description") String description,
            @RequestParam("location") String location,
            @RequestParam(value = "city", required = false) String city,
            @RequestParam(value = "latitude", required = false) Double latitude,
            @RequestParam(value = "longitude", required = false) Double longitude,
            @RequestParam("expiryDate") String expiryDate,
            @RequestParam("pickupTime") String pickupTime,
            @RequestParam(value = "image", required = false) MultipartFile image
    ) {
        validateRequiredText(foodName, "Food name");
        validateRequiredText(category, "Category");
        validateRequiredText(description, "Description");
        validateRequiredText(location, "Location");
        validateRequiredText(pickupTime, "Pickup time");

        LocalDateTime parsedExpiry = parseExpiryDate(expiryDate);
        DonationResponse created = donationService.createDonation(
                authentication.getName(),
                foodName,
                category,
                quantity,
                unit,
                description,
                location,
                city,
                latitude,
                longitude,
                parsedExpiry,
                pickupTime,
                image
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<List<DonationResponse>> getDonations(
            @RequestParam(value = "location", required = false) String location,
            @RequestParam(value = "category", required = false) String category,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "search", required = false) String search
    ) {
        return ResponseEntity.ok(donationService.getDonations(location, category, status, search));
    }

    @GetMapping("/my")
    public ResponseEntity<List<DonationResponse>> getMyDonations(Authentication authentication) {
        return ResponseEntity.ok(donationService.getMyDonations(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DonationResponse> getDonationById(@PathVariable Long id) {
        return ResponseEntity.ok(donationService.getDonationById(id));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DonationResponse> updateDonationMultipart(
            @PathVariable Long id,
            Authentication authentication,
            @RequestParam(value = "foodName", required = false) String foodName,
            @RequestParam(value = "category", required = false) String category,
            @RequestParam(value = "quantity", required = false) Integer quantity,
            @RequestParam(value = "unit", required = false) String unit,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "location", required = false) String location,
            @RequestParam(value = "city", required = false) String city,
            @RequestParam(value = "latitude", required = false) Double latitude,
            @RequestParam(value = "longitude", required = false) Double longitude,
            @RequestParam(value = "expiryDate", required = false) String expiryDate,
            @RequestParam(value = "pickupTime", required = false) String pickupTime,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "image", required = false) MultipartFile image
    ) {
        LocalDateTime parsedExpiry = (expiryDate != null && !expiryDate.isBlank()) ? parseExpiryDate(expiryDate) : null;
        return ResponseEntity.ok(donationService.updateDonation(
                id, authentication.getName(),
                foodName, category, quantity, unit, description,
                location, city, latitude, longitude, parsedExpiry, pickupTime, status, image
        ));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DonationResponse> updateDonationJson(
            @PathVariable Long id,
            Authentication authentication,
            @RequestBody Map<String, Object> body
    ) {
        String foodName = asString(body.get("foodName"));
        String category = asString(body.get("category"));
        Integer quantity = body.get("quantity") != null ? Integer.valueOf(body.get("quantity").toString()) : null;
        String unit = asString(body.get("unit"));
        String description = asString(body.get("description"));
        String location = asString(body.get("location"));
        String city = asString(body.get("city"));
        Double latitude = body.get("latitude") != null ? Double.valueOf(body.get("latitude").toString()) : null;
        Double longitude = body.get("longitude") != null ? Double.valueOf(body.get("longitude").toString()) : null;
        String expiryStr = asString(body.get("expiryDate"));
        LocalDateTime parsedExpiry = (expiryStr != null && !expiryStr.isBlank()) ? parseExpiryDate(expiryStr) : null;
        String pickupTime = asString(body.get("pickupTime"));
        String status = asString(body.get("status"));

        return ResponseEntity.ok(donationService.updateDonation(
                id, authentication.getName(),
                foodName, category, quantity, unit, description,
                location, city, latitude, longitude, parsedExpiry, pickupTime, status, null
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteDonation(@PathVariable Long id, Authentication authentication) {
        donationService.deleteOrCancelDonation(id, authentication.getName());
        return ResponseEntity.ok(Map.of("message", "Donation deleted successfully."));
    }

    private void validateRequiredText(String value, String fieldLabel) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException(fieldLabel + " is required.");
        }
    }

    private LocalDateTime parseExpiryDate(String value) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException("Expiry date is required.");
        }
        try {
            String trimmed = value.trim();
            if (trimmed.length() == 16) {
                trimmed = trimmed + ":00";
            }
            return LocalDateTime.parse(trimmed);
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid expiry date format. Expected ISO format yyyy-MM-ddTHH:mm.");
        }
    }

    private String asString(Object obj) {
        return obj != null ? obj.toString() : null;
    }
}
