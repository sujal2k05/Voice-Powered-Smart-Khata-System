package com.boli.dto;

import com.boli.enums.TransactionType;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class TransactionPreviewResponse {

    private String draftId;
    private Long customerId;
    private String customerName;
    private String customerMobile;
    private TransactionType transactionType;
    private BigDecimal previousBalance = BigDecimal.ZERO;
    private BigDecimal transactionAmount = BigDecimal.ZERO;
    private BigDecimal newBalance = BigDecimal.ZERO;
    private List<TransactionItemResponse> items = new ArrayList<>();
    private boolean valid = true;
    private String message;
    private List<String> warnings = new ArrayList<>();

    public TransactionPreviewResponse() {
    }

    public String getDraftId() {
        return draftId;
    }

    public void setDraftId(String draftId) {
        this.draftId = draftId;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Long customerId) {
        this.customerId = customerId;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getCustomerMobile() {
        return customerMobile;
    }

    public void setCustomerMobile(String customerMobile) {
        this.customerMobile = customerMobile;
    }

    public TransactionType getTransactionType() {
        return transactionType;
    }

    public void setTransactionType(TransactionType transactionType) {
        this.transactionType = transactionType;
    }

    public BigDecimal getPreviousBalance() {
        return previousBalance;
    }

    public void setPreviousBalance(BigDecimal previousBalance) {
        this.previousBalance = previousBalance;
    }

    public BigDecimal getTransactionAmount() {
        return transactionAmount;
    }

    public void setTransactionAmount(BigDecimal transactionAmount) {
        this.transactionAmount = transactionAmount;
    }

    public BigDecimal getNewBalance() {
        return newBalance;
    }

    public void setNewBalance(BigDecimal newBalance) {
        this.newBalance = newBalance;
    }

    public List<TransactionItemResponse> getItems() {
        return items;
    }

    public void setItems(List<TransactionItemResponse> items) {
        this.items = items;
    }

    public boolean isValid() {
        return valid;
    }

    public void setValid(boolean valid) {
        this.valid = valid;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public List<String> getWarnings() {
        return warnings;
    }

    public void setWarnings(List<String> warnings) {
        this.warnings = warnings;
    }
}
