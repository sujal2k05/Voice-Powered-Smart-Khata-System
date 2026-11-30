package com.boli.controller;

import com.boli.dto.TransactionResponse;
import com.boli.dto.VoiceCommandRequest;
import com.boli.dto.VoiceCommandResponse;
import com.boli.dto.VoiceConfirmRequest;
import com.boli.service.BillingService;
import com.boli.service.VoiceCommandService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api/voice")
public class VoiceController {

    private final VoiceCommandService voiceCommandService;
    private final BillingService billingService;

    public VoiceController(VoiceCommandService voiceCommandService, BillingService billingService) {
        this.voiceCommandService = voiceCommandService;
        this.billingService = billingService;
    }

    @PostMapping("/command")
    public ResponseEntity<VoiceCommandResponse> processCommand(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                               @Valid @RequestBody VoiceCommandRequest request) {
        VoiceCommandResponse response = voiceCommandService.processVoiceCommand(shopId, request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/confirm")
    public ResponseEntity<TransactionResponse> confirmAction(@RequestHeader(value = "X-Shop-Id", required = false, defaultValue = "1") Long shopId,
                                                             @Valid @RequestBody VoiceConfirmRequest request) {
        TransactionResponse response = voiceCommandService.confirmVoiceAction(shopId, request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/cancel")
    public ResponseEntity<Map<String, String>> cancelAction(@RequestParam String draftId) {
        billingService.removeDraft(draftId);
        return ResponseEntity.ok(Collections.singletonMap("status", "Draft cancelled successfully"));
    }
}
