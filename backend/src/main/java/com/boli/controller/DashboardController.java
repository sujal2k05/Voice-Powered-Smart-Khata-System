package com.boli.controller;

import com.boli.dto.CustomerResponse;
import com.boli.dto.DashboardResponse;
import com.boli.service.CustomerService;
import com.boli.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;
    private final CustomerService customerService;

    public DashboardController(DashboardService dashboardService, CustomerService customerService) {
        this.dashboardService = dashboardService;
        this.customerService = customerService;
    }

    @GetMapping
    public ResponseEntity<DashboardResponse> getDashboard(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId) {
        return ResponseEntity.ok(dashboardService.getDashboardData(shopId));
    }

    @GetMapping("/today")
    public ResponseEntity<Map<String, Object>> getTodaySummary(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId) {
        return ResponseEntity.ok(dashboardService.getTodaySummary(shopId));
    }

    @GetMapping("/dues")
    public ResponseEntity<List<CustomerResponse>> getCustomersWithDues(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId) {
        return ResponseEntity.ok(customerService.getCustomersWithDues(shopId));
    }

    @GetMapping("/reminder/{customerId}")
    public ResponseEntity<Map<String, String>> getCustomerReminder(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                                   @PathVariable Long customerId) {
        return ResponseEntity.ok(dashboardService.generatePaymentReminder(shopId, customerId));
    }
}
