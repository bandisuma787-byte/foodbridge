package com.foodbridge.dto;

import jakarta.validation.constraints.NotNull;

public class DonationRequestCreateDto {

    @NotNull(message = "Donation ID is required")
    private Long donationId;

    // Optional when NGO requests directly; required when Donor/Admin assigns an NGO
    private Long ngoId;

    private String notes;

    // Optional: NGO can request immediately as ACCEPTED or PENDING
    private String initialStatus;

    public Long getDonationId() { return donationId; }
    public void setDonationId(Long donationId) { this.donationId = donationId; }

    public Long getNgoId() { return ngoId; }
    public void setNgoId(Long ngoId) { this.ngoId = ngoId; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public String getInitialStatus() { return initialStatus; }
    public void setInitialStatus(String initialStatus) { this.initialStatus = initialStatus; }
}
