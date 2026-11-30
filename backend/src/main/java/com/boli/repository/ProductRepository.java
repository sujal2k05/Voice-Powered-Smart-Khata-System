package com.boli.repository;

import com.boli.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    List<Product> findByShopIdOrderByNameAsc(Long shopId);

    List<Product> findByShopIdAndActiveTrueOrderByNameAsc(Long shopId);

    List<Product> findByShopIdAndCategoryIgnoreCaseOrderByNameAsc(Long shopId, String category);

    Optional<Product> findFirstByShopIdAndNameIgnoreCase(Long shopId, String name);

    @Query("SELECT DISTINCT p FROM Product p LEFT JOIN p.aliases a " +
           "WHERE p.shopId = :shopId AND (" +
           "LOWER(p.name) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.category) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(a.alias) LIKE LOWER(CONCAT('%', :query, '%'))" +
           ")")
    List<Product> searchProducts(@Param("shopId") Long shopId, @Param("query") String query);

    @Query("SELECT DISTINCT p.category FROM Product p WHERE p.shopId = :shopId ORDER BY p.category ASC")
    List<String> findDistinctCategories(@Param("shopId") Long shopId);

    long countByShopIdAndActiveTrue(Long shopId);
}
