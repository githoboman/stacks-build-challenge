;; Simple Marketplace Tests

(define-public (test-create-listing)
  (match (contract-call? .simple-marketplace create-listing u1000 "Test Item")
    listing-id (begin
      (asserts! (is-eq listing-id u0) (err u1))
      (let (
        (listing (unwrap! (contract-call? .simple-marketplace get-listing listing-id) (err u2)))
      )
        (asserts! (is-eq (get price listing) u1000) (err u3))
        (asserts! (get active listing) (err u4))
        (asserts! (is-eq (get title listing) "Test Item") (err u5))
        (asserts! (is-eq (get seller listing) tx-sender) (err u6))
        (ok true)
      )
    )
    error (err error)
  )
)

(define-public (test-cancel-listing)
  (match (contract-call? .simple-marketplace create-listing u500 "Cancel Test")
    listing-id (match (contract-call? .simple-marketplace cancel-listing listing-id)
      success (let (
        (listing (unwrap! (contract-call? .simple-marketplace get-listing listing-id) (err u7)))
      )
        (asserts! (not (get active listing)) (err u8))
        (ok true)
      )
      error (err error)
    )
    error (err error)
  )
)

(define-public (test-listing-count)
  (begin
    (try! (contract-call? .simple-marketplace create-listing u100 "Item 1"))
    (try! (contract-call? .simple-marketplace create-listing u200 "Item 2"))
    (let (
      (count (contract-call? .simple-marketplace get-listing-count))
    )
      (asserts! (>= count u2) (err u9))
      (ok true)
    )
  )
)