package com.foodbridge.controller;

import com.foodbridge.dto.AiDescriptionRequest;
import com.foodbridge.dto.AiMatchRequest;
import com.foodbridge.dto.AiPriorityRequest;
import com.foodbridge.service.GeminiAiService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final GeminiAiService geminiAiService;

    public AiController(GeminiAiService geminiAiService) {
        this.geminiAiService = geminiAiService;
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getAiStatus() {
        boolean geminiConfigured = geminiAiService.isGeminiConfigured();
        return ResponseEntity.ok(Map.of(
                "configured", true,
                "geminiConfigured", geminiConfigured,
                "mode", geminiConfigured ? "GEMINI" : "SMART_ENGINE",
                "message", geminiConfigured
                        ? "Google Gemini AI is configured and active."
                        : "Smart Logistics AI Engine is active (set GEMINI_API_KEY anytime to switch to Google Gemini LLM)."
        ));
    }

    @PostMapping("/match-ngos")
    public ResponseEntity<Map<String, Object>> matchNgos(@RequestBody AiMatchRequest request) {
        return ResponseEntity.ok(geminiAiService.matchNgos(request));
    }

    @PostMapping("/generate-description")
    public ResponseEntity<Map<String, Object>> generateDescription(@Valid @RequestBody AiDescriptionRequest request) {
        return ResponseEntity.ok(geminiAiService.generateDescription(request));
    }

    @PostMapping("/donation-priority")
    public ResponseEntity<Map<String, Object>> analyzePriority(@RequestBody AiPriorityRequest request) {
        return ResponseEntity.ok(geminiAiService.analyzeDonationPriority(request));
    }
}
