package com.boli.service;

import com.boli.dto.*;
import com.boli.entity.Customer;
import com.boli.entity.Product;
import com.boli.enums.ProductUnit;
import com.boli.enums.TransactionType;
import com.boli.exception.CustomerNotFoundException;
import com.boli.exception.InvalidTransactionException;
import com.boli.exception.ProductNotFoundException;
import com.boli.repository.CustomerRepository;
import com.boli.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class BillingService {

    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;

    // In-memory draft cache for confirmation safety & idempotency
    private final Map<String, TransactionPreviewResponse> draftStore = new ConcurrentHashMap<>();

    public BillingService(ProductRepository productRepository, CustomerRepository customerRepository) {
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
    }

    public TransactionPreviewResponse calculateCreditPreview(Long shopId, Long customerId, List<TransactionItemRequest> items) {
        Long targetShopId = shopId != null ? shopId : 1L;

        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new CustomerNotFoundException("Customer not found with id: " + customerId));

        if (!Boolean.TRUE.equals(customer.getActive())) {
            throw new InvalidTransactionException("Customer account is inactive");
        }

        if (items == null || items.isEmpty()) {
            throw new InvalidTransactionException("Transaction must contain at least one product item");
        }

        TransactionPreviewResponse preview = new TransactionPreviewResponse();
        String draftId = UUID.randomUUID().toString();
        preview.setDraftId(draftId);
        preview.setCustomerId(customer.getId());
        preview.setCustomerName(customer.getName());
        preview.setCustomerMobile(customer.getMobile());
        preview.setTransactionType(TransactionType.CREDIT);
        preview.setPreviousBalance(customer.getBalance());

        BigDecimal grandTotal = BigDecimal.ZERO;
        List<TransactionItemResponse> itemResponses = new ArrayList<>();
        List<String> warnings = new ArrayList<>();

        for (TransactionItemRequest itemReq : items) {
            Product product;
            if (itemReq.getProductId() != null) {
                product = productRepository.findById(itemReq.getProductId())
                        .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + itemReq.getProductId()));
            } else if (itemReq.getProductName() != null && !itemReq.getProductName().trim().isEmpty()) {
                product = productRepository.findFirstByShopIdAndNameIgnoreCase(targetShopId, itemReq.getProductName().trim())
                        .orElseThrow(() -> new ProductNotFoundException("Product '" + itemReq.getProductName() + "' not found in catalog"));
            } else {
                throw new InvalidTransactionException("Item must specify product id or product name");
            }

            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new InvalidTransactionException("Product '" + product.getName() + "' is currently inactive in your catalog");
            }

            if (product.getPrice() == null || product.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
                throw new InvalidTransactionException("Product '" + product.getName() + "' does not have a valid price configured");
            }

            // Convert and validate units
            BigDecimal normalizedQuantity = convertQuantity(itemReq.getQuantity(), itemReq.getUnit(), product.getUnit(), product.getName());
            BigDecimal lineTotal = normalizedQuantity.multiply(product.getPrice()).setScale(2, RoundingMode.HALF_UP);

            TransactionItemResponse itemResp = new TransactionItemResponse();
            itemResp.setProductId(product.getId());
            itemResp.setProductName(product.getName());
            itemResp.setQuantity(itemReq.getQuantity());
            itemResp.setUnit(itemReq.getUnit());
            itemResp.setUnitPrice(product.getPrice());
            itemResp.setLineTotal(lineTotal);

            itemResponses.add(itemResp);
            grandTotal = grandTotal.add(lineTotal);
        }

        preview.setItems(itemResponses);
        preview.setTransactionAmount(grandTotal);
        preview.setNewBalance(customer.getBalance().add(grandTotal));
        preview.setWarnings(warnings);
        preview.setValid(true);
        preview.setMessage("Calculated " + itemResponses.size() + " items for ₹" + grandTotal);

        draftStore.put(draftId, preview);
        return preview;
    }

    public TransactionPreviewResponse calculatePaymentPreview(Long customerId, BigDecimal paymentAmount) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new CustomerNotFoundException("Customer not found with id: " + customerId));

        if (!Boolean.TRUE.equals(customer.getActive())) {
            throw new InvalidTransactionException("Customer account is inactive");
        }

        if (paymentAmount == null || paymentAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidTransactionException("Payment amount must be greater than zero");
        }

        TransactionPreviewResponse preview = new TransactionPreviewResponse();
        String draftId = UUID.randomUUID().toString();
        preview.setDraftId(draftId);
        preview.setCustomerId(customer.getId());
        preview.setCustomerName(customer.getName());
        preview.setCustomerMobile(customer.getMobile());
        preview.setTransactionType(TransactionType.PAYMENT);
        preview.setPreviousBalance(customer.getBalance());
        preview.setTransactionAmount(paymentAmount);
        preview.setNewBalance(customer.getBalance().subtract(paymentAmount));

        List<String> warnings = new ArrayList<>();
        if (paymentAmount.compareTo(customer.getBalance()) > 0) {
            warnings.add("Payment amount (₹" + paymentAmount + ") is greater than current dues (₹" + customer.getBalance() + "). New balance will be in advance/credit.");
        }
        preview.setWarnings(warnings);
        preview.setValid(true);
        preview.setMessage("Payment of ₹" + paymentAmount + " for " + customer.getName());

        draftStore.put(draftId, preview);
        return preview;
    }

    public BigDecimal convertQuantity(BigDecimal qty, ProductUnit requestedUnit, ProductUnit baseUnit, String productName) {
        if (qty == null || qty.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidTransactionException("Quantity must be greater than zero for product: " + productName);
        }

        if (requestedUnit == baseUnit) {
            return qty;
        }

        // Weight conversion: KG and G
        if (baseUnit == ProductUnit.KG && requestedUnit == ProductUnit.G) {
            return qty.divide(BigDecimal.valueOf(1000), 4, RoundingMode.HALF_UP);
        }
        if (baseUnit == ProductUnit.G && requestedUnit == ProductUnit.KG) {
            return qty.multiply(BigDecimal.valueOf(1000));
        }

        // Volume conversion: LITRE and ML
        if (baseUnit == ProductUnit.LITRE && requestedUnit == ProductUnit.ML) {
            return qty.divide(BigDecimal.valueOf(1000), 4, RoundingMode.HALF_UP);
        }
        if (baseUnit == ProductUnit.ML && requestedUnit == ProductUnit.LITRE) {
            return qty.multiply(BigDecimal.valueOf(1000));
        }

        // Dozen to piece conversion if applicable
        if (baseUnit == ProductUnit.PIECE && requestedUnit == ProductUnit.DOZEN) {
            return qty.multiply(BigDecimal.valueOf(12));
        }
        if (baseUnit == ProductUnit.DOZEN && requestedUnit == ProductUnit.PIECE) {
            return qty.divide(BigDecimal.valueOf(12), 4, RoundingMode.HALF_UP);
        }

        // Incompatible units
        throw new InvalidTransactionException("Incompatible unit '" + requestedUnit.getDisplayName() +
                "' for product '" + productName + "' (catalog unit is '" + baseUnit.getDisplayName() + "')");
    }

    public TransactionPreviewResponse consumeDraft(String draftId) {
        if (draftId == null) return null;
        return draftStore.remove(draftId);
    }

    public void removeDraft(String draftId) {
        if (draftId != null) {
            draftStore.remove(draftId);
        }
    }
}
