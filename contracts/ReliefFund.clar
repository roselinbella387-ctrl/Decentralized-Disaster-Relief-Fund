(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-AMOUNT u101)
(define-constant ERR-FUND-NOT-FOUND u102)
(define-constant ERR-INVALID-TIMESTAMP u103)
(define-constant ERR-AUTHORITY-NOT-VERIFIED u104)
(define-constant ERR-INVALID-MIN-DEPOSIT u105)
(define-constant ERR-INVALID-MAX-DEPOSIT u106)
(define-constant ERR-FUND-UPDATE-NOT-ALLOWED u107)
(define-constant ERR-INVALID-UPDATE-PARAM u108)
(define-constant ERR-MAX-DONORS-EXCEEDED u109)
(define-constant ERR-INVALID-FUND-TYPE u110)
(define-constant ERR-INVALID-INTEREST-RATE u111)
(define-constant ERR-INVALID-LOCK-PERIOD u112)
(define-constant ERR-INVALID-LOCATION u113)
(define-constant ERR-INVALID-CURRENCY u114)
(define-constant ERR-INVALID-STATUS u115)
(define-constant ERR-INSUFFICIENT-BALANCE u116)
(define-constant ERR-TRANSFER-FAILED u117)
(define-constant ERR-ALREADY-REGISTERED u118)
(define-constant ERR-PROPOSAL-NOT-FOUND u119)
(define-constant ERR-INVALID-PROPOSAL u120)
(define-constant ERR-VOTE-ALREADY-CAST u121)
(define-constant ERR-PROPOSAL-EXPIRED u122)
(define-constant ERR-INVALID-VOTE u123)

(define-data-var next-fund-id uint u0)
(define-data-var max-donors uint u1000)
(define-data-var min-deposit uint u100)
(define-data-var authority-contract (optional principal) none)
(define-data-var total-funds uint u0)

(define-map funds
  uint
  {
    name: (string-utf8 100),
    total-deposits: uint,
    timestamp: uint,
    creator: principal,
    fund-type: (string-utf8 50),
    interest-rate: uint,
    lock-period: uint,
    location: (string-utf8 100),
    currency: (string-utf8 20),
    status: bool
  }
)

(define-map funds-by-name
  (string-utf8 100)
  uint)

(define-map donors
  { fund-id: uint, donor: principal }
  { amount: uint, timestamp: uint }
)

(define-map fund-updates
  uint
  {
    update-name: (string-utf8 100),
    update-total-deposits: uint,
    update-timestamp: uint,
    updater: principal
  }
)

(define-map allocation-proposals
  uint
  {
    fund-id: uint,
    amount: uint,
    recipient: principal,
    votes-for: uint,
    votes-against: uint,
    end-time: uint,
    executed: bool
  }
)

(define-map votes
  { proposal-id: uint, voter: principal }
  bool
)

(define-read-only (get-fund (id uint))
  (map-get? funds id)
)

(define-read-only (get-fund-updates (id uint))
  (map-get? fund-updates id)
)

(define-read-only (is-fund-registered (name (string-utf8 100)))
  (is-some (map-get? funds-by-name name))
)

(define-read-only (get-donor-contribution (fund-id uint) (donor principal))
  (map-get? donors { fund-id: fund-id, donor: donor })
)

(define-read-only (get-total-funds)
  (ok (var-get total-funds))
)

(define-read-only (get-allocation-proposal (proposal-id uint))
  (map-get? allocation-proposals proposal-id)
)

(define-private (validate-name (name (string-utf8 100)))
  (if (and (> (len name) u0) (<= (len name) u100))
      (ok true)
      (err ERR-INVALID-UPDATE-PARAM))
)

(define-private (validate-amount (amount uint))
  (if (> amount u0)
      (ok true)
      (err ERR-INVALID-AMOUNT))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-fund-type (type (string-utf8 50)))
  (if (or (is-eq type "disaster") (is-eq type "relief") (is-eq type "emergency"))
      (ok true)
      (err ERR-INVALID-FUND-TYPE))
)

