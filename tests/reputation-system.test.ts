

(define-public (test-initial-reputation)
  (let (
    (rep (contract-call? .reputation-system get-reputation tx-sender))
  )
    (asserts! (is-eq (get total-score rep) 0) (err u1))
    (asserts! (is-eq (get endorsement-count rep) u0) (err u2))
    (asserts! (is-eq (get report-count rep) u0) (err u3))
    (ok true)
  )
)

(define-public (test-endorse-user)
  (let (
    (target 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM)
  )
    (match (contract-call? .reputation-system endorse-user target 3)
      new-score (begin
        (asserts! (is-eq new-score 3) (err u4))
        (let (
          (rep (contract-call? .reputation-system get-reputation target))
        )
          (asserts! (is-eq (get total-score rep) 3) (err u5))
          (asserts! (is-eq (get endorsement-count rep) u1) (err u6))
          (ok true)
        )
      )
      error (err error)
    )
  )
)

(define-public (test-reputation-level)
  (let (
    (target 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM)
  )
    (try! (contract-call? .reputation-system endorse-user target 5))
    (let (
      (level (contract-call? .reputation-system calculate-reputation-level target))
      (stats (contract-call? .reputation-system get-reputation-stats target))
    )
      (asserts! (is-eq level "Intermediate") (err u7))
      (asserts! (is-eq (get score stats) 5) (err u8))
      (ok true)
    )
  )
)

;; Clarity 4: Test score string conversion
(define-public (test-score-string)
  (let (
    (target 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM)
  )
    (try! (contract-call? .reputation-system endorse-user target 4))
    (let (
      (score-string (contract-call? .reputation-system get-score-string target))
    )
      (asserts! (is-eq score-string "4") (err u9))
      (ok true)
    )
  )
)

;; Clarity 4: Test can-endorse check
(define-public (test-can-endorse)
  (let (
    (target 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM)
    (can-endorse-result (contract-call? .reputation-system can-endorse tx-sender target))
  )
    (asserts! can-endorse-result (err u10))
    (ok true)
  )
)

;; Clarity 4: Test batch get multiple reputations
(define-public (test-multiple-reputations)
  (let (
    (target1 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM)
    (target2 'ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG)
  )
    (try! (contract-call? .reputation-system endorse-user target1 3))
    (let (
      (reps (contract-call? .reputation-system get-multiple-reputations (list target1 target2)))
    )
      (asserts! (is-eq (len reps) u2) (err u11))
      (ok true)
    )
  )
)

;; Clarity 4: Test endorsement details
(define-public (test-endorsement-details)
  (let (
    (target 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM)
  )
    (try! (contract-call? .reputation-system endorse-user target 2))
    (match (contract-call? .reputation-system get-endorsement-details tx-sender target)
      details (begin
        (asserts! (is-eq (get score details) 2) (err u12))
        (asserts! (is-eq (get block details) block-height) (err u13))
        (ok true)
      )
      error (err error)
    )
  )
)