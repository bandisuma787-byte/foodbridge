package com.foodbridge.service;

import com.foodbridge.dto.DonationRequestViewDto;
import com.foodbridge.dto.DonationResponse;
import com.foodbridge.dto.StatusHistoryDto;
import com.foodbridge.entity.*;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.exception.UnauthorizedException;
import com.foodbridge.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class DonationService {

    private final DonationRepository donationRepository;
    private final DonorRepository donorRepository;
    private final UserRepository userRepository;
    private final DonationRequestRepository donationRequestRepository;
    private final DonationStatusHistoryRepository historyRepository;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;
    private final LiveEventService liveEventService;

    public DonationService(DonationRepository donationRepository,
                           DonorRepository donorRepository,
                           UserRepository userRepository,
                           DonationRequestRepository donationRequestRepository,
                           DonationStatusHistoryRepository historyRepository,
                           FileStorageService fileStorageService,
                           NotificationService notificationService,
                           LiveEventService liveEventService) {
        this.donationRepository = donationRepository;
        this.donorRepository = donorRepository;
        this.userRepository = userRepository;
        this.donationRequestRepository = donationRequestRepository;
        this.historyRepository = historyRepository;
        this.fileStorageService = fileStorageService;
        this.notificationService = notificationService;
        this.liveEventService = liveEventService;
    }

    @Transactional
    public DonationResponse createDonation(String userEmail,
                                           String foodName,
                                           String category,
                                           Integer quantity,
                                           String unit,
                                           String description,
                                           String location,
                                           String city,
                                           Double latitude,
                                           Double longitude,
                                           LocalDateTime expiryDate,
                                           String pickupTime,
                                           MultipartFile image) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Donor donor = donorRepository.findByUserId(user.getId())
                .orElseThrow(() -> new BadRequestException("Only registered donors can create food donations."));

        if (quantity == null || quantity <= 0) {
            throw new BadRequestException("Quantity must be greater than zero.");
        }
        if (expiryDate == null) {
            throw new BadRequestException("Expiry date and time are required.");
        }

        Donation donation = new Donation();
        donation.setDonor(donor);
        donation.setFoodName(foodName.trim());
        donation.setCategory(category.trim());
        donation.setQuantity(quantity);
        donation.setUnit((unit != null && !unit.isBlank()) ? unit.trim() : "meals");
        donation.setDescription(description.trim());
        donation.setLocation(location.trim());
        donation.setCity((city != null && !city.isBlank()) ? city.trim() : donor.getCity());
        if (latitude != null && longitude != null) {
            validateCoordinates(latitude, longitude);
            donation.setLatitude(latitude);
            donation.setLongitude(longitude);
            donor.setLatitude(latitude);
            donor.setLongitude(longitude);
            donor.setLocationUpdatedAt(LocalDateTime.now());
            donorRepository.save(donor);
        } else if (donor.getLatitude() != null && donor.getLongitude() != null) {
            donation.setLatitude(donor.getLatitude());
            donation.setLongitude(donor.getLongitude());
        }
        donation.setExpiryDate(expiryDate);
        donation.setPickupTime(pickupTime.trim());
        donation.setStatus(DonationStatus.AVAILABLE);

        if (image != null && !image.isEmpty()) {
            donation.setImageUrl(fileStorageService.storeFile(image));
        }

        donation = donationRepository.save(donation);
        recordHistory(donation, null, DonationStatus.AVAILABLE.name(), user,
                "Donation listed by " + donor.getOrganizationName());

        String summary = donor.getOrganizationName() + " listed " + donation.getQuantity() + " "
                + donation.getUnit() + " of " + donation.getFoodName() + " in " + donation.getCity();
        notificationService.notifyVerifiedNgos("New Food Donation Available", summary, "DONATION_CREATED", donation.getId());
        liveEventService.broadcast("DONATION_CREATED", donation.getId(), "New Food Donation Listed", summary);

        return toResponse(donation, false);
    }

    public List<DonationResponse> getDonations(String location, String category, String status, String search) {
        DonationStatus parsedStatus = null;
        if (status != null && !status.isBlank() && !status.equalsIgnoreCase("ALL")) {
            try {
                parsedStatus = DonationStatus.valueOf(status.trim().toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("Invalid donation status: " + status);
            }
        }

        return donationRepository.searchDonations(location, category, parsedStatus, search)
                .stream()
                .map(d -> toResponse(d, false))
                .toList();
    }

    public List<DonationResponse> getMyDonations(String userEmail) {
        Donor donor = donorRepository.findByUserEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Donor profile not found."));
        return donationRepository.findByDonorIdOrderByCreatedAtDesc(donor.getId())
                .stream()
                .map(d -> toResponse(d, true))
                .toList();
    }

    public DonationResponse getDonationById(Long id) {
        Donation donation = donationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found with ID: " + id));
        return toResponse(donation, true);
    }

    @Transactional
    public DonationResponse updateDonation(Long id,
                                           String userEmail,
                                           String foodName,
                                           String category,
                                           Integer quantity,
                                           String unit,
                                           String description,
                                           String location,
                                           String city,
                                           Double latitude,
                                           Double longitude,
                                           LocalDateTime expiryDate,
                                           String pickupTime,
                                           String status,
                                           MultipartFile image) {
        Donation donation = donationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found with ID: " + id));
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        verifyCanModify(donation, currentUser);

        if (donation.getStatus() == DonationStatus.DELIVERED || donation.getStatus() == DonationStatus.PICKED_UP) {
            if (currentUser.getRole() != Role.ADMIN) {
                throw new BadRequestException("Donations that are already picked up or delivered cannot be edited.");
            }
        }

        String oldStatus = donation.getStatus().name();

        if (foodName != null && !foodName.isBlank()) donation.setFoodName(foodName.trim());
        if (category != null && !category.isBlank()) donation.setCategory(category.trim());
        if (quantity != null) {
            if (quantity <= 0) throw new BadRequestException("Quantity must be greater than zero.");
            donation.setQuantity(quantity);
        }
        if (unit != null && !unit.isBlank()) donation.setUnit(unit.trim());
        if (description != null && !description.isBlank()) donation.setDescription(description.trim());
        if (location != null && !location.isBlank()) donation.setLocation(location.trim());
        if (city != null && !city.isBlank()) donation.setCity(city.trim());
        if (latitude != null && longitude != null) {
            validateCoordinates(latitude, longitude);
            donation.setLatitude(latitude);
            donation.setLongitude(longitude);
        }
        if (expiryDate != null) donation.setExpiryDate(expiryDate);
        if (pickupTime != null && !pickupTime.isBlank()) donation.setPickupTime(pickupTime.trim());

        if (image != null && !image.isEmpty()) {
            String newImageUrl = fileStorageService.storeFile(image);
            fileStorageService.deleteFile(donation.getImageUrl());
            donation.setImageUrl(newImageUrl);
        }

        if (status != null && !status.isBlank()) {
            DonationStatus newStatus;
            try {
                newStatus = DonationStatus.valueOf(status.trim().toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("Invalid status: " + status);
            }
            if (newStatus != donation.getStatus()) {
                donation.setStatus(newStatus);
                if (newStatus == DonationStatus.CANCELLED) {
                    cancelOpenRequests(donation);
                }
                recordHistory(donation, oldStatus, newStatus.name(), currentUser, "Status updated by " + currentUser.getFullName());
            }
        } else {
            recordHistory(donation, oldStatus, donation.getStatus().name(), currentUser, "Donation details updated");
        }

        donation = donationRepository.save(donation);
        liveEventService.broadcast("DONATION_UPDATED", donation.getId(), "Donation Updated",
                donation.getFoodName() + " (" + donation.getStatus().name() + ")");
        return toResponse(donation, true);
    }

    @Transactional
    public void deleteOrCancelDonation(Long id, String userEmail) {
        Donation donation = donationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found with ID: " + id));
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        verifyCanModify(donation, currentUser);

        if ((donation.getStatus() == DonationStatus.PICKED_UP || donation.getStatus() == DonationStatus.DELIVERED)
                && currentUser.getRole() != Role.ADMIN) {
            throw new BadRequestException("Completed or in-transit donations cannot be deleted or cancelled.");
        }

        fileStorageService.deleteFile(donation.getImageUrl());
        donationRequestRepository.deleteByDonationId(donation.getId());
        historyRepository.deleteByDonationId(donation.getId());
        donationRepository.delete(donation);
    }

    public void recordHistory(Donation donation, String oldStatus, String newStatus, User user, String remarks) {
        DonationStatusHistory history = new DonationStatusHistory();
        history.setDonation(donation);
        history.setOldStatus(oldStatus);
        history.setNewStatus(newStatus);
        history.setChangedByUser(user);
        history.setRemarks(remarks);
        historyRepository.save(history);
    }

    public DonationResponse toResponse(Donation donation, boolean includeDetails) {
        DonationResponse dto = new DonationResponse();
        dto.setId(donation.getId());
        dto.setDonorId(donation.getDonor().getId());
        dto.setDonorUserId(donation.getDonor().getUser().getId());
        dto.setDonorName(donation.getDonor().getUser().getFullName());
        dto.setDonorOrganization(donation.getDonor().getOrganizationName());
        dto.setDonorType(donation.getDonor().getDonorType().name());
        dto.setDonorPhone(donation.getDonor().getUser().getPhone());
        dto.setFoodName(donation.getFoodName());
        dto.setCategory(donation.getCategory());
        dto.setQuantity(donation.getQuantity());
        dto.setUnit(donation.getUnit());
        dto.setDescription(donation.getDescription());
        dto.setLocation(donation.getLocation());
        dto.setCity(donation.getCity());
        dto.setLatitude(donation.getLatitude() != null ? donation.getLatitude() : donation.getDonor().getLatitude());
        dto.setLongitude(donation.getLongitude() != null ? donation.getLongitude() : donation.getDonor().getLongitude());
        dto.setExpiryDate(donation.getExpiryDate());
        dto.setPickupTime(donation.getPickupTime());
        dto.setImageUrl(donation.getImageUrl());
        dto.setStatus(donation.getStatus());
        dto.setAiPriority(donation.getAiPriority());
        dto.setAiPriorityReason(donation.getAiPriorityReason());
        dto.setCreatedAt(donation.getCreatedAt());
        dto.setUpdatedAt(donation.getUpdatedAt());

        if (includeDetails) {
            List<StatusHistoryDto> historyDtos = historyRepository.findByDonationIdOrderByChangedAtAsc(donation.getId())
                    .stream()
                    .map(h -> {
                        StatusHistoryDto sh = new StatusHistoryDto();
                        sh.setId(h.getId());
                        sh.setOldStatus(h.getOldStatus());
                        sh.setNewStatus(h.getNewStatus());
                        sh.setChangedByName(h.getChangedByUser() != null ? h.getChangedByUser().getFullName() : "System");
                        sh.setRemarks(h.getRemarks());
                        sh.setChangedAt(h.getChangedAt());
                        return sh;
                    })
                    .toList();
            dto.setStatusHistory(historyDtos);

            List<DonationRequestViewDto> requestDtos = donationRequestRepository
                    .findByDonationIdOrderByRequestedAtDesc(donation.getId())
                    .stream()
                    .map(DonationRequestService::toViewDto)
                    .toList();
            dto.setRequests(requestDtos);
        }

        return dto;
    }

    private void validateCoordinates(Double latitude, Double longitude) {
        if (latitude < -90.0 || latitude > 90.0 || longitude < -180.0 || longitude > 180.0) {
            throw new BadRequestException("Invalid GPS coordinates. Latitude must be [-90, 90] and Longitude [-180, 180].");
        }
    }

    private void verifyCanModify(Donation donation, User currentUser) {
        boolean isOwner = donation.getDonor().getUser().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new UnauthorizedException("You are not authorized to modify this donation.");
        }
    }

    private void cancelOpenRequests(Donation donation) {
        List<DonationRequest> requests = donationRequestRepository.findByDonationIdOrderByRequestedAtDesc(donation.getId());
        for (DonationRequest req : requests) {
            if (req.getStatus() == RequestStatus.PENDING || req.getStatus() == RequestStatus.ACCEPTED) {
                req.setStatus(RequestStatus.CANCELLED);
                donationRequestRepository.save(req);
            }
        }
    }
}
