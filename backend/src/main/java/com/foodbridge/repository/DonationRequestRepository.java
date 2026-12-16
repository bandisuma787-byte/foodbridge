package com.foodbridge.repository;

import com.foodbridge.entity.DonationRequest;
import com.foodbridge.entity.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DonationRequestRepository extends JpaRepository<DonationRequest, Long> {
    List<DonationRequest> findByNgoIdOrderByRequestedAtDesc(Long ngoId);
    List<DonationRequest> findByDonationIdOrderByRequestedAtDesc(Long donationId);
    List<DonationRequest> findByDonationDonorIdOrderByRequestedAtDesc(Long donorId);
    List<DonationRequest> findAllByOrderByRequestedAtDesc();
    Optional<DonationRequest> findByDonationIdAndNgoIdAndStatusIn(Long donationId, Long ngoId, List<RequestStatus> statuses);
    long countByNgoIdAndStatus(Long ngoId, RequestStatus status);
    void deleteByDonationId(Long donationId);
}
