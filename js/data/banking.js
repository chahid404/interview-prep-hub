/* ============================================================
   Business Banking & Finance — domain knowledge
   ============================================================ */
window.BANKING_DATA = {
  track: 'banking',
  label: 'Business Banking & Finance',
  topics: ['Accounts', 'Payments', 'Cards', 'Lending', 'Risk', 'Compliance', 'Ledgers', 'Markets', 'Systems', 'Fintech'],
  concepts: [
    {
      id: 'account-types',
      topic: 'Accounts',
      title: 'Account Types: Current, Savings, Escrow, NOSTRO/VOSTRO',
      q: 'What are the main account types in business banking?',
      a: 'Current/checking accounts support frequent transactions and overdrafts (business day-to-day). Savings accounts pay interest but limit transactions. Escrow accounts hold funds conditionally until conditions are met. NOSTRO ("our money with you") and VOSTRO ("your money with us") are accounts banks hold with each other in foreign currencies for cross-border settlement.',
      points: [
        '<strong>Current/Checking</strong>: operational, unlimited transactions, may allow overdraft',
        '<strong>Savings/Deposit</strong>: interest-bearing, withdrawal limits',
        '<strong>Escrow</strong>: third-party held funds released on contract conditions',
        '<strong>NOSTRO</strong>: a bank\'s foreign-currency account at another bank (e.g. our EUR at a German bank)',
        '<strong>VOSTRO</strong>: a foreign bank\'s account at our bank in our currency',
        '<strong>Term deposit (CD)</strong>: locked funds for fixed term at fixed rate'
      ],
      code: `// Domain model sketch
record Account(UUID id, String iban, Currency ccy,
               AccountType type, BigDecimal available, BigDecimal ledger,
               AccountStatus status) {}

enum AccountType { CURRENT, SAVINGS, ESCROW, NOSTRO, VOSTRO, TERM_DEPOSIT }
enum AccountStatus { ACTIVE, DORMANT, FROZEN, CLOSED, PENDING }

// Invariants a banking service enforces
void withdraw(Account a, BigDecimal amount) {
    if (a.status() != ACTIVE)            throw new AccountBlockedException(a.id());
    if (amount.scale() > ccyFraction(a.ccy())) throw new ScaleException();
    if (a.available().compareTo(amount) < 0 && !allowsOverdraft(a))
        throw new InsufficientFundsException();
    // post double-entry ledger entries (see ledger concept)
}`,
      complexity: 'Account balance = ledger balance − holds/reservations − overdraft used. <strong>Available</strong> ≠ <strong>ledger</strong>.',
      tip: 'Interviewers love the NOSTRO/VOSTRO distinction and "available vs ledger balance" — know both.',
      followup: 'Multi-currency wallets, pooled accounts vs segregated accounts, and beneficial ownership.'
    },
    {
      id: 'double-entry',
      topic: 'Ledgers',
      title: 'Double-Entry Bookkeeping & the Accounting Equation',
      q: 'Explain double-entry bookkeeping and the accounting equation.',
      a: 'Every financial event is recorded as two or more entries that balance: every debit has an equal credit, so the ledger always sums to zero. The accounting equation: Assets = Liabilities + Equity. This is the foundation of every financial system — a single update to one account must be mirrored elsewhere.',
      points: [
        '<strong>Debit</strong> one account, <strong>Credit</strong> another(s) by the same amount',
        'Sum of all debits = sum of all credits (trial balance = 0)',
        '<strong>Assets = Liabilities + Equity</strong> (A = L + E)',
        'For banks, customer deposits are a <strong>liability</strong> (the bank owes the customer)',
        'Loans given out are an <strong>asset</strong> to the bank',
        'Immutability: never edit a posted entry — post a reversing entry instead'
      ],
      code: `// Transfer 100 from Alice to Bob — TWO entries, balances to zero
//   Alice (debit, decrease her asset-from-bank's-view)    -100
//   Bob   (credit, increase)                              +100

record LedgerEntry(UUID entryId, UUID transactionId, UUID accountId,
                   BigDecimal amount,         // signed: + credit / - debit convention varies
                   DrCr drCr, Instant postedAt) {}
enum DrCr { DEBIT, CREDIT }

// A single business transaction = one or more balancing entries
record JournalEntry(UUID transactionId, String reference,
                    List<LedgerEntry> lines, Instant when) {
    boolean balanced() {                           // MUST hold before posting
        var sum = lines.stream()
            .map(e -> e.drCr()==DEBIT ? e.amount() : e.amount().negate())
            .reduce(ZERO, BigDecimal::add);
        return sum.compareTo(ZERO) == 0;
    }
}
// Insert entries as an atomic DB transaction; never UPDATE/DELETE a posted entry.`,
      complexity: 'Append-only ledger → strong audit trail. Reversals are new entries, not edits.',
      tip: 'Saying "the books must always balance to zero" shows you understand the core invariant.',
      followup: 'Chart of accounts, general ledger vs sub-ledger, and reconciliation against external statements.'
    },
    {
      id: 'payment-lifecycle',
      topic: 'Payments',
      title: 'Payment Lifecycle & Idempotency',
      q: 'Walk through the lifecycle of a payment and why idempotency matters.',
      a: 'A payment moves through states: INITIATED → VALIDATED → AUTHORIZED → CAPTURED/SETTLED (or FAILED/REJECTED/RETURNED). Each state transition is durable and auditable. Idempotency ensures a retried request (network blip) doesn\'t double-charge: the client sends a unique idempotency key; the server stores the result and replays it on retries.',
      points: [
        'States: INITIATED → VALIDATED → AUTHORIZED → SETTLED / FAILED / RETURNED',
        '<strong>Idempotency key</strong>: client-generated UUID; server dedupes within a window',
        'State machine: transitions are explicit, validated, and persisted',
        '<strong>Idempotency ≠ dedup</strong>: idempotency returns the SAME result; dedup may reject',
        'Two-phase: authorize (reserve funds) → capture (settle) — common in cards',
        'Reconciliation: match internal ledger vs external settlement file'
      ],
      code: `// Idempotent payment handler — store request + result by key
@RestController
@RequestMapping("/payments")
class PaymentController {
    private final PaymentService svc;
    private final IdempotencyStore store;

    @PostMapping
    public ResponseEntity<?> pay(@RequestBody PaymentReq req,
                                 @RequestHeader("Idempotency-Key") String key) {
        // 1. replay stored result if we've seen this key
        var cached = store.find(key);
        if (cached.isPresent()) return ResponseEntity.ok(cached.get());

        // 2. otherwise execute and cache the result (with a short lock to avoid races)
        var result = store.execute(key, () -> svc.pay(req));  // single flight
        return ResponseEntity.ok(result);
    }
}

// Durable state machine
enum PaymentState { INITIATED, VALIDATED, AUTHORIZED, CAPTURED, SETTLED,
                    FAILED, REJECTED, RETURNED, CANCELLED }
// Transition table enforces legal moves and emits domain events (Outbox).`,
      complexity: 'Two writes must be atomic: (1) idempotency record, (2) payment state. Use the <strong>Outbox pattern</strong>.',
      tip: 'Idempotency keys are mandatory in payments — without them a retry double-charges the customer.',
      followup: 'PSD2 Strong Customer Auth (SCA), 3-D Secure, and handling "soft" declines vs "hard" declines.'
    },
    {
      id: 'sepa-swift',
      topic: 'Payments',
      title: 'Payment Rails: SEPA, SWIFT, RTGS, ACH, Instant',
      q: 'Compare SEPA, SWIFT, RTGS, ACH, and instant payment schemes.',
      a: 'Payment rails are the networks that move money. SEPA (€, Europe) — cheap, batch, next-day (SCT) or instant (SCT Inst). SWIFT — global messaging between banks, correspondent banking, 1–5 days. RTGS (TARGET2, Fedwire, CHAPS) — real-time gross high-value settlement. ACH (US) — batch, next-day, low cost. UPI/Bizum/Wero — instant retail schemes.',
      points: [
        '<strong>SEPA</strong>: euro, 36 EU/EEA countries; SCT (1–2 biz days), SCT Inst (&lt;10s)',
        '<strong>SWIFT/IBAN</strong>: secure messaging; correspondent banks settle; 1–5 days, fees',
        '<strong>RTGS</strong>: real-time gross settlement for large value (TARGET2, Fedwire, CHAPS)',
        '<strong>ACH</strong>: US batch, low-value, cheap (BACS in UK)',
        '<strong>Instant</strong>: UPI (India), Pix (Brazil), FedNow, Wero — 24/7, &lt;10 seconds',
        '<strong>ISO 20022</strong>: modern structured messaging standard replacing MT (SWIFT MX)'
      ],
      code: `// IBAN validation (simplified) — mod-97 check
boolean validIban(String iban) {
    String s = iban.replaceAll("\\s", "");
    if (!s.matches("[A-Z]{2}\\d{2}[A-Z0-9]{1,30}")) return false;
    String rearranged = s.substring(4) + s.substring(0, 4);   // move country+check to end
    StringBuilder digits = new StringBuilder();
    for (char c : rearranged.toCharArray())
        digits.append(Character.isDigit(c) ? c : (c - 'A' + 10));  // A=10..Z=35
    return new java.math.BigInteger(digits.toString()).mod(BIG_97).intValue() == 1;
}

// Routing by scheme
PaymentRail choose(PaymentReq r) {
    if (r.ccy() == EUR && r.zone() == SEPA) return r.instant() ? SEPA_INSTANT : SEPA_SCT;
    if (r.crossBorder())                     return SWIFT;
    if (r.amount().compareTo(HIGH_VALUE) > 0) return RTGS;
    return ACH;
}`,
      complexity: 'Cost/speed trade-off: instant &gt; RTGS &gt; SEPA/ACH &gt; SWIFT. Choose rail by urgency, amount, and corridor.',
      tip: 'Know the euro zone (SEPA) vs global (SWIFT), and that "instant" schemes are reshaping retail payments.',
      followup: 'Correspondent banking, intermediary bank fees, and the ISO 20022 migration (SWIFT MT→MX by 2025).'
    },
    {
      id: 'cards-4party',
      topic: 'Cards',
      title: 'Card Payments: The 4-Party Model & Authorization',
      q: 'Explain the card payment flow (4-party model) and authorization/clearing/settlement.',
      a: 'The 4-party model: Cardholder & Merchant (and their banks: Issuer & Acquirer), connected by a Card Scheme (Visa/Mastercard). Flow: authorization (issuer approves, reserves funds) → clearing (transaction details exchanged) → settlement (funds move between banks). Fees: interchange (issuer←acquirer), scheme fees, acquirer markup.',
      points: [
        '<strong>Issuer</strong>: the cardholder\'s bank (issues the card, pays the merchant)',
        '<strong>Acquirer</strong>: the merchant\'s bank (accepts card payments)',
        '<strong>Scheme</strong>: Visa, Mastercard, Amex — the network &amp; rules',
        '<strong>Authorization</strong>: issuer approves and reserves funds (~2 days)',
        '<strong>Clearing</strong>: exchange transaction details across the scheme',
        '<strong>Settlement</strong>: net movement of funds between issuer &amp; acquirer',
        '<strong>Interchange fee</strong>: acquirer pays issuer per transaction'
      ],
      code: `// Card authorization (simplified) — issuer side
record AuthRequest(String pan, String expiry, String cvv, BigDecimal amount,
                   String mcc,         // merchant category code
                   String merchantId, boolean recurring) {}

record AuthResult(Status status, String authCode, BigDecimal reservedAmount) {}
enum Status { APPROVED, DECLINED_INSUFFICIENT, DECLINED_FRAUD,
              DECLINED_CARD_INVALID, REFERRED }

AuthResult authorize(AuthRequest r) {
    Card card = cards.findByPan(r.pan());        // tokenize PAN; never log raw
    if (card == null || card.expired())  return declined(CARD_INVALID);
    if (fraud.score(r) > THRESHOLD)      return declined(FRAUD); // risk engine
    if (card.available().compareTo(r.amount()) < 0) return declined(INSUFFICIENT);
    holds.reserve(card, r.amount(), TTL_2_DAYS); // two-phase: settle later
    return approved(card, r.amount());
}
// PAN must be stored tokenized + encrypted (PCI-DSS); CVV never stored.`,
      complexity: 'Two-phase money: funds are <strong>reserved</strong> at auth, <strong>captured</strong> at settlement. Holds expire if not captured.',
      tip: 'Never store the CVV/CVC. Tokenize the PAN. PCI-DSS compliance is non-negotiable.',
      followup: '3-D Secure (SCA under PSD2), chargebacks, tokenization (network tokens via Apple/Google Pay).'
    },
    {
      id: 'kyc-aml',
      topic: 'Compliance',
      title: 'KYC, AML, CDD & Sanctions Screening',
      q: 'What are KYC, AML, CDD/EDD, and sanctions screening?',
      a: 'KYC (Know Your Customer) verifies customer identity at onboarding. AML (Anti-Money Laundering) monitors transactions for suspicious activity. CDD (Customer Due Diligence) assesses risk; EDD (Enhanced Due Diligence) applies to high-risk customers (PEPs, high-value). Sanctions screening checks names against OFAC/EU/UN lists. Suspicious activity triggers a SAR/STR to the FIU.',
      points: [
        '<strong>KYC</strong>: identity verification at onboarding (ID, address, beneficial owners)',
        '<strong>CDD</strong>: risk-rate the customer (low/medium/high); collect source of funds',
        '<strong>EDD</strong>: deeper checks for PEPs, high-risk jurisdictions, large transactions',
        '<strong>AML monitoring</strong>: rules + ML models flag structuring, rapid movement, layering',
        '<strong>Sanctions screening</strong>: OFAC, EU, UN, HMT lists; fuzzy matching on names',
        '<strong>SAR/STR</strong>: Suspicious Activity Report to the Financial Intelligence Unit',
        '<strong>Travel Rule (FATF)</strong>: originator + beneficiary info on wire transfers'
      ],
      code: `// Risk rating drives the depth of due diligence
enum RiskRating { LOW, MEDIUM, HIGH }

RiskRating assess(Customer c) {
    int score = 0;
    if (c.isPEP())                 score += 40;    // Politically Exposed Person
    if (c.country().isHighRisk())  score += 30;    // FATF grey/black list
    if (c.expectedVolume().compareTo(HIGH) > 0) score += 20;
    if (c.business().isCashIntensive()) score += 15;
    if (adverseMedia(c))           score += 10;
    return score >= 50 ? HIGH : score >= 25 ? MEDIUM : LOW;
}

// Transaction monitoring — detect "structuring" (smurfing)
boolean isStructuring(List<Tx> txs) {
    // Many deposits just under the reporting threshold (e.g. €10,000) in a short window
    long nearThreshold = txs.stream()
        .filter(t -> t.amount().compareTo(THRESHOLD.min(ONE_HUNDRED)) > 0
                  && t.amount().compareTo(THRESHOLD) < 0)
        .count();
    return nearThreshold >= 3 && withinDays(txs, 7);
}`,
      complexity: 'Compliance is mandatory and auditable: logs must be retained (often 5+ years), decisions explainable.',
      tip: 'PEPs and "structuring/smurfing" are classic interview concepts — mention them to show domain depth.',
      followup: 'FATF Travel Rule, beneficial ownership (UBO), and regtech automation (document AI).'
    },
    {
      id: 'interest-calc',
      topic: 'Lending',
      title: 'Interest, APR, Amortization & Compound Interest',
      q: 'How is interest calculated, and what is APR vs APY?',
      a: 'Simple interest = Principal × rate × time. Compound interest earns interest on interest: A = P(1 + r/n)^(nt). APR (Annual Percentage Rate) is the yearly cost of borrowing including fees — usually a nominal rate. APY (Annual Percentage Yield) is the effective yearly return accounting for compounding. Loan amortization splits each payment into interest + principal.',
      points: [
        '<strong>Simple</strong>: I = P × r × t',
        '<strong>Compound</strong>: A = P(1 + r/n)^(nt); n = compounding periods/year',
        '<strong>APR</strong>: nominal annual cost of a loan (incl. some fees), by law in EU/US',
        '<strong>APY/EIR</strong>: effective rate including compounding — always ≥ APR for same nominal rate',
        '<strong>Amortization</strong>: fixed payment = interest portion + principal portion; interest declines over time',
        'Use <strong>BigDecimal</strong> with explicit scale + RoundingMode in Java — never double for money'
      ],
      code: `// Compound interest with BigDecimal — money-precise
BigDecimal compound(BigDecimal principal, BigDecimal annualRate,
                    int periodsPerYear, int years, MathContext mc) {
    BigDecimal one = BigDecimal.ONE;
    BigDecimal rOverN = annualRate.divide(BigDecimal.valueOf(periodsPerYear), mc);
    BigDecimal base = one.add(rOverN);
    int exponent = periodsPerYear * years;
    // base^exponent
    return principal.multiply(base.pow(exponent, mc), mc);
}

// Monthly payment for an amortizing loan (annuity formula)
BigDecimal monthlyPayment(BigDecimal principal, BigDecimal annualRate, int months) {
    if (annualRate.signum() == 0)            // zero interest → simple split
        return principal.divide(BigDecimal.valueOf(months), mc);
    BigDecimal r = annualRate.divide(valueOf(12), mc);   // monthly rate
    BigDecimal onePlusR = BigDecimal.ONE.add(r);
    BigDecimal factor = onePlusR.pow(months, mc);
    return principal.multiply(r).multiply(factor)
                   .divide(factor.subtract(BigDecimal.ONE), mc);
}
// ALWAYS: use BigDecimal + a fixed scale (e.g. 2 for EUR/USD, 0 for JPY) + banker's rounding.`,
      complexity: 'APR vs APY difference grows with compounding frequency. Daily compounding yields the highest APY.',
      tip: 'Never use double/float for money. Always BigDecimal with explicit scale and RoundingMode (usually HALF_EVEN).',
      followup: 'Effective interest rate (EIR), amortization schedules, prepayment penalties, and APR vs. nominal rate.'
    },
    {
      id: 'risk',
      topic: 'Risk',
      title: 'Credit, Market, Liquidity & Operational Risk',
      q: 'What are the main types of risk a bank manages?',
      a: 'Credit risk (borrower defaults), market risk (rates, FX, equity, commodity moves), liquidity risk (can\'t meet obligations / funding runs dry), and operational risk (fraud, system failure, human error, legal). Banks hold capital against these (Basel III), use limits, collateral, hedging, and stress testing.',
      points: [
        '<strong>Credit risk</strong>: borrower/counterparty default — scored, limited, collateralized',
        '<strong>Market risk</strong>: moves in rates, FX, equity, commodities — hedged with derivatives',
        '<strong>Liquidity risk</strong>: can\'t fund obligations — LCR/NSFR ratios (Basel III)',
        '<strong>Operational risk</strong>: fraud, IT outage, legal, conduct — controls + insurance',
        '<strong>Counterparty risk</strong>: the other side of a trade defaults',
        '<strong>Basel III</strong>: capital (CET1), leverage, liquidity (LCR, NSFR) frameworks'
      ],
      code: `// Expected Loss = PD × LGD × EAD  (credit risk fundamental)
record Exposure(String counterparty, BigDecimal ead,   // Exposure At Default
                double pd,                              // Probability of Default
                BigDecimal lgd) {                       // Loss Given Default
    BigDecimal expectedLoss(MathContext mc) {
        return ead.multiply(BigDecimal.valueOf(pd)).multiply(lgd, mc);
    }
}

// Liquidity Coverage Ratio (LCR) = HQLA / Net Cash Outflow over 30 days ≥ 100%
BigDecimal lcr(BigDecimal hqla, BigDecimal netOutflow) {
    return hqla.divide(netOutflow, 4, RoundingMode.HALF_EVEN); // target ≥ 1.00
}
// HQLA = High-Quality Liquid Assets (cash, govt bonds)
// NSFR = Available Stable Funding / Required Stable Funding ≥ 100%

// Risk-based limit check before a trade
void preTrade(Trade t) {
    if (counterpartyExposure(t).compareTo(limitFor(t.cp())) > 0)
        throw new LimitBreachedException();   // hard stop
}`,
      complexity: 'Basel III ratios (CET1, LCR, NSFR) are regulatory minimums — breaching them halts distribution of capital.',
      tip: 'Expected Loss = PD × LGD × EAD is the single most useful credit-risk formula to know.',
      followup: 'Value at Risk (VaR), stress testing, IFRS 9 (ECL provisioning), and the Basel III capital stack.'
    },
    {
      id: 'core-banking',
      topic: 'Systems',
      title: 'Core Banking Systems & Architecture',
      q: 'What does a core banking system do, and how is it typically architected?',
      a: 'A core banking system (CBS) is the back-end system of record: it manages accounts, deposits, loans, ledgers, customer data, interest accrual, and posts transactions. Modern cores are event-driven, with a double-entry ledger at the heart, real-time balances, and decoupled channels (mobile, web, branches). Legacy cores (batch, mainframe) are being replaced by cloud-native, API-first cores.',
      points: [
        '<strong>System of record</strong>: the single source of truth for accounts &amp; balances',
        '<strong>Double-entry ledger</strong> at the core — every product posts to it',
        '<strong>Products</strong>: CASA, cards, loans, deposits, FX, treasury',
        '<strong>Channels</strong>: mobile, web, branch, ATM, partner APIs — all call the core',
        '<strong>Event-driven</strong>: ledger events drive real-time notifications, fraud, analytics',
        '<strong>API-first / cloud-native</strong>: replaces batch mainframe cores (Thought Machine, Mambu, 10x)'
      ],
      code: `// Hexagonal / layered core banking architecture (Spring Boot)

// 1. Account & ledger domain (core) — pure, no framework
public sealed interface PostingEvent
    permits Posted, Reversed, HoldPlaced, HoldReleased {}

// 2. REST adapter (inbound) - channels
@RestController @RequestMapping("/accounts/{id}/transactions")
class TxAdapter { /* delegates to service */ }

// 3. Event adapter (outbound) - publish via Outbox → Kafka
@Component class LedgerEventPublisher { /* onPosted → outbox → kafka */ }

// 4. Integration adapter (outbound) - payment rails
@Component class SwiftGateway { /* ISO 20022 → SWIFT */ }

// 5. Read model (CQRS) - optimized queries separate from write ledger
//    events → projection → fast balance/mini-statement reads

// spring-boot-starter data jpa + Kafka + Redis + Caffeine + Resilience4j
// Package by bounded context: accounts, payments, cards, lending, treasury.`,
      complexity: 'The ledger is the bottleneck — append-only, immutable, highly concurrent. Use sharding + read replicas + CQRS for scale.',
      tip: 'Say "event-sourced, double-entry ledger with CQRS" to instantly sound like an insider.',
      followup: 'Batch vs real-time, Mambu/Thought Machine/10x, and migration from legacy (Strangler Fig pattern).'
    },
    {
      id: 'reconciliation',
      topic: 'Ledgers',
      title: 'Reconciliation & Settlement Matching',
      q: 'What is reconciliation and why is it critical in banking?',
      a: 'Reconciliation compares two sets of records to ensure they agree — internal ledger vs external statement (bank statement, card scheme file, payment rail). It catches missing, duplicate, or wrong entries. Daily recon is a control; breaks are investigated and resolved. Settlement reconciliation verifies the funds actually moved match what we expect.',
      points: [
        '<strong>Internal vs external</strong>: our ledger vs the counterparty\'s statement/file',
        '<strong>Daily</strong> control for accounts, cards, payment rails, NOSTRO accounts',
        '<strong>Breaks</strong>: unmatched items investigated, classified, and resolved',
        '<strong>Settlement recon</strong>: did the money actually move as expected?',
        'Automated matching: by reference, amount, date — with tolerance &amp; fuzzy match',
        'Regulators require timely, evidenced reconciliation'
      ],
      code: `// Match internal ledger entries to an external statement file
record ReconResult(List<Match> matched, List<Entry> internalOnly,
                   List<Entry> externalOnly) {}

ReconResult reconcile(List<Entry> internal, List<Entry> external) {
    // index external by natural key: (reference, amount, valueDate)
    Map<String, Entry> extByKey = external.stream()
        .collect(toMap(Recon::key, e -> e, (a,b)->a));

    List<Match> matched = new ArrayList<>();
    List<Entry> internalOnly = new ArrayList<>();
    for (Entry e : internal) {
        Entry x = extByKey.get(key(e));
        if (x != null) matched.add(new Match(e, x));
        else           internalOnly.add(e);          // we recorded, they didn't
    }
    Set<String> matchedExt = matched.stream().map(m -> key(m.external())).collect(toSet());
    var externalOnly = external.stream().filter(x -> !matchedExt.contains(key(x))).toList();
    return new ReconResult(matched, internalOnly, externalOnly);   // investigate breaks
}
// Breaks → investigation queue → resolution (often a correcting entry or claim).`,
      complexity: 'Recon runs daily at scale: millions of entries. Pre-aggregate + bucket by reference for O(n) matching.',
      tip: 'Reconciliation is where accounting meets engineering. "I built an automated daily recon" is a strong line.',
      followup: 'Exception handling for breaks, suspense accounts, and T+0/T+1 settlement windows.'
    },
    {
      id: 'fraud',
      topic: 'Risk',
      title: 'Fraud Detection: Rules, Velocity, ML',
      q: 'How do banks detect fraud in real time?',
      a: 'A layered approach: rules engine (block-lists, geo-velocity, MCC), velocity checks (n transactions / time window), device &amp; behavioral signals, anomaly detection (ML), and consortium data. A risk score decides: allow, challenge (step-up auth via SCA/3DS), or block. Latency budget is tiny — decisions in &lt;100ms, inline with authorization.',
      points: [
        '<strong>Rules engine</strong>: block-lists, high-risk MCC, country pairs, time-of-day',
        '<strong>Velocity</strong>: count/sum in sliding windows per card/user/device/IP',
        '<strong>Device &amp; behavioral</strong>: device fingerprint, typing cadence, geo',
        '<strong>ML / anomaly</strong>: unsupervised outlier detection + supervised classifiers',
        '<strong>Step-up auth</strong>: SCA / 3-D Secure / OTP for risky transactions',
        '<strong>False positives</strong> matter — blocking good customers causes churn'
      ],
      code: `// Velocity check using a sliding window counter (Redis in production)
boolean velocityExceeded(String cardId, BigDecimal amount, Duration window, int maxCount) {
    String key = "vel:" + cardId;
    long now = System.currentTimeMillis();
    long from = now - window.toMillis();
    // atomic: remove old, add now, count
    Long count = redis.opsForZSet().removeRangeByScore(key, 0, from);
    redis.opsForZSet().add(key, now + ":" + amount, now);
    Long total = redis.opsForZSet().zCard(key);
    return total != null && total > maxCount;
}

// Risk scoring → decision
Decision decide(Tx t) {
    double score = 0;
    if (blockList.contains(t.merchantId()))            score += 60;
    if (velocityExceeded(t.cardId(), t.amount(), Duration.ofMinutes(5), 4)) score += 40;
    if (geoMismatch(t))                                 score += 25;
    if (mlModel.score(t) > 0.8)                         score += 35;
    return score >= 70 ? BLOCK
         : score >= 40 ? STEP_UP_AUTH   // 3DS / SCA challenge
                       : ALLOW;
}`,
      complexity: 'Decisioning is in the authorization path — budget ~50–100ms. Pre-compute features; use streaming aggregations.',
      tip: 'Mention the false-positive trade-off: over-blocking hurts revenue and customer trust.',
      followup: '3-D Secure step-up, device fingerprinting, and Explainable AI for regulatory transparency.'
    },
    {
      id: 'open-banking',
      topic: 'Fintech',
      title: 'Open Banking, PSD2, APIs & Embedded Finance',
      q: 'What is Open Banking / PSD2, and how does it change the industry?',
      a: 'Open Banking (mandated by PSD2 in the EU, CMA in the UK) forces banks to expose customer data and payment initiation via standard APIs — with customer consent. Third parties (AISPs/PISPs) can read accounts and initiate payments. It enables account aggregation, better credit scoring, embedded finance, and BNPL. Security relies on Strong Customer Authentication (SCA) and OAuth2.',
      points: [
        '<strong>PSD2</strong>: EU directive — banks must provide consent-based access APIs',
        '<strong>AISP</strong>: Account Information Service (read accounts/transactions)',
        '<strong>PISP</strong>: Payment Initiation Service (initiate payments on user\'s behalf)',
        '<strong>SCA</strong>: Strong Customer Auth — 2+ factors for electronic payments',
        '<strong>Consent</strong>: OAuth2 access tokens with explicit scope + expiry',
        '<strong>Embedded finance / BaaS</strong>: non-banks offer banking via APIs (Stripe, Solaris)'
      ],
      code: `// PSD2 consent model — OAuth2 style
record Consent(String consentId, String customerId, ConsentStatus status,
               Set<AccessScope> scopes, Instant expiresAt) {}
enum AccessScope { ACCOUNTS, BALANCES, TRANSACTIONS, PAYMENTS }
enum ConsentStatus { VALID, REVOKED, EXPIRED, CONSUMED }

// TPP calls bank API with an access token bound to a consent
@GetMapping("/accounts/{id}/transactions")
List<Tx> transactions(@PathVariable UUID id,
                      @AuthenticationPrincipal OauthPrincipal principal) {
    Consent c = consents.get(principal.consentId());
    if (c.status() != VALID || instantNow().isAfter(c.expiresAt()))
        throw new ConsentInvalidException();
    if (!c.scopes().contains(TRANSACTIONS))
        throw new InsufficientScopeException();
    if (!c.customerId().equals(ownerOf(id)))
        throw new AccessDeniedException();
    return txService.history(id);   // data minimization: only what's consented
}

// Berlin Group NextGenPSD2 / UK Open Banking: standard REST schemas.`,
      complexity: 'Open Banking APIs are public + regulated — strong versioning, rate limits, and SCA are mandatory.',
      tip: 'Dropping "AISP/PISP/SCA" and "consent-bound access tokens" shows real PSD2 knowledge.',
      followup: 'Variable Recurring Payments (VRPs), Embedded Finance, BaaS (Banking-as-a-Service), and CBDCs.'
    }
  ]
};
