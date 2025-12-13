;; Multi-Party Escrow Contract with Dispute Resolution - Clarity 4
;; Demonstrates Clarity 4 features: complex state management

(define-constant contract-owner tx-sender)
(define-constant err-not-found (err u400))
(define-constant err-unauthorized (err u401))
(define-constant err-already-exists (err u402))
(define-constant err-insufficient-funds (err u403))
(define-constant err-invalid-state (err u404))
(define-constant err-deadline-not-passed (err u405))

;; Escrow states
(define-constant state-pending u1)
(define-constant state-funded u2)
(define-constant state-completed u3)
(define-constant state-disputed u4)
(define-constant state-cancelled u5)

;; Escrow structure
(define-map escrows
  uint ;; escrow-id
  {
    buyer: principal,
    seller: principal,
    arbiter: principal,
    amount: uint,
    state: uint,
    created-at: uint,
    deadline: uint,
    description: (string-ascii 200),
    buyer-approved: bool,
    seller-delivered: bool
  }
)

(define-data-var next-escrow-id uint u1)
(define-data-var platform-fee-percent uint u2) ;; 2% fee

;; Create escrow
(define-public (create-escrow
    (seller principal)
    (arbiter principal)
    (amount uint)
    (deadline uint)
    (description (string-ascii 200))
  )
  (let
    (
      (escrow-id (var-get next-escrow-id))
      (buyer tx-sender)
    )
    (asserts! (> amount u0) err-insufficient-funds)
    ;; CLARITY 4 FIX: Use stacks-block-height instead of block-height
    (asserts! (> deadline stacks-block-height) (err u406))
    (asserts! (and (not (is-eq buyer seller)) (not (is-eq buyer arbiter))) (err u407))
    
    (map-set escrows escrow-id {
      buyer: buyer,
      seller: seller,
      arbiter: arbiter,
      amount: amount,
      state: state-pending,
      created-at: stacks-block-height,
      deadline: deadline,
      description: description,
      buyer-approved: false,
      seller-delivered: false
    })
    
    (var-set next-escrow-id (+ escrow-id u1))
    (ok escrow-id)
  )
)

;; Fund escrow
(define-public (fund-escrow (escrow-id uint))
  (let
    (
      (escrow (unwrap! (map-get? escrows escrow-id) err-not-found))
      (buyer tx-sender)
    )
    (asserts! (is-eq (get buyer escrow) buyer) err-unauthorized)
    (asserts! (is-eq (get state escrow) state-pending) err-invalid-state)
    
    ;; Transfer funds to contract
    (try! (stx-transfer? (get amount escrow) buyer (as-contract tx-sender)))
    
    ;; Update state
    (map-set escrows escrow-id (merge escrow {state: state-funded}))
    (ok true)
  )
)

;; Seller marks as delivered
(define-public (mark-delivered (escrow-id uint))
  (let
    (
      (escrow (unwrap! (map-get? escrows escrow-id) err-not-found))
      (seller tx-sender)
    )
    (asserts! (is-eq (get seller escrow) seller) err-unauthorized)
    (asserts! (is-eq (get state escrow) state-funded) err-invalid-state)
    
    (map-set escrows escrow-id (merge escrow {seller-delivered: true}))
    (ok true)
  )
)

;; Buyer approves and releases payment
(define-public (approve-and-release (escrow-id uint))
  (let
    (
      (escrow (unwrap! (map-get? escrows escrow-id) err-not-found))
      (buyer tx-sender)
      (amount (get amount escrow))
      (fee (/ (* amount (var-get platform-fee-percent)) u100))
      (seller-payment (- amount fee))
    )
    (asserts! (is-eq (get buyer escrow) buyer) err-unauthorized)
    (asserts! (is-eq (get state escrow) state-funded) err-invalid-state)
    (asserts! (get seller-delivered escrow) (err u408))
    
    ;; Release payment to seller
    (try! (as-contract (stx-transfer? seller-payment tx-sender (get seller escrow))))
    
    ;; Transfer fee to platform
    (try! (as-contract (stx-transfer? fee tx-sender contract-owner)))
    
    ;; Update state
    (map-set escrows escrow-id (merge escrow {
      state: state-completed,
      buyer-approved: true
    }))
    
    (ok seller-payment)
  )
)

