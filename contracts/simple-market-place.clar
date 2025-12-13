;; Simple Marketplace Contract
;; Allows users to list items for sale and purchase them

(define-map listings
  uint
  {
    seller: principal,
    price: uint,
    active: bool,
    title: (string-ascii 50)
  }
)

(define-data-var listing-nonce uint u0)

(define-constant err-not-found (err u200))
(define-constant err-not-seller (err u201))
(define-constant err-not-active (err u202))
(define-constant err-insufficient-funds (err u203))
(define-constant err-cannot-buy-own (err u204))

(define-read-only (get-listing (listing-id uint))
  (map-get? listings listing-id)
)

(define-public (create-listing (price uint) (title (string-ascii 50)))
  (let (
    (listing-id (var-get listing-nonce))
  )
    (map-set listings listing-id {
      seller: tx-sender,
      price: price,
      active: true,
      title: title
    })
    (var-set listing-nonce (+ listing-id u1))
    (ok listing-id)
  )
)

(define-public (cancel-listing (listing-id uint))
  (let (
    (listing (unwrap! (map-get? listings listing-id) err-not-found))
  )
    (asserts! (is-eq (get seller listing) tx-sender) err-not-seller)
    (asserts! (get active listing) err-not-active)
    (map-set listings listing-id (merge listing {active: false}))
    (ok true)
  )
)

(define-public (purchase-listing (listing-id uint))
  (let (
    (listing (unwrap! (map-get? listings listing-id) err-not-found))
    (price (get price listing))
    (seller (get seller listing))
  )
    (asserts! (get active listing) err-not-active)
    (asserts! (not (is-eq tx-sender seller)) err-cannot-buy-own)
    
    (try! (stx-transfer? price tx-sender seller))
    (map-set listings listing-id (merge listing {active: false}))
    (ok true)
  )
)

(define-read-only (get-listing-count)
  (var-get listing-nonce)
)