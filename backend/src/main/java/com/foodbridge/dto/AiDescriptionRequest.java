package com.foodbridge.dto;

import jakarta.validation.constraints.NotBlank;

public class AiDescriptionRequest {

    @NotBlank(message = "Food name is required")
    private String foodName;

    @NotBlank(message = "Food category is required")
    private String category;

    private Integer quantity;
    private String unit;
    private String additionalNotes;

    public String getFoodName() { return foodName; }
    public void setFoodName(String foodName) { this.foodName = foodName; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public String getAdditionalNotes() { return additionalNotes; }
    public void setAdditionalNotes(String additionalNotes) { this.additionalNotes = additionalNotes; }
}
