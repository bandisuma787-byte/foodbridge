package com.foodbridge.service;

import com.foodbridge.dto.NgoProfileUpdateDto;
import com.foodbridge.dto.NgoResponse;
import com.foodbridge.entity.Ngo;
import com.foodbridge.entity.RequestStatus;
import com.foodbridge.entity.User;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.repository.DonationRequestRepository;
import com.foodbridge.repository.NgoRepository;
import com.foodbridge.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NgoService {

    private final NgoRepository ngoRepository;
    private final UserRepository userRepository;
    private final DonationRequestRepository donationRequestRepository;

    public NgoService(NgoRepository ngoRepository,
                      UserRepository userRepository,
                      DonationRequestRepository donationRequestRepository) {
        this.ngoRepository = ngoRepository;
        this.userRepository = userRepository;
        this.donationRequestRepository = donationRequestRepository;
    }

    public List<NgoResponse> getAllNgos(boolean verifiedOnly) {
        List<Ngo> ngos = verifiedOnly
                ? ngoRepository.findByVerifiedTrueOrderByOrganizationNameAsc()
                : ngoRepository.findAllByOrderByCreatedAtDesc();
        return ngos.stream().map(this::toResponse).toList();
    }

    public NgoResponse getMyProfile(String email) {
        Ngo ngo = ngoRepository.findByUserEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found."));
        return toResponse(ngo);
    }

    @Transactional
    public NgoResponse updateMyProfile(String email, NgoProfileUpdateDto dto) {
        Ngo ngo = ngoRepository.findByUserEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found."));
        User user = ngo.getUser();

        ngo.setOrganizationName(dto.getOrganizationName().trim());
        ngo.setAddress(dto.getAddress().trim());
        ngo.setCity(dto.getCity().trim());
        ngo.setCapacityPerDay(dto.getCapacityPerDay());
        ngo.setServiceAreas(dto.getServiceAreas() != null ? dto.getServiceAreas().trim() : null);
        ngo.setPreferredCategories(dto.getPreferredCategories() != null ? dto.getPreferredCategories().trim() : null);
        if (dto.getLatitude() != null && dto.getLongitude() != null) {
            ngo.setLatitude(dto.getLatitude());
            ngo.setLongitude(dto.getLongitude());
            ngo.setLocationUpdatedAt(java.time.LocalDateTime.now());
        }

        user.setAddress(dto.getAddress().trim());
        user.setCity(dto.getCity().trim());
        user.setPhone(dto.getPhone().trim());

        userRepository.save(user);
        ngo = ngoRepository.save(ngo);
        return toResponse(ngo);
    }

    public NgoResponse toResponse(Ngo ngo) {
        NgoResponse dto = new NgoResponse();
        dto.setId(ngo.getId());
        dto.setUserId(ngo.getUser().getId());
        dto.setFullName(ngo.getUser().getFullName());
        dto.setEmail(ngo.getUser().getEmail());
        dto.setPhone(ngo.getUser().getPhone());
        dto.setOrganizationName(ngo.getOrganizationName());
        dto.setRegistrationNumber(ngo.getRegistrationNumber());
        dto.setAddress(ngo.getAddress());
        dto.setCity(ngo.getCity());
        dto.setLatitude(ngo.getLatitude());
        dto.setLongitude(ngo.getLongitude());
        dto.setLocationUpdatedAt(ngo.getLocationUpdatedAt());
        dto.setCapacityPerDay(ngo.getCapacityPerDay());
        dto.setServiceAreas(ngo.getServiceAreas());
        dto.setPreferredCategories(ngo.getPreferredCategories());
        dto.setVerified(ngo.getVerified());
        dto.setVerificationNotes(ngo.getVerificationNotes());
        dto.setVerifiedAt(ngo.getVerifiedAt());
        dto.setCreatedAt(ngo.getCreatedAt());
        dto.setCompletedDeliveries(donationRequestRepository.countByNgoIdAndStatus(ngo.getId(), RequestStatus.DELIVERED));
        long active = donationRequestRepository.countByNgoIdAndStatus(ngo.getId(), RequestStatus.PENDING)
                + donationRequestRepository.countByNgoIdAndStatus(ngo.getId(), RequestStatus.ACCEPTED)
                + donationRequestRepository.countByNgoIdAndStatus(ngo.getId(), RequestStatus.PICKED_UP);
        dto.setActiveRequests(active);
        return dto;
    }
}
