package com.legacy.locker.backend.controller;

import com.legacy.locker.backend.model.Asset;
import com.legacy.locker.backend.repository.AssetRepository;
import com.legacy.locker.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/assets")
@CrossOrigin(origins = "http://localhost:8080")
public class AssetController {

    @Autowired
    private AssetRepository assetRepository;

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public ResponseEntity<List<Asset>> getAssets(@RequestHeader("X-User-Email") String email) {
        return userRepository.findByEmail(email)
                .map(user -> ResponseEntity.ok(assetRepository.findAllByUserIdOrderByCreatedAtDesc(user.getId())))
                .orElse(ResponseEntity.badRequest().build());
    }

    @PostMapping
    public ResponseEntity<?> createAsset(@RequestHeader("X-User-Email") String email, @RequestBody AssetRequest request) {
        return userRepository.findByEmail(email)
                .map(user -> {
                    Asset asset = Asset.builder()
                            .user(user)
                            .assetType(request.getAssetType())
                            .title(request.getTitle())
                            .content(request.getContent())
                            .notes(request.getNotes())
                            .sharedWithNominees(request.isSharedWithNominees())
                            .build();
                    assetRepository.save(asset);
                    return ResponseEntity.ok("Asset created");
                })
                .orElse(ResponseEntity.badRequest().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteAsset(@PathVariable Long id) {
        assetRepository.deleteById(id);
        return ResponseEntity.ok("Asset deleted");
    }

    @lombok.Data
    public static class AssetRequest {
        private String assetType;
        private String title;
        private Map<String, String> content;
        private String notes;
        private boolean sharedWithNominees;
    }
}