(define-private (validate-interest-rate (rate uint))
  (if (<= rate u10)
      (ok true)
      (err ERR-INVALID-INTEREST-RATE))
)

(define-private (validate-lock-period (period uint))
  (if (<= period u365)
      (ok true)
      (err ERR-INVALID-LOCK-PERIOD))
)

(define-private (validate-location (loc (string-utf8 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-currency (cur (string-utf8 20)))
  (if (or (is-eq cur "STX") (is-eq cur "USD") (is-eq cur "BTC"))
      (ok true)
      (err ERR-INVALID-CURRENCY))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-min-deposit (new-min uint))
  (begin
    (asserts! (> new-min u0) (err ERR-INVALID-MIN-DEPOSIT))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set min-deposit new-min)
    (ok true)
  )
)

(define-public (create-fund
  (fund-name (string-utf8 100))
  (fund-type (string-utf8 50))
  (interest-rate uint)
  (lock-period uint)
  (location (string-utf8 100))
  (currency (string-utf8 20))
)
  (let (
        (next-id (var-get next-fund-id))
        (authority (var-get authority-contract))
      )
    (asserts! (< next-id (var-get max-donors)) (err ERR-MAX-DONORS-EXCEEDED))
    (try! (validate-name fund-name))
    (try! (validate-fund-type fund-type))
    (try! (validate-interest-rate interest-rate))
    (try! (validate-lock-period lock-period))
    (try! (validate-location location))
    (try! (validate-currency currency))
    (asserts! (is-none (map-get? funds-by-name fund-name)) (err ERR-ALREADY-REGISTERED))
    (asserts! (is-some authority) (err ERR-AUTHORITY-NOT-VERIFIED))
    (map-set funds next-id
      {
        name: fund-name,
        total-deposits: u0,
        timestamp: block-height,
        creator: tx-sender,
        fund-type: fund-type,
        interest-rate: interest-rate,
        lock-period: lock-period,
        location: location,
        currency: currency,
        status: true
      }
    )
    (map-set funds-by-name fund-name next-id)
    (var-set next-fund-id (+ next-id u1))
    (print { event: "fund-created", id: next-id })
    (ok next-id)
  )
)

(define-public (deposit (fund-id uint) (amount uint))
  (let ((fund (map-get? funds fund-id)))
    (match fund
      f
        (begin
          (try! (validate-amount amount))
          (asserts! (>= amount (var-get min-deposit)) (err ERR-INVALID_MIN_DEPOSIT))
          (asserts! (get status f) (err ERR-INVALID_STATUS))
          (try! (stx-transfer? amount tx-sender (as-contract tx-sender)))
          (let ((current-total (get total-deposits f)))
            (map-set funds fund-id (merge f { total-deposits: (+ current-total amount) }))
          )
          (var-set total-funds (+ (var-get total-funds) amount))
          (map-set donors { fund-id: fund-id, donor: tx-sender }
            { amount: amount, timestamp: block-height }
          )
          (print { event: "deposit-made", fund-id: fund-id, amount: amount })
          (ok true)
        )
      (err ERR-FUND-NOT-FOUND)
    )
  )
)

