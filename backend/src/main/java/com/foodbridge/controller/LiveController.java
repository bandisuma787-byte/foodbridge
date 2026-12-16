package com.foodbridge.controller;

import com.foodbridge.entity.Donation;
import com.foodbridge.entity.DonationStatus;
import com.foodbridge.repository.DonationRepository;
import com.foodbridge.repository.NgoRepository;
import com.foodbridge.service.LiveEventService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/live")
public class LiveController {

    private final LiveEventService liveEventService;
    private final DonationRepository donationRepository;
    private final NgoRepository ngoRepository;

    public LiveController(LiveEventService liveEventService,
                          DonationRepository donationRepository,
                          NgoRepository ngoRepository) {
        this.liveEventService = liveEventService;
        this.donationRepository = donationRepository;
        this.ngoRepository = ngoRepository;
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamEvents() {
        return liveEventService.subscribe();
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getLiveStats() {
        List<Donation> all = donationRepository.findAllByOrderByCreatedAtDesc();
        long activeDonations = all.stream()
                .filter(d -> d.getStatus() == DonationStatus.AVAILABLE || d.getStatus() == DonationStatus.REQUESTED)
                .count();
        long deliveredCount = all.stream()
                .filter(d -> d.getStatus() == DonationStatus.DELIVERED)
                .count();
        long totalMealsRescued = all.stream()
                .filter(d -> d.getStatus() == DonationStatus.DELIVERED)
                .mapToLong(d -> d.getQuantity() != null ? d.getQuantity() : 0L)
                .sum();
        long verifiedNgos = ngoRepository.countByVerifiedTrue();

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("activeDonations", activeDonations);
        stats.put("deliveredCount", deliveredCount);
        stats.put("totalMealsRescued", totalMealsRescued);
        stats.put("verifiedNgos", verifiedNgos);
        stats.put("co2SavedKg", Math.round(totalMealsRescued * 1.25));
        return ResponseEntity.ok(stats);
    }
}
