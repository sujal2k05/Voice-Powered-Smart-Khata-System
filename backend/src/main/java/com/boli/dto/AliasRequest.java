package com.boli.dto;

import jakarta.validation.constraints.NotBlank;

public class AliasRequest {

    @NotBlank(message = "Alias text is required")
    private String alias;

    private String language = "en";

    public AliasRequest() {
    }

    public AliasRequest(String alias, String language) {
        this.alias = alias;
        this.language = language;
    }

    public String getAlias() {
        return alias;
    }

    public void setAlias(String alias) {
        this.alias = alias;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }
}
