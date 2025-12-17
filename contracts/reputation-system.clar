;; Reputation System Contract - Clarity 4
;; Allows users to endorse each other and build reputation

(define-map user-reputation
  principal
  {
    total-score: int,
    endorsement-count: uint,
    report-count: uint
  }
)

(define-map endorsements
  {from: principal, to: principal}
  {
    score: int,
    stacks-block-height: uint
  }
)

(define-constant contract-owner tx-sender)
(define-constant err-self-endorse (err u400))
(define-constant err-invalid-score (err u401))
(define-constant err-already-endorsed (err u402))
(define-constant err-unauthorized (err u403))

(define-read-only (get-reputation (user principal))
  (default-to 
    {total-score: 0, endorsement-count: u0, report-count: u0}
    (map-get? user-reputation user)
  )
)

(define-read-only (get-endorsement (from principal) (to principal))
  (map-get? endorsements {from: from, to: to})
)

(define-read-only (calculate-reputation-level (user principal))
  (let (
    (rep (get-reputation user))
    (score (get total-score rep))
  )
    (if (>= score 50) "Expert"
    (if (>= score 20) "Advanced"
    (if (>= score 5) "Intermediate"
    (if (>= score 0) "Beginner"
    "Negative"))))
  )
)

(define-read-only (get-reputation-stats (user principal))
  (let (
    (rep (get-reputation user))
  )
    {
      score: (get total-score rep),
      level: (calculate-reputation-level user),
      endorsements: (get endorsement-count rep),
      reports: (get report-count rep)
    }
  )
)

;; Clarity 4: Get reputation score as string for display
(define-read-only (get-score-string (user principal))
  (let (
    (rep (get-reputation user))
  )
    (int-to-ascii (get total-score rep))
  )
)

(define-public (endorse-user (user principal) (score int))
  (begin
    (asserts! (not (is-eq tx-sender user)) err-self-endorse)
    (asserts! (and (>= score -5) (<= score 5)) err-invalid-score)
    (asserts! (is-none (get-endorsement tx-sender user)) err-already-endorsed)
    
    (let (
      (user-rep (get-reputation user))
      (new-score (+ (get total-score user-rep) score))
      (is-positive (> score 0))
    )
      (map-set user-reputation user {
        total-score: new-score,
        endorsement-count: (if is-positive (+ (get endorsement-count user-rep) u1) (get endorsement-count user-rep)),
        report-count: (if is-positive (get report-count user-rep) (+ (get report-count user-rep) u1))
      })
      
      (map-set endorsements {from: tx-sender, to: user} {
        score: score,
        stacks-block-height: stacks-block-height
      })
      
      (ok new-score)
    )
  )
)

;; Clarity 4: Batch get reputations for multiple users
(define-read-only (get-multiple-reputations (users (list 10 principal)))
  (map get-reputation users)
)

;; Clarity 4: Check if user can endorse (hasn't endorsed yet)
(define-read-only (can-endorse (endorser principal) (target principal))
  (and 
    (not (is-eq endorser target))
    (is-none (get-endorsement endorser target))
  )
)

;; Clarity 4: Admin function to reset a user's reputation
(define-public (admin-reset-reputation (user principal))
  (begin
    (asserts! (is-eq tx-sender contract-owner) err-unauthorized)
    (map-delete user-reputation user)
    (ok true)
  )
)

;; Clarity 4: Get endorsement history between two users
(define-read-only (get-endorsement-details (from principal) (to principal))
  (match (get-endorsement from to)
    endorsement (ok {
      score: (get score endorsement),
      block: (get stacks-block-height endorsement),
      blocks-ago: (- stacks-block-height (get stacks-block-height endorsement))
    })
    (err u404)
  )
)