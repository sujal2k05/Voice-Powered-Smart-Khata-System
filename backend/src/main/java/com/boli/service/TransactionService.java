package com.boli.service;

import com.boli.dto.*;
import com.boli.entity.Customer;
import com.boli.entity.LedgerTransaction;
import com.boli.entity.Product;
import com.boli.entity.Shop;
import com.boli.entity.TransactionItem;
import com.boli.enums.TransactionType;
import com.boli.exception.CustomerNotFoundException;
import com.boli.exception.InvalidTransactionException;
import com.boli.exception.ProductNotFoundException;
import com.boli.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class TransactionService {

    private final LedgerTransactionRepository transactionRepository;
    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;
    private final ShopRepository shopRepository;
    private final BillingService billingService;

    // Idempotency cache: prevents duplicate financial transactions from network retries or double clicks
    private final Set<String> processedDraftIds = Collections.newSetFromMap(new ConcurrentHashMap<>());

    public TransactionService(LedgerTransactionRepository transactionRepository,
                              CustomerRepository customerRepository,
                              ProductRepository productRepository,
                              ShopRepository shopRepository,
                              BillingService billingService) {
        this.transactionRepository = transactionRepository;
        this.customerRepository = customerRepository;
        this.productRepository = productRepository;
        this.shopRepository = shopRepository;
        this.billingService = billingService;
    }

    @Transactional
    public TransactionResponse recordCredit(Long shopId, CreditTransactionRequest request) {
        Long targetShopId = shopId != null ? shopId : 1L;

        // Idempotency protection
        if (request.getDraftId() != null && !request.getDraftId().trim().isEmpty()) {
            if (processedDraftIds.contains(request.getDraftId())) {
                throw new InvalidTransactionException("This transaction draft has already been confirmed and processed");
            }
            processedDraftIds.add(request.getDraftId());
            billingService.consumeDraft(request.getDraftId());
        }

        Customer customer = customerRepository.findById(request.getCustomerId())
                .orElseThrow(() -> new CustomerNotFoundException("Customer not found with id: " + request.getCustomerId()));

        if (!Boolean.TRUE.equals(customer.getActive())) {
            throw new InvalidTransactionException("Cannot record credit for an inactive customer");
        }

        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new InvalidTransactionException("Credit transaction must have at least one item");
        }

        BigDecimal grandTotal = BigDecimal.ZERO;
        List<TransactionItem> transactionItems = new ArrayList<>();

        for (TransactionItemRequest itemReq : request.getItems()) {
            Product product;
            if (itemReq.getProductId() != null) {
                product = productRepository.findById(itemReq.getProductId())
                        .orElseThrow(() -> new ProductNotFoundException("Product not found with id: " + itemReq.getProductId()));
            } else {
                product = productRepository.findFirstByShopIdAndNameIgnoreCase(targetShopId, itemReq.getProductName().trim())
                        .orElseThrow(() -> new ProductNotFoundException("Product '" + itemReq.getProductName() + "' not found"));
            }

            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new InvalidTransactionException("Product '" + product.getName() + "' is inactive");
            }

            BigDecimal normalizedQuantity = billingService.convertQuantity(itemReq.getQuantity(), itemReq.getUnit(), product.getUnit(), product.getName());
            BigDecimal lineTotal = normalizedQuantity.multiply(product.getPrice()).setScale(2, RoundingMode.HALF_UP);

            TransactionItem ti = new TransactionItem();
            ti.setProductId(product.getId());
            ti.setProductNameSnapshot(product.getName());
            ti.setQuantity(itemReq.getQuantity());
            ti.setUnit(itemReq.getUnit());
            ti.setPriceSnapshot(product.getPrice());
            ti.setLineTotal(lineTotal);

            transactionItems.add(ti);
            grandTotal = grandTotal.add(lineTotal);
        }

        BigDecimal balanceAfter = customer.getBalance().add(grandTotal);
        customer.setBalance(balanceAfter);
        customerRepository.save(customer);

        String desc = request.getDescription();
        if (desc == null || desc.trim().isEmpty()) {
            desc = "Purchase: " + transactionItems.stream().map(ti -> ti.getQuantity() + " " + ti.getUnit().getCode() + " " + ti.getProductNameSnapshot()).collect(Collectors.joining(", "));
        }

        LedgerTransaction tx = new LedgerTransaction(targetShopId, customer, TransactionType.CREDIT, grandTotal, desc, balanceAfter);
        for (TransactionItem item : transactionItems) {
            tx.addItem(item);
        }

        LedgerTransaction savedTx = transactionRepository.save(tx);
        return mapToResponse(savedTx);
    }

    @Transactional
    public TransactionResponse recordPayment(Long shopId, PaymentRequest request) {
        Long targetShopId = shopId != null ? shopId : 1L;

        if (request.getDraftId() != null && !request.getDraftId().trim().isEmpty()) {
            if (processedDraftIds.contains(request.getDraftId())) {
                throw new InvalidTransactionException("This payment draft has already been confirmed and processed");
            }
            processedDraftIds.add(request.getDraftId());
            billingService.consumeDraft(request.getDraftId());
        }

        Customer customer = customerRepository.findById(request.getCustomerId())
                .orElseThrow(() -> new CustomerNotFoundException("Customer not found with id: " + request.getCustomerId()));

        if (!Boolean.TRUE.equals(customer.getActive())) {
            throw new InvalidTransactionException("Cannot record payment for an inactive customer");
        }

        if (request.getAmount() == null || request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidTransactionException("Payment amount must be greater than zero");
        }

        BigDecimal balanceAfter = customer.getBalance().subtract(request.getAmount());
        customer.setBalance(balanceAfter);
        customerRepository.save(customer);

        String desc = request.getDescription();
        if (desc == null || desc.trim().isEmpty()) {
            desc = "Payment received of ₹" + request.getAmount();
        }

        LedgerTransaction tx = new LedgerTransaction(targetShopId, customer, TransactionType.PAYMENT, request.getAmount(), desc, balanceAfter);
        LedgerTransaction savedTx = transactionRepository.save(tx);
        return mapToResponse(savedTx);
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getTransactions(Long shopId, Long customerId, TransactionType type) {
        Long targetShopId = shopId != null ? shopId : 1L;
        List<LedgerTransaction> list;

        if (customerId != null) {
            list = transactionRepository.findByShopIdAndCustomerIdOrderByCreatedAtDesc(targetShopId, customerId);
        } else if (type != null) {
            list = transactionRepository.findByShopIdAndTransactionTypeOrderByCreatedAtDesc(targetShopId, type);
        } else {
            list = transactionRepository.findByShopIdOrderByCreatedAtDesc(targetShopId);
        }

        return list.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TransactionResponse getTransactionById(Long id) {
        LedgerTransaction tx = transactionRepository.findById(id)
                .orElseThrow(() -> new InvalidTransactionException("Transaction not found with id: " + id));
        return mapToResponse(tx);
    }

    @Transactional(readOnly = true)
    public ReceiptResponse getReceipt(Long id) {
        LedgerTransaction tx = transactionRepository.findById(id)
                .orElseThrow(() -> new InvalidTransactionException("Transaction not found with id: " + id));

        Optional<Shop> shopOpt = shopRepository.findById(tx.getShopId());
        String shopName = shopOpt.map(Shop::getShopName).orElse("Boli Smart Khata");
        String ownerName = shopOpt.map(Shop::getOwnerName).orElse("Shopkeeper");
        String shopMobile = shopOpt.map(Shop::getMobile).orElse("");

        ReceiptResponse receipt = new ReceiptResponse();
        receipt.setShopName(shopName);
        receipt.setOwnerName(ownerName);
        receipt.setShopMobile(shopMobile);
        receipt.setTransactionId(tx.getId());
        receipt.setReceiptNumber(String.format("BOLI-%06d", tx.getId()));
        receipt.setDateTime(tx.getCreatedAt());
        receipt.setCustomerName(tx.getCustomer().getName());
        receipt.setCustomerMobile(tx.getCustomer().getMobile());
        receipt.setTransactionType(tx.getTransactionType().name());
        receipt.setGrandTotal(tx.getTotalAmount());
        receipt.setBalanceAfter(tx.getBalanceAfter());

        List<TransactionItemResponse> itemResponses = tx.getItems().stream().map(this::mapItemToResponse).collect(Collectors.toList());
        receipt.setItems(itemResponses);

        BigDecimal prevBalance;
        if (tx.getTransactionType() == TransactionType.CREDIT) {
            prevBalance = tx.getBalanceAfter().subtract(tx.getTotalAmount());
        } else {
            prevBalance = tx.getBalanceAfter().add(tx.getTotalAmount());
        }
        receipt.setPreviousBalance(prevBalance);
        receipt.setSubtotal(tx.getTotalAmount());

        // Generate formatted text receipt
        StringBuilder sb = new StringBuilder();
        sb.append("========================================\n");
        sb.append(shopName.toUpperCase()).append("\n");
        if (!shopMobile.isEmpty()) sb.append("Contact: ").append(shopMobile).append("\n");
        sb.append("Receipt No: ").append(receipt.getReceiptNumber()).append("\n");
        sb.append("Date: ").append(tx.getCreatedAt().format(DateTimeFormatter.ofPattern("dd-MM-yyyy hh:mm a"))).append("\n");
        sb.append("Customer: ").append(tx.getCustomer().getName()).append("\n");
        sb.append("----------------------------------------\n");
        if (!itemResponses.isEmpty()) {
            sb.append(String.format("%-18s %6s %6s %7s\n", "Item", "Qty", "Rate", "Total"));
            sb.append("----------------------------------------\n");
            for (TransactionItemResponse it : itemResponses) {
                sb.append(String.format("%-18s %6s %6s %7s\n",
                        it.getProductName().length() > 18 ? it.getProductName().substring(0, 15) + "..." : it.getProductName(),
                        it.getQuantity() + " " + it.getUnit().getCode(),
                        "₹" + it.getUnitPrice(),
                        "₹" + it.getLineTotal()));
            }
            sb.append("----------------------------------------\n");
        }
        sb.append(String.format("Transaction Amount: ₹%.2f\n", tx.getTotalAmount()));
        sb.append(String.format("Previous Balance:   ₹%.2f\n", prevBalance));
        sb.append(String.format("Current Balance:    ₹%.2f\n", tx.getBalanceAfter()));
        sb.append("========================================\n");
        sb.append("Thank you for shopping with us!\n");

        receipt.setFormattedReceiptText(sb.toString());
        return receipt;
    }

    private TransactionResponse mapToResponse(LedgerTransaction tx) {
        TransactionResponse res = new TransactionResponse();
        res.setId(tx.getId());
        res.setShopId(tx.getShopId());
        res.setCustomerId(tx.getCustomer().getId());
        res.setCustomerName(tx.getCustomer().getName());
        res.setCustomerMobile(tx.getCustomer().getMobile());
        res.setTransactionType(tx.getTransactionType());
        res.setTotalAmount(tx.getTotalAmount());
        res.setDescription(tx.getDescription());
        res.setBalanceAfter(tx.getBalanceAfter());
        res.setCreatedAt(tx.getCreatedAt());

        if (tx.getItems() != null) {
            res.setItems(tx.getItems().stream().map(this::mapItemToResponse).collect(Collectors.toList()));
        }

        return res;
    }

    private TransactionItemResponse mapItemToResponse(TransactionItem item) {
        TransactionItemResponse res = new TransactionItemResponse();
        res.setId(item.getId());
        res.setProductId(item.getProductId());
        res.setProductName(item.getProductNameSnapshot());
        res.setQuantity(item.getQuantity());
        res.setUnit(item.getUnit());
        res.setUnitPrice(item.getPriceSnapshot());
        res.setLineTotal(item.getLineTotal());
        return res;
    }
}
