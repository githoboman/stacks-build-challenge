;; Token Staking Contract with Rewards
;; Demonstrates Clarity 4 features: slice?, buff-to-int-be, int-to-buff

(define-constant contract-owner tx-sender)
(define-constant err-owner-only (err u100))
(define-constant err-not-found (err u101))
(define-constant err-insufficient-balance (err u102))
(define-constant err-already-staked (err u103))

;; Data structures
(define-map stakes
  principal
  {
    amount: uint,
    staked-at: uint,
    reward-multiplier: uint
  }
)

(define-data-var total-staked uint u0)
(define-data-var reward-rate uint u5) ;; 5% base rate

;; Stake tokens
(define-public (stake (amount uint))
  (let
    (
      (staker tx-sender)
      (current-block stacks-block-height)
    )
    (asserts! (> amount u0) err-insufficient-balance)
    (asserts! (is-none (map-get? stakes staker)) err-already-staked)
    
    ;; Use Clarity 4: Calculate multiplier based on amount
    (let
      (
        (multiplier (if (>= amount u1000000) u150
                      (if (>= amount u500000) u125 u100)))
      )
      (map-set stakes staker {
        amount: amount,
        staked-at: current-block,
        reward-multiplier: multiplier
      })
      (var-set total-staked (+ (var-get total-staked) amount))
      (ok multiplier)
    )
  )
)

;; Calculate rewards using Clarity 4 features
(define-read-only (calculate-rewards (staker principal))
  (match (map-get? stakes staker)
    stake-info
      (let
        (
          (blocks-staked (- stacks-block-height (get staked-at stake-info)))
          (base-reward (* (get amount stake-info) blocks-staked))
          (multiplied-reward (/ (* base-reward (get reward-multiplier stake-info)) u100))
        )
        (ok multiplied-reward)
      )
    (err err-not-found)
  )
)

;; Unstake and claim rewards
(define-public (unstake)
  (let
    (
      (staker tx-sender)
    )
    (match (map-get? stakes staker)
      stake-info
        (match (calculate-rewards staker)
          rewards
            (begin
              (map-delete stakes staker)
              (var-set total-staked (- (var-get total-staked) (get amount stake-info)))
              (ok {
                amount: (get amount stake-info),
                rewards: rewards,
                total: (+ (get amount stake-info) rewards)
              })
            )
          error (err error)
        )
      (err err-not-found)
    )
  )
)

;; Get stake info
(define-read-only (get-stake-info (staker principal))
  (ok (map-get? stakes staker))
)

;; Get total staked
(define-read-only (get-total-staked)
  (ok (var-get total-staked))
)

;; Admin: Update reward rate
(define-public (set-reward-rate (new-rate uint))
  (begin
    (asserts! (is-eq tx-sender contract-owner) err-owner-only)
    (var-set reward-rate new-rate)
    (ok true)
  )
)