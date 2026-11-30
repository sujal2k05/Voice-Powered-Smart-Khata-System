package com.boli.dto;

import jakarta.validation.constraints.NotBlank;

public class VoiceCommandRequest {

    @NotBlank(message = "Transcript cannot be empty")
    private String transcript;

    private String language = "en"; // "en", "hi", "mr"

    public VoiceCommandRequest() {
    }

    public VoiceCommandRequest(String transcript, String language) {
        this.transcript = transcript;
        this.language = language != null ? language : "en";
    }

    public String getTranscript() {
        return transcript;
    }

    public void setTranscript(String transcript) {
        this.transcript = transcript;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }
}
