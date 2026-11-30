package com.boli.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class DashboardResponse {

    private BigDecimal totalOutstanding = BigDecimal.ZERO;
    private BigDecimal todaySales = BigDecimal.ZERO;
    private BigDecimal todayCredit = BigDecimal.ZERO;
    private BigDecimal todayPayments = BigDecimal.ZERO;
    private long activeCustomersCount = 0;
    private long activeProductsCount = 0;
    private long todayTransactionCount = 0;

    private List<TransactionResponse> recentTransactions = new ArrayList<>();
    private List<CustomerResponse> topDuesCustomers = new ArrayList<>();
    private List<Map<String, Object>> topSellingItems = new ArrayList<>();

    public DashboardResponse() {
    }

    public BigDecimal getTotalOutstanding() {
        return totalOutstanding;
    }

    public void setTotalOutstanding(BigDecimal totalOutstanding) {
        this.totalOutstanding = totalOutstanding;
    }

    public BigDecimal getTodaySales() {
        return todaySales;
    }

    public void setTodaySales(BigDecimal todaySales) {
        this.todaySales = todaySales;
    }

    public BigDecimal getTodayCredit() {
        return todayCredit;
    }

    public void setTodayCredit(BigDecimal todayCredit) {
        this.todayCredit = todayCredit;
    }

    public BigDecimal getTodayPayments() {
        return todayPayments;
    }

    public void setTodayPayments(BigDecimal todayPayments) {
        this.todayPayments = todayPayments;
    }

    public long getActiveCustomersCount() {
        return activeCustomersCount;
    }

    public void setActiveCustomersCount(long activeCustomersCount) {
        this.activeCustomersCount = activeCustomersCount;
    }

    public long getActiveProductsCount() {
        return activeProductsCount;
    }

    public void setActiveProductsCount(long activeProductsCount) {
        this.activeProductsCount = activeProductsCount;
    }

    public long getTodayTransactionCount() {
        return todayTransactionCount;
    }

    public void setTodayTransactionCount(long todayTransactionCount) {
        this.todayTransactionCount = todayTransactionCount;
    }

    public List<TransactionResponse> getRecentTransactions() {
        return recentTransactions;
    }

    public void setRecentTransactions(List<TransactionResponse> recentTransactions) {
        this.recentTransactions = recentTransactions;
    }

    public List<CustomerResponse> getTopDuesCustomers() {
        return topDuesCustomers;
    }

    public void setTopDuesCustomers(List<CustomerResponse> topDuesCustomers) {
        this.topDuesCustomers = topDuesCustomers;
    }

    public List<Map<String, Object>> getTopSellingItems() {
        return topSellingItems;
    }

    public void setTopSellingItems(List<Map<String, Object>> topSellingItems) {
        this.topSellingItems = topSellingItems;
    }
}
