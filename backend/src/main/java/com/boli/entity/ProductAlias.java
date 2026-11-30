package com.boli.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "product_aliases", indexes = {
    @Index(name = "idx_alias_text", columnList = "alias")
})
public class ProductAlias {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    @JsonBackReference
    private Product product;

    @Column(nullable = false, length = 120)
    private String alias;

    @Column(length = 20)
    private String language = "en"; // "en", "hi", "mr", "hinglish"

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public ProductAlias() {
    }

    public ProductAlias(Product product, String alias, String language) {
        this.product = product;
        this.alias = alias != null ? alias.trim().toLowerCase() : "";
        this.language = language != null ? language : "en";
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.alias != null) {
            this.alias = this.alias.trim().toLowerCase();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Product getProduct() {
        return product;
    }

    public void setProduct(Product product) {
        this.product = product;
    }

    public String getAlias() {
        return alias;
    }

    public void setAlias(String alias) {
        this.alias = alias != null ? alias.trim().toLowerCase() : "";
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