;; Raise dispute
(define-public (raise-dispute (escrow-id uint))
  (let
    (
      (escrow (unwrap! (map-get? escrows escrow-id) err-not-found))
      (caller tx-sender)
    )
    (asserts! (or (is-eq caller (get buyer escrow)) (is-eq caller (get seller escrow))) 
      err-unauthorized)
    (asserts! (is-eq (get state escrow) state-funded) err-invalid-state)
    
    (map-set escrows escrow-id (merge escrow {state: state-disputed}))
    (ok true)
  )
)

;; Arbiter resolves dispute
(define-public (resolve-dispute (escrow-id uint) (release-to-seller bool))
  (let
    (
      (escrow (unwrap! (map-get? escrows escrow-id) err-not-found))
      (arbiter tx-sender)
      (amount (get amount escrow))
      (recipient (if release-to-seller (get seller escrow) (get buyer escrow)))
    )
    (asserts! (is-eq arbiter (get arbiter escrow)) err-unauthorized)
    (asserts! (is-eq (get state escrow) state-disputed) err-invalid-state)
    
    ;; Release funds to winner
    (try! (as-contract (stx-transfer? amount tx-sender recipient)))
    
    ;; Update state
    (map-set escrows escrow-id (merge escrow {state: state-completed}))
    
    (ok recipient)
  )
)

;; Cancel escrow (only if not funded or deadline passed)
(define-public (cancel-escrow (escrow-id uint))
  (let
    (
      (escrow (unwrap! (map-get? escrows escrow-id) err-not-found))
      (buyer tx-sender)
    )
    (asserts! (is-eq (get buyer escrow) buyer) err-unauthorized)
    ;; CLARITY 4 FIX: Use stacks-block-height
    (asserts! (or 
      (is-eq (get state escrow) state-pending)
      (and (>= stacks-block-height (get deadline escrow)) (is-eq (get state escrow) state-funded))
    ) err-invalid-state)
    
    ;; Refund if funded
    (if (is-eq (get state escrow) state-funded)
      (try! (as-contract (stx-transfer? (get amount escrow) tx-sender buyer)))
      true
    )
    
    (map-set escrows escrow-id (merge escrow {state: state-cancelled}))
    (ok true)
  )
)

;; Read-only functions
(define-read-only (get-escrow (escrow-id uint))
  (ok (map-get? escrows escrow-id))
)

(define-read-only (get-escrow-state (escrow-id uint))
  (match (map-get? escrows escrow-id)
    escrow (ok (get state escrow))
    err-not-found
  )
)

;; CLARITY 4 FIX: Use stacks-block-height
(define-read-only (is-deadline-passed (escrow-id uint))
  (match (map-get? escrows escrow-id)
    escrow (ok (>= stacks-block-height (get deadline escrow)))
    err-not-found
  )
)

;; Clarity 4: Get time until deadline in blocks
(define-read-only (get-blocks-until-deadline (escrow-id uint))
  (match (map-get? escrows escrow-id)
    escrow (if (>= stacks-block-height (get deadline escrow))
      (ok u0)
      (ok (- (get deadline escrow) stacks-block-height))
    )
    err-not-found
  )
)

;; Clarity 4: Get escrow age in blocks
(define-read-only (get-escrow-age (escrow-id uint))
  (match (map-get? escrows escrow-id)
    escrow (ok (- stacks-block-height (get created-at escrow)))
    err-not-found
  )
)

;; Clarity 4: Convert escrow state to string
(define-read-only (get-state-string (escrow-id uint))
  (match (map-get? escrows escrow-id)
    escrow (ok (if (is-eq (get state escrow) state-pending) "Pending"
      (if (is-eq (get state escrow) state-funded) "Funded"
      (if (is-eq (get state escrow) state-completed) "Completed"
      (if (is-eq (get state escrow) state-disputed) "Disputed"
      "Cancelled")))))
    err-not-found
  )
)

;; Clarity 4: Batch get multiple escrows
(define-read-only (get-multiple-escrows (ids (list 10 uint)))
  (map get-escrow-direct ids)
)

(define-private (get-escrow-direct (id uint))
  (map-get? escrows id)
)

;; Admin function
(define-public (set-platform-fee (new-fee uint))
  (begin
    (asserts! (is-eq tx-sender contract-owner) err-unauthorized)
    (asserts! (<= new-fee u10) (err u409)) ;; Max 10%
    (var-set platform-fee-percent new-fee)
    (ok true)
  )
)