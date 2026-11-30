package com.boli.service;

import com.boli.dto.CustomerResponse;
import com.boli.dto.DashboardResponse;
import com.boli.dto.TransactionItemResponse;
import com.boli.dto.TransactionResponse;
import com.boli.entity.Customer;
import com.boli.entity.LedgerTransaction;
import com.boli.entity.Shop;
import com.boli.enums.TransactionType;
import com.boli.exception.CustomerNotFoundException;
import com.boli.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;
    private final LedgerTransactionRepository transactionRepository;
    private final TransactionItemRepository transactionItemRepository;
    private final ShopRepository shopRepository;

    public DashboardService(CustomerRepository customerRepository,
                            ProductRepository productRepository,
                            LedgerTransactionRepository transactionRepository,
                            TransactionItemRepository transactionItemRepository,
                            ShopRepository shopRepository) {
        this.customerRepository = customerRepository;
        this.productRepository = productRepository;
        this.transactionRepository = transactionRepository;
        this.transactionItemRepository = transactionItemRepository;
        this.shopRepository = shopRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboardData(Long shopId) {
        Long targetShopId = shopId != null ? shopId : 1L;

        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        LocalDateTime endOfDay = LocalDate.now().atTime(LocalTime.MAX);

        DashboardResponse res = new DashboardResponse();
        res.setTotalOutstanding(customerRepository.getTotalOutstandingBalance(targetShopId));
        res.setActiveCustomersCount(customerRepository.countByShopIdAndActiveTrue(targetShopId));
        res.setActiveProductsCount(productRepository.countByShopIdAndActiveTrue(targetShopId));

        BigDecimal todaySales = transactionRepository.sumAmountByTypeAndDateRange(targetShopId, TransactionType.CREDIT, startOfDay, endOfDay);
        res.setTodaySales(todaySales);
        res.setTodayCredit(todaySales);

        BigDecimal todayPayments = transactionRepository.sumAmountByTypeAndDateRange(targetShopId, TransactionType.PAYMENT, startOfDay, endOfDay);
        res.setTodayPayments(todayPayments);

        long todayTxCount = transactionRepository.countTransactionsByDateRange(targetShopId, startOfDay, endOfDay);
        res.setTodayTransactionCount(todayTxCount);

        // Recent 10 transactions
        List<LedgerTransaction> recentTxs = transactionRepository.findByShopIdOrderByCreatedAtDesc(targetShopId);
        List<TransactionResponse> recentResponses = recentTxs.stream()
                .limit(10)
                .map(this::mapTransactionToResponse)
                .collect(Collectors.toList());
        res.setRecentTransactions(recentResponses);

        // Top 5 customers with dues
        List<Customer> duesCustomers = customerRepository.findCustomersWithDues(targetShopId);
        List<CustomerResponse> duesResponses = duesCustomers.stream()
                .limit(5)
                .map(this::mapCustomerToResponse)
                .collect(Collectors.toList());
        res.setTopDuesCustomers(duesResponses);

        // Top selling items
        List<Object[]> topItemsData = transactionItemRepository.findTopSellingItems(targetShopId, startOfDay, endOfDay);
        List<Map<String, Object>> topItemsList = new ArrayList<>();
        for (Object[] row : topItemsData) {
            Map<String, Object> itemMap = new HashMap<>();
            itemMap.put("productName", row[0]);
            itemMap.put("totalQuantity", row[1]);
            topItemsList.add(itemMap);
        }
        res.setTopSellingItems(topItemsList);

        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTodaySummary(Long shopId) {
        Long targetShopId = shopId != null ? shopId : 1L;
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        LocalDateTime endOfDay = LocalDate.now().atTime(LocalTime.MAX);

        BigDecimal todaySales = transactionRepository.sumAmountByTypeAndDateRange(targetShopId, TransactionType.CREDIT, startOfDay, endOfDay);
        BigDecimal todayPayments = transactionRepository.sumAmountByTypeAndDateRange(targetShopId, TransactionType.PAYMENT, startOfDay, endOfDay);
        long count = transactionRepository.countTransactionsByDateRange(targetShopId, startOfDay, endOfDay);
        List<Long> customerIds = transactionRepository.findDistinctCustomerIdsByDateRange(targetShopId, startOfDay, endOfDay);

        Map<String, Object> summary = new HashMap<>();
        summary.put("todaySales", todaySales);
        summary.put("todayCredit", todaySales);
        summary.put("todayPayments", todayPayments);
        summary.put("todayTransactionCount", count);
        summary.put("customersServedToday", customerIds.size());

        return summary;
    }

    @Transactional(readOnly = true)
    public Map<String, String> generatePaymentReminder(Long shopId, Long customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new CustomerNotFoundException("Customer not found with id: " + customerId));

        Shop shop = shopRepository.findById(shopId != null ? shopId : 1L)
                .orElse(new Shop("Boli Store", "Shopkeeper", "", "en"));

        BigDecimal balance = customer.getBalance();

        String en = String.format("Hello %s, your pending balance at %s is ₹%s. Whenever convenient, please clear your outstanding amount. Thank you!",
                customer.getName(), shop.getShopName(), balance);

        String hi = String.format("नमस्ते %s जी, %s पर आपका बकाया ₹%s है। सुविधा अनुसार कृपया अपना बकाया जमा कर दें। धन्यवाद!",
                customer.getName(), shop.getShopName(), balance);

        String mr = String.format("नमस्कार %s, %s येथे आपली बाकी रक्कम ₹%s आहे. आपल्या सोयीनुसार कृपया उधारीची रक्कम जमा करावी. धन्यवाद!",
                customer.getName(), shop.getShopName(), balance);

        Map<String, String> reminders = new HashMap<>();
        reminders.put("customerName", customer.getName());
        reminders.put("mobile", customer.getMobile());
        reminders.put("balance", balance.toString());
        reminders.put("reminderEn", en);
        reminders.put("reminderHi", hi);
        reminders.put("reminderMr", mr);

        return reminders;
    }

    private TransactionResponse mapTransactionToResponse(LedgerTransaction tx) {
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
            List<TransactionItemResponse> items = tx.getItems().stream().map(it -> {
                TransactionItemResponse ir = new TransactionItemResponse();
                ir.setId(it.getId());
                ir.setProductId(it.getProductId());
                ir.setProductName(it.getProductNameSnapshot());
                ir.setQuantity(it.getQuantity());
                ir.setUnit(it.getUnit());
                ir.setUnitPrice(it.getPriceSnapshot());
                ir.setLineTotal(it.getLineTotal());
                return ir;
            }).collect(Collectors.toList());
            res.setItems(items);
        }

        return res;
    }

    private CustomerResponse mapCustomerToResponse(Customer c) {
        CustomerResponse cr = new CustomerResponse();
        cr.setId(c.getId());
        cr.setShopId(c.getShopId());
        cr.setName(c.getName());
        cr.setMobile(c.getMobile());
        cr.setAddress(c.getAddress());
        cr.setBalance(c.getBalance());
        cr.setActive(c.getActive());
        cr.setCreatedAt(c.getCreatedAt());
        return cr;
    }
}
