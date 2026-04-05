package com.legacy.locker.backend.repository;

import com.legacy.locker.backend.model.Asset;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AssetRepository extends JpaRepository<Asset, Long> {
    List<Asset> findAllByUserIdOrderByCreatedAtDesc(Long userId);
}
