package com.foodbridge.service;

import com.foodbridge.dto.DonationRequestCreateDto;
import com.foodbridge.dto.DonationRequestStatusDto;
import com.foodbridge.dto.DonationRequestViewDto;
import com.foodbridge.entity.*;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.exception.UnauthorizedException;
import com.foodbridge.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DonationRequestService {

    private final DonationRequestRepository requestRepository;
    private final DonationRepository donationRepository;
    private final DonorRepository donorRepository;
    private final NgoRepository ngoRepository;
    private final UserRepository userRepository;
    private final DonationService donationService;
    private final NotificationService notificationService;
    private final LiveEventService liveEventService;

    public DonationRequestService(DonationRequestRepository requestRepository,
                                  DonationRepository donationRepository,
                                  DonorRepository donorRepository,
                                  NgoRepository ngoRepository,
                                  UserRepository userRepository,
                                  DonationService donationService,
                                  NotificationService notificationService,
                                  LiveEventService liveEventService) {
        this.requestRepository = requestRepository;
        this.donationRepository = donationRepository;
        this.donorRepository = donorRepository;
        this.ngoRepository = ngoRepository;
        this.userRepository = userRepository;
        this.donationService = donationService;
        this.notificationService = notificationService;
        this.liveEventService = liveEventService;
    }

    @Transactional
    public DonationRequestViewDto createRequest(String userEmail, DonationRequestCreateDto dto) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Donation donation = donationRepository.findById(dto.getDonationId())
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found with ID: " + dto.getDonationId()));

        if (donation.getStatus() != DonationStatus.AVAILABLE && donation.getStatus() != DonationStatus.REQUESTED) {
            throw new BadRequestException("This donation is no longer available for requests (current status: " + donation.getStatus() + ").");
        }

        Ngo ngo;
        RequestStatus initialStatus = RequestStatus.PENDING;

        if (currentUser.getRole() == Role.NGO) {
            ngo = ngoRepository.findByUserId(currentUser.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found."));
            if (!Boolean.TRUE.equals(ngo.getVerified())) {
                throw new BadRequestException("Your NGO account is pending admin verification. Please wait for verification before claiming donations.");
            }
            if ("ACCEPTED".equalsIgnoreCase(dto.getInitialStatus())) {
                initialStatus = RequestStatus.ACCEPTED;
            }
        } else if (currentUser.getRole() == Role.DONOR || currentUser.getRole() == Role.ADMIN) {
            if (currentUser.getRole() == Role.DONOR && !donation.getDonor().getUser().getId().equals(currentUser.getId())) {
                throw new UnauthorizedException("You can only assign NGOs to your own donations.");
            }
            if (dto.getNgoId() == null) {
                throw new BadRequestException("Please select an NGO to send the donation request.");
            }
            ngo = ngoRepository.findById(dto.getNgoId())
                    .orElseThrow(() -> new ResourceNotFoundException("NGO not found with ID: " + dto.getNgoId()));
        } else {
            throw new UnauthorizedException("Unauthorized role.");
        }

        requestRepository.findByDonationIdAndNgoIdAndStatusIn(
                donation.getId(),
                ngo.getId(),
                List.of(RequestStatus.PENDING, RequestStatus.ACCEPTED, RequestStatus.PICKED_UP)
        ).ifPresent(existing -> {
            throw new BadRequestException("An active request already exists for this NGO and donation.");
        });

        DonationRequest req = new DonationRequest();
        req.setDonation(donation);
        req.setNgo(ngo);
        req.setStatus(initialStatus);
        req.setNotes(dto.getNotes() != null && !dto.getNotes().isBlank()
                ? dto.getNotes().trim()
                : "Food pickup coordination with " + ngo.getOrganizationName());

        req = requestRepository.save(req);

        String oldDonationStatus = donation.getStatus().name();
        DonationStatus newDonationStatus = (initialStatus == RequestStatus.ACCEPTED)
                ? DonationStatus.ACCEPTED
                : DonationStatus.REQUESTED;
        donation.setStatus(newDonationStatus);
        donationRepository.save(donation);

        if (initialStatus == RequestStatus.ACCEPTED) {
            rejectOtherPendingRequests(donation.getId(), req.getId());
        }

        donationService.recordHistory(donation, oldDonationStatus, newDonationStatus.name(), currentUser,
                initialStatus == RequestStatus.ACCEPTED
                        ? "Accepted by " + ngo.getOrganizationName()
                        : "Request created for " + ngo.getOrganizationName());

        if (currentUser.getRole() == Role.NGO) {
            String msg = ngo.getOrganizationName() + " " + (initialStatus == RequestStatus.ACCEPTED ? "accepted" : "requested")
                    + " your donation: " + donation.getFoodName();
            notificationService.notifyUser(donation.getDonor().getUser(), "NGO Pickup Update", msg, "REQUEST_CREATED", donation.getId());
            liveEventService.broadcast("REQUEST_CREATED", donation.getId(), "Donation Claimed", msg);
        } else {
            String msg = donation.getDonor().getOrganizationName() + " invited your NGO to pick up: " + donation.getFoodName();
            notificationService.notifyUser(ngo.getUser(), "New Pickup Invitation", msg, "REQUEST_CREATED", donation.getId());
            liveEventService.broadcast("REQUEST_CREATED", donation.getId(), "NGO Pickup Assigned", msg);
        }

        return toViewDto(req);
    }

    public List<DonationRequestViewDto> getRequestsForCurrentUser(String userEmail) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        List<DonationRequest> requests;
        if (currentUser.getRole() == Role.NGO) {
            Ngo ngo = ngoRepository.findByUserId(currentUser.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found."));
            requests = requestRepository.findByNgoIdOrderByRequestedAtDesc(ngo.getId());
        } else if (currentUser.getRole() == Role.DONOR) {
            Donor donor = donorRepository.findByUserId(currentUser.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Donor profile not found."));
            requests = requestRepository.findByDonationDonorIdOrderByRequestedAtDesc(donor.getId());
        } else {
            requests = requestRepository.findAllByOrderByRequestedAtDesc();
        }

        return requests.stream().map(DonationRequestService::toViewDto).toList();
    }

    @Transactional
    public DonationRequestViewDto updateRequestStatus(Long requestId, String userEmail, DonationRequestStatusDto dto) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        DonationRequest req = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found with ID: " + requestId));

        Donation donation = req.getDonation();
        boolean isNgoOwner = currentUser.getRole() == Role.NGO && req.getNgo().getUser().getId().equals(currentUser.getId());
        boolean isDonorOwner = currentUser.getRole() == Role.DONOR && donation.getDonor().getUser().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;

        if (!isNgoOwner && !isDonorOwner && !isAdmin) {
            throw new UnauthorizedException("You are not authorized to update this donation request.");
        }

        if (isNgoOwner && !Boolean.TRUE.equals(req.getNgo().getVerified()) && dto.getStatus() != RequestStatus.REJECTED) {
            throw new BadRequestException("Only verified NGOs can accept or update pickups.");
        }

        if (isDonorOwner && dto.getStatus() != RequestStatus.CANCELLED) {
            throw new UnauthorizedException("Donors can only cancel pending requests.");
        }

        RequestStatus newStatus = dto.getStatus();
        validateStatusTransition(req.getStatus(), newStatus);

        req.setStatus(newStatus);
        if (dto.getPickupNotes() != null && !dto.getPickupNotes().isBlank()) {
            req.setPickupNotes(dto.getPickupNotes().trim());
        }
        req = requestRepository.save(req);

        String oldDonationStatus = donation.getStatus().name();
        DonationStatus updatedDonationStatus = switch (newStatus) {
            case ACCEPTED -> {
                rejectOtherPendingRequests(donation.getId(), req.getId());
                yield DonationStatus.ACCEPTED;
            }
            case PICKED_UP -> DonationStatus.PICKED_UP;
            case DELIVERED -> DonationStatus.DELIVERED;
            case REJECTED, CANCELLED -> hasOtherActiveRequests(donation.getId(), req.getId())
                    ? DonationStatus.REQUESTED
                    : DonationStatus.AVAILABLE;
            case PENDING -> DonationStatus.REQUESTED;
        };

        donation.setStatus(updatedDonationStatus);
        donationRepository.save(donation);

        String remarks = (dto.getRemarks() != null && !dto.getRemarks().isBlank())
                ? dto.getRemarks().trim()
                : req.getNgo().getOrganizationName() + " updated status to " + newStatus.name();
        donationService.recordHistory(donation, oldDonationStatus, updatedDonationStatus.name(), currentUser, remarks);

        String msg = donation.getFoodName() + " is now " + newStatus.name() + " (" + req.getNgo().getOrganizationName() + ")";
        notificationService.notifyUser(donation.getDonor().getUser(), "Donation Status: " + newStatus.name(), msg, "STATUS_CHANGED", donation.getId());
        notificationService.notifyUser(req.getNgo().getUser(), "Pickup Status: " + newStatus.name(), msg, "STATUS_CHANGED", donation.getId());
        liveEventService.broadcast("REQUEST_STATUS_CHANGED", donation.getId(), "Status: " + newStatus.name(), msg);

        return toViewDto(req);
    }

    private void validateStatusTransition(RequestStatus current, RequestStatus next) {
        if (current == RequestStatus.DELIVERED || current == RequestStatus.REJECTED || current == RequestStatus.CANCELLED) {
            throw new BadRequestException("Cannot transition request from terminal status: " + current);
        }
        if (current == RequestStatus.PENDING && (next == RequestStatus.PICKED_UP || next == RequestStatus.DELIVERED)) {
            throw new BadRequestException("Please accept the request before marking it picked up or delivered.");
        }
    }

    private void rejectOtherPendingRequests(Long donationId, Long acceptedRequestId) {
        List<DonationRequest> others = requestRepository.findByDonationIdOrderByRequestedAtDesc(donationId);
        for (DonationRequest other : others) {
            if (!other.getId().equals(acceptedRequestId) && other.getStatus() == RequestStatus.PENDING) {
                other.setStatus(RequestStatus.REJECTED);
                other.setPickupNotes("Another NGO accepted this donation.");
                requestRepository.save(other);
            }
        }
    }

    private boolean hasOtherActiveRequests(Long donationId, Long excludedRequestId) {
        return requestRepository.findByDonationIdOrderByRequestedAtDesc(donationId).stream()
                .anyMatch(r -> !r.getId().equals(excludedRequestId) &&
                        (r.getStatus() == RequestStatus.PENDING || r.getStatus() == RequestStatus.ACCEPTED));
    }

    public static DonationRequestViewDto toViewDto(DonationRequest req) {
        DonationRequestViewDto dto = new DonationRequestViewDto();
        Donation d = req.getDonation();
        Ngo n = req.getNgo();

        dto.setId(req.getId());
        dto.setDonationId(d.getId());
        dto.setFoodName(d.getFoodName());
        dto.setCategory(d.getCategory());
        dto.setQuantity(d.getQuantity());
        dto.setUnit(d.getUnit());
        dto.setLocation(d.getLocation());
        dto.setCity(d.getCity());
        dto.setExpiryDate(d.getExpiryDate());
        dto.setPickupTime(d.getPickupTime());
        dto.setImageUrl(d.getImageUrl());
        dto.setDonationStatus(d.getStatus());
        dto.setAiPriority(d.getAiPriority());
        dto.setDonorOrganization(d.getDonor().getOrganizationName());
        dto.setDonorPhone(d.getDonor().getUser().getPhone());
        dto.setNgoId(n.getId());
        dto.setNgoName(n.getOrganizationName());
        dto.setNgoCity(n.getCity());
        dto.setNgoPhone(n.getUser().getPhone());
        dto.setNgoVerified(n.getVerified());
        dto.setStatus(req.getStatus());
        dto.setNotes(req.getNotes());
        dto.setPickupNotes(req.getPickupNotes());
        dto.setRequestedAt(req.getRequestedAt());
        dto.setUpdatedAt(req.getUpdatedAt());
        return dto;
    }
}
