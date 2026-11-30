package com.boli.repository;

import com.boli.entity.ProductAlias;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductAliasRepository extends JpaRepository<ProductAlias, Long> {

    @Query("SELECT pa FROM ProductAlias pa WHERE LOWER(pa.alias) = LOWER(:alias) AND pa.product.shopId = :shopId")
    List<ProductAlias> findByShopIdAndAliasIgnoreCase(@Param("shopId") Long shopId, @Param("alias") String alias);

    List<ProductAlias> findByProductId(Long productId);
}
