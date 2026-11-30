package com.boli.service;

import com.boli.dto.CustomerRequest;
import com.boli.dto.CustomerResponse;
import com.boli.entity.Customer;
import com.boli.entity.LedgerTransaction;
import com.boli.enums.TransactionType;
import com.boli.exception.CustomerNotFoundException;
import com.boli.exception.DuplicateRecordException;
import com.boli.repository.CustomerRepository;
import com.boli.repository.LedgerTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final LedgerTransactionRepository transactionRepository;

    public CustomerService(CustomerRepository customerRepository,
                           LedgerTransactionRepository transactionRepository) {
        this.customerRepository = customerRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional
    public CustomerResponse createCustomer(Long shopId, CustomerRequest request) {
        Long targetShopId = shopId != null ? shopId : 1L;

        // Check if customer with same name already exists in this shop
        Optional<Customer> existing = customerRepository.findFirstByShopIdAndNameIgnoreCase(targetShopId, request.getName().trim());
        if (existing.isPresent()) {
            throw new DuplicateRecordException("A customer named '" + request.getName().trim() + "' already exists");
        }

        Customer customer = new Customer(targetShopId, request.getName().trim(), request.getMobile(), request.getAddress());
        Customer saved = customerRepository.save(customer);
        return mapToResponse(saved);
    }

    public List<CustomerResponse> getAllCustomers(Long shopId) {
        Long targetShopId = shopId != null ? shopId : 1L;
        return customerRepository.findByShopIdOrderByNameAsc(targetShopId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public CustomerResponse getCustomerById(Long id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new CustomerNotFoundException("Customer not found with id: " + id));
        return mapToResponseWithStats(customer);
    }

    public List<CustomerResponse> searchCustomers(Long shopId, String query) {
        Long targetShopId = shopId != null ? shopId : 1L;
        if (query == null || query.trim().isEmpty()) {
            return getAllCustomers(targetShopId);
        }
        return customerRepository.searchByName(targetShopId, query.trim())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<CustomerResponse> getCustomersWithDues(Long shopId) {
        Long targetShopId = shopId != null ? shopId : 1L;
        return customerRepository.findCustomersWithDues(targetShopId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public CustomerResponse updateCustomer(Long id, CustomerRequest request) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new CustomerNotFoundException("Customer not found with id: " + id));

        customer.setName(request.getName().trim());
        customer.setMobile(request.getMobile());
        customer.setAddress(request.getAddress());

        Customer updated = customerRepository.save(customer);
        return mapToResponse(updated);
    }

    @Transactional
    public CustomerResponse toggleCustomerStatus(Long id, boolean active) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new CustomerNotFoundException("Customer not found with id: " + id));
        customer.setActive(active);
        Customer updated = customerRepository.save(customer);
        return mapToResponse(updated);
    }

    @Transactional
    public void deleteCustomer(Long id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new CustomerNotFoundException("Customer not found with id: " + id));
        // Soft delete to preserve financial ledger integrity
        customer.setActive(false);
        customerRepository.save(customer);
    }

    private CustomerResponse mapToResponse(Customer customer) {
        CustomerResponse res = new CustomerResponse();
        res.setId(customer.getId());
        res.setShopId(customer.getShopId());
        res.setName(customer.getName());
        res.setMobile(customer.getMobile());
        res.setAddress(customer.getAddress());
        res.setBalance(customer.getBalance());
        res.setActive(customer.getActive());
        res.setCreatedAt(customer.getCreatedAt());
        return res;
    }

    private CustomerResponse mapToResponseWithStats(Customer customer) {
        CustomerResponse res = mapToResponse(customer);
        List<LedgerTransaction> txs = transactionRepository.findByShopIdAndCustomerIdOrderByCreatedAtDesc(customer.getShopId(), customer.getId());
        res.setTransactionCount(txs.size());

        BigDecimal totalPurchases = BigDecimal.ZERO;
        BigDecimal totalPayments = BigDecimal.ZERO;
        for (LedgerTransaction tx : txs) {
            if (tx.getTransactionType() == TransactionType.CREDIT) {
                totalPurchases = totalPurchases.add(tx.getTotalAmount());
            } else if (tx.getTransactionType() == TransactionType.PAYMENT) {
                totalPayments = totalPayments.add(tx.getTotalAmount());
            }
        }
        res.setTotalPurchases(totalPurchases);
        res.setTotalPayments(totalPayments);
        return res;
    }
}
