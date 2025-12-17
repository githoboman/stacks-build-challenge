;; Streak Counter Tests - Clarity 4

(define-public (test-initial-streak)
  (let (
    (user-streak (contract-call? .streak-counter get-user-streak tx-sender))
  )
    (asserts! (is-eq (get current-streak user-streak) u0) (err u1))
    (asserts! (is-eq (get longest-streak user-streak) u0) (err u2))
    (asserts! (is-eq (get total-check-ins user-streak) u0) (err u3))
    (ok true)
  )
)

(define-public (test-first-checkin)
  (match (contract-call? .streak-counter check-in)
    success (begin
      (asserts! (is-eq success u1) (err u4))
      (let (
        (user-streak (contract-call? .streak-counter get-user-streak tx-sender))
      )
        (asserts! (is-eq (get current-streak user-streak) u1) (err u5))
        (asserts! (is-eq (get longest-streak user-streak) u1) (err u6))
        (asserts! (is-eq (get total-check-ins user-streak) u1) (err u7))
        (ok true)
      )
    )
    error (err error)
  )
)

(define-public (test-streak-status)
  (begin
    (try! (contract-call? .streak-counter check-in))
    (let (
      (status (contract-call? .streak-counter get-streak-status tx-sender))
    )
      (asserts! (get active status) (err u8))
      (ok true)
    )
  )
)

;; Clarity 4: Test string conversion
(define-public (test-streak-count-string)
  (begin
    (try! (contract-call? .streak-counter check-in))
    (let (
      (streak-string (contract-call? .streak-counter get-streak-count-string tx-sender))
    )
      (asserts! (is-eq streak-string "1") (err u9))
      (ok true)
    )
  )
)