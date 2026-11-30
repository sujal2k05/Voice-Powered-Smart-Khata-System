# Automated Test Suite for Boli Multilingual Voice & Billing System
$baseUrl = "http://localhost:8080/api"

function Run-Test($name, $scriptBlock) {
    Write-Host "========================================="
    Write-Host "TEST: $name" -ForegroundColor Cyan
    try {
        & $scriptBlock
        Write-Host "RESULT: PASSED" -ForegroundColor Green
    } catch {
        Write-Host "RESULT: FAILED - $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Reset Rice price to 60.00 for standard test suite
$rice = (Invoke-RestMethod -Uri "$baseUrl/products" -Method GET) | Where-Object { $_.name -eq "Rice" }
$resetPayload = @{ price = 60.00 } | ConvertTo-Json
$null = Invoke-RestMethod -Uri "$baseUrl/products/$($rice.id)/price" -Method PATCH -ContentType "application/json" -Body $resetPayload

# Test 6 & 7: Product Alias & Hindi Voice Command: "राहुल के खाते में 2 किलो चावल लिख दो"
Run-Test "Test 6 & 7: Hindi Voice Command with Alias (चावल -> Rice @ 60/kg)" {
    $payload = @{
        transcript = "राहुल के खाते में 2 किलो चावल लिख दो"
        language = "hi"
    } | ConvertTo-Json
    $res = Invoke-RestMethod -Uri "$baseUrl/voice/command" -Method POST -ContentType "application/json; charset=utf-8" -Body $payload
    if ($res.customer.name -ne "Rahul") { throw "Expected customer Rahul, got $($res.customer.name)" }
    if ($res.transactionPreview.items[0].productName -ne "Rice") { throw "Expected product Rice, got $($res.transactionPreview.items[0].productName)" }
    if ($res.transactionPreview.items[0].lineTotal -ne 120.00) { throw "Expected line total 120.00, got $($res.transactionPreview.items[0].lineTotal)" }
    Write-Host "Identified: $($res.customer.name), Item: $($res.transactionPreview.items[0].productName), Amount: ₹$($res.transactionPreview.transactionAmount)"
}

# Test 8: Marathi Voice Command: "राहुलच्या खात्यात 2 किलो तांदूळ लिहून ठेवा"
Run-Test "Test 8: Marathi Voice Command (तांदूळ -> Rice)" {
    $payload = @{
        transcript = "राहुलच्या खात्यात 2 किलो तांदूळ लिहून ठेवा"
        language = "mr"
    } | ConvertTo-Json
    $res = Invoke-RestMethod -Uri "$baseUrl/voice/command" -Method POST -ContentType "application/json; charset=utf-8" -Body $payload
    if ($res.customer.name -ne "Rahul") { throw "Expected customer Rahul, got $($res.customer.name)" }
    if ($res.transactionPreview.items[0].productName -ne "Rice") { throw "Expected product Rice, got $($res.transactionPreview.items[0].productName)" }
    Write-Host "Identified: $($res.customer.name), Marathi Spoken: $($res.spokenFeedback)"
}

# Test 9: Mixed Language (Maggi 2 packets for Amit)
Run-Test "Test 9: Mixed Language (Maggi 2 packets for Amit)" {
    $payload = @{
        transcript = "Amit ke account mein 2 packet Maggi add karo"
        language = "hi"
    } | ConvertTo-Json
    $res = Invoke-RestMethod -Uri "$baseUrl/voice/command" -Method POST -ContentType "application/json; charset=utf-8" -Body $payload
    if ($res.customer.name -ne "Amit") { throw "Expected customer Amit, got $($res.customer.name)" }
    if ($res.transactionPreview.items[0].productName -ne "Maggi") { throw "Expected product Maggi, got $($res.transactionPreview.items[0].productName)" }
    if ($res.transactionPreview.transactionAmount -ne 30.00) { throw "Expected 2 * 15 = 30.00, got $($res.transactionPreview.transactionAmount)" }
    Write-Host "Amit previous balance: $($res.transactionPreview.previousBalance), new balance: $($res.transactionPreview.newBalance)"
}

# Test 10: Payment: "Rahul ne 300 rupaye diye"
Run-Test "Test 10: Payment Recording via Voice" {
    $payload = @{
        transcript = "Rahul ne 300 rupaye diye"
        language = "hi"
    } | ConvertTo-Json
    $res = Invoke-RestMethod -Uri "$baseUrl/voice/command" -Method POST -ContentType "application/json; charset=utf-8" -Body $payload
    if ($res.intent -ne "RECORD_PAYMENT") { throw "Expected intent RECORD_PAYMENT, got $($res.intent)" }
    if ($res.transactionPreview.transactionAmount -ne 300.00) { throw "Expected 300.00, got $($res.transactionPreview.transactionAmount)" }
    
    # Confirm payment
    $confirmPayload = @{ draftId = $res.transactionPreview.draftId } | ConvertTo-Json
    $confirmed = Invoke-RestMethod -Uri "$baseUrl/voice/confirm" -Method POST -ContentType "application/json; charset=utf-8" -Body $confirmPayload
    Write-Host "Payment confirmed! Rahul balance updated from $($res.transactionPreview.previousBalance) to $($confirmed.balanceAfter)"
}

# Test 11: Unknown Product: "Rahul ko 2 kilo kaju badam mix do"
Run-Test "Test 11: Unknown Product Detection" {
    $payload = @{
        transcript = "Rahul ko 2 kilo kaju badam mix do"
        language = "en"
    } | ConvertTo-Json
    $res = Invoke-RestMethod -Uri "$baseUrl/voice/command" -Method POST -ContentType "application/json; charset=utf-8" -Body $payload
    if ($res.actionStatus -ne "PRODUCT_NOT_FOUND") { throw "Expected PRODUCT_NOT_FOUND, got $($res.actionStatus)" }
    Write-Host "Properly flagged missing product: $($res.unrecognizedItems -join ', ')"
}

# Test 12: Price Snapshot Auditing Test: Change Rice price from 60 to 65
Run-Test "Test 12: Catalog Price Update Snapshot Preservation" {
    # 1. Update Rice price to 65
    $updatePayload = @{ price = 65.00 } | ConvertTo-Json
    $patched = Invoke-RestMethod -Uri "$baseUrl/products/$($rice.id)/price" -Method PATCH -ContentType "application/json" -Body $updatePayload
    Write-Host "Updated Rice price to ₹$($patched.price)"

    # 2. Check old receipt for transaction 1
    $oldReceipt = Invoke-RestMethod -Uri "$baseUrl/transactions/1/receipt" -Method GET
    $oldRiceItem = $oldReceipt.items | Where-Object { $_.productName -eq "Rice" }
    if ($oldRiceItem.unitPrice -ne 60.00) { throw "Historical receipt was altered! Expected ₹60, got $($oldRiceItem.unitPrice)" }
    Write-Host "Audited transaction 1 receipt: Historical Rice price preserved at ₹$($oldRiceItem.unitPrice)"
}
