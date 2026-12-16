package com.foodbridge.dto;

import java.util.List;
import java.util.Map;

public class AdminDashboardDto {
    private long totalDonors;
    private long totalNgos;
    private long verifiedNgos;
    private long pendingNgoVerifications;
    private long totalDonations;
    private long availableDonations;
    private long pendingDonations;
    private long completedDonations;
    private long cancelledDonations;
    private long totalQuantityDonated;
    private Map<String, Long> categoryDistribution;
    private Map<String, Long> statusBreakdown;
    private List<DonationResponse> recentDonations;

    public long getTotalDonors() { return totalDonors; }
    public void setTotalDonors(long totalDonors) { this.totalDonors = totalDonors; }

    public long getTotalNgos() { return totalNgos; }
    public void setTotalNgos(long totalNgos) { this.totalNgos = totalNgos; }

    public long getVerifiedNgos() { return verifiedNgos; }
    public void setVerifiedNgos(long verifiedNgos) { this.verifiedNgos = verifiedNgos; }

    public long getPendingNgoVerifications() { return pendingNgoVerifications; }
    public void setPendingNgoVerifications(long pendingNgoVerifications) { this.pendingNgoVerifications = pendingNgoVerifications; }

    public long getTotalDonations() { return totalDonations; }
    public void setTotalDonations(long totalDonations) { this.totalDonations = totalDonations; }

    public long getAvailableDonations() { return availableDonations; }
    public void setAvailableDonations(long availableDonations) { this.availableDonations = availableDonations; }

    public long getPendingDonations() { return pendingDonations; }
    public void setPendingDonations(long pendingDonations) { this.pendingDonations = pendingDonations; }

    public long getCompletedDonations() { return completedDonations; }
    public void setCompletedDonations(long completedDonations) { this.completedDonations = completedDonations; }

    public long getCancelledDonations() { return cancelledDonations; }
    public void setCancelledDonations(long cancelledDonations) { this.cancelledDonations = cancelledDonations; }

    public long getTotalQuantityDonated() { return totalQuantityDonated; }
    public void setTotalQuantityDonated(long totalQuantityDonated) { this.totalQuantityDonated = totalQuantityDonated; }

    public Map<String, Long> getCategoryDistribution() { return categoryDistribution; }
    public void setCategoryDistribution(Map<String, Long> categoryDistribution) { this.categoryDistribution = categoryDistribution; }

    public Map<String, Long> getStatusBreakdown() { return statusBreakdown; }
    public void setStatusBreakdown(Map<String, Long> statusBreakdown) { this.statusBreakdown = statusBreakdown; }

    public List<DonationResponse> getRecentDonations() { return recentDonations; }
    public void setRecentDonations(List<DonationResponse> recentDonations) { this.recentDonations = recentDonations; }
}
