package com.foodbridge.service;

import com.foodbridge.dto.AuthResponse;
import com.foodbridge.dto.LoginRequest;
import com.foodbridge.dto.RegisterRequest;
import com.foodbridge.entity.Donor;
import com.foodbridge.entity.DonorType;
import com.foodbridge.entity.Ngo;
import com.foodbridge.entity.Role;
import com.foodbridge.entity.User;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.repository.DonorRepository;
import com.foodbridge.repository.NgoRepository;
import com.foodbridge.repository.UserRepository;
import com.foodbridge.security.JwtTokenProvider;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final DonorRepository donorRepository;
    private final NgoRepository ngoRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuthenticationManager authenticationManager;

    public AuthService(UserRepository userRepository,
                       DonorRepository donorRepository,
                       NgoRepository ngoRepository,
                       PasswordEncoder passwordEncoder,
                       JwtTokenProvider jwtTokenProvider,
                       AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.donorRepository = donorRepository;
        this.ngoRepository = ngoRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (request.getRole() == Role.ADMIN) {
            throw new BadRequestException("Admin accounts cannot be self-registered.");
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new BadRequestException("An account with this email already exists.");
        }

        if (request.getRole() == Role.NGO) {
            if (request.getRegistrationNumber() == null || request.getRegistrationNumber().isBlank()) {
                throw new BadRequestException("NGO registration number is required.");
            }
            if (ngoRepository.existsByRegistrationNumber(request.getRegistrationNumber().trim())) {
                throw new BadRequestException("An NGO with this registration number is already registered.");
            }
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setPhone(request.getPhone().trim());
        user.setAddress(request.getAddress().trim());
        user.setCity(request.getCity().trim());
        user.setRole(request.getRole());
        user.setEnabled(true);
        user = userRepository.save(user);

        String orgName = (request.getOrganizationName() != null && !request.getOrganizationName().isBlank())
                ? request.getOrganizationName().trim()
                : user.getFullName();

        if (request.getRole() == Role.DONOR) {
            Donor donor = new Donor();
            donor.setUser(user);
            donor.setOrganizationName(orgName);
            donor.setDonorType(request.getDonorType() != null ? request.getDonorType() : DonorType.INDIVIDUAL);
            donor.setAddress(user.getAddress());
            donor.setCity(user.getCity());
            donorRepository.save(donor);
        } else if (request.getRole() == Role.NGO) {
            Ngo ngo = new Ngo();
            ngo.setUser(user);
            ngo.setOrganizationName(orgName);
            ngo.setRegistrationNumber(request.getRegistrationNumber().trim());
            ngo.setAddress(user.getAddress());
            ngo.setCity(user.getCity());
            ngo.setCapacityPerDay(request.getCapacityPerDay() != null ? request.getCapacityPerDay() : 100);
            ngo.setServiceAreas(request.getServiceAreas() != null ? request.getServiceAreas().trim() : user.getCity());
            ngo.setPreferredCategories(request.getPreferredCategories() != null ? request.getPreferredCategories().trim() : "Cooked Meals, Bakery");
            ngo.setVerified(false);
            ngo.setVerificationNotes("Pending admin verification.");
            ngoRepository.save(ngo);
        }

        String token = jwtTokenProvider.generateToken(user.getEmail(), user.getRole().name(), user.getId());
        return buildAuthResponse(user, token);
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.getPassword())
        );

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        String token = jwtTokenProvider.generateToken(user.getEmail(), user.getRole().name(), user.getId());
        return buildAuthResponse(user, token);
    }

    public AuthResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return buildAuthResponse(user, null);
    }

    private AuthResponse buildAuthResponse(User user, String token) {
        AuthResponse response = new AuthResponse();
        response.setToken(token);
        response.setUserId(user.getId());
        response.setFullName(user.getFullName());
        response.setEmail(user.getEmail());
        response.setPhone(user.getPhone());
        response.setAddress(user.getAddress());
        response.setCity(user.getCity());
        response.setRole(user.getRole());

        if (user.getRole() == Role.DONOR) {
            donorRepository.findByUserId(user.getId()).ifPresent(donor -> {
                response.setDonorId(donor.getId());
                response.setOrganizationName(donor.getOrganizationName());
                response.setLatitude(donor.getLatitude());
                response.setLongitude(donor.getLongitude());
            });
        } else if (user.getRole() == Role.NGO) {
            ngoRepository.findByUserId(user.getId()).ifPresent(ngo -> {
                response.setNgoId(ngo.getId());
                response.setOrganizationName(ngo.getOrganizationName());
                response.setVerified(ngo.getVerified());
                response.setLatitude(ngo.getLatitude());
                response.setLongitude(ngo.getLongitude());
            });
        }

        return response;
    }
}
