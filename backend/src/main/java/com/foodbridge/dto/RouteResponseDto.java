package com.foodbridge.dto;

import java.util.List;
import java.util.Map;

public class RouteResponseDto {
    private Double originLatitude;
    private Double originLongitude;
    private Double destinationLatitude;
    private Double destinationLongitude;
    private String destinationLabel;
    private Double distanceKm;
    private String distanceText;
    private String durationText;
    private Long durationSeconds;
    private String routeSummary;
    private String encodedPolyline;
    private List<Map<String, Double>> path;
    private List<String> steps;
    private String googleMapsNavigationUrl;
    private boolean mapsApiConfigured;
    private String statusMessage;

    public Double getOriginLatitude() { return originLatitude; }
    public void setOriginLatitude(Double originLatitude) { this.originLatitude = originLatitude; }

    public Double getOriginLongitude() { return originLongitude; }
    public void setOriginLongitude(Double originLongitude) { this.originLongitude = originLongitude; }

    public Double getDestinationLatitude() { return destinationLatitude; }
    public void setDestinationLatitude(Double destinationLatitude) { this.destinationLatitude = destinationLatitude; }

    public Double getDestinationLongitude() { return destinationLongitude; }
    public void setDestinationLongitude(Double destinationLongitude) { this.destinationLongitude = destinationLongitude; }

    public String getDestinationLabel() { return destinationLabel; }
    public void setDestinationLabel(String destinationLabel) { this.destinationLabel = destinationLabel; }

    public Double getDistanceKm() { return distanceKm; }
    public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }

    public String getDistanceText() { return distanceText; }
    public void setDistanceText(String distanceText) { this.distanceText = distanceText; }

    public String getDurationText() { return durationText; }
    public void setDurationText(String durationText) { this.durationText = durationText; }

    public Long getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(Long durationSeconds) { this.durationSeconds = durationSeconds; }

    public String getRouteSummary() { return routeSummary; }
    public void setRouteSummary(String routeSummary) { this.routeSummary = routeSummary; }

    public String getEncodedPolyline() { return encodedPolyline; }
    public void setEncodedPolyline(String encodedPolyline) { this.encodedPolyline = encodedPolyline; }

    public List<Map<String, Double>> getPath() { return path; }
    public void setPath(List<Map<String, Double>> path) { this.path = path; }

    public List<String> getSteps() { return steps; }
    public void setSteps(List<String> steps) { this.steps = steps; }

    public String getGoogleMapsNavigationUrl() { return googleMapsNavigationUrl; }
    public void setGoogleMapsNavigationUrl(String googleMapsNavigationUrl) { this.googleMapsNavigationUrl = googleMapsNavigationUrl; }

    public boolean isMapsApiConfigured() { return mapsApiConfigured; }
    public void setMapsApiConfigured(boolean mapsApiConfigured) { this.mapsApiConfigured = mapsApiConfigured; }

    public String getStatusMessage() { return statusMessage; }
    public void setStatusMessage(String statusMessage) { this.statusMessage = statusMessage; }
}
