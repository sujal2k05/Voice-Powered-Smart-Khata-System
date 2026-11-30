package com.boli.config;

import com.boli.entity.Customer;
import com.boli.entity.Product;
import com.boli.entity.Shop;
import com.boli.enums.ProductUnit;
import com.boli.repository.CustomerRepository;
import com.boli.repository.ProductRepository;
import com.boli.repository.ShopRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class DataInitializer implements CommandLineRunner {

    private final ShopRepository shopRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;

    public DataInitializer(ShopRepository shopRepository,
                           ProductRepository productRepository,
                           CustomerRepository customerRepository) {
        this.shopRepository = shopRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
    }

    @Override
    public void run(String... args) {
        // Initialize Default Shop
        if (shopRepository.count() == 0) {
            Shop shop = new Shop("Boli Kirana & General Store", "Sujal", "9876543210", "en");
            shopRepository.save(shop);
        }

        // Initialize Sample Products with Multilingual Aliases (if catalog is empty)
        if (productRepository.count() == 0) {
            createProduct("Rice", "Grocery", new BigDecimal("60.00"), ProductUnit.KG,
                    new String[]{"rice", "chawal", "चावल", "तांदूळ", "chavla"});

            createProduct("Sugar", "Grocery", new BigDecimal("45.00"), ProductUnit.KG,
                    new String[]{"sugar", "cheeni", "chini", "sakhar", "चीनी", "साखर"});

            createProduct("Cooking Oil", "Grocery", new BigDecimal("140.00"), ProductUnit.LITRE,
                    new String[]{"oil", "tel", "cooking oil", "तेल", "खाद्य तेल"});

            createProduct("Wheat Flour", "Grocery", new BigDecimal("50.00"), ProductUnit.KG,
                    new String[]{"wheat flour", "aata", "atta", "flour", "आटा", "गव्हाचे पीठ"});

            createProduct("Maggi", "Food & Beverages", new BigDecimal("15.00"), ProductUnit.PACKET,
                    new String[]{"maggi", "noodles", "मैगी", "मॅगी"});

            createProduct("Parle-G", "Food & Beverages", new BigDecimal("10.00"), ProductUnit.PACKET,
                    new String[]{"parle-g", "parleg", "biscuit", "पारले जी", "बिस्कीट"});

            createProduct("Soap", "Household", new BigDecimal("40.00"), ProductUnit.PIECE,
                    new String[]{"soap", "sabun", "साबुन", "साबण"});

            createProduct("Shampoo", "Cosmetics", new BigDecimal("120.00"), ProductUnit.BOTTLE,
                    new String[]{"shampoo", "शैम्पू", "शॅम्पू"});

            createProduct("Notebook", "Stationery", new BigDecimal("60.00"), ProductUnit.PIECE,
                    new String[]{"notebook", "vahi", "copy", "कॉपी", "वही"});

            createProduct("Pen", "Stationery", new BigDecimal("10.00"), ProductUnit.PIECE,
                    new String[]{"pen", "kalam", "पेन", "लेखणी"});

            createProduct("Mobile Charger", "Electronics", new BigDecimal("250.00"), ProductUnit.PIECE,
                    new String[]{"charger", "mobile charger", "चार्जर"});

            createProduct("LED Bulb", "Hardware", new BigDecimal("120.00"), ProductUnit.PIECE,
                    new String[]{"bulb", "led bulb", "बल्ब", "दिवा"});
        }

        // Initialize Sample Customers (if customer list is empty)
        if (customerRepository.count() == 0) {
            Customer rahul = new Customer(1L, "Rahul", "9876543210", "Main Market, Shop 4");
            rahul.setBalance(new BigDecimal("200.00")); // As per requirement test cases
            customerRepository.save(rahul);

            Customer amit = new Customer(1L, "Amit", "9823456789", "Station Road");
            amit.setBalance(new BigDecimal("150.00"));
            customerRepository.save(amit);

            Customer priya = new Customer(1L, "Priya", "9812345678", "Gandhi Chowk");
            priya.setBalance(BigDecimal.ZERO);
            customerRepository.save(priya);
        }
    }

    private void createProduct(String name, String category, BigDecimal price, ProductUnit unit, String[] aliases) {
        Product p = new Product(1L, name, category, price, unit);
        for (String alias : aliases) {
            p.addAlias(alias, "multi");
        }
        productRepository.save(p);
    }
}
