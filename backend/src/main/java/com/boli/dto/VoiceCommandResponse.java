package com.boli.dto;

import com.boli.enums.VoiceIntent;
import java.util.ArrayList;
import java.util.List;

public class VoiceCommandResponse {

    private VoiceIntent intent = VoiceIntent.UNKNOWN;
    private String originalTranscript;
    private String normalizedText;
    private String language = "en";
    private String actionStatus = "NEEDS_CLARIFICATION"; // READY_FOR_CONFIRMATION, AMBIGUOUS_CUSTOMER, PRODUCT_NOT_FOUND, INFO_DISPLAYED, ERROR
    private String spokenFeedback;
    private String displayMessage;

    private CustomerResponse customer;
    private List<CustomerResponse> ambiguousCustomers = new ArrayList<>();

    private TransactionPreviewResponse transactionPreview;
    private List<String> unrecognizedItems = new ArrayList<>();
    private Object extraData;

    public VoiceCommandResponse() {
    }

    public VoiceIntent getIntent() {
        return intent;
    }

    public void setIntent(VoiceIntent intent) {
        this.intent = intent;
    }

    public String getOriginalTranscript() {
        return originalTranscript;
    }

    public void setOriginalTranscript(String originalTranscript) {
        this.originalTranscript = originalTranscript;
    }

    public String getNormalizedText() {
        return normalizedText;
    }

    public void setNormalizedText(String normalizedText) {
        this.normalizedText = normalizedText;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public String getActionStatus() {
        return actionStatus;
    }

    public void setActionStatus(String actionStatus) {
        this.actionStatus = actionStatus;
    }

    public String getSpokenFeedback() {
        return spokenFeedback;
    }

    public void setSpokenFeedback(String spokenFeedback) {
        this.spokenFeedback = spokenFeedback;
    }

    public String getDisplayMessage() {
        return displayMessage;
    }

    public void setDisplayMessage(String displayMessage) {
        this.displayMessage = displayMessage;
    }

    public CustomerResponse getCustomer() {
        return customer;
    }

    public void setCustomer(CustomerResponse customer) {
        this.customer = customer;
    }

    public List<CustomerResponse> getAmbiguousCustomers() {
        return ambiguousCustomers;
    }

    public void setAmbiguousCustomers(List<CustomerResponse> ambiguousCustomers) {
        this.ambiguousCustomers = ambiguousCustomers;
    }

    public TransactionPreviewResponse getTransactionPreview() {
        return transactionPreview;
    }

    public void setTransactionPreview(TransactionPreviewResponse transactionPreview) {
        this.transactionPreview = transactionPreview;
    }

    public List<String> getUnrecognizedItems() {
        return unrecognizedItems;
    }

    public void setUnrecognizedItems(List<String> unrecognizedItems) {
        this.unrecognizedItems = unrecognizedItems;
    }

    public Object getExtraData() {
        return extraData;
    }

    public void setExtraData(Object extraData) {
        this.extraData = extraData;
    }
}
