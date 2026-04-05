package com.legacy.locker.backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import java.util.Map;

@Entity
@Table(name = "assets")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Asset {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String assetType; // document, password, financial, message, emergency_contact

    @Column(nullable = false)
    private String title;

    @ElementCollection
    @CollectionTable(name = "asset_content", joinColumns = @JoinColumn(name = "asset_id"))
    @MapKeyColumn(name = "content_key")
    @Column(name = "content_value")
    private Map<String, String> content;

    private String notes;

    private boolean sharedWithNominees;

    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
