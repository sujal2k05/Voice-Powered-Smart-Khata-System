package com.boli.controller;

import com.boli.entity.Shop;
import com.boli.repository.ShopRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/shop")
public class ShopController {

    private final ShopRepository shopRepository;

    public ShopController(ShopRepository shopRepository) {
        this.shopRepository = shopRepository;
    }

    @GetMapping
    public ResponseEntity<Shop> getShopProfile(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId) {
        Shop shop = shopRepository.findById(shopId)
                .orElse(new Shop("Boli Kirana & General Store", "Sujal", "9876543210", "en"));
        return ResponseEntity.ok(shop);
    }

    @PutMapping
    public ResponseEntity<Shop> updateShopProfile(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                  @RequestBody Shop updated) {
        Shop shop = shopRepository.findById(shopId)
                .orElse(new Shop("Boli Kirana & General Store", "Sujal", "9876543210", "en"));

        if (updated.getShopName() != null && !updated.getShopName().trim().isEmpty()) {
            shop.setShopName(updated.getShopName().trim());
        }
        if (updated.getOwnerName() != null) {
            shop.setOwnerName(updated.getOwnerName().trim());
        }
        if (updated.getMobile() != null) {
            shop.setMobile(updated.getMobile().trim());
        }
        if (updated.getPreferredLanguage() != null) {
            shop.setPreferredLanguage(updated.getPreferredLanguage().trim());
        }

        Shop saved = shopRepository.save(shop);
        return ResponseEntity.ok(saved);
    }
}
