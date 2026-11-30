package com.boli.controller;

import com.boli.dto.AliasRequest;
import com.boli.dto.PriceUpdateRequest;
import com.boli.dto.ProductRequest;
import com.boli.dto.ProductResponse;
import com.boli.dto.StatusUpdateRequest;
import com.boli.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @PostMapping
    public ResponseEntity<ProductResponse> createProduct(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                         @Valid @RequestBody ProductRequest request) {
        ProductResponse created = productService.createProduct(shopId, request);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<ProductResponse>> getProducts(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                             @RequestParam(required = false) String query,
                                                             @RequestParam(required = false, defaultValue = "false") boolean activeOnly) {
        if (query != null && !query.trim().isEmpty()) {
            return ResponseEntity.ok(productService.searchProducts(shopId, query));
        }
        return ResponseEntity.ok(productService.getAllProducts(shopId, activeOnly));
    }

    @GetMapping("/search")
    public ResponseEntity<List<ProductResponse>> searchProducts(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                                @RequestParam String query) {
        return ResponseEntity.ok(productService.searchProducts(shopId, query));
    }

    @GetMapping("/categories")
    public ResponseEntity<List<String>> getCategories(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId) {
        return ResponseEntity.ok(productService.getCategories(shopId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> getProductById(@PathVariable Long id) {
        return ResponseEntity.ok(productService.getProductById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProductResponse> updateProduct(@PathVariable Long id,
                                                         @Valid @RequestBody ProductRequest request) {
        return ResponseEntity.ok(productService.updateProduct(id, request));
    }

    @PatchMapping("/{id}/price")
    public ResponseEntity<ProductResponse> updatePrice(@PathVariable Long id,
                                                       @Valid @RequestBody PriceUpdateRequest request) {
        return ResponseEntity.ok(productService.updatePrice(id, request.getPrice()));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ProductResponse> updateStatus(@PathVariable Long id,
                                                        @Valid @RequestBody StatusUpdateRequest request) {
        return ResponseEntity.ok(productService.updateStatus(id, request.getActive()));
    }

    @PostMapping("/{id}/aliases")
    public ResponseEntity<ProductResponse> addAlias(@PathVariable Long id,
                                                    @Valid @RequestBody AliasRequest request) {
        return ResponseEntity.ok(productService.addAlias(id, request.getAlias(), request.getLanguage()));
    }

    @DeleteMapping("/{id}/aliases")
    public ResponseEntity<ProductResponse> removeAlias(@PathVariable Long id,
                                                       @RequestParam String alias) {
        return ResponseEntity.ok(productService.removeAlias(id, alias));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Long id) {
        productService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }
}
