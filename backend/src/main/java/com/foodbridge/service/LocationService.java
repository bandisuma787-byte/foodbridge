package com.foodbridge.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodbridge.dto.DonationResponse;
import com.foodbridge.dto.LocationUpdateDto;
import com.foodbridge.dto.NearbyDonorDto;
import com.foodbridge.dto.RouteResponseDto;
import com.foodbridge.entity.Donation;
import com.foodbridge.entity.DonationStatus;
import com.foodbridge.entity.Donor;
import com.foodbridge.entity.Ngo;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.repository.DonationRepository;
import com.foodbridge.repository.DonorRepository;
import com.foodbridge.repository.NgoRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class LocationService {

    private static final double EARTH_RADIUS_KM = 6371.0;

    private final DonorRepository donorRepository;
    private final NgoRepository ngoRepository;
    private final DonationRepository donationRepository;
    private final DonationService donationService;
    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate;

    @Value("${google.maps.api.key:}")
    private String googleMapsApiKey;

    public LocationService(DonorRepository donorRepository,
                           NgoRepository ngoRepository,
                           DonationRepository donationRepository,
                           DonationService donationService,
                           ObjectMapper objectMapper) {
        this.donorRepository = donorRepository;
        this.ngoRepository = ngoRepository;
        this.donationRepository = donationRepository;
        this.donationService = donationService;
        this.objectMapper = objectMapper;
        this.restTemplate = new RestTemplate();
    }

    @Transactional
    public Map<String, Object> updateDonorLocation(String userEmail, LocationUpdateDto dto) {
        Donor donor = donorRepository.findByUserEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Donor profile not found."));
        donor.setLatitude(dto.getLatitude());
        donor.setLongitude(dto.getLongitude());
        donor.setLocationUpdatedAt(LocalDateTime.now());
        donorRepository.save(donor);

        return Map.of(
                "donorId", donor.getId(),
                "latitude", donor.getLatitude(),
                "longitude", donor.getLongitude(),
                "locationUpdatedAt", donor.getLocationUpdatedAt().toString(),
                "message", "Donor GPS location updated successfully."
        );
    }

    @Transactional
    public Map<String, Object> updateNgoLocation(String userEmail, LocationUpdateDto dto) {
        Ngo ngo = ngoRepository.findByUserEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found."));
        ngo.setLatitude(dto.getLatitude());
        ngo.setLongitude(dto.getLongitude());
        ngo.setLocationUpdatedAt(LocalDateTime.now());
        ngoRepository.save(ngo);

        return Map.of(
                "ngoId", ngo.getId(),
                "latitude", ngo.getLatitude(),
                "longitude", ngo.getLongitude(),
                "locationUpdatedAt", ngo.getLocationUpdatedAt().toString(),
                "message", "NGO GPS location updated successfully."
        );
    }

    public Map<String, Object> getMapsConfig() {
        boolean configured = isMapsKeyConfigured();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("configured", configured);
        if (configured) {
            result.put("scriptUrl", "https://maps.googleapis.com/maps/api/js?key=" + googleMapsApiKey.trim() + "&libraries=places");
            result.put("message", "Google Maps API is configured.");
        } else {
            result.put("message", "Google Maps API key is not configured. Set GOOGLE_MAPS_API_KEY on the backend server to enable interactive Google Maps, driving times, and route polylines.");
        }
        return result;
    }

    public List<DonationResponse> getNearbyDonations(Double lat,
                                                     Double lng,
                                                     Double radiusKm,
                                                     String category,
                                                     String search,
                                                     String userEmail) {
        double[] origin = resolveOriginCoordinates(lat, lng, userEmail);
        double maxRadius = (radiusKm != null && radiusKm > 0) ? radiusKm : 50.0;

        List<Donation> available = donationRepository.searchDonations(null, category, DonationStatus.AVAILABLE, search);
        List<Donation> requested = donationRepository.searchDonations(null, category, DonationStatus.REQUESTED, search);

        List<Donation> combined = new ArrayList<>();
        combined.addAll(available);
        combined.addAll(requested);

        List<DonationResponse> nearby = new ArrayList<>();
        for (Donation d : combined) {
            DonationResponse resp = donationService.toResponse(d, false);
            if (resp.getLatitude() != null && resp.getLongitude() != null) {
                double dist = roundTwoDecimals(calculateDistanceKm(origin[0], origin[1], resp.getLatitude(), resp.getLongitude()));
                if (dist <= maxRadius) {
                    resp.setDistanceKm(dist);
                    resp.setDistanceText(dist + " km (straight-line)");
                    nearby.add(resp);
                }
            }
        }

        nearby.sort(Comparator.comparingDouble(DonationResponse::getDistanceKm));

        if (isMapsKeyConfigured() && !nearby.isEmpty()) {
            enrichDonationsWithDistanceMatrix(origin[0], origin[1], nearby);
        }

        return nearby;
    }

    public List<NearbyDonorDto> getNearbyDonors(Double lat,
                                                Double lng,
                                                Double radiusKm,
                                                String userEmail) {
        double[] origin = resolveOriginCoordinates(lat, lng, userEmail);
        double maxRadius = (radiusKm != null && radiusKm > 0) ? radiusKm : 50.0;

        List<Donor> donors = donorRepository.findAll();
        List<NearbyDonorDto> result = new ArrayList<>();

        for (Donor donor : donors) {
            if (donor.getLatitude() == null || donor.getLongitude() == null) {
                continue;
            }
            double dist = roundTwoDecimals(calculateDistanceKm(origin[0], origin[1], donor.getLatitude(), donor.getLongitude()));
            if (dist > maxRadius) {
                continue;
            }

            long availableCount = donationRepository.findByDonorIdOrderByCreatedAtDesc(donor.getId())
                    .stream()
                    .filter(d -> d.getStatus() == DonationStatus.AVAILABLE || d.getStatus() == DonationStatus.REQUESTED)
                    .count();

            NearbyDonorDto dto = new NearbyDonorDto();
            dto.setDonorId(donor.getId());
            dto.setOrganizationName(donor.getOrganizationName());
            dto.setDonorType(donor.getDonorType().name());
            dto.setPhone(donor.getUser().getPhone());
            dto.setAddress(donor.getAddress());
            dto.setCity(donor.getCity());
            dto.setLatitude(donor.getLatitude());
            dto.setLongitude(donor.getLongitude());
            dto.setDistanceKm(dist);
            dto.setDistanceText(dist + " km (straight-line)");
            dto.setAvailableDonationsCount(availableCount);
            dto.setLocationUpdatedAt(donor.getLocationUpdatedAt());
            result.add(dto);
        }

        result.sort(Comparator.comparingDouble(NearbyDonorDto::getDistanceKm));

        if (isMapsKeyConfigured() && !result.isEmpty()) {
            enrichDonorsWithDistanceMatrix(origin[0], origin[1], result);
        }

        return result;
    }

    public RouteResponseDto getRoute(Double originLat,
                                     Double originLng,
                                     Double destLat,
                                     Double destLng,
                                     Long donationId,
                                     String userEmail) {
        double[] origin = resolveOriginCoordinates(originLat, originLng, userEmail);

        String destLabel = "Donor Location";
        if (donationId != null) {
            Donation donation = donationRepository.findById(donationId)
                    .orElseThrow(() -> new ResourceNotFoundException("Donation not found with ID: " + donationId));
            Double dLat = donation.getLatitude() != null ? donation.getLatitude() : donation.getDonor().getLatitude();
            Double dLng = donation.getLongitude() != null ? donation.getLongitude() : donation.getDonor().getLongitude();
            if (dLat == null || dLng == null) {
                throw new BadRequestException("This donation does not have GPS coordinates saved yet.");
            }
            destLat = dLat;
            destLng = dLng;
            destLabel = donation.getDonor().getOrganizationName() + " - " + donation.getFoodName();
        }

        if (destLat == null || destLng == null) {
            throw new BadRequestException("Destination latitude and longitude (or donationId) are required.");
        }

        double straightDistance = roundTwoDecimals(calculateDistanceKm(origin[0], origin[1], destLat, destLng));

        RouteResponseDto route = new RouteResponseDto();
        route.setOriginLatitude(origin[0]);
        route.setOriginLongitude(origin[1]);
        route.setDestinationLatitude(destLat);
        route.setDestinationLongitude(destLng);
        route.setDestinationLabel(destLabel);
        route.setDistanceKm(straightDistance);
        route.setDistanceText(straightDistance + " km (straight-line)");
        route.setGoogleMapsNavigationUrl(String.format(
                Locale.US,
                "https://www.google.com/maps/dir/?api=1&origin=%.6f,%.6f&destination=%.6f,%.6f&travelmode=driving",
                origin[0], origin[1], destLat, destLng
        ));

        if (!isMapsKeyConfigured()) {
            route.setMapsApiConfigured(false);
            route.setStatusMessage("Google Maps API key is not configured on the backend. Set GOOGLE_MAPS_API_KEY to fetch live driving distance, travel time, and route steps.");
            route.setPath(List.of(
                    Map.of("lat", origin[0], "lng", origin[1]),
                    Map.of("lat", destLat, "lng", destLng)
            ));
            route.setSteps(List.of());
            return route;
        }

        try {
            String url = String.format(
                    Locale.US,
                    "https://maps.googleapis.com/maps/api/directions/json?origin=%.6f,%.6f&destination=%.6f,%.6f&mode=driving&alternatives=true&key=%s",
                    origin[0], origin[1], destLat, destLng, googleMapsApiKey.trim()
            );

            ResponseEntity<String> response = restTemplate.getForEntity(url, String.class);
            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                throw new RuntimeException("Directions API returned HTTP " + response.getStatusCode());
            }

            JsonNode root = objectMapper.readTree(response.getBody());
            String status = root.path("status").asText();
            if (!"OK".equals(status)) {
                String errorMsg = root.path("error_message").asText("Directions status: " + status);
                route.setMapsApiConfigured(true);
                route.setStatusMessage("Google Directions API returned " + status + ": " + errorMsg);
                route.setPath(List.of(
                        Map.of("lat", origin[0], "lng", origin[1]),
                        Map.of("lat", destLat, "lng", destLng)
                ));
                route.setSteps(List.of());
                return route;
            }

            JsonNode bestRoute = root.path("routes").path(0);
            JsonNode leg = bestRoute.path("legs").path(0);

            long meters = leg.path("distance").path("value").asLong(0);
            double drivingKm = meters > 0 ? roundTwoDecimals(meters / 1000.0) : straightDistance;

            route.setMapsApiConfigured(true);
            route.setDistanceKm(drivingKm);
            route.setDistanceText(leg.path("distance").path("text").asText(drivingKm + " km"));
            route.setDurationText(leg.path("duration").path("text").asText(null));
            route.setDurationSeconds(leg.path("duration").path("value").asLong(0));
            route.setRouteSummary(bestRoute.path("summary").asText("Best driving route"));

            String encodedPolyline = bestRoute.path("overview_polyline").path("points").asText("");
            route.setEncodedPolyline(encodedPolyline);
            route.setPath(!encodedPolyline.isBlank()
                    ? decodePolyline(encodedPolyline)
                    : List.of(Map.of("lat", origin[0], "lng", origin[1]), Map.of("lat", destLat, "lng", destLng)));

            List<String> stepsList = new ArrayList<>();
            for (JsonNode step : leg.path("steps")) {
                String htmlInstruction = step.path("html_instructions").asText("");
                String stepDist = step.path("distance").path("text").asText("");
                String clean = htmlInstruction.replaceAll("<[^>]*>", " ").replaceAll("\\s+", " ").trim();
                if (!clean.isBlank()) {
                    stepsList.add(stepDist.isBlank() ? clean : clean + " (" + stepDist + ")");
                }
            }
            route.setSteps(stepsList);
            route.setStatusMessage("Best driving route calculated via Google Directions API.");
            return route;
        } catch (RestClientException ex) {
            route.setMapsApiConfigured(true);
            route.setStatusMessage("Could not reach Google Directions API: " + ex.getMessage());
            route.setPath(List.of(
                    Map.of("lat", origin[0], "lng", origin[1]),
                    Map.of("lat", destLat, "lng", destLng)
            ));
            route.setSteps(List.of());
            return route;
        } catch (Exception ex) {
            route.setMapsApiConfigured(true);
            route.setStatusMessage("Failed to parse Google Directions response: " + ex.getMessage());
            route.setPath(List.of(
                    Map.of("lat", origin[0], "lng", origin[1]),
                    Map.of("lat", destLat, "lng", destLng)
            ));
            route.setSteps(List.of());
            return route;
        }
    }

    public double calculateDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS_KM * c;
    }

    private double[] resolveOriginCoordinates(Double lat, Double lng, String userEmail) {
        if (lat != null && lng != null) {
            if (lat < -90.0 || lat > 90.0 || lng < -180.0 || lng > 180.0) {
                throw new BadRequestException("Invalid GPS coordinates.");
            }
            return new double[]{lat, lng};
        }
        if (userEmail != null) {
            Optional<Ngo> ngoOpt = ngoRepository.findByUserEmail(userEmail);
            if (ngoOpt.isPresent() && ngoOpt.get().getLatitude() != null && ngoOpt.get().getLongitude() != null) {
                return new double[]{ngoOpt.get().getLatitude(), ngoOpt.get().getLongitude()};
            }
        }
        throw new BadRequestException("Please share your GPS location (allow browser location permission) to find nearby food and routes.");
    }

    private void enrichDonationsWithDistanceMatrix(double originLat, double originLng, List<DonationResponse> items) {
        int limit = Math.min(items.size(), 10);
        List<String> destCoords = new ArrayList<>();
        for (int i = 0; i < limit; i++) {
            DonationResponse d = items.get(i);
            destCoords.add(String.format(Locale.US, "%.6f,%.6f", d.getLatitude(), d.getLongitude()));
        }
        JsonNode elements = fetchDistanceMatrixElements(originLat, originLng, destCoords);
        if (elements == null) return;

        for (int i = 0; i < limit && i < elements.size(); i++) {
            JsonNode el = elements.get(i);
            if ("OK".equals(el.path("status").asText())) {
                long meters = el.path("distance").path("value").asLong(0);
                if (meters > 0) {
                    items.get(i).setDistanceKm(roundTwoDecimals(meters / 1000.0));
                }
                items.get(i).setDistanceText(el.path("distance").path("text").asText(items.get(i).getDistanceText()));
                items.get(i).setEstimatedTravelTime(el.path("duration").path("text").asText(null));
            }
        }
    }

    private void enrichDonorsWithDistanceMatrix(double originLat, double originLng, List<NearbyDonorDto> items) {
        int limit = Math.min(items.size(), 10);
        List<String> destCoords = new ArrayList<>();
        for (int i = 0; i < limit; i++) {
            NearbyDonorDto d = items.get(i);
            destCoords.add(String.format(Locale.US, "%.6f,%.6f", d.getLatitude(), d.getLongitude()));
        }
        JsonNode elements = fetchDistanceMatrixElements(originLat, originLng, destCoords);
        if (elements == null) return;

        for (int i = 0; i < limit && i < elements.size(); i++) {
            JsonNode el = elements.get(i);
            if ("OK".equals(el.path("status").asText())) {
                long meters = el.path("distance").path("value").asLong(0);
                if (meters > 0) {
                    items.get(i).setDistanceKm(roundTwoDecimals(meters / 1000.0));
                }
                items.get(i).setDistanceText(el.path("distance").path("text").asText(items.get(i).getDistanceText()));
                items.get(i).setEstimatedTravelTime(el.path("duration").path("text").asText(null));
            }
        }
    }

    private JsonNode fetchDistanceMatrixElements(double originLat, double originLng, List<String> destCoords) {
        try {
            String destinations = String.join("|", destCoords);
            String url = String.format(
                    Locale.US,
                    "https://maps.googleapis.com/maps/api/distancematrix/json?origins=%.6f,%.6f&destinations=%s&mode=driving&key=%s",
                    originLat, originLng, destinations, googleMapsApiKey.trim()
            );
            ResponseEntity<String> response = restTemplate.getForEntity(url, String.class);
            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                return null;
            }
            JsonNode root = objectMapper.readTree(response.getBody());
            if (!"OK".equals(root.path("status").asText())) {
                return null;
            }
            return root.path("rows").path(0).path("elements");
        } catch (Exception ex) {
            return null;
        }
    }

    private List<Map<String, Double>> decodePolyline(String encoded) {
        List<Map<String, Double>> poly = new ArrayList<>();
        int index = 0;
        int len = encoded.length();
        int lat = 0;
        int lng = 0;

        while (index < len) {
            int b, shift = 0, result = 0;
            do {
                b = encoded.charAt(index++) - 63;
                result |= (b & 0x1f) << shift;
                shift += 5;
            } while (b >= 0x20);
            int dlat = ((result & 1) != 0 ? ~(result >> 1) : (result >> 1));
            lat += dlat;

            shift = 0;
            result = 0;
            do {
                b = encoded.charAt(index++) - 63;
                result |= (b & 0x1f) << shift;
                shift += 5;
            } while (b >= 0x20);
            int dlng = ((result & 1) != 0 ? ~(result >> 1) : (result >> 1));
            lng += dlng;

            poly.add(Map.of("lat", lat / 1E5, "lng", lng / 1E5));
        }
        return poly;
    }

    private boolean isMapsKeyConfigured() {
        return googleMapsApiKey != null && !googleMapsApiKey.isBlank();
    }

    private double roundTwoDecimals(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
