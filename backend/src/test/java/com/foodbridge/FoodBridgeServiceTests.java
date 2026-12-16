package com.foodbridge;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodbridge.dto.AiDescriptionRequest;
import com.foodbridge.dto.AuthResponse;
import com.foodbridge.dto.RegisterRequest;
import com.foodbridge.dto.RouteResponseDto;
import com.foodbridge.entity.DonorType;
import com.foodbridge.entity.Role;
import com.foodbridge.entity.User;
import com.foodbridge.exception.AiConfigurationException;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.repository.DonationRepository;
import com.foodbridge.repository.DonorRepository;
import com.foodbridge.repository.NgoRepository;
import com.foodbridge.repository.UserRepository;
import com.foodbridge.security.JwtTokenProvider;
import com.foodbridge.service.AuthService;
import com.foodbridge.service.DonationService;
import com.foodbridge.service.GeminiAiService;
import com.foodbridge.service.LocationService;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class FoodBridgeServiceTests {

    @Test
    void jwtTokenProviderGeneratesAndValidatesToken() {
        JwtTokenProvider provider = new JwtTokenProvider(
                "FoodBridgeTestJwtSecretKeyThatIsLongEnoughForHmacSha256",
                3600000L
        );

        String token = provider.generateToken("donor@foodbridge.org", "DONOR", 2L);
        assertNotNull(token);
        assertTrue(provider.validateToken(token));
        assertEquals("donor@foodbridge.org", provider.getEmailFromToken(token));
    }

    @Test
    void authServiceRejectsAdminSelfRegistration() {
        UserRepository userRepo = mock(UserRepository.class);
        DonorRepository donorRepo = mock(DonorRepository.class);
        NgoRepository ngoRepo = mock(NgoRepository.class);
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        JwtTokenProvider jwt = new JwtTokenProvider("FoodBridgeTestJwtSecretKeyThatIsLongEnoughForHmacSha256", 3600000L);
        AuthenticationManager authManager = mock(AuthenticationManager.class);

        AuthService authService = new AuthService(userRepo, donorRepo, ngoRepo, encoder, jwt, authManager);

        RegisterRequest req = new RegisterRequest();
        req.setFullName("Test Admin");
        req.setEmail("testadmin@foodbridge.org");
        req.setPassword("Secret@123");
        req.setPhone("9800000000");
        req.setAddress("123 Main");
        req.setCity("Bengaluru");
        req.setRole(Role.ADMIN);

        assertThrows(BadRequestException.class, () -> authService.register(req));
    }

    @Test
    void authServiceRegistersDonorWithEncryptedPassword() {
        UserRepository userRepo = mock(UserRepository.class);
        DonorRepository donorRepo = mock(DonorRepository.class);
        NgoRepository ngoRepo = mock(NgoRepository.class);
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        JwtTokenProvider jwt = new JwtTokenProvider("FoodBridgeTestJwtSecretKeyThatIsLongEnoughForHmacSha256", 3600000L);
        AuthenticationManager authManager = mock(AuthenticationManager.class);

        when(userRepo.existsByEmail("kitchen@example.com")).thenReturn(false);
        when(userRepo.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(10L);
            return u;
        });

        AuthService authService = new AuthService(userRepo, donorRepo, ngoRepo, encoder, jwt, authManager);

        RegisterRequest req = new RegisterRequest();
        req.setFullName("Kitchen Owner");
        req.setEmail("kitchen@example.com");
        req.setPassword("Donor@123");
        req.setPhone("+91-9876543210");
        req.setAddress("10 Church St");
        req.setCity("Bengaluru");
        req.setRole(Role.DONOR);
        req.setOrganizationName("City Kitchen");
        req.setDonorType(DonorType.RESTAURANT);

        AuthResponse res = authService.register(req);

        assertNotNull(res.getToken());
        assertEquals(Role.DONOR, res.getRole());
        assertEquals("kitchen@example.com", res.getEmail());
        verify(donorRepo, times(1)).save(any());
        verify(userRepo).save(argThat(u -> encoder.matches("Donor@123", u.getPassword())));
    }

    @Test
    void geminiServiceProvidesSmartFallbackWhenKeyMissing() {
        NgoRepository ngoRepo = mock(NgoRepository.class);
        DonationRepository donationRepo = mock(DonationRepository.class);
        GeminiAiService aiService = new GeminiAiService(ngoRepo, donationRepo, new ObjectMapper());
        ReflectionTestUtils.setField(aiService, "geminiApiKey", "");

        AiDescriptionRequest req = new AiDescriptionRequest();
        req.setFoodName("Veg Biryani");
        req.setCategory("Cooked Meals");
        req.setQuantity(50);
        req.setUnit("meals");

        var res = aiService.generateDescription(req);
        assertEquals(true, res.get("configured"));
        assertEquals("SMART_ENGINE", res.get("mode"));
        assertTrue(res.get("description").toString().contains("Veg Biryani"));
    }

    @Test
    void locationServiceCalculatesDistanceAndHonestUnconfiguredRoute() {
        DonorRepository donorRepo = mock(DonorRepository.class);
        NgoRepository ngoRepo = mock(NgoRepository.class);
        DonationRepository donationRepo = mock(DonationRepository.class);
        DonationService donationService = mock(DonationService.class);

        LocationService locationService = new LocationService(
                donorRepo, ngoRepo, donationRepo, donationService, new ObjectMapper()
        );
        ReflectionTestUtils.setField(locationService, "googleMapsApiKey", "");

        double distKm = locationService.calculateDistanceKm(12.9716, 77.5946, 12.9352, 77.6245);
        assertTrue(distKm > 4.0 && distKm < 6.5);

        RouteResponseDto route = locationService.getRoute(12.9716, 77.5946, 12.9352, 77.6245, null, null);
        assertFalse(route.isMapsApiConfigured());
        assertNotNull(route.getGoogleMapsNavigationUrl());
        assertTrue(route.getGoogleMapsNavigationUrl().contains("google.com/maps/dir"));
        assertTrue(route.getStatusMessage().contains("GOOGLE_MAPS_API_KEY"));
    }
}
