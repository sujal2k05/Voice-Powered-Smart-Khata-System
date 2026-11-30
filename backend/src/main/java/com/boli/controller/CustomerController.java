package com.boli.controller;

import com.boli.dto.CustomerRequest;
import com.boli.dto.CustomerResponse;
import com.boli.service.CustomerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @PostMapping
    public ResponseEntity<CustomerResponse> createCustomer(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                           @Valid @RequestBody CustomerRequest request) {
        CustomerResponse created = customerService.createCustomer(shopId, request);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<CustomerResponse>> getCustomers(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                               @RequestParam(required = false) String query,
                                                               @RequestParam(required = false, defaultValue = "false") boolean duesOnly) {
        if (duesOnly) {
            return ResponseEntity.ok(customerService.getCustomersWithDues(shopId));
        }
        if (query != null && !query.trim().isEmpty()) {
            return ResponseEntity.ok(customerService.searchCustomers(shopId, query));
        }
        return ResponseEntity.ok(customerService.getAllCustomers(shopId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CustomerResponse> getCustomerById(@PathVariable Long id) {
        return ResponseEntity.ok(customerService.getCustomerById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CustomerResponse> updateCustomer(@PathVariable Long id,
                                                           @Valid @RequestBody CustomerRequest request) {
        return ResponseEntity.ok(customerService.updateCustomer(id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<CustomerResponse> toggleStatus(@PathVariable Long id,
                                                         @RequestParam boolean active) {
        return ResponseEntity.ok(customerService.toggleCustomerStatus(id, active));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCustomer(@PathVariable Long id) {
        customerService.deleteCustomer(id);
        return ResponseEntity.noContent().build();
    }
}
