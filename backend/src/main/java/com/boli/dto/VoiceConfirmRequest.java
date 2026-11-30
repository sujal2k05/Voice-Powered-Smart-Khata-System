package com.boli.dto;

import jakarta.validation.constraints.NotBlank;

public class VoiceConfirmRequest {

    @NotBlank(message = "Draft ID is required")
    private String draftId;

    private String description;

    public VoiceConfirmRequest() {
    }

    public VoiceConfirmRequest(String draftId) {
        this.draftId = draftId;
    }

    public String getDraftId() {
        return draftId;
    }

    public void setDraftId(String draftId) {
        this.draftId = draftId;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
