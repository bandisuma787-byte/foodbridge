package com.foodbridge.service;

import com.foodbridge.dto.AdminDashboardDto;
import com.foodbridge.dto.AdminUserDto;
import com.foodbridge.dto.DonationResponse;
import com.foodbridge.dto.NgoResponse;
import com.foodbridge.dto.NgoVerifyDto;
import com.foodbridge.entity.*;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final DonorRepository donorRepository;
    private final NgoRepository ngoRepository;
    private final DonationRepository donationRepository;
    private final DonationService donationService;
    private final NgoService ngoService;
    private final NotificationService notificationService;
    private final LiveEventService liveEventService;

    public AdminService(UserRepository userRepository,
                        DonorRepository donorRepository,
                        NgoRepository ngoRepository,
                        DonationRepository donationRepository,
                        DonationService donationService,
                        NgoService ngoService,
                        NotificationService notificationService,
                        LiveEventService liveEventService) {
        this.userRepository = userRepository;
        this.donorRepository = donorRepository;
        this.ngoRepository = ngoRepository;
        this.donationRepository = donationRepository;
        this.donationService = donationService;
        this.ngoService = ngoService;
        this.notificationService = notificationService;
        this.liveEventService = liveEventService;
    }

    public AdminDashboardDto getDashboard() {
        AdminDashboardDto dto = new AdminDashboardDto();
        dto.setTotalDonors(userRepository.countByRole(Role.DONOR));
        dto.setTotalNgos(userRepository.countByRole(Role.NGO));
        dto.setVerifiedNgos(ngoRepository.countByVerifiedTrue());
        dto.setPendingNgoVerifications(ngoRepository.countByVerifiedFalse());

        List<Donation> allDonations = donationRepository.findAllByOrderByCreatedAtDesc();
        dto.setTotalDonations(allDonations.size());

        long available = 0;
        long pending = 0;
        long completed = 0;
        long cancelled = 0;
        long totalQty = 0;
        Map<String, Long> categoryMap = new LinkedHashMap<>();
        Map<String, Long> statusMap = new LinkedHashMap<>();

        for (Donation d : allDonations) {
            totalQty += (d.getQuantity() != null ? d.getQuantity() : 0);
            categoryMap.merge(d.getCategory(), 1L, Long::sum);
            statusMap.merge(d.getStatus().name(), 1L, Long::sum);

            switch (d.getStatus()) {
                case AVAILABLE -> available++;
                case REQUESTED, ACCEPTED, PICKED_UP -> pending++;
                case DELIVERED -> completed++;
                case CANCELLED, EXPIRED -> cancelled++;
            }
        }

        dto.setAvailableDonations(available);
        dto.setPendingDonations(pending + available);
        dto.setCompletedDonations(completed);
        dto.setCancelledDonations(cancelled);
        dto.setTotalQuantityDonated(totalQty);
        dto.setCategoryDistribution(categoryMap);
        dto.setStatusBreakdown(statusMap);

        List<DonationResponse> recent = allDonations.stream()
                .limit(10)
                .map(d -> donationService.toResponse(d, false))
                .toList();
        dto.setRecentDonations(recent);

        return dto;
    }

    public List<AdminUserDto> getAllUsers() {
        List<User> users = userRepository.findAllByOrderByCreatedAtDesc();
        return users.stream().map(this::toAdminUserDto).toList();
    }

    public List<NgoResponse> getAllNgos() {
        return ngoService.getAllNgos(false);
    }

    @Transactional
    public NgoResponse verifyNgo(Long ngoId, NgoVerifyDto dto) {
        Ngo ngo = ngoRepository.findById(ngoId)
                .orElseThrow(() -> new ResourceNotFoundException("NGO not found with ID: " + ngoId));

        boolean verified = dto != null && dto.getVerified() != null ? dto.getVerified() : true;
        ngo.setVerified(verified);
        ngo.setVerificationNotes(dto != null && dto.getVerificationNotes() != null && !dto.getVerificationNotes().isBlank()
                ? dto.getVerificationNotes().trim()
                : (verified ? "Verified by FoodBridge Admin" : "Verification revoked by Admin"));
        ngo.setVerifiedAt(verified ? LocalDateTime.now() : null);

        ngo = ngoRepository.save(ngo);
        notificationService.notifyUser(
                ngo.getUser(),
                verified ? "NGO Account Verified" : "NGO Verification Updated",
                verified
                        ? "Congratulations! Your NGO (" + ngo.getOrganizationName() + ") is now verified and can claim food donations."
                        : "Your NGO verification status was updated by an administrator.",
                "NGO_VERIFIED",
                null
        );
        liveEventService.broadcast(
                "NGO_VERIFIED",
                null,
                verified ? "NGO Verified" : "NGO Verification Updated",
                ngo.getOrganizationName() + (verified ? " is now a verified FoodBridge partner." : " verification updated.")
        );
        return ngoService.toResponse(ngo);
    }

    @Transactional
    public AdminUserDto updateUserStatus(Long userId, boolean enabled) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));
        if (user.getRole() == Role.ADMIN && !enabled) {
            throw new BadRequestException("Admin accounts cannot be disabled.");
        }
        user.setEnabled(enabled);
        user = userRepository.save(user);
        return toAdminUserDto(user);
    }

    private AdminUserDto toAdminUserDto(User user) {
        AdminUserDto dto = new AdminUserDto();
        dto.setId(user.getId());
        dto.setFullName(user.getFullName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setAddress(user.getAddress());
        dto.setCity(user.getCity());
        dto.setRole(user.getRole());
        dto.setEnabled(user.getEnabled());
        dto.setCreatedAt(user.getCreatedAt());

        if (user.getRole() == Role.DONOR) {
            donorRepository.findByUserId(user.getId()).ifPresent(donor -> {
                dto.setDonorId(donor.getId());
                dto.setOrganizationName(donor.getOrganizationName());
                dto.setDonorType(donor.getDonorType().name());
            });
        } else if (user.getRole() == Role.NGO) {
            ngoRepository.findByUserId(user.getId()).ifPresent(ngo -> {
                dto.setNgoId(ngo.getId());
                dto.setOrganizationName(ngo.getOrganizationName());
                dto.setRegistrationNumber(ngo.getRegistrationNumber());
                dto.setNgoVerified(ngo.getVerified());
            });
        }

        return dto;
    }
}
