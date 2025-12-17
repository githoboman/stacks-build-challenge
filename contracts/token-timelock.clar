;; Token Timelock Contract
;; Locks STX tokens until a specific block height

(define-map timelocks
  {user: principal, lock-id: uint}
  {
    amount: uint,
    unlock-height: uint,
    withdrawn: bool
  }
)

(define-map user-lock-count principal uint)

(define-constant err-not-found (err u300))
(define-constant err-not-unlocked (err u301))
(define-constant err-already-withdrawn (err u302))
(define-constant err-invalid-unlock-height (err u303))

(define-read-only (get-timelock (user principal) (lock-id uint))
  (map-get? timelocks {user: user, lock-id: lock-id})
)

(define-read-only (get-user-lock-count (user principal))
  (default-to u0 (map-get? user-lock-count user))
)

(define-read-only (get-locked-balance (user principal))
  (let (
    (count (get-user-lock-count user))
  )
    (fold sum-active-locks (list u0 u1 u2 u3 u4 u5 u6 u7 u8 u9) {user: user, total: u0})
  )
)

(define-private (sum-active-locks (lock-id uint) (state {user: principal, total: uint}))
  (match (get-timelock (get user state) lock-id)
    timelock (if (not (get withdrawn timelock))
      {user: (get user state), total: (+ (get total state) (get amount timelock))}
      state
    )
    state
  )
)

(define-public (create-timelock (amount uint) (unlock-height uint))
  (let (
    (user tx-sender)
    (lock-id (get-user-lock-count user))
  )
    (asserts! (> unlock-height stacks-block-height) err-invalid-unlock-height)
    (try! (stx-transfer? amount tx-sender (as-contract tx-sender)))
    
    (map-set timelocks {user: user, lock-id: lock-id} {
      amount: amount,
      unlock-height: unlock-height,
      withdrawn: false
    })
    (map-set user-lock-count user (+ lock-id u1))
    (ok lock-id)
  )
)

(define-public (withdraw-timelock (lock-id uint))
  (let (
    (user tx-sender)
    (timelock (unwrap! (get-timelock user lock-id) err-not-found))
  )
    (asserts! (>= stacks-block-height (get unlock-height timelock)) err-not-unlocked)
    (asserts! (not (get withdrawn timelock)) err-already-withdrawn)
    
    (try! (as-contract (stx-transfer? (get amount timelock) tx-sender user)))
    (map-set timelocks {user: user, lock-id: lock-id} 
      (merge timelock {withdrawn: true}))
    (ok (get amount timelock))
  )
)
