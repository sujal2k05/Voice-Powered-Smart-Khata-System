package com.boli.service;

import com.boli.dto.ProductRequest;
import com.boli.dto.ProductResponse;
import com.boli.entity.Product;
import com.boli.entity.ProductAlias;
import com.boli.exception.DuplicateRecordException;
import com.boli.exception.ProductNotFoundException;
import com.boli.repository.ProductAliasRepository;
import com.boli.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductAliasRepository aliasRepository;

    public ProductService(ProductRepository productRepository, ProductAliasRepository aliasRepository) {
        this.productRepository = productRepository;
        this.aliasRepository = aliasRepository;
    }

    @Transactional
    public ProductResponse createProduct(Long shopId, ProductRequest request) {
        Long targetShopId = shopId != null ? shopId : 1L;

        // Check duplicate name
        Optional<Product> existing = productRepository.findFirstByShopIdAndNameIgnoreCase(targetShopId, request.getName().trim());
        if (existing.isPresent()) {
            throw new DuplicateRecordException("Product with name '" + request.getName().trim() + "' already exists");
        }

        Product product = new Product(targetShopId, request.getName().trim(), request.getCategory(), request.getPrice(), request.getUnit());
        product.setBarcode(request.getBarcode());
        product.setDescription(request.getDescription());

        // Add aliases
        if (request.getAliases() != null) {
            for (String alias : request.getAliases()) {
                if (alias != null && !alias.trim().isEmpty()) {
                    product.addAlias(alias.trim(), "en");
                }
            }
        }

        Product saved = productRepository.save(product);
        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getAllProducts(Long shopId, boolean activeOnly) {
        Long targetShopId = shopId != null ? shopId : 1L;
        List<Product> products = activeOnly
                ? productRepository.findByShopIdAndActiveTrueOrderByNameAsc(targetShopId)
                : productRepository.findByShopIdOrderByNameAsc(targetShopId);

        return products.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + id));
        return mapToResponse(product);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> searchProducts(Long shopId, String query) {
        Long targetShopId = shopId != null ? shopId : 1L;
        if (query == null || query.trim().isEmpty()) {
            return getAllProducts(targetShopId, false);
        }
        return productRepository.searchProducts(targetShopId, query.trim())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<String> getCategories(Long shopId) {
        Long targetShopId = shopId != null ? shopId : 1L;
        return productRepository.findDistinctCategories(targetShopId);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + id));

        product.setName(request.getName().trim());
        product.setCategory(request.getCategory());
        product.setPrice(request.getPrice());
        product.setUnit(request.getUnit());
        product.setBarcode(request.getBarcode());
        product.setDescription(request.getDescription());

        if (request.getAliases() != null) {
            product.getAliases().clear();
            for (String alias : request.getAliases()) {
                if (alias != null && !alias.trim().isEmpty()) {
                    product.addAlias(alias.trim(), "en");
                }
            }
        }

        Product updated = productRepository.save(product);
        return mapToResponse(updated);
    }

    @Transactional
    public ProductResponse updatePrice(Long id, BigDecimal newPrice) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + id));
        product.setPrice(newPrice);
        Product updated = productRepository.save(product);
        return mapToResponse(updated);
    }

    @Transactional
    public ProductResponse updateStatus(Long id, Boolean active) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + id));
        product.setActive(active);
        Product updated = productRepository.save(product);
        return mapToResponse(updated);
    }

    @Transactional
    public ProductResponse addAlias(Long productId, String alias, String language) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + productId));

        if (alias == null || alias.trim().isEmpty()) {
            return mapToResponse(product);
        }

        boolean exists = product.getAliases().stream()
                .anyMatch(a -> a.getAlias().equalsIgnoreCase(alias.trim()));
        if (!exists) {
            product.addAlias(alias.trim(), language);
            productRepository.save(product);
        }

        return mapToResponse(product);
    }

    @Transactional
    public ProductResponse removeAlias(Long productId, String alias) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + productId));
        product.removeAlias(alias);
        Product updated = productRepository.save(product);
        return mapToResponse(updated);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + id));
        // Soft-delete to preserve references in transaction items snapshot
        product.setActive(false);
        productRepository.save(product);
    }

    private ProductResponse mapToResponse(Product product) {
        ProductResponse res = new ProductResponse();
        res.setId(product.getId());
        res.setShopId(product.getShopId());
        res.setName(product.getName());
        res.setCategory(product.getCategory());
        res.setPrice(product.getPrice());
        res.setUnit(product.getUnit());
        res.setBarcode(product.getBarcode());
        res.setDescription(product.getDescription());
        res.setActive(product.getActive());
        res.setCreatedAt(product.getCreatedAt());
        res.setUpdatedAt(product.getUpdatedAt());

        List<String> aliasList = product.getAliases()
                .stream()
                .map(ProductAlias::getAlias)
                .collect(Collectors.toList());
        res.setAliases(aliasList);

        return res;
    }
}
