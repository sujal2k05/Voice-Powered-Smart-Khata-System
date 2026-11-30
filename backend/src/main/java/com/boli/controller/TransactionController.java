package com.boli.controller;

import com.boli.dto.*;
import com.boli.enums.TransactionType;
import com.boli.service.BillingService;
import com.boli.service.TransactionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionService transactionService;
    private final BillingService billingService;

    public TransactionController(TransactionService transactionService, BillingService billingService) {
        this.transactionService = transactionService;
        this.billingService = billingService;
    }

    @PostMapping("/preview/credit")
    public ResponseEntity<TransactionPreviewResponse> previewCredit(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                                    @Valid @RequestBody CreditTransactionRequest request) {
        TransactionPreviewResponse preview = billingService.calculateCreditPreview(shopId, request.getCustomerId(), request.getItems());
        return ResponseEntity.ok(preview);
    }

    @PostMapping("/preview/payment")
    public ResponseEntity<TransactionPreviewResponse> previewPayment(@Valid @RequestBody PaymentRequest request) {
        TransactionPreviewResponse preview = billingService.calculatePaymentPreview(request.getCustomerId(), request.getAmount());
        return ResponseEntity.ok(preview);
    }

    @PostMapping("/credit")
    public ResponseEntity<TransactionResponse> recordCredit(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                            @Valid @RequestBody CreditTransactionRequest request) {
        TransactionResponse recorded = transactionService.recordCredit(shopId, request);
        return new ResponseEntity<>(recorded, HttpStatus.CREATED);
    }

    @PostMapping("/payment")
    public ResponseEntity<TransactionResponse> recordPayment(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                             @Valid @RequestBody PaymentRequest request) {
        TransactionResponse recorded = transactionService.recordPayment(shopId, request);
        return new ResponseEntity<>(recorded, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<TransactionResponse>> getTransactions(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                                     @RequestParam(required = false) Long customerId,
                                                                     @RequestParam(required = false) TransactionType type) {
        return ResponseEntity.ok(transactionService.getTransactions(shopId, customerId, type));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TransactionResponse> getTransactionById(@PathVariable Long id) {
        return ResponseEntity.ok(transactionService.getTransactionById(id));
    }

    @GetMapping("/{id}/receipt")
    public ResponseEntity<ReceiptResponse> getReceipt(@PathVariable Long id) {
        return ResponseEntity.ok(transactionService.getReceipt(id));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<List<TransactionResponse>> getTransactionsByCustomer(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                                               @PathVariable Long customerId) {
        return ResponseEntity.ok(transactionService.getTransactions(shopId, customerId, null));
    }
}
