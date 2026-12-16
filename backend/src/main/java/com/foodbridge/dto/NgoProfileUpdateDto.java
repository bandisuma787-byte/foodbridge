package com.foodbridge.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public class NgoProfileUpdateDto {

    @NotBlank(message = "Organization name is required")
    private String organizationName;

    @NotBlank(message = "Address is required")
    private String address;

    @NotBlank(message = "City is required")
    private String city;

    @NotBlank(message = "Phone is required")
    private String phone;

    @Min(value = 1, message = "Daily capacity must be at least 1")
    private Integer capacityPerDay;

    private String serviceAreas;
    private String preferredCategories;
    private Double latitude;
    private Double longitude;

    public String getOrganizationName() { return organizationName; }
    public void setOrganizationName(String organizationName) { this.organizationName = organizationName; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public Integer getCapacityPerDay() { return capacityPerDay; }
    public void setCapacityPerDay(Integer capacityPerDay) { this.capacityPerDay = capacityPerDay; }

    public String getServiceAreas() { return serviceAreas; }
    public void setServiceAreas(String serviceAreas) { this.serviceAreas = serviceAreas; }

    public String getPreferredCategories() { return preferredCategories; }
    public void setPreferredCategories(String preferredCategories) { this.preferredCategories = preferredCategories; }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
}
