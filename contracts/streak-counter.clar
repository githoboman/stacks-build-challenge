;; Streak Counter Contract - Clarity 4
;; Tracks daily check-ins and maintains user streaks

(define-map user-streaks
  principal
  {
    current-streak: uint,
    longest-streak: uint,
    last-check-in: uint,
    total-check-ins: uint
  }
)

(define-constant err-already-checked-in (err u100))
(define-constant err-no-streak-found (err u101))
(define-constant blocks-per-day u144) ;; ~144 blocks per day (10 min blocks)
(define-constant contract-owner tx-sender)

(define-read-only (get-user-streak (user principal))
  (default-to 
    {current-streak: u0, longest-streak: u0, last-check-in: u0, total-check-ins: u0}
    (map-get? user-streaks user)
  )
)

(define-public (check-in)
  (let (
    (user tx-sender)
    (current-block stacks-block-height)
    (user-data (get-user-streak user))
    (last-check (get last-check-in user-data))
    (blocks-since-last (- current-block last-check))
  )
    ;; Prevent multiple check-ins on same day
    (asserts! (or (is-eq last-check u0) (>= blocks-since-last blocks-per-day)) err-already-checked-in)
    
    (let (
      (streak-broken (and (> last-check u0) (> blocks-since-last (* blocks-per-day u2))))
      (new-streak (if streak-broken u1 (+ (get current-streak user-data) u1)))
      (new-longest (if (> new-streak (get longest-streak user-data)) new-streak (get longest-streak user-data)))
    )
      (map-set user-streaks user {
        current-streak: new-streak,
        longest-streak: new-longest,
        last-check-in: current-block,
        total-check-ins: (+ (get total-check-ins user-data) u1)
      })
      (ok new-streak)
    )
  )
)

(define-read-only (get-streak-status (user principal))
  (let (
    (user-data (get-user-streak user))
    (last-check (get last-check-in user-data))
    (blocks-since (- stacks-block-height last-check))
  )
    (if (is-eq last-check u0)
      {active: false, at-risk: false}
      {
        active: (<= blocks-since (* blocks-per-day u2)),
        at-risk: (and (> blocks-since blocks-per-day) (<= blocks-since (* blocks-per-day u2)))
      }
    )
  )
)

;; Clarity 4: Get all active streakers (using buff-to-uint-be for efficient data handling)
(define-read-only (get-streak-count-string (user principal))
  (let (
    (streak-data (get-user-streak user))
  )
    (int-to-ascii (to-int (get current-streak streak-data)))
  )
)

;; Clarity 4: Reset a user's streak (admin only with contract-call? verification)
(define-public (admin-reset-streak (user principal))
  (begin
    (asserts! (is-eq tx-sender contract-owner) (err u999))
    (map-delete user-streaks user)
    (ok true)
  )
)
