package com.boli.repository;

import com.boli.entity.LedgerTransaction;
import com.boli.enums.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface LedgerTransactionRepository extends JpaRepository<LedgerTransaction, Long> {

    List<LedgerTransaction> findByShopIdOrderByCreatedAtDesc(Long shopId);

    List<LedgerTransaction> findByShopIdAndCustomerIdOrderByCreatedAtDesc(Long shopId, Long customerId);

    List<LedgerTransaction> findByShopIdAndTransactionTypeOrderByCreatedAtDesc(Long shopId, TransactionType transactionType);

    List<LedgerTransaction> findByShopIdAndCreatedAtBetweenOrderByCreatedAtDesc(Long shopId, LocalDateTime start, LocalDateTime end);

    @Query("SELECT COALESCE(SUM(t.totalAmount), 0) FROM LedgerTransaction t " +
           "WHERE t.shopId = :shopId AND t.transactionType = :type AND t.createdAt BETWEEN :start AND :end")
    BigDecimal sumAmountByTypeAndDateRange(@Param("shopId") Long shopId,
                                           @Param("type") TransactionType type,
                                           @Param("start") LocalDateTime start,
                                           @Param("end") LocalDateTime end);

    @Query("SELECT COUNT(t) FROM LedgerTransaction t " +
           "WHERE t.shopId = :shopId AND t.createdAt BETWEEN :start AND :end")
    long countTransactionsByDateRange(@Param("shopId") Long shopId,
                                      @Param("start") LocalDateTime start,
                                      @Param("end") LocalDateTime end);

    @Query("SELECT DISTINCT t.customer.id FROM LedgerTransaction t " +
           "WHERE t.shopId = :shopId AND t.createdAt BETWEEN :start AND :end")
    List<Long> findDistinctCustomerIdsByDateRange(@Param("shopId") Long shopId,
                                                 @Param("start") LocalDateTime start,
                                                 @Param("end") LocalDateTime end);
}
