package com.foodbridge.repository;

import com.foodbridge.entity.Ngo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NgoRepository extends JpaRepository<Ngo, Long> {
    Optional<Ngo> findByUserId(Long userId);
    Optional<Ngo> findByUserEmail(String email);
    boolean existsByRegistrationNumber(String registrationNumber);
    List<Ngo> findByVerifiedTrueOrderByOrganizationNameAsc();
    List<Ngo> findAllByOrderByCreatedAtDesc();
    long countByVerifiedTrue();
    long countByVerifiedFalse();
}
