package com.foodbridge.dto;

import com.foodbridge.entity.RequestStatus;
import jakarta.validation.constraints.NotNull;

public class DonationRequestStatusDto {

    @NotNull(message = "Status is required")
    private RequestStatus status;

    private String pickupNotes;
    private String remarks;

    public RequestStatus getStatus() { return status; }
    public void setStatus(RequestStatus status) { this.status = status; }

    public String getPickupNotes() { return pickupNotes; }
    public void setPickupNotes(String pickupNotes) { this.pickupNotes = pickupNotes; }

    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
}
