package com.foodbridge.config;

import com.foodbridge.entity.*;
import com.foodbridge.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final DonorRepository donorRepository;
    private final NgoRepository ngoRepository;
    private final DonationRepository donationRepository;
    private final DonationRequestRepository requestRepository;
    private final DonationStatusHistoryRepository historyRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email:}")
    private String adminEmail;

    @Value("${app.admin.password:}")
    private String adminPassword;

    @Value("${app.admin.full-name:System Administrator}")
    private String adminFullName;

    public DataInitializer(UserRepository userRepository,
                           DonorRepository donorRepository,
                           NgoRepository ngoRepository,
                           DonationRepository donationRepository,
                           DonationRequestRepository requestRepository,
                           DonationStatusHistoryRepository historyRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.donorRepository = donorRepository;
        this.ngoRepository = ngoRepository;
        this.donationRepository = donationRepository;
        this.requestRepository = requestRepository;
        this.historyRepository = historyRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (adminEmail != null && !adminEmail.isBlank() && adminPassword != null && !adminPassword.isBlank()) {
            if (userRepository.countByRole(Role.ADMIN) == 0 && !userRepository.existsByEmail(adminEmail.trim().toLowerCase())) {
                User customAdmin = createUser(adminFullName, adminEmail.trim().toLowerCase(), adminPassword,
                        "+91-9800000001", "100 Civic Center, MG Road", "Bengaluru", Role.ADMIN);
                userRepository.save(customAdmin);
            }
        }

        ensureUser("System Administrator", "admin@foodbridge.org", "Admin@123",
                "+91-9800000001", "100 Civic Center, MG Road", "Bengaluru", Role.ADMIN);

        User donorUser1 = ensureUser("Vikram Menon", "donor@foodbridge.org", "Donor@123",
                "+91-9800000002", "42 Indiranagar 100ft Road", "Bengaluru", Role.DONOR);
        Donor donor1 = ensureDonor(donorUser1, "Green Spice Restaurant", DonorType.RESTAURANT,
                "42 Indiranagar 100ft Road", "Bengaluru", 12.9784, 77.6408);

        User donorUser2 = ensureUser("Meera Kapoor", "hotel@foodbridge.org", "Donor@123",
                "+91-9800000003", "18 Residency Road", "Bengaluru", Role.DONOR);
        Donor donor2 = ensureDonor(donorUser2, "Grand Palace Hotel", DonorType.HOTEL,
                "18 Residency Road", "Bengaluru", 12.9718, 77.6065);

        User ngoUser1 = ensureUser("Arjun Rao", "ngo@foodbridge.org", "Ngo@123",
                "+91-9800000004", "75 Koramangala 4th Block", "Bengaluru", Role.NGO);
        Ngo ngo1 = ensureNgo(ngoUser1, "Feeding Hands Foundation", "NGO-BLR-2021-001",
                "75 Koramangala 4th Block", "Bengaluru", 350,
                "Indiranagar, Koramangala, HSR Layout", "Cooked Meals, Bakery, Fruits & Vegetables",
                true, "Verified registration and cold-chain transport.", 12.9352, 77.6245);

        User ngoUser2 = ensureUser("Priya Nair", "care@foodbridge.org", "Ngo@123",
                "+91-9800000005", "12 Jayanagar 3rd Block", "Bengaluru", Role.NGO);
        Ngo ngo2 = ensureNgo(ngoUser2, "Care & Share Trust", "NGO-BLR-2022-045",
                "12 Jayanagar 3rd Block", "Bengaluru", 250,
                "Jayanagar, Residency Road, MG Road", "Cooked Meals, Packaged Food, Grains & Staples",
                true, "Verified community kitchen partner.", 12.9308, 77.5838);

        User ngoUser3 = ensureUser("Karthik Iyer", "hope@foodbridge.org", "Ngo@123",
                "+91-9800000006", "9 Whitefield Main Road", "Bengaluru", Role.NGO);
        ensureNgo(ngoUser3, "Hope Kitchen Collective", "NGO-BLR-2024-112",
                "9 Whitefield Main Road", "Bengaluru", 150,
                "Whitefield, Marathahalli, KR Puram", "Cooked Meals, Dairy, Beverages",
                false, "Pending document verification.", 12.9698, 77.7500);

        if (donationRepository.count() == 0) {
            Donation d1 = createDonation(donor1, "Fresh Vegetable Biryani & Raita", "Cooked Meals", 80, "meals",
                    "Hygienically prepared vegetable biryani packed in food-grade insulated containers with fresh cucumber raita.",
                    "42 Indiranagar 100ft Road, Bengaluru", "Bengaluru", 12.9784, 77.6408,
                    LocalDateTime.now().plusHours(6), "Today, 7:00 PM - 9:00 PM",
                    DonationStatus.AVAILABLE, "HIGH",
                    "Prepared cooked meal expiring within 6 hours; high meal count requires prompt pickup.");

            Donation d2 = createDonation(donor2, "Assorted Banquet Breads & Pastries", "Bakery", 120, "packs",
                    "Unused fresh dinner rolls, whole-wheat loaves, and croissants from corporate conference buffet.",
                    "18 Residency Road, Bengaluru", "Bengaluru", 12.9718, 77.6065,
                    LocalDateTime.now().plusHours(18), "Today, 8:30 PM - 10:00 PM",
                    DonationStatus.REQUESTED, "MEDIUM",
                    "Bakery items retain freshness for 18 hours; suitable for evening or early morning distribution.");

            Donation d3 = createDonation(donor1, "Seasonal Fresh Fruits & Salads", "Fruits & Vegetables", 45, "kg",
                    "Freshly washed apples, bananas, oranges, and unopened salad bowls stored at 4C.",
                    "42 Indiranagar 100ft Road, Bengaluru", "Bengaluru", 12.9784, 77.6408,
                    LocalDateTime.now().plusHours(24), "Tomorrow, 9:00 AM - 12:00 PM",
                    DonationStatus.AVAILABLE, "MEDIUM",
                    "Chilled fresh produce with 24-hour shelf life.");

            Donation d4 = createDonation(donor2, "Rice, Dal & Mixed Curry Trays", "Cooked Meals", 100, "meals",
                    "Surplus hot lunch buffet trays safely covered and kept in food warmers.",
                    "18 Residency Road, Bengaluru", "Bengaluru", 12.9718, 77.6065,
                    LocalDateTime.now().plusHours(12), "Yesterday, 4:00 PM - 5:30 PM",
                    DonationStatus.DELIVERED, "HIGH",
                    "Completed delivery to community shelter.");

            List<Donation> savedDonations = donationRepository.saveAll(List.of(d1, d2, d3, d4));

            DonationRequest r1 = new DonationRequest();
            r1.setDonation(savedDonations.get(1));
            r1.setNgo(ngo2);
            r1.setStatus(RequestStatus.PENDING);
            r1.setNotes("Assigned for evening shelter distribution in Jayanagar.");
            requestRepository.save(r1);

            DonationRequest r2 = new DonationRequest();
            r2.setDonation(savedDonations.get(3));
            r2.setNgo(ngo1);
            r2.setStatus(RequestStatus.DELIVERED);
            r2.setNotes("Confirmed 100 meal trays for Koramangala shelter.");
            r2.setPickupNotes("Picked up and delivered safely.");
            requestRepository.save(r2);

            recordHistory(savedDonations.get(0), null, "AVAILABLE", donorUser1, "Donation posted by Green Spice Restaurant");
            recordHistory(savedDonations.get(1), null, "AVAILABLE", donorUser2, "Donation posted by Grand Palace Hotel");
            recordHistory(savedDonations.get(1), "AVAILABLE", "REQUESTED", ngoUser2, "Requested by Care & Share Trust");
            recordHistory(savedDonations.get(2), null, "AVAILABLE", donorUser1, "Donation posted by Green Spice Restaurant");
            recordHistory(savedDonations.get(3), null, "AVAILABLE", donorUser2, "Donation posted by Grand Palace Hotel");
            recordHistory(savedDonations.get(3), "AVAILABLE", "ACCEPTED", ngoUser1, "Accepted by Feeding Hands Foundation");
            recordHistory(savedDonations.get(3), "ACCEPTED", "DELIVERED", ngoUser1, "Delivered to shelter beneficiaries");
        } else {
            backfillMissingCoordinates();
        }
    }

    private User ensureUser(String fullName, String email, String rawPassword,
                            String phone, String address, String city, Role role) {
        return userRepository.findByEmail(email)
                .orElseGet(() -> userRepository.save(createUser(fullName, email, rawPassword, phone, address, city, role)));
    }

    private Donor ensureDonor(User user, String orgName, DonorType type,
                              String address, String city, double lat, double lng) {
        return donorRepository.findByUserId(user.getId()).orElseGet(() -> {
            Donor donor = new Donor();
            donor.setUser(user);
            donor.setOrganizationName(orgName);
            donor.setDonorType(type);
            donor.setAddress(address);
            donor.setCity(city);
            donor.setLatitude(lat);
            donor.setLongitude(lng);
            donor.setLocationUpdatedAt(LocalDateTime.now());
            return donorRepository.save(donor);
        });
    }

    private Ngo ensureNgo(User user, String orgName, String regNo, String address, String city,
                          int capacity, String areas, String categories, boolean verified,
                          String notes, double lat, double lng) {
        return ngoRepository.findByUserId(user.getId()).orElseGet(() ->
                ngoRepository.save(createNgo(user, orgName, regNo, address, city, capacity,
                        areas, categories, verified, notes, lat, lng)));
    }

    private void backfillMissingCoordinates() {
        for (Donor donor : donorRepository.findAll()) {
            if (donor.getLatitude() == null || donor.getLongitude() == null) {
                double[] coords = coordsForText(donor.getAddress() + " " + donor.getCity());
                donor.setLatitude(coords[0]);
                donor.setLongitude(coords[1]);
                donor.setLocationUpdatedAt(LocalDateTime.now());
                donorRepository.save(donor);
            }
        }
        for (Ngo ngo : ngoRepository.findAll()) {
            if (ngo.getLatitude() == null || ngo.getLongitude() == null) {
                double[] coords = coordsForText(ngo.getAddress() + " " + ngo.getCity());
                ngo.setLatitude(coords[0]);
                ngo.setLongitude(coords[1]);
                ngo.setLocationUpdatedAt(LocalDateTime.now());
                ngoRepository.save(ngo);
            }
        }
        for (Donation donation : donationRepository.findAll()) {
            if (donation.getLatitude() == null || donation.getLongitude() == null) {
                double[] coords = coordsForText(donation.getLocation() + " " + donation.getCity());
                donation.setLatitude(coords[0]);
                donation.setLongitude(coords[1]);
                donationRepository.save(donation);
            }
        }
    }

    private double[] coordsForText(String text) {
        String lower = text == null ? "" : text.toLowerCase();
        if (lower.contains("indiranagar")) return new double[]{12.9784, 77.6408};
        if (lower.contains("residency") || lower.contains("mg road")) return new double[]{12.9718, 77.6065};
        if (lower.contains("koramangala")) return new double[]{12.9352, 77.6245};
        if (lower.contains("jayanagar")) return new double[]{12.9308, 77.5838};
        if (lower.contains("whitefield")) return new double[]{12.9698, 77.7500};
        return new double[]{12.9716, 77.5946};
    }

    private User createUser(String fullName, String email, String rawPassword,
                            String phone, String address, String city, Role role) {
        User u = new User();
        u.setFullName(fullName);
        u.setEmail(email);
        u.setPassword(passwordEncoder.encode(rawPassword));
        u.setPhone(phone);
        u.setAddress(address);
        u.setCity(city);
        u.setRole(role);
        u.setEnabled(true);
        return u;
    }

    private Ngo createNgo(User user, String orgName, String regNo, String address, String city,
                          int capacity, String areas, String categories, boolean verified,
                          String notes, double lat, double lng) {
        Ngo ngo = new Ngo();
        ngo.setUser(user);
        ngo.setOrganizationName(orgName);
        ngo.setRegistrationNumber(regNo);
        ngo.setAddress(address);
        ngo.setCity(city);
        ngo.setCapacityPerDay(capacity);
        ngo.setServiceAreas(areas);
        ngo.setPreferredCategories(categories);
        ngo.setVerified(verified);
        ngo.setVerificationNotes(notes);
        ngo.setVerifiedAt(verified ? LocalDateTime.now() : null);
        ngo.setLatitude(lat);
        ngo.setLongitude(lng);
        ngo.setLocationUpdatedAt(LocalDateTime.now());
        return ngo;
    }

    private Donation createDonation(Donor donor, String foodName, String category, int qty, String unit,
                                    String desc, String location, String city, double lat, double lng,
                                    LocalDateTime expiry, String pickupTime, DonationStatus status,
                                    String aiPriority, String aiReason) {
        Donation d = new Donation();
        d.setDonor(donor);
        d.setFoodName(foodName);
        d.setCategory(category);
        d.setQuantity(qty);
        d.setUnit(unit);
        d.setDescription(desc);
        d.setLocation(location);
        d.setCity(city);
        d.setLatitude(lat);
        d.setLongitude(lng);
        d.setExpiryDate(expiry);
        d.setPickupTime(pickupTime);
        d.setStatus(status);
        d.setAiPriority(aiPriority);
        d.setAiPriorityReason(aiReason);
        return d;
    }

    private void recordHistory(Donation donation, String oldStatus, String newStatus, User user, String remarks) {
        DonationStatusHistory h = new DonationStatusHistory();
        h.setDonation(donation);
        h.setOldStatus(oldStatus);
        h.setNewStatus(newStatus);
        h.setChangedByUser(user);
        h.setRemarks(remarks);
        historyRepository.save(h);
    }
}
