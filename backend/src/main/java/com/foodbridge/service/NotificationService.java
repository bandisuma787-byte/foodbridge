package com.foodbridge.service;

import com.foodbridge.entity.Ngo;
import com.foodbridge.entity.Notification;
import com.foodbridge.entity.User;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.exception.UnauthorizedException;
import com.foodbridge.repository.NgoRepository;
import com.foodbridge.repository.NotificationRepository;
import com.foodbridge.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NgoRepository ngoRepository;

    public NotificationService(NotificationRepository notificationRepository,
                               UserRepository userRepository,
                               NgoRepository ngoRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.ngoRepository = ngoRepository;
    }

    @Transactional
    public void notifyUser(User user, String title, String message, String type, Long donationId) {
        if (user == null) return;
        Notification n = new Notification();
        n.setUser(user);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type);
        n.setDonationId(donationId);
        notificationRepository.save(n);
    }

    @Transactional
    public void notifyVerifiedNgos(String title, String message, String type, Long donationId) {
        List<Ngo> ngos = ngoRepository.findByVerifiedTrueOrderByOrganizationNameAsc();
        for (Ngo ngo : ngos) {
            notifyUser(ngo.getUser(), title, message, type, donationId);
        }
    }

    public List<Map<String, Object>> getUserNotifications(String email) {
        User user = getUser(email);
        return notificationRepository.findTop30ByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    public long getUnreadCount(String email) {
        User user = getUser(email);
        return notificationRepository.countByUserIdAndReadFlagFalse(user.getId());
    }

    @Transactional
    public Map<String, Object> markAsRead(Long id, String email) {
        User user = getUser(email);
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        if (!n.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Cannot modify another user's notification.");
        }
        n.setRead(true);
        return toDto(notificationRepository.save(n));
    }

    @Transactional
    public void markAllAsRead(String email) {
        User user = getUser(email);
        List<Notification> unread = notificationRepository.findByUserIdAndReadFlagFalse(user.getId());
        for (Notification n : unread) {
            n.setRead(true);
        }
        notificationRepository.saveAll(unread);
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
    }

    private Map<String, Object> toDto(Notification n) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", n.getId());
        map.put("title", n.getTitle());
        map.put("message", n.getMessage());
        map.put("type", n.getType());
        map.put("donationId", n.getDonationId());
        map.put("read", n.isRead());
        map.put("createdAt", n.getCreatedAt());
        return map;
    }
}
