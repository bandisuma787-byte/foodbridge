package com.foodbridge.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodbridge.dto.AiDescriptionRequest;
import com.foodbridge.dto.AiMatchRequest;
import com.foodbridge.dto.AiPriorityRequest;
import com.foodbridge.entity.Donation;
import com.foodbridge.entity.Ngo;
import com.foodbridge.exception.AiConfigurationException;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.repository.DonationRepository;
import com.foodbridge.repository.NgoRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class GeminiAiService {

    private final NgoRepository ngoRepository;
    private final DonationRepository donationRepository;
    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate;

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    @Value("${gemini.api.url:https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent}")
    private String geminiApiUrl;

    public GeminiAiService(NgoRepository ngoRepository,
                           DonationRepository donationRepository,
                           ObjectMapper objectMapper) {
        this.ngoRepository = ngoRepository;
        this.donationRepository = donationRepository;
        this.objectMapper = objectMapper;
        this.restTemplate = new RestTemplate();
    }

    public boolean isGeminiConfigured() {
        return geminiApiKey != null && !geminiApiKey.isBlank();
    }

    public Map<String, Object> matchNgos(AiMatchRequest request) {
        String foodName = request.getFoodName();
        String category = request.getCategory();
        Integer quantity = request.getQuantity();
        String unit = request.getUnit();
        String location = request.getLocation();
        String city = request.getCity();
        String status = request.getStatus();

        Donation donation = null;
        if (request.getDonationId() != null) {
            donation = donationRepository.findById(request.getDonationId())
                    .orElseThrow(() -> new ResourceNotFoundException("Donation not found with ID: " + request.getDonationId()));
            foodName = donation.getFoodName();
            category = donation.getCategory();
            quantity = donation.getQuantity();
            unit = donation.getUnit();
            location = donation.getLocation();
            city = donation.getCity();
            status = donation.getStatus().name();
        }

        if (foodName == null || foodName.isBlank() || category == null || category.isBlank()) {
            throw new BadRequestException("Provide either a valid donationId or foodName and category.");
        }

        List<Ngo> ngos = ngoRepository.findAllByOrderByCreatedAtDesc();
        if (ngos.isEmpty()) {
            return Map.of(
                    "configured", true,
                    "mode", isGeminiConfigured() ? "GEMINI" : "SMART_ENGINE",
                    "summary", "No NGOs are currently registered in the system to match against.",
                    "recommendations", List.of()
            );
        }

        if (!isGeminiConfigured()) {
            return smartMatchNgos(donation, foodName, category, quantity, location, city, ngos);
        }

        StringBuilder ngoListBuilder = new StringBuilder();
        for (Ngo ngo : ngos) {
            ngoListBuilder.append(String.format(
                    "- ngoId: %d | name: %s | city: %s | address: %s | capacityPerDay: %d | serviceAreas: %s | preferredCategories: %s | verified: %s%n",
                    ngo.getId(),
                    ngo.getOrganizationName(),
                    ngo.getCity(),
                    ngo.getAddress(),
                    ngo.getCapacityPerDay(),
                    ngo.getServiceAreas() != null ? ngo.getServiceAreas() : "Not specified",
                    ngo.getPreferredCategories() != null ? ngo.getPreferredCategories() : "All",
                    Boolean.TRUE.equals(ngo.getVerified())
            ));
        }

        String prompt = String.format("""
                You are an AI food rescue logistics coordinator for FoodBridge.
                Analyze the following food donation and rank the top 3 most suitable NGOs from the list below.
                Prioritize verified NGOs, proximity (matching city/service areas), category alignment, and sufficient daily capacity.

                DONATION DETAILS:
                - Food: %s
                - Category: %s
                - Quantity: %s %s
                - Location: %s
                - City: %s
                - Availability Status: %s

                REGISTERED NGOS:
                %s

                Respond ONLY with valid JSON (no markdown fences) matching this exact structure:
                {
                  "summary": "Brief 1-2 sentence overview of the matching analysis",
                  "recommendations": [
                    {
                      "ngoId": 1,
                      "organizationName": "NGO Name",
                      "matchScore": 95,
                      "verified": true,
                      "reason": "Clear explanation of why this NGO is a strong match based on location, capacity, and food category"
                    }
                  ]
                }
                """,
                foodName,
                category,
                quantity != null ? quantity : 50,
                unit != null ? unit : "meals",
                location != null ? location : "Not specified",
                city != null ? city : "Not specified",
                status != null ? status : "AVAILABLE",
                ngoListBuilder
        );

        String rawText = callGemini(prompt);
        Map<String, Object> parsed = parseJsonObject(rawText);
        parsed.put("configured", true);
        parsed.put("mode", "GEMINI");
        if (donation != null) {
            parsed.put("donationId", donation.getId());
        }
        return parsed;
    }

    public Map<String, Object> generateDescription(AiDescriptionRequest request) {
        if (!isGeminiConfigured()) {
            return smartGenerateDescription(request);
        }

        String prompt = String.format("""
                You are an assistant for FoodBridge, a food donation platform connecting surplus food donors with NGOs.
                Write a clear, concise, helpful food donation description (2-3 sentences, max 60 words) for NGOs inspecting this listing.
                Include practical details about freshness, packaging suitability, and handling without inventing unverified claims.

                Food Name: %s
                Category: %s
                Quantity: %s %s
                Additional Notes: %s

                Respond ONLY with valid JSON (no markdown fences):
                {
                  "description": "Your generated food donation description here."
                }
                """,
                request.getFoodName(),
                request.getCategory(),
                request.getQuantity() != null ? request.getQuantity() : "Not specified",
                request.getUnit() != null ? request.getUnit() : "meals",
                request.getAdditionalNotes() != null && !request.getAdditionalNotes().isBlank()
                        ? request.getAdditionalNotes() : "None"
        );

        String rawText = callGemini(prompt);
        Map<String, Object> parsed = parseJsonObject(rawText);
        parsed.put("configured", true);
        parsed.put("mode", "GEMINI");
        return parsed;
    }

    @Transactional
    public Map<String, Object> analyzeDonationPriority(AiPriorityRequest request) {
        Donation donation = null;
        String foodName = request.getFoodName();
        String category = request.getCategory();
        Integer quantity = request.getQuantity();
        String unit = request.getUnit();
        String expiryDate = request.getExpiryDate();
        String status = request.getStatus();

        if (request.getDonationId() != null) {
            donation = donationRepository.findById(request.getDonationId())
                    .orElseThrow(() -> new ResourceNotFoundException("Donation not found with ID: " + request.getDonationId()));
            foodName = donation.getFoodName();
            category = donation.getCategory();
            quantity = donation.getQuantity();
            unit = donation.getUnit();
            expiryDate = donation.getExpiryDate().toString();
            status = donation.getStatus().name();
        }

        if (expiryDate == null || expiryDate.isBlank()) {
            throw new BadRequestException("Provide either a donationId or expiryDate to analyze priority.");
        }

        Map<String, Object> parsed;
        if (!isGeminiConfigured()) {
            parsed = smartAnalyzePriority(foodName, category, quantity, expiryDate);
        } else {
            String prompt = String.format("""
                    You are a food safety and logistics AI for FoodBridge.
                    Evaluate the urgency and distribution priority of this food donation based on current time, expiry time, perishability of the food category, quantity, and availability status.

                    Current Date/Time: %s
                    Food Name: %s
                    Category: %s
                    Quantity: %s %s
                    Expiry Date/Time: %s
                    Availability Status: %s

                    Priority levels: CRITICAL (expires within 4 hours or highly perishable large batch), HIGH (expires within 12 hours), MEDIUM (expires within 24-48 hours), LOW (non-perishable or >48 hours).

                    Respond ONLY with valid JSON (no markdown fences):
                    {
                      "priority": "HIGH",
                      "urgencyScore": 85,
                      "reason": "Clear 1-2 sentence explanation referencing expiry window, food category perishability, and quantity.",
                      "recommendedAction": "Specific actionable pickup advice for donor and NGO."
                    }
                    """,
                    LocalDateTime.now(),
                    foodName != null ? foodName : "Surplus Food",
                    category != null ? category : "Cooked Meals",
                    quantity != null ? quantity : 50,
                    unit != null ? unit : "meals",
                    expiryDate,
                    status != null ? status : "AVAILABLE"
            );

            String rawText = callGemini(prompt);
            parsed = parseJsonObject(rawText);
            parsed.put("configured", true);
            parsed.put("mode", "GEMINI");
        }

        if (donation != null) {
            Object prio = parsed.get("priority");
            Object reason = parsed.get("reason");
            if (prio != null) {
                donation.setAiPriority(prio.toString().toUpperCase());
            }
            if (reason != null) {
                donation.setAiPriorityReason(reason.toString());
            }
            donationRepository.save(donation);
            parsed.put("donationId", donation.getId());
        }

        return parsed;
    }

    private Map<String, Object> smartMatchNgos(Donation donation,
                                               String foodName,
                                               String category,
                                               Integer quantity,
                                               String location,
                                               String city,
                                               List<Ngo> ngos) {
        int qty = quantity != null ? quantity : 50;
        String normCity = city != null ? city.trim().toLowerCase() : "";
        String normLoc = location != null ? location.trim().toLowerCase() : "";
        String normCat = category != null ? category.trim().toLowerCase() : "";

        Double dLat = donation != null
                ? (donation.getLatitude() != null ? donation.getLatitude() : donation.getDonor().getLatitude())
                : null;
        Double dLng = donation != null
                ? (donation.getLongitude() != null ? donation.getLongitude() : donation.getDonor().getLongitude())
                : null;

        record ScoredNgo(Ngo ngo, int score, String reason) {}
        List<ScoredNgo> scored = new ArrayList<>();

        for (Ngo ngo : ngos) {
            int score = 40;
            List<String> reasons = new ArrayList<>();

            if (Boolean.TRUE.equals(ngo.getVerified())) {
                score += 22;
                reasons.add("Verified partner NGO");
            } else {
                reasons.add("Pending verification");
            }

            if (!normCity.isEmpty() && ngo.getCity() != null && ngo.getCity().toLowerCase().contains(normCity)) {
                score += 12;
                reasons.add("operates in " + ngo.getCity());
            }

            if (ngo.getServiceAreas() != null && !normLoc.isEmpty()) {
                for (String area : ngo.getServiceAreas().toLowerCase().split(",")) {
                    String trimmed = area.trim();
                    if (!trimmed.isEmpty() && normLoc.contains(trimmed)) {
                        score += 10;
                        reasons.add("covers " + area.trim());
                        break;
                    }
                }
            }

            if (ngo.getPreferredCategories() != null && ngo.getPreferredCategories().toLowerCase().contains(normCat)) {
                score += 10;
                reasons.add("accepts " + category);
            }

            if (ngo.getCapacityPerDay() != null && ngo.getCapacityPerDay() >= qty) {
                score += 6;
                reasons.add("capacity " + ngo.getCapacityPerDay() + "/day handles " + qty);
            }

            if (dLat != null && dLng != null && ngo.getLatitude() != null && ngo.getLongitude() != null) {
                double km = haversineKm(dLat, dLng, ngo.getLatitude(), ngo.getLongitude());
                if (km <= 6.0) {
                    score += 8;
                } else if (km <= 12.0) {
                    score += 4;
                }
                reasons.add(String.format(Locale.US, "%.1f km away", km));
            }

            score = Math.min(99, score);
            scored.add(new ScoredNgo(ngo, score, String.join(" • ", reasons) + "."));
        }

        scored.sort((a, b) -> Integer.compare(b.score(), a.score()));

        List<Map<String, Object>> recs = new ArrayList<>();
        for (int i = 0; i < Math.min(3, scored.size()); i++) {
            ScoredNgo s = scored.get(i);
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("ngoId", s.ngo().getId());
            item.put("organizationName", s.ngo().getOrganizationName());
            item.put("matchScore", s.score());
            item.put("verified", Boolean.TRUE.equals(s.ngo().getVerified()));
            item.put("reason", s.reason());
            recs.add(item);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("configured", true);
        result.put("mode", "SMART_ENGINE");
        result.put("summary", "Smart Logistics Engine ranked " + ngos.size() + " NGOs for " + foodName + " (" + qty + " units) by verification, category fit, capacity, and proximity.");
        result.put("recommendations", recs);
        if (donation != null) {
            result.put("donationId", donation.getId());
        }
        return result;
    }

    private Map<String, Object> smartGenerateDescription(AiDescriptionRequest request) {
        String qtyPart = request.getQuantity() != null
                ? request.getQuantity() + " " + (request.getUnit() != null ? request.getUnit() : "meals")
                : "Fresh surplus batch";
        String notesPart = (request.getAdditionalNotes() != null && !request.getAdditionalNotes().isBlank())
                ? " " + request.getAdditionalNotes().trim() + "."
                : "";
        String handling = switch (request.getCategory().toLowerCase()) {
            case "cooked meals" -> "Kept in clean, covered food-grade containers for prompt same-day distribution.";
            case "dairy", "fruits & vegetables" -> "Stored under chilled hygienic conditions to preserve freshness.";
            case "bakery" -> "Freshly packed in sealed trays, ideal for immediate community shelter distribution.";
            default -> "Sealed and ready for organized NGO pickup within the scheduled window.";
        };

        String description = String.format("%s of %s (%s) available for rescue. %s%s",
                qtyPart, request.getFoodName().trim(), request.getCategory(), handling, notesPart);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("configured", true);
        result.put("mode", "SMART_ENGINE");
        result.put("description", description.trim());
        return result;
    }

    private Map<String, Object> smartAnalyzePriority(String foodName, String category, Integer quantity, String expiryDateStr) {
        LocalDateTime expiry;
        try {
            expiry = LocalDateTime.parse(expiryDateStr.length() == 16 ? expiryDateStr + ":00" : expiryDateStr);
        } catch (Exception ex) {
            expiry = LocalDateTime.now().plusHours(8);
        }

        long hoursLeft = Duration.between(LocalDateTime.now(), expiry).toHours();
        boolean highPerishability = category != null && (
                category.equalsIgnoreCase("Cooked Meals") || category.equalsIgnoreCase("Dairy")
        );

        String priority;
        int score;
        String action;
        if (hoursLeft <= 4 || (highPerishability && hoursLeft <= 6)) {
            priority = "CRITICAL";
            score = 94;
            action = "Dispatch nearest verified NGO immediately with insulated transport.";
        } else if (hoursLeft <= 12 || (highPerishability && hoursLeft <= 18)) {
            priority = "HIGH";
            score = 82;
            action = "Assign a verified NGO within the next 2 hours to ensure safe consumption.";
        } else if (hoursLeft <= 36) {
            priority = "MEDIUM";
            score = 60;
            action = "Schedule standard same-day or next-morning NGO pickup.";
        } else {
            priority = "LOW";
            score = 35;
            action = "Include in regular weekly NGO redistribution route.";
        }

        String reason = String.format("%s (%s, %d units) has approximately %d hours remaining until expiry; classified as %s urgency.",
                foodName != null ? foodName : "Surplus Food",
                category != null ? category : "General",
                quantity != null ? quantity : 50,
                Math.max(0, hoursLeft),
                priority);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("configured", true);
        result.put("mode", "SMART_ENGINE");
        result.put("priority", priority);
        result.put("urgencyScore", score);
        result.put("reason", reason);
        result.put("recommendedAction", action);
        return result;
    }

    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 6371.0 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    private String callGemini(String prompt) {
        String url = geminiApiUrl + "?key=" + geminiApiKey.trim();

        Map<String, Object> payload = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))
                ),
                "generationConfig", Map.of(
                        "temperature", 0.4,
                        "maxOutputTokens", 1024
                )
        );

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(payload, headers);

        try {
            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.POST, entity, String.class);
            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                throw new RuntimeException("Gemini API returned an unexpected status: " + response.getStatusCode());
            }

            JsonNode root = objectMapper.readTree(response.getBody());
            JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
            if (textNode.isMissingNode() || textNode.asText().isBlank()) {
                throw new RuntimeException("Gemini API returned an empty response.");
            }
            return textNode.asText();
        } catch (HttpClientErrorException ex) {
            if (ex.getStatusCode() == HttpStatus.UNAUTHORIZED || ex.getStatusCode() == HttpStatus.FORBIDDEN
                    || ex.getStatusCode() == HttpStatus.BAD_REQUEST) {
                throw new AiConfigurationException("Gemini API request failed (" + ex.getStatusCode().value() + "): Please verify your GEMINI_API_KEY configuration.");
            }
            throw new RuntimeException("Gemini API communication error: " + ex.getMessage(), ex);
        } catch (RestClientException ex) {
            throw new RuntimeException("Could not reach Google Gemini API: " + ex.getMessage(), ex);
        } catch (Exception ex) {
            if (ex instanceof AiConfigurationException ace) {
                throw ace;
            }
            throw new RuntimeException("Failed to process Gemini API response: " + ex.getMessage(), ex);
        }
    }

    private Map<String, Object> parseJsonObject(String rawText) {
        String cleaned = stripCodeFences(rawText);
        try {
            return objectMapper.readValue(cleaned, new TypeReference<>() {});
        } catch (Exception ex) {
            int start = cleaned.indexOf('{');
            int end = cleaned.lastIndexOf('}');
            if (start >= 0 && end > start) {
                try {
                    return objectMapper.readValue(cleaned.substring(start, end + 1), new TypeReference<>() {});
                } catch (Exception ignored) {
                }
            }
            Map<String, Object> fallback = new LinkedHashMap<>();
            fallback.put("rawText", cleaned);
            return fallback;
        }
    }

    private String stripCodeFences(String text) {
        String trimmed = text.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }
}
