package com.foodbridge.repository;

import com.foodbridge.entity.Donation;
import com.foodbridge.entity.DonationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface DonationRepository extends JpaRepository<Donation, Long> {

    List<Donation> findByDonorIdOrderByCreatedAtDesc(Long donorId);

    List<Donation> findAllByOrderByCreatedAtDesc();

    long countByStatus(DonationStatus status);

    @Query("""
            SELECT d FROM Donation d
            WHERE (:location IS NULL OR :location = '' OR LOWER(d.location) LIKE LOWER(CONCAT('%', :location, '%')) OR LOWER(d.city) LIKE LOWER(CONCAT('%', :location, '%')))
              AND (:category IS NULL OR :category = '' OR LOWER(d.category) = LOWER(:category))
              AND (:status IS NULL OR d.status = :status)
              AND (:search IS NULL OR :search = '' OR LOWER(d.foodName) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(d.description) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY d.createdAt DESC
            """)
    List<Donation> searchDonations(
            @Param("location") String location,
            @Param("category") String category,
            @Param("status") DonationStatus status,
            @Param("search") String search
    );
}