(define-public (update-fund
  (fund-id uint)
  (update-name (string-utf8 100))
)
  (let ((fund (map-get? funds fund-id)))
    (match fund
      f
        (begin
          (asserts! (is-eq (get creator f) tx-sender) (err ERR-NOT-AUTHORIZED))
          (try! (validate-name update-name))
          (let ((existing (map-get? funds-by-name update-name)))
            (match existing
              existing-id
                (asserts! (is-eq existing-id fund-id) (err ERR_ALREADY-REGISTERED))
              (begin true)
            )
          )
          (let ((old-name (get name f)))
            (if (is-eq old-name update-name)
                (ok true)
                (begin
                  (map-delete funds-by-name old-name)
                  (map-set funds-by-name update-name fund-id)
                  (ok true)
                )
            )
          )
          (map-set funds fund-id
            (merge f
              {
                name: update-name,
                timestamp: block-height
              }
            )
          )
          (map-set fund-updates fund-id
            {
              update-name: update-name,
              update-total-deposits: (get total-deposits f),
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (print { event: "fund-updated", id: fund-id })
          (ok true)
        )
      (err ERR-FUND-NOT-FOUND)
    )
  )
)

(define-public (create-allocation-proposal (fund-id uint) (amount uint) (recipient principal) (duration uint))
  (let ((fund (map-get? funds fund-id)))
    (match fund
      f
        (begin
          (asserts! (is-eq (get creator f) tx-sender) (err ERR-NOT-AUTHORIZED))
          (try! (validate-amount amount))
          (asserts! (<= amount (get total-deposits f)) (err ERR-INSUFFICIENT-BALANCE))
          (let ((proposal-id (var-get next-fund-id)))
            (map-set allocation-proposals proposal-id
              {
                fund-id: fund-id,
                amount: amount,
                recipient: recipient,
                votes-for: u0,
                votes-against: u0,
                end-time: (+ block-height duration),
                executed: false
              }
            )
            (var-set next-fund-id (+ proposal-id u1))
            (print { event: "proposal-created", proposal-id: proposal-id })
            (ok proposal-id)
          )
        )
      (err ERR-FUND-NOT-FOUND)
    )
  )
)

(define-public (vote-on-proposal (proposal-id uint) (vote bool))
  (let ((proposal (map-get? allocation-proposals proposal-id)))
    (match proposal
      p
        (begin
          (asserts! (< block-height (get end-time p)) (err ERR-PROPOSAL-EXPIRED))
          (asserts! (is-none (map-get? votes { proposal-id: proposal-id, voter: tx-sender })) (err ERR_VOTE_ALREADY_CAST))
          (asserts! (is-some (map-get? donors { fund-id: (get fund-id p), donor: tx-sender })) (err ERR-NOT-AUTHORIZED))
          (map-set votes { proposal-id: proposal-id, voter: tx-sender } vote)
          (if vote
              (map-set allocation-proposals proposal-id (merge p { votes-for: (+ (get votes-for p) u1) }))
              (map-set allocation-proposals proposal-id (merge p { votes-against: (+ (get votes-against p) u1) }))
          )
          (print { event: "vote-cast", proposal-id: proposal-id, vote: vote })
          (ok true)
        )
      (err ERR-PROPOSAL-NOT-FOUND)
    )
  )
)

(define-public (execute-proposal (proposal-id uint))
  (let ((proposal (map-get? allocation-proposals proposal-id)))
    (match proposal
      p
        (begin
          (asserts! (>= block-height (get end-time p)) (err ERR_PROPOSAL-EXPIRED))
          (asserts! (not (get executed p)) (err ERR_ALREADY-REGISTERED))
          (asserts! (> (get votes-for p) (get votes-against p)) (err ERR_INVALID_PROPOSAL))
          (let ((fund-id (get fund-id p)) (amount (get amount p)) (recipient (get recipient p)))
            (let ((fund (unwrap! (map-get? funds fund-id) (err ERR-FUND-NOT-FOUND))))
              (asserts! (>= (get total-deposits fund) amount) (err ERR-INSUFFICIENT-BALANCE))
              (try! (as-contract (stx-transfer? amount recipient tx-sender)))
              (map-set funds fund-id (merge fund { total-deposits: (- (get total-deposits fund) amount) }))
              (var-set total-funds (- (var-get total-funds) amount))
            )
          )
          (map-set allocation-proposals proposal-id (merge p { executed: true }))
          (print { event: "proposal-executed", proposal-id: proposal-id })
          (ok true)
        )
      (err ERR_PROPOSAL-NOT-FOUND)
    )
  )
)

(define-public (get-fund-count)
  (ok (var-get next-fund-id))
)

(define-public (check-fund-existence (name (string-utf8 100)))
  (ok (is-fund-registered name))
)