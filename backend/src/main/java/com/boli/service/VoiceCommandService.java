package com.boli.service;

import com.boli.dto.*;
import com.boli.entity.Customer;
import com.boli.entity.Product;
import com.boli.entity.ProductAlias;
import com.boli.enums.ProductUnit;
import com.boli.enums.TransactionType;
import com.boli.enums.VoiceIntent;
import com.boli.exception.InvalidTransactionException;
import com.boli.repository.CustomerRepository;
import com.boli.repository.ProductAliasRepository;
import com.boli.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class VoiceCommandService {

    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;
    private final ProductAliasRepository aliasRepository;
    private final BillingService billingService;
    private final TransactionService transactionService;
    private final CustomerService customerService;
    private final DashboardService dashboardService;

    public VoiceCommandService(CustomerRepository customerRepository,
                               ProductRepository productRepository,
                               ProductAliasRepository aliasRepository,
                               BillingService billingService,
                               TransactionService transactionService,
                               CustomerService customerService,
                               DashboardService dashboardService) {
        this.customerRepository = customerRepository;
        this.productRepository = productRepository;
        this.aliasRepository = aliasRepository;
        this.billingService = billingService;
        this.transactionService = transactionService;
        this.customerService = customerService;
        this.dashboardService = dashboardService;
    }

    @org.springframework.transaction.annotation.Transactional
    public VoiceCommandResponse processVoiceCommand(Long shopId, VoiceCommandRequest request) {
        Long targetShopId = shopId != null ? shopId : 1L;
        String rawText = request.getTranscript();
        String lang = request.getLanguage() != null ? request.getLanguage().toLowerCase() : "en";

        VoiceCommandResponse response = new VoiceCommandResponse();
        response.setOriginalTranscript(rawText);
        response.setLanguage(lang);

        if (rawText == null || rawText.trim().isEmpty()) {
            response.setActionStatus("ERROR");
            response.setSpokenFeedback(getLocalizedText(lang,
                    "No speech detected. Please speak your command again.",
                    "कोई आवाज़ नहीं मिली। कृपया पुनः बोलें।",
                    "कोणताही आवाज आला नाही. कृपया पुन्हा बोला."));
            response.setDisplayMessage("Empty transcript");
            return response;
        }

        String normalized = normalizeTranscript(rawText);
        response.setNormalizedText(normalized);

        // Detect Intent
        VoiceIntent intent = detectIntent(normalized);
        response.setIntent(intent);

        switch (intent) {
            case WAKE_UP:
                response.setActionStatus("READY_TO_LISTEN");
                response.setSpokenFeedback(getLocalizedText(lang,
                        "Yes, I am listening. Please speak your bill or command.",
                        "हाँ जी, बोलिए क्या सामान लिखना है?",
                        "हो बोला, काय सामान लिहायचे आहे?"));
                response.setDisplayMessage("Listening for your command...");
                break;

            case CONFIRM_ACTION:
                response.setActionStatus("CONFIRM_REQUESTED");
                response.setSpokenFeedback(getLocalizedText(lang,
                        "Confirming transaction.",
                        "खाते में दर्ज किया जा रहा है।",
                        "खात्यावर नोंदवले जात आहे."));
                response.setDisplayMessage("Voice confirmation received");
                break;

            case DAILY_SUMMARY:
                handleDailySummary(targetShopId, lang, response);
                break;

            case CHECK_BALANCE:
                handleCheckBalance(targetShopId, normalized, lang, response);
                break;

            case RECORD_PAYMENT:
                handleRecordPayment(targetShopId, normalized, lang, response);
                break;

            case ADD_CUSTOMER:
                handleAddCustomer(targetShopId, normalized, lang, response);
                break;

            case ADD_CREDIT:
                handleAddCredit(targetShopId, normalized, lang, response);
                break;

            case CUSTOMER_HISTORY:
                handleCustomerHistory(targetShopId, normalized, lang, response);
                break;

            case UNKNOWN:
            default:
                // Attempt to parse as credit transaction first if products/quantities found
                if (hasProductOrQuantityKeywords(normalized)) {
                    response.setIntent(VoiceIntent.ADD_CREDIT);
                    handleAddCredit(targetShopId, normalized, lang, response);
                } else {
                    response.setActionStatus("NEEDS_CLARIFICATION");
                    response.setSpokenFeedback(getLocalizedText(lang,
                            "Sorry, I did not understand that command. Please try saying: Add 2 kg rice to Rahul's account, or Rahul paid 500 rupees.",
                            "क्षमा करें, मैं यह कमांड समझ नहीं पाया। कृपया कहें: राहुल के खाते में 2 किलो चावल लिख दो, या राहुल ने 500 रुपये दिए।",
                            "माफ करा, ही आज्ञा समजली नाही. कृपया म्हणा: राहुलच्या खात्यात 2 किलो तांदूळ लिहा, किंवा राहुलने 500 रुपये दिले."));
                    response.setDisplayMessage("Command not understood. Please edit transcript or try again.");
                }
                break;
        }

        return response;
    }

    public TransactionResponse confirmVoiceAction(Long shopId, VoiceConfirmRequest request) {
        TransactionPreviewResponse preview = billingService.consumeDraft(request.getDraftId());
        if (preview == null) {
            throw new InvalidTransactionException("Transaction draft not found or already confirmed. Please create a new transaction.");
        }

        if (preview.getTransactionType() == TransactionType.CREDIT) {
            CreditTransactionRequest creditReq = new CreditTransactionRequest();
            creditReq.setCustomerId(preview.getCustomerId());
            creditReq.setDraftId(request.getDraftId());
            creditReq.setDescription(request.getDescription());

            List<TransactionItemRequest> itemRequests = preview.getItems().stream().map(it -> {
                TransactionItemRequest tir = new TransactionItemRequest();
                tir.setProductId(it.getProductId());
                tir.setProductName(it.getProductName());
                tir.setQuantity(it.getQuantity());
                tir.setUnit(it.getUnit());
                return tir;
            }).collect(Collectors.toList());

            creditReq.setItems(itemRequests);
            return transactionService.recordCredit(shopId, creditReq);
        } else if (preview.getTransactionType() == TransactionType.PAYMENT) {
            PaymentRequest payReq = new PaymentRequest();
            payReq.setCustomerId(preview.getCustomerId());
            payReq.setAmount(preview.getTransactionAmount());
            payReq.setDraftId(request.getDraftId());
            payReq.setDescription(request.getDescription());

            return transactionService.recordPayment(shopId, payReq);
        }

        throw new InvalidTransactionException("Unsupported transaction preview type");
    }

    // Normalization & Word to Number parsing
    public String normalizeTranscript(String text) {
        if (text == null) return "";
        String s = text.trim();

        // Convert Devanagari digits to ASCII digits
        s = s.replace('०', '0')
             .replace('१', '1')
             .replace('२', '2')
             .replace('३', '3')
             .replace('४', '4')
             .replace('५', '5')
             .replace('६', '6')
             .replace('७', '7')
             .replace('८', '8')
             .replace('९', '9');

        // Remove punctuation except periods in decimals and commas for separating items
        s = s.replaceAll("[?!;:।\"'()]", " ");
        s = s.replaceAll("\\s*,\\s*", ", ");

        // Standardize common Devanagari customer names to facilitate cross-script matching
        s = s.replaceAll("(?i)राहुल", "rahul");
        s = s.replaceAll("(?i)अमित", "amit");
        s = s.replaceAll("(?i)प्रिया", "priya");
        s = s.replaceAll("(?i)सुमित", "sumit");

        // Standardize Devanagari and regional unit words to standard unit tokens
        s = s.replaceAll("(?i)किलो", "kg");
        s = s.replaceAll("(?i)किग्रा", "kg");
        s = s.replaceAll("(?i)ग्राम", "g");
        s = s.replaceAll("(?i)ग्रॅम", "g");
        s = s.replaceAll("(?i)लीटर", "litre");
        s = s.replaceAll("(?i)लिटर", "litre");
        s = s.replaceAll("(?i)पैकेट", "packet");
        s = s.replaceAll("(?i)पॅकेट", "packet");
        s = s.replaceAll("(?i)बोतल", "bottle");
        s = s.replaceAll("(?i)बाटली", "bottle");
        s = s.replaceAll("(?i)नग", "piece");
        s = s.replaceAll("(?i)पीस", "piece");
        s = s.replaceAll("(?i)डझन", "dozen");
        s = s.replaceAll("(?i)दर्जन", "dozen");

        // Convert common colloquial fraction words
        s = replaceWord(s, "aadha", "0.5");
        s = replaceWord(s, "adha", "0.5");
        s = replaceWord(s, "आधा", "0.5");
        s = replaceWord(s, "अर्धा", "0.5");
        s = replaceWord(s, "ardha", "0.5");
        s = replaceWord(s, "paav", "0.25");
        s = replaceWord(s, "pav", "0.25");
        s = replaceWord(s, "पाव", "0.25");
        s = replaceWord(s, "dedh", "1.5");
        s = replaceWord(s, "dhed", "1.5");
        s = replaceWord(s, "डेढ़", "1.5");
        s = replaceWord(s, "दीड", "1.5");
        s = replaceWord(s, "deed", "1.5");
        s = replaceWord(s, "dhai", "2.5");
        s = replaceWord(s, "dhaai", "2.5");
        s = replaceWord(s, "ढाई", "2.5");
        s = replaceWord(s, "अडीच", "2.5");
        s = replaceWord(s, "adich", "2.5");
        s = replaceWord(s, "savva", "1.25");
        s = replaceWord(s, "sawa", "1.25");
        s = replaceWord(s, "सवा", "1.25");
        s = replaceWord(s, "paune", "0.75");
        s = replaceWord(s, "paun", "0.75");
        s = replaceWord(s, "पौने", "0.75");
        s = replaceWord(s, "पाऊण", "0.75");

        // Convert English/Hindi/Marathi word numbers
        s = replaceWord(s, "one", "1");
        s = replaceWord(s, "ek", "1");
        s = replaceWord(s, "एक", "1");
        s = replaceWord(s, "two", "2");
        s = replaceWord(s, "do", "2");
        s = replaceWord(s, "don", "2");
        s = replaceWord(s, "doh", "2");
        s = replaceWord(s, "दो", "2");
        s = replaceWord(s, "दोन", "2");
        s = replaceWord(s, "three", "3");
        s = replaceWord(s, "teen", "3");
        s = replaceWord(s, "तीन", "3");
        s = replaceWord(s, "four", "4");
        s = replaceWord(s, "char", "4");
        s = replaceWord(s, "chaar", "4");
        s = replaceWord(s, "चार", "4");
        s = replaceWord(s, "five", "5");
        s = replaceWord(s, "paanch", "5");
        s = replaceWord(s, "panch", "5");
        s = replaceWord(s, "पाच", "5");
        s = replaceWord(s, "पाँच", "5");
        s = replaceWord(s, "six", "6");
        s = replaceWord(s, "chhah", "6");
        s = replaceWord(s, "chhe", "6");
        s = replaceWord(s, "saha", "6");
        s = replaceWord(s, "छह", "6");
        s = replaceWord(s, "सहा", "6");
        s = replaceWord(s, "seven", "7");
        s = replaceWord(s, "saat", "7");
        s = replaceWord(s, "सात", "7");
        s = replaceWord(s, "eight", "8");
        s = replaceWord(s, "aath", "8");
        s = replaceWord(s, "आठ", "8");
        s = replaceWord(s, "nine", "9");
        s = replaceWord(s, "nau", "9");
        s = replaceWord(s, "नौ", "9");
        s = replaceWord(s, "नऊ", "9");
        s = replaceWord(s, "ten", "10");
        s = replaceWord(s, "dus", "10");
        s = replaceWord(s, "daha", "10");
        s = replaceWord(s, "दस", "10");
        s = replaceWord(s, "दहा", "10");
        s = replaceWord(s, "twenty", "20");
        s = replaceWord(s, "bees", "20");
        s = replaceWord(s, "वीस", "20");
        s = replaceWord(s, "fifty", "50");
        s = replaceWord(s, "pachas", "50");
        s = replaceWord(s, "पन्नास", "50");
        s = replaceWord(s, "hundred", "100");
        s = replaceWord(s, "sau", "100");
        s = replaceWord(s, "शंभर", "100");
        s = replaceWord(s, "thousand", "1000");
        s = replaceWord(s, "hazaar", "1000");
        s = replaceWord(s, "हजार", "1000");

        return s.replaceAll("\\s+", " ").trim();
    }

    private String replaceWord(String text, String word, String replacement) {
        return text.replaceAll("(?i)\\b" + Pattern.quote(word) + "\\b", replacement);
    }

    private VoiceIntent detectIntent(String s) {
        String lower = s.toLowerCase().trim();

        // Wake Word Detection
        if (lower.equals("boli") || lower.equals("बोली") || lower.equals("hey boli") || lower.equals("suno boli") ||
            lower.equals("suno") || lower.equals("सुनो") || lower.equals("सुनो बोली") || lower.equals("hello boli") ||
            lower.equals("hey assistant") || lower.equals("assistant") || lower.equals("हे असिस्टेंट") || lower.equals("असिस्टेंट") ||
            lower.equals("hello assistant") || lower.equals("ok boli") || lower.equals("okay boli")) {
            return VoiceIntent.WAKE_UP;
        }

        // Voice Confirmation Detection (Yes, Confirm, Ha, Ho, Kar do)
        if (lower.equals("ha") || lower.equals("haan") || lower.equals("हाँ") || lower.equals("हां") ||
            lower.equals("yes") || lower.equals("confirm") || lower.equals("ho") || lower.equals("हो") ||
            lower.equals("kar do") || lower.equals("kar de") || lower.equals("likh do") || lower.equals("कर दो") ||
            lower.equals("theek hai") || lower.equals("done")) {
            return VoiceIntent.CONFIRM_ACTION;
        }

        // Daily Summary
        if (containsAny(lower, "today sales", "today's sales", "aaj ka hisab", "aaj kitni", "aajcha hishob", "aaj kiti",
                "aajache", "today's credit", "received today", "आज का हिसाब", "आज कितनी", "आजचा हिशोब", "आज किती विक्री")) {
            return VoiceIntent.DAILY_SUMMARY;
        }

        // Add Customer
        if (containsAny(lower, "add customer", "create customer", "new customer", "naya grahak", "navin grahak",
                "naya customer", "नया ग्राहक", "नवीन ग्राहक")) {
            return VoiceIntent.ADD_CUSTOMER;
        }

        // Check Balance
        if (containsAny(lower, "balance", "how much does", "baki paise", "bakaya", "kitna baki", "kiti baki",
                "बकाया", "बाकी पैसे", "किती बाकी", "बाकी आहे")) {
            return VoiceIntent.CHECK_BALANCE;
        }

        // Customer History
        if (containsAny(lower, "history", "purane bill", "transactions", "bills", "हिशोब दाखवा", "बिल दाखवा")) {
            return VoiceIntent.CUSTOMER_HISTORY;
        }

        // Record Payment
        if (containsAny(lower, "paid", "gave me", "jama kiye", "jama kele", "diye", "dile", "jama", "pay kiye",
                "रुपये दिए", "रुपये जमा", "पैसे दिले", "पैसे जमा", "rupaye diye", "rupees paid")) {
            return VoiceIntent.RECORD_PAYMENT;
        }

        // Add Credit
        if (containsAny(lower, "add", "bought", "purchased", "de do", "likh do", "lihun theva", "खाते में",
                "खात्यात", "उधार", "उधारीवर", "दो", "द्या", "kilo", "litre", "packet", "gm", "gram", "kg")) {
            return VoiceIntent.ADD_CREDIT;
        }

        return VoiceIntent.UNKNOWN;
    }

    private boolean hasProductOrQuantityKeywords(String s) {
        String lower = s.toLowerCase();
        return containsAny(lower, "kilo", "kg", "litre", "liter", "packet", "pkt", "gram", "gm", "piece", "pcs", "de do", "likh do", "add");
    }

    private void handleDailySummary(Long shopId, String lang, VoiceCommandResponse response) {
        Map<String, Object> summary = dashboardService.getTodaySummary(shopId);
        response.setActionStatus("INFO_DISPLAYED");
        response.setExtraData(summary);

        Object sales = summary.getOrDefault("todaySales", 0);
        Object payments = summary.getOrDefault("todayPayments", 0);
        Object credit = summary.getOrDefault("todayCredit", 0);

        String feedback = getLocalizedText(lang,
                "Today's total sales are ₹" + sales + ", credit issued is ₹" + credit + ", and payments received are ₹" + payments + ".",
                "आज की कुल बिक्री ₹" + sales + ", दिया गया उधार ₹" + credit + " और प्राप्त भुगतान ₹" + payments + " है।",
                "आजची एकूण विक्री ₹" + sales + ", दिलेली उधारी ₹" + credit + " आणि जमा रक्कम ₹" + payments + " आहे.");

        response.setSpokenFeedback(feedback);
        response.setDisplayMessage("Today's Business Summary displayed");
    }

    private void handleCheckBalance(Long shopId, String text, String lang, VoiceCommandResponse response) {
        CustomerResolution resolution = resolveCustomer(shopId, text);
        if (resolution.isAmbiguous()) {
            response.setActionStatus("AMBIGUOUS_CUSTOMER");
            response.setAmbiguousCustomers(resolution.getMatches().stream().map(this::mapCustomer).collect(Collectors.toList()));
            response.setSpokenFeedback(getLocalizedText(lang,
                    "Multiple customers found with this name. Please select one.",
                    "इस नाम के कई ग्राहक मिले हैं। कृपया एक चुनें।",
                    "या नावाचे अनेक ग्राहक सापडले आहेत. कृपया एक निवडा."));
            response.setDisplayMessage("Multiple matching customers found");
            return;
        }

        if (resolution.getCustomer() == null) {
            response.setActionStatus("NEEDS_CLARIFICATION");
            response.setSpokenFeedback(getLocalizedText(lang,
                    "Customer not found. Please specify customer name.",
                    "ग्राहक नहीं मिला। कृपया ग्राहक का नाम बताएं।",
                    "ग्राहक सापडला नाही. कृपया ग्राहकाचे नाव सांगा."));
            response.setDisplayMessage("Customer not found");
            return;
        }

        Customer customer = resolution.getCustomer();
        response.setCustomer(mapCustomer(customer));
        response.setActionStatus("INFO_DISPLAYED");

        BigDecimal balance = customer.getBalance();
        String feedback = getLocalizedText(lang,
                customer.getName() + "'s outstanding balance is ₹" + balance + ".",
                customer.getName() + " का बकाया ₹" + balance + " है।",
                customer.getName() + " चे बाकी ₹" + balance + " आहे.");

        response.setSpokenFeedback(feedback);
        response.setDisplayMessage("Balance: ₹" + balance);
    }

    private void handleRecordPayment(Long shopId, String text, String lang, VoiceCommandResponse response) {
        CustomerResolution resolution = resolveCustomer(shopId, text);
        if (resolution.isAmbiguous()) {
            response.setActionStatus("AMBIGUOUS_CUSTOMER");
            response.setAmbiguousCustomers(resolution.getMatches().stream().map(this::mapCustomer).collect(Collectors.toList()));
            response.setSpokenFeedback(getLocalizedText(lang,
                    "Multiple customers found. Please select which customer made the payment.",
                    "कई ग्राहक मिले हैं। कृपया चुनें कि किस ग्राहक ने भुगतान किया।",
                    "अनेक ग्राहक सापडले. कृपया कोणाकडून पेमेंट मिळाले ते निवडा."));
            return;
        }

        if (resolution.getCustomer() == null) {
            response.setActionStatus("NEEDS_CLARIFICATION");
            response.setSpokenFeedback(getLocalizedText(lang,
                    "Whose payment should I record? Please state the customer name.",
                    "किसका भुगतान लिखना है? कृपया ग्राहक का नाम बताएं।",
                    "कोणाचे पेमेंट जमा करायचे? कृपया ग्राहकाचे नाव सांगा."));
            return;
        }

        Customer customer = resolution.getCustomer();
        response.setCustomer(mapCustomer(customer));

        BigDecimal amount = extractAmount(text);
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            response.setActionStatus("NEEDS_CLARIFICATION");
            response.setSpokenFeedback(getLocalizedText(lang,
                    "How much money did " + customer.getName() + " pay?",
                    customer.getName() + " ने कितने रुपये दिए?",
                    customer.getName() + " ने किती रुपये दिले?"));
            return;
        }

        TransactionPreviewResponse preview = billingService.calculatePaymentPreview(customer.getId(), amount);
        response.setTransactionPreview(preview);
        response.setActionStatus("READY_FOR_CONFIRMATION");

        String feedback = getLocalizedText(lang,
                "Payment preview for " + customer.getName() + ": ₹" + amount + ". Previous balance was ₹" + customer.getBalance() + ", new balance will be ₹" + preview.getNewBalance() + ". Please confirm.",
                customer.getName() + " के लिए ₹" + amount + " का भुगतान। पिछला बकाया ₹" + customer.getBalance() + " था, नया बकाया ₹" + preview.getNewBalance() + " होगा। कृपया पुष्टि करें।",
                customer.getName() + " चे ₹" + amount + " जमा. पूर्वीची बाकी ₹" + customer.getBalance() + " होती, नवीन बाकी ₹" + preview.getNewBalance() + " होईल. कृपया पुष्टी करा.");

        response.setSpokenFeedback(feedback);
        response.setDisplayMessage("Payment Preview Ready for Confirmation");
    }

    private void handleAddCustomer(Long shopId, String text, String lang, VoiceCommandResponse response) {
        // Extract customer name
        String name = extractNameForNewCustomer(text);
        if (name == null || name.trim().isEmpty()) {
            response.setActionStatus("NEEDS_CLARIFICATION");
            response.setSpokenFeedback(getLocalizedText(lang,
                    "What is the customer's name?",
                    "नए ग्राहक का क्या नाम है?",
                    "नवीन ग्राहकाचे नाव काय आहे?"));
            return;
        }

        String mobile = extractMobileNumber(text);
        CustomerRequest req = new CustomerRequest(name, mobile, "");
        CustomerResponse created = customerService.createCustomer(shopId, req);

        response.setCustomer(created);
        response.setActionStatus("INFO_DISPLAYED");

        String feedback = getLocalizedText(lang,
                "New customer " + name + " has been added successfully.",
                "नया ग्राहक " + name + " सफलतापूर्वक जोड़ दिया गया है।",
                "नवीन ग्राहक " + name + " यशस्वीरित्या जोडला गेला आहे.");

        response.setSpokenFeedback(feedback);
        response.setDisplayMessage("Added Customer: " + name);
    }

    private void handleAddCredit(Long shopId, String text, String lang, VoiceCommandResponse response) {
        CustomerResolution resolution = resolveCustomer(shopId, text);
        if (resolution.isAmbiguous()) {
            response.setActionStatus("AMBIGUOUS_CUSTOMER");
            response.setAmbiguousCustomers(resolution.getMatches().stream().map(this::mapCustomer).collect(Collectors.toList()));
            response.setSpokenFeedback(getLocalizedText(lang,
                    "Multiple customers match this name. Please select the customer.",
                    "इस नाम के कई ग्राहक हैं। कृपया ग्राहक का चयन करें।",
                    "या नावाचे अनेक ग्राहक आहेत. कृपया ग्राहक निवडा."));
            return;
        }

        if (resolution.getCustomer() == null) {
            response.setActionStatus("NEEDS_CLARIFICATION");
            response.setSpokenFeedback(getLocalizedText(lang,
                    "Which customer's account should I add this to?",
                    "किस ग्राहक के खाते में यह सामान जोड़ना है?",
                    "कोणत्या ग्राहकाच्या खात्यात हे सामान लिहायचे आहे?"));
            return;
        }

        Customer customer = resolution.getCustomer();
        response.setCustomer(mapCustomer(customer));

        // Parse items
        List<ParsedItem> parsedItems = extractProductItems(shopId, text, customer.getName());
        if (parsedItems.isEmpty()) {
            response.setActionStatus("NEEDS_CLARIFICATION");
            response.setSpokenFeedback(getLocalizedText(lang,
                    "Could not detect products or quantities. Please specify what " + customer.getName() + " purchased.",
                    "सामान या मात्रा की पहचान नहीं हो सकी। कृपया बताएं " + customer.getName() + " ने क्या लिया।",
                    "सामान किंवा प्रमाण ओळखता आले नाही. कृपया सांगा " + customer.getName() + " ने काय घेतले."));
            return;
        }

        List<String> unrecognized = new ArrayList<>();
        List<TransactionItemRequest> itemRequests = new ArrayList<>();

        for (ParsedItem pi : parsedItems) {
            if (pi.getProduct() == null) {
                unrecognized.add(pi.getRawName());
            } else {
                itemRequests.add(new TransactionItemRequest(pi.getProduct().getId(), pi.getProduct().getName(), pi.getQuantity(), pi.getUnit()));
            }
        }

        if (!unrecognized.isEmpty()) {
            response.setUnrecognizedItems(unrecognized);
            response.setActionStatus("PRODUCT_NOT_FOUND");
            String unrecJoined = String.join(", ", unrecognized);
            String feedback = getLocalizedText(lang,
                    "Product '" + unrecJoined + "' was not found in your catalog. Please add it to your products catalog first.",
                    "सामान '" + unrecJoined + "' आपके प्रोडक्ट कैटलॉग में नहीं मिला। कृपया पहले इसे अपने कैटलॉग में जोड़ें।",
                    "सामान '" + unrecJoined + "' तुमच्या कॅटलॉगमध्ये सापडले नाही. कृपया आधी हे प्रॉडक्ट जोडा.");
            response.setSpokenFeedback(feedback);
            response.setDisplayMessage("Unrecognized products: " + unrecJoined);
            return;
        }

        TransactionPreviewResponse preview = billingService.calculateCreditPreview(shopId, customer.getId(), itemRequests);
        response.setTransactionPreview(preview);
        response.setActionStatus("READY_FOR_CONFIRMATION");

        StringBuilder itemSummary = new StringBuilder();
        for (int i = 0; i < preview.getItems().size(); i++) {
            TransactionItemResponse it = preview.getItems().get(i);
            if (i > 0) itemSummary.append(", ");
            itemSummary.append(it.getQuantity()).append(" ").append(it.getUnit().getCode()).append(" ").append(it.getProductName());
        }

        String feedback = getLocalizedText(lang,
                "Bill preview for " + customer.getName() + ": " + itemSummary + ". Grand total is ₹" + preview.getTransactionAmount() + ". New balance will be ₹" + preview.getNewBalance() + ". Please confirm.",
                customer.getName() + " का बिल: " + itemSummary + "। कुल ₹" + preview.getTransactionAmount() + "। नया बकाया ₹" + preview.getNewBalance() + " होगा। कृपया पुष्टि करें।",
                customer.getName() + " चे बिल: " + itemSummary + ". एकूण ₹" + preview.getTransactionAmount() + ". नवीन बाकी ₹" + preview.getNewBalance() + " होईल. कृपया पुष्टी करा.");

        response.setSpokenFeedback(feedback);
        response.setDisplayMessage("Bill Preview Ready for Confirmation");
    }

    private void handleCustomerHistory(Long shopId, String text, String lang, VoiceCommandResponse response) {
        CustomerResolution resolution = resolveCustomer(shopId, text);
        if (resolution.getCustomer() != null) {
            response.setCustomer(mapCustomer(resolution.getCustomer()));
            response.setActionStatus("INFO_DISPLAYED");
            response.setExtraData(transactionService.getTransactions(shopId, resolution.getCustomer().getId(), null));
            response.setSpokenFeedback(getLocalizedText(lang,
                    "Showing transactions for " + resolution.getCustomer().getName() + ".",
                    resolution.getCustomer().getName() + " के लेन-देन दिखाए जा रहे हैं।",
                    resolution.getCustomer().getName() + " चे व्यवहार दाखवत आहे."));
        } else {
            response.setActionStatus("NEEDS_CLARIFICATION");
            response.setSpokenFeedback(getLocalizedText(lang,
                    "Please state the customer name whose history you want to see.",
                    "कृपया उस ग्राहक का नाम बताएं जिसका इतिहास आप देखना चाहते हैं।",
                    "कृपया ज्या ग्राहकाचा हिशोब पाहायचा आहे त्यांचे नाव सांगा."));
        }
    }

    // Customer Resolution with Hindi/Marathi inflections and Devanagari transliteration
    public CustomerResolution resolveCustomer(Long shopId, String text) {
        List<Customer> allCustomers = customerRepository.findByShopIdAndActiveTrueOrderByNameAsc(shopId);
        String lowerText = text.toLowerCase();
        String transliteratedText = transliterateDevanagariToEnglish(lowerText);

        // 1. Check exact or direct match against names
        for (Customer c : allCustomers) {
            String cName = c.getName().toLowerCase();
            // Match with inflections: "rahul", "rahul ko", "rahul ke", "rahul cha", "rahul chya", "rahul la", "rahul ne", "rahul's"
            Pattern p = Pattern.compile("(?i)\\b" + Pattern.quote(cName) + "('s|s| ko| ke naam| ke| cha| chya nave| chya| chyavar| la| ne| chya| kade)?\\b");
            Matcher m = p.matcher(lowerText);
            if (m.find()) {
                return new CustomerResolution(c, false, Collections.singletonList(c), m.group());
            }

            // Also check against transliterated text
            Matcher tm = p.matcher(transliteratedText);
            if (tm.find()) {
                return new CustomerResolution(c, false, Collections.singletonList(c), tm.group());
            }
        }

        // 2. Check first name matching
        List<Customer> firstNameMatches = new ArrayList<>();
        String matchedWord = null;
        for (Customer c : allCustomers) {
            String[] parts = c.getName().toLowerCase().split("\\s+");
            if (parts.length > 0) {
                String firstName = parts[0];
                Pattern p = Pattern.compile("(?i)\\b" + Pattern.quote(firstName) + "('s|s| ko| ke naam| ke| cha| chya nave| chya| chyavar| la| ne| chya| kade)?\\b");
                Matcher m = p.matcher(lowerText);
                if (m.find()) {
                    firstNameMatches.add(c);
                    matchedWord = m.group();
                } else {
                    Matcher tm = p.matcher(transliteratedText);
                    if (tm.find()) {
                        firstNameMatches.add(c);
                        matchedWord = tm.group();
                    }
                }
            }
        }

        if (firstNameMatches.size() == 1) {
            return new CustomerResolution(firstNameMatches.get(0), false, firstNameMatches, matchedWord);
        } else if (firstNameMatches.size() > 1) {
            return new CustomerResolution(null, true, firstNameMatches, matchedWord);
        }

        return new CustomerResolution(null, false, Collections.emptyList(), null);
    }

    public static String transliterateDevanagariToEnglish(String text) {
        if (text == null) return "";
        StringBuilder sb = new StringBuilder();
        char[] chars = text.toCharArray();
        for (int i = 0; i < chars.length; i++) {
            char c = chars[i];
            switch (c) {
                case 'अ': sb.append("a"); break;
                case 'आ': sb.append("aa"); break;
                case 'इ': case 'ई': sb.append("i"); break;
                case 'उ': case 'ऊ': sb.append("u"); break;
                case 'ए': case 'ऐ': sb.append("e"); break;
                case 'ओ': case 'औ': sb.append("o"); break;
                case 'क': sb.append("k"); break;
                case 'ख': sb.append("kh"); break;
                case 'ग': sb.append("g"); break;
                case 'घ': sb.append("gh"); break;
                case 'च': sb.append("ch"); break;
                case 'छ': sb.append("chh"); break;
                case 'ज': sb.append("j"); break;
                case 'झ': sb.append("jh"); break;
                case 'ट': case 'त': sb.append("t"); break;
                case 'ठ': case 'थ': sb.append("th"); break;
                case 'ड': case 'द': sb.append("d"); break;
                case 'ढ': case 'ध': sb.append("dh"); break;
                case 'ण': case 'न': sb.append("n"); break;
                case 'प': sb.append("p"); break;
                case 'फ': sb.append("ph"); break;
                case 'ब': sb.append("b"); break;
                case 'भ': sb.append("bh"); break;
                case 'म': sb.append("m"); break;
                case 'य': sb.append("y"); break;
                case 'र': sb.append("r"); break;
                case 'ल': case 'ळ': sb.append("l"); break;
                case 'व': sb.append("v"); break;
                case 'श': case 'ष': sb.append("sh"); break;
                case 'स': sb.append("s"); break;
                case 'ह': sb.append("h"); break;
                case 'ा': sb.append("a"); break;
                case 'ि': case 'ी': sb.append("i"); break;
                case 'ु': case 'ू': sb.append("u"); break;
                case 'े': case 'ै': sb.append("e"); break;
                case 'ो': case 'ौ': sb.append("o"); break;
                case 'ं': sb.append("n"); break;
                case '्': break; // halant
                default: sb.append(c); break;
            }
        }
        return sb.toString();
    }

    // Product & Item Extraction
    private List<ParsedItem> extractProductItems(Long shopId, String text, String customerName) {
        String cleaned = text;

        // Strip customer name in Roman or common Devanagari
        if (customerName != null) {
            cleaned = cleaned.replaceAll("(?i)" + Pattern.quote(customerName), " ");
        }
        cleaned = cleaned.replaceAll("(?i)(राहुल|अमित|प्रिया|सुमित|रोहित|विकास|सुरेश|महेश|सचिन|rahul|amit|priya)", " ");

        // Remove Hindi / Marathi / English intent stop words, customer preposition connectors, and list completion markers (over/bas)
        cleaned = cleaned.replaceAll("(?i)(के नाम पर|के नाम|च्या नावावर|च्या नावे|नाम पर|नाम|नावे|खाते में|खात्यात|खात्यावर|खाते|ला|को|ने|च्या|चे|का|की|के|जोड़ दो|जोड़ो|लिख दो|लिहा|लिहून ठेवा|द्या|दे दो|दो|खरेदी केले|खरेदी केली|घेतले|बस हो गया|बस इतना ही|बस इतना|बस|हो गया|इतना ही|खत्म|ओवर|संपले|झाले)", " ");
        cleaned = cleaned.replaceAll("(?i)\\b(ke naam par|ke naam|ke nam|chya nave|naam par|naam|nam|account mein|khate mein|khate par|khate me|khate|account|khatyat|khatevar|ko|ke|add karo|add kar do|likh do|de do|lihun theva|dya|do|kharida|bought|purchased|for|over|done|finished|that's all|bas ho gaya|bas itna hi|bas|ho gaya|itna hi|khatam)\\b", " ");

        // Automatically insert comma before subsequent items if user spoke continuously without conjunctions
        cleaned = cleaned.replaceAll("(?i)([a-zA-Z\u0900-\u097F]+)\\s+(\\d+(\\.\\d+)?\\s*(kg|kilo|kilos|litre|liter|packet|pkt|g|gm|gram|piece|pcs|box|bottle|dozen|किलो|ग्राम|लीटर|लिटर|पैकेट|पॅकेट))", "$1, $2");

        // Split on connectors: "aur", "and", "aani", "va", "तथा", "और", "आणि", "व", ","
        String[] segments = cleaned.split("(?i)\\b(aur|and|aani|va|तथा|और|आणि|व)\\b|,");
        List<ParsedItem> results = new ArrayList<>();

        for (String seg : segments) {
            String s = seg.trim();
            if (s.isEmpty()) continue;

            ParsedItem item = parseItemSegment(shopId, s);
            if (item != null) {
                results.add(item);
            }
        }

        return results;
    }

    private ParsedItem parseItemSegment(Long shopId, String segment) {
        // Extract quantity: numeric
        Pattern qtyPattern = Pattern.compile("(\\d+(\\.\\d+)?)");
        Matcher qtyMatcher = qtyPattern.matcher(segment);

        BigDecimal quantity = BigDecimal.ONE;
        if (qtyMatcher.find()) {
            quantity = new BigDecimal(qtyMatcher.group(1));
        }

        // Extract unit
        ProductUnit unit = ProductUnit.PIECE;
        Pattern unitPattern = Pattern.compile("(?i)\\b(kg|kilo|kilos|kilogram|g|gm|gram|grams|litre|liter|litres|l|ltr|ml|packet|packets|pkt|piece|pieces|pcs|box|boxes|bottle|bottles|dozen|dozens|किलो|ग्राम|लीटर|लिटर|पैकेट|पॅकेट|नग|पीस|बोतल|बाटली|डझन|दर्जन)\\b");
        Matcher unitMatcher = unitPattern.matcher(segment);
        if (unitMatcher.find()) {
            unit = ProductUnit.fromString(unitMatcher.group(1));
        }

        // Extract product name: strip quantity and unit words
        String remaining = segment.replaceAll("(\\d+(\\.\\d+)?)", " ")
                                  .replaceAll("(?i)\\b(kg|kilo|kilos|kilogram|g|gm|gram|grams|litre|liter|litres|l|ltr|ml|packet|packets|pkt|piece|pieces|pcs|box|boxes|bottle|bottles|dozen|dozens|किलो|ग्राम|लीटर|लिटर|पैकेट|पॅकेट|नग|पीस|बोतल|बाटली|डझन|दर्जन|of|ka|ki|ke|cha|che|chya|aur|and)\\b", " ")
                                  .trim();

        if (remaining.isEmpty()) {
            return null;
        }

        Product product = matchProduct(shopId, remaining);
        return new ParsedItem(product, remaining, quantity, unit);
    }

    public Product matchProduct(Long shopId, String phrase) {
        String query = phrase.trim().toLowerCase();
        List<Product> allProducts = productRepository.findByShopIdAndActiveTrueOrderByNameAsc(shopId);

        // 1. Direct name match
        for (Product p : allProducts) {
            if (p.getName().equalsIgnoreCase(query)) {
                return p;
            }
        }

        // 2. Direct alias match
        List<ProductAlias> aliases = aliasRepository.findByShopIdAndAliasIgnoreCase(shopId, query);
        if (!aliases.isEmpty()) {
            return aliases.get(0).getProduct();
        }

        // 3. Contains / substring match in product name or alias
        for (Product p : allProducts) {
            if (p.getName().toLowerCase().contains(query) || query.contains(p.getName().toLowerCase())) {
                return p;
            }
            for (ProductAlias pa : p.getAliases()) {
                if (pa.getAlias().toLowerCase().contains(query) || query.contains(pa.getAlias().toLowerCase())) {
                    return p;
                }
            }
        }

        return null;
    }

    private BigDecimal extractAmount(String text) {
        // Look for amount followed or preceded by rupees, rupaye, rs, ₹, etc.
        Pattern p = Pattern.compile("(?i)(₹|rs\\.?|rupees?|rupaye|रुपये|पैसे)?\\s*(\\d+(\\.\\d+)?)\\s*(₹|rs\\.?|rupees?|rupaye|रुपये|पैसे)?");
        Matcher m = p.matcher(text);
        BigDecimal found = null;
        while (m.find()) {
            String num = m.group(2);
            if (num != null && !num.isEmpty()) {
                found = new BigDecimal(num);
            }
        }
        return found;
    }

    private String extractNameForNewCustomer(String text) {
        // Match "add new customer [Name]", "create customer [Name]", "[Name] naam ka naya grahak"
        Pattern p1 = Pattern.compile("(?i)(customer|grahak|ग्राहक)?\\s*([a-zA-Z\u0900-\u097F]+)\\s*(naam ka|naavacha)?\\s*(naya customer|new customer|add karo|jodo|navin grahak)");
        Matcher m1 = p1.matcher(text);
        if (m1.find() && m1.group(2) != null) {
            return capitalize(m1.group(2));
        }

        Pattern p2 = Pattern.compile("(?i)(add|create|new)\\s+(customer|grahak)?\\s*([a-zA-Z\u0900-\u097F]+)");
        Matcher m2 = p2.matcher(text);
        if (m2.find() && m2.group(3) != null) {
            return capitalize(m2.group(3));
        }

        return null;
    }

    private String extractMobileNumber(String text) {
        Pattern p = Pattern.compile("\\b(\\d{10})\\b");
        Matcher m = p.matcher(text);
        if (m.find()) {
            return m.group(1);
        }
        return "";
    }

    private String getLocalizedText(String lang, String en, String hi, String mr) {
        if ("hi".equalsIgnoreCase(lang)) return hi;
        if ("mr".equalsIgnoreCase(lang)) return mr;
        return en;
    }

    private boolean containsAny(String str, String... keywords) {
        for (String kw : keywords) {
            if (str.contains(kw.toLowerCase())) return true;
        }
        return false;
    }

    private String capitalize(String str) {
        if (str == null || str.isEmpty()) return str;
        return Character.toUpperCase(str.charAt(0)) + str.substring(1);
    }

    private CustomerResponse mapCustomer(Customer c) {
        CustomerResponse cr = new CustomerResponse();
        cr.setId(c.getId());
        cr.setName(c.getName());
        cr.setMobile(c.getMobile());
        cr.setAddress(c.getAddress());
        cr.setBalance(c.getBalance());
        cr.setActive(c.getActive());
        cr.setCreatedAt(c.getCreatedAt());
        return cr;
    }

    // Helper classes
    public static class CustomerResolution {
        private final Customer customer;
        private final boolean ambiguous;
        private final List<Customer> matches;
        private final String matchedPhrase;

        public CustomerResolution(Customer customer, boolean ambiguous, List<Customer> matches, String matchedPhrase) {
            this.customer = customer;
            this.ambiguous = ambiguous;
            this.matches = matches;
            this.matchedPhrase = matchedPhrase;
        }

        public Customer getCustomer() { return customer; }
        public boolean isAmbiguous() { return ambiguous; }
        public List<Customer> getMatches() { return matches; }
        public String getMatchedPhrase() { return matchedPhrase; }
    }

    private static class ParsedItem {
        private final Product product;
        private final String rawName;
        private final BigDecimal quantity;
        private final ProductUnit unit;

        public ParsedItem(Product product, String rawName, BigDecimal quantity, ProductUnit unit) {
            this.product = product;
            this.rawName = rawName;
            this.quantity = quantity;
            this.unit = unit;
        }

        public Product getProduct() { return product; }
        public String getRawName() { return rawName; }
        public BigDecimal getQuantity() { return quantity; }
        public ProductUnit getUnit() { return unit; }
    }
}
