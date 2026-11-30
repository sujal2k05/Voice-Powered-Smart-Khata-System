package com.boli.repository;

import com.boli.entity.TransactionItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface TransactionItemRepository extends JpaRepository<TransactionItem, Long> {

    List<TransactionItem> findByTransactionId(Long transactionId);

    @Query("SELECT ti.productNameSnapshot, SUM(ti.quantity) as totalQty " +
           "FROM TransactionItem ti JOIN ti.transaction t " +
           "WHERE t.shopId = :shopId AND t.createdAt BETWEEN :start AND :end " +
           "GROUP BY ti.productNameSnapshot " +
           "ORDER BY totalQty DESC")
    List<Object[]> findTopSellingItems(@Param("shopId") Long shopId,
                                       @Param("start") LocalDateTime start,
                                       @Param("end") LocalDateTime end);
}
