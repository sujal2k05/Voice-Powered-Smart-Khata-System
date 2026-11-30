package com.boli.repository;

import com.boli.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long> {

    List<Customer> findByShopIdAndActiveTrueOrderByNameAsc(Long shopId);

    List<Customer> findByShopIdOrderByNameAsc(Long shopId);

    @Query("SELECT c FROM Customer c WHERE c.shopId = :shopId AND LOWER(c.name) LIKE LOWER(CONCAT('%', :name, '%'))")
    List<Customer> searchByName(@Param("shopId") Long shopId, @Param("name") String name);

    Optional<Customer> findFirstByShopIdAndMobile(Long shopId, String mobile);

    Optional<Customer> findFirstByShopIdAndNameIgnoreCase(Long shopId, String name);

    @Query("SELECT c FROM Customer c WHERE c.shopId = :shopId AND c.balance > 0 ORDER BY c.balance DESC")
    List<Customer> findCustomersWithDues(@Param("shopId") Long shopId);

    @Query("SELECT COALESCE(SUM(c.balance), 0) FROM Customer c WHERE c.shopId = :shopId")
    BigDecimal getTotalOutstandingBalance(@Param("shopId") Long shopId);

    long countByShopIdAndActiveTrue(Long shopId);
}
