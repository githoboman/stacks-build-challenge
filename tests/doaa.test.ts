
import { describe, expect, it, beforeEach } from "vitest";
import { Cl } from "@stacks/transactions";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
const wallet3 = accounts.get("wallet_3")!;
const wallet4 = accounts.get("wallet_4")!;

/*
  DAO Governance Contract Test Suite
  Tests all functionality of the DAO governance system
  Contract file: doaa.clar
*/

describe("DAO Governance Contract Tests", () => {
  
  describe("Initialization", () => {
    it("ensures simnet is initialized", () => {
      expect(simnet.blockHeight).toBeDefined();
    });

    it("should have correct initial DAO stats", () => {
      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-dao-stats",
        [],
        deployer
      );
      
      expect(result).toBeOk(
        Cl.tuple({
          "total-members": Cl.uint(0),
          "total-voting-power": Cl.uint(0),
          "total-proposals": Cl.uint(0),
          "voting-duration": Cl.uint(144),
          "quorum-percentage": Cl.uint(30),
          "current-block": Cl.uint(simnet.blockHeight)
        })
      );
    });
  });

  describe("Member Management", () => {
    it("should allow owner to add a member", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "add-member",
        [Cl.principal(wallet1), Cl.uint(100)],
        deployer
      );
      
      expect(result).toBeOk(Cl.bool(true));
    });

    it("should update total members and voting power when adding member", () => {
      simnet.callPublicFn(
        "doaa",
        "add-member",
        [Cl.principal(wallet1), Cl.uint(100)],
        deployer
      );

      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-dao-stats",
        [],
        deployer
      );
      
      expect(result).toBeOk(
        Cl.tuple({
          "total-members": Cl.uint(1),
          "total-voting-power": Cl.uint(100),
          "total-proposals": Cl.uint(0),
          "voting-duration": Cl.uint(144),
          "quorum-percentage": Cl.uint(30),
          "current-block": Cl.uint(simnet.blockHeight)
        })
      );
    });

    it("should prevent non-owner from adding members", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "add-member",
        [Cl.principal(wallet2), Cl.uint(100)],
        wallet1
      );
      
      expect(result).toBeErr(Cl.uint(300)); // err-unauthorized
    });

    it("should update existing member's voting power", () => {
      // Add member with 100 voting power
      simnet.callPublicFn(
        "doaa",
        "add-member",
        [Cl.principal(wallet1), Cl.uint(100)],
        deployer
      );

      // Update to 200 voting power
      const { result } = simnet.callPublicFn(
        "doaa",
        "add-member",
        [Cl.principal(wallet1), Cl.uint(200)],
        deployer
      );
      
      expect(result).toBeOk(Cl.bool(true));

      // Check updated voting power
      const memberStats = simnet.callReadOnlyFn(
        "doaa",
        "get-member-power",
        [Cl.principal(wallet1)],
        deployer
      );

      expect(memberStats.result).toBeOk(Cl.some(
        Cl.tuple({
          "voting-power": Cl.uint(200),
          "joined-at": Cl.uint(simnet.blockHeight - 1),
          "proposals-created": Cl.uint(0),
          "votes-cast": Cl.uint(0)
        })
      ));
    });

    it("should reject zero voting power", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "add-member",
        [Cl.principal(wallet1), Cl.uint(0)],
        deployer
      );
      
      expect(result).toBeErr(Cl.uint(300)); // err-unauthorized
    });

    it("should allow owner to remove a member", () => {
      // Add member first
      simnet.callPublicFn(
        "doaa",
        "add-member",
        [Cl.principal(wallet1), Cl.uint(100)],
        deployer
      );

      // Remove member
      const { result } = simnet.callPublicFn(
        "doaa",
        "remove-member",
        [Cl.principal(wallet1)],
        deployer
      );
      
      expect(result).toBeOk(Cl.bool(true));
    });

    it("should fail to remove non-existent member", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "remove-member",
        [Cl.principal(wallet1)],
        deployer
      );
      
      expect(result).toBeErr(Cl.uint(308)); // err-not-member
    });

    it("should get member stats correctly", () => {
      simnet.callPublicFn(
        "doaa",
        "add-member",
        [Cl.principal(wallet1), Cl.uint(150)],
        deployer
      );

      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-member-stats",
        [Cl.principal(wallet1)],
        deployer
      );
      
      expect(result).toBeOk(
        Cl.tuple({
          "voting-power": Cl.uint(150),
          "joined-at": Cl.uint(simnet.blockHeight - 1),
          "proposals-created": Cl.uint(0),
          "votes-cast": Cl.uint(0),
          "power-percentage": Cl.uint(100), // 150/150 * 100 = 100%
          "blocks-since-join": Cl.uint(1)
        })
      );
    });

    it("should add multiple members correctly", () => {
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet1), Cl.uint(100)], deployer);
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet2), Cl.uint(200)], deployer);
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet3), Cl.uint(150)], deployer);

      const { result } = simnet.callReadOnlyFn("doaa", "get-dao-stats", [], deployer);
      
      expect(result).toBeOk(
        Cl.tuple({
          "total-members": Cl.uint(3),
          "total-voting-power": Cl.uint(450),
          "total-proposals": Cl.uint(0),
          "voting-duration": Cl.uint(144),
          "quorum-percentage": Cl.uint(30),
          "current-block": Cl.uint(simnet.blockHeight)
        })
      );
    });
  });

  describe("Proposal Creation", () => {
    beforeEach(() => {
      // Add members before each test
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet1), Cl.uint(100)], deployer);
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet2), Cl.uint(200)], deployer);
    });

    it("should allow member to create a proposal", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "create-proposal",
        [
          Cl.stringAscii("Increase Staking Rewards"),
          Cl.stringAscii("We should increase staking rewards from 5% to 10% to attract more users")
        ],
        wallet1
      );
      
      expect(result).toBeOk(Cl.uint(1)); // First proposal ID
    });

    it("should prevent non-member from creating proposal", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "create-proposal",
        [
          Cl.stringAscii("Test Proposal"),
          Cl.stringAscii("This should fail")
        ],
        wallet3 // Not a member
      );
      
      expect(result).toBeErr(Cl.uint(308)); // err-not-member
    });

    it("should increment proposal count", () => {
      simnet.callPublicFn(
        "doaa",
        "create-proposal",
        [Cl.stringAscii("Proposal 1"), Cl.stringAscii("Description 1")],
        wallet1
      );
      
      simnet.callPublicFn(
        "doaa",
        "create-proposal",
        [Cl.stringAscii("Proposal 2"), Cl.stringAscii("Description 2")],
        wallet2
      );

      const { result } = simnet.callReadOnlyFn("doaa", "get-dao-stats", [], deployer);
      const stats = result.expectOk();
      expect(Cl.unwrapTuple(stats)["total-proposals"]).toBeUint(2);
    });

    it("should store proposal details correctly", () => {
      simnet.callPublicFn(
        "doaa",
        "create-proposal",
        [
          Cl.stringAscii("Add New Feature"),
          Cl.stringAscii("We should add NFT marketplace to the platform")
        ],
        wallet1
      );

      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-proposal",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeOk(Cl.some(
        Cl.tuple({
          proposer: Cl.principal(wallet1),
          title: Cl.stringAscii("Add New Feature"),
          description: Cl.stringAscii("We should add NFT marketplace to the platform"),
          "for-votes": Cl.uint(0),
          "against-votes": Cl.uint(0),
          "created-at": Cl.uint(simnet.blockHeight - 1),
          "ends-at": Cl.uint(simnet.blockHeight - 1 + 144),
          executed: Cl.bool(false),
          quorum: Cl.uint(30)
        })
      ));
    });

    it("should increment proposer's proposals-created count", () => {
      simnet.callPublicFn(
        "doaa",
        "create-proposal",
        [Cl.stringAscii("Proposal 1"), Cl.stringAscii("Description")],
        wallet1
      );

      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-member-stats",
        [Cl.principal(wallet1)],
        deployer
      );

      const stats = result.expectOk();
      expect(Cl.unwrapTuple(stats)["proposals-created"]).toBeUint(1);
    });
  });

  describe("Voting", () => {
    beforeEach(() => {
      // Setup: Add members and create proposal
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet1), Cl.uint(100)], deployer);
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet2), Cl.uint(200)], deployer);
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet3), Cl.uint(150)], deployer);
      
      simnet.callPublicFn(
        "doaa",
        "create-proposal",
        [Cl.stringAscii("Test Proposal"), Cl.stringAscii("Test Description")],
        wallet1
      );
    });

    it("should allow member to vote for proposal", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "vote",
        [Cl.uint(1), Cl.bool(true)],
        wallet2
      );
      
      expect(result).toBeOk(Cl.bool(true));
    });

    it("should allow member to vote against proposal", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "vote",
        [Cl.uint(1), Cl.bool(false)],
        wallet3
      );
      
      expect(result).toBeOk(Cl.bool(true));
    });

    it("should prevent non-member from voting", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "vote",
        [Cl.uint(1), Cl.bool(true)],
        wallet4 // Not a member
      );
      
      expect(result).toBeErr(Cl.uint(308)); // err-not-member
    });

    it("should prevent double voting", () => {
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet1);
      
      const { result } = simnet.callPublicFn(
        "doaa",
        "vote",
        [Cl.uint(1), Cl.bool(true)],
        wallet1
      );
      
      expect(result).toBeErr(Cl.uint(302)); // err-already-voted
    });

    it("should update vote counts correctly", () => {
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet1);
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet2);
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(false)], wallet3);

      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-proposal",
        [Cl.uint(1)],
        deployer
      );

      const proposal = result.expectOk().expectSome();
      expect(Cl.unwrapTuple(proposal)["for-votes"]).toBeUint(300); // 100 + 200
      expect(Cl.unwrapTuple(proposal)["against-votes"]).toBeUint(150);
    });

    it("should record vote with correct weight", () => {
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet2);

      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-vote",
        [Cl.uint(1), Cl.principal(wallet2)],
        deployer
      );

      expect(result).toBeOk(Cl.some(
        Cl.tuple({
          vote: Cl.bool(true),
          weight: Cl.uint(200),
          "voted-at": Cl.uint(simnet.blockHeight - 1)
        })
      ));
    });

    it("should prevent voting after deadline", () => {
      // Mine blocks past the voting deadline (144 blocks)
      simnet.mineEmptyBlocks(145);

      const { result } = simnet.callPublicFn(
        "doaa",
        "vote",
        [Cl.uint(1), Cl.bool(true)],
        wallet1
      );
      
      expect(result).toBeErr(Cl.uint(303)); // err-voting-closed
    });

    it("should increment member's votes-cast count", () => {
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet1);

      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-member-stats",
        [Cl.principal(wallet1)],
        deployer
      );

      const stats = result.expectOk();
      expect(Cl.unwrapTuple(stats)["votes-cast"]).toBeUint(1);
    });

    it("should fail to vote on non-existent proposal", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "vote",
        [Cl.uint(999), Cl.bool(true)],
        wallet1
      );
      
      expect(result).toBeErr(Cl.uint(301)); // err-proposal-not-found
    });
  });

  describe("Proposal Execution", () => {
    beforeEach(() => {
      // Setup: Add members with significant voting power
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet1), Cl.uint(400)], deployer);
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet2), Cl.uint(300)], deployer);
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet3), Cl.uint(300)], deployer);
      
      // Create proposal (total voting power = 1000, quorum = 30% = 300)
      simnet.callPublicFn(
        "doaa",
        "create-proposal",
        [Cl.stringAscii("Test"), Cl.stringAscii("Description")],
        wallet1
      );
    });

    it("should execute passed proposal after voting ends", () => {
      // Vote (400 for, 0 against - passes)
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet1);
      
      // Mine blocks past voting period
      simnet.mineEmptyBlocks(145);

      const { result } = simnet.callPublicFn(
        "doaa",
        "execute-proposal",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeOk(Cl.bool(true));
    });

    it("should prevent execution before voting ends", () => {
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet1);

      const { result } = simnet.callPublicFn(
        "doaa",
        "execute-proposal",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeErr(Cl.uint(309)); // err-voting-still-active
    });

    it("should prevent execution if quorum not met", () => {
      // Vote with only 200 voting power (quorum needs 300)
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet2);
      
      simnet.mineEmptyBlocks(145);

      const { result } = simnet.callPublicFn(
        "doaa",
        "execute-proposal",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeErr(Cl.uint(304)); // err-insufficient-votes
    });

    it("should prevent execution if proposal didn't pass", () => {
      // More votes against than for
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(false)], wallet1); // 400 against
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet2);  // 300 for
      
      simnet.mineEmptyBlocks(145);

      const { result } = simnet.callPublicFn(
        "doaa",
        "execute-proposal",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeErr(Cl.uint(306)); // err-proposal-not-passed
    });

    it("should prevent double execution", () => {
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet1);
      simnet.mineEmptyBlocks(145);
      
      // Execute first time
      simnet.callPublicFn("doaa", "execute-proposal", [Cl.uint(1)], deployer);

      // Try to execute again
      const { result } = simnet.callPublicFn(
        "doaa",
        "execute-proposal",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeErr(Cl.uint(305)); // err-already-executed
    });

    it("should mark proposal as executed", () => {
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet1);
      simnet.mineEmptyBlocks(145);
      simnet.callPublicFn("doaa", "execute-proposal", [Cl.uint(1)], deployer);

      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-proposal",
        [Cl.uint(1)],
        deployer
      );

      const proposal = result.expectOk().expectSome();
      expect(Cl.unwrapTuple(proposal)["executed"]).toBeBool(true);
    });
  });

  describe("Read-Only Functions", () => {
    beforeEach(() => {
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet1), Cl.uint(100)], deployer);
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet2), Cl.uint(200)], deployer);
      simnet.callPublicFn(
        "doaa",
        "create-proposal",
        [Cl.stringAscii("Test"), Cl.stringAscii("Description")],
        wallet1
      );
    });

    it("should check if voting is active", () => {
      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "is-voting-active",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeOk(Cl.bool(true));
    });

    it("should check if voting has ended", () => {
      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "has-voting-ended",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeOk(Cl.bool(false));
    });

    it("should calculate blocks until voting ends", () => {
      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-blocks-until-end",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeOk(Cl.uint(144));
    });

    it("should return proposal results", () => {
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet1);
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(false)], wallet2);

      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-proposal-results",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeOk(
        Cl.tuple({
          "for-votes": Cl.uint(100),
          "against-votes": Cl.uint(200),
          "total-votes": Cl.uint(300),
          "for-percent": Cl.uint(33), // 100/300 * 100
          "against-percent": Cl.uint(66), // 200/300 * 100
          ended: Cl.bool(false),
          executed: Cl.bool(false),
          "quorum-met": Cl.bool(true), // 300 >= 90 (30% of 300)
          "required-quorum": Cl.uint(90),
          "blocks-remaining": Cl.uint(143)
        })
      );
    });

    it("should check if proposal has passed", () => {
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet1);
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet2);
      simnet.mineEmptyBlocks(145);

      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "has-proposal-passed",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeOk(Cl.bool(true));
    });
  });

  describe("Admin Functions", () => {
    it("should allow owner to set voting duration", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "set-voting-duration",
        [Cl.uint(288)], // 2 days
        deployer
      );
      
      expect(result).toBeOk(Cl.bool(true));
    });

    it("should prevent non-owner from setting voting duration", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "set-voting-duration",
        [Cl.uint(288)],
        wallet1
      );
      
      expect(result).toBeErr(Cl.uint(300)); // err-unauthorized
    });

    it("should allow owner to set quorum percentage", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "set-quorum-percentage",
        [Cl.uint(50)],
        deployer
      );
      
      expect(result).toBeOk(Cl.bool(true));
    });

    it("should prevent setting quorum above 100%", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "set-quorum-percentage",
        [Cl.uint(101)],
        deployer
      );
      
      expect(result).toBeErr(Cl.uint(307)); // err-invalid-quorum
    });

    it("should prevent setting quorum to 0", () => {
      const { result } = simnet.callPublicFn(
        "doaa",
        "set-quorum-percentage",
        [Cl.uint(0)],
        deployer
      );
      
      expect(result).toBeErr(Cl.uint(307)); // err-invalid-quorum
    });
  });

  describe("Edge Cases", () => {
    it("should handle proposal with tie votes (should not pass)", () => {
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet1), Cl.uint(100)], deployer);
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet2), Cl.uint(100)], deployer);
      
      simnet.callPublicFn(
        "doaa",
        "create-proposal",
        [Cl.stringAscii("Tie Test"), Cl.stringAscii("Will tie")],
        wallet1
      );

      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(true)], wallet1);
      simnet.callPublicFn("doaa", "vote", [Cl.uint(1), Cl.bool(false)], wallet2);
      
      simnet.mineEmptyBlocks(145);

      const { result } = simnet.callPublicFn(
        "doaa",
        "execute-proposal",
        [Cl.uint(1)],
        deployer
      );
      
      expect(result).toBeErr(Cl.uint(306)); // err-proposal-not-passed (tie = no pass)
    });

    it("should handle member with zero proposals and votes", () => {
      simnet.callPublicFn("doaa", "add-member", [Cl.principal(wallet1), Cl.uint(100)], deployer);

      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-member-stats",
        [Cl.principal(wallet1)],
        deployer
      );

      const stats = result.expectOk();
      expect(Cl.unwrapTuple(stats)["proposals-created"]).toBeUint(0);
      expect(Cl.unwrapTuple(stats)["votes-cast"]).toBeUint(0);
    });

    it("should handle querying non-existent proposal", () => {
      const { result } = simnet.callReadOnlyFn(
        "doaa",
        "get-proposal",
        [Cl.uint(999)],
        deployer
      );
      
      expect(result).toBeOk(Cl.none());
    });
  });
});